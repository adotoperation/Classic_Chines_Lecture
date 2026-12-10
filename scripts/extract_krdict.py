import concurrent.futures
import html
import json
import os
import re
import urllib.request

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(BASE_DIR, "data", "cache")
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(CACHE_DIR, exist_ok=True)

HEADERS = {"User-Agent": "ClassicalChineseLectureBuilder/1.0 (educational-project)"}
KRDICT_URLS = [
    f"https://raw.githubusercontent.com/spellcheck-ko/korean-dict-nikl/master/krdict/{i:03d}.xml"
    for i in range(1, 12)
]
LEVEL_SCORE = {"초급": 3, "중급": 2, "고급": 1}

RE_ENTRY = re.compile(r"<LexicalEntry\b.*?</LexicalEntry>", re.S)
RE_LEX_UNIT = re.compile(r'<feat\s+att="lexicalUnit"\s+val="([^"]*)"')
RE_POS = re.compile(r'<feat\s+att="partOfSpeech"\s+val="([^"]*)"')
RE_WRITTEN = re.compile(r'<feat\s+att="writtenForm"\s+val="([^"]*)"')
RE_ORIGIN = re.compile(r'<feat\s+att="origin"\s+val="([^"]*)"')
RE_LEVEL = re.compile(r'<feat\s+att="vocabularyLevel"\s+val="([^"]*)"')
RE_DEF = re.compile(r'<Sense\b[^>]*>.*?<feat\s+att="definition"\s+val="([^"]*)"', re.S)


def download_and_parse(url: str):
    req = urllib.request.Request(url, headers=HEADERS)
    text = urllib.request.urlopen(req, timeout=90).read().decode("utf-8", errors="replace")
    entries = []
    for m in RE_ENTRY.finditer(text):
        block = m.group(0)
        # Cut off <Equivalent> sections early for speed and cleanliness
        eq_pos = block.find("<Equivalent>")
        head = block[:eq_pos] if eq_pos != -1 else block

        lu_m = RE_LEX_UNIT.search(head)
        if not lu_m or lu_m.group(1) != "단어":
            continue
        pos_m = RE_POS.search(head)
        pos = pos_m.group(1) if pos_m else ""
        if pos in ("접사", "어미", "조사"):
            continue

        orig_m = RE_ORIGIN.search(head)
        writ_m = RE_WRITTEN.search(head)
        if not orig_m or not writ_m:
            continue

        origin = html.unescape(orig_m.group(1)).strip()
        written = html.unescape(writ_m.group(1)).strip()
        if not origin or not written:
            continue

        stem = written
        if stem.endswith(("하다", "되다")) and len(stem) >= 4:
            stem = stem[:-2]

        if not re.fullmatch(r"[\u4e00-\u9fff]{2,3}", origin):
            continue
        if not re.fullmatch(r"[가-힣]{2,3}", stem) or len(stem) != len(origin):
            continue

        lvl_m = RE_LEVEL.search(head)
        lvl = LEVEL_SCORE.get(lvl_m.group(1) if lvl_m else "", 0)

        def_m = RE_DEF.search(head)
        defn = " ".join(html.unescape(def_m.group(1)).split()).strip() if def_m else ""

        entries.append((origin, stem, lvl, pos, defn))
    return url.rsplit("/", 1)[-1], entries


def main():
    print("Downloading and parsing krdict 001..011.xml ...")
    by_hanja = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for fname, items in pool.map(download_and_parse, KRDICT_URLS):
            print(f"  Parsed {fname}: {len(items)} 2-3 char Hanja entries")
            for origin, stem, lvl, pos, defn in items:
                prev = by_hanja.get(origin)
                pos_bonus = 1 if pos == "명사" else 0
                score = (lvl, pos_bonus, 1 if defn else 0)
                if prev is None or score > prev["_score"]:
                    by_hanja[origin] = {
                        "w": origin,
                        "r": stem,
                        "lvl": lvl,
                        "pos": pos,
                        "d": defn,
                        "_score": score,
                    }

    out = {}
    for k, v in by_hanja.items():
        v.pop("_score", None)
        out[k] = v

    out_path = os.path.join(CACHE_DIR, "krdict_hanja.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    print(f"Saved {len(out)} unique krdict 2-3 char Hanja words to {out_path}")

    raw_1800 = json.load(open(os.path.join(DATA_DIR, "hanja_1800_raw.json"), "r", encoding="utf-8"))
    chars_1800 = {x["hanja"] for x in raw_1800}
    cnt = {c: 0 for c in chars_1800}
    for w in out:
        for c in set(w):
            if c in cnt:
                cnt[c] += 1
    zero = sorted(c for c, n in cnt.items() if n == 0)
    one = sum(1 for n in cnt.values() if n == 1)
    two_plus = sum(1 for n in cnt.values() if n >= 2)
    print(f"1800 Hanja coverage in krdict -> >=2 words: {two_plus}, 1 word: {one}, 0 words: {len(zero)}")
    print("Sample 0-word chars:", zero[:30])


if __name__ == "__main__":
    main()
