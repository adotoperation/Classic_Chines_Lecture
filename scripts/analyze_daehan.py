import collections
import json
import os
import re
import unicodedata
import openpyxl
import pymupdf

BASE_WORK = r"C:\Users\stone\Desktop\workspace\한자검정준비 앱"
DAEHAN_DIR = os.path.join(BASE_WORK, "기출문제", "대한검정회")
DB_PATH = os.path.join(BASE_WORK, "한자DB", "대한검정회_한자급수자격검정_배정한자_통합표.xlsx")
OUT_XLSX = os.path.join(DAEHAN_DIR, "대한검정회_기출기반_급수별_학습단어장.xlsx")

LOCAL_CACHE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "cache")
KRDICT_PATH = os.path.join(LOCAL_CACHE, "krdict_hanja.json")
LIBHANGUL_PATH = os.path.join(LOCAL_CACHE, "libhangul_hanja.txt")

GRADES = ["1급", "준1급", "2급", "준2급", "3급", "준3급", "4급", "준4급", "5급", "준5급", "6급"]

META_STOPWORDS = {
    "漢字", "讀音", "訓音", "成語", "六書", "部首", "總劃", "反意語", "反義語", "類意語", "類義語",
    "類義字", "反義字", "同音異義", "同音異義語", "異音同字", "異音異字", "同字異音",
    "長音", "短音", "長短音", "略字", "本字", "俗字", "正字", "古字", "新字", "字音", "字典",
    "四聲", "平聲", "上聲", "去聲", "入聲", "韻字", "平仄", "押韻", "漢詩",
    "客觀式", "主觀式", "國家公認", "大韓檢定", "檢定會", "資格檢定", "試驗問題",
    "正解基準", "配點", "注意事項", "受驗番號", "應試部門", "答案紙", "說明", "相對", "뜻풀이",
}


def nfkc(s: str) -> str:
    return unicodedata.normalize("NFKC", s)


def load_daehan_db():
    wb = openpyxl.load_workbook(DB_PATH, read_only=True, data_only=True)
    ws = wb["한자별 통합표"]
    rows = ws.iter_rows(values_only=True)
    headers = []
    for row in rows:
        if row and row[0] == "번호":
            headers = [str(c).strip() if c is not None else "" for c in row]
            break

    grade_cols = {g: headers.index(g) for g in GRADES if g in headers}
    db = {}
    for row in rows:
        if not row or not row[1]:
            continue
        ch = nfkc(str(row[1]).strip())
        first_grade = str(row[3] or "").strip()
        first_subj = str(row[4] or "").strip()
        per_grade = {}
        for g, idx in grade_cols.items():
            per_grade[g] = str(row[idx] or "").strip()
        db[ch] = {
            "first": first_grade,
            "first_subj": first_subj,
            "per_grade": per_grade,
        }
    return db


def load_reading_dicts():
    kr = json.load(open(KRDICT_PATH, "r", encoding="utf-8")) if os.path.exists(KRDICT_PATH) else {}
    lib_readings = {}
    if os.path.exists(LIBHANGUL_PATH):
        for l in open(LIBHANGUL_PATH, "r", encoding="utf-8"):
            if not l.strip() or l.startswith("#"):
                continue
            p = l.split(":", 2)
            if len(p) >= 2 and 2 <= len(p[1].strip()) <= 4:
                lib_readings.setdefault(nfkc(p[1].strip()), p[0].strip())
    return kr, lib_readings


def select_grade_pdfs(grade: str):
    gdir = os.path.join(DAEHAN_DIR, grade)
    if not os.path.isdir(gdir):
        return []
    files = sorted(f for f in os.listdir(gdir) if f.lower().endswith(".pdf"))

    # Filter out misplaced files belonging to another grade
    valid = []
    for f in files:
        m_g = re.search(r"대한검정회\s+(준?\d급)\s+", f)
        if m_g and m_g.group(1) != grade:
            print(f"  [SKIP misplaced in {grade}] {f}")
            continue
        valid.append(f)

    # Group by base key (stripping "(문제)" and duplicate " (2)")
    by_key = {}
    for f in valid:
        is_q = "(문제)" in f
        key = f.replace("(문제)", "").replace(" (1)", "").replace(" (2)", "").strip()
        prev = by_key.get(key)
        # Prefer non-(문제) full file with answers/explanations; prefer (1) over (2)
        score = (0 if is_q else 2) + (0 if " (2)" in f else 1)
        if prev is None or score > prev[0]:
            m_rnd = re.search(r"(\d+회(?:\([^)]+\))?)", key)
            rnd_label = m_rnd.group(1) if m_rnd else key
            by_key[key] = (score, rnd_label, os.path.join(gdir, f))

    selected = sorted(by_key.values(), key=lambda x: x[1])
    return [(rnd, path) for _, rnd, path in selected]


def classify_section(header_line: str) -> str:
    h = header_line
    if any(k in h for k in ("한자쓰기", "한자로", "漢字로", "바르게쓴것", "알맞은漢字", "漢字를쓰")):
        return "한자쓰기"
    if any(k in h for k in ("讀音", "독음", "바르게읽", "읽은것", "讀音이나")):
        return "독음"
    if any(k in h for k in ("成語", "성어", "사자성어")):
        return "사자성어"
    if any(k in h for k in ("反意", "반의", "상대")):
        return "반의어"
    if any(k in h for k in ("類意", "類意", "유의", "비슷한뜻")):
        return "유의어"
    if any(k in h for k in ("同音", "동음")):
        return "동음이의어"
    if any(k in h for k in ("訓音", "훈음", "뜻과음")):
        return "훈음"
    if any(k in h for k in ("뜻", "의미", "속뜻", "풀이")):
        return "뜻풀이"
    return "기타"


def extract_pdf_words(pdf_path: str):
    doc = pymupdf.open(pdf_path)
    words = {}  # w -> {"reading": str, "types": set}
    cur_type = "기타"

    re_gloss = re.compile(r"◎([\u4e00-\u9fff]{2,4})\(([가-힣]{2,4})\)")
    re_hanja = re.compile(r"(?<![\u4e00-\u9fff])([\u4e00-\u9fff]{2,4})(?![\u4e00-\u9fff])")

    for pno in range(len(doc)):
        txt = nfkc(doc[pno].get_text("text"))
        # Skip cover page
        if pno == 0 and ("공지사항" in txt or "주의사항" in txt) and "[설명]" not in txt:
            continue

        for line in txt.splitlines():
            ls = line.strip()
            if not ls:
                continue
            if ls.startswith("※"):
                cur_type = classify_section(ls)
                continue

            # 1. Extract ◎漢字(독음) from [설명]
            for m in re_gloss.finditer(ls):
                w, r = m.group(1), m.group(2)
                if w in META_STOPWORDS or len(set(w)) == 1 and w in ("一一",):
                    continue
                rec = words.setdefault(w, {"reading": "", "types": set()})
                if not rec["reading"]:
                    rec["reading"] = r
                rec["types"].add(cur_type)

            # 2. Extract 2-4 char Hanja words in questions/choices/answers
            if any(skip in ls for skip in ("한자급수자격검정", "국가공인한자", "다음물음에맞는", "물음에알맞은", "바르지않은것은", "바르게읽은것은", "훈음이바른것은")):
                continue
            for m in re_hanja.finditer(ls):
                w = m.group(1)
                if w in META_STOPWORDS:
                    continue
                rec = words.setdefault(w, {"reading": "", "types": set()})
                rec["types"].add(cur_type)

    return words


def analyze_grade(grade: str, db: dict, kr: dict, lib_readings: dict):
    pdfs = select_grade_pdfs(grade)
    word_agg = {}  # w -> {"reading": str, "rounds": list, "types": set}

    for rnd, path in pdfs:
        found = extract_pdf_words(path)
        for w, info in found.items():
            rec = word_agg.setdefault(w, {"reading": "", "rounds": [], "types": set()})
            if not rec["reading"] and info["reading"]:
                rec["reading"] = info["reading"]
            if rnd not in rec["rounds"]:
                rec["rounds"].append(rnd)
            rec["types"].update(info["types"])

    rows_out = []
    for w, rec in word_agg.items():
        # Fill reading if missing
        reading = rec["reading"]
        if not reading:
            if w in kr:
                reading = kr[w]["r"]
            elif w in lib_readings:
                reading = lib_readings[w]

        # Check grade DB for writing vs reading
        all_writing = True
        char_badges = []
        for ch in w:
            info = db.get(ch)
            if not info:
                all_writing = False
                char_badges.append(f"{ch}(미배정)")
            else:
                g_mode = info["per_grade"].get(grade, "")
                if g_mode != "객관식+주관식":
                    all_writing = False
                subj_lbl = info["first_subj"] or "-"
                char_badges.append(f"{ch}({info['first']}/주관식:{subj_lbl})")

        study_mode = "쓰기" if all_writing else "읽기(객관식)"
        cnt = len(rec["rounds"])
        if cnt >= 3:
            prio = "최우선(3회+)"
        elif cnt == 2:
            prio = "중요(2회)"
        else:
            prio = "기본(1회)"

        types_str = ", ".join(sorted(t for t in rec["types"] if t != "기타") or ["기타"])
        rounds_str = ", ".join(rec["rounds"])

        rows_out.append({
            "word": w,
            "reading": reading or None,
            "count": cnt,
            "mode": study_mode,
            "priority": prio,
            "chars_info": ", ".join(char_badges),
            "types": types_str,
            "rounds": rounds_str,
        })

    # Sort: count desc -> 쓰기 first -> word
    rows_out.sort(key=lambda x: (-x["count"], 0 if x["mode"] == "쓰기" else 1, x["word"]))
    return len(pdfs), rows_out


def write_excel(summary_data: list, grade_sheets: dict):
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    wb = openpyxl.Workbook()
    ws_sum = wb.active
    ws_sum.title = "급수별 요약"

    # Shared styles matching 한국어문회 template
    font_title = Font(name="Malgun Gothic", size=14, bold=True, color="1B365D")
    font_sub = Font(name="Malgun Gothic", size=10, bold=False, color="4A5568")
    font_header = Font(name="Malgun Gothic", size=10, bold=True, color="FFFFFF")
    font_cell = Font(name="Malgun Gothic", size=10, bold=False, color="1A202C")
    font_bold = Font(name="Malgun Gothic", size=10, bold=True, color="1A202C")

    fill_header = PatternFill("solid", fgColor="1B365D")
    fill_zebra = PatternFill("solid", fgColor="F9FAFC")
    fill_total = PatternFill("solid", fgColor="EDF2F7")

    fill_write = PatternFill("solid", fgColor="E8F0FE")
    font_write = Font(name="Malgun Gothic", size=10, bold=True, color="1967D2")
    fill_read = PatternFill("solid", fgColor="FEF7E0")
    font_read = Font(name="Malgun Gothic", size=10, bold=True, color="B06000")

    fill_p3 = PatternFill("solid", fgColor="FCE8E6")
    font_p3 = Font(name="Malgun Gothic", size=10, bold=True, color="C5221F")
    fill_p2 = PatternFill("solid", fgColor="FEF3C7")
    font_p2 = Font(name="Malgun Gothic", size=10, bold=True, color="B45309")
    fill_p1 = PatternFill("solid", fgColor="F1F5F9")
    font_p1 = Font(name="Malgun Gothic", size=10, bold=False, color="475569")

    thin = Side(style="thin", color="CBD5E1")
    border_cell = Border(left=thin, right=thin, top=thin, bottom=thin)

    # Summary Sheet
    total_pdfs = sum(x["pdfs"] for x in summary_data)
    ws_sum["A1"] = "대한검정회 한자급수자격검정 기출기반 급수별 학습단어 요약"
    ws_sum["A1"].font = font_title
    ws_sum["A2"] = f"분석 범위: 6급 ~ 1급 기출문제 {total_pdfs}회분 × 대한검정회 배정한자 DB (4,999자) 대조"
    ws_sum["A2"].font = font_sub

    sum_headers = [
        "급수", "분석 회차(PDF)", "기출 고유 단어 수", "쓰기 학습 단어",
        "읽기(객관식) 단어", "쓰기 비율", "다빈도 단어(2회+)", "최다 빈출 단어", "최다 출제 횟수",
    ]
    for col_idx, h in enumerate(sum_headers, 1):
        c = ws_sum.cell(4, col_idx, h)
        c.font = font_header
        c.fill = fill_header
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = border_cell

    for idx, item in enumerate(summary_data):
        r = 5 + idx
        g = item["grade"]
        last_r = 4 + item["count"]
        vals = [
            g,
            item["pdfs"],
            f"=COUNTA('{g}'!B5:B{last_r})" if item["count"] else 0,
            f"=COUNTIF('{g}'!E5:E{last_r},\"쓰기\")" if item["count"] else 0,
            f"=COUNTIF('{g}'!E5:E{last_r},\"읽기(객관식)\")" if item["count"] else 0,
            f"=IF(C{r}>0,D{r}/C{r},0)",
            f"=COUNTIF('{g}'!D5:D{last_r},\">=2\")" if item["count"] else 0,
            f"=INDEX('{g}'!B5:B{last_r},1)" if item["count"] else "-",
            f"=MAX('{g}'!D5:D{last_r})" if item["count"] else 0,
        ]
        for col_idx, v in enumerate(vals, 1):
            c = ws_sum.cell(r, col_idx, v)
            c.font = font_bold if col_idx == 1 else font_cell
            if idx % 2 == 1:
                c.fill = fill_zebra
            c.border = border_cell
            c.alignment = Alignment(horizontal="center", vertical="center")
            if col_idx == 6:
                c.number_format = "0.0%"
            elif col_idx in (2, 3, 4, 5, 7, 9):
                c.number_format = "#,##0"

    tot_r = 5 + len(summary_data)
    tot_vals = [
        "합계 / 평균",
        f"=SUM(B5:B{tot_r-1})",
        f"=SUM(C5:C{tot_r-1})",
        f"=SUM(D5:D{tot_r-1})",
        f"=SUM(E5:E{tot_r-1})",
        f"=IF(C{tot_r}>0,D{tot_r}/C{tot_r},0)",
        f"=SUM(G5:G{tot_r-1})",
        "-",
        f"=MAX(I5:I{tot_r-1})",
    ]
    for col_idx, v in enumerate(tot_vals, 1):
        c = ws_sum.cell(tot_r, col_idx, v)
        c.font = font_bold
        c.fill = fill_total
        c.border = border_cell
        c.alignment = Alignment(horizontal="center", vertical="center")
        if col_idx == 6:
            c.number_format = "0.0%"
        elif col_idx in (2, 3, 4, 5, 7, 9):
            c.number_format = "#,##0"

    for col_idx, w in enumerate([12, 16, 18, 16, 18, 12, 18, 16, 16], 1):
        ws_sum.column_dimensions[get_column_letter(col_idx)].width = w

    # Individual Grade Sheets
    col_widths = [8, 16, 18, 11, 15, 13, 45, 26, 38]
    grade_headers = [
        "순번", "단어(한자)", "독음/참고", "출제 횟수", "학습 구분",
        "학습 우선순위", "구성 한자별 배정(최초출제/주관식)", "출제 유형", "출제 회차",
    ]

    for item in summary_data:
        g = item["grade"]
        rows = grade_sheets[g]
        ws = wb.create_sheet(title=g)
        ws["A1"] = f"대한검정회 {g} 기출 학습단어장 (총 {len(rows):,}개 단어 / {item['pdfs']}회분 기출 분석)"
        ws["A1"].font = font_title
        ws["A2"] = f"정렬: 출제 횟수(내림차순) → 학습 구분(쓰기 우선) → 단어순 | 기준: 단어 내 모든 한자가 {g} '객관식+주관식'이면 [쓰기], 그 외 [읽기(객관식)]"
        ws["A2"].font = font_sub

        for col_idx, h in enumerate(grade_headers, 1):
            c = ws.cell(4, col_idx, h)
            c.font = font_header
            c.fill = fill_header
            c.alignment = Alignment(horizontal="center", vertical="center")
            c.border = border_cell

        for idx, row in enumerate(rows, 1):
            r = 4 + idx
            vals = [
                idx, row["word"], row["reading"], row["count"],
                row["mode"], row["priority"], row["chars_info"], row["types"], row["rounds"],
            ]
            for col_idx, v in enumerate(vals, 1):
                c = ws.cell(r, col_idx, v)
                c.font = font_cell
                c.border = border_cell
                if idx % 2 == 0:
                    c.fill = fill_zebra

                if col_idx in (1, 4, 5, 6):
                    c.alignment = Alignment(horizontal="center", vertical="center")
                elif col_idx == 2:
                    c.alignment = Alignment(horizontal="center", vertical="center")
                    c.font = font_bold
                else:
                    c.alignment = Alignment(horizontal="left", vertical="center")

                if col_idx == 5:
                    if v == "쓰기":
                        c.fill = fill_write
                        c.font = font_write
                    else:
                        c.fill = fill_read
                        c.font = font_read
                elif col_idx == 6:
                    if v == "최우선(3회+)":
                        c.fill = fill_p3
                        c.font = font_p3
                    elif v == "중요(2회)":
                        c.fill = fill_p2
                        c.font = font_p2
                    else:
                        c.fill = fill_p1
                        c.font = font_p1

        last_r = 4 + len(rows)
        ws.auto_filter.ref = f"A4:I{max(last_r, 4)}"
        for col_idx, w in enumerate(col_widths, 1):
            ws.column_dimensions[get_column_letter(col_idx)].width = w

    wb.save(OUT_XLSX)
    print(f"\nSaved Excel workbook: {OUT_XLSX}")


def main():
    db = load_daehan_db()
    print(f"Loaded 대한검정회 배정한자 DB: {len(db)} chars")
    kr, lib_readings = load_reading_dicts()

    summary_data = []
    grade_sheets = {}
    for g in GRADES:
        pdf_cnt, rows = analyze_grade(g, db, kr, lib_readings)
        w_cnt = sum(1 for r in rows if r["mode"] == "쓰기")
        r_cnt = sum(1 for r in rows if r["mode"] == "읽기(객관식)")
        top_w = rows[0]["word"] if rows else "-"
        top_c = rows[0]["count"] if rows else 0
        print(f"  {g:>4}: PDFs={pdf_cnt:2d}, words={len(rows):4d}, 쓰기={w_cnt:4d}, 읽기={r_cnt:4d}, top={top_w}({top_c}회)")
        summary_data.append({"grade": g, "pdfs": pdf_cnt, "count": len(rows)})
        grade_sheets[g] = rows

    write_excel(summary_data, grade_sheets)


if __name__ == "__main__":
    main()
