import asyncio
import csv
import datetime
import hashlib
import io
import json
import os
import re
import threading
import urllib.parse
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import edge_tts

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
TTS_CACHE_DIR = os.path.join(ROOT_DIR, "data", "cache", "tts_sunhi")
os.makedirs(TTS_CACHE_DIR, exist_ok=True)

SHEET_ID = "1AvjKkwrBH085qJ_Pfi9Gms8W14d487pOwEtheHpTERw"
SHEET_GID = "2011537635"
SHEET_CSV_URL = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid={SHEET_GID}"
SHEET_SCHEDULE_URL = (
    f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&sheet="
    + urllib.parse.quote("시험정보")
)
SHEET_CONFIG_PATH = os.path.join(ROOT_DIR, "data", "sheet_config.json")

VOICE_NAME = "ko-KR-SunHiNeural"
_TTS_LOCK = threading.Lock()
_TTS_MEM_CACHE = {}


def now_kst_str() -> str:
    kst = datetime.timezone(datetime.timedelta(hours=9))
    return datetime.datetime.now(kst).strftime("%Y-%m-%d %H:%M:%S")


def fetch_sheet_credentials():
    req = urllib.request.Request(SHEET_CSV_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        raw = resp.read().decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(raw))
    users = []
    for row in reader:
        uid = (row.get("아이디") or "").strip()
        pw = (row.get("비번") or "").strip()
        nick = (row.get("활동명") or "").strip()
        if uid:
            users.append({"id": uid, "pw": pw, "nickname": nick})
    return users


def fetch_exam_schedule():
    req = urllib.request.Request(SHEET_SCHEDULE_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        raw = resp.read().decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(raw))
    rows = []
    for row in reader:
        org = (row.get("재단명") or "").strip()
        kind = (row.get("성격") or "").strip()
        reg = (row.get("원서접수일") or "").strip()
        exam_date = (row.get("시험일") or "").strip()
        result_date = (row.get("발표일") or "").strip()
        if org and exam_date:
            rows.append({
                "org": org,
                "kind": kind,
                "reg": reg,
                "examDate": exam_date,
                "resultDate": result_date,
            })
    return rows


def get_apps_script_url():
    env_u = os.environ.get("SHEET_APPS_SCRIPT_URL", "").strip()
    if env_u:
        return env_u
    if os.path.exists(SHEET_CONFIG_PATH):
        try:
            return (json.load(open(SHEET_CONFIG_PATH, "r", encoding="utf-8")).get("appsScriptUrl") or "").strip()
        except Exception:
            pass
    return ""


def post_to_apps_script(script_url: str, payload_obj: dict):
    payload = json.dumps(payload_obj, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        script_url,
        data=payload,
        headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=12) as resp:
        res_txt = resp.read().decode("utf-8", errors="replace")
    return json.loads(res_txt) if res_txt.strip().startswith("{") else {"ok": True}


async def _synth_edge_tts(text: str) -> bytes:
    comm = edge_tts.Communicate(text, VOICE_NAME)
    buf = bytearray()
    async for chunk in comm.stream():
        if chunk.get("type") == "audio":
            buf.extend(chunk["data"])
    return bytes(buf)


def fetch_female_tts(text: str) -> bytes:
    clean = " ".join(text.strip().split())
    if not clean:
        raise ValueError("Empty text")
    key = hashlib.sha1(f"{VOICE_NAME}:{clean}".encode("utf-8")).hexdigest()

    with _TTS_LOCK:
        if key in _TTS_MEM_CACHE:
            return _TTS_MEM_CACHE[key]

    cache_path = os.path.join(TTS_CACHE_DIR, f"{key}.mp3")
    if os.path.exists(cache_path) and os.path.getsize(cache_path) > 100:
        with open(cache_path, "rb") as f:
            data = f.read()
        with _TTS_LOCK:
            _TTS_MEM_CACHE[key] = data
        return data

    data = asyncio.run(_synth_edge_tts(clean))
    if len(data) < 100:
        raise RuntimeError("Empty audio payload from edge-tts")

    with open(cache_path, "wb") as f:
        f.write(data)
    with _TTS_LOCK:
        _TTS_MEM_CACHE[key] = data
    return data


def validate_password_policy(pw: str) -> str:
    if not pw or len(pw) < 8:
        return "비밀번호는 8자 이상이어야 합니다."
    if re.search(r"[ㄱ-ㅎㅏ-ㅣ가-힣]", pw) or not re.fullmatch(r"[\x21-\x7E]+", pw):
        return "비밀번호는 한글 없이 영문, 숫자, 특수문자만 사용할 수 있습니다."
    if not re.search(r"[A-Z]", pw) or not re.search(r"[a-z]", pw) or not re.search(r"[^A-Za-z0-9]", pw):
        return "비밀번호에는 영문 대문자, 소문자, 특수문자가 모두 포함되어야 합니다."
    return ""


class HanjaRequestHandler(SimpleHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        parsed = urllib.parse.urlsplit(self.path)
        length = int(self.headers.get("Content-Length") or 0)
        raw_body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(raw_body.decode("utf-8"))
        except Exception:
            self._send_json(400, {"ok": False, "error": "잘못된 요청 형식입니다."})
            return

        uid = str(data.get("id") or "").strip()
        pw = str(data.get("pw") or "").strip()

        if parsed.path == "/api/login":
            if not uid or not pw:
                self._send_json(400, {"ok": False, "error": "아이디와 비밀번호를 모두 입력해 주세요."})
                return
            pw_err = validate_password_policy(pw)
            if pw_err:
                self._send_json(400, {"ok": False, "error": pw_err})
                return
            try:
                users = fetch_sheet_credentials()
            except Exception as exc:
                self._send_json(502, {"ok": False, "error": f"연결 실패: {exc}"})
                return
            if not users:
                self._send_json(401, {"ok": False, "error": "등록된 계정이 없습니다. 회원가입을 진행해 주세요."})
                return
            matched = next((u for u in users if u["id"] == uid and u["pw"] == pw), None)
            if matched:
                script_url = get_apps_script_url()
                if script_url:
                    threading.Thread(
                        target=lambda: post_to_apps_script(
                            script_url,
                            {"action": "updateLastLogin", "id": uid, "lastLogin": now_kst_str()},
                        ),
                        daemon=True,
                    ).start()
                self._send_json(200, {"ok": True, "userId": uid, "nickname": matched.get("nickname") or uid})
                return
            self._send_json(401, {"ok": False, "error": "아이디 또는 비밀번호가 일치하지 않습니다."})
            return

        if parsed.path == "/api/register":
            nickname = str(data.get("nickname") or "").strip()
            if not uid or not nickname or not pw:
                self._send_json(400, {"ok": False, "error": "아이디, 활동명, 비밀번호를 모두 입력해 주세요."})
                return
            pw_err = validate_password_policy(pw)
            if pw_err:
                self._send_json(400, {"ok": False, "error": pw_err})
                return
            script_url = get_apps_script_url()
            if not script_url:
                self._send_json(
                    501,
                    {
                        "ok": False,
                        "error": "회원가입 데이터를 Google 시트에 저장하려면 Apps Script 웹 앱 URL을 data/sheet_config.json에 연결해야 합니다.",
                    },
                )
                return
            try:
                users = fetch_sheet_credentials()
                if any(u["id"] == uid for u in users):
                    self._send_json(409, {"ok": False, "error": "이미 사용 중인 아이디입니다."})
                    return
                ts = now_kst_str()
                res_obj = post_to_apps_script(
                    script_url,
                    {
                        "action": "register",
                        "id": uid,
                        "pw": pw,
                        "nickname": nickname,
                        "joinedAt": ts,
                        "lastLogin": ts,
                    },
                )
                if res_obj.get("ok"):
                    self._send_json(200, {"ok": True, "userId": uid, "nickname": nickname})
                else:
                    self._send_json(400, {"ok": False, "error": res_obj.get("error") or "가입 저장 실패"})
            except Exception as exc:
                self._send_json(502, {"ok": False, "error": f"저장 오류: {exc}"})
            return

        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/api/exam-schedule":
            try:
                rows = fetch_exam_schedule()
                self._send_json(200, {"ok": True, "rows": rows})
            except Exception as exc:
                self._send_json(502, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/tts":
            params = urllib.parse.parse_qs(parsed.query)
            q = (params.get("q") or [""])[0]
            try:
                audio = fetch_female_tts(q)
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(audio)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.send_header("X-TTS-Provider", "edge-tts-sunhi-female")
                self.end_headers()
                self.wfile.write(audio)
            except Exception as exc:
                msg = str(exc).encode("utf-8", errors="replace")
                self.send_response(502)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Length", str(len(msg)))
                self.end_headers()
                self.wfile.write(msg)
            return

        if parsed.path == "/favicon.ico" and not os.path.exists(os.path.join(ROOT_DIR, "favicon.ico")):
            self.send_response(204)
            self.end_headers()
            return

        super().do_GET()


def main():
    port = int(os.environ.get("PORT", "8765"))
    handler = partial(HanjaRequestHandler, directory=ROOT_DIR)
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    print(f"Serving Hanja Exam App + Google Sheet Auth + SunHiNeural TTS on http://127.0.0.1:{port}/index.html", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
