import json
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")


def load_js_global(filename: str, prefix: str):
    path = os.path.join(DATA_DIR, filename)
    text = open(path, "r", encoding="utf-8").read().strip()
    assert text.startswith(prefix), f"{filename} missing prefix {prefix}"
    json_str = text[len(prefix):].rstrip(";")
    return json.loads(json_str)


def main():
    mid = load_js_global("hanja-middle.js", "window.HANJA_MIDDLE = ")
    high = load_js_global("hanja-high.js", "window.HANJA_HIGH = ")
    st_mid = load_js_global("strokes-middle.js", "window.STROKES_MIDDLE = ")
    st_high = load_js_global("strokes-high.js", "window.STROKES_HIGH = ")
    cjm = load_js_global("cheonjamun.js", "window.CHEONJAMUN = ")
    st_cjm = load_js_global("strokes-cheonjamun.js", "window.STROKES_CHEONJAMUN = ")
    st_bas = load_js_global("strokes-basics.js", "window.STROKES_BASICS = ")

    def check_level(ds, strokes, label):
        assert len(ds["days"]) == 45
        pairs = [p for d in ds["days"] for p in d["pairs"]]
        assert len(pairs) == 450
        chars = []
        for d in ds["days"]:
            assert len(d["pairs"]) == 10
            for p in d["pairs"]:
                assert p["word"] and len(p["word"]) == 2 and p["reading"] and p["meaning"]
                for c in p["chars"]:
                    ch = c["hanja"]
                    chars.append(ch)
                    assert c["hun"] and c["eum"], f"Missing hun/eum for {ch}"
                    assert c["radical"] and c["radicalName"], f"Missing radical for {ch}"
                    sd = strokes[ch]
                    assert len(sd["s"]) == len(sd["m"]) == c["strokeCount"] > 0
        assert len(chars) == 900 and len(set(chars)) == 900
        return set(chars)

    mid_set = check_level(mid, st_mid, "Middle")
    high_set = check_level(high, st_high, "High")
    assert len(mid_set & high_set) == 0
    assert len(mid_set | high_set) == 1800

    p0 = mid["days"][0]["pairs"][0]
    assert p0["word"] == "日月" and p0["reading"] == "일월"
    er = st_mid["二"]
    y1 = sum(pt[1] for pt in er["m"][0]) / len(er["m"][0])
    y2 = sum(pt[1] for pt in er["m"][1]) / len(er["m"][1])
    assert y1 < y2

    # Cheonjamun assertions
    assert len(cjm["units"]) == 50
    cjm_char_count = 0
    cjm_unique = set()
    for u in cjm["units"]:
        assert len(u["verses"]) == 5
        for v in u["verses"]:
            assert len(v["chars"]) == 4
            for c in v["chars"]:
                cjm_char_count += 1
                ch = c["hanja"]
                cjm_unique.add(ch)
                assert c["hun"] and c["eum"] and c["ttsText"], f"Missing Cheonjamun fields for {ch}"
                sd = st_cjm[ch]
                assert len(sd["s"]) == len(sd["m"]) == c["strokeCount"] > 0
    assert cjm_char_count == 1000
    v1 = cjm["units"][0]["verses"][0]
    assert v1["hanja4"] == "天地玄黃" and v1["reading4"] == "천지현황"
    assert [c["ttsText"] for c in v1["chars"]] == ["하늘 천", "땅 지", "검을 현", "누를 황"]

    # Basics assertions
    for ch in ["永", "三", "工", "川", "州", "十", "干", "人", "八", "木", "小", "水", "山", "月", "同", "國", "日", "田", "回", "中", "母"]:
        assert ch in st_bas and len(st_bas[ch]["s"]) > 0

    print("ALL DATASET ASSERTIONS PASSED!")
    print(f"1800 Hanja: Middle={mid['meta']['wordPairs']}/450 words, High={high['meta']['wordPairs']}/450 words, 1800/1800 strokes")
    print(f"Cheonjamun: {len(cjm['units'])} units, {cjm_char_count} chars ({len(cjm_unique)} unique), {len(st_cjm)} stroke glyphs")
    print(f"Cheonjamun Verse 1: {v1['hanja4']} ({v1['reading4']}) -> {[c['ttsText'] for c in v1['chars']]}")
    print(f"Basics stroke bundle: {len(st_bas)} glyphs")


if __name__ == "__main__":
    main()
