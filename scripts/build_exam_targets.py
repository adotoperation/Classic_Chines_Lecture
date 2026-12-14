import collections
import json
import os
import re
import sys
import unicodedata
import zipfile
import openpyxl

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
CACHE_DIR = os.path.join(DATA_DIR, "cache")

EXAM_ROOT = r"C:\Users\stone\Desktop\workspace\한자검정준비 앱"
EOMUN_DB_PATH = os.path.join(EXAM_ROOT, "한자DB", "한국어문회_한자검정시험_배정한자_통합표.xlsx")
DAEHAN_DB_PATH = os.path.join(EXAM_ROOT, "한자DB", "대한검정회_한자급수자격검정_배정한자_통합표.xlsx")
EOMUN_WORD_PATH = os.path.join(EXAM_ROOT, "기출문제", "한자어문회", "한국어문회_기출기반_급수별_학습단어장.xlsx")
DAEHAN_WORD_PATH = os.path.join(EXAM_ROOT, "기출문제", "대한검정회", "대한검정회_기출기반_급수별_학습단어장.xlsx")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_all


def nfkc(s: str) -> str:
    return unicodedata.normalize("NFKC", s)


# Official 15 grades for 한국어문회 (8급 -> 특급)
EOMUN_GRADES = [
    ("8",        "8급"),
    ("7ii",      "7급II"),
    ("7",        "7급"),
    ("6ii",      "6급II"),
    ("6",        "6급"),
    ("5ii",      "5급II"),
    ("5",        "5급"),
    ("4ii",      "4급II"),
    ("4",        "4급"),
    ("3ii",      "3급II"),
    ("3",        "3급"),
    ("2",        "2급"),
    ("1",        "1급"),
    ("special2", "특급II"),
    ("special",  "특급"),
]

# Official 14 grades for 대한검정회 (8급 -> 사범)
DAEHAN_GRADES = [
    ("8",      "8급"),
    ("7",      "7급"),
    ("6",      "6급"),
    ("jun5",   "준5급"),
    ("5",      "5급"),
    ("jun4",   "준4급"),
    ("4",      "4급"),
    ("jun3",   "준3급"),
    ("3",      "3급"),
    ("jun2",   "준2급"),
    ("2",      "2급"),
    ("jun1",   "준1급"),
    ("1",      "1급"),
    ("sabeom", "사범"),
]

KANGXI_RADS = [nfkc(chr(0x2F00 + i)) for i in range(214)]
EXTRA_RADICAL_NAMES = {
    **build_all.RADICAL_NAMES,
    "网": "그물 망",
    "𦥑": "절구 구",
}


def load_excel_db(path: str):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb["한자별 통합표"]
    rows = ws.iter_rows(values_only=True)
    headers = []
    for row in rows:
        if row and row[0] == "번호":
            headers = [str(c).strip() if c is not None else "" for c in row]
            break
    header_idx = {h: i for i, h in enumerate(headers) if h}
    db = {}
    for idx, row in enumerate(rows, 1):
        if not row or not row[1]:
            continue
        ch = nfkc(str(row[1]).strip())
        if len(ch) != 1:
            continue
        fg = str(row[3] or "").strip()
        col_i = header_idx.get(fg, -1)
        fg_cell = str(row[col_i] or "").strip() if col_i >= 0 and col_i < len(row) else ""
        db[ch] = {
            "order": idx,
            "jaeum": str(row[2] or "").strip(),
            "first": fg,
            "first_sub": str(row[4] or "").strip(),
            "grade_cell": fg_cell,
        }
    return db


def load_org_char_freq(word_path: str):
    """Count past-exam frequency per character from the organization's past-exam workbook."""
    freq = collections.Counter()
    if not os.path.exists(word_path):
        return freq
    wb = openpyxl.load_workbook(word_path, read_only=True, data_only=True)
    for sn in wb.sheetnames:
        ws = wb[sn]
        for row in ws.iter_rows(min_row=5, values_only=True):
            if not row or not row[1]:
                continue
            w = nfkc(str(row[1]).strip())
            try:
                cnt = int(row[3] or 1)
            except Exception:
                cnt = 1
            for ch in set(w):
                if "\u4e00" <= ch <= "\u9fff" or "\u3400" <= ch <= "\u4dbf":
                    freq[ch] += cnt
    return freq


def load_local_strokes_and_dicts(all_chars: set):
    nfkc_map = {c: nfkc(c) for c in all_chars}
    lookup_set = set(all_chars) | set(nfkc_map.values())
    for c in all_chars:
        v = build_all.VARIANT_FALLBACKS.get(c)
        if v:
            lookup_set.add(v)

    raw_sources = {}
    strokes_out = {}
    remaining = set(all_chars)

    for name, url in build_all.STROKE_SOURCES:
        txt = build_all.fetch_cached(url, f"{name}.txt")
        raw_sources[name] = txt
        parsed = build_all.parse_ndjson_map(txt, lookup_set)
        for ch in list(remaining):
            obj = parsed.get(ch) or parsed.get(nfkc_map[ch])
            if obj and obj.get("strokes") and obj.get("medians"):
                strokes_out[ch] = build_all.normalize_top_down(obj, name)
                remaining.remove(ch)

    if remaining:
        for name, txt in raw_sources.items():
            needed_vars = {build_all.VARIANT_FALLBACKS[c] for c in remaining if c in build_all.VARIANT_FALLBACKS}
            if not needed_vars:
                break
            parsed = build_all.parse_ndjson_map(txt, needed_vars)
            for ch in list(remaining):
                v = build_all.VARIANT_FALLBACKS.get(ch)
                if v and v in parsed and parsed[v].get("strokes"):
                    strokes_out[ch] = build_all.normalize_top_down(parsed[v], f"{name}-variant:{v}")
                    remaining.remove(ch)

    if remaining & {"屛", "玆", "畓", "凊", "煒", "磻", "輶"}:
        synth = build_all.synthesize_specials(raw_sources)
        for ch in list(remaining):
            if ch in synth:
                strokes_out[ch] = synth[ch]
                remaining.remove(ch)

    unihan_path = os.path.join(CACHE_DIR, "Unihan.zip")
    if os.path.exists(unihan_path) and remaining:
        unihan_variants = {}
        with zipfile.ZipFile(unihan_path) as z:
            for line in z.open("Unihan_Variants.txt"):
                s = line.decode("utf-8")
                if not s.startswith("#") and s.strip():
                    p = s.strip().split("\t")
                    if len(p) >= 3:
                        ch = nfkc(chr(int(p[0][2:], 16)))
                        if ch in remaining:
                            for tok in p[2].split():
                                cp = tok.split("<")[0]
                                if cp.startswith("U+"):
                                    unihan_variants.setdefault(ch, []).append(nfkc(chr(int(cp[2:], 16))))
        needed_uv = {v for ch in remaining for v in unihan_variants.get(ch, [])}
        if needed_uv:
            for name, txt in raw_sources.items():
                parsed = build_all.parse_ndjson_map(txt, needed_uv)
                for ch in list(remaining):
                    for v in unihan_variants.get(ch, []):
                        if v in parsed and parsed[v].get("strokes") and parsed[v].get("medians"):
                            strokes_out[ch] = build_all.normalize_top_down(parsed[v], f"{name}-uvar:{v}")
                            remaining.remove(ch)
                            break

    dict_meta = {}
    for name, url in build_all.DICT_SOURCES:
        txt = build_all.fetch_cached(url, f"{name}.txt")
        parsed = build_all.parse_ndjson_map(txt, lookup_set)
        for ch in all_chars:
            if ch in dict_meta:
                continue
            obj = parsed.get(ch) or parsed.get(build_all.VARIANT_FALLBACKS.get(ch, ""))
            if obj:
                dict_meta[ch] = {
                    "radical": obj.get("radical", ""),
                    "definition": obj.get("definition", ""),
                }

    return strokes_out, dict_meta


def load_unihan_metadata(all_chars: set):
    unihan_path = os.path.join(CACHE_DIR, "Unihan.zip")
    k_hangul, k_def, k_rad, k_strokes, k_variants = {}, {}, {}, {}, {}
    unihan_kh_all = {}
    if not os.path.exists(unihan_path):
        return k_hangul, k_def, k_rad, k_strokes, k_variants, unihan_kh_all

    with zipfile.ZipFile(unihan_path) as z:
        for line in z.open("Unihan_Readings.txt"):
            s = line.decode("utf-8")
            if s.startswith("#") or not s.strip():
                continue
            p = s.strip().split("\t")
            if len(p) < 3:
                continue
            ch = nfkc(chr(int(p[0][2:], 16)))
            if p[1] == "kHangul":
                unihan_kh_all[ch] = p[2]
                if ch in all_chars:
                    k_hangul[ch] = p[2]
            elif p[1] == "kDefinition" and ch in all_chars:
                k_def[ch] = p[2]

        for line in z.open("Unihan_IRGSources.txt"):
            s = line.decode("utf-8")
            if s.startswith("#") or not s.strip():
                continue
            p = s.strip().split("\t")
            if len(p) < 3:
                continue
            ch = nfkc(chr(int(p[0][2:], 16)))
            if ch not in all_chars:
                continue
            if p[1] == "kRSUnicode" and ch not in k_rad:
                m = re.match(r"(\d+)'?\.", p[2].split()[0])
                if m:
                    r_idx = int(m.group(1))
                    if 1 <= r_idx <= 214:
                        k_rad[ch] = KANGXI_RADS[r_idx - 1]
            elif p[1] == "kTotalStrokes" and ch not in k_strokes:
                try:
                    k_strokes[ch] = int(p[2].split()[0])
                except Exception:
                    pass

        for line in z.open("Unihan_Variants.txt"):
            s = line.decode("utf-8")
            if s.startswith("#") or not s.strip():
                continue
            p = s.strip().split("\t")
            if len(p) < 3:
                continue
            ch = nfkc(chr(int(p[0][2:], 16)))
            if ch not in all_chars:
                continue
            for tok in p[2].split():
                cp = tok.split("<")[0]
                if cp.startswith("U+"):
                    k_variants.setdefault(ch, []).append(nfkc(chr(int(cp[2:], 16))))

    return k_hangul, k_def, k_rad, k_strokes, k_variants, unihan_kh_all


def parse_naver_pron(pron: str):
    if not pron:
        return "", ""
    first = re.split(r"[,;/]", pron)[0].strip()
    tokens = first.split()
    if len(tokens) >= 2:
        eum = re.sub(r"[^가-힣]", "", tokens[-1])
        hun = " ".join(tokens[:-1]).strip()
        if eum:
            return hun, eum
    if len(tokens) == 1:
        syl = re.sub(r"[^가-힣]", "", tokens[0])
        if syl:
            return "", syl
    return "", ""


def resolve_all_chars(all_chars: set, eomun_db: dict, daehan_db: dict, strokes_all: dict, dict_meta: dict, ex_index: dict):
    raw1800 = {x["hanja"]: x for x in json.load(open(os.path.join(DATA_DIR, "hanja_1800_raw.json"), "r", encoding="utf-8"))}
    _readings, single_gloss, _place_only, _freq_map = build_all.load_libhangul()
    naver_path = os.path.join(CACHE_DIR, "naver_hanja_chars.json")
    naver_cache = json.load(open(naver_path, "r", encoding="utf-8")) if os.path.exists(naver_path) else {}
    wikt_cache = {}
    for wfn in ("wikt_exam_chars.json", "wikt_1800.json"):
        wp = os.path.join(CACHE_DIR, wfn)
        if os.path.exists(wp):
            wikt_cache.update(json.load(open(wp, "r", encoding="utf-8")))

    k_hangul, k_def, k_rad, k_strokes, k_variants, unihan_kh_all = load_unihan_metadata(all_chars)

    char_meta = {}
    for ch in all_chars:
        nav = naver_cache.get(ch, {})
        nh, ne = parse_naver_pron(nav.get("pron", ""))
        if ch in raw1800:
            r = raw1800[ch]
            hun, eum, alts = r["hun"], r["eum"], r.get("altReadings", [])
        elif nh and ne:
            hun, eum, alts = nh, ne, []
        elif ch in single_gloss:
            ko, gl = single_gloss[ch][0]
            hun, eum, alts = build_all.extract_hun_from_libhangul_gloss(gl, ko), ko, []
        else:
            wt = wikt_cache.get(ch, "")
            mh = re.search(r"훈\s*=\s*([^|\n]+)", wt)
            me = re.search(r"음\s*=\s*([^|\n}]+)", wt)
            wh = build_all.clean_wiki_text(mh.group(1)).split(",")[0].split("/")[0].strip() if mh else ""
            we = build_all.clean_wiki_text(me.group(1)).split(",")[0].strip() if me else ""
            if we:
                hun, eum, alts = wh or k_def.get(ch, "").split(";")[0].strip() or "뜻", we, []
            else:
                kh_raw = k_hangul.get(ch, "")
                if not kh_raw:
                    for vc in k_variants.get(ch, []):
                        if vc in unihan_kh_all:
                            kh_raw = unihan_kh_all[vc]
                            break
                if kh_raw:
                    syl = kh_raw.split()[0].split(":")[0]
                    hun = k_def.get(ch, "").split(";")[0].strip() or "뜻"
                    eum, alts = syl or "음", []
                else:
                    ja = (eomun_db.get(ch) or {}).get("jaeum") or (daehan_db.get(ch) or {}).get("jaeum") or "음"
                    hun = k_def.get(ch, "").split(";")[0].strip() or "한자"
                    eum, alts = ne or ja, []

        dm = dict_meta.get(ch, {})
        nav_rad = nav.get("radical", "").strip()
        rad = dm.get("radical") or k_rad.get(ch, "") or (nav_rad[0] if nav_rad else "") or "?"
        sd = strokes_all.get(ch)
        scount = len(sd["s"]) if sd else (k_strokes.get(ch) or int(nav.get("stroke") or 0))
        char_meta[ch] = {
            "hanja": ch,
            "hun": hun,
            "eum": eum,
            "altReadings": alts,
            "radical": rad,
            "radicalName": EXTRA_RADICAL_NAMES.get(rad, nav_rad or rad),
            "strokeCount": scount,
            "examples": [{"w": e["w"], "r": e["r"], **({"d": e["d"]} if e.get("d") else {})} for e in ex_index.get(ch, [])[:4]],
        }
    return char_meta


def build_org_bundles(org_key, org_name, grade_specs, org_db, org_freq, char_meta, strokes_all):
    by_grade = collections.defaultdict(list)
    for ch, rec in org_db.items():
        by_grade[rec["first"]].append(ch)

    index_list = []
    total_chars = 0

    for slug, grade_name in grade_specs:
        chars = by_grade.get(grade_name, [])
        # Put past-exam tested characters first (descending frequency), then Excel index order
        chars.sort(key=lambda c: (-org_freq.get(c, 0), org_db[c]["order"]))
        total_chars += len(chars)

        items = []
        strokes_bundle = {}
        for seq_idx, ch in enumerate(chars, 1):
            cm = char_meta[ch]
            rec = org_db[ch]
            gcell = rec.get("grade_cell", "")
            if org_key == "eomun":
                is_write = "쓰기" in gcell
                exam_format = "write" if is_write else "obj"
                exam_format_label = f"해당 급수: {gcell or '읽기(객관식)'}"
                write_badge = (
                    f"쓰기: {rec['first_sub']}부터"
                    if rec["first_sub"] and rec["first_sub"] != "없음"
                    else "쓰기 미출제"
                )
                sub_tag = f" · 쓰기:{rec['first_sub']}" if rec["first_sub"] and rec["first_sub"] != "없음" else ""
                badge = f"한국어문회 {grade_name}{sub_tag}"
            else:
                is_write = "주관식" in gcell
                exam_format = "write" if is_write else "obj"
                exam_format_label = "해당 급수: 쓰기(주관식) + 객관식" if is_write else "해당 급수: 객관식"
                write_badge = (
                    ""
                    if is_write
                    else (f"주관식: {rec['first_sub']}부터" if rec["first_sub"] else "")
                )
                sub_tag = f" · 주관식:{rec['first_sub']}" if rec["first_sub"] else ""
                badge = f"대한검정회 {grade_name}{sub_tag}"

            ex_count = org_freq.get(ch, 0)
            char_entry = {
                **cm,
                "examBadge": badge,
            }
            items.append({
                "id": f"{org_key}-{slug}-{seq_idx:04d}",
                "seq": seq_idx,
                "word": ch,
                "reading": cm["eum"],
                "meaning": f"{cm['hun']} {cm['eum']}",
                "pairType": "single",
                "examFormat": exam_format,
                "examFormatLabel": exam_format_label,
                "writeBadge": write_badge,
                "examCount": ex_count,
                "chars": [char_entry],
            })
            if ch in strokes_all:
                strokes_bundle[ch] = {"s": strokes_all[ch]["s"], "m": strokes_all[ch]["m"]}

        # 20 characters per Step (하루 20자)
        steps = []
        for s_idx in range(0, len(items), 20):
            chunk = items[s_idx:s_idx + 20]
            step_num = (s_idx // 20) + 1
            steps.append({
                "step": step_num,
                "title": " · ".join(f"{it['word']}({it['chars'][0]['hun']} {it['chars'][0]['eum']})" for it in chunk[:3]),
                "pairs": chunk,
            })

        bundle_key = f"{org_key}:{slug}"
        bundle = {
            "meta": {
                "org": org_key,
                "orgName": org_name,
                "slug": slug,
                "level": bundle_key,
                "label": f"{grade_name}",
                "totalUniqueChars": len(chars),
                "totalPairs": len(items),
                "totalSteps": len(steps),
                "pastExamPairs": sum(1 for it in items if it["examCount"] > 0),
            },
            "steps": steps,
            "strokes": strokes_bundle,
        }
        fn = f"{org_key}-{slug}.js"
        p = os.path.join(DATA_DIR, fn)
        with open(p, "w", encoding="utf-8") as f:
            f.write("window.EXAM_DATA = window.EXAM_DATA || {};\n")
            f.write(f"window.EXAM_DATA[{json.dumps(bundle_key)}] = ")
            json.dump(bundle, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";\n")
        sz_kb = os.path.getsize(p) / 1024

        index_list.append({
            "slug": slug,
            "label": grade_name,
            "totalChars": len(chars),
            "totalSteps": len(steps),
            "file": f"data/{fn}",
        })
        print(f"  [{org_name}] {grade_name:6s} ({fn:20s}): {len(chars):4d} chars | {len(steps):2d} Steps | strokes={len(strokes_bundle)}/{len(chars)} | {sz_kb:.1f} KB")

    idx_var = "EOMUN_INDEX" if org_key == "eomun" else "DAEHAN_INDEX"
    idx_fn = f"{org_key}-index.js"
    with open(os.path.join(DATA_DIR, idx_fn), "w", encoding="utf-8") as f:
        f.write(f"window.{idx_var} = ")
        json.dump({"org": org_key, "orgName": org_name, "totalChars": total_chars, "grades": index_list}, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(f"==> {org_name} TOTAL: {total_chars} chars across {len(grade_specs)} grades ({idx_fn})\n")


def main():
    eomun_db = load_excel_db(EOMUN_DB_PATH)
    daehan_db = load_excel_db(DAEHAN_DB_PATH)
    eomun_freq = load_org_char_freq(EOMUN_WORD_PATH)
    daehan_freq = load_org_char_freq(DAEHAN_WORD_PATH)

    all_union = set(eomun_db) | set(daehan_db)
    print(f"Loaded DBs -> 한국어문회: {len(eomun_db)}, 대한검정회: {len(daehan_db)}, 합집합: {len(all_union)}")

    strokes_all, dict_meta = load_local_strokes_and_dicts(all_union)
    readings, _sg, place_only, freq_map = build_all.load_libhangul()
    krdict = json.load(open(os.path.join(CACHE_DIR, "krdict_hanja.json"), "r", encoding="utf-8"))

    # Build krdict examples index per char
    kr_by_char = collections.defaultdict(list)
    for w, entry in krdict.items():
        if w in place_only or build_all.is_krdict_place_name(entry) or len(set(w)) == 1:
            continue
        freq_val = freq_map.get(w, 0) % 1000000
        rank = (1 if len(w) == 2 else 0, entry.get("lvl", 0), freq_val)
        for ch in set(w):
            if ch in all_union:
                kr_by_char[ch].append((rank, entry))

    ex_index = collections.defaultdict(list)
    for ch in all_union:
        for _, entry in sorted(kr_by_char[ch], key=lambda x: x[0], reverse=True):
            if all(e["w"] != entry["w"] for e in ex_index[ch]):
                ex_index[ch].append({"w": entry["w"], "r": entry["r"], "d": entry.get("d", "")})
            if len(ex_index[ch]) >= 4:
                break

    char_meta = resolve_all_chars(all_union, eomun_db, daehan_db, strokes_all, dict_meta, ex_index)

    build_org_bundles("eomun", "한국어문회", EOMUN_GRADES, eomun_db, eomun_freq, char_meta, strokes_all)
    build_org_bundles("daehan", "대한검정회", DAEHAN_GRADES, daehan_db, daehan_freq, char_meta, strokes_all)


if __name__ == "__main__":
    main()
