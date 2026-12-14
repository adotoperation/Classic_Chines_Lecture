import collections
import glob
import json
import os
import re
import unicodedata
import fitz
import openpyxl

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
CACHE_DIR = os.path.join(DATA_DIR, "cache")
EXAM_ROOT = r"C:\Users\stone\Desktop\workspace\한자검정준비 앱"
EOMUN_DB_PATH = os.path.join(EXAM_ROOT, "한자DB", "한국어문회_한자검정시험_배정한자_통합표.xlsx")
PDF_ROOT = os.path.join(EXAM_ROOT, "기출문제", "한자어문회")

TARGET_SLUGS = [
    ("8", "8급"),
    ("7ii", "7급II"),
    ("7", "7급"),
    ("6ii", "6급II"),
    ("6", "6급"),
]
SLUG_ORDER = {slug: idx for idx, (slug, _) in enumerate(TARGET_SLUGS)}
NAME_TO_ORDER = {name: idx for idx, (_, name) in enumerate(TARGET_SLUGS)}

# Official 한국어문회 blueprint matrix + passing cutoffs (70%)
BLUEPRINTS = {
    "8": {
        "label": "8급",
        "total": 50,
        "passScore": 35,
        "timeMinutes": 50,
        "sections": [
            {"key": "reading", "title": "독음 (漢字語의 讀音 쓰기)", "count": 24, "mode": "text"},
            {"key": "huneum", "title": "훈음 (漢字의 訓과 音 쓰기)", "count": 24, "mode": "text"},
            {"key": "stroke", "title": "필순 (획의 순서 고르기)", "count": 2, "mode": "choice"},
        ],
    },
    "7ii": {
        "label": "7급II",
        "total": 60,
        "passScore": 42,
        "timeMinutes": 50,
        "sections": [
            {"key": "reading", "title": "독음 (漢字語의 讀音 쓰기)", "count": 22, "mode": "text"},
            {"key": "huneum", "title": "훈음 (漢字의 訓과 音 쓰기)", "count": 30, "mode": "text"},
            {"key": "antonym", "title": "반의어·상대어", "count": 2, "mode": "choice"},
            {"key": "completion", "title": "완성형 (단어·문장 빈칸 채우기)", "count": 2, "mode": "choice"},
            {"key": "meaning", "title": "뜻풀이 (알맞은 한자어 찾기)", "count": 2, "mode": "choice"},
            {"key": "stroke", "title": "필순 (획의 순서 고르기)", "count": 2, "mode": "choice"},
        ],
    },
    "7": {
        "label": "7급",
        "total": 70,
        "passScore": 49,
        "timeMinutes": 50,
        "sections": [
            {"key": "reading", "title": "독음 (漢字語의 讀音 쓰기)", "count": 32, "mode": "text"},
            {"key": "huneum", "title": "훈음 (漢字의 訓과 音 쓰기)", "count": 30, "mode": "text"},
            {"key": "antonym", "title": "반의어·상대어", "count": 2, "mode": "choice"},
            {"key": "completion", "title": "완성형 (단어·문장 빈칸 채우기)", "count": 2, "mode": "choice"},
            {"key": "meaning", "title": "뜻풀이 (알맞은 한자어 찾기)", "count": 2, "mode": "choice"},
            {"key": "stroke", "title": "필순 (획의 순서 고르기)", "count": 2, "mode": "choice"},
        ],
    },
    "6ii": {
        "label": "6급II",
        "total": 80,
        "passScore": 56,
        "timeMinutes": 50,
        "sections": [
            {"key": "reading", "title": "독음 (漢字語의 讀音 쓰기)", "count": 32, "mode": "text"},
            {"key": "huneum", "title": "훈음 (漢字의 訓과 音 쓰기)", "count": 29, "mode": "text"},
            {"key": "antonym", "title": "반의어·상대어", "count": 2, "mode": "choice"},
            {"key": "completion", "title": "완성형 (단어·문장 빈칸 채우기)", "count": 2, "mode": "choice"},
            {"key": "meaning", "title": "뜻풀이 (알맞은 한자어 찾기)", "count": 2, "mode": "choice"},
            {"key": "writing", "title": "한자쓰기 (漢字語를 漢字로 쓰기)", "count": 10, "mode": "writing"},
            {"key": "stroke", "title": "필순 (획의 순서 고르기)", "count": 3, "mode": "choice"},
        ],
    },
    "6": {
        "label": "6급",
        "total": 90,
        "passScore": 63,
        "timeMinutes": 50,
        "sections": [
            {"key": "reading", "title": "독음 (漢字語의 讀音 쓰기)", "count": 33, "mode": "text"},
            {"key": "huneum", "title": "훈음 (漢字의 訓과 音 쓰기)", "count": 22, "mode": "text"},
            {"key": "antonym", "title": "반의어·상대어", "count": 3, "mode": "choice"},
            {"key": "synonym", "title": "동의어·유의어", "count": 2, "mode": "choice"},
            {"key": "homonym", "title": "동음이의어 (소리는 같고 뜻이 다른 한자)", "count": 2, "mode": "choice"},
            {"key": "completion", "title": "완성형 (성어·단어 빈칸 채우기)", "count": 3, "mode": "choice"},
            {"key": "meaning", "title": "뜻풀이 (알맞은 한자어 찾기)", "count": 2, "mode": "choice"},
            {"key": "writing", "title": "한자쓰기 (漢字語를 漢字로 쓰기)", "count": 20, "mode": "writing"},
            {"key": "stroke", "title": "필순 (획의 순서 고르기)", "count": 3, "mode": "choice"},
        ],
    },
}

# Verified antonym & synonym pairs (pairs whose chars both sit within grade <= 6급 get kept per grade)
CURATED_ANTONYMS = [
    ("男", "女"), ("東", "西"), ("老", "少"), ("上", "下"), ("冬", "夏"),
    ("大", "小"), ("父", "母"), ("兄", "弟"), ("白", "黑"), ("先", "後"),
    ("內", "外"), ("長", "短"), ("弱", "強"), ("古", "今"), ("遠", "近"),
    ("和", "戰"), ("言", "行"), ("祖", "孫"), ("生", "死"), ("出", "入"),
    ("問", "答"), ("明", "暗"), ("天", "地"), ("晝", "夜"), ("左", "右"),
    ("前", "後"), ("有", "無"), ("公", "私"), ("新", "舊"), ("始", "終"),
    ("同", "異"), ("勝", "敗"), ("多", "少"), ("高", "低"), ("重", "輕"),
    ("開", "閉"), ("進", "退"), ("動", "靜"), ("冷", "溫"), ("君", "臣"),
    ("正", "反"), ("得", "失"), ("貴", "賤"), ("苦", "樂"), ("加", "減"),
    ("昇", "降"), ("春", "秋"), ("首", "尾"), ("善", "惡"), ("美", "醜"),
    ("興", "亡"), ("終", "始"), ("賞", "罰"), ("合", "分"), ("來", "去"),
    ("表", "裏"), ("公", "私"), ("利", "害"), ("陰", "陽"), ("主", "客"),
]

CURATED_SYNONYMS = [
    ("區", "分"), ("衣", "服"), ("言", "語"), ("道", "路"), ("家", "屋"),
    ("學", "習"), ("歌", "唱"), ("國", "邦"), ("始", "初"), ("安", "便"),
    ("力", "氣"), ("年", "歲"), ("書", "冊"), ("明", "光"), ("多", "衆"),
    ("問", "題"), ("見", "視"), ("樹", "木"), ("林", "森"), ("話", "言"),
    ("友", "朋"), ("思", "念"), ("全", "完"), ("永", "久"), ("眞", "實"),
    ("愛", "好"), ("心", "意"), ("地", "土"), ("海", "洋"), ("身", "體"),
    ("名", "稱"), ("發", "起"), ("高", "崇"), ("空", "虛"), ("作", "製"),
]

CURATED_IDIOMS_6 = [
    ("生死苦樂", 1, "死", "죽을 사", "삶과 죽음, 괴로움과 즐거움을 통틀어 이르는 말."),
    ("千萬多幸", 2, "多", "많을 다", "아주 다행함."),
    ("晝夜長川", 3, "川", "내 천", "밤낮으로 쉬지 아니하고 연달아."),
    ("東問西答", 2, "西", "서녘 서", "묻는 말에 대하여 엉뚱한 대답을 함."),
    ("男女老少", 2, "老", "늙을 로", "남자와 여자, 늙은이와 젊은이를 통틀어 이르는 말."),
    ("山川草木", 2, "草", "풀 초", "산과 내, 풀과 나무 등 온갖 자연."),
    ("大韓民國", 2, "民", "백성 민", "우리나라의 정식 국호."),
    ("春夏秋冬", 2, "秋", "가을 추", "봄·여름·가을·겨울의 네 계절."),
    ("百戰百勝", 3, "勝", "이길 승", "백 번 싸워 백 번 모두 이김."),
    ("一心同體", 2, "同", "한가지 동", "마음을 하나로 하여 한 몸처럼 움직임."),
    ("以心傳心", 2, "傳", "전할 전", "말을 쓰지 않아도 마음에서 마음으로 뜻이 통함."),
    ("十中八九", 2, "八", "여덟 팔", "열 가운데 여덟이나 아홉 정도로 거의 대부분."),
    ("先公後私", 1, "公", "공변될 공", "공적인 일을 먼저 하고 사적인 일은 뒤로 미룸."),
    ("同苦同樂", 1, "苦", "쓸 고", "괴로움도 즐거움도 함께함."),
    ("自業自得", 2, "自", "스스로 자", "자기가 저지른 일의 결과를 자기가 받음."),
    ("有口無言", 2, "無", "없을 무", "입은 있으나 변명할 말이 없음."),
    ("見物生心", 2, "生", "날 생", "보배나 좋은 물건을 보니 가지고 싶은 마음이 생김."),
    ("九死一生", 2, "生", "살 생", "아홉 번 죽을 뻔하다 한 번 겨우 살아남."),
    ("四面春風", 2, "春", "봄 춘", "사방에서 봄바람이 불듯 누구에게나 호감을 삼."),
    ("百發百中", 3, "中", "가운데/맞힐 중", "백 번 쏘아 백 번 다 과녁에 맞힘."),
    ("九牛一毛", 2, "一", "한 일", "아홉 마리 소의 털 하나처럼 아주 작은 부분."),
    ("讀書三昧", 1, "書", "글 서", "다른 생각을 잊고 책 읽기에만 푹 빠짐."),
    ("東西南北", 2, "南", "남녘 남", "온 사방의 방향."),
    ("父母兄弟", 2, "兄", "맏 형", "아버지와 어머니, 형과 아우."),
]


def nfkc(s: str) -> str:
    return unicodedata.normalize("NFKC", s or "")


def is_cjk(ch: str) -> bool:
    return len(ch) == 1 and ("\u4e00" <= ch <= "\u9fff" or "\u3400" <= ch <= "\u4dbf")


def initial_dueum_variants(reading: str):
    """Return spelling variants for Korean initial-sound rules (두음법칙) + exact reading."""
    variants = {reading}
    if not reading:
        return variants
    # Map common Hanja word initial shifts (녀<->여, 뇨<->요, 녀/년, 량<->양, 력<->역, 로<->노, 락<->낙, 례<->예, 리<->이, 래<->내, 륙<->육, 률<->율)
    first = reading[0]
    rest = reading[1:]
    pairs = [
        ("녀", "여"), ("뇨", "요"), ("뉴", "유"), ("니", "이"),
        ("랴", "야"), ("려", "여"), ("례", "예"), ("료", "요"), ("류", "유"), ("리", "이"),
        ("라", "나"), ("락", "낙"), ("란", "난"), ("랄", "날"), ("람", "남"), ("랍", "납"),
        ("랑", "낭"), ("래", "내"), ("랭", "냉"), ("로", "노"), ("록", "녹"), ("론", "논"),
        ("롱", "농"), ("뢰", "뇌"), ("루", "누"), ("류", "뉴"), ("륙", "육"), ("률", "율"),
        ("륭", "융"), ("륵", "늑"), ("름", "늠"), ("릉", "능"),
    ]
    for a, b in pairs:
        if first == a:
            variants.add(b + rest)
        elif first == b:
            variants.add(a + rest)
    return variants


def load_8to6_chars():
    """Load the 300 cumulative chars (8급..6급) plus stroke & writing grades."""
    wb = openpyxl.load_workbook(EOMUN_DB_PATH, read_only=True, data_only=True)
    ws = wb["한자별 통합표"]
    rows = ws.iter_rows(values_only=True)
    for row in rows:
        if row and row[0] == "번호":
            break
    db_grade = {}
    db_write = {}
    for row in rows:
        if not row or not row[1]:
            continue
        ch = nfkc(str(row[1]).strip())
        fg = str(row[3] or "").strip()
        fw = str(row[4] or "").strip()
        if fg in NAME_TO_ORDER:
            db_grade[ch] = NAME_TO_ORDER[fg]
            db_write[ch] = NAME_TO_ORDER.get(fw, 99)

    chars = {}
    for slug, grade_name in TARGET_SLUGS:
        path = os.path.join(DATA_DIR, f"eomun-{slug}.js")
        txt = open(path, "r", encoding="utf-8").read()
        pos = txt.index(" = ", txt.index("EXAM_DATA["))
        bundle = json.loads(txt[pos + 3:].strip().rstrip(";"))
        strokes = bundle.get("strokes", {})
        for st in bundle["steps"]:
            for pr in st["pairs"]:
                c = pr["chars"][0]
                ch = c["hanja"]
                sd = strokes.get(ch, {"s": [], "m": []})
                chars[ch] = {
                    "hanja": ch,
                    "hun": c["hun"],
                    "eum": c["eum"],
                    "altHuns": [],
                    "gradeSlug": slug,
                    "gradeLabel": grade_name,
                    "gradeOrder": db_grade.get(ch, SLUG_ORDER[slug]),
                    "writeOrder": db_write.get(ch, 99),
                    "radical": c.get("radical", ""),
                    "strokeCount": c.get("strokeCount") or len(sd.get("s", [])),
                    "s": sd.get("s", []),
                    "m": sd.get("m", []),
                }
    return chars


def extract_pdf_questions():
    """Parse all 33 PDFs in 6급2 (17) and 6급 (16) and extract verified items."""
    pdfs = []
    for folder in ("6급2", "6급"):
        for p in sorted(glob.glob(os.path.join(PDF_ROOT, folder, "*.pdf"))):
            pdfs.append((folder, p))

    reading_items = {}      # word -> {word, sentence, reading, src}
    writing_items = {}      # word -> {word, targetKo, sentence, reading, src}
    meaning_items = {}      # (word, gloss)
    completion_items = {}   # prompt -> {...}
    antonym_pairs = set()
    synonym_pairs = set()
    homonym_pairs = set()
    pdf_huns = collections.defaultdict(set)

    for folder, path in pdfs:
        doc = fitz.open(path)
        fname = os.path.basename(path)
        m_rnd = re.search(r"(\d+회)", fname)
        src = f"{'6급II' if folder == '6급2' else '6급'} {m_rnd.group(1) if m_rnd else ''}".strip()

        q_text = "\n".join(doc[i].get_text("text") for i in range(min(4, len(doc))))
        a_text = "\n".join(doc[i].get_text("text") for i in range(4, len(doc)))

        # Parse answers
        ans = {}
        for m in re.finditer(r"(?m)^(\d{1,2})\s*\n([^\n]+)", a_text):
            qnum = int(m.group(1))
            val = nfkc(m.group(2).strip())
            if val in ("번호", "정답", "답안란", "채점란"):
                continue
            ans[qnum] = val

        # Parse individual questions [N] ... up to next [N+1] or [問
        q_blocks = {}
        for m in re.finditer(r"\[\s*(\d{1,2})\s*\](.*?)(?=\[\s*\d{1,2}\s*\]|\[問|♣|$)", q_text, re.S):
            qnum = int(m.group(1))
            body = " ".join(m.group(2).split())
            body = re.sub(r"\(사\)한국어문회[^-]*-\s*\d+\s*-", "", body)
            body = re.sub(r"\(社\)韓國語文會[^-]*-\s*\d+\s*-", "", body)
            body = re.sub(r"\s*(?:6[급級](?:II|Ⅱ)?\s*\*\*\*|\*\*\*\s*6[급級]|\d+\s*문항\s*/\s*\d+\s*분|시험일자\s*:|\*\s*성명|성명\(|수험번호|<계속>|<끝>).*$", "", body)
            q_blocks[qnum] = " ".join(body.split()).strip()

        # Find section ranges from [問 X-Y] (titles frequently wrap across 2-3 lines before <보기> or [Q])
        sec_ranges = []
        for m in re.finditer(r"\[問\s*(\d+)-(\d+)\]\s*(.*?)(?=<보기>|\[\s*\d+\s*\])", q_text, re.S):
            sec_ranges.append((int(m.group(1)), int(m.group(2)), " ".join(m.group(3).split())))

        for start_q, end_q, title in sec_ranges:
            for qnum in range(start_q, end_q + 1):
                qbody = q_blocks.get(qnum, "")
                aval = ans.get(qnum, "")
                if not qbody or not aval:
                    continue

                if "讀" in title or "독음" in title or ("音을" in title and "訓" not in title and "훈" not in title):
                    cjk_words = re.findall(r"[\u4e00-\u9fff\u3400-\u4dbf]{2,}", nfkc(qbody))
                    kr_ans = re.sub(r"[^가-힣/ ]", "", aval).split("/")[0].strip()
                    if len(cjk_words) == 1 and len(cjk_words[0]) == 2 and len(kr_ans) == 2:
                        w = cjk_words[0]
                        if w not in reading_items:
                            reading_items[w] = {"word": w, "reading": kr_ans, "sentence": nfkc(qbody), "src": src}

                elif ("訓" in title or "훈" in title) and "음" in title.lower():
                    ch = nfkc(qbody).strip()
                    if is_cjk(ch) and ("/" in aval or " " in aval):
                        first_seg = aval.split("|")[0].split("(")[0].strip()
                        parts = first_seg.split()
                        if len(parts) >= 2:
                            hun_raw = " ".join(parts[:-1])
                            for h in hun_raw.split("/"):
                                h = h.strip()
                                if h:
                                    pdf_huns[ch].add(h)

                elif "반대" in title or "상대" in title:
                    m_choice = re.search(r"([①②③④⑤])", aval)
                    if m_choice:
                        sym = m_choice.group(1)
                        m_head = re.match(r"^([\u4e00-\u9fff])\s*:", nfkc(qbody))
                        if m_head:
                            c1 = m_head.group(1)
                            opts = dict(re.findall(r"([①②③④])\s*([\u4e00-\u9fff])", nfkc(qbody)))
                            if sym in opts:
                                antonym_pairs.add((c1, opts[sym]))
                        else:
                            for p_sym, a_ch, b_ch in re.findall(r"([①②③④])\s*([\u4e00-\u9fff])\s*[↔↔\-]\s*([\u4e00-\u9fff])", nfkc(qbody)):
                                if p_sym != sym:
                                    antonym_pairs.add((a_ch, b_ch))

                elif "같거나" in title or "비슷" in title:
                    m_choice = re.search(r"([①②③④])", aval)
                    m_head = re.match(r"^([\u4e00-\u9fff])\s*:", nfkc(qbody))
                    if m_choice and m_head:
                        c1 = m_head.group(1)
                        opts = dict(re.findall(r"([①②③④])\s*([\u4e00-\u9fff])", nfkc(qbody)))
                        if m_choice.group(1) in opts:
                            synonym_pairs.add((c1, opts[m_choice.group(1)]))

                elif "소리" in title and "뜻" in title:
                    m_choice = re.search(r"([①②③④])", aval)
                    m_head = re.match(r"^([\u4e00-\u9fff])\s*:", nfkc(qbody))
                    if m_choice and m_head:
                        c1 = m_head.group(1)
                        opts = dict(re.findall(r"([①②③④])\s*([\u4e00-\u9fff])", nfkc(qbody)))
                        if m_choice.group(1) in opts:
                            homonym_pairs.add((c1, opts[m_choice.group(1)]))

                elif "漢字로" in title or "한자로" in title or ("漢字" in title and "쓰" in title):
                    w = nfkc(aval).strip()
                    if re.fullmatch(r"[\u4e00-\u9fff]{2}", w) and re.search(r"[가-힣]", qbody):
                        if w not in writing_items:
                            writing_items[w] = {"word": w, "sentence": nfkc(qbody), "src": src}

    return reading_items, writing_items, antonym_pairs, synonym_pairs, homonym_pairs, pdf_huns


def main():
    chars = load_8to6_chars()
    reading_pdf, writing_pdf, antonym_pdf, synonym_pdf, homonym_pdf, pdf_huns = extract_pdf_questions()

    # Attach extracted altHuns cleanly
    for ch, hset in pdf_huns.items():
        if ch in chars:
            base_huns = set(chars[ch]["hun"].split("/"))
            extra = sorted(h for h in hset if h not in base_huns and re.fullmatch(r"[가-힣\s]+", h))
            if extra:
                chars[ch]["altHuns"] = extra[:4]

    krdict = json.load(open(os.path.join(CACHE_DIR, "krdict_hanja.json"), "r", encoding="utf-8"))

    # Helper to find the underlined/target Korean word in a PDF writing sentence
    def find_target_ko(word: str, sentence: str) -> str:
        c1, c2 = chars.get(word[0]), chars.get(word[1])
        if not c1 or not c2:
            return ""
        cand_readings = []
        for r1 in initial_dueum_variants(c1["eum"]):
            for r2 in initial_dueum_variants(c2["eum"]):
                cand_readings.append(r1 + r2)
        if word in krdict and krdict[word].get("r"):
            cand_readings.insert(0, krdict[word]["r"])
        for r in cand_readings:
            if r in sentence:
                return r
        return cand_readings[0] if cand_readings else ""

    # Enrich PDF writing items with targetKo and reading
    valid_writing_pdf = []
    for w, item in writing_pdf.items():
        if w[0] not in chars or w[1] not in chars:
            continue
        tko = find_target_ko(w, item["sentence"])
        if tko and tko in item["sentence"]:
            sent_marked = item["sentence"].replace(tko, f"【{tko}】", 1)
            valid_writing_pdf.append({
                "word": w,
                "reading": krdict.get(w, {}).get("r") or tko,
                "targetKo": tko,
                "sentence": sent_marked,
                "src": item["src"],
                "maxGrade": max(chars[w[0]]["gradeOrder"], chars[w[1]]["gradeOrder"]),
                "maxWrite": max(chars[w[0]]["writeOrder"], chars[w[1]]["writeOrder"]),
            })

    # Clean real dictionary 2-char words made exclusively from our 300 chars
    dict_words = []
    for w, entry in krdict.items():
        w = nfkc(w)
        if len(w) != 2 or w[0] == w[1] or w[0] not in chars or w[1] not in chars:
            continue
        r = entry.get("r", "").strip()
        d = (entry.get("d", "") or "").strip()
        if not r or not d or len(r) != 2:
            continue
        if any(bad in d for bad in ("고장", "지명", "성씨", "강 이름", "산 이름", "군 이름", "시 이름")):
            continue
        mg = max(chars[w[0]]["gradeOrder"], chars[w[1]]["gradeOrder"])
        mw = max(chars[w[0]]["writeOrder"], chars[w[1]]["writeOrder"])
        dict_words.append({"word": w, "reading": r, "gloss": d, "lvl": entry.get("lvl", 0), "maxGrade": mg, "maxWrite": mw})
    dict_words.sort(key=lambda x: (-x["lvl"], x["maxGrade"], x["word"]))

    # Prepare cumulative reading pool from PDFs + krdict sentences
    pdf_reading_list = []
    for w, item in reading_pdf.items():
        if w[0] in chars and w[1] in chars:
            pdf_reading_list.append({
                "word": w,
                "reading": item["reading"],
                "sentence": item["sentence"],
                "src": item["src"],
                "maxGrade": max(chars[w[0]]["gradeOrder"], chars[w[1]]["gradeOrder"]),
            })

    all_antonyms = list({tuple(sorted((a, b))) for a, b in list(antonym_pdf) + CURATED_ANTONYMS if a in chars and b in chars and a != b})
    all_synonyms = list({tuple(sorted((a, b))) for a, b in list(synonym_pdf) + CURATED_SYNONYMS if a in chars and b in chars and a != b})

    # Compute homonym pairs inside 8급..6급
    by_eum = collections.defaultdict(list)
    for ch, cinfo in chars.items():
        by_eum[cinfo["eum"]].append(ch)
    all_homonyms = list({
        tuple(sorted((a, b)))
        for a, b in list(homonym_pdf)
        if a in chars and b in chars and a != b and chars[a]["eum"] == chars[b]["eum"]
    })
    seen_hom = set(all_homonyms)
    for eum, clist in by_eum.items():
        if len(clist) >= 2:
            for i in range(len(clist)):
                for j in range(i + 1, len(clist)):
                    pair = tuple(sorted((clist[i], clist[j])))
                    if pair not in seen_hom:
                        seen_hom.add(pair)
                        all_homonyms.append(pair)

    pools = {}
    for g_idx, (slug, g_label) in enumerate(TARGET_SLUGS):
        # 1. Reading pool
        r_pool = [it for it in pdf_reading_list if it["maxGrade"] <= g_idx]
        seen_rw = {it["word"] for it in r_pool}
        for dw in dict_words:
            if dw["maxGrade"] <= g_idx and dw["word"] not in seen_rw:
                seen_rw.add(dw["word"])
                gloss_short = dw["gloss"].split(";")[0].rstrip(".")
                r_pool.append({
                    "word": dw["word"],
                    "reading": dw["reading"],
                    "sentence": f"다음 한자어 {dw['word']}({gloss_short})의 독음을 쓰세요.",
                    "src": "사전 기출유형",
                })

        # 2. Huneum pool (all cumulative chars in grade <= g_idx)
        hu_pool = [ch for ch, ci in chars.items() if ci["gradeOrder"] <= g_idx]

        # 3. Antonyms
        ant_pool = [
            [a, b] for a, b in all_antonyms
            if chars[a]["gradeOrder"] <= g_idx and chars[b]["gradeOrder"] <= g_idx
        ]

        # 4. Synonyms (only used for 6급)
        syn_pool = [
            [a, b] for a, b in all_synonyms
            if chars[a]["gradeOrder"] <= g_idx and chars[b]["gradeOrder"] <= g_idx
        ]

        # 5. Homonyms (only used for 6급)
        hom_pool = [
            [a, b] for a, b in all_homonyms
            if chars[a]["gradeOrder"] <= g_idx and chars[b]["gradeOrder"] <= g_idx
        ]

        # 6. Completion (4-char idioms at 6급 + 2-char word blanking from dict_words)
        comp_pool = []
        if slug == "6":
            for idiom, blank_idx, ans_ch, _hu, desc in CURATED_IDIOMS_6:
                if all(c in chars and chars[c]["gradeOrder"] <= g_idx for c in idiom):
                    masked = "".join("(  )" if i == blank_idx else idiom[i] for i in range(4))
                    comp_pool.append({
                        "masked": masked,
                        "answerChar": ans_ch,
                        "fullWord": idiom,
                        "reading": "".join(chars[c]["eum"] for c in idiom),
                        "desc": desc,
                    })
        for dw in dict_words[:220]:
            if dw["maxGrade"] <= g_idx and dw["lvl"] >= 1:
                w = dw["word"]
                comp_pool.append({
                    "masked": f"(  ){w[1]}",
                    "answerChar": w[0],
                    "fullWord": w,
                    "reading": dw["reading"],
                    "desc": dw["gloss"].split(";")[0],
                })
                comp_pool.append({
                    "masked": f"{w[0]}(  )",
                    "answerChar": w[1],
                    "fullWord": w,
                    "reading": dw["reading"],
                    "desc": dw["gloss"].split(";")[0],
                })

        # 7. Meaning pool (뜻풀이: definition -> 2-char Hanja word)
        mean_pool = [
            {"word": dw["word"], "reading": dw["reading"], "meaning": dw["gloss"].split(";")[0].strip()}
            for dw in dict_words
            if dw["maxGrade"] <= g_idx and 6 <= len(dw["gloss"].split(";")[0].strip()) <= 48
        ]

        # 8. Writing pool (6급II and 6급: strict writeOrder <= g_idx)
        w_pool = []
        if slug in ("6ii", "6"):
            w_pool = [it for it in valid_writing_pdf if it["maxGrade"] <= g_idx and it["maxWrite"] <= g_idx]
            seen_ww = {it["word"] for it in w_pool}
            for dw in dict_words:
                if dw["maxGrade"] <= g_idx and dw["maxWrite"] <= g_idx and dw["word"] not in seen_ww:
                    seen_ww.add(dw["word"])
                    gloss_short = dw["gloss"].split(";")[0].rstrip(".")
                    w_pool.append({
                        "word": dw["word"],
                        "reading": dw["reading"],
                        "targetKo": dw["reading"],
                        "sentence": f"다음 뜻에 해당하는 【{dw['reading']}】({gloss_short})을(를) 한자로 쓰세요.",
                        "src": "사전 쓰기유형",
                    })

        pools[slug] = {
            "reading": r_pool,
            "huneum": hu_pool,
            "antonym": ant_pool,
            "synonym": syn_pool,
            "homonym": hom_pool,
            "completion": comp_pool,
            "meaning": mean_pool,
            "writing": w_pool,
        }
        bp = BLUEPRINTS[slug]
        print(
            f"[{g_label:5s}] total={bp['total']} | reading={len(r_pool)} (pdf={sum(1 for x in r_pool if x['src']!='사전 기출유형')}), "
            f"huneum={len(hu_pool)}, antonym={len(ant_pool)}, synonym={len(syn_pool)}, homonym={len(hom_pool)}, "
            f"completion={len(comp_pool)}, meaning={len(mean_pool)}, writing={len(w_pool)} (pdf={sum(1 for x in w_pool if x['src']!='사전 쓰기유형')})"
        )

    out_obj = {
        "org": "eomun",
        "grades": [{"slug": s, "label": l} for s, l in TARGET_SLUGS],
        "blueprints": BLUEPRINTS,
        "chars": chars,
        "pools": pools,
    }
    out_path = os.path.join(DATA_DIR, "mock-eomun-8to6.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("window.MOCK_BANK_EOMUN = ")
        json.dump(out_obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(f"Wrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


if __name__ == "__main__":
    main()
