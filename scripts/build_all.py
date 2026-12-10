import collections
import json
import os
import re
import time
import unicodedata
import urllib.parse
import urllib.request

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(BASE_DIR, "data", "cache")
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(CACHE_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

HEADERS = {"User-Agent": "ClassicalChineseLectureBuilder/1.0 (educational-project)"}

STROKE_SOURCES = [
    ("graphicsKo", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/graphicsKo.txt"),
    ("graphicsZhHant", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/graphicsZhHant.txt"),
    ("graphicsJa", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/graphicsJa.txt"),
    ("graphicsZhHans", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/graphicsZhHans.txt"),
    ("makemeahanzi", "https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt"),
]

DICT_SOURCES = [
    ("dictionaryKo", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/dictionaryKo.txt"),
    ("dictionaryZhHant", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/dictionaryZhHant.txt"),
    ("dictionaryZhHans", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/dictionaryZhHans.txt"),
    ("dictionaryJa", "https://raw.githubusercontent.com/parsimonhi/animCJK/master/dictionaryJa.txt"),
]

# Common CJK variant fallbacks for stroke order lookup
VARIANT_FALLBACKS = {
    "為": "爲", "爲": "為",
    "眞": "真", "真": "眞",
    "說": "説", "説": "說",
    "遙": "遥", "遥": "遙",
    "雞": "鷄", "鷄": "雞",
    "悅": "悦", "悦": "悅",
    "恆": "恒", "恒": "恆",
    "恥": "耻", "耻": "恥",
    "群": "羣", "羣": "群",
    "峰": "峯", "峯": "峰",
    "岡": "崗", "崗": "岡",
    "默": "黙", "黙": "默",
    "條": "条",
    "溫": "温", "温": "溫",
    "勳": "勲", "勲": "勳",
    "步": "歩", "歩": "步",
    "綠": "緑", "緑": "綠",
    "畫": "画",
    "畵": "畫",
    "飡": "餐",
    "廣": "広",
    "鹽": "塩",
    "寫": "写",
    "實": "実",
    "發": "発",
    "體": "体",
    "樂": "楽",
    "圖": "図",
    "氣": "気",
    "聲": "声",
    "圓": "円",
    "會": "会",
    "學": "学",
    "國": "国",
    "變": "変",
    "處": "処",
    "點": "点",
    "盡": "尽",
    "歸": "帰",
    "萬": "万",
    "與": "与",
    "餘": "余",
    "兩": "両",
    "滿": "満",
    "歷": "歴",
    "總": "総",
    "續": "続",
    "讀": "読",
    "賣": "売",
    "聽": "聴",
    "覺": "覚",
    "醫": "医",
    "證": "証",
    "轉": "転",
    "傳": "伝",
    "團": "団",
    "嚴": "厳",
    "對": "対",
    "專": "専",
    "應": "応",
    "懷": "懐",
    "戰": "戦",
    "數": "数",
    "斷": "断",
    "榮": "栄",
    "權": "権",
    "檢": "検",
    "歸": "帰",
    "濟": "済",
    "營": "営",
    "獨": "独",
    "獻": "献",
    "當": "当",
    "疊": "畳",
    "縣": "県",
    "總": "総",
    "經": "経",
    "繪": "絵",
    "繼": "継",
    "觀": "観",
    "譯": "訳",
    "議": "議",
    "讓": "譲",
    "豐": "豊",
    "輕": "軽",
    "邊": "辺",
    "鐵": "鉄",
    "顯": "顕",
    "驗": "験",
    "體": "体",
    "龜": "亀",
    "龍": "竜",
    "黽": "黾",
}

RADICAL_NAMES = {
    "一": "한 일", "丨": "뚫을 곤", "丶": "점 주", "丿": "삐침 별", "乙": "새 을", "亅": "갈고리 궐",
    "二": "두 이", "亠": "돼지해머리 두", "人": "사람 인", "亻": "사람인변(人)", "儿": "어진사람인발",
    "入": "들 입", "八": "여덟 팔", "冂": "멀경몸", "冖": "민갓머리", "冫": "이수변(얼음 빙)",
    "几": "안석 궤", "凵": "위튼입구", "刀": "칼 도", "刂": "선칼도방(刀)", "力": "힘 력",
    "勹": "쌀 포", "匕": "비수 비", "匚": "터진입구", "匸": "감출 혜", "十": "열 십",
    "卜": "점 복", "卩": "병부 절", "厂": "민엄호", "厶": "마늘 모", "又": "또 우",
    "口": "입 구", "囗": "큰입구몸", "土": "흙 토", "士": "선비 사", "夂": "뒤져올 치",
    "夊": "천천히걸을 쇠", "夕": "저녁 석", "大": "큰 대", "女": "계집 녀", "子": "아들 자",
    "宀": "갓머리", "寸": "마디 촌", "小": "작을 소", "尢": "절름발이 왕", "尸": "주검 시",
    "屮": "왼손 좌", "山": "뫼 산", "川": "내 천", "巛": "개미허리(川)", "工": "장인 공",
    "己": "몸 기", "巾": "수건 건", "干": "방패 간", "幺": "작을 요", "广": "엄호",
    "廴": "민책받침", "廾": "스물입발", "弋": "주살 익", "弓": "활 궁", "彐": "튼가로왈",
    "彡": "터럭 삼", "彳": "두인변", "心": "마음 심", "忄": "심방변(心)", "戈": "창 과",
    "戶": "지게 호", "户": "지게 호", "手": "손 수", "扌": "재방변(手)", "支": "지탱할 지",
    "攴": "칠 복", "攵": "등글월문(攴)", "文": "글월 문", "斗": "말 두", "斤": "도끼 근",
    "方": "모 방", "无": "이미 기", "日": "날 일", "曰": "가로 왈", "月": "달 월",
    "木": "나무 목", "欠": "하품 흠", "止": "그칠 지", "歹": "죽을 사 변", "殳": "갖은등글월문",
    "毋": "말 무", "比": "견줄 비", "毛": "털 모", "氏": "성씨 씨", "气": "기운 기",
    "水": "물 수", "氵": "삼수변(水)", "火": "불 화", "灬": "연화발(火)", "爪": "손톱 조",
    "爫": "손톱조머리", "父": "아비 부", "爻": "점괘 효", "爿": "장수장변", "片": "조각 편",
    "牙": "어금니 아", "牛": "소 우", "牜": "소우변", "犬": "개 견", "犭": "개사슴록변(犬)",
    "玄": "검을 현", "玉": "구슬 옥", "王": "구슬옥변(玉)", "瓜": "오이 과", "瓦": "기와 와",
    "甘": "달 감", "生": "날 생", "用": "쓸 용", "田": "밭 전", "疋": "짝 필",
    "疒": "병질엄", "癶": "필발머리", "白": "흰 백", "皮": "가죽 피", "皿": "그릇 명",
    "目": "눈 목", "矛": "창 모", "矢": "화살 시", "石": "돌 석", "示": "보일 시",
    "礻": "보일시변(示)", "禸": "짐승발자국 유", "禾": "벼 화", "穴": "구멍 혈", "立": "설 립",
    "竹": "대 죽", "⺮": "대죽머리", "米": "쌀 미", "糸": "실 사", "糹": "실사변",
    "缶": "장군 부", "網": "그물 망", "罒": "그물망머리(網)", "羊": "양 양", "羽": "깃 우",
    "老": "늙을 로", "而": "말이을 이", "耒": "쟁기 뢰", "耳": "귀 이", "聿": "붓 율",
    "肉": "고기 육", "臣": "신하 신", "自": "스스로 자", "至": "이를 지", "臼": "절구 구",
    "舌": "혀 설", "舛": "어그러질 천", "舟": "배 주", "艮": "머무를 간", "色": "빛 색",
    "艸": "풀 초", "艹": "초두머리(艸)", "虍": "범호엄", "虫": "벌레 충", "血": "피 혈",
    "行": "다닐 행", "衣": "옷 의", "衤": "옷의변(衣)", "襾": "덮을 아", "西": "덮을아(西)",
    "見": "볼 견", "角": "뿔 각", "言": "말씀 언", "訁": "말씀언변", "谷": "골 곡",
    "豆": "콩 두", "豕": "돼지 시", "豸": "갖은돼지시변", "貝": "조개 패", "赤": "붉을 적",
    "走": "달릴 주", "足": "발 족", "⻊": "발족변", "身": "몸 신", "車": "수레 거",
    "辛": "매울 신", "辰": "별 진", "辵": "쉬엄쉬엄갈 착", "辶": "책받침(辵)", "邑": "고을 읍",
    "阝": "좌부변/우부방", "酉": "닭 유", "釆": "분별할 변", "里": "마을 리", "金": "쇠 금",
    "釒": "쇠금변", "長": "길 장", "門": "문 문", "阜": "언덕 부", "隶": "미칠 이",
    "隹": "새 추", "雨": "비 우", "靑": "푸를 청", "青": "푸를 청", "非": "아닐 비",
    "面": "낯 면", "革": "가죽 혁", "韋": "다룸가죽 위", "韭": "부추 구", "音": "소리 음",
    "頁": "머리 혈", "風": "바람 풍", "飛": "날 비", "食": "밥 식", "飠": "밥식변",
    "首": "머리 수", "香": "향기 향", "馬": "말 마", "骨": "뼈 골", "高": "높을 고",
    "髟": "터럭발", "鬥": "싸울 투", "鬯": "울창주 창", "鬲": "다리굽은솥 력", "鬼": "귀신 귀",
    "魚": "물고기 어", "鳥": "새 조", "鹵": "소금밭 로", "鹿": "사슴 록", "麥": "보리 맥",
    "麻": "삼 마", "黃": "누를 황", "黍": "기장 서", "黑": "검을 흑", "黹": "바느질 치",
    "黽": "맹꽁이 맹", "鼎": "솥 정", "鼓": "북 고", "鼠": "쥐 서", "鼻": "코 비",
    "齊": "가지런할 제", "齒": "이 치", "龍": "용 룡", "龜": "거북 귀", "龠": "피리 약",
}

CURATED_MIDDLE = [
    ("日月", "일월", "해와 달. 또는 세월."),
    ("天地", "천지", "하늘과 땅. 온 세상."),
    ("山川", "산천", "산과 내를 아울러 이르는 말."),
    ("父母", "부모", "아버지와 어머니를 아울러 이르는 말."),
    ("男女", "남녀", "남자와 여자."),
    ("東西", "동서", "동쪽과 서쪽."),
    ("南北", "남북", "남쪽과 북쪽."),
    ("春夏", "춘하", "봄과 여름."),
    ("秋冬", "추동", "가을과 겨울."),
    ("大小", "대소", "큰 것과 작은 것. 또는 크기."),
    ("上下", "상하", "위와 아래."),
    ("左右", "좌우", "왼쪽과 오른쪽."),
    ("前後", "전후", "앞과 뒤."),
    ("晝夜", "주야", "낮과 밤."),
    ("學校", "학교", "학생들을 가르치고 교육하는 기관."),
    ("讀書", "독서", "책을 읽음."),
    ("國家", "국가", "일정한 영토와 국민, 주권을 가진 나라."),
    ("平和", "평화", "전쟁이나 다툼 없이 평온하고 화목한 상태."),
    ("自由", "자유", "남에게 얽매이지 않고 스스로 결정하고 행동할 수 있는 상태."),
    ("親舊", "친구", "가깝게 오래 사귄 벗."),
    ("兄弟", "형제", "형과 아우."),
    ("姉妹", "자매", "언니와 누이동생."),
    ("草木", "초목", "풀과 나무."),
    ("花鳥", "화조", "꽃과 새."),
    ("風雨", "풍우", "바람과 비."),
    ("水火", "수화", "물과 불."),
    ("金銀", "금은", "금과 은."),
    ("身體", "신체", "사람의 몸."),
    ("耳目", "이목", "귀와 눈. 남의 관심이나 시선."),
    ("手足", "수족", "손과 발."),
    ("言語", "언어", "생각이나 느낌을 나타내는 말과 글."),
    ("文字", "문자", "말을 적는 데 쓰는 글자."),
    ("自然", "자연", "사람의 힘이 더해지지 않은 산·강·바다·생물 등의 세상."),
    ("社會", "사회", "사람들이 모여 공동생활을 이루는 집단과 관계."),
    ("經濟", "경제", "재화를 생산·분배·소비하는 활동."),
    ("政治", "정치", "나라를 다스리고 질서를 세우는 일."),
    ("文化", "문화", "인류가 만들어 가꾸어 온 정신적·물질적 양식."),
    ("科學", "과학", "자연과 사회 현상의 원리를 탐구하는 학문."),
    ("運動", "운동", "몸을 움직여 힘을 기르거나 어떤 목표를 이루기 위해 힘쓰는 일."),
    ("幸福", "행복", "생활에서 기쁨과 만족감을 느껴 흐뭇한 상태."),
    ("時間", "시간", "어떤 시각에서 다른 시각까지의 사이."),
    ("人間", "인간", "생각하고 말하며 사회를 이루어 사는 사람."),
    ("世界", "세계", "온 지구상의 모든 나라와 사회."),
    ("家族", "가족", "부부와 자녀, 친척 등으로 이루어진 생활 공동체."),
    ("生活", "생활", "살아 움직이며 살아가는 일."),
    ("先生", "선생", "학생을 가르치는 사람. 또는 남을 높여 부르는 말."),
    ("學生", "학생", "학교에서 배우는 사람."),
    ("歷史", "역사", "인류 사회가 지나온 발자취와 그 기록."),
    ("藝術", "예술", "아름다움을 표현하고 창조하는 활동."),
    ("道德", "도덕", "사람으로서 마땅히 지키고 행해야 할 바른 길."),
]

CURATED_HIGH = [
    ("狀況", "상황", "어떤 사물이나 일이 놓인 처지나 형편."),
    ("環境", "환경", "생물이나 사람의 생활에 영향을 주는 주위의 자연적·사회적 조건."),
    ("役割", "역할", "자기가 맡아서 해야 할 몫이나 구실."),
    ("影響", "영향", "어떤 사물이나 현상의 작용이 다른 것에 미치는 힘."),
    ("條件", "조건", "어떤 일을 이루기 위해 갖추어야 할 요소나 전제."),
    ("段階", "단계", "일이 진행되는 차례나 수준."),
    ("演劇", "연극", "무대 위에서 배우가 동작과 대사로 이야기를 펼치는 종합 예술."),
    ("搜査", "수사", "범죄 혐의의 진상을 밝히기 위해 증거와 범인을 찾아 조사함."),
    ("健康", "건강", "몸과 마음이 튼튼하고 탈이 없는 상태."),
    ("組織", "조직", "일정한 목적을 이루기 위해 여러 요소를 체계적으로 짜 맞춤."),
    ("階級", "계급", "사회적 지위나 신분, 직위 따위의 등급."),
    ("周圍", "주위", "어느 대상이나 중심의 둘레."),
    ("裝置", "장치", "기계나 설비 따위를 목적에 맞게 설치함. 또는 그 설비."),
    ("機械", "기계", "동력을 받아 일정한 움직임을 하며 일을 하는 장치."),
    ("契機", "계기", "어떤 일이 일어나거나 바뀌게 되는 결정적인 원인이나 기회."),
    ("負擔", "부담", "어떤 의무나 책임을 짐. 또는 힘든 일."),
    ("汚染", "오염", "더러운 물질로 물·공기·땅 등이 더러워짐."),
    ("候補", "후보", "선거에서 뽑힐 자격을 갖추고 나선 사람. 또는 어떤 자리에 오를 만한 대상."),
    ("哲學", "철학", "세계와 인간의 근본 원리를 탐구하는 학문."),
    ("論理", "논리", "말이나 글에서 사리에 맞게 이치를 세워 나가는 과정."),
    ("秩序", "질서", "혼란 없이 순조롭게 지켜지는 차례와 규범."),
    ("均衡", "균형", "어느 한쪽으로 기울지 않고 고르게 잡힌 상태."),
    ("革新", "혁신", "묵은 제도나 방식을 바꾸어 새롭게 함."),
    ("克服", "극복", "어려움이나 나쁜 조건을 이겨 냄."),
    ("挑戰", "도전", "어려운 일이나 새로운 목표에 맞서 싸우거나 시도함."),
]

# Traditional Korean Cheonjamun (千字文) hun-eum overrides for classic / polyphone lines
CHEONJAMUN_HUN_OVERRIDES = {
    "天": ("하늘", "천"), "地": ("땅", "지"), "玄": ("검을", "현"), "黃": ("누를", "황"),
    "宇": ("집", "우"), "宙": ("집", "주"), "洪": ("넓을", "홍"), "荒": ("거칠", "황"),
    "日": ("날", "일"), "月": ("달", "월"), "盈": ("찰", "영"), "昃": ("기울", "측"),
    "辰": ("별", "진"), "宿": ("별자리", "수"), "列": ("벌일", "열"), "張": ("베풀", "장"),
    "寒": ("찰", "한"), "來": ("올", "래"), "暑": ("더울", "서"), "往": ("갈", "왕"),
    "秋": ("가을", "추"), "收": ("거둘", "수"), "冬": ("겨울", "동"), "藏": ("감출", "장"),
    "閏": ("윤달", "윤"), "餘": ("남을", "여"), "成": ("이룰", "성"), "歲": ("해", "세"),
    "律": ("법칙", "률"), "呂": ("음률", "려"), "調": ("고를", "조"), "陽": ("볕", "양"),
    "雲": ("구름", "운"), "騰": ("오를", "등"), "致": ("이를", "치"), "雨": ("비", "우"),
    "露": ("이슬", "로"), "結": ("맺을", "결"), "為": ("할", "위"), "爲": ("할", "위"), "霜": ("서리", "상"),
    "金": ("쇠", "금"), "生": ("날", "생"), "麗": ("고울", "려"), "水": ("물", "수"),
    "玉": ("구슬", "옥"), "出": ("날", "출"), "昆": ("산 이름", "곤"), "岡": ("메", "강"),
    "劍": ("칼", "검"), "號": ("이름", "호"), "巨": ("클", "거"), "闕": ("대궐", "궐"),
    "珠": ("구슬", "주"), "稱": ("일컬을", "칭"), "夜": ("밤", "야"), "光": ("빛", "광"),
    "果": ("과실", "과"), "珍": ("보배", "진"), "李": ("오얏", "리"), "柰": ("능금", "내"),
    "菜": ("나물", "채"), "重": ("무거울", "중"), "芥": ("겨자", "개"), "薑": ("생강", "강"),
    "海": ("바다", "해"), "鹹": ("짤", "함"), "河": ("물", "하"), "淡": ("묽을", "담"),
    "鱗": ("비늘", "린"), "潛": ("잠길", "잠"), "羽": ("깃", "우"), "翔": ("날", "상"),
    "龍": ("용", "룡"), "師": ("스승", "사"), "火": ("불", "화"), "帝": ("임금", "제"),
    "鳥": ("새", "조"), "官": ("벼슬", "관"), "人": ("사람", "인"), "皇": ("임금", "황"),
    "始": ("비로소", "시"), "制": ("지을", "제"), "文": ("글월", "문"), "字": ("글자", "자"),
    "乃": ("이에", "내"), "服": ("입을", "복"), "衣": ("옷", "의"), "裳": ("치마", "상"),
    "推": ("밀", "추"), "位": ("자리", "위"), "讓": ("사양할", "양"), "國": ("나라", "국"),
    "焉": ("어찌", "언"), "哉": ("어조사", "재"), "乎": ("어조사", "호"), "也": ("어조사", "야"),
    "女": ("계집", "녀"), "慕": ("사모할", "모"), "貞": ("곧을", "정"), "潔": ("깨끗할", "결"),
    "男": ("사내", "남"), "效": ("본받을", "효"), "才": ("재주", "재"), "良": ("어질", "량"),
    "知": ("알", "지"), "過": ("허물", "과"), "必": ("반드시", "필"), "改": ("고칠", "개"),
    "得": ("얻을", "득"), "能": ("능할", "능"), "莫": ("말", "막"), "忘": ("잊을", "망"),
    "罔": ("없을", "망"), "談": ("말씀", "담"), "彼": ("저", "피"), "短": ("짧을", "단"),
    "靡": ("아닐", "미"), "恃": ("믿을", "시"), "己": ("몸", "기"), "長": ("길", "장"),
    "樂": ("풍류", "악"), "殊": ("다를", "수"), "貴": ("귀할", "귀"), "賤": ("천할", "천"),
    "禮": ("예도", "례"), "別": ("다를", "별"), "尊": ("높을", "존"), "卑": ("낮을", "비"),
    "說": ("기쁠", "열"), "感": ("느낄", "감"), "武": ("굳셀", "무"), "丁": ("장정", "정"),
}

BASICS_CHARS = list(dict.fromkeys(list(
    "永三工川州十干人八木小水山月同國日田回中車母明思病道"
    "口心手火土金目耳言女子王石竹日月天地父母男女東西南北"
)))


def fetch_cached(url: str, filename: str) -> str:
    path = os.path.join(CACHE_DIR, filename)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        with open(path, "r", encoding="utf-8") as f:
            return f.read()
    print(f"Downloading {filename} ...")
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw = resp.read().decode("utf-8")
    with open(path, "w", encoding="utf-8") as f:
        f.write(raw)
    return raw


def clean_wiki_text(text: str) -> str:
    text = re.sub(r"\[\[([^|\]]+)\|([^\]]+)\]\]", r"\2", text)
    text = re.sub(r"\[\[([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = text.replace("&bull;", "•").replace("&nbsp;", " ")
    return " ".join(text.split()).strip()


def parse_wikt_1800():
    wikt_url = (
        "https://ko.wiktionary.org/w/api.php?action=parse"
        "&page=%EB%B6%80%EB%A1%9D:%ED%95%9C%EB%AC%B8_%EA%B5%90%EC%9C%A1%EC%9A%A9_%EA%B8%B0%EC%B4%88_%ED%95%9C%EC%9E%90_1800"
        "&prop=wikitext&format=json"
    )
    raw = fetch_cached(wikt_url, "wikt_1800.json")
    wt = json.loads(raw)["parse"]["wikitext"]["*"]

    def parse_cell(cell_text: str, eum_header: str, level: str):
        entries = []
        for part in re.split(r"&bull;|•", cell_text):
            part = part.strip()
            if not part:
                continue
            m = re.search(r"\[\[([^\]]+?)\]\]", part)
            if not m:
                continue
            hanja_raw = m.group(1).split("|")[0].strip()
            gloss = clean_wiki_text(part[m.end():]).strip()
            if gloss.startswith("(") and gloss.endswith(")"):
                gloss = gloss[1:-1].strip()
            # Check polyphone format "(주훈 주음)'보조훈 보조음'..."
            mp = re.match(r"^\(([^)]+)\)(.*)$", gloss)
            if mp:
                main_part = mp.group(1).strip()
                rest_part = mp.group(2).strip()
                tokens = main_part.split()
                hun = " ".join(tokens[:-1]) if len(tokens) >= 2 and re.fullmatch(r"[가-힣]+", tokens[-1]) else main_part
                eum = tokens[-1] if len(tokens) >= 2 and re.fullmatch(r"[가-힣]+", tokens[-1]) else eum_header
                alts = re.findall(r"'([^']+)'", rest_part)
            else:
                tokens = gloss.split()
                hun = " ".join(tokens[:-1]) if len(tokens) >= 2 and re.fullmatch(r"[가-힣]+", tokens[-1]) else gloss
                eum = tokens[-1] if len(tokens) >= 2 and re.fullmatch(r"[가-힣]+", tokens[-1]) else eum_header
                alts = []
            entries.append({
                "hanja": hanja_raw,
                "hun": hun,
                "eum": eum,
                "level": level,
                "altReadings": alts,
            })
        return entries

    middle_entries, high_entries = [], []
    in_table = False
    current_row_lines = []
    rows = []
    for line in wt.splitlines():
        s = line.strip()
        if s.startswith("{|"):
            in_table = True
            current_row_lines = []
            continue
        if in_table and s.startswith("|}"):
            if current_row_lines:
                rows.append("\n".join(current_row_lines))
            in_table = False
            current_row_lines = []
            continue
        if in_table:
            if s.startswith("|-"):
                if current_row_lines:
                    rows.append("\n".join(current_row_lines))
                current_row_lines = []
            else:
                current_row_lines.append(line)

    for row in rows:
        row_lines = [l.strip() for l in row.splitlines() if l.strip()]
        if not row_lines or any("중학교용" in l or "colspan" in l for l in row_lines):
            continue
        cells = []
        for l in row_lines:
            if l.startswith("!"):
                cells.append(("!", l[1:].strip()))
            elif l.startswith("|"):
                for sc in l[1:].split("||"):
                    cells.append(("|", sc.strip()))
            elif cells:
                t, prev = cells[-1]
                cells[-1] = (t, prev + " " + l)
        if not cells or cells[0][0] != "!":
            continue
        eum_header = clean_wiki_text(cells[0][1])
        mid_cell = cells[1][1] if len(cells) > 1 else ""
        high_cell = cells[2][1] if len(cells) > 2 else ""
        middle_entries.extend(parse_cell(mid_cell, eum_header, "middle"))
        high_entries.extend(parse_cell(high_cell, eum_header, "high"))

    def dedup(lst):
        seen = {}
        out = []
        for x in lst:
            if x["hanja"] not in seen:
                seen[x["hanja"]] = x
                out.append(x)
        return out

    mid = dedup(middle_entries)
    high = dedup(high_entries)
    assert len(mid) == 900 and len(high) == 900, f"Unexpected counts: {len(mid)}, {len(high)}"
    assert len({x['hanja'] for x in mid} & {x['hanja'] for x in high}) == 0
    return mid + high


# ---------------- STROKE & DICT LOADERS ----------------
def parse_ndjson_map(raw_text: str, target_chars: set):
    found = {}
    for line in raw_text.splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            obj = json.loads(line)
        except json.JSONDecodeError:
            continue
        ch = obj.get("character")
        if ch in target_chars and ch not in found:
            found[ch] = obj
    return found


def transform_svg_path(d: str, sx: float, sy: float, tx: float, ty: float) -> str:
    tokens = re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", d)
    out = []
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok.isalpha():
            out.append(tok)
            i += 1
        else:
            x = float(tok)
            y = float(tokens[i + 1])
            out.append(f"{round(sx * x + tx)},{round(sy * y + ty)}")
            i += 2
    res = []
    for t in out:
        if t.isalpha():
            res.append(t)
        elif res and not res[-1].isalpha():
            res.append(" " + t)
        else:
            res.append(t)
    return "".join(res)


def normalize_top_down(obj: dict, src_name: str) -> dict:
    return {
        "s": [transform_svg_path(s, 1.0, -1.0, 0.0, 900.0) for s in obj["strokes"]],
        "m": [[[round(p[0]), round(900 - p[1])] for p in m] for m in obj["medians"]],
        "src": src_name,
    }


def median_bbox(medians: list):
    xs = [p[0] for m in medians for p in m]
    ys = [p[1] for m in medians for p in m]
    return min(xs), min(ys), max(xs), max(ys)


def fit_glyph_into_box(glyph: dict, target_box: tuple) -> dict:
    x0, y0, x1, y1 = median_bbox(glyph["m"])
    w, h = max(x1 - x0, 1), max(y1 - y0, 1)
    tx0, ty0, tx1, ty1 = target_box
    sx, sy = (tx1 - tx0) / w, (ty1 - ty0) / h
    tx, ty = tx0 - sx * x0, ty0 - sy * y0
    return {
        "s": [transform_svg_path(s, sx, sy, tx, ty) for s in glyph["s"]],
        "m": [[[round(sx * p[0] + tx), round(sy * p[1] + ty)] for p in m] for m in glyph["m"]],
    }


def synthesize_specials(raw_sources: dict) -> dict:
    comp_needed = {"屏", "幷", "玄", "沓", "田", "冷", "清", "燒", "偉", "破", "番", "輪", "酋"}
    comp_raw = {}
    for name, txt in raw_sources.items():
        for k, v in parse_ndjson_map(txt, comp_needed).items():
            if k not in comp_raw:
                comp_raw[k] = normalize_top_down(v, name)
    synth = {}
    ping, bing = comp_raw["屏"], comp_raw["幷"]
    bing_fit = fit_glyph_into_box(bing, median_bbox(ping["m"][3:]))
    synth["屛"] = {"s": ping["s"][:3] + bing_fit["s"], "m": ping["m"][:3] + bing_fit["m"], "src": "animCJK-composed"}

    xuan = comp_raw["玄"]
    xl = fit_glyph_into_box(xuan, (85, 110, 470, 885))
    xr = fit_glyph_into_box(xuan, (545, 110, 935, 885))
    synth["玆"] = {"s": xl["s"] + xr["s"], "m": xl["m"] + xr["m"], "src": "animCJK-composed"}

    ta, tian = comp_raw["沓"], comp_raw["田"]
    bx0, by0, bx1, by1 = median_bbox(ta["m"][4:])
    tian_fit = fit_glyph_into_box(tian, (bx0 - 20, by0 - 15, bx1 + 20, by1 + 10))
    synth["畓"] = {"s": ta["s"][:4] + tian_fit["s"], "m": ta["m"][:4] + tian_fit["m"], "src": "animCJK-composed"}

    # 凊 = 冷[0:2] (冫) + 清[3:] (青)
    leng, qing = comp_raw["冷"], comp_raw["清"]
    synth["凊"] = {"s": leng["s"][:2] + qing["s"][3:], "m": leng["m"][:2] + qing["m"][3:], "src": "animCJK-composed"}

    # 煒 = 燒[0:4] (火) + 偉[2:] (韋)
    shao, wei = comp_raw["燒"], comp_raw["偉"]
    synth["煒"] = {"s": shao["s"][:4] + wei["s"][2:], "m": shao["m"][:4] + wei["m"][2:], "src": "animCJK-composed"}

    # 磻 = 破[0:5] (石) + 番 fitted into 破[5:] box
    po, fan = comp_raw["破"], comp_raw["番"]
    fan_fit = fit_glyph_into_box(fan, median_bbox(po["m"][5:]))
    synth["磻"] = {"s": po["s"][:5] + fan_fit["s"], "m": po["m"][:5] + fan_fit["m"], "src": "animCJK-composed"}

    # 輶 = 輪[0:7] (車) + 酋 fitted into 輪[7:] box
    lun, qiu = comp_raw["輪"], comp_raw["酋"]
    qiu_fit = fit_glyph_into_box(qiu, median_bbox(lun["m"][7:]))
    synth["輶"] = {"s": lun["s"][:7] + qiu_fit["s"], "m": lun["m"][:7] + qiu_fit["m"], "src": "animCJK-composed"}

    return synth


def collect_strokes_and_dicts(all_chars: set):
    nfkc_map = {c: unicodedata.normalize("NFKC", c) for c in all_chars}
    # Build extended lookup including variants
    rev_variants = collections.defaultdict(list)
    lookup_set = set(all_chars) | set(nfkc_map.values())
    for c in all_chars:
        if c in VARIANT_FALLBACKS:
            v = VARIANT_FALLBACKS[c]
            lookup_set.add(v)
            rev_variants[v].append(c)

    raw_sources = {}
    strokes_out = {}
    remaining = set(all_chars)

    for name, url in STROKE_SOURCES:
        txt = fetch_cached(url, f"{name}.txt")
        raw_sources[name] = txt
        if not remaining:
            continue
        parsed = parse_ndjson_map(txt, lookup_set)
        for ch in list(remaining):
            obj = parsed.get(ch) or parsed.get(nfkc_map[ch])
            if obj and obj.get("strokes") and obj.get("medians"):
                strokes_out[ch] = normalize_top_down(obj, name)
                remaining.remove(ch)

    # Variant fallback pass if any remain
    if remaining:
        for name, txt in raw_sources.items():
            if not remaining:
                break
            needed_vars = {VARIANT_FALLBACKS[c] for c in remaining if c in VARIANT_FALLBACKS}
            if not needed_vars:
                break
            parsed = parse_ndjson_map(txt, needed_vars)
            for ch in list(remaining):
                v = VARIANT_FALLBACKS.get(ch)
                if v and v in parsed and parsed[v].get("strokes"):
                    strokes_out[ch] = normalize_top_down(parsed[v], f"{name}-variant:{v}")
                    remaining.remove(ch)

    # Synthesize 屛, 玆, 畓, 凊, 煒, 磻, 輶
    if remaining & {"屛", "玆", "畓", "凊", "煒", "磻", "輶"}:
        synth = synthesize_specials(raw_sources)
        for ch in list(remaining):
            if ch in synth:
                strokes_out[ch] = synth[ch]
                remaining.remove(ch)

    # If any Cheonjamun rare char is still missing, try animCJK svgsZhHant / svgsKo / svgsJa individual SVG
    if remaining:
        print("Trying individual animCJK SVGs for remaining:", sorted(remaining))
        for ch in list(remaining):
            cp = ord(ch)
            for folder in ("svgsKo", "svgsZhHant", "svgsJa", "svgsZhHans"):
                u = f"https://raw.githubusercontent.com/parsimonhi/animCJK/master/{folder}/{cp}.svg"
                try:
                    svg = fetch_cached(u, f"svg_{folder}_{cp}.svg")
                    # Extract paths with id="z{cp}d{k}" (clipPaths) or class="stroke"
                    # Wait: animCJK svgs have <path id="z...dN" d="..."/> for stroke shapes!
                    d_paths = re.findall(r'<path[^>]*\bid="z\d+d\d+"[^>]*\bd="([^"]+)"', svg)
                    m_paths = re.findall(r'<path[^>]*\bclip-path="url\(#z\d+c\d+\)"[^>]*\bd="([^"]+)"', svg)
                    if d_paths and len(d_paths) == len(m_paths):
                        medians = []
                        for mp in m_paths:
                            nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", mp)]
                            pts = [[round(nums[i]), round(nums[i + 1])] for i in range(0, len(nums) - 1, 2)]
                            medians.append(pts or [[512, 512]])
                        strokes_out[ch] = {"s": d_paths, "m": medians, "src": f"animCJK-{folder}"}
                        remaining.remove(ch)
                        break
                except Exception:
                    pass

    print(f"Total stroke chars requested: {len(all_chars)}, matched: {len(strokes_out)}, missing: {sorted(remaining)}")
    assert len(remaining) == 0, f"Still missing strokes for: {sorted(remaining)}"

    # Dictionary metadata
    dict_meta = {}
    rem_dict = set(all_chars)
    for name, url in DICT_SOURCES:
        txt = fetch_cached(url, f"{name}.txt")
        if not rem_dict:
            break
        parsed = parse_ndjson_map(txt, lookup_set)
        for ch in list(rem_dict):
            obj = parsed.get(ch) or parsed.get(nfkc_map[ch]) or (parsed.get(VARIANT_FALLBACKS[ch]) if ch in VARIANT_FALLBACKS else None)
            if obj and obj.get("radical"):
                dict_meta[ch] = {
                    "radical": obj.get("radical", ""),
                    "decomposition": obj.get("decomposition", ""),
                    "definition": obj.get("definition", ""),
                }
                rem_dict.remove(ch)

    FALLBACK_RADICALS = {
        "屛": "尸", "玆": "玄", "畓": "田", "悅": "忄", "屢": "尸", "銳": "金",
        "凊": "冫", "煒": "火", "畵": "田", "磻": "石", "輶": "車", "飡": "食",
    }
    for ch, r in FALLBACK_RADICALS.items():
        if ch in all_chars and (ch not in dict_meta or not dict_meta[ch].get("radical")):
            dict_meta[ch] = {"radical": r, "decomposition": "", "definition": ""}

    return strokes_out, dict_meta


# ---------------- LIBHANGUL & 1800 PAIRING ----------------
def load_libhangul():
    raw = fetch_cached(
        "https://raw.githubusercontent.com/libhangul/libhangul/main/data/hanja/hanja.txt",
        "libhangul_hanja.txt",
    )
    freq_raw = fetch_cached(
        "https://raw.githubusercontent.com/libhangul/libhangul/main/data/hanja/freq-hanjaeo.txt",
        "freq-hanjaeo.txt",
    )

    readings = {}
    single_gloss = {}
    place_only = set()
    for l in raw.splitlines():
        if not l.strip() or l.startswith("#"):
            continue
        p = l.split(":", 2)
        if len(p) < 2:
            continue
        ko = p[0].strip()
        hj = p[1].strip()
        gl = p[2].strip() if len(p) > 2 else ""
        if len(hj) == 1 and gl:
            single_gloss.setdefault(hj, []).append((ko, gl))
        elif len(hj) == 2:
            readings.setdefault(hj, []).append((ko, gl))

    for hj, lst in readings.items():
        glosses = [gl for _, gl in lst if gl]
        if glosses and all(g in ("지명", "성씨", "인명", "옛지명") for g in glosses):
            place_only.add(hj)

    freq_map = {}
    for l in freq_raw.splitlines():
        if not l.strip() or l.startswith("#"):
            continue
        parts = l.strip().split(":")
        if len(parts) != 2:
            continue
        w, sc = parts[0], int(parts[1])
        if len(w) == 2 and w in readings:
            freq_map[w] = max(freq_map.get(w, 0), sc)
    return readings, single_gloss, place_only, freq_map


def choose_standard_reading(w: str, readings: dict, krdict: dict, char_info: dict) -> str:
    if w in krdict:
        return krdict[w]["r"]
    cands = readings.get(w, [])
    if not cands:
        return ""
    if len(cands) == 1:
        return cands[0][0]

    def score_cand(item):
        ko, gl = item
        sc = 0
        if gl in ("지명", "성씨", "인명", "옛지명", "방언"):
            sc -= 50
        for idx, ch in enumerate(w):
            if idx < len(ko) and ch in char_info:
                std_eum = char_info[ch]["eum"]
                if ko[idx] == std_eum:
                    sc += 10
        return sc

    return max(cands, key=score_cand)[0]


def is_krdict_place_name(entry: dict) -> bool:
    if entry.get("lvl", 0) > 0:
        return False
    d = entry.get("d", "")
    return any(tok in d for tok in ("광역시", "특별시", "도의 하나", "시의 하나", "군의 하나", "나라의 하나", "주 이름", "옛 나라"))


def match_level_pairs(char_objs, curated_list, readings, place_only, freq_map, krdict):
    char_map = {x["hanja"]: x for x in char_objs}
    char_set = set(char_map.keys())
    paired = {}
    pairs = []

    for word, ko, meaning in curated_list:
        a, b = word[0], word[1]
        if a in char_set and b in char_set and a not in paired and b not in paired and a != b:
            paired[a] = True
            paired[b] = True
            pairs.append({
                "word": word, "reading": ko, "meaning": meaning,
                "pairType": "word", "seed": True,
                "freq": freq_map.get(word, 6999999), "c1": a, "c2": b,
            })

    remaining_set = char_set - set(paired.keys())
    edges, edges_t4 = {}, {}
    for w, sc in freq_map.items():
        if w[0] == w[1] or w in place_only:
            continue
        if w[0] not in remaining_set or w[1] not in remaining_set:
            continue
        tier = sc // 1000000
        ko = choose_standard_reading(w, readings, krdict, char_map)
        u, v = (w[0], w[1]) if w[0] < w[1] else (w[1], w[0])
        if tier >= 5:
            if (u, v) not in edges or sc > edges[(u, v)][0]:
                edges[(u, v)] = (sc, w, ko)
        elif tier == 4 and (sc % 1000000) >= 65:
            if (u, v) not in edges and ((u, v) not in edges_t4 or sc > edges_t4[(u, v)][0]):
                edges_t4[(u, v)] = (sc, w, ko)

    def run_matching(nodes_list, edge_dict):
        adj = collections.defaultdict(list)
        for (u, v), (wt, w, ko) in edge_dict.items():
            adj[u].append((v, wt, w, ko))
            adj[v].append((u, wt, w, ko))
        mate = {}
        scored = []
        for (u, v), (wt, w, ko) in edge_dict.items():
            min_deg = min(len(adj[u]), len(adj[v]))
            deg_bonus = 5000000 if min_deg <= 2 else (2000000 if min_deg <= 5 else 0)
            scored.append((wt + deg_bonus, wt, u, v, w, ko))
        scored.sort(reverse=True)
        for _, wt, u, v, w, ko in scored:
            if u not in mate and v not in mate:
                mate[u] = (v, w, ko, wt)
                mate[v] = (u, w, ko, wt)

        improved = True
        while improved:
            improved = False
            free = [n for n in nodes_list if n not in mate]
            for u in free:
                if u in mate:
                    continue
                found = False
                for a, wt_ua, w_ua, ko_ua in sorted(adj[u], key=lambda x: -x[1]):
                    if a not in mate:
                        mate[u] = (a, w_ua, ko_ua, wt_ua)
                        mate[a] = (u, w_ua, ko_ua, wt_ua)
                        improved = True
                        found = True
                        break
                    b = mate[a][0]
                    for v, wt_bv, w_bv, ko_bv in sorted(adj[b], key=lambda x: -x[1]):
                        if v not in mate and v != u:
                            del mate[a]
                            del mate[b]
                            mate[u] = (a, w_ua, ko_ua, wt_ua)
                            mate[a] = (u, w_ua, ko_ua, wt_ua)
                            mate[b] = (v, w_bv, ko_bv, wt_bv)
                            mate[v] = (b, w_bv, ko_bv, wt_bv)
                            improved = True
                            found = True
                            break
                    if found:
                        break
        return mate

    rem_nodes = [x["hanja"] for x in char_objs if x["hanja"] not in paired]
    mate = run_matching(rem_nodes, edges)
    still_free = {n for n in rem_nodes if n not in mate}
    if still_free:
        sub_edges = {k: v for k, v in edges_t4.items() if k[0] in still_free and k[1] in still_free}
        mate.update(run_matching(sorted(still_free), sub_edges))

    seen = set()
    word_pairs = []
    for u, (v, w, ko, wt) in mate.items():
        if u not in seen:
            seen.add(u)
            seen.add(v)
            paired[u] = True
            paired[v] = True
            word_pairs.append({
                "word": w, "reading": ko, "meaning": "",
                "pairType": "word", "seed": False, "freq": wt, "c1": w[0], "c2": w[1],
            })
    word_pairs.sort(key=lambda x: -x["freq"])
    pairs.extend(word_pairs)

    leftovers = [char_map[x["hanja"]] for x in char_objs if x["hanja"] not in paired]
    by_rad = collections.defaultdict(list)
    for lo in leftovers:
        by_rad[lo["radical"] or "?"].append(lo)

    theme_pairs, singles = [], []
    for rad, grp in by_rad.items():
        grp.sort(key=lambda x: x["strokeCount"])
        i = 0
        while i + 1 < len(grp):
            a, b = grp[i], grp[i + 1]
            rad_name = RADICAL_NAMES.get(rad, rad)
            theme_pairs.append({
                "word": a["hanja"] + b["hanja"],
                "reading": a["eum"] + b["eum"],
                "meaning": f"같은 부수({rad} · {rad_name})로 익히는 두 한자입니다.",
                "pairType": "theme",
                "themeLabel": f"연관쌍 · 같은 부수({rad})",
                "seed": False, "freq": 0, "c1": a["hanja"], "c2": b["hanja"],
            })
            i += 2
        if i < len(grp):
            singles.append(grp[i])

    singles.sort(key=lambda x: (x["strokeCount"], x["eum"]))
    for i in range(0, len(singles), 2):
        a, b = singles[i], singles[i + 1]
        theme_pairs.append({
            "word": a["hanja"] + b["hanja"],
            "reading": a["eum"] + b["eum"],
            "meaning": f"‘{a['hun']} {a['eum']}’와(과) ‘{b['hun']} {b['eum']}’을(를) 짝지어 익히는 한자입니다.",
            "pairType": "theme",
            "themeLabel": "연관쌍 · 함께 익히는 한자",
            "seed": False, "freq": 0, "c1": a["hanja"], "c2": b["hanja"],
        })
    pairs.extend(theme_pairs)
    return pairs


def batch_fetch_wiktionary(titles: set, cache_filename: str) -> dict:
    cache_path = os.path.join(CACHE_DIR, cache_filename)
    cache = json.load(open(cache_path, "r", encoding="utf-8")) if os.path.exists(cache_path) else {}
    todo = sorted(t for t in titles if t not in cache)
    if todo:
        print(f"Fetching {len(todo)} ko.wiktionary pages ({cache_filename})...")
    for i in range(0, len(todo), 50):
        batch = todo[i:i + 50]
        url = (
            "https://ko.wiktionary.org/w/api.php?action=query"
            f"&titles={urllib.parse.quote('|'.join(batch))}&prop=revisions&rvprop=content&format=json"
        )
        for attempt in range(3):
            try:
                raw = urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=25).read().decode("utf-8")
                pages = json.loads(raw).get("query", {}).get("pages", {})
                for pid, p in pages.items():
                    title = p.get("title", "")
                    cache[title] = p["revisions"][0].get("*", "") if int(pid) > 0 and "revisions" in p else ""
                for b in batch:
                    cache.setdefault(b, "")
                break
            except Exception as e:
                print(f"  [WARN] batch {i} attempt {attempt + 1}: {e}")
                time.sleep(2.0 * (attempt + 1))
        time.sleep(0.65)
    with open(cache_path, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False)
    return cache


def clean_wikt_def_line(line: str) -> str:
    s = line.lstrip("#").strip()
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s)
    s = re.sub(r"<ref[^/]*/>", "", s)
    s = re.sub(r"\[\[([^|\]]+)\|([^\]]+)\]\]", r"\2", s)
    s = re.sub(r"\[\[([^\]]+)\]\]", r"\1", s)
    s = re.sub(r"\(부록:[^)]+\)", "", s)
    s = re.sub(r"\{\{[^}]+\}\}", "", s)
    s = re.sub(r"'''?", "", s)
    s = " ".join(s.split()).strip()
    if not s or len(s) < 3 or s.startswith(("참조", "→")):
        return ""
    if not s.endswith((".", "다", "음", "함", "됨", "임")):
        s += "."
    return s


def extract_meaning_from_wikitext(wt: str, hanja_word: str) -> str:
    if not wt:
        return ""
    m_ko = re.search(r"==\s*한국어\s*==(.+?)(?=\n==[^=]|$)", wt, re.S)
    if not m_ko:
        return ""
    ko_sec = m_ko.group(1)
    lines = ko_sec.splitlines()
    for matched_idx in [i for i, l in enumerate(lines) if hanja_word in l]:
        for j in range(matched_idx + 1, min(matched_idx + 20, len(lines))):
            lj = lines[j].strip()
            if lj.startswith("#") and not lj.startswith(("#*", "#:")):
                cleaned = clean_wikt_def_line(lj)
                if cleaned:
                    return cleaned
            if re.match(r"^====\s*명사", lj) or ("어원" in lj and "*" in lj and hanja_word not in lj) or ("ko-etym-sino" in lj and hanja_word not in lj):
                break
    etyms = re.findall(r"(?:어원\s*:\s*한자\s*\[\[([^\]]+)\]\]|ko-etym-sino\|([^}|]+)|한자=([^}|]+))", ko_sec)
    etym_words = {a or b or c for a, b, c in etyms if (a or b or c)}
    if not etym_words or hanja_word in etym_words:
        for l in lines:
            ls = l.strip()
            if ls.startswith("#") and not ls.startswith(("#*", "#:")):
                cleaned = clean_wikt_def_line(ls)
                if cleaned:
                    return cleaned
    return ""


# ---------------- CHEONJAMUN BUILDER ----------------
def parse_cheonjamun_wikisource():
    url = "https://ko.wikisource.org/w/api.php?action=parse&page=%EB%B2%88%EC%97%AD:%EC%B2%9C%EC%9E%90%EB%AC%B8&prop=wikitext&format=json"
    raw = fetch_cached(url, "wikisource_cheonjamun.json")
    wt = json.loads(raw)["parse"]["wikitext"]["*"]
    # Trim after table close
    wt_table = wt.split("\n|}")[0]
    rows = wt_table.split("\n|-")

    couplets = []
    i = 0
    while i < len(rows):
        r = rows[i]
        m_zh = re.search(r"\{\{lang\|zh\|([^}]+)\}\}", r)
        if m_zh:
            hanja_str = m_zh.group(1).strip()
            m_tr = re.search(r"rowspan\s*=\s*2\s*\|\s*(.+)", r)
            tr = clean_wiki_text(m_tr.group(1)) if m_tr else ""
            tr = re.sub(r"<ref[^>]*>.*?</ref>", "", tr, flags=re.S).strip()

            read_row = rows[i + 1] if i + 1 < len(rows) else ""
            read_row = re.sub(r"<ref[^>]*>.*?</ref>", "", read_row, flags=re.S)
            read_row = re.sub(r"<[^>]+>", "", read_row).lstrip("| \n\r").strip()

            hj_chars = re.findall(r"[\u4e00-\u9fff]", hanja_str)
            ko_chars = re.findall(r"[가-힣]", read_row)
            assert len(hj_chars) == 8 and len(ko_chars) == 8, f"Bad couplet: {hanja_str} / {read_row}"
            couplets.append({
                "hj": hj_chars,
                "ko": ko_chars,
                "tr": tr,
            })
            i += 2
        else:
            i += 1

    assert len(couplets) == 125, f"Expected 125 couplets, got {len(couplets)}"

    # Split into 250 4-char verses
    verses = []
    for cidx, cp in enumerate(couplets):
        for half in (0, 1):
            hj4 = cp["hj"][half * 4:(half + 1) * 4]
            ko4 = cp["ko"][half * 4:(half + 1) * 4]
            verses.append({
                "verseIndex": len(verses) + 1,
                "hanja4": "".join(hj4),
                "reading4": "".join(ko4),
                "hj": hj4,
                "ko": ko4,
                "coupletHanja": "".join(cp["hj"][:4]) + " " + "".join(cp["hj"][4:]),
                "coupletReading": "".join(cp["ko"][:4]) + " " + "".join(cp["ko"][4:]),
                "coupletTranslation": cp["tr"],
                "half": half,
            })
    assert len(verses) == 250
    return verses


def extract_wikt_single_char_hun(wt: str, target_eum: str) -> str:
    if not wt:
        return ""
    # Look for {{한자풀이|훈=...|음=...}}
    m = re.search(r"\{\{한자풀이\|([^}]+)\}\}", wt)
    if m:
        body = m.group(1)
        mh = re.search(r"훈\s*=\s*([^|\n]+)", body)
        if mh:
            hun = clean_wiki_text(mh.group(1)).split(",")[0].split("/")[0].strip()
            if hun:
                return hun
    # Look for Korean gloss bullet * '''1.''' [[...]]
    m2 = re.search(r"\*\s*'''1\.'''\s*([^\n]+)", wt)
    if m2:
        cand = clean_wiki_text(m2.group(1)).rstrip(".").split(",")[0].strip()
        if cand and len(cand) <= 14:
            return cand
    return ""


def extract_hun_from_libhangul_gloss(gloss: str, eum: str) -> str:
    # Gloss often looks like "하늘 천" or "아름다울 가, 더할 가" or "날 일"
    first = re.split(r"[,;/]", gloss)[0].strip()
    tokens = first.split()
    if len(tokens) >= 2 and re.fullmatch(r"[가-힣]+", tokens[-1]):
        return " ".join(tokens[:-1])
    return first


def main():
    raw_1800 = parse_wikt_1800()
    verses = parse_cheonjamun_wikisource()

    cjm_chars = {ch for v in verses for ch in v["hj"]}
    all_needed_chars = {x["hanja"] for x in raw_1800} | cjm_chars | set(BASICS_CHARS)
    print(f"Total unique chars across 1800 + Cheonjamun + Basics: {len(all_needed_chars)}")

    strokes_all, dict_meta = collect_strokes_and_dicts(all_needed_chars)
    readings, single_gloss, place_only, freq_map = load_libhangul()

    krdict_path = os.path.join(CACHE_DIR, "krdict_hanja.json")
    if not os.path.exists(krdict_path):
        raise FileNotFoundError(f"{krdict_path} not found. Run scripts/extract_krdict.py first.")
    krdict = json.load(open(krdict_path, "r", encoding="utf-8"))

    # Attach metadata to 1800 Hanja
    char_info_1800 = {}
    for x in raw_1800:
        ch = x["hanja"]
        dm = dict_meta.get(ch, {})
        rad = dm.get("radical", "")
        x["radical"] = rad
        x["radicalName"] = RADICAL_NAMES.get(rad, rad)
        x["decomposition"] = dm.get("decomposition", "")
        x["engDef"] = dm.get("definition", "")
        x["strokeCount"] = len(strokes_all[ch]["s"])
        x["strokeSrc"] = strokes_all[ch]["src"]
        char_info_1800[ch] = x

    with open(os.path.join(DATA_DIR, "hanja_1800_raw.json"), "w", encoding="utf-8") as f:
        json.dump(raw_1800, f, ensure_ascii=False, indent=2)

    # Pair 1800 Hanja
    mid_chars = [x for x in raw_1800 if x["level"] == "middle"]
    high_chars = [x for x in raw_1800 if x["level"] == "high"]
    mid_pairs = match_level_pairs(mid_chars, CURATED_MIDDLE, readings, place_only, freq_map, krdict)
    high_pairs = match_level_pairs(high_chars, CURATED_HIGH, readings, place_only, freq_map, krdict)

    all_word_readings = {p["reading"] for p in (mid_pairs + high_pairs) if p["pairType"] == "word"}
    wikt_defs = batch_fetch_wiktionary(all_word_readings, "wikt_defs_cache.json")

    for p in mid_pairs + high_pairs:
        if p["pairType"] == "word" and not p["meaning"]:
            kr_entry = krdict.get(p["word"])
            if kr_entry and kr_entry.get("d"):
                p["meaning"] = kr_entry["d"]
            else:
                m = extract_meaning_from_wikitext(wikt_defs.get(p["reading"], ""), p["word"])
                if m:
                    p["meaning"] = m
                else:
                    c1, c2 = char_info_1800[p["c1"]], char_info_1800[p["c2"]]
                    p["meaning"] = f"‘{c1['hun']}({c1['eum']})’와(과) ‘{c2['hun']}({c2['eum']})’의 뜻이 합쳐진 한자어입니다."

    # Dictionary-verified Examples Index (1st: krdict 2-char, 2nd: krdict 3-char, 3rd: high-freq >=250 fallback)
    kr_by_char = collections.defaultdict(list)
    for w, entry in krdict.items():
        if w in place_only or is_krdict_place_name(entry):
            continue
        if len(set(w)) == 1:
            continue
        freq_val = freq_map.get(w, 0) % 1000000
        rank = (1 if len(w) == 2 else 0, entry.get("lvl", 0), freq_val)
        for ch in set(w):
            if ch in char_info_1800:
                kr_by_char[ch].append((rank, entry))

    ex_index = collections.defaultdict(list)
    for ch in char_info_1800:
        ranked = sorted(kr_by_char[ch], key=lambda x: x[0], reverse=True)
        seen_w = set()
        for _, entry in ranked:
            if entry["w"] in seen_w:
                continue
            seen_w.add(entry["w"])
            ex_index[ch].append({"w": entry["w"], "r": entry["r"], "d": entry.get("d", ""), "src": "krdict"})
            if len(ex_index[ch]) >= 6:
                break

    # High-frequency fallback ONLY for chars with < 2 krdict examples
    need_fallback = {ch for ch in char_info_1800 if len(ex_index[ch]) < 2}
    if need_fallback:
        for w, sc in sorted(freq_map.items(), key=lambda x: -x[1]):
            if w in place_only or w in krdict or w[0] == w[1]:
                continue
            if (sc // 1000000) < 6 or (sc % 1000000) < 250:
                continue
            if w[0] not in need_fallback and w[1] not in need_fallback:
                continue
            ko = choose_standard_reading(w, readings, krdict, char_info_1800)
            if not ko:
                continue
            for ch in (w[0], w[1]):
                if ch in need_fallback and len(ex_index[ch]) < 2 and all(e["w"] != w for e in ex_index[ch]):
                    ex_index[ch].append({"w": w, "r": ko, "d": "", "src": "freq-high"})

    def write_js(filename, var_name, obj):
        p = os.path.join(DATA_DIR, filename)
        with open(p, "w", encoding="utf-8") as f:
            f.write(f"window.{var_name} = ")
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";\n")
        print(f"Wrote {filename} ({os.path.getsize(p)/1024:.1f} KB)")

    def build_1800_bundle(pairs, level_key, level_label):
        days = []
        strokes_sub = {}
        for day_idx in range(45):
            chunk = pairs[day_idx * 10:(day_idx + 1) * 10]
            day_items = []
            for item_idx, p in enumerate(chunk):
                seq = day_idx * 10 + item_idx + 1
                chars_detail = []
                for ch in (p["c1"], p["c2"]):
                    ci = char_info_1800[ch]
                    raw_exs = [e for e in ex_index[ch] if e["w"] != p["word"]][:3] or ex_index[ch][:3]
                    exs = [{"w": e["w"], "r": e["r"], **({"d": e["d"]} if e.get("d") else {})} for e in raw_exs]
                    chars_detail.append({
                        "hanja": ch, "hun": ci["hun"], "eum": ci["eum"],
                        "altReadings": ci["altReadings"],
                        "radical": ci["radical"], "radicalName": ci["radicalName"],
                        "strokeCount": ci["strokeCount"], "examples": exs,
                    })
                    strokes_sub[ch] = {"s": strokes_all[ch]["s"], "m": strokes_all[ch]["m"]}
                day_items.append({
                    "id": f"{level_key}-{seq:03d}", "seq": seq,
                    "word": p["word"], "reading": p["reading"], "meaning": p["meaning"],
                    "pairType": p["pairType"], "themeLabel": p.get("themeLabel", "한자어쌍"),
                    "chars": chars_detail,
                })
            days.append({
                "day": day_idx + 1,
                "title": " · ".join(f"{p['word']}({p['reading']})" for p in chunk[:3]),
                "pairs": day_items,
            })
        payload = {
            "meta": {
                "level": level_key, "label": level_label,
                "totalChars": 900, "totalPairs": 450, "totalDays": 45,
                "wordPairs": sum(1 for p in pairs if p["pairType"] == "word"),
                "themePairs": sum(1 for p in pairs if p["pairType"] == "theme"),
            },
            "days": days,
        }
        return payload, strokes_sub

    mid_payload, mid_strokes = build_1800_bundle(mid_pairs, "middle", "중등 기초 한자 900")
    high_payload, high_strokes = build_1800_bundle(high_pairs, "high", "고등 기초 한자 900")
    write_js("hanja-middle.js", "HANJA_MIDDLE", mid_payload)
    write_js("hanja-high.js", "HANJA_HIGH", high_payload)
    write_js("strokes-middle.js", "STROKES_MIDDLE", mid_strokes)
    write_js("strokes-high.js", "STROKES_HIGH", high_strokes)

    # ---------------- CHEONJAMUN HUN/EUM RESOLUTION ----------------
    need_wikt_chars = set()
    cjm_char_meta = {}

    for v in verses:
        for ch, verse_eum in zip(v["hj"], v["ko"]):
            key = (ch, verse_eum)
            if key in cjm_char_meta:
                continue
            hun = ""
            eum = verse_eum

            if ch in CHEONJAMUN_HUN_OVERRIDES:
                hun, eum = CHEONJAMUN_HUN_OVERRIDES[ch]
                # Keep verse_eum if it only differs by 두음법칙 or use traditional reading
                if verse_eum != eum:
                    eum = verse_eum
            elif ch in char_info_1800:
                ci = char_info_1800[ch]
                # Match reading if possible, otherwise still take primary hun
                hun = ci["hun"]
            elif ch in single_gloss:
                # Prefer gloss whose reading matches verse_eum
                cands = single_gloss[ch]
                matched = [gl for ko, gl in cands if ko == verse_eum]
                chosen_gl = matched[0] if matched else cands[0][1]
                hun = extract_hun_from_libhangul_gloss(chosen_gl, verse_eum)
            else:
                need_wikt_chars.add(ch)

            cjm_char_meta[key] = {"hun": hun, "eum": eum}

    if need_wikt_chars:
        wikt_chars_cache = batch_fetch_wiktionary(need_wikt_chars, "wikt_cjm_chars.json")
        for (ch, verse_eum), val in cjm_char_meta.items():
            if not val["hun"]:
                hun = extract_wikt_single_char_hun(wikt_chars_cache.get(ch, ""), verse_eum)
                if not hun:
                    # Use English definition or radical fallback if ko.wiktionary didn't have {{한자풀이}}
                    eng = dict_meta.get(ch, {}).get("definition", "")
                    hun = eng.split(";")[0].split(",")[0].strip() if eng else "뜻"
                val["hun"] = hun

    # Double-check none empty
    missing_hun = [k for k, v in cjm_char_meta.items() if not v["hun"] or not v["eum"]]
    print(f"Cheonjamun chars needing wikt: {len(need_wikt_chars)}, missing hun: {len(missing_hun)} {missing_hun[:10]}")

    # Build 50 units (20 chars = 5 verses each)
    cjm_units = []
    cjm_strokes = {}
    for u_idx in range(50):
        v_chunk = verses[u_idx * 5:(u_idx + 1) * 5]
        unit_verses = []
        for v in v_chunk:
            chars_out = []
            for ch, verse_eum in zip(v["hj"], v["ko"]):
                meta = cjm_char_meta[(ch, verse_eum)]
                dm = dict_meta.get(ch, {})
                rad = dm.get("radical", "")
                hun = meta["hun"]
                eum = meta["eum"]
                chars_out.append({
                    "hanja": ch,
                    "hun": hun,
                    "eum": eum,
                    "ttsText": f"{hun} {eum}",
                    "radical": rad,
                    "radicalName": RADICAL_NAMES.get(rad, rad),
                    "strokeCount": len(strokes_all[ch]["s"]),
                })
                cjm_strokes[ch] = {"s": strokes_all[ch]["s"], "m": strokes_all[ch]["m"]}

            unit_verses.append({
                "verseIndex": v["verseIndex"],
                "hanja4": v["hanja4"],
                "reading4": v["reading4"],
                "coupletHanja": v["coupletHanja"],
                "coupletReading": v["coupletReading"],
                "translation": v["coupletTranslation"],
                "chars": chars_out,
            })

        cjm_units.append({
            "unit": u_idx + 1,
            "title": f"{v_chunk[0]['hanja4']}({v_chunk[0]['reading4']}) ~ {v_chunk[-1]['hanja4']}({v_chunk[-1]['reading4']})",
            "verses": unit_verses,
        })

    cjm_payload = {
        "meta": {
            "totalChars": 1000,
            "totalVerses": 250,
            "totalUnits": 50,
            "charsPerUnit": 20,
        },
        "units": cjm_units,
    }
    write_js("cheonjamun.js", "CHEONJAMUN", cjm_payload)
    write_js("strokes-cheonjamun.js", "STROKES_CHEONJAMUN", cjm_strokes)

    # Basics strokes bundle
    basics_strokes = {ch: {"s": strokes_all[ch]["s"], "m": strokes_all[ch]["m"]} for ch in BASICS_CHARS}
    write_js("strokes-basics.js", "STROKES_BASICS", basics_strokes)

    print("ALL DATASETS BUILT SUCCESSFULLY!")


if __name__ == "__main__":
    main()
