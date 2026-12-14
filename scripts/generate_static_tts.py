import asyncio
import glob
import hashlib
import json
import os
import shutil
import edge_tts

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
AUDIO_DIR = os.path.join(BASE_DIR, "audio")
CACHE_SUNHI_DIR = os.path.join(DATA_DIR, "cache", "tts_sunhi")
os.makedirs(AUDIO_DIR, exist_ok=True)

VOICE_NAME = "ko-KR-SunHiNeural"


def norm(text: str) -> str:
    return " ".join(str(text).strip().split())


def collect_phrases():
    phrases = set()
    phrases.add("하늘 천, 땅 지")

    # 1. All eomun & daehan grade JS files
    for p in glob.glob(os.path.join(DATA_DIR, "eomun-*.js")) + glob.glob(os.path.join(DATA_DIR, "daehan-*.js")):
        if p.endswith("-index.js"):
            continue
        txt = open(p, "r", encoding="utf-8").read()
        pos = txt.index(" = ", txt.index("EXAM_DATA["))
        obj = json.loads(txt[pos + 3:].strip().rstrip(";"))
        for st in obj.get("steps", []):
            for pr in st.get("pairs", []):
                for ch in pr.get("chars", []):
                    hun = norm(ch.get("hun", ""))
                    eum = norm(ch.get("eum", ""))
                    if hun and eum:
                        phrases.add(norm(f"{hun} {eum}"))
                        phrases.add(hun)  # for hun-only notebook dictation!

    # 2. Cheonjamun JS
    cjm_path = os.path.join(DATA_DIR, "cheonjamun.js")
    if os.path.exists(cjm_path):
        txt = open(cjm_path, "r", encoding="utf-8").read()
        obj = json.loads(txt[txt.index("=") + 1:].strip().rstrip(";"))
        for u in obj.get("units", []):
            for v in u.get("verses", []):
                verse_parts = []
                for ch in v.get("chars", []):
                    t = norm(ch.get("ttsText", ""))
                    if t:
                        phrases.add(t)
                        verse_parts.append(t)
                    hun = norm(ch.get("hun", ""))
                    if hun:
                        phrases.add(hun)
                if verse_parts:
                    phrases.add(norm(", ".join(verse_parts)))

    return sorted(p for p in phrases if p)


async def synth_one(sem, text: str, rel_path: str, abs_path: str, counters: dict):
    # Copy from existing SunHi cache if present
    cache_key = hashlib.sha1(f"{VOICE_NAME}:{text}".encode("utf-8")).hexdigest()
    cached_file = os.path.join(CACHE_SUNHI_DIR, f"{cache_key}.mp3")
    if os.path.exists(abs_path) and os.path.getsize(abs_path) > 100:
        counters["done"] += 1
        return True
    if os.path.exists(cached_file) and os.path.getsize(cached_file) > 100:
        shutil.copy2(cached_file, abs_path)
        counters["done"] += 1
        return True

    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(text, VOICE_NAME)
                buf = bytearray()
                async for chunk in comm.stream():
                    if chunk.get("type") == "audio":
                        buf.extend(chunk["data"])
                if len(buf) > 100:
                    with open(abs_path, "wb") as f:
                        f.write(buf)
                    counters["done"] += 1
                    if counters["done"] % 250 == 0:
                        print(f"Progress: {counters['done']}/{counters['total']} generated", flush=True)
                    return True
            except Exception:
                await asyncio.sleep(0.8 * (attempt + 1))
        counters["failed"].append(text)
        return False


async def run_all():
    phrases = collect_phrases()
    print(f"Unique Korean TTS phrases collected: {len(phrases)}", flush=True)

    manifest = {}
    tasks = []
    sem = asyncio.Semaphore(14)
    counters = {"done": 0, "total": len(phrases), "failed": []}

    for text in phrases:
        h = hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]
        rel = f"audio/{h}.mp3"
        abs_p = os.path.join(AUDIO_DIR, f"{h}.mp3")
        manifest[text] = rel
        tasks.append(synth_one(sem, text, rel, abs_p, counters))

    await asyncio.gather(*tasks)

    # Retry any failed items serially at lower rate
    if counters["failed"]:
        print(f"Retrying {len(counters['failed'])} failed phrases serially...", flush=True)
        still_failed = []
        for text in counters["failed"]:
            rel = manifest[text]
            abs_p = os.path.join(BASE_DIR, rel)
            ok = await synth_one(asyncio.Semaphore(1), text, rel, abs_p, counters)
            if not ok:
                still_failed.append(text)
                manifest.pop(text, None)
        if still_failed:
            print("WARNING still failed:", still_failed[:10], flush=True)

    manifest_path = os.path.join(DATA_DIR, "audio-manifest.js")
    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write("window.AUDIO_MANIFEST = ")
        json.dump(manifest, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    total_bytes = sum(
        os.path.getsize(os.path.join(BASE_DIR, rel))
        for rel in manifest.values()
        if os.path.exists(os.path.join(BASE_DIR, rel))
    )
    print(
        f"DONE! Manifest entries={len(manifest)}, audio files={len(manifest)}, "
        f"total size={total_bytes / (1024*1024):.2f} MB, manifest={os.path.getsize(manifest_path)/1024:.1f} KB",
        flush=True,
    )


if __name__ == "__main__":
    asyncio.run(run_all())
