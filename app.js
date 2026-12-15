(() => {
  "use strict";

  window.EXAM_DATA = window.EXAM_DATA || {};
  const ORG_INDEXES = {
    eomun: window.EOMUN_INDEX,
    daehan: window.DAEHAN_INDEX,
  };
  const DATASETS = {
    cheonjamun: window.CHEONJAMUN,
  };
  const STROKES = {
    basics: window.STROKES_BASICS || {},
    cheonjamun: window.STROKES_CHEONJAMUN || {},
  };
  const bundleLoadPromises = {};

  function getActiveLevelKey() {
    if (!state.org) return "";
    return `${state.org}:${state.gradeSlug}`;
  }

  function registerBundle(key) {
    const b = window.EXAM_DATA[key];
    if (b) {
      DATASETS[key] = b;
      STROKES[key] = b.strokes || {};
    }
    return b;
  }

  // Register any bundles loaded statically in index.html
  Object.keys(window.EXAM_DATA).forEach(registerBundle);

  function ensureExamBundle(org, slug) {
    const key = `${org}:${slug}`;
    if (DATASETS[key]) return Promise.resolve(DATASETS[key]);
    if (window.EXAM_DATA[key]) return Promise.resolve(registerBundle(key));
    if (bundleLoadPromises[key]) return bundleLoadPromises[key];

    bundleLoadPromises[key] = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = `data/${org}-${slug}.js`;
      s.onload = () => resolve(registerBundle(key) || null);
      s.onerror = () => resolve(null);
      document.body.appendChild(s);
    });
    return bundleLoadPromises[key];
  }

  const STORAGE_KEY = "hanja1800_completed_v1";
  const VOICE_PREFS_KEY = "hanja_voice_prefs_v1";
  const AUTH_KEY = "hanja_auth_user_v1";
  const SAVED_ID_KEY = "hanja_saved_login_id_v1";
  const GOAL_STORAGE_KEY = "hanja_user_goal_v1";
  const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/1AvjKkwrBH085qJ_Pfi9Gms8W14d487pOwEtheHpTERw/export?format=csv&gid=2011537635";
  const SHEET_USAGE_CSV_URL = "https://docs.google.com/spreadsheets/d/1AvjKkwrBH085qJ_Pfi9Gms8W14d487pOwEtheHpTERw/export?format=csv&gid=1551493882";
  const SHEET_SCHEDULE_CSV_URL = "https://docs.google.com/spreadsheets/d/1AvjKkwrBH085qJ_Pfi9Gms8W14d487pOwEtheHpTERw/gviz/tq?tqx=out:csv&sheet=" + encodeURIComponent("시험정보");
  const SPEED_MS = { slow: 850, normal: 500, fast: 260 };

  // ---------------- BASICS CONTENT ----------------
  const STROKE_RULES = [
    {
      num: 1,
      title: "위에서 아래로",
      desc: "윗부분에 있는 획을 먼저 쓰고, 아랫부분 획을 나중에 씁니다.",
      chars: [
        { hanja: "三", label: "석 삼 (3획)" },
        { hanja: "工", label: "장인 공 (3획)" },
      ],
    },
    {
      num: 2,
      title: "왼쪽에서 오른쪽으로",
      desc: "좌우로 나란히 있는 획이나 부수는 왼쪽부터 오른쪽 순서로 씁니다.",
      chars: [
        { hanja: "川", label: "내 천 (3획)" },
        { hanja: "州", label: "고을 주 (6획)" },
      ],
    },
    {
      num: 3,
      title: "가로획 먼저, 세로획 나중",
      desc: "가로와 세로가 교차할 때는 가로획을 먼저 긋고 세로획을 긋습니다.",
      chars: [
        { hanja: "十", label: "열 십 (2획)" },
        { hanja: "干", label: "방패 간 (3획)" },
      ],
    },
    {
      num: 4,
      title: "왼쪽 삐침 먼저, 오른쪽 파임 나중",
      desc: "삐침(丿)과 파임(乀)이 만날 때는 왼쪽 삐침을 먼저 씁니다.",
      chars: [
        { hanja: "人", label: "사람 인 (2획)" },
        { hanja: "八", label: "여덟 팔 (2획)" },
      ],
    },
    {
      num: 5,
      title: "가운데 먼저, 좌우 나중",
      desc: "좌우가 대칭을 이루는 글자는 중심 획을 먼저 세우고 좌우를 붙입니다.",
      chars: [
        { hanja: "小", label: "작을 소 (3획)" },
        { hanja: "水", label: "물 수 (4획)" },
      ],
    },
    {
      num: 6,
      title: "바깥쪽 먼저, 안쪽 나중",
      desc: "둘러싸는 외곽(터진 틀)을 먼저 그린 뒤 안쪽 획을 채웁니다.",
      chars: [
        { hanja: "月", label: "달 월 (4획)" },
        { hanja: "同", label: "같을 동 (6획)" },
      ],
    },
    {
      num: 7,
      title: "안쪽을 다 채운 뒤 마지막에 닫기",
      desc: "큰 입 구(囗)처럼 사방이 막힌 틀은 안쪽을 모두 쓴 뒤 맨 아래 가로획으로 닫습니다.",
      chars: [
        { hanja: "國", label: "나라 국 (11획)" },
        { hanja: "回", label: "돌아올 회 (6획)" },
      ],
    },
    {
      num: 8,
      title: "관통하는 획은 맨 나중",
      desc: "글자 전체를 위아래나 좌우로 꿰뚫는 중심 획은 가장 마지막에 긋습니다.",
      chars: [
        { hanja: "中", label: "가운데 중 (4획)" },
        { hanja: "母", label: "어머니 모 (5획)" },
      ],
    },
  ];

  // 永(길 영) 5 strokes mapped to the 8 calligraphic techniques (영자팔법)
  const YONG_EIGHT = [
    { name: "1. 측 (側 · 점)", strokeIdx: 0, desc: "맨 위 가운데 비스듬히 찍는 점획입니다." },
    { name: "2. 늑 (勒 · 가로)", strokeIdx: 1, desc: "고삐를 당기듯 수평으로 힘 있게 긋는 가로획입니다." },
    { name: "3. 노 (努 · 세로)", strokeIdx: 1, desc: "활시위처럼 곧고 힘차게 내려 긋는 세로획입니다." },
    { name: "4. 적 (趯 · 갈고리)", strokeIdx: 1, desc: "세로획 끝에서 왼쪽 위로 힘차게 꺾어 올리는 갈고리입니다." },
    { name: "5. 책 (策 · 치켜올림)", strokeIdx: 2, desc: "왼쪽 아래에서 오른쪽 위로 가볍게 쳐 올리는 획입니다." },
    { name: "6. 약 (掠 · 긴삐침)", strokeIdx: 2, desc: "머리에서 왼쪽 아래로 시원하게 길게 뻗어 빼는 삐침입니다." },
    { name: "7. 탁 (啄 · 짧은삐침)", strokeIdx: 3, desc: "새가 쪼듯 오른쪽 위에서 왼쪽 아래로 짧고 날카롭게 삐칩니다." },
    { name: "8. 책 (磔 · 파임)", strokeIdx: 4, desc: "오른쪽 아래로 넓게 뻗다가 끝을 멈추어 빼는 파임획입니다." },
  ];

  const STRUCTURES = [
    { diagram: "⿰", name: "좌우 구조", examples: "明 · 休", note: "왼쪽과 오른쪽이 나란히 결합 (예: 日+月=明)" },
    { diagram: "⿱", name: "상하 구조", examples: "思 · 字", note: "위쪽과 아래쪽이 위아래로 결합 (예: 田+心=思)" },
    { diagram: "⿲ / ⿳", name: "삼분 구조", examples: "川 · 意", note: "세 부분이 좌우 또는 상중하로 균형 결합" },
    { diagram: "⿸ / ⿺", name: "반포위 구조", examples: "病 · 道", note: "위·왼쪽 또는 아래·왼쪽에서 감싸는 구조" },
    { diagram: "⿴", name: "전포위 구조", examples: "國 · 回", note: "바깥 테두리가 안쪽을 사방으로 감싸는 구조" },
  ];

  const CORE_RADICALS = [
    { rad: "人(亻)", name: "사람 인", meaning: "사람·행동" },
    { rad: "口", name: "입 구", meaning: "말·먹기·입" },
    { rad: "手(扌)", name: "손 수", meaning: "잡다·만들다" },
    { rad: "心(忄)", name: "마음 심", meaning: "감정·생각" },
    { rad: "水(氵)", name: "물 수", meaning: "물·강·액체" },
    { rad: "火(灬)", name: "불 화", meaning: "불·열·빛" },
    { rad: "木", name: "나무 목", meaning: "나무·식물" },
    { rad: "土", name: "흙 토", meaning: "땅·흙·터" },
    { rad: "金", name: "쇠 금", meaning: "금속·돈" },
    { rad: "日", name: "날 일", meaning: "해·낮·시간" },
    { rad: "月", name: "달 월", meaning: "달·밤·육체" },
    { rad: "山", name: "뫼 산", meaning: "산·지형" },
    { rad: "言", name: "말씀 언", meaning: "말·언어·글" },
    { rad: "女", name: "계집 녀", meaning: "여성·가족" },
    { rad: "子", name: "아들 자", meaning: "아이·작다" },
    { rad: "目", name: "눈 목", meaning: "눈·보다" },
    { rad: "耳", name: "귀 이", meaning: "귀·듣다" },
    { rad: "辶", name: "책받침", meaning: "걷다·길·이동" },
    { rad: "艸(艹)", name: "초두머리", meaning: "풀·식물" },
    { rad: "門", name: "문 문", meaning: "문·출입" },
  ];

  // ---------------- STATE ----------------
  const MOCK_SUPPORTED_EOMUN = new Set(["8", "7ii", "7", "6ii", "6"]);
  const state = {
    user: (() => {
      try {
        return JSON.parse(localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY) || "null");
      } catch {
        return null;
      }
    })(),
    org: null, // null (landing) | 'eomun' | 'daehan' | 'cheonjamun'
    examSchedules: null,
    tab: "exam", // 'info' | 'basics' | 'exam' | 'mock' | 'cheonjamun'
    gradeSlug: "6", // active grade slug within active org
    step: 1, // 1..totalSteps
    cjmUnit: 1, // 1..50 (cheonjamun)
    cjmMask: "none", // 'none' | 'hide-huneum' | 'hide-hanja'
    searchQuery: "",
    showStrokeNums: true,
    animSpeed: "normal",
    completed: new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")),
    activeAnim: new Map(),
    tracingBoxes: new Map(),
    mockGrade: "6",
    mockMode: "full",
    mockGenCount: 0,
    mockPaper: null,
    myUsageRows: [],
    usageLoadedFor: "",
    usageLoading: false,
    scheduleShowAll: false,
  };

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const elBody = document.body;
  const elLoginScreen = $("login-screen");
  const elLoginForm = $("login-form");
  const elLoginId = $("login-id");
  const elLoginPw = $("login-pw");
  const elLoginRemember = $("login-remember");
  const elLoginMsg = $("login-msg");
  const elLoginSubmit = $("btn-login-submit");
  const elSignupOverlay = $("signup-overlay");
  const elSignupForm = $("signup-form");
  const elSignupId = $("signup-id");
  const elSignupNickname = $("signup-nickname");
  const elSignupPw = $("signup-pw");
  const elSignupPwConfirm = $("signup-pw-confirm");
  const elSignupMsg = $("signup-msg");
  const elSignupSubmit = $("btn-signup-submit");
  const elLandingUserId = $("landing-user-id");
  const elOrgLanding = $("org-landing");
  const elAppHeader = $("app-header");
  const elOrgActivePill = $("org-active-pill");
  const elSwitchOrgBtn = $("btn-switch-org");
  const elHeaderLevelTabs = $("header-level-tabs");
  const elTabMock = $("tab-mock");
  const elOpenGradeMockBtn = $("btn-open-grade-mock");
  const elLayout = $("app-layout");
  const elSidebar = $("app-sidebar");
  const elSidebarCaption = $("sidebar-caption");
  const elSearchInput = $("search-input");
  const elSearchClear = $("search-clear");
  const elDayList = $("day-list");
  const elMobileDaysBtn = $("btn-mobile-days");
  const elProgressLabel = $("progress-label");
  const elProgressNums = $("progress-numbers");
  const elProgressFill = $("progress-bar-fill");
  const elStageBannerLeft = $("stage-banner-left");
  const elStageKicker = $("stage-kicker");
  const elStageTitle = $("stage-title");
  const elStageStats = $("stage-stats");
  const elStageActions = $("stage-banner-actions");
  const elCjmAudioBar = $("cjm-audio-bar");
  const elCjmNowPlaying = $("cjm-now-playing");
  const elCardsContainer = $("cards-container");
  const elPagination = $("day-pagination");
  const elPaginationInfo = $("pagination-info");
  const elPrevDay = $("btn-prev-day");
  const elNextDay = $("btn-next-day");
  const elMarkDay = $("btn-mark-day");
  const elToggleNums = $("toggle-stroke-nums");
  const elSelectSpeed = $("select-anim-speed");
  const elGradeSelectWrap = $("grade-select-wrap");
  const elGradeSelect = $("grade-target-select");

  const elQuizOverlay = $("quiz-overlay");
  const elQuizStage = $("quiz-stage");
  const elVoiceOverlay = $("voice-overlay");
  const elPrintOverlay = $("print-overlay");
  const elPrintSheet = $("print-sheet");

  let uidCounter = 0;
  function nextUid(prefix = "u") {
    uidCounter += 1;
    return `${prefix}-${uidCounter}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let cachedAppsScriptUrl = null;
  let usageSyncTimer = null;

  async function getAppsScriptUrl() {
    if (cachedAppsScriptUrl !== null) return cachedAppsScriptUrl;
    try {
      const resp = await fetch("data/sheet_config.json");
      const cfg = resp.ok ? await resp.json() : null;
      cachedAppsScriptUrl = (cfg && cfg.appsScriptUrl) ? cfg.appsScriptUrl : "";
    } catch {
      cachedAppsScriptUrl = "";
    }
    return cachedAppsScriptUrl;
  }

  function formatKoreanTimestamp(d = new Date()) {
    const p = (v) => String(v).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  async function syncUsageToSheet(quizIncrement = 0, scopeOverride = null) {
    if (!state.user || !state.user.userId) return;
    const url = await getAppsScriptUrl();
    if (!url) return;

    let orgName = "";
    let gradeLabel = "";
    let dayLabel = "";
    let doneCount = 0;
    let totalCount = 0;

    if (state.tab === "cheonjamun") {
      orgName = "천자문";
      gradeLabel = "천자문";
      if (scopeOverride === "grade-all") {
        dayLabel = "전체";
        totalCount = 50;
        for (let u = 1; u <= 50; u++) {
          if (state.completed.has(`cjm-unit-${u}`)) doneCount++;
        }
      } else {
        dayLabel = `${state.cjmUnit}단원`;
        totalCount = 1;
        doneCount = state.completed.has(`cjm-unit-${state.cjmUnit}`) ? 1 : 0;
      }
    } else {
      const ds = DATASETS[getActiveLevelKey()];
      if (!ds) return;
      orgName = ds.meta.orgName || state.org || "";
      gradeLabel = ds.meta.label || state.gradeSlug || "";
      if (scopeOverride === "grade-all") {
        dayLabel = "전체";
        ds.steps.forEach((st) => {
          totalCount += st.pairs.length;
          doneCount += st.pairs.filter((p) => state.completed.has(p.id)).length;
        });
      } else {
        const stepObj = ds.steps[state.step - 1];
        dayLabel = `Day ${state.step}`;
        totalCount = stepObj ? stepObj.pairs.length : 0;
        doneCount = stepObj ? stepObj.pairs.filter((p) => state.completed.has(p.id)).length : 0;
      }
    }

    const payload = {
      action: "syncUsage",
      id: state.user.userId,
      nickname: state.user.nickname || state.user.userId,
      org: orgName,
      grade: gradeLabel,
      day: dayLabel,
      doneCount,
      totalCount,
      percent: totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0,
      quizIncrement,
      lastStudied: formatKoreanTimestamp(),
    };

    fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }

  function scheduleUsageSync() {
    clearTimeout(usageSyncTimer);
    usageSyncTimer = setTimeout(() => {
      syncUsageToSheet(0);
    }, 800);
  }

  function saveCompleted() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.completed]));
    scheduleUsageSync();
  }

  function getStrokeData(char, hint) {
    if (hint && STROKES[hint] && STROKES[hint][char]) return STROKES[hint][char];
    const activeKey = getActiveLevelKey();
    if (activeKey && STROKES[activeKey] && STROKES[activeKey][char]) return STROKES[activeKey][char];
    for (const k of Object.keys(STROKES)) {
      if (STROKES[k] && STROKES[k][char]) return STROKES[k][char];
    }
    return { s: [], m: [] };
  }

  // ---------------- GOOGLE KOREAN FEMALE TTS ENGINE (SINGLE AUDIO, ZERO SPEECHSYNTHESIS OVERLAP) ----------------
  function loadVoicePrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || "{}");
      return {
        rate: typeof saved.rate === "number" ? saved.rate : 0.95,
        pitch: typeof saved.pitch === "number" ? saved.pitch : 1.0,
      };
    } catch {
      return { rate: 0.95, pitch: 1.0 };
    }
  }

  const VoiceEngine = {
    prefs: loadVoicePrefs(),
    cjmPlaying: false,
    cjmCancelToken: 0,
    playToken: 0,
    safetyTimer: null,
    currentAudio: null,

    init() {
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
      const nativeTts = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
      if (nativeTts && typeof nativeTts.stop === "function") {
        try { nativeTts.stop().catch(() => {}); } catch {}
      }
    },

    refreshVoices() {},

    savePrefs() {
      localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(this.prefs));
    },

    _cancelCurrentAudio() {
      this.playToken += 1;
      if (this.safetyTimer) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
      if (this.currentAudio) {
        const old = this.currentAudio;
        old._cancelled = true;
        this.currentAudio = null;
        try {
          old.pause();
          old.removeAttribute("src");
          old.load();
        } catch {}
      }
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
      const nativeTts = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
      if (nativeTts && typeof nativeTts.stop === "function") {
        try { nativeTts.stop().catch(() => {}); } catch {}
      }
    },

    stopPlayback() {
      this.cjmCancelToken += 1;
      this.cjmPlaying = false;
      this._cancelCurrentAudio();
      document.querySelectorAll(".cjm-verse-card.speaking").forEach((el) => el.classList.remove("speaking"));
      document.querySelectorAll(".cjm-char-tile.speaking-char").forEach((el) => el.classList.remove("speaking-char"));
      document.querySelectorAll(".pair-card.speaking").forEach((el) => el.classList.remove("speaking"));
      const btnPlay = $("btn-cjm-play-all");
      const btnStop = $("btn-cjm-stop");
      if (btnPlay) {
        btnPlay.disabled = false;
        btnPlay.textContent = state.tab === "cheonjamun" ? "🔊 20자 암기 음성 듣기" : "🔊 전체 듣기";
      }
      if (btnStop) btnStop.disabled = true;
      const btnStudyPlay = $("btn-study-play-all");
      const btnStudyStop = $("btn-study-stop");
      if (btnStudyPlay) {
        btnStudyPlay.disabled = false;
        btnStudyPlay.textContent = "🔊 전체 듣기";
      }
      if (btnStudyStop) btnStudyStop.disabled = true;
      if (elCjmNowPlaying) elCjmNowPlaying.classList.add("hidden");
    },

    speak(text, _style = "single", rateMultiplier = 1) {
      this._cancelCurrentAudio();
      const myPlayToken = this.playToken;

      return new Promise((resolve) => {
        const cleanText = String(text || "").trim().replace(/\s+/g, " ");
        const manifest = window.AUDIO_MANIFEST;
        const staticSrc = manifest && manifest[cleanText] ? manifest[cleanText] : null;
        const audioBase = (window.HANJA_AUDIO_BASE_URL || "").replace(/\/+$/, "");
        const resolvedStatic = staticSrc ? (audioBase ? `${audioBase}/${staticSrc}` : staticSrc) : null;
        const ttsUrl = resolvedStatic || `/api/tts?q=${encodeURIComponent(cleanText)}&v=sunhi`;

        const effectiveRate = Math.max(0.5, Math.min(1.8, (this.prefs.rate || 0.95) * rateMultiplier));
        const isNative = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
        const nativeTts = isNative && window.Capacitor.Plugins ? window.Capacitor.Plugins.TextToSpeech : null;

        let settled = false;
        const finish = (tag) => {
          if (settled) return;
          settled = true;
          if (this.safetyTimer) {
            clearTimeout(this.safetyTimer);
            this.safetyTimer = null;
          }
          if (this.currentAudio && this.currentAudio._playToken === myPlayToken) {
            this.currentAudio = null;
          }
          resolve(tag);
        };

        const speakNativeOrWeb = async () => {
          if (myPlayToken !== this.playToken) return finish("cancelled");
          if (nativeTts && typeof nativeTts.speak === "function") {
            try {
              await nativeTts.speak({
                text: cleanText,
                lang: "ko-KR",
                rate: effectiveRate,
                pitch: this.prefs.pitch || 1.0,
                volume: 1.0,
                category: "ambient",
              });
              if (myPlayToken !== this.playToken) return finish("cancelled");
              return finish("native-tts");
            } catch {}
          }
          if (!("speechSynthesis" in window)) return finish("error");
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(cleanText);
            utter.lang = "ko-KR";
            utter.rate = effectiveRate;
            utter.pitch = this.prefs.pitch || 1.0;
            utter.onend = () => finish("speech-synthesis");
            utter.onerror = () => finish("error");
            window.speechSynthesis.speak(utter);
          } catch {
            finish("error");
          }
        };

        if (nativeTts && !audioBase) {
          this.safetyTimer = setTimeout(() => {
            finish("timeout");
          }, Math.max(6000, text.length * 550));
          speakNativeOrWeb();
          return;
        }

        const audio = new Audio(ttsUrl);
        audio._cancelled = false;
        audio._playToken = myPlayToken;
        audio.playbackRate = effectiveRate;
        this.currentAudio = audio;

        audio.addEventListener("ended", () => {
          if (audio._cancelled || myPlayToken !== this.playToken) return finish("cancelled");
          finish("google-tts");
        });

        audio.addEventListener("error", () => {
          if (audio._cancelled || myPlayToken !== this.playToken) return finish("cancelled");
          speakNativeOrWeb();
        });

        this.safetyTimer = setTimeout(() => {
          finish("timeout");
        }, Math.max(6000, text.length * 550));

        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => finish("error"));
        }
      });
    },
  };

  // ---------------- SVG RENDERING & ANIMATION ----------------
  function medianToPath(pts) {
    if (!pts || pts.length === 0) return "";
    return pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`).join(" ");
  }

  function renderMainGlyphSvg(char, strokeData, options = {}) {
    const {
      showNums = state.showStrokeNums,
      highlightCount = null,
      ghostAll = false,
      activeIdx = -1,
      onlyHighlightIdx = null,
    } = options;
    const strokes = strokeData.s || [];
    const medians = strokeData.m || [];
    if (!strokes.length) {
      return `<div class="tian-fallback-glyph" aria-label="${escapeHtml(char)}">${escapeHtml(char)}</div>`;
    }

    const parts = [];
    if (ghostAll) {
      strokes.forEach((d) => parts.push(`<path d="${d}" fill="#e3dcd0" />`));
    }

    if (onlyHighlightIdx !== null) {
      strokes.forEach((d, idx) => {
        const fill = idx === onlyHighlightIdx ? "#c83e37" : "#dcd4c6";
        parts.push(`<path d="${d}" fill="${fill}" />`);
      });
    } else {
      const limit = highlightCount !== null ? highlightCount : strokes.length;
      for (let i = 0; i < limit; i++) {
        const fill = i === activeIdx ? "#c83e37" : "#1f2328";
        parts.push(`<path d="${strokes[i]}" fill="${fill}" />`);
      }
    }

    if (showNums && onlyHighlightIdx === null) {
      const limit = highlightCount !== null ? highlightCount : strokes.length;
      for (let i = 0; i < limit; i++) {
        const m = medians[i];
        if (!m || !m.length) continue;
        const [x, y] = m[0];
        const isHot = i === activeIdx;
        parts.push(
          `<g class="stroke-num-badge" pointer-events="none">` +
            `<circle cx="${x}" cy="${y}" r="42" fill="${isHot ? "#c83e37" : "#ffffff"}" stroke="${isHot ? "#ffffff" : "#c83e37"}" stroke-width="8" opacity="0.93" />` +
            `<text x="${x}" y="${y + 18}" text-anchor="middle" font-size="52" font-weight="800" font-family="sans-serif" fill="${isHot ? "#ffffff" : "#c83e37"}">${i + 1}</text>` +
          `</g>`
        );
      }
    }

    return `<svg viewBox="0 0 1024 1024" aria-label="${escapeHtml(char)} 획순">${parts.join("")}</svg>`;
  }

  function renderFanningStepSvg(strokeData, stepCount) {
    const strokes = strokeData.s || [];
    const medians = strokeData.m || [];
    if (!strokes.length) {
      return `<div class="tian-fallback-glyph" aria-label="${escapeHtml(char)}">${escapeHtml(char)}</div>`;
    }
    const paths = [];
    for (let i = stepCount; i < strokes.length; i++) {
      paths.push(`<path d="${strokes[i]}" fill="#ebe5da" />`);
    }
    for (let i = 0; i < stepCount - 1; i++) {
      paths.push(`<path d="${strokes[i]}" fill="#222222" />`);
    }
    if (stepCount - 1 < strokes.length) {
      paths.push(`<path d="${strokes[stepCount - 1]}" fill="#c83e37" />`);
      const m = medians[stepCount - 1];
      if (m && m.length) {
        paths.push(`<circle cx="${m[0][0]}" cy="${m[0][1]}" r="44" fill="#c83e37" stroke="#fff" stroke-width="10" />`);
      }
    }
    return `<svg viewBox="0 0 1024 1024">${paths.join("")}</svg>`;
  }

  function stopAnimation(boxId) {
    const cancel = state.activeAnim.get(boxId);
    if (cancel) {
      cancel();
      state.activeAnim.delete(boxId);
    }
  }

  function playStrokeAnimation(boxEl, char, strokeData) {
    const boxId = boxEl.id;
    stopAnimation(boxId);
    exitTraceMode(boxEl);

    const strokes = strokeData.s || [];
    const medians = strokeData.m || [];
    if (!strokes.length) {
      return `<div class="tian-fallback-glyph" aria-label="${escapeHtml(char)}">${escapeHtml(char)}</div>`;
    }
    if (!strokes.length) return;

    const svgHolder = boxEl.querySelector(".glyph-svg-holder");
    const clipPrefix = nextUid("clip");
    const perStrokeMs = SPEED_MS[state.animSpeed] || 500;
    let cancelled = false;
    let timer = null;

    state.activeAnim.set(boxId, () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      svgHolder.innerHTML = renderMainGlyphSvg(char, strokeData);
    });

    function renderFrame(idx) {
      if (cancelled) return;
      if (idx >= strokes.length) {
        state.activeAnim.delete(boxId);
        svgHolder.innerHTML = renderMainGlyphSvg(char, strokeData);
        return;
      }

      const defs = `<defs><clipPath id="${clipPrefix}-${idx}"><path d="${strokes[idx]}" /></clipPath></defs>`;
      const bgGhost = strokes.map((d) => `<path d="${d}" fill="#ece5d8" />`).join("");
      const donePaths = strokes.slice(0, idx).map((d) => `<path d="${d}" fill="#1f2328" />`).join("");
      const medD = medianToPath(medians[idx]);
      const animStroke =
        `<g clip-path="url(#${clipPrefix}-${idx})">` +
          `<path id="${clipPrefix}-anim" d="${medD}" fill="none" stroke="#c83e37" stroke-width="170" stroke-linecap="round" stroke-linejoin="round" />` +
        `</g>`;

      const numOverlay = state.showStrokeNums && medians[idx] && medians[idx].length
        ? `<circle cx="${medians[idx][0][0]}" cy="${medians[idx][0][1]}" r="42" fill="#c83e37" stroke="#fff" stroke-width="8" />` +
          `<text x="${medians[idx][0][0]}" y="${medians[idx][0][1] + 18}" text-anchor="middle" font-size="52" font-weight="800" font-family="sans-serif" fill="#fff">${idx + 1}</text>`
        : "";

      svgHolder.innerHTML = `<svg viewBox="0 0 1024 1024">${defs}${bgGhost}${donePaths}${animStroke}${numOverlay}</svg>`;

      const pathEl = document.getElementById(`${clipPrefix}-anim`);
      if (pathEl && typeof pathEl.getTotalLength === "function") {
        const len = Math.max(pathEl.getTotalLength(), 1);
        pathEl.style.strokeDasharray = `${len}`;
        pathEl.style.strokeDashoffset = `${len}`;
        pathEl.getBoundingClientRect();
        pathEl.style.transition = `stroke-dashoffset ${perStrokeMs}ms linear`;
        pathEl.style.strokeDashoffset = "0";
      }

      timer = setTimeout(() => renderFrame(idx + 1), perStrokeMs + 90);
    }

    renderFrame(0);
  }

  function exitTraceMode(boxEl) {
    const boxId = boxEl.id;
    const tr = state.tracingBoxes.get(boxId);
    if (!tr) return;
    if (tr.canvas && tr.canvas.parentNode) tr.canvas.remove();
    const wrap = boxEl.closest(".tian-stage-wrap");
    const btn = wrap ? wrap.querySelector(".btn-trace") : null;
    if (btn) btn.classList.remove("active");
    const status = wrap ? wrap.querySelector(".trace-status") : null;
    if (status) status.textContent = "";
    state.tracingBoxes.delete(boxId);
    const svgHolder = boxEl.querySelector(".glyph-svg-holder");
    svgHolder.innerHTML = renderMainGlyphSvg(tr.char, tr.strokeData);
  }

  function dist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  function validateDrawnStroke(userPts, medianPts) {
    if (!userPts || userPts.length < 2 || !medianPts || medianPts.length < 1) return false;
    const uStart = userPts[0];
    const uEnd = userPts[userPts.length - 1];
    const mStart = medianPts[0];
    const mEnd = medianPts[medianPts.length - 1];

    if (dist(uStart, mStart) > 235 || dist(uEnd, mEnd) > 265) return false;

    const mVec = [mEnd[0] - mStart[0], mEnd[1] - mStart[1]];
    const uVec = [uEnd[0] - uStart[0], uEnd[1] - uStart[1]];
    const mLen = Math.hypot(mVec[0], mVec[1]);
    const uLen = Math.hypot(uVec[0], uVec[1]);
    if (mLen > 90 && uLen > 40) {
      const cos = (mVec[0] * uVec[0] + mVec[1] * uVec[1]) / (mLen * uLen);
      if (cos < 0.25) return false;
    }
    return true;
  }

  function toggleTraceMode(boxEl, char, strokeData) {
    if (!strokeData || !strokeData.s || !strokeData.s.length) return;
    const boxId = boxEl.id;
    stopAnimation(boxId);

    if (state.tracingBoxes.has(boxId)) {
      exitTraceMode(boxEl);
      return;
    }

    const wrap = boxEl.closest(".tian-stage-wrap");
    const btn = wrap.querySelector(".btn-trace");
    const status = wrap.querySelector(".trace-status");
    const svgHolder = boxEl.querySelector(".glyph-svg-holder");
    btn.classList.add("active");

    const trState = { char, strokeData, step: 0, canvas: null };
    const canvas = document.createElement("canvas");
    canvas.className = "trace-canvas";
    const dpr = window.devicePixelRatio || 1;
    const cssSize = boxEl.getBoundingClientRect().width || 150;
    canvas.width = cssSize * dpr;
    canvas.height = cssSize * dpr;
    boxEl.appendChild(canvas);
    trState.canvas = canvas;
    state.tracingBoxes.set(boxId, trState);

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    function refreshTraceView(hintIdx = -1) {
      svgHolder.innerHTML = renderMainGlyphSvg(char, strokeData, {
        ghostAll: true,
        highlightCount: trState.step,
        activeIdx: hintIdx,
        showNums: state.showStrokeNums,
      });
      if (hintIdx >= 0 && strokeData.s[hintIdx]) {
        const svg = svgHolder.querySelector("svg");
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", strokeData.s[hintIdx]);
        p.setAttribute("fill", "rgba(200, 62, 55, 0.55)");
        svg.appendChild(p);
      }
      if (status) {
        status.textContent =
          trState.step >= strokeData.s.length
            ? "✨ 완성! 잘 썼습니다"
            : `${trState.step + 1} / ${strokeData.s.length}획 따라 쓰기`;
      }
    }

    refreshTraceView();

    let drawing = false;
    let pts = [];

    function toModelCoords(ev) {
      const r = canvas.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      return { cx: x, cy: y, mx: (x / r.width) * 1024, my: (y / r.height) * 1024 };
    }

    canvas.addEventListener("pointerdown", (ev) => {
      if (trState.step >= strokeData.s.length) {
        trState.step = 0;
        refreshTraceView();
      }
      drawing = true;
      canvas.setPointerCapture(ev.pointerId);
      const pt = toModelCoords(ev);
      pts = [[pt.mx, pt.my]];
      ctx.clearRect(0, 0, cssSize, cssSize);
      ctx.beginPath();
      ctx.moveTo(pt.cx, pt.cy);
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#c83e37";
    });

    canvas.addEventListener("pointermove", (ev) => {
      if (!drawing) return;
      const pt = toModelCoords(ev);
      pts.push([pt.mx, pt.my]);
      ctx.lineTo(pt.cx, pt.cy);
      ctx.stroke();
    });

    function finishStroke() {
      if (!drawing) return;
      drawing = false;
      ctx.clearRect(0, 0, cssSize, cssSize);
      const targetMed = strokeData.m[trState.step];
      if (validateDrawnStroke(pts, targetMed)) {
        trState.step += 1;
        refreshTraceView();
      } else {
        const cur = trState.step;
        refreshTraceView(cur);
        if (status) status.textContent = `방향/위치를 확인하세요 (${cur + 1}획)`;
      }
    }

    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
  }

  // ---------------- BASICS TAB ----------------
  function renderBasicsTab() {
    elStageKicker.textContent = "한자쓰기 기초 · 필순과 기본 획";
    elStageTitle.textContent = "필순(筆順) 8대 기본 원칙 · 영자팔법(永字八法) · 구조와 부수";
    elStageStats.textContent = "한자를 바르고 균형 있게 쓰기 위한 8가지 필순 원칙과 기본 붓놀림을 직접 눌러 익혀보세요.";
    if (elMarkDay) elMarkDay.classList.add("hidden");
    elPagination.classList.add("hidden");

    const rulesHtml = STROKE_RULES.map((rule) => {
      const exHtml = rule.chars
        .map((c) => {
          const boxId = nextUid("bas");
          const sd = getStrokeData(c.hanja, "basics");
          return `
            <div class="rule-ex-box">
              <div class="tian-stage-wrap">
                <div class="tian-box tian-sm" id="${boxId}" data-char="${c.hanja}" data-level="basics">
                  <div class="glyph-svg-holder">${renderMainGlyphSvg(c.hanja, sd)}</div>
                </div>
                <div class="char-controls">
                  <button class="ctrl-btn btn-play" data-box="${boxId}">▶ 획순</button>
                  <button class="ctrl-btn btn-trace" data-box="${boxId}">✍️ 따라쓰기</button>
                </div>
                <div class="trace-status"></div>
              </div>
              <div class="rule-ex-label">${escapeHtml(c.label)}</div>
            </div>
          `;
        })
        .join("");
      return `
        <article class="rule-card">
          <div class="rule-head">
            <span class="rule-num">${rule.num}</span>
            <span class="rule-title">${escapeHtml(rule.title)}</span>
          </div>
          <p class="rule-desc">${escapeHtml(rule.desc)}</p>
          <div class="rule-examples">${exHtml}</div>
        </article>
      `;
    }).join("");

    const yongBoxId = nextUid("yong");
    const yongSd = getStrokeData("永", "basics");
    const yongBtnsHtml = YONG_EIGHT.map(
      (item, idx) => `
        <button class="yong-stroke-btn" data-yong-box="${yongBoxId}" data-sidx="${item.strokeIdx}" data-yidx="${idx}">
          <div class="yong-stroke-name">${escapeHtml(item.name)}</div>
          <div class="yong-stroke-desc">${escapeHtml(item.desc)}</div>
        </button>
      `
    ).join("");

    const structHtml = STRUCTURES.map(
      (s) => `
        <div class="struct-card">
          <div class="struct-diagram">${escapeHtml(s.diagram)}</div>
          <div class="struct-name">${escapeHtml(s.name)}</div>
          <div class="struct-examples">${escapeHtml(s.examples)}</div>
          <div class="struct-note">${escapeHtml(s.note)}</div>
        </div>
      `
    ).join("");

    const radHtml = CORE_RADICALS.map(
      (r) => `
        <div class="rad-chip-card">
          <div class="rad-big">${escapeHtml(r.rad)}</div>
          <div class="rad-name">${escapeHtml(r.name)}</div>
          <div class="rad-meaning">${escapeHtml(r.meaning)}</div>
        </div>
      `
    ).join("");

    elCardsContainer.innerHTML = `
      <section class="basics-section">
        <h3 class="basics-section-title">1. 한자 필순(筆順) 8대 기본 원칙</h3>
        <p class="basics-section-desc">모든 한자는 아래 8가지 순서 원칙을 따르면 자연스럽게 빠르고 균형 있게 쓸 수 있습니다.</p>
        <div class="rules-grid">${rulesHtml}</div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">2. 영자팔법 (永字八法) — ‘永(길 영)’으로 배우는 8가지 기본 획</h3>
        <p class="basics-section-desc">‘永’ 한 글자 안에는 한자 서예와 정자 쓰기의 8가지 핵심 붓놀림이 모두 들어 있습니다. (해서체 5획 기준 — 아래 항목을 클릭해 해당 획을 확인하세요.)</p>
        <div class="yong-layout">
          <div class="yong-left">
            <div class="tian-stage-wrap">
              <div class="tian-box tian-lg" id="${yongBoxId}" data-char="永" data-level="basics">
                <div class="glyph-svg-holder">${renderMainGlyphSvg("永", yongSd)}</div>
              </div>
              <div class="char-controls">
                <button class="ctrl-btn btn-play" data-box="${yongBoxId}">▶ 永 전체 획순</button>
                <button class="ctrl-btn btn-trace" data-box="${yongBoxId}">✍️ 따라쓰기</button>
              </div>
              <div class="trace-status"></div>
            </div>
          </div>
          <div class="yong-strokes-grid">${yongBtnsHtml}</div>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">3. 한자의 5가지 자형(字形) 구조</h3>
        <p class="basics-section-desc">글자의 짜임새를 먼저 파악하면 칸 안에 알맞은 비율로 배치하기 쉬워집니다.</p>
        <div class="structures-grid">${structHtml}</div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">4. 꼭 알아둘 기초 부수(部首) 20선</h3>
        <p class="basics-section-desc">부수는 한자의 핵심 뜻을 담고 있는 길잡이입니다.</p>
        <div class="radicals-grid">${radHtml}</div>
      </section>
    `;
  }

  // ---------------- GRADE CHAR CARDS (2-CHAR PAIR OR 1-CHAR SINGLE) ----------------
  function renderCharPanelHtml(chObj, levelKey, boxId) {
    const strokeData = getStrokeData(chObj.hanja, levelKey);
    const hasStrokes = (strokeData.s || []).length > 0;
    const totalStrokes = hasStrokes ? strokeData.s.length : (chObj.strokeCount || 0);
    const altHtml = chObj.altReadings && chObj.altReadings.length
      ? `<div class="char-alt">다음자: ${escapeHtml(chObj.altReadings.join(" · "))}</div>`
      : "";

    const exHtml = (chObj.examples || [])
      .map(
        (ex) =>
          `<button class="ex-chip" data-search="${escapeHtml(ex.w)}" title="${escapeHtml(ex.d ? `${ex.w}(${ex.r}) — ${ex.d}` : `${ex.w} 검색`)}">${escapeHtml(ex.w)} <small>(${escapeHtml(ex.r)})</small></button>`
      )
      .join("");

    const fanSteps = [];
    if (hasStrokes) {
      for (let k = 1; k <= strokeData.s.length; k++) {
        fanSteps.push(
          `<div class="fan-step" data-box="${boxId}" data-step="${k}" title="${k}획까지 보기">` +
            `<span class="fan-step-num">${k}</span>` +
            renderFanningStepSvg(strokeData, k) +
          `</div>`
        );
      }
    }

    const fanSectionHtml = hasStrokes
      ? `
        <div class="fanning-section">
          <button type="button" class="fanning-toggle-btn" aria-expanded="false">
            <span>단계별 획순도<br><small>(먹색: 이전 획 · 주홍: 현재 획)</small></span>
            <span class="fanning-toggle-right">총 ${totalStrokes}획 <span class="fanning-toggle-arrow">▾ 펼치기</span></span>
          </button>
          <div class="fanning-strip hidden">${fanSteps.join("")}</div>
        </div>
      `
      : `
        <div class="fanning-section">
          <div class="fanning-empty-note">희귀 한자(${totalStrokes || "-"}획)는 SVG 필순 애니메이션 대신 기본 자형과 훈·음 정보를 제공합니다.</div>
        </div>
      `;

    return `
      <div class="char-panel">
        <div class="char-top">
          <div class="tian-stage-wrap">
            <div class="tian-box" id="${boxId}" data-char="${escapeHtml(chObj.hanja)}" data-level="${levelKey}">
              <div class="glyph-svg-holder">${renderMainGlyphSvg(chObj.hanja, strokeData)}</div>
            </div>
            <div class="char-controls">
              <button class="ctrl-btn btn-play" data-box="${boxId}" ${hasStrokes ? "" : "disabled"}>▶ 획순</button>
              <button class="ctrl-btn btn-trace" data-box="${boxId}" ${hasStrokes ? "" : "disabled"}>✍️ 따라쓰기</button>
              <button class="ctrl-btn btn-speak-char" data-tts="${escapeHtml(chObj.hun + " " + chObj.eum)}" title="훈·음 듣기">🔊</button>
            </div>
            <div class="trace-status"></div>
          </div>

          <div class="char-info">
            ${altHtml}
            ${exHtml ? `<div class="char-examples"><span class="ex-label">활용어</span>${exHtml}</div>` : ""}
          </div>
        </div>
        ${fanSectionHtml}
      </div>
    `;
  }

  function renderPairCardHtml(pair, levelKey, stepNum) {
    const isDone = state.completed.has(pair.id);
    const ds = DATASETS[levelKey];
    const orgLabel = (ds && ds.meta && ds.meta.orgName) || "";
    const levelLabel = (ds && ds.meta && ds.meta.label) || levelKey;
    const chObj = pair.chars[0];
    const fmtClass = pair.examFormat === "write" ? "badge-write" : "badge-obj";
    const fmtBadge = pair.examFormatLabel
      ? `<span class="badge ${fmtClass}">${escapeHtml(pair.examFormatLabel)}</span>`
      : "";
    const writeSubBadge = pair.writeBadge
      ? `<span class="badge ${pair.writeBadge === "쓰기 미출제" ? "badge-nowrite" : "badge-write-sub"}">${escapeHtml(pair.writeBadge)}</span>`
      : "";
    const pastBadge = pair.examCount > 0
      ? `<span class="badge badge-past">기출 ${pair.examCount}회</span>`
      : "";

    return `
      <article class="pair-card ${isDone ? "done" : ""}" data-pair-id="${pair.id}">
        <header class="pair-card-header">
          <div class="pair-header-top">
            <div class="pair-word-group">
              <span class="pair-hanja">${escapeHtml(chObj.hanja)}</span>
              <span class="pair-reading">${escapeHtml(chObj.hun)} ${escapeHtml(chObj.eum)}</span>
            </div>
            <button class="btn-done ${isDone ? "checked" : ""}" data-toggle-done="${pair.id}">
              ${isDone ? "✓ 학습 완료" : "완료 체크"}
            </button>
          </div>
          <div class="pair-badges">
            <span class="badge">${escapeHtml(orgLabel ? `${orgLabel} ${levelLabel}` : levelLabel)} Day ${stepNum} · #${String(pair.seq).padStart(3, "0")}</span>
            ${fmtBadge}
            ${writeSubBadge}
            ${pastBadge}
          </div>
          <div class="pair-meaning">부수 <strong>${escapeHtml(chObj.radical)}</strong> (${escapeHtml(chObj.radicalName || chObj.radical)}) · 총 <strong>${chObj.strokeCount || "-"}획</strong></div>
        </header>
        <div class="char-grid single-col">
          ${renderCharPanelHtml(chObj, levelKey, nextUid("box"))}
        </div>
      </article>
    `;
  }

  // ---------------- ORG-ONLY EXAM INFO TAB ----------------
  function buildOrgScheduleTableHtml(orgKeyword) {
    if (state.examSchedules === null) {
      loadAndRenderSchedules().then(() => {
        if (state.tab === "examinfo") renderExamInfoTab();
      });
      return `<div class="info-note-box">시험 일정을 불러오는 중입니다...</div>`;
    }
    const rows = (state.examSchedules || [])
      .filter((r) => r.org.includes(orgKeyword))
      .map((r) => ({ ...r, dday: diffDaysFromToday(parseYmdLocal(r.examDate)) }))
      .sort((a, b) => a.examDate.localeCompare(b.examDate));

    if (!rows.length) {
      return `<div class="info-note-box">등록된 시험 일정이 없습니다. 공식 홈페이지에서 최신 일정을 확인하세요.</div>`;
    }

    const nextUpcoming = rows.find((r) => r.dday !== null && r.dday >= 0);
    const body = rows.map((r) => {
      const regSt = getRegStatusText(r.reg);
      const ddayText =
        r.dday === null ? "-" : r.dday > 0 ? `D-${r.dday}` : r.dday === 0 ? "D-Day" : "종료";
      const isNext = nextUpcoming && nextUpcoming.examDate === r.examDate && nextUpcoming.kind === r.kind;
      return `
        <tr class="${isNext ? "highlight-row" : ""}">
          <td><strong>${escapeHtml(r.kind || "정기")}</strong></td>
          <td>${escapeHtml(r.reg || "-")}</td>
          <td><strong>${escapeHtml(r.examDate || "-")}</strong></td>
          <td>${escapeHtml(r.resultDate || "-")}</td>
          <td>${escapeHtml(regSt.text)} · <strong>${escapeHtml(ddayText)}</strong></td>
        </tr>
      `;
    }).join("");

    return `
      <div class="info-table-wrap">
        <table class="info-table">
          <thead><tr><th>구분</th><th>원서접수일</th><th>시험일</th><th>합격발표일</th><th>진행 상태</th></tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    `;
  }

  function getOrgRegistrationButtonState(orgKeyword) {
    if (state.examSchedules === null) {
      return { openNow: false, label: "인터넷 원서접수 (일정 확인중)" };
    }
    const rows = (state.examSchedules || []).filter((r) => r.org.includes(orgKeyword));
    const openRow = rows.find((r) => getRegStatusText(r.reg).openNow);
    if (openRow) {
      return { openNow: true, label: "인터넷 원서접수처 (접수중) ↗" };
    }
    const upcomingStarts = rows
      .map((r) => {
        const first = String(r.reg || "").split("~")[0];
        return diffDaysFromToday(parseYmdLocal(first));
      })
      .filter((d) => d !== null && d > 0)
      .sort((a, b) => a - b);

    if (upcomingStarts.length > 0) {
      return { openNow: false, label: `인터넷 원서접수 (접수 전 · D-${upcomingStarts[0]})` };
    }
    return { openNow: false, label: "인터넷 원서접수 (접수 마감)" };
  }

  function renderExamInfoTab() {
    const isEomun = state.org === "eomun";
    const orgName = isEomun ? "사단법인 한국어문회" : "사단법인 대한검정회";
    elStageKicker.textContent = `시험정보 · ${orgName} 공식 안내`;
    elStageTitle.textContent = isEomun
      ? "한국어문회 한자능력급수 시험 안내 (종류 · 일정 · 급수 · 출제 · 합격 · 시상 · 응시료)"
      : "대한검정회 한자급수자격검정 안내 (종류 · 일정 · 급수 · 출제 · 합격 · 시상 · 응시료)";
    elStageStats.textContent = isEomun
      ? "한국어문회 8급~특급(5,978자) 시험 전용 안내입니다."
      : "대한검정회 8급~대사범(4,998자) 시험 전용 안내입니다.";
    if (elMarkDay) elMarkDay.classList.add("hidden");
    elPagination.classList.add("hidden");

    const EI = window.EXAM_INFO;
    if (isEomun) {
      const parsedNums = EI.eomun.grades.map((r) => Number(String(r[1]).replace(/,/g, "")) || 0);
      const gradeRows = EI.eomun.grades.map((r, idx) => {
        const curTotal = parsedNums[idx];
        const prevTotal = idx + 1 < parsedNums.length ? parsedNums[idx + 1] : 0;
        const delta = curTotal - prevTotal;
        const deltaText = prevTotal === 0 ? `${curTotal.toLocaleString()}자` : `+${delta.toLocaleString()}자`;
        const scopeText = r[0] === "8급" ? "8급" : `8급 ~ ${r[0]}`;
        return `
          <tr class="${["6급", "4급", "3급"].includes(r[0]) ? "highlight-row" : ""}">
            <td><strong>${escapeHtml(r[0])}</strong></td>
            <td>${escapeHtml(deltaText)}</td>
            <td><strong>${escapeHtml(r[1])}자</strong></td>
            <td><strong>${r[2] === "-" ? "-" : `${escapeHtml(r[2])}자`}</strong></td>
            <td>${escapeHtml(scopeText)}</td>
            <td class="left">${escapeHtml(r[3])}</td>
          </tr>
        `;
      }).join("");

      const qTypeRows = EI.eomun.questionTypes.map((r) => `
        <tr><td class="left"><strong>${escapeHtml(r[0])}</strong></td><td class="left">${escapeHtml(r[1])}</td></tr>
      `).join("");

      const bpHeaders = ["유형", "특급", "특급II", "1급", "2급", "3급", "3급II", "4급", "4급II", "5급", "5급II", "6급", "6급II", "7급", "7급II", "8급"];
      const bpRows = EI.eomun.blueprints.map((r, idx) => `
        <tr class="${idx === EI.eomun.blueprints.length - 1 ? "highlight-row" : ""}">
          ${r.map((cell, ci) => `<td class="${ci === 0 ? "left" : ""}">${escapeHtml(cell)}</td>`).join("")}
        </tr>
      `).join("");

      const passRows = EI.eomun.passing.map((r) => `
        <tr><td><strong>${escapeHtml(r[0])}</strong></td><td>${r[1]}문항</td><td><strong>${r[2]}문항</strong></td><td>${escapeHtml(r[3])}</td></tr>
      `).join("");

      const awardHeaders = ["구분", "특급·특급II·1급", "2급·3급", "3급II", "4급·4급II", "5급·5급II", "6급", "6급II", "7급", "7급II", "8급"];
      const awardRows = EI.eomun.awards.map((r) => `
        <tr>${r.map((cell, ci) => `<td class="${ci === 0 ? "left" : ""}">${escapeHtml(cell)}</td>`).join("")}</tr>
      `).join("");

      const eomunRegBtn = getOrgRegistrationButtonState("한국어문회");
      const eomunRegHtml = eomunRegBtn.openNow
        ? `<a class="info-official-link secondary" href="https://exm.hanja.re.kr" target="_blank" rel="noopener noreferrer">${escapeHtml(eomunRegBtn.label)}</a>`
        : `<button type="button" class="info-official-link disabled" disabled>${escapeHtml(eomunRegBtn.label)}</button>`;

      elCardsContainer.innerHTML = `
        <section class="basics-section">
          <h3 class="basics-section-title">1. 시험의 종류 및 공식 안내 링크</h3>
          <div class="info-compare-grid">
            <div class="info-card-box">
              <h4>정기시험 (전 급수 · 8급 ~ 특급)</h4>
              <ul class="info-kv-list">
                <li><strong>응시 가능 급수:</strong> <strong>특급 ~ 8급</strong> 전체 15개 급수</li>
                <li><strong>자격 구분:</strong> 국가공인(특급·특급II·1급·2급·3급·3급II) + 등록민간자격(4급~8급) 모두 응시 가능</li>
                <li><strong>시행 방식:</strong> 전국 고사장 현장 필기시험 (연 4회 내외 정기 시행)</li>
              </ul>
            </div>
            <div class="info-card-box">
              <h4>수시시험 (기초·교육 급수 · 8급 ~ 4급)</h4>
              <ul class="info-kv-list">
                <li><strong>응시 가능 급수:</strong> <strong>4급 · 4급II · 5급 · 5급II · 6급 · 6급II · 7급 · 7급II · 8급</strong></li>
                <li><strong>유의 사항:</strong> 국가공인 급수(3급II ~ 특급)는 수시시험에서 응시할 수 없으며 <strong>정기시험</strong>으로만 응시 가능합니다.</li>
                <li><strong>환불 기준:</strong> 정기시험과 별도 규정이 적용될 수 있으므로 회차별 공고 확인 필요</li>
              </ul>
            </div>
          </div>
          <div class="info-link-box">
            <span>📌 <strong>자세한 시험 정보는 아래 링크에서 확인하세요.</strong> (원서접수 · 고사장 · 세부 요강)</span>
            <div class="info-link-actions">
              <a class="info-official-link" href="https://www.hanja.re.kr" target="_blank" rel="noopener noreferrer">한국어문회 공식 홈페이지 ↗</a>
              ${eomunRegHtml}
            </div>
          </div>
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">2. 시험 일정</h3>
          <p class="basics-section-desc">가장 가까운 예정 시험 행이 강조 표시됩니다. 원서접수·발표일과 D-Day를 함께 확인할 수 있습니다.</p>
          ${buildOrgScheduleTableHtml("한국어문회")}
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">3. 급수별 배정 한자 및 누적 암기량 (15개 급수 · 총 5,978자)</h3>
          <p class="basics-section-desc">모든 급수는 <strong>하위 급수 한자가 누적 포함</strong>됩니다. 예를 들어 <strong>6급</strong>을 응시하려면 8급(50)+7급II(+50)+7급(+50)+6급II(+75)+6급(+75) = <strong>총 300자(쓰기 150자)</strong>를 암기해야 합니다.</p>
          <div class="info-table-wrap">
            <table class="info-table">
              <thead><tr><th>급수</th><th>신규 배정(읽기)</th><th>누적 총 읽기</th><th>누적 총 쓰기</th><th>누적 암기 범위</th><th class="left">수준 및 특성</th></tr></thead>
              <tbody>${gradeRows}</tbody>
            </table>
          </div>
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">4. 문제 유형별 급수 및 출제 기준 (13종)</h3>
          <div class="info-table-wrap">
            <table class="info-table">
              <thead><tr><th class="left">문제 유형</th><th class="left">설명</th></tr></thead>
              <tbody>${qTypeRows}</tbody>
            </table>
          </div>
          <div class="info-table-wrap" style="margin-top:14px;">
            <table class="info-table">
              <thead><tr>${bpHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
              <tbody>${bpRows}</tbody>
            </table>
          </div>
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">5. 합격 기준</h3>
          <p class="basics-section-desc">특급·특급II·1급은 80% 이상, 2급~8급은 70% 이상 득점 시 합격입니다 (1문항당 1점).</p>
          <div class="info-table-wrap">
            <table class="info-table">
              <thead><tr><th>급수 구분</th><th>출제 문항</th><th>합격 문항</th><th>합격 비율</th></tr></thead>
              <tbody>${passRows}</tbody>
            </table>
          </div>
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">6. 시상 기준</h3>
          <div class="info-table-wrap">
            <table class="info-table">
              <thead><tr>${awardHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
              <tbody>${awardRows}</tbody>
            </table>
          </div>
          <div class="info-note-box">※ 대학생·일반인·군인은 시상 대상에 해당되지 않습니다.</div>
        </section>

        <section class="basics-section">
          <h3 class="basics-section-title">7. 응시료 · 급수증 발급비 · 환불 규정</h3>
          <div class="info-compare-grid">
            <div class="info-card-box">
              <h4>공인민간자격 (특급 · 특급II · 1급 · 2급 · 3급 · 3급II)</h4>
              <ul class="info-kv-list">
                <li><strong>자격발급기관:</strong> 사단법인 한국어문회 (등록번호 2008-0645 / 공인번호 교육부 제2023-11호)</li>
                <li><strong>응시료:</strong> 특급·특급II·1급 <strong>50,000원</strong> / 2급·3급·3급II <strong>30,000원</strong></li>
                <li><strong>급수증 발급비:</strong> 인터넷 출력 무료 (상장형 2,000원 / 카드형 3,000원 + 등기우편료 4,000원)</li>
                <li><strong>환불규정:</strong> 접수마감일까지 100%, 시험일-5일까지 50%, 시험일-4일 이후 환불 불가</li>
              </ul>
            </div>
            <div class="info-card-box">
              <h4>등록(비공인)민간자격 (4급 ~ 8급)</h4>
              <ul class="info-kv-list">
                <li><strong>자격종류:</strong> 등록(비공인)민간자격 (등록번호 2008-0645, 민간자격정보서비스 www.pqi.or.kr)</li>
                <li><strong>응시료:</strong> 4급·4급II·5급·5급II·6급·6급II·7급·7급II·8급 <strong>25,000원</strong></li>
                <li><strong>급수증 발급비:</strong> 인터넷 출력 무료 (제작 발급 시 상장형 2,000원 / 카드형 3,000원 + 등기 4,000원)</li>
                <li><strong>환불규정:</strong> 접수마감일까지 100%, 시험일-5일까지 50%, 시험일-4일 이후 환불 불가</li>
              </ul>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const schedRows = EI.daehan.schedule.map((r) => `
      <tr><td><strong>${escapeHtml(r[0])}</strong></td><td>${escapeHtml(r[1])}</td><td class="left">${escapeHtml(r[2])}</td></tr>
    `).join("");
    const daehanTotals = EI.daehan.subjects.map((r) => {
      const m = String(r[1]).match(/한자\s*([\d,]+)/);
      return m ? Number(m[1].replace(/,/g, "")) : 0;
    });
    const subjRows = EI.daehan.subjects.map((r, idx) => {
      const curTotal = daehanTotals[idx];
      const prevTotal = idx + 1 < daehanTotals.length ? daehanTotals[idx + 1] : 0;
      const deltaText = curTotal === 0 ? "고전문헌" : prevTotal === 0 ? `${curTotal.toLocaleString()}자` : `+${(curTotal - prevTotal).toLocaleString()}자`;
      const totalText = curTotal === 0 ? "5,000자+" : `${curTotal.toLocaleString()}자`;
      const scopeText = r[0] === "8급" ? "8급" : `8급 ~ ${r[0]}`;
      return `
        <tr class="${["6급", "4급", "3급"].includes(r[0]) ? "highlight-row" : ""}">
          <td><strong>${escapeHtml(r[0])}</strong></td>
          <td>${escapeHtml(deltaText)}</td>
          <td><strong>${escapeHtml(totalText)}</strong></td>
          <td>${escapeHtml(scopeText)}</td>
          <td class="left">${escapeHtml(r[1])}</td>
          <td>${escapeHtml(r[2])}</td>
          <td>${escapeHtml(r[3])}</td>
          <td>${escapeHtml(r[4])}</td>
        </tr>
      `;
    }).join("");
    const passRows = EI.daehan.passing.map((r) => `
      <tr><td><strong>${escapeHtml(r[0])}</strong></td><td class="left">${escapeHtml(r[1])}</td><td><strong>${escapeHtml(r[2])}</strong></td></tr>
    `).join("");

    const daehanRegBtn = getOrgRegistrationButtonState("대한검정회");
    const daehanRegHtml = daehanRegBtn.openNow
      ? `<a class="info-official-link secondary" href="https://www.hanja.ne.kr" target="_blank" rel="noopener noreferrer">${escapeHtml(daehanRegBtn.label)}</a>`
      : `<button type="button" class="info-official-link disabled" disabled>${escapeHtml(daehanRegBtn.label)}</button>`;

    elCardsContainer.innerHTML = `
      <section class="basics-section">
        <h3 class="basics-section-title">1. 시험의 종류 및 공식 안내 링크</h3>
        <div class="info-compare-grid">
          <div class="info-card-box">
            <h4>정기검정 · 현장 필기시험 (전 등급 · 8급 ~ 대사범)</h4>
            <ul class="info-kv-list">
              <li><strong>응시 가능 등급:</strong> <strong>8급 ~ 대사범</strong> 전체 등급</li>
              <li><strong>입실 및 시험 시작:</strong> 오후 1시 40분 전국 동시 입실 완료 (13:40 이후 입실 불가) · 오후 2시 정각 시작</li>
              <li><strong>자격 구분:</strong> 국가공인(2급 ~ 대사범) 및 등록민간자격(8급 ~ 준2급) 모두 시행</li>
            </ul>
          </div>
          <div class="info-card-box">
            <h4>온라인시험 · 자기주도형 (8급 ~ 3급)</h4>
            <ul class="info-kv-list">
              <li><strong>응시 가능 등급:</strong> 등록민간자격 <strong>8급 ~ 3급</strong> (8급·7급·6급·준5급·5급·준4급·4급·준3급·3급)</li>
              <li><strong>응시 환경:</strong> 윈도우 PC 또는 지원 태블릿 전용 (아이폰·맥북·아이패드 등 애플 기기 응시 불가)</li>
              <li><strong>유의 사항:</strong> 온라인 접수 시 결제 수수료(1,000원) 별도 부과</li>
            </ul>
          </div>
        </div>
        <div class="info-link-box">
          <span>📌 <strong>자세한 시험 정보는 아래 링크에서 확인하세요.</strong> (원서접수 · 시험요강 · 공지사항)</span>
          <div class="info-link-actions">
            <a class="info-official-link" href="https://www.hanja.ne.kr" target="_blank" rel="noopener noreferrer">대한검정회 공식 홈페이지 ↗</a>
            ${daehanRegHtml}
          </div>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">2. 시험 일정 및 시험 시간 안내</h3>
        <p class="basics-section-desc">가장 가까운 예정 시험 행이 강조 표시됩니다. 아래 등급별 시험 시간표도 함께 확인하세요.</p>
        ${buildOrgScheduleTableHtml("대한검정회")}
        <div class="info-table-wrap" style="margin-top:14px;">
          <table class="info-table">
            <thead><tr><th>등급</th><th>총 소요시간</th><th class="left">세부 일정</th></tr></thead>
            <tbody>${schedRows}</tbody>
          </table>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">3. 급수별 배정 한자 및 누적 암기량 (15개 등급 · 총 5,000자+)</h3>
        <p class="basics-section-desc">상위 등급은 하위 등급의 선정한자가 <strong>누적 포함</strong>됩니다. 예를 들어 <strong>6급</strong>은 8급(30)+7급(+20)+6급(+20) = <strong>총 70자</strong>를 암기해야 합니다.</p>
        <div class="info-table-wrap">
          <table class="info-table">
            <thead><tr><th>등급</th><th>신규 한자</th><th>누적 총 한자</th><th>누적 암기 범위</th><th class="left">검정과목</th><th>문항수</th><th>시험시간</th><th>출제형식</th></tr></thead>
            <tbody>${subjRows}</tbody>
          </table>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">4. 문제 유형별 급수 및 출제 기준</h3>
        <div class="info-table-wrap">
          <table class="info-table">
            <thead><tr><th>등급 구분</th><th class="left">출제 형식</th><th class="left">주요 평가 영역</th></tr></thead>
            <tbody>
              <tr><td><strong>8급 ~ 7급</strong></td><td class="left">객관식 25문항 (40분)</td><td class="left">기초 한자 훈·음, 독음, 부수·획수·필순 기초</td></tr>
              <tr><td><strong>6급 ~ 3급</strong></td><td class="left">객관식 50문항 (40분)</td><td class="left">독음, 훈·음, 반의어/동의어, 동음이의어, 성어·어휘 활용</td></tr>
              <tr><td><strong>준2급 ~ 2급</strong></td><td class="left">객관식 50 + 주관식 50 (총 100문항, 60분)</td><td class="left">한문지식(1,500~2,000자) + 초급한문 Ⅰ·Ⅱ 및 한자 쓰기</td></tr>
              <tr><td><strong>준1급 ~ 사범</strong></td><td class="left">객관식 50 + 주관식 100 (총 150문항, 90분)</td><td class="left">한문지식(2,500~5,000자) + 중급/고급한문 원전 독해·쓰기</td></tr>
              <tr><td><strong>대사범</strong></td><td class="left">10개 지문 100문항 (60분)</td><td class="left">대학·논어·맹자·중용·고문진보·사략 국역 및 논술</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">5. 합격 기준</h3>
        <div class="info-table-wrap">
          <table class="info-table">
            <thead><tr><th>등급</th><th class="left">배점 및 합격 점수</th><th>합격 문항 수</th></tr></thead>
            <tbody>${passRows}</tbody>
          </table>
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">6. 시상 기준</h3>
        <div class="info-note-box">
          대한검정회 성적우수자 시상(장학/표창) 기준은 시행 회차 및 응시 대상별 공고에 따라 운영됩니다. 세부 시상 요강은 <a href="https://www.hanja.ne.kr" target="_blank" rel="noopener noreferrer">대한검정회 공식 홈페이지</a> 공지사항을 확인해 주세요.
        </div>
      </section>

      <section class="basics-section">
        <h3 class="basics-section-title">7. 응시료 · 결제 수수료 안내</h3>
        <div class="info-table-wrap">
          <table class="info-table">
            <thead><tr><th>등급 구간</th><th>정기검정 (현장)</th><th>온라인시험 (8급~3급)</th><th class="left">비고</th></tr></thead>
            <tbody>
              <tr><td><strong>8급 ~ 5급</strong></td><td>20,000원</td><td>20,000원</td><td class="left">온라인 시험 접수 시 결제 수수료 1,000원 별도</td></tr>
              <tr><td><strong>준4급 ~ 준3급</strong></td><td>22,000원</td><td>22,000원</td><td class="left">온라인 시험 접수 시 결제 수수료 1,000원 별도</td></tr>
              <tr><td><strong>3급</strong></td><td>25,000원</td><td>25,000원</td><td class="left">온라인 시험은 등록민간자격(8급~3급)만 시행</td></tr>
              <tr><td><strong>준2급 ~ 2급</strong></td><td>25,000원</td><td>미시행</td><td class="left">정기검정(현장 필기)만 응시 가능</td></tr>
              <tr><td><strong>준1급 ~ 1급</strong></td><td>40,000원</td><td>미시행</td><td class="left">정기검정(현장 필기)만 응시 가능</td></tr>
              <tr><td><strong>사범 ~ 대사범</strong></td><td>58,000원</td><td>미시행</td><td class="left">정기검정(현장 필기)만 응시 가능</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // ---------------- CHEONJAMUN TAB (20 CHARS / UNIT) ----------------
  function renderCheonjamunVerseHtml(verse) {
    const maskHanja = state.cjmMask === "hide-hanja";
    const maskHuneum = state.cjmMask === "hide-huneum";
    const verseSpeech = verse.chars.map((c) => c.ttsText).join(", ");

    const tilesHtml = verse.chars
      .map((ch, cIdx) => {
        const boxId = nextUid("cjm");
        const sd = getStrokeData(ch.hanja, "cheonjamun");
        const fanSteps = sd.s
          .map(
            (_, k) =>
              `<div class="fan-step" data-box="${boxId}" data-step="${k + 1}" title="${k + 1}획까지 보기">` +
                `<span class="fan-step-num">${k + 1}</span>` +
                renderFanningStepSvg(sd, k + 1) +
              `</div>`
          )
          .join("");

        return `
          <div class="cjm-char-tile" data-tile-idx="${cIdx}">
            <div class="tian-stage-wrap">
              <div class="tian-box tian-sm ${maskHanja ? "masked-blur" : ""}" id="${boxId}" data-char="${escapeHtml(ch.hanja)}" data-level="cheonjamun" data-mask-target="1">
                <div class="glyph-svg-holder">${renderMainGlyphSvg(ch.hanja, sd)}</div>
              </div>
              <div class="char-controls">
                <button class="ctrl-btn btn-speak-char" data-tts="${escapeHtml(ch.ttsText)}" title="${escapeHtml(ch.ttsText)} 듣기">🔊</button>
                <button class="ctrl-btn btn-play" data-box="${boxId}">▶ 획순</button>
                <button class="ctrl-btn btn-trace" data-box="${boxId}">✍️</button>
                <button class="ctrl-btn btn-cjm-fan-toggle" data-fan="${boxId}-fan">획순도</button>
              </div>
              <div class="trace-status"></div>
            </div>
            <div class="cjm-huneum ${maskHuneum ? "masked-blur" : ""}" data-mask-target="1">
              ${escapeHtml(ch.hun)} <span class="cjm-eum">${escapeHtml(ch.eum)}</span>
            </div>
            <div class="cjm-submeta">부수 ${escapeHtml(ch.radical)} · ${sd.s.length}획</div>
            <div id="${boxId}-fan" class="cjm-fan-drawer hidden">
              <div class="fanning-strip">${fanSteps}</div>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <article class="cjm-verse-card" data-verse-idx="${verse.verseIndex}">
        <header class="cjm-verse-head">
          <div class="cjm-verse-main">
            <span class="badge badge-word">제${String(verse.verseIndex).padStart(3, "0")}구</span>
            <span class="cjm-verse-hanja ${maskHanja ? "masked-blur" : ""}" data-mask-target="1">${escapeHtml(verse.hanja4)}</span>
            <span class="cjm-verse-reading ${maskHuneum ? "masked-blur" : ""}" data-mask-target="1">${escapeHtml(verse.reading4)}</span>
          </div>
          <div class="cjm-verse-tr">${escapeHtml(verse.translation)}</div>
          <button class="btn-outline-sm btn-speak-verse" data-tts="${escapeHtml(verseSpeech)}" data-verse="${verse.verseIndex}">
            🔊 4자 암기 듣기
          </button>
        </header>
        <div class="cjm-chars-grid">${tilesHtml}</div>
      </article>
    `;
  }

  function waitMs(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function playCheonjamun20Sequence() {
    const unitObj = DATASETS.cheonjamun.units[state.cjmUnit - 1];
    if (!unitObj) return;

    VoiceEngine.stopPlayback();
    VoiceEngine.cjmPlaying = true;
    const myToken = VoiceEngine.cjmCancelToken;
    const rate = Number(VoiceEngine.prefs.rate) || 1;
    const btnPlay = $("btn-cjm-play-all");
    const btnStop = $("btn-cjm-stop");
    btnPlay.disabled = true;
    btnStop.disabled = false;

    const verses = unitObj.verses;
    do {
      for (let i = 0; i < verses.length; i++) {
        if (myToken !== VoiceEngine.cjmCancelToken) return;
        const v = verses[i];

        document.querySelectorAll(".cjm-verse-card.speaking").forEach((el) => el.classList.remove("speaking"));
        const card = document.querySelector(`.cjm-verse-card[data-verse-idx="${v.verseIndex}"]`);
        if (card) card.classList.add("speaking");

        for (let ci = 0; ci < v.chars.length; ci++) {
          if (myToken !== VoiceEngine.cjmCancelToken) return;
          const ch = v.chars[ci];
          document.querySelectorAll(".cjm-char-tile.speaking-char").forEach((el) => el.classList.remove("speaking-char"));
          if (card) {
            const tile = card.querySelector(`.cjm-char-tile[data-tile-idx="${ci}"]`);
            if (tile) tile.classList.add("speaking-char");
          }

          elCjmNowPlaying.textContent = `🔊 암기 재생 (${i + 1}/5구 · ${i * 4 + ci + 1}/20자): ${ch.hanja} — ${ch.ttsText}`;
          elCjmNowPlaying.classList.remove("hidden");

          await VoiceEngine.speak(ch.ttsText, "cheonjamun", rate);
          if (myToken !== VoiceEngine.cjmCancelToken) return;
          await waitMs(Math.round(220 / rate));
        }
        await waitMs(Math.round(350 / rate));
      }
    } while ($("toggle-cjm-loop").checked && myToken === VoiceEngine.cjmCancelToken);

    if (myToken === VoiceEngine.cjmCancelToken) {
      VoiceEngine.stopPlayback();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function playStudyStepSequence() {
    const levelKey = getActiveLevelKey();
    const ds = DATASETS[levelKey];
    if (!ds) return;
    const stepObj = ds.steps[state.step - 1];
    if (!stepObj || !stepObj.pairs || !stepObj.pairs.length) return;

    VoiceEngine.stopPlayback();
    VoiceEngine.cjmPlaying = true;
    const myToken = VoiceEngine.cjmCancelToken;
    const rate = Number(VoiceEngine.prefs.rate) || 1;
    const btnPlay = $("btn-cjm-play-all");
    const btnStop = $("btn-cjm-stop");
    if (btnPlay) btnPlay.disabled = true;
    if (btnStop) btnStop.disabled = false;

    const pairs = stepObj.pairs;
    do {
      for (let i = 0; i < pairs.length; i++) {
        if (myToken !== VoiceEngine.cjmCancelToken) return;
        const p = pairs[i];
        const chObj = p.chars && p.chars[0];
        if (!chObj) continue;

        document.querySelectorAll(".pair-card.speaking").forEach((el) => el.classList.remove("speaking"));
        const card = document.querySelector(`.pair-card[data-pair-id="${p.id}"]`);
        if (card) {
          card.classList.add("speaking");
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        const ttsText = `${chObj.hun} ${chObj.eum}`.trim();
        if (btnPlay) {
          btnPlay.textContent = `🔊 ${i + 1}/${pairs.length} (${chObj.hanja})`;
        }
        await VoiceEngine.speak(ttsText, "single", rate);
        if (myToken !== VoiceEngine.cjmCancelToken) return;
        await waitMs(Math.round(250 / rate));
      }
    } while ($("toggle-cjm-loop").checked && myToken === VoiceEngine.cjmCancelToken);

    if (myToken === VoiceEngine.cjmCancelToken) {
      VoiceEngine.stopPlayback();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // ---------------- SIDEBAR & STAGE RENDER ----------------
  function updateSidebarAndProgress() {
    if (!state.org || state.tab === "info" || state.tab === "basics" || state.tab === "mock") {
      elSidebar.classList.add("hidden");
      elLayout.classList.add("no-sidebar");
      return;
    }
    elSidebar.classList.remove("hidden");
    elLayout.classList.remove("no-sidebar");

    if (state.tab === "cheonjamun") {
      const ds = DATASETS.cheonjamun;
      let doneUnits = 0;
      const btns = ds.units.map((u) => {
        const key = `cjm-unit-${u.unit}`;
        const isDone = state.completed.has(key);
        if (isDone) doneUnits += 1;
        const isActive = !state.searchQuery && state.cjmUnit === u.unit;
        return `
          <button class="day-item ${isActive ? "active" : ""}" data-unit="${u.unit}">
            <div class="day-item-main">
              <div class="day-item-num">제${String(u.unit).padStart(2, "0")}강 (20자)</div>
              <div class="day-item-preview">${escapeHtml(u.title)}</div>
            </div>
            <span class="day-item-badge ${isDone ? "complete" : ""}">${isDone ? "완료" : "20자"}</span>
          </button>
        `;
      });
      elDayList.innerHTML = btns.join("");
      const pct = Math.round((doneUnits / ds.meta.totalUnits) * 100);
      elProgressLabel.textContent = "천자문 암기 진도";
      elProgressNums.textContent = `${doneUnits} / ${ds.meta.totalUnits}강 (${pct}%)`;
      elProgressFill.style.width = `${pct}%`;
      elSidebarCaption.textContent = "50강 커리큘럼 (1강 20자 · 5구절)";
      return;
    }

    const levelKey = getActiveLevelKey();
    const ds = DATASETS[levelKey];
    if (!ds) {
      elDayList.innerHTML = "";
      elProgressLabel.textContent = "로딩 중...";
      elProgressNums.textContent = "";
      elProgressFill.style.width = "0%";
      return;
    }
    const totalPairs = ds.meta.totalPairs;
    let doneCount = 0;
    const stepButtons = ds.steps.map((st) => {
      const stDone = st.pairs.filter((p) => state.completed.has(p.id)).length;
      doneCount += stDone;
      const isActive = !state.searchQuery && state.step === st.step;
      const isComplete = stDone === st.pairs.length;
      return `
        <button class="day-item ${isActive ? "active" : ""}" data-step="${st.step}">
          <div class="day-item-main">
            <div class="day-item-num">Day ${st.step} (${st.pairs.length}자)</div>
            <div class="day-item-preview">${escapeHtml(st.title)}</div>
          </div>
          <span class="day-item-badge ${isComplete ? "complete" : ""}">${stDone}/${st.pairs.length}</span>
        </button>
      `;
    });

    elDayList.innerHTML = stepButtons.join("");
    const pct = totalPairs ? Math.round((doneCount / totalPairs) * 100) : 0;
    elProgressLabel.textContent = `${ds.meta.orgName} ${ds.meta.label} 진도`;
    elProgressNums.textContent = `${doneCount} / ${totalPairs}자 (${pct}%)`;
    elProgressFill.style.width = `${pct}%`;
    if (elSidebarCaption) elSidebarCaption.textContent = "";
  }

  function renderSearchResults(q) {
    const qLower = q.toLowerCase();
    const pairMatches = [];
    const orgIdx = ORG_INDEXES[state.org];
    const orgPrefix = `${state.org}:`;
    let loadedCharsCount = 0;

    Object.keys(DATASETS).forEach((key) => {
      if (!key.startsWith(orgPrefix)) return;
      const ds = DATASETS[key];
      loadedCharsCount += ds.meta.totalUniqueChars;
      ds.steps.forEach((st) => {
        st.pairs.forEach((p) => {
          const hay = [
            p.word, p.reading, p.meaning,
            ...p.chars.flatMap((c) => [c.hanja, c.hun, c.eum, ...(c.altReadings || []), ...(c.examples || []).flatMap((e) => [e.w, e.r])]),
          ].join(" ").toLowerCase();
          if (hay.includes(qLower)) pairMatches.push({ kind: "pair", pair: p, level: key, step: st.step });
        });
      });
    });

    const cjmMatches = [];
    DATASETS.cheonjamun.units.forEach((u) => {
      u.verses.forEach((v) => {
        const hay = [
          v.hanja4, v.reading4, v.translation,
          ...v.chars.flatMap((c) => [c.hanja, c.hun, c.eum]),
        ].join(" ").toLowerCase();
        if (hay.includes(qLower)) cjmMatches.push({ kind: "cjm", verse: v, unit: u.unit });
      });
    });

    const total = pairMatches.length + cjmMatches.length;
    elStageKicker.textContent = `${orgIdx ? orgIdx.orgName : ""} 검색 (열람한 급수 ${loadedCharsCount.toLocaleString()}자 + 천자문 1,000자)`;
    elStageTitle.textContent = `“${q}” 검색 결과 (${total}건)`;
    elStageStats.textContent = `한자 ${pairMatches.length}자 · 천자문 ${cjmMatches.length}구절이 검색되었습니다. (다른 급수는 드롭박스에서 열면 검색 범위에 추가됩니다.)`;
    if (elMarkDay) elMarkDay.classList.add("hidden");
    elPagination.classList.add("hidden");
    elCjmAudioBar.classList.add("hidden");

    if (!total) {
      elCardsContainer.innerHTML = `<div class="pair-card" style="padding:36px;text-align:center;color:var(--ink-muted)">일치하는 한자나 단어가 없습니다.</div>`;
      return;
    }

    const htmlParts = [];
    pairMatches.slice(0, 25).forEach((m) => htmlParts.push(renderPairCardHtml(m.pair, m.level, m.step)));
    cjmMatches.slice(0, 15).forEach((m) => htmlParts.push(renderCheonjamunVerseHtml(m.verse)));
    elCardsContainer.innerHTML = htmlParts.join("");
  }

  function syncStickyHeaderOffset() {
    if (elAppHeader && elAppHeader.offsetHeight) {
      document.documentElement.style.setProperty("--header-h", `${elAppHeader.offsetHeight}px`);
    }
  }
  window.addEventListener("resize", syncStickyHeaderOffset);

  function renderMainStage() {
    if (!state.org) return;
    syncStickyHeaderOffset();
    state.activeAnim.forEach((cancel) => cancel());
    state.activeAnim.clear();
    state.tracingBoxes.clear();
    VoiceEngine.stopPlayback();
    if ($("stage-banner")) $("stage-banner").classList.remove("is-sticky");
    if (elStageBannerLeft) elStageBannerLeft.classList.remove("hidden");

    const q = state.searchQuery.trim();
    if (q) {
      elStageActions.classList.remove("hidden");
      renderSearchResults(q);
      return;
    }

    if (state.tab === "info") {
      elCjmAudioBar.classList.add("hidden");
      elStageActions.classList.add("hidden");
      renderExamInfoTab();
      return;
    }

    if (state.tab === "mock") {
      elCjmAudioBar.classList.add("hidden");
      elStageActions.classList.add("hidden");
      renderMockExamTab();
      return;
    }

    elStageActions.classList.remove("hidden");

    if (state.tab === "basics") {
      if ($("btn-study-play-all")) $("btn-study-play-all").classList.add("hidden");
      if ($("btn-study-stop")) $("btn-study-stop").classList.add("hidden");
      elCjmAudioBar.classList.add("hidden");
      renderBasicsTab();
      return;
    }

    elCardsContainer.classList.remove("mask-hide-huneum", "mask-hide-hanja");
    if ($("stage-banner")) $("stage-banner").classList.remove("hidden");

    if (state.tab === "cheonjamun") {
      if ($("stage-banner")) {
        $("stage-banner").classList.remove("is-sticky");
        $("stage-banner").classList.add("hidden");
      }
      if (elStageBannerLeft) elStageBannerLeft.classList.add("hidden");
      elCjmAudioBar.classList.remove("hidden");
      if ($("btn-cjm-play-all") && !VoiceEngine.cjmPlaying) {
        $("btn-cjm-play-all").textContent = "🔊 20자 암기 음성 듣기";
      }
      if (elMarkDay) elMarkDay.classList.remove("hidden");
      elPagination.classList.remove("hidden");

      const ds = DATASETS.cheonjamun;
      const unitObj = ds.units[state.cjmUnit - 1];
      const key = `cjm-unit-${unitObj.unit}`;
      const isDone = state.completed.has(key);

      elStageKicker.textContent = `천자문 1,000자 · 제${String(unitObj.unit).padStart(2, "0")}강 (20자 암기)`;
      elStageTitle.textContent = unitObj.title;
      elStageStats.textContent = `제${unitObj.verses[0].verseIndex}구 ~ 제${unitObj.verses[4].verseIndex}구 · 20자를 한 번에 듣고 암기하세요.`;
      if (elMarkDay) elMarkDay.textContent = isDone ? "이 강 암기 완료 해제" : "이 강 암기 완료";

      elCardsContainer.innerHTML = unitObj.verses.map((v) => renderCheonjamunVerseHtml(v)).join("");
      elPaginationInfo.textContent = `제${String(state.cjmUnit).padStart(2, "0")}강 / ${ds.meta.totalUnits}강`;
      elPrevDay.textContent = "← 이전 강";
      elNextDay.textContent = "다음 강 →";
      elPrevDay.disabled = state.cjmUnit <= 1;
      elNextDay.disabled = state.cjmUnit >= ds.meta.totalUnits;
      return;
    }

    elCjmAudioBar.classList.add("hidden");
    const levelKey = getActiveLevelKey();
    const ds = DATASETS[levelKey];
    if (!ds) {
      if ($("stage-banner")) $("stage-banner").classList.remove("is-sticky");
      if (elMarkDay) elMarkDay.classList.add("hidden");
      elPagination.classList.add("hidden");
      elStageKicker.textContent = "급수 데이터 불러오는 중";
      elStageTitle.textContent = "잠시만 기다려 주세요...";
      elStageStats.textContent = "";
      elCardsContainer.innerHTML = `<div class="pair-card" style="padding:36px;text-align:center;color:var(--ink-muted)">해당 급수 한자를 불러오는 중입니다...</div>`;
      return;
    }

    if (elMarkDay) elMarkDay.classList.remove("hidden");
    elPagination.classList.remove("hidden");
    if ($("stage-banner")) {
      $("stage-banner").classList.remove("is-sticky");
      $("stage-banner").classList.add("hidden");
    }
    elCjmAudioBar.classList.remove("hidden");
    if ($("btn-cjm-play-all") && !VoiceEngine.cjmPlaying) {
      $("btn-cjm-play-all").textContent = "🔊 전체 듣기";
    }
    if (state.cjmMask === "hide-huneum") elCardsContainer.classList.add("mask-hide-huneum");
    else if (state.cjmMask === "hide-hanja") elCardsContainer.classList.add("mask-hide-hanja");
    if (elStageBannerLeft) elStageBannerLeft.classList.add("hidden");
    if (state.step > ds.meta.totalSteps) state.step = 1;
    const stepObj = ds.steps[state.step - 1];
    const pastCnt = stepObj.pairs.filter((p) => (p.examCount || 0) > 0).length;

    elStageKicker.textContent = `${ds.meta.orgName} · ${ds.meta.label} · Day ${stepObj.step} (하루 20자)`;
    elStageTitle.textContent = stepObj.title;
    elStageStats.textContent = `이번 Day: ${stepObj.pairs.length}자 (총 ${ds.meta.totalUniqueChars}자 중) · 기출 빈출 ${pastCnt}자`;

    const allDone = stepObj.pairs.every((p) => state.completed.has(p.id));
    if (elMarkDay) elMarkDay.textContent = allDone ? "이 Day 완료 해제" : "이 Day 모두 완료";
    elCardsContainer.innerHTML = stepObj.pairs.map((p) => renderPairCardHtml(p, levelKey, stepObj.step)).join("");
    elPaginationInfo.textContent = `Day ${state.step} / ${ds.meta.totalSteps}`;
    elPrevDay.textContent = "← 이전 Day";
    elNextDay.textContent = "다음 Day →";
    elPrevDay.disabled = state.step <= 1;
    elNextDay.disabled = state.step >= ds.meta.totalSteps;
  }

  function syncGradeSelectOptions() {
    if (!elGradeSelect || !state.org) return;
    const idx = ORG_INDEXES[state.org];
    if (!idx) return;
    elGradeSelect.innerHTML = idx.grades
      .map((g) => `<option value="${g.slug}">${escapeHtml(g.label)} (${g.totalChars}자 · ${g.totalSteps} Step)</option>`)
      .join("");
    const exists = idx.grades.some((g) => g.slug === state.gradeSlug);
    if (!exists) state.gradeSlug = idx.grades.some((g) => g.slug === "6") ? "6" : idx.grades[0].slug;
    elGradeSelect.value = state.gradeSlug;

    const quizAllOpt = document.querySelector('#quiz-scope option[value="grade-all"]');
    const dictAllOpt = document.querySelector('#dict-scope option[value="grade-all"]');
    const activeGrade = idx.grades.find((g) => g.slug === state.gradeSlug);
    const lblText = `${idx.orgName} ${activeGrade ? activeGrade.label : ""} 전체`;
    if (quizAllOpt) quizAllOpt.textContent = lblText;
    if (dictAllOpt) dictAllOpt.textContent = lblText;
  }

  function renderAll() {
    if (!state.user) {
      if (elLoginScreen) elLoginScreen.classList.remove("hidden");
      elOrgLanding.classList.add("hidden");
      elAppHeader.classList.add("hidden");
      elLayout.classList.add("hidden");
      elBody.className = "login-view";
      return;
    }

    if (elLoginScreen) elLoginScreen.classList.add("hidden");
    if (elLandingUserId) {
      const disp = state.user.nickname && state.user.nickname !== state.user.userId
        ? `${state.user.nickname} (${state.user.userId})`
        : state.user.userId;
      elLandingUserId.textContent = `👤 ${disp}`;
    }

    if (!state.org) {
      elOrgLanding.classList.remove("hidden");
      elAppHeader.classList.add("hidden");
      elLayout.classList.add("hidden");
      elBody.className = "org-landing-view";
      loadAndRenderSchedules();
      renderPersonalDashboard();
      return;
    }

    elOrgLanding.classList.add("hidden");
    elAppHeader.classList.remove("hidden");
    elLayout.classList.remove("hidden");
    elAppHeader.classList.toggle("is-cjm", state.org === "cheonjamun");
    if ($("btn-open-quiz")) {
      const showQuizBtn = state.org !== "cheonjamun" && state.tab !== "mock" && state.tab !== "info";
      $("btn-open-quiz").classList.toggle("hidden", !showQuizBtn);
    }
    if (elOrgActivePill) {
      elOrgActivePill.textContent =
        state.org === "eomun"
          ? "사단법인 한국어문회"
          : state.org === "daehan"
          ? "사단법인 대한검정회"
          : "천자문 1,000자";
    }
    if (elHeaderLevelTabs) {
      elHeaderLevelTabs.classList.remove("hidden");
    }
    const isCjmOrg = state.org === "cheonjamun";
    if ($("tab-info")) $("tab-info").classList.toggle("hidden", isCjmOrg);
    if ($("tab-basics")) $("tab-basics").classList.toggle("hidden", isCjmOrg);
    if (elTabMock) {
      elTabMock.classList.toggle("hidden", state.org !== "eomun");
    }
    if (elGradeSelectWrap) {
      elGradeSelectWrap.classList.toggle("hidden", isCjmOrg);
    }
    if (elOpenGradeMockBtn) {
      const showCta = state.org === "eomun" && state.tab === "exam" && MOCK_SUPPORTED_EOMUN.has(state.gradeSlug);
      elOpenGradeMockBtn.classList.toggle("hidden", !showCta);
    }

    elBody.className = `org-${state.org} tab-${state.tab}`;
    document.querySelectorAll(".level-tab").forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const isExamTab = state.tab === "exam";
    if (elGradeSelectWrap) elGradeSelectWrap.classList.toggle("active", isExamTab);
    if (isExamTab && elGradeSelect && elGradeSelect.value !== state.gradeSlug) {
      elGradeSelect.value = state.gradeSlug;
    }
    updateSidebarAndProgress();
    renderMainStage();
  }

  // ---------------- EXAM SCHEDULE COUNTDOWN (시험정보 시트 연동) ----------------
  function parseYmdLocal(ymd) {
    const m = String(ymd || "").match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function diffDaysFromToday(targetDate) {
    if (!targetDate) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((targetDate - today) / 86400000);
  }

  function getRegStatusText(regStr) {
    const parts = String(regStr || "").split("~").map((s) => parseYmdLocal(s.trim()));
    if (!parts[0]) return { text: "원서접수 일정 확인", openNow: false };
    const startD = diffDaysFromToday(parts[0]);
    const endD = parts[1] ? diffDaysFromToday(parts[1]) : startD;
    if (startD > 0) return { text: `원서접수 D-${startD}`, openNow: false };
    if (endD >= 0) return { text: `🔥 원서접수중 (D-${endD})`, openNow: true };
    return { text: "원서접수 마감", openNow: false };
  }

  function renderOrgScheduleCard(containerId, orgKeyword) {
    const box = $(containerId);
    if (!box) return;
    const allRows = (state.examSchedules || []).filter((r) => r.org.includes(orgKeyword));
    if (!allRows.length) {
      box.innerHTML = `<div style="font-size:0.82rem;color:var(--ink-muted);">등록된 시험 일정이 없습니다.</div>`;
      return;
    }

    const enriched = allRows
      .map((r) => ({ ...r, dday: diffDaysFromToday(parseYmdLocal(r.examDate)) }))
      .sort((a, b) => a.examDate.localeCompare(b.examDate));

    const nextExam = enriched.find((r) => r.dday !== null && r.dday >= 0) || enriched[enriched.length - 1];
    const ddayText =
      nextExam.dday > 0
        ? `시험일 D-${nextExam.dday}`
        : nextExam.dday === 0
        ? "시험일 D-Day"
        : "시험 종료";
    const regSt = getRegStatusText(nextExam.reg);

    box.innerHTML = `
      <div class="dday-hero" style="margin-bottom:0;">
        <div class="dday-top">
          <span class="reg-status-pill ${regSt.openNow ? "open-now" : ""}">${escapeHtml(regSt.text)}</span>
          <span class="dday-pill">${escapeHtml(ddayText)}</span>
        </div>
        <div class="dday-dates">
          <div><strong>구분:</strong> ${escapeHtml(nextExam.kind)} · <strong>시험일:</strong> ${escapeHtml(nextExam.examDate)}</div>
          <div><strong>원서접수:</strong> ${escapeHtml(nextExam.reg)}</div>
          <div><strong>발표일:</strong> ${escapeHtml(nextExam.resultDate)}</div>
        </div>
      </div>
    `;
  }

  let scheduleLoadingPromise = null;
  async function loadAndRenderSchedules() {
    if (state.examSchedules) {
      renderOrgScheduleCard("schedule-eomun", "한국어문회");
      renderOrgScheduleCard("schedule-daehan", "대한검정회");
      if (typeof renderPersonalDashboardSchedule === "function") renderPersonalDashboardSchedule();
      return;
    }
    if (scheduleLoadingPromise) return scheduleLoadingPromise;

    scheduleLoadingPromise = (async () => {
      try {
        const resp = await fetch("/api/exam-schedule");
        const ctype = resp.headers.get("content-type") || "";
        if (resp.ok && ctype.includes("application/json")) {
          const data = await resp.json();
          if (data && data.ok) state.examSchedules = data.rows || [];
        } else {
          const csvResp = await fetch(SHEET_SCHEDULE_CSV_URL);
          const csvText = await csvResp.text();
          const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1);
          state.examSchedules = lines
            .filter((l) => l.trim())
            .map((l) => {
              const cols = l.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
              return { org: cols[0] || "", kind: cols[1] || "", reg: cols[2] || "", examDate: cols[3] || "", resultDate: cols[4] || "" };
            })
            .filter((r) => r.org && r.examDate);
        }
      } catch {
        state.examSchedules = [];
      }
      renderOrgScheduleCard("schedule-eomun", "한국어문회");
      renderOrgScheduleCard("schedule-daehan", "대한검정회");
      if (typeof renderPersonalDashboardSchedule === "function") renderPersonalDashboardSchedule();
    })();
    return scheduleLoadingPromise;
  }

  // ---------------- AUTH (로그인 + 회원가입 모달) ----------------
  function validatePasswordPolicy(pw) {
    if (!pw || pw.length < 8) {
      return "비밀번호는 8자 이상이어야 합니다.";
    }
    if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(pw) || !/^[\x21-\x7E]+$/.test(pw)) {
      return "비밀번호는 한글 없이 영문, 숫자, 특수문자만 사용할 수 있습니다.";
    }
    if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) {
      return "비밀번호에는 영문 대문자, 소문자, 특수문자가 모두 포함되어야 합니다.";
    }
    return "";
  }

  function showAuthMsg(el, text, isOk = false) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden", "ok");
    if (isOk) el.classList.add("ok");
  }

  function hideAuthMsg(el) {
    if (el) el.classList.add("hidden");
  }

  function syncSavedLoginUi() {
    const savedId = localStorage.getItem(SAVED_ID_KEY) || "";
    if (elLoginId && savedId) elLoginId.value = savedId;
    if (elLoginRemember) elLoginRemember.checked = Boolean(savedId);
  }
  syncSavedLoginUi();

  function logoutUser() {
    VoiceEngine.stopPlayback();
    state.user = null;
    state.org = null;
    state.myUsageRows = [];
    state.usageLoadedFor = "";
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    if (elLoginPw) elLoginPw.value = "";
    syncSavedLoginUi();
    hideAuthMsg(elLoginMsg);
    renderAll();
  }

  if (elLoginForm) {
    elLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAuthMsg(elLoginMsg);
      const uid = (elLoginId.value || "").trim();
      const pw = (elLoginPw.value || "").trim();
      if (!uid || !pw) {
        showAuthMsg(elLoginMsg, "아이디와 비밀번호를 모두 입력해 주세요.");
        return;
      }
      const pwErr = validatePasswordPolicy(pw);
      if (pwErr) {
        showAuthMsg(elLoginMsg, pwErr);
        return;
      }

      elLoginSubmit.disabled = true;
      elLoginSubmit.textContent = "확인 중...";

      try {
        let data = null;
        try {
          const resp = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: uid, pw }),
          });
          const ctype = resp.headers.get("content-type") || "";
          if (ctype.includes("application/json")) {
            data = await resp.json();
          }
        } catch {}

        if (!data) {
          const csvResp = await fetch(SHEET_CSV_URL);
          const csvText = await csvResp.text();
          const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1);
          let matchedNick = uid;
          const matchedLine = lines.find((line) => {
            const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
            if ((cols[0] || "") === uid && (cols[1] || "") === pw) {
              if (cols[4]) matchedNick = cols[4];
              return true;
            }
            return false;
          });
          if (matchedLine) {
            data = { ok: true, userId: uid, nickname: matchedNick };
            fetch("data/sheet_config.json")
              .then((r) => (r.ok ? r.json() : null))
              .then((cfg) => {
                if (cfg && cfg.appsScriptUrl) {
                  fetch(cfg.appsScriptUrl, {
                    method: "POST",
                    mode: "no-cors",
                    headers: { "Content-Type": "text/plain" },
                    body: JSON.stringify({ action: "login", id: uid }),
                  }).catch(() => {});
                }
              })
              .catch(() => {});
          } else {
            data = { ok: false, error: "아이디 또는 비밀번호가 일치하지 않습니다." };
          }
        }

        if (data && data.ok) {
          state.user = { userId: data.userId || uid, nickname: data.nickname || uid };
          const remember = elLoginRemember && elLoginRemember.checked;
          if (remember) {
            localStorage.setItem(SAVED_ID_KEY, uid);
            localStorage.setItem(AUTH_KEY, JSON.stringify(state.user));
            sessionStorage.removeItem(AUTH_KEY);
          } else {
            localStorage.removeItem(SAVED_ID_KEY);
            localStorage.removeItem(AUTH_KEY);
            sessionStorage.setItem(AUTH_KEY, JSON.stringify(state.user));
          }
          renderAll();
        } else {
          showAuthMsg(elLoginMsg, (data && data.error) || "로그인에 실패했습니다.");
        }
      } catch (err) {
        showAuthMsg(elLoginMsg, "서버 연결 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        elLoginSubmit.disabled = false;
        elLoginSubmit.textContent = "로그인";
      }
    });
  }

  if ($("btn-open-signup")) {
    $("btn-open-signup").addEventListener("click", () => {
      hideAuthMsg(elSignupMsg);
      if (elSignupForm) elSignupForm.reset();
      elSignupOverlay.classList.remove("hidden");
      if (elSignupId) elSignupId.focus();
    });
  }

  if (elSignupForm) {
    elSignupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAuthMsg(elSignupMsg);
      const uid = (elSignupId.value || "").trim();
      const nickname = (elSignupNickname.value || "").trim();
      const pw = (elSignupPw.value || "").trim();
      const pwc = (elSignupPwConfirm.value || "").trim();

      if (!uid || !nickname || !pw || !pwc) {
        showAuthMsg(elSignupMsg, "모든 항목을 입력해 주세요.");
        return;
      }
      const pwErr = validatePasswordPolicy(pw);
      if (pwErr) {
        showAuthMsg(elSignupMsg, pwErr);
        return;
      }
      if (pw !== pwc) {
        showAuthMsg(elSignupMsg, "비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        return;
      }

      elSignupSubmit.disabled = true;
      elSignupSubmit.textContent = "저장 중...";

      try {
        let data = null;
        try {
          const resp = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: uid, nickname, pw }),
          });
          const ctype = resp.headers.get("content-type") || "";
          if (ctype.includes("application/json")) {
            data = await resp.json();
          }
        } catch {}

        if (!data) {
          const csvResp = await fetch(SHEET_CSV_URL);
          const csvText = await csvResp.text();
          const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1);
          const exists = lines.some((line) => (line.split(",")[0] || "").replace(/^"|"$/g, "").trim() === uid);
          if (exists) {
            data = { ok: false, error: "이미 사용 중인 아이디입니다." };
          } else {
            const cfgResp = await fetch("data/sheet_config.json");
            const cfg = cfgResp.ok ? await cfgResp.json() : null;
            if (!cfg || !cfg.appsScriptUrl) {
              data = { ok: false, error: "Apps Script 연동 URL이 설정되지 않았습니다." };
            } else {
              await fetch(cfg.appsScriptUrl, {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "text/plain" },
                body: JSON.stringify({ action: "register", id: uid, nickname, pw }),
              });
              data = { ok: true, userId: uid, nickname };
            }
          }
        }
        if (data && data.ok) {
          elSignupOverlay.classList.add("hidden");
          if (elLoginId) elLoginId.value = uid;
          if (elLoginPw) elLoginPw.value = "";
          showAuthMsg(elLoginMsg, "회원가입이 완료되었습니다. 로그인해 주세요.", true);
        } else {
          showAuthMsg(elSignupMsg, (data && data.error) || "회원가입 저장에 실패했습니다.");
        }
      } catch {
        showAuthMsg(elSignupMsg, "서버 연결 중 오류가 발생했습니다.");
      } finally {
        elSignupSubmit.disabled = false;
        elSignupSubmit.textContent = "저장 (가입하기)";
      }
    });
  }

  if ($("btn-landing-logout")) $("btn-landing-logout").addEventListener("click", logoutUser);
  if ($("btn-header-logout")) $("btn-header-logout").addEventListener("click", logoutUser);

  // ---------------- PERSONAL GOAL & CUMULATIVE DASHBOARD ----------------
  function getUserGoal() {
    if (!state.user) return { org: "eomun", gradeSlug: "6" };
    try {
      const all = JSON.parse(localStorage.getItem(GOAL_STORAGE_KEY) || "{}");
      const g = all[state.user.userId];
      if (g && g.org) return g;
    } catch {}
    return { org: "eomun", gradeSlug: "6" };
  }

  function saveUserGoal(goal) {
    if (!state.user) return;
    try {
      const all = JSON.parse(localStorage.getItem(GOAL_STORAGE_KEY) || "{}");
      all[state.user.userId] = goal;
      localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(all));
    } catch {}
  }

  function parseCsvRows(text) {
    const rows = [];
    let cur = [];
    let val = "";
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { val += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else val += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ",") { cur.push(val.trim()); val = ""; }
        else if (ch === "\r" && next === "\n") { cur.push(val.trim()); rows.push(cur); cur = []; val = ""; i++; }
        else if (ch === "\n" || ch === "\r") { cur.push(val.trim()); rows.push(cur); cur = []; val = ""; }
        else val += ch;
      }
    }
    if (val.length > 0 || cur.length > 0) { cur.push(val.trim()); rows.push(cur); }
    return rows.filter((r) => r.some((c) => c !== ""));
  }

  function matchUsageOrg(rowOrg, targetOrgKey) {
    const o = String(rowOrg || "").trim();
    if (targetOrgKey === "eomun") return o === "한국어문회" || o === "어문회" || o.includes("어문회");
    if (targetOrgKey === "daehan") return o === "대한검정회" || o.includes("대한");
    if (targetOrgKey === "cheonjamun") return o === "천자문" || o.includes("천자문");
    return false;
  }

  async function loadMyUsageFromSheet(force = false) {
    if (!state.user || !state.user.userId) return;
    const uid = state.user.userId;
    if (!force && (state.usageLoadedFor === uid || state.usageLoading)) return;
    state.usageLoading = true;
    try {
      const resp = await fetch(`${SHEET_USAGE_CSV_URL}&_t=${Date.now()}`);
      if (!resp.ok) return;
      const rows = parseCsvRows(await resp.text());
      const parseNum = (v) => Number(String(v || "0").replace(/[^0-9.-]/g, "")) || 0;
      state.myUsageRows = rows
        .slice(1)
        .map((cols) => ({
          id: cols[0] || "",
          nickname: cols[1] || "",
          org: cols[2] || "",
          grade: cols[3] || "",
          day: cols[4] || "",
          doneCount: parseNum(cols[5]),
          totalCount: parseNum(cols[6]),
          percent: parseNum(cols[7]),
          quizCount: parseNum(cols[8]),
          lastStudied: cols[9] || "",
        }))
        .filter((r) => r.id === uid);
      state.usageLoadedFor = uid;
    } catch {
      // keep existing rows on network error
    } finally {
      state.usageLoading = false;
      if (state.user && !state.org) {
        renderPersonalDashboard();
      }
    }
  }

  function syncGoalDropdowns(goal) {
    const orgSel = $("goal-org-select");
    const gradeWrap = $("goal-grade-wrap");
    const gradeSel = $("goal-grade-select");
    if (!orgSel || !gradeSel) return;

    orgSel.value = goal.org;
    if (goal.org === "cheonjamun") {
      if (gradeWrap) gradeWrap.classList.add("hidden");
      return;
    }
    if (gradeWrap) gradeWrap.classList.remove("hidden");
    const idxData = goal.org === "daehan" ? window.DAEHAN_INDEX : window.EOMUN_INDEX;
    const grades = (idxData && idxData.grades) ? idxData.grades : [];
    gradeSel.innerHTML = grades.map((g) => `<option value="${g.slug}">${g.label} (누적 ${g.totalChars}자+)</option>`).join("");
    if (grades.some((g) => g.slug === goal.gradeSlug)) {
      gradeSel.value = goal.gradeSlug;
    } else if (grades.length > 0) {
      gradeSel.value = grades[0].slug;
      goal.gradeSlug = grades[0].slug;
      saveUserGoal(goal);
    }
  }

  function computeGoalProgress(goal) {
    const myRows = state.myUsageRows || [];
    if (goal.org === "cheonjamun") {
      const cjmRows = myRows.filter((r) => matchUsageOrg(r.org, "cheonjamun"));
      let doneUnits = 0;
      let totalQuiz = 0;
      let latestRow = null;
      const unitMap = new Map();
      cjmRows.forEach((r) => {
        totalQuiz += r.quizCount;
        if (!latestRow || r.lastStudied > latestRow.lastStudied) latestRow = r;
        const m = String(r.day).match(/(\d+)/);
        if (m) unitMap.set(Number(m[1]), r);
      });
      for (let u = 1; u <= 50; u++) {
        const sheetDone = unitMap.get(u) && unitMap.get(u).percent >= 100;
        if (sheetDone || state.completed.has(`cjm-unit-${u}`)) doneUnits++;
      }
      const totalChars = 1000;
      const doneChars = doneUnits * 20;
      const pct = Math.round((doneChars / totalChars) * 100);
      const recentUnit = latestRow && String(latestRow.day).match(/(\d+)/) ? Number(String(latestRow.day).match(/(\d+)/)[1]) : 1;
      return {
        title: "천자문 1,000자 (1~50단원)",
        totalChars,
        doneChars,
        pct,
        totalQuiz,
        recentLabel: latestRow ? `${latestRow.day} (${latestRow.percent}%)` : "1단원 (학습 전)",
        latestAt: latestRow ? latestRow.lastStudied : "-",
        resumeTarget: { org: "cheonjamun", gradeSlug: null, step: recentUnit },
        gradesBreakdown: [],
      };
    }

    const idxData = goal.org === "daehan" ? window.DAEHAN_INDEX : window.EOMUN_INDEX;
    const grades = (idxData && idxData.grades) ? idxData.grades : [];
    const targetIdx = grades.findIndex((g) => g.slug === goal.gradeSlug);
    const scopeGrades = targetIdx >= 0 ? grades.slice(0, targetIdx + 1) : grades.slice(0, 1);
    const targetGradeObj = scopeGrades[scopeGrades.length - 1] || { label: goal.gradeSlug };

    let totalChars = 0;
    let doneChars = 0;
    let totalQuiz = 0;
    let latestRow = null;
    let latestGradeSlug = scopeGrades[0] ? scopeGrades[0].slug : "8";

    const gradesBreakdown = scopeGrades.map((g) => {
      totalChars += g.totalChars;
      const gRows = myRows.filter((r) => matchUsageOrg(r.org, goal.org) && r.grade === g.label);
      let gDone = 0;
      let gQuiz = 0;
      const dayDoneMap = new Map();

      gRows.forEach((r) => {
        gQuiz += r.quizCount;
        if (r.day !== "전체") {
          dayDoneMap.set(r.day, Math.max(dayDoneMap.get(r.day) || 0, r.doneCount));
        }
        if (!latestRow || r.lastStudied > latestRow.lastStudied) {
          latestRow = r;
          latestGradeSlug = g.slug;
        }
      });

      const localDs = DATASETS[`${goal.org}-${g.slug}`];
      if (localDs && localDs.steps) {
        localDs.steps.forEach((st, idx) => {
          const dayKey = `Day ${idx + 1}`;
          const localDone = st.pairs.filter((p) => state.completed.has(p.id)).length;
          dayDoneMap.set(dayKey, Math.max(dayDoneMap.get(dayKey) || 0, localDone));
        });
      }

      dayDoneMap.forEach((cnt) => { gDone += cnt; });
      gDone = Math.min(gDone, g.totalChars);
      doneChars += gDone;
      totalQuiz += gQuiz;

      return {
        slug: g.slug,
        label: g.label,
        totalChars: g.totalChars,
        doneChars: gDone,
        pct: g.totalChars > 0 ? Math.round((gDone / g.totalChars) * 100) : 0,
        quizCount: gQuiz,
      };
    });

    const pct = totalChars > 0 ? Math.round((doneChars / totalChars) * 100) : 0;
    let recentStep = 1;
    if (latestRow && latestRow.day) {
      const m = String(latestRow.day).match(/(\d+)/);
      if (m) recentStep = Number(m[1]);
    }
    const firstLabel = scopeGrades[0] ? scopeGrades[0].label : "";
    const rangeLabel = scopeGrades.length > 1 ? `${firstLabel} ~ ${targetGradeObj.label}` : targetGradeObj.label;

    return {
      title: `${idxData.orgName} ${targetGradeObj.label} 목표 (${rangeLabel})`,
      totalChars,
      doneChars,
      pct,
      totalQuiz,
      recentLabel: latestRow ? `${latestRow.grade} ${latestRow.day} (${latestRow.percent}%)` : `${firstLabel} Day 1 (학습 전)`,
      latestAt: latestRow ? latestRow.lastStudied : "-",
      resumeTarget: { org: goal.org, gradeSlug: latestGradeSlug, step: recentStep },
      recentGradeSlug: latestRow ? latestGradeSlug : null,
      gradesBreakdown,
    };
  }

  function renderPersonalDashboard() {
    if (!state.user) return;
    loadMyUsageFromSheet(false);

    const goal = getUserGoal();
    syncGoalDropdowns(goal);

    const pdGreeting = $("pd-greeting");
    const pdSummary = $("pd-summary");
    const pdBreakdown = $("pd-grade-breakdown");
    if (!pdSummary || !pdBreakdown) return;

    const nick = state.user.nickname && state.user.nickname !== state.user.userId
      ? state.user.nickname
      : state.user.userId;
    if (pdGreeting) {
      pdGreeting.textContent = `${nick}님의 학습 대시보드`;
    }

    const info = computeGoalProgress(goal);
    const startBtn = $("btn-start-goal-study");
    if (startBtn) {
      startBtn.dataset.org = info.resumeTarget.org;
      startBtn.dataset.grade = info.resumeTarget.gradeSlug || "";
      startBtn.dataset.step = String(info.resumeTarget.step || 1);
    }

    pdSummary.innerHTML = `
      <div class="pd-stat-card highlight">
        <div class="pd-stat-lbl">목표 총범위 누적 진도</div>
        <div class="pd-stat-val">${info.pct}%<span class="pd-stat-count">(${info.doneChars} / ${info.totalChars}자)</span></div>
        <div class="pd-bar-bg" style="background:#343a40;"><div class="pd-bar-fill" style="width:${Math.min(100, info.pct)}%;background:#3fb950;"></div></div>
        <div class="pd-stat-sub">${escapeHtml(info.title).replace(" (", "<br>(")}</div>
      </div>
      <div class="pd-stat-card">
        <div class="pd-stat-lbl">가장 최근 학습 위치</div>
        <div class="pd-stat-val" style="font-size:1.05rem;">${escapeHtml(info.recentLabel)}</div>
      </div>
      <div class="pd-stat-card pd-stat-card-wide">
        <div class="pd-stat-lbl">최근 학습일시</div>
        <div class="pd-stat-val" style="font-size:0.95rem;">${escapeHtml(info.latestAt)}</div>
      </div>
    `;

    renderPersonalDashboardSchedule();

    if (info.gradesBreakdown.length === 0) {
      pdBreakdown.innerHTML = "";
    } else {
      pdBreakdown.innerHTML = info.gradesBreakdown.map((g) => `
        <div class="pd-grade-chip ${g.slug === info.recentGradeSlug ? "is-recent" : ""}" data-jump-org="${goal.org}" data-jump-grade="${g.slug}">
          <div class="pd-gc-top">
            <span>${escapeHtml(g.label)}</span>
            <span>${g.pct}%</span>
          </div>
          <div class="pd-bar-bg"><div class="pd-bar-fill" style="width:${Math.min(100, g.pct)}%"></div></div>
          <div class="pd-gc-meta">
            <span>${g.doneChars}/${g.totalChars}자</span>
            <span>퀴즈 ${g.quizCount}회</span>
          </div>
        </div>
      `).join("");

      pdBreakdown.querySelectorAll("[data-jump-grade]").forEach((chip) => {
        chip.addEventListener("click", () => {
          startStudyAt(chip.dataset.jumpOrg, chip.dataset.jumpGrade, 1);
        });
      });
    }
  }

  function renderPersonalDashboardSchedule() {
    const box = $("pd-schedule-box");
    if (!box) return;
    const goal = getUserGoal();
    if (goal.org === "cheonjamun") {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    const orgLabel = goal.org === "daehan" ? "대한검정회" : "한국어문회";
    box.classList.remove("hidden");
    if (!state.examSchedules) {
      box.innerHTML = `<div class="pd-schedule-title">${orgLabel} 검정시험 일정 안내</div><div style="font-size:0.85rem;color:var(--ink-muted);margin-top:6px;">시험 일정을 불러오는 중...</div>`;
      return;
    }

    const allRows = (state.examSchedules || [])
      .filter((r) => r.org.includes(orgLabel))
      .map((r) => ({ ...r, dday: diffDaysFromToday(parseYmdLocal(r.examDate)) }))
      .sort((a, b) => a.examDate.localeCompare(b.examDate));

    if (!allRows.length) {
      box.innerHTML = `<div class="pd-schedule-title">${orgLabel} 검정시험 일정 안내</div><div style="font-size:0.84rem;color:var(--ink-muted);margin-top:6px;">등록된 시험 일정이 없습니다.</div>`;
      return;
    }

    const upcoming = allRows.filter((r) => r.dday !== null && r.dday >= 0);
    const ordered = upcoming.length ? [...upcoming, ...allRows.filter((r) => r.dday === null || r.dday < 0)] : allRows;
    const showAll = Boolean(state.scheduleShowAll);
    const visibleRows = showAll ? ordered : ordered.slice(0, 2);
    const hasMore = ordered.length > 2;

    const cardsHtml = visibleRows.map((row) => {
      const ddayText =
        row.dday > 0 ? `시험일 D-${row.dday}` : row.dday === 0 ? "시험일 D-Day" : "시험 종료";
      const regSt = getRegStatusText(row.reg);
      return `
        <div class="dday-hero" style="margin-bottom:0;">
          <div class="dday-top">
            <span class="reg-status-pill ${regSt.openNow ? "open-now" : ""}">${escapeHtml(regSt.text)}</span>
            <span class="dday-pill">${escapeHtml(ddayText)}</span>
          </div>
          <div class="dday-dates">
            <div><strong>구분:</strong> ${escapeHtml(row.kind)} · <strong>시험일:</strong> ${escapeHtml(row.examDate)}</div>
            <div><strong>원서접수:</strong> ${escapeHtml(row.reg)}</div>
            <div><strong>발표일:</strong> ${escapeHtml(row.resultDate)}</div>
          </div>
        </div>
      `;
    }).join("");

    box.innerHTML = `
      <div class="pd-schedule-head">
        <div class="pd-schedule-title">${orgLabel} 검정시험 일정 안내 (총 ${ordered.length}건)</div>
        ${hasMore ? `<button type="button" id="btn-toggle-schedule-all" class="pd-schedule-toggle">${showAll ? "2개만 보기" : "전체보기"}</button>` : ""}
      </div>
      <div class="pd-schedule-grid">${cardsHtml}</div>
      <div class="pd-schedule-note">※ 참고로 현재 발표된 모든 시험일정입니다.</div>
    `;

    const toggleBtn = $("btn-toggle-schedule-all");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        state.scheduleShowAll = !state.scheduleShowAll;
        renderPersonalDashboardSchedule();
      });
    }
  }

  async function startStudyAt(orgKey, gradeSlug, stepOrUnit = 1) {
    state.org = orgKey;
    state.searchQuery = "";
    elSearchInput.value = "";
    elSearchClear.classList.add("hidden");

    if (orgKey === "cheonjamun") {
      state.tab = "cheonjamun";
      state.cjmUnit = Math.max(1, Math.min(50, Number(stepOrUnit) || 1));
      document.querySelectorAll('#quiz-scope option[value="grade-all"], #dict-scope option[value="grade-all"]').forEach((opt) => {
        opt.hidden = true;
      });
      renderAll();
      return;
    }

    document.querySelectorAll('#quiz-scope option[value="grade-all"], #dict-scope option[value="grade-all"]').forEach((opt) => {
      opt.hidden = false;
    });
    state.tab = "exam";
    state.gradeSlug = gradeSlug || "6";
    state.step = Math.max(1, Number(stepOrUnit) || 1);
    syncGradeSelectOptions();
    renderAll();
    await ensureExamBundle(orgKey, state.gradeSlug);
    if (state.org === orgKey && state.tab === "exam") {
      renderAll();
    }
  }

  if ($("goal-org-select")) {
    $("goal-org-select").addEventListener("change", (e) => {
      const nextOrg = e.target.value;
      state.scheduleShowAll = false;
      const idxData = nextOrg === "daehan" ? window.DAEHAN_INDEX : window.EOMUN_INDEX;
      const defaultSlug = nextOrg === "cheonjamun" ? "" : (idxData && idxData.grades.some((g) => g.slug === "6") ? "6" : (idxData && idxData.grades[0] ? idxData.grades[0].slug : "8"));
      saveUserGoal({ org: nextOrg, gradeSlug: defaultSlug });
      renderPersonalDashboard();
    });
  }

  if ($("goal-grade-select")) {
    $("goal-grade-select").addEventListener("change", (e) => {
      const goal = getUserGoal();
      goal.gradeSlug = e.target.value;
      saveUserGoal(goal);
      renderPersonalDashboard();
    });
  }

  if ($("btn-start-goal-study")) {
    $("btn-start-goal-study").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      startStudyAt(btn.dataset.org || "eomun", btn.dataset.grade || "8", Number(btn.dataset.step) || 1);
    });
  }

  // ---------------- HEADER, ORG & NAV EVENTS ----------------
  async function enterOrganization(orgKey) {
    state.org = orgKey;
    state.searchQuery = "";
    elSearchInput.value = "";
    elSearchClear.classList.add("hidden");

    if (orgKey === "cheonjamun") {
      state.tab = "cheonjamun";
      document.querySelectorAll('#quiz-scope option[value="grade-all"], #dict-scope option[value="grade-all"]').forEach((opt) => {
        opt.hidden = true;
      });
      renderAll();
      return;
    }

    document.querySelectorAll('#quiz-scope option[value="grade-all"], #dict-scope option[value="grade-all"]').forEach((opt) => {
      opt.hidden = false;
    });

    state.tab = "exam";
    state.gradeSlug = "6";
    state.step = 1;
    syncGradeSelectOptions();
    renderAll();
    await ensureExamBundle(orgKey, state.gradeSlug);
    if (state.org === orgKey && state.tab === "exam") {
      renderAll();
    }
  }

  async function selectGradeInOrg(slug) {
    if (!state.org) return;
    state.tab = "exam";
    state.gradeSlug = slug;
    state.step = 1;
    state.searchQuery = "";
    elSearchInput.value = "";
    elSearchClear.classList.add("hidden");
    syncGradeSelectOptions();
    renderAll();
    await ensureExamBundle(state.org, slug);
    if (state.org && state.tab === "exam" && state.gradeSlug === slug) {
      renderAll();
    }
  }

  document.querySelectorAll("[data-pick-org]").forEach((card) => {
    card.addEventListener("click", () => {
      enterOrganization(card.dataset.pickOrg);
    });
  });

  if (elSwitchOrgBtn) {
    elSwitchOrgBtn.addEventListener("click", () => {
      VoiceEngine.stopPlayback();
      state.org = null;
      state.searchQuery = "";
      elSearchInput.value = "";
      elSearchClear.classList.add("hidden");
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  document.querySelectorAll(".level-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTab = btn.dataset.tab;
      if (state.tab !== nextTab || state.searchQuery) {
        state.tab = nextTab;
        if (nextTab === "mock") {
          if (MOCK_SUPPORTED_EOMUN.has(state.gradeSlug)) state.mockGrade = state.gradeSlug;
          if (!state.mockPaper || state.mockPaper.gradeSlug !== state.mockGrade) {
            generateMockExamPaper(state.mockGrade, state.mockMode);
          }
        }
        state.searchQuery = "";
        elSearchInput.value = "";
        elSearchClear.classList.add("hidden");
        renderAll();
      }
    });
  });

  if (elOpenGradeMockBtn) {
    elOpenGradeMockBtn.addEventListener("click", () => {
      const targetSlug = MOCK_SUPPORTED_EOMUN.has(state.gradeSlug) ? state.gradeSlug : "8";
      state.mockGrade = targetSlug;
      state.tab = "mock";
      state.searchQuery = "";
      elSearchInput.value = "";
      elSearchClear.classList.add("hidden");
      generateMockExamPaper(targetSlug, state.mockMode);
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (elGradeSelect) {
    elGradeSelect.addEventListener("change", () => {
      selectGradeInOrg(elGradeSelect.value);
    });
  }
  if (elGradeSelectWrap) {
    elGradeSelectWrap.addEventListener("click", (e) => {
      if (state.tab !== "exam" && e.target !== elGradeSelect) {
        selectGradeInOrg(elGradeSelect.value || "6");
      }
    });
  }

  elSearchInput.addEventListener("input", () => {
    state.searchQuery = elSearchInput.value;
    elSearchClear.classList.toggle("hidden", !state.searchQuery);
    updateSidebarAndProgress();
    renderMainStage();
  });

  elSearchClear.addEventListener("click", () => {
    elSearchInput.value = "";
    state.searchQuery = "";
    elSearchClear.classList.add("hidden");
    renderAll();
  });

  elDayList.addEventListener("click", (e) => {
    const btn = e.target.closest(".day-item");
    if (!btn) return;
    state.searchQuery = "";
    elSearchInput.value = "";
    elSearchClear.classList.add("hidden");
    if (btn.dataset.step) state.step = Number(btn.dataset.step);
    if (btn.dataset.unit) state.cjmUnit = Number(btn.dataset.unit);
    elDayList.classList.remove("open");
    elMobileDaysBtn.setAttribute("aria-expanded", "false");
    elMobileDaysBtn.textContent = "커리큘럼 펼치기 ▾";
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  elMobileDaysBtn.addEventListener("click", () => {
    const open = elDayList.classList.toggle("open");
    elMobileDaysBtn.setAttribute("aria-expanded", String(open));
    elMobileDaysBtn.textContent = open ? "커리큘럼 접기 ▴" : "커리큘럼 펼치기 ▾";
  });

  elPrevDay.addEventListener("click", () => {
    if (state.tab === "cheonjamun" && state.cjmUnit > 1) {
      state.cjmUnit -= 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (state.tab === "exam" && state.step > 1) {
      state.step -= 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  elNextDay.addEventListener("click", () => {
    const ds = DATASETS[getActiveLevelKey()];
    if (state.tab === "cheonjamun" && state.cjmUnit < 50) {
      state.cjmUnit += 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (state.tab === "exam" && ds && state.step < ds.meta.totalSteps) {
      state.step += 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  if (elMarkDay) {
    elMarkDay.addEventListener("click", () => {
      if (state.tab === "cheonjamun") {
        const key = `cjm-unit-${state.cjmUnit}`;
        if (state.completed.has(key)) state.completed.delete(key);
        else state.completed.add(key);
        saveCompleted();
        renderAll();
        return;
      }
      const ds = DATASETS[getActiveLevelKey()];
      if (!ds) return;
      const stepObj = ds.steps[state.step - 1];
      const allDone = stepObj.pairs.every((p) => state.completed.has(p.id));
      stepObj.pairs.forEach((p) => {
        if (allDone) state.completed.delete(p.id);
        else state.completed.add(p.id);
      });
      saveCompleted();
      renderAll();
    });
  }

  elToggleNums.addEventListener("change", () => {
    state.showStrokeNums = elToggleNums.checked;
    document.querySelectorAll(".tian-box").forEach((boxEl) => {
      if (state.tracingBoxes.has(boxEl.id)) return;
      const char = boxEl.dataset.char;
      const lvl = boxEl.dataset.level;
      boxEl.querySelector(".glyph-svg-holder").innerHTML = renderMainGlyphSvg(char, getStrokeData(char, lvl));
    });
  });

  elSelectSpeed.addEventListener("change", () => {
    state.animSpeed = elSelectSpeed.value;
  });

  // Unified study audio & mask bar controls
  $("btn-cjm-play-all").addEventListener("click", () => {
    if (state.tab === "cheonjamun") playCheonjamun20Sequence();
    else playStudyStepSequence();
  });
  $("btn-cjm-stop").addEventListener("click", () => VoiceEngine.stopPlayback());
  if ($("btn-unified-print")) {
    $("btn-unified-print").addEventListener("click", () => {
      if ($("btn-open-print")) $("btn-open-print").click();
    });
  }
  if ($("btn-study-play-all")) {
    $("btn-study-play-all").addEventListener("click", playStudyStepSequence);
  }
  if ($("btn-study-stop")) {
    $("btn-study-stop").addEventListener("click", () => VoiceEngine.stopPlayback());
  }

  if ($("btn-mask-cycle")) {
    const MASK_MODES = [
      { mode: "none", label: "👁️ 모두 보기" },
      { mode: "hide-huneum", label: "🙈 훈·음 가리기" },
      { mode: "hide-hanja", label: "🙈 한자 가리기" },
    ];
    $("btn-mask-cycle").addEventListener("click", () => {
      const idx = MASK_MODES.findIndex((m) => m.mode === state.cjmMask);
      const next = MASK_MODES[(idx + 1) % MASK_MODES.length];
      state.cjmMask = next.mode;
      const btn = $("btn-mask-cycle");
      btn.dataset.mask = next.mode;
      btn.textContent = next.label;
      btn.classList.toggle("is-masked", next.mode !== "none");
      renderMainStage();
    });
  }

  $("btn-cjm-dictation").addEventListener("click", () => {
    openQuizModal("choice", "day");
  });

  // Delegated card stage events
  elCardsContainer.addEventListener("click", (e) => {
    const infoSubBtn = e.target.closest(".info-subtab");
    if (infoSubBtn) {
      state.infoSub = infoSubBtn.dataset.infosub;
      renderExamInfoTab();
      return;
    }

    const maskEl = e.target.closest("[data-mask-target].masked-blur");
    if (maskEl) {
      maskEl.classList.toggle("revealed");
      return;
    }

    const doneBtn = e.target.closest("[data-toggle-done]");
    if (doneBtn) {
      const pid = doneBtn.dataset.toggleDone;
      if (state.completed.has(pid)) state.completed.delete(pid);
      else state.completed.add(pid);
      saveCompleted();
      const card = doneBtn.closest(".pair-card");
      const checked = state.completed.has(pid);
      card.classList.toggle("done", checked);
      doneBtn.classList.toggle("checked", checked);
      doneBtn.textContent = checked ? "✓ 학습 완료" : "완료 체크";
      updateSidebarAndProgress();
      return;
    }

    const playBtn = e.target.closest(".btn-play");
    if (playBtn) {
      const boxEl = document.getElementById(playBtn.dataset.box);
      if (boxEl) playStrokeAnimation(boxEl, boxEl.dataset.char, getStrokeData(boxEl.dataset.char, boxEl.dataset.level));
      return;
    }

    const traceBtn = e.target.closest(".btn-trace");
    if (traceBtn) {
      const boxEl = document.getElementById(traceBtn.dataset.box);
      if (boxEl) toggleTraceMode(boxEl, boxEl.dataset.char, getStrokeData(boxEl.dataset.char, boxEl.dataset.level));
      return;
    }

    const speakCharBtn = e.target.closest(".btn-speak-char");
    if (speakCharBtn) {
      VoiceEngine.speak(speakCharBtn.dataset.tts, "single", 1);
      return;
    }

    const speakVerseBtn = e.target.closest(".btn-speak-verse");
    if (speakVerseBtn) {
      const rate = Number(VoiceEngine.prefs.rate) || 1;
      VoiceEngine.speak(speakVerseBtn.dataset.tts, "cheonjamun", rate);
      return;
    }

    const fanSectionToggle = e.target.closest(".fanning-toggle-btn");
    if (fanSectionToggle) {
      const section = fanSectionToggle.closest(".fanning-section");
      const strip = section ? section.querySelector(".fanning-strip") : null;
      if (strip) {
        const isCollapsed = strip.classList.toggle("hidden");
        fanSectionToggle.setAttribute("aria-expanded", String(!isCollapsed));
        const arrow = fanSectionToggle.querySelector(".fanning-toggle-arrow");
        if (arrow) arrow.textContent = isCollapsed ? "▾ 펼치기" : "▴ 접기";
      }
      return;
    }

    const fanToggle = e.target.closest(".btn-cjm-fan-toggle");
    if (fanToggle) {
      const target = document.getElementById(fanToggle.dataset.fan);
      if (target) target.classList.toggle("hidden");
      return;
    }

    const fanStep = e.target.closest(".fan-step");
    if (fanStep) {
      const boxEl = document.getElementById(fanStep.dataset.box);
      const step = Number(fanStep.dataset.step);
      if (boxEl) {
        stopAnimation(boxEl.id);
        exitTraceMode(boxEl);
        const char = boxEl.dataset.char;
        const sd = getStrokeData(char, boxEl.dataset.level);
        boxEl.querySelector(".glyph-svg-holder").innerHTML = renderMainGlyphSvg(char, sd, {
          ghostAll: true,
          highlightCount: step,
          activeIdx: step - 1,
        });
      }
      return;
    }

    const yongBtn = e.target.closest(".yong-stroke-btn");
    if (yongBtn) {
      document.querySelectorAll(".yong-stroke-btn").forEach((b) => b.classList.remove("active"));
      yongBtn.classList.add("active");
      const boxEl = document.getElementById(yongBtn.dataset.yongBox);
      const sidx = Number(yongBtn.dataset.sidx);
      if (boxEl) {
        stopAnimation(boxEl.id);
        exitTraceMode(boxEl);
        const sd = getStrokeData("永", "basics");
        boxEl.querySelector(".glyph-svg-holder").innerHTML = renderMainGlyphSvg("永", sd, {
          onlyHighlightIdx: sidx,
        });
      }
      return;
    }

    const exChip = e.target.closest(".ex-chip");
    if (exChip) {
      elSearchInput.value = exChip.dataset.search;
      state.searchQuery = exChip.dataset.search;
      elSearchClear.classList.remove("hidden");
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  // Modal close
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.close === "quiz-overlay" || btn.dataset.close === "voice-overlay") {
        VoiceEngine.stopPlayback();
      }
      $(btn.dataset.close).classList.add("hidden");
    });
  });

  // ---------------- SETTINGS MODAL (THEME & FREE WEB SPEECH API) ----------------
  const THEME_STORAGE_KEY = "hanja-cert-theme-v1";

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
    const btnLight = $("btn-theme-light");
    const btnDark = $("btn-theme-dark");
    if (btnLight) btnLight.classList.toggle("active", next === "light");
    if (btnDark) btnDark.classList.toggle("active", next === "dark");
  }

  applyTheme((() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || "light";
    } catch {
      return "light";
    }
  })());

  if ($("btn-theme-light")) {
    $("btn-theme-light").addEventListener("click", () => applyTheme("light"));
  }
  if ($("btn-theme-dark")) {
    $("btn-theme-dark").addEventListener("click", () => applyTheme("dark"));
  }

  function syncVoiceControlsUi() {
    $("range-voice-rate").value = String(VoiceEngine.prefs.rate);
    $("val-voice-rate").textContent = `${Number(VoiceEngine.prefs.rate).toFixed(2)}x`;
    $("range-voice-pitch").value = String(VoiceEngine.prefs.pitch);
    $("val-voice-pitch").textContent = Number(VoiceEngine.prefs.pitch).toFixed(2);
  }

  $("btn-open-voice").addEventListener("click", () => {
    VoiceEngine.refreshVoices();
    syncVoiceControlsUi();
    $("voice-test-msg").textContent = "";
    elVoiceOverlay.classList.remove("hidden");
  });

  $("range-voice-rate").addEventListener("input", (e) => {
    VoiceEngine.prefs.rate = Number(e.target.value);
    $("val-voice-rate").textContent = `${VoiceEngine.prefs.rate.toFixed(2)}x`;
    VoiceEngine.savePrefs();
  });

  $("range-voice-pitch").addEventListener("input", (e) => {
    VoiceEngine.prefs.pitch = Number(e.target.value);
    $("val-voice-pitch").textContent = VoiceEngine.prefs.pitch.toFixed(2);
    VoiceEngine.savePrefs();
  });

  $("btn-reset-voice").addEventListener("click", () => {
    VoiceEngine.prefs = { rate: 0.95, pitch: 1.0 };
    VoiceEngine.savePrefs();
    applyTheme("light");
    syncVoiceControlsUi();
    $("voice-test-msg").textContent = "기본값으로 복원되었습니다.";
  });

  $("btn-test-voice").addEventListener("click", async () => {
    $("voice-test-msg").textContent = "재생 중...";
    const res = await VoiceEngine.speak("하늘 천, 땅 지", "cheonjamun", 1);
    $("voice-test-msg").textContent = res === "unsupported" ? "음성을 지원하지 않는 브라우저입니다." : "✓ 음성 테스트 완료";
  });

  // ---------------- QUIZ & NOTEBOOK DICTATION ----------------
  let quizMode = "choice"; // 'choice' | 'dictation'
  let quizState = null;
  let dictState = null;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getPoolByScope(scope) {
    const activeLvl = state.tab === "cheonjamun" ? "cheonjamun" : getActiveLevelKey();
    if (scope === "day") {
      if (activeLvl === "cheonjamun") {
        const u = DATASETS.cheonjamun.units[state.cjmUnit - 1];
        return { kind: "cjm", verses: u.verses, chars: u.verses.flatMap((v) => v.chars.map((c) => ({ ...c, level: "cheonjamun", context: `${v.hanja4}(${v.reading4})` }))) };
      }
      const ds = DATASETS[activeLvl];
      const st = ds.steps[state.step - 1];
      return {
        kind: "pairs",
        level: activeLvl,
        pairs: st.pairs,
        chars: st.pairs.flatMap((p) => p.chars.map((c) => ({ ...c, level: activeLvl, context: `${ds.meta.orgName} ${ds.meta.label}` }))),
      };
    }
    if (scope === "cheonjamun") {
      const verses = DATASETS.cheonjamun.units.flatMap((u) => u.verses);
      return { kind: "cjm", verses, chars: verses.flatMap((v) => v.chars.map((c) => ({ ...c, level: "cheonjamun", context: `${v.hanja4}(${v.reading4})` }))) };
    }
    const lvlKey = getActiveLevelKey();
    const ds = DATASETS[lvlKey];
    const pairs = ds.steps.flatMap((st) => st.pairs);
    return {
      kind: "pairs",
      level: lvlKey,
      pairs,
      chars: pairs.flatMap((p) => p.chars.map((c) => ({ ...c, level: lvlKey, context: `${ds.meta.orgName} ${ds.meta.label}` }))),
    };
  }

  function buildChoiceQuestions(scope, qtype) {
    const pool = getPoolByScope(scope);
    if (pool.kind === "cjm") {
      const allCjmChars = DATASETS.cheonjamun.units.flatMap((u) => u.verses.flatMap((v) => v.chars));
      const allVerses = DATASETS.cheonjamun.units.flatMap((u) => u.verses);
      const chosen = shuffle(pool.chars).slice(0, 10);
      return chosen.map((ch) => {
        const type = qtype === "mixed" ? (Math.random() < 0.5 ? "char-to-huneum" : "pair-to-meaning") : qtype;
        if (type === "pair-to-meaning") {
          const v = pool.verses[Math.floor(Math.random() * pool.verses.length)];
          const correct = `${v.reading4} — ${v.translation}`;
          const dists = [];
          for (const cand of shuffle(allVerses)) {
            const lbl = `${cand.reading4} — ${cand.translation}`;
            if (cand.hanja4 !== v.hanja4 && !dists.includes(lbl)) {
              dists.push(lbl);
              if (dists.length === 3) break;
            }
          }
          return {
            kind: "천자문 구절 → 독음·뜻",
            prompt: v.hanja4,
            isText: false,
            sub: `제${v.verseIndex}구`,
            options: shuffle([correct, ...dists]),
            answer: correct,
            explain: `${v.hanja4} (${v.reading4}): ${v.translation}`,
          };
        }
        const correct = `${ch.hun} ${ch.eum}`;
        const dists = [];
        for (const cand of shuffle(allCjmChars)) {
          const lbl = `${cand.hun} ${cand.eum}`;
          if (cand.hanja !== ch.hanja && lbl !== correct && !dists.includes(lbl)) {
            dists.push(lbl);
            if (dists.length === 3) break;
          }
        }
        return {
          kind: "개별 한자 → 훈·음",
          prompt: ch.hanja,
          isText: false,
          sub: ch.context,
          options: shuffle([correct, ...dists]),
          answer: correct,
          explain: `${ch.hanja} (${ch.hun} ${ch.eum})`,
        };
      });
    }

    const allLevelPairs = DATASETS[pool.level].steps.flatMap((st) => st.pairs);
    const allLevelChars = allLevelPairs.flatMap((p) => p.chars);
    const chosenPairs = shuffle(pool.pairs).slice(0, 10);
    return chosenPairs.map((pair) => {
      let type = qtype;
      if (type === "mixed") {
        const types = ["pair-to-meaning", "char-to-huneum", "meaning-to-pair"];
        type = types[Math.floor(Math.random() * types.length)];
      }
      if (type === "char-to-huneum") {
        const ch = pair.chars[Math.floor(Math.random() * pair.chars.length)];
        const correct = `${ch.hun} ${ch.eum}`;
        const dists = [];
        for (const cand of shuffle(allLevelChars)) {
          const lbl = `${cand.hun} ${cand.eum}`;
          if (cand.hanja !== ch.hanja && lbl !== correct && !dists.includes(lbl)) {
            dists.push(lbl);
            if (dists.length === 3) break;
          }
        }
        return {
          kind: "개별 한자 → 훈·음",
          prompt: ch.hanja,
          isText: false,
          sub: `부수 ${ch.radical} · ${ch.strokeCount || "-"}획`,
          options: shuffle([correct, ...dists]),
          answer: correct,
          explain: `${ch.hanja} (${ch.hun} ${ch.eum}) — 항목: ${pair.word}(${pair.reading})`,
        };
      }
      if (type === "meaning-to-pair") {
        const correct = `${pair.word} (${pair.reading})`;
        const dists = [];
        for (const cand of shuffle(allLevelPairs)) {
          const lbl = `${cand.word} (${cand.reading})`;
          if (cand.id !== pair.id && lbl !== correct && !dists.includes(lbl)) {
            dists.push(lbl);
            if (dists.length === 3) break;
          }
        }
        return {
          kind: pair.chars.length === 1 ? "뜻 → 단독 한자" : "뜻 → 한자 단어",
          prompt: pair.meaning,
          isText: true,
          sub: "알맞은 한자를 고르세요.",
          options: shuffle([correct, ...dists]),
          answer: correct,
          explain: `${pair.word} (${pair.reading})`,
        };
      }
      const correct = `${pair.reading} — ${pair.meaning}`;
      const dists = [];
      for (const cand of shuffle(allLevelPairs)) {
        const lbl = `${cand.reading} — ${cand.meaning}`;
        if (cand.id !== pair.id && lbl !== correct && !dists.includes(lbl)) {
          dists.push(lbl);
          if (dists.length === 3) break;
        }
      }
      return {
        kind: pair.chars.length === 1 ? "한자 → 훈·음" : "한자 단어 → 음·뜻",
        prompt: pair.word,
        isText: false,
        sub: pair.chars.map((c) => c.hanja).join(" + "),
        options: shuffle([correct, ...dists]),
        answer: correct,
        explain: pair.chars.map((c) => `${c.hanja}(${c.hun} ${c.eum})`).join(" + "),
      };
    });
  }

  function renderChoiceQuestion() {
    if (!quizState) return;
    if (quizState.idx >= quizState.questions.length) {
      const qScope = $("quiz-scope") ? $("quiz-scope").value : "day";
      syncUsageToSheet(1, qScope);
      elQuizStage.innerHTML = `
        <div class="quiz-question-box">
          <div class="quiz-progress">객관식 퀴즈 완료!</div>
          <div class="quiz-prompt">${quizState.score} / ${quizState.questions.length}</div>
          <p class="quiz-sub">정답률 ${Math.round((quizState.score / quizState.questions.length) * 100)}%입니다.</p>
          <button id="btn-quiz-retry" class="btn btn-primary">다시 풀기</button>
        </div>
      `;
      $("btn-quiz-retry").addEventListener("click", startNewChoiceQuiz);
      return;
    }

    const q = quizState.questions[quizState.idx];
    elQuizStage.innerHTML = `
      <div class="quiz-question-box">
        <div class="quiz-progress">문제 ${quizState.idx + 1} / ${quizState.questions.length} · ${escapeHtml(q.kind)}</div>
        <div class="quiz-prompt ${q.isText ? "text-prompt" : ""}">${escapeHtml(q.prompt)}</div>
        <div class="quiz-sub">${escapeHtml(q.sub)}</div>
        <div class="quiz-options">
          ${q.options.map((opt) => `<button class="quiz-opt" data-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`).join("")}
        </div>
        <div id="quiz-feedback" class="quiz-feedback"></div>
      </div>
    `;

    elQuizStage.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ok = btn.dataset.opt === q.answer;
        if (ok) quizState.score += 1;
        elQuizStage.querySelectorAll(".quiz-opt").forEach((b) => {
          b.disabled = true;
          if (b.dataset.opt === q.answer) b.classList.add("correct");
          else if (b === btn && !ok) b.classList.add("wrong");
        });
        $("quiz-feedback").innerHTML =
          `<div style="color:${ok ? "var(--success)" : "#b42318"}">${ok ? "✓ 정답입니다!" : "✕ 오답입니다."} ${escapeHtml(q.explain)}</div>` +
          `<button id="btn-quiz-next" class="btn btn-secondary" style="margin-top:10px">${quizState.idx + 1 < quizState.questions.length ? "다음 문제 →" : "결과 보기"}</button>`;
        $("btn-quiz-next").addEventListener("click", () => {
          quizState.idx += 1;
          renderChoiceQuestion();
        });
      });
    });
  }

  function startNewChoiceQuiz() {
    quizState = {
      questions: buildChoiceQuestions($("quiz-scope").value, $("quiz-type").value),
      idx: 0,
      score: 0,
    };
    renderChoiceQuestion();
  }

  // Notebook Dictation Mode (Google 한국어 음성 듣고 공책에 쓰기)
  function buildDictationItems(scope, promptType) {
    const pool = getPoolByScope(scope);
    if (promptType === "pair-word" && pool.kind === "pairs") {
      return shuffle(pool.pairs)
        .slice(0, 10)
        .map((p) => ({
          kind: "pair",
          speech: `${p.reading}. ${p.meaning}`,
          hint: `음: ${p.reading} (${p.chars.map((c) => `${c.hun} ${c.eum}`).join(" + ")})`,
          pair: p,
          level: pool.level,
        }));
    }
    return shuffle(pool.chars)
      .slice(0, 10)
      .map((ch) => ({
        kind: "char",
        speech: promptType === "hun-only" ? ch.hun : `${ch.hun} ${ch.eum}`,
        hint: `음(소리): ${ch.eum} · 부수 ${ch.radical} (${ch.strokeCount || "-"}획)`,
        char: ch,
        level: ch.level,
      }));
  }

  function renderDictationQuestion() {
    if (!dictState) return;
    if (dictState.idx >= dictState.items.length) {
      const dScope = $("dict-scope") ? $("dict-scope").value : "day";
      syncUsageToSheet(1, dScope);
      const wrongCount = dictState.wrongItems.length;
      elQuizStage.innerHTML = `
        <div class="dict-box">
          <div class="quiz-progress">✍️ 공책 받아쓰기 완료!</div>
          <div class="quiz-prompt">${dictState.correctCount} / ${dictState.items.length}</div>
          <p class="quiz-sub">공책에 직접 쓰고 채점한 결과입니다. (정답률 ${Math.round((dictState.correctCount / dictState.items.length) * 100)}%)</p>
          <div class="dict-audio-actions">
            ${wrongCount ? `<button id="btn-dict-retry-wrong" class="btn btn-primary">틀린 ${wrongCount}문제만 다시 받아쓰기</button>` : ""}
            <button id="btn-dict-restart" class="btn btn-secondary">새 받아쓰기 시작</button>
          </div>
        </div>
      `;
      if (wrongCount) {
        $("btn-dict-retry-wrong").addEventListener("click", () => {
          dictState = {
            items: shuffle(dictState.wrongItems),
            idx: 0,
            correctCount: 0,
            wrongItems: [],
            revealed: false,
            hintShown: false,
          };
          renderDictationQuestion();
        });
      }
      $("btn-dict-restart").addEventListener("click", startNewDictation);
      return;
    }

    const item = dictState.items[dictState.idx];
    const modeLabel = $("dict-prompt-type").selectedOptions[0].textContent;

    let answerHtml = "";
    if (dictState.revealed) {
      if (item.kind === "pair") {
        const p = item.pair;
        const boxesHtml = p.chars.map((c) => {
          const bid = nextUid("dbox");
          const sd = getStrokeData(c.hanja, item.level);
          const hasSd = (sd.s || []).length > 0;
          return `
            <div class="tian-stage-wrap">
              <div class="tian-box tian-sm" id="${bid}" data-char="${escapeHtml(c.hanja)}" data-level="${item.level}">
                <div class="glyph-svg-holder">${renderMainGlyphSvg(c.hanja, sd)}</div>
              </div>
              <button class="ctrl-btn btn-play-dict" data-box="${bid}" ${hasSd ? "" : "disabled"}>▶ ${escapeHtml(c.hun)} ${escapeHtml(c.eum)}</button>
            </div>
          `;
        }).join("");
        answerHtml = `
          <div class="dict-answer-card">
            <div class="pair-word-group">
              <span class="pair-hanja">${escapeHtml(p.word)}</span>
              <span class="pair-reading">${escapeHtml(p.reading)}</span>
            </div>
            <div>${escapeHtml(p.meaning)}</div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;">
              ${boxesHtml}
            </div>
            <div class="dict-grade-btns">
              <button id="btn-dict-ok" class="btn btn-grade-ok">⭕ 맞았어요</button>
              <button id="btn-dict-no" class="btn btn-grade-no">❌ 틀렸어요</button>
            </div>
          </div>
        `;
      } else {
        const c = item.char;
        const boxId = nextUid("dbox");
        const sd = getStrokeData(c.hanja, item.level);
        const hasSd = (sd.s || []).length > 0;
        const fanHtml = hasSd
          ? sd.s
              .map(
                (_, k) =>
                  `<div class="fan-step" data-box="${boxId}" data-step="${k + 1}">` +
                    `<span class="fan-step-num">${k + 1}</span>` +
                    renderFanningStepSvg(sd, k + 1) +
                  `</div>`
              )
              .join("")
          : `<div class="fanning-empty-note">희귀 한자(${c.strokeCount || "-"}획)</div>`;
        answerHtml = `
          <div class="dict-answer-card">
            <div class="tian-stage-wrap">
              <div class="tian-box" id="${boxId}" data-char="${escapeHtml(c.hanja)}" data-level="${item.level}">
                <div class="glyph-svg-holder">${renderMainGlyphSvg(c.hanja, sd)}</div>
              </div>
              <button class="ctrl-btn btn-play-dict" data-box="${boxId}" ${hasSd ? "" : "disabled"}>▶ 획순 재생</button>
            </div>
            <div>
              <strong style="font-size:1.15rem;">${escapeHtml(c.hun)} <span style="color:var(--accent)">${escapeHtml(c.eum)}</span></strong>
              <span style="margin-left:8px;color:var(--ink-muted);font-size:0.86rem;">부수 ${escapeHtml(c.radical)} · 총 ${(sd.s || []).length || c.strokeCount || "-"}획</span>
            </div>
            <div class="quiz-sub" style="margin:0;">${escapeHtml(c.context || "")}</div>
            <div class="fanning-strip" style="justify-content:center;">${fanHtml}</div>
            <div class="dict-grade-btns">
              <button id="btn-dict-ok" class="btn btn-grade-ok">⭕ 맞았어요</button>
              <button id="btn-dict-no" class="btn btn-grade-no">❌ 틀렸어요</button>
            </div>
          </div>
        `;
      }
    }

    elQuizStage.innerHTML = `
      <div class="dict-box">
        <div class="quiz-progress">문제 ${dictState.idx + 1} / ${dictState.items.length} · ${escapeHtml(modeLabel)}</div>
        <p class="dict-instruction">음성을 듣고 공책에 한자를 직접 써 본 뒤, 정답을 확인하세요.</p>
        <div class="dict-audio-actions">
          <button id="btn-dict-speak" class="btn btn-primary">🔊 다시 듣기</button>
          <button id="btn-dict-hint" class="btn btn-secondary">💡 음(소리) 힌트</button>
          ${!dictState.revealed ? `<button id="btn-dict-reveal" class="btn btn-secondary">👀 정답 확인하기</button>` : ""}
        </div>
        <div id="dict-hint-slot" class="${dictState.hintShown ? "dict-hint-box" : "hidden"}">${escapeHtml(item.hint)}</div>
        ${answerHtml}
      </div>
    `;

    $("btn-dict-speak").addEventListener("click", () => {
      VoiceEngine.speak(item.speech, "dictation", 0.95);
    });
    $("btn-dict-hint").addEventListener("click", () => {
      dictState.hintShown = true;
      const slot = $("dict-hint-slot");
      slot.className = "dict-hint-box";
    });
    if ($("btn-dict-reveal")) {
      $("btn-dict-reveal").addEventListener("click", () => {
        dictState.revealed = true;
        renderDictationQuestion();
      });
    }
    elQuizStage.querySelectorAll(".btn-play-dict").forEach((btn) => {
      btn.addEventListener("click", () => {
        const boxEl = document.getElementById(btn.dataset.box);
        if (boxEl) playStrokeAnimation(boxEl, boxEl.dataset.char, getStrokeData(boxEl.dataset.char, boxEl.dataset.level));
      });
    });
    elQuizStage.querySelectorAll(".fan-step").forEach((fs) => {
      fs.addEventListener("click", () => {
        const boxEl = document.getElementById(fs.dataset.box);
        const step = Number(fs.dataset.step);
        if (boxEl) {
          const sd = getStrokeData(boxEl.dataset.char, boxEl.dataset.level);
          boxEl.querySelector(".glyph-svg-holder").innerHTML = renderMainGlyphSvg(boxEl.dataset.char, sd, {
            ghostAll: true, highlightCount: step, activeIdx: step - 1,
          });
        }
      });
    });
    if ($("btn-dict-ok")) {
      $("btn-dict-ok").addEventListener("click", () => {
        dictState.correctCount += 1;
        dictState.idx += 1;
        dictState.revealed = false;
        dictState.hintShown = false;
        renderDictationQuestion();
      });
    }
    if ($("btn-dict-no")) {
      $("btn-dict-no").addEventListener("click", () => {
        dictState.wrongItems.push(item);
        dictState.idx += 1;
        dictState.revealed = false;
        dictState.hintShown = false;
        renderDictationQuestion();
      });
    }

    if (!dictState.revealed && $("dict-autoplay").checked) {
      VoiceEngine.speak(item.speech, "dictation", 0.95);
    }
  }

  function renderDictationReady() {
    dictState = null;
    elQuizStage.innerHTML = `
      <div class="dict-box">
        <div class="quiz-progress">✍️ 공책 받아쓰기 준비</div>
        <p class="dict-instruction">공책과 펜을 준비한 뒤, 위에서 범위와 음성 출제 방식을 고르고 <strong>‘받아쓰기 시작’</strong> 버튼을 눌러 주세요.</p>
        <div class="dict-audio-actions">
          <button id="btn-dict-ready-start" class="btn btn-primary">🔊 받아쓰기 시작</button>
        </div>
      </div>
    `;
    $("btn-dict-ready-start").addEventListener("click", startNewDictation);
  }

  function startNewDictation() {
    const scope = $("dict-scope").value;
    const ptype = $("dict-prompt-type").value;
    dictState = {
      items: buildDictationItems(scope, ptype),
      idx: 0,
      correctCount: 0,
      wrongItems: [],
      revealed: false,
      hintShown: false,
    };
    renderDictationQuestion();
  }

  function setQuizMode(mode, defaultScope = null) {
    VoiceEngine.stopPlayback();
    quizMode = mode;
    document.querySelectorAll(".qmode-tab").forEach((b) => b.classList.toggle("active", b.dataset.qmode === mode));
    $("quiz-toolbar-choice").classList.toggle("hidden", mode !== "choice");
    $("quiz-toolbar-dictation").classList.toggle("hidden", mode !== "dictation");
    if (defaultScope) {
      $("quiz-scope").value = defaultScope;
      $("dict-scope").value = defaultScope;
    }
    if (mode === "choice") startNewChoiceQuiz();
    else renderDictationReady();
  }

  function openQuizModal(mode = "choice", scope = null) {
    runWithRewardedAd("퀴즈 문제풀기", () => {
      elQuizOverlay.classList.remove("hidden");
      const fallbackScope = scope || (state.tab === "basics" || state.tab === "info" ? "grade-all" : "day");
      setQuizMode(mode, fallbackScope);
    });
  }

  if ($("btn-open-quiz")) {
    $("btn-open-quiz").addEventListener("click", () => openQuizModal("choice"));
  }
  document.querySelectorAll(".qmode-tab").forEach((btn) => {
    btn.addEventListener("click", () => setQuizMode(btn.dataset.qmode));
  });
  $("btn-start-quiz").addEventListener("click", startNewChoiceQuiz);
  $("btn-start-dictation").addEventListener("click", startNewDictation);

  // ---------------- MOCK EXAM GENERATOR (한국어문회 8급 ~ 6급) ----------------
  const MINI_MOCK_COUNTS = {
    "8":   { reading: 9, huneum: 9, stroke: 2 },
    "7ii": { reading: 7, huneum: 7, antonym: 2, completion: 1, meaning: 1, stroke: 2 },
    "7":   { reading: 7, huneum: 7, antonym: 2, completion: 1, meaning: 1, stroke: 2 },
    "6ii": { reading: 6, huneum: 5, antonym: 1, completion: 1, meaning: 1, writing: 4, stroke: 2 },
    "6":   { reading: 5, huneum: 4, antonym: 1, synonym: 1, homonym: 1, completion: 1, meaning: 1, writing: 4, stroke: 2 },
  };
  const KOREAN_ORDINALS = [
    "첫 번째", "두 번째", "세 번째", "네 번째", "다섯 번째", "여섯 번째",
    "일곱 번째", "여덟 번째", "아홉 번째", "열 번째", "열한 번째", "열두 번째",
  ];
  const CIRCLED_NUMS = ["①", "②", "③", "④"];

  function normalizeMockAnswer(s) {
    return String(s || "").normalize("NFKC").replace(/\s+/g, "").trim();
  }

  function formatSentenceHanjaMark(sentence, word) {
    const safe = escapeHtml(sentence);
    if (!word) return safe;
    const escWord = escapeHtml(word);
    return safe.replace(escWord, `<span class="mock-hanja-mark">${escWord}</span>`);
  }

  function formatSentenceKoTarget(sentence) {
    const safe = escapeHtml(sentence);
    return safe.replace(/【([^】]+)】/g, (_, inner) => `<span class="mock-target-ko">${inner}</span>`);
  }

  function generateMockExamPaper(gradeSlug = state.mockGrade, mode = state.mockMode) {
    const bank = window.MOCK_BANK_EOMUN;
    if (!bank) return null;
    const slug = MOCK_SUPPORTED_EOMUN.has(gradeSlug) ? gradeSlug : "8";
    const bp = bank.blueprints[slug];
    const pool = bank.pools[slug];
    const charsMap = bank.chars;
    const gradeCharList = pool.huneum;

    state.mockGenCount += 1;
    const isMini = mode === "mini";
    const targetCounts = isMini ? MINI_MOCK_COUNTS[slug] : null;

    let qNum = 1;
    const sections = [];

    bp.sections.forEach((secSpec) => {
      const wantCount = isMini ? (targetCounts[secSpec.key] || 0) : secSpec.count;
      if (wantCount <= 0) return;

      const startNum = qNum;
      const items = [];
      const key = secSpec.key;

      if (key === "reading") {
        const picked = shuffle(pool.reading).slice(0, wantCount);
        picked.forEach((it) => {
          items.push({
            num: qNum++,
            key,
            mode: "text",
            word: it.word,
            sentence: it.sentence,
            src: it.src,
            answerDisplay: it.reading,
            accepted: [normalizeMockAnswer(it.reading)],
            placeholder: "독음 입력 (예: " + it.reading[0] + "○)",
            explain: it.word.split("").map((c) => {
              const ci = charsMap[c];
              return ci ? `${c}(${ci.hun} ${ci.eum})` : c;
            }).join(" + "),
          });
        });
      } else if (key === "huneum") {
        const picked = shuffle(pool.huneum).slice(0, wantCount);
        picked.forEach((ch) => {
          const ci = charsMap[ch];
          const hunParts = new Set([
            ...ci.hun.split("/").map((h) => h.trim()).filter(Boolean),
            ...(ci.altHuns || []),
          ]);
          const accepted = [];
          hunParts.forEach((h) => {
            accepted.push(normalizeMockAnswer(`${h}${ci.eum}`));
            accepted.push(normalizeMockAnswer(`${h} ${ci.eum}`));
          });
          items.push({
            num: qNum++,
            key,
            mode: "text",
            hanja: ch,
            answerDisplay: `${ci.hun} ${ci.eum}`,
            accepted,
            placeholder: "훈·음 입력 (예: 하늘 천)",
            explain: `${ch}: ${ci.hun} ${ci.eum} (${ci.gradeLabel} 배정)`,
          });
        });
      } else if (key === "antonym" || key === "synonym") {
        const pairPool = pool[key];
        const picked = shuffle(pairPool).slice(0, wantCount);
        const relWord = key === "antonym" ? "반대(상대)되는 한자" : "뜻이 같거나 비슷한 한자";
        picked.forEach((pair) => {
          const flip = Math.random() < 0.5;
          const promptChar = flip ? pair[0] : pair[1];
          const ansChar = flip ? pair[1] : pair[0];
          const distractors = [];
          for (const cand of shuffle(gradeCharList)) {
            if (cand !== promptChar && cand !== ansChar && charsMap[cand].eum !== charsMap[ansChar].eum) {
              distractors.push(cand);
              if (distractors.length === 3) break;
            }
          }
          const options = shuffle([ansChar, ...distractors]);
          const ansIdx = options.indexOf(ansChar);
          items.push({
            num: qNum++,
            key,
            mode: "choice",
            promptChar,
            relLabel: relWord,
            options: options.map((c) => ({ code: c, label: c })),
            answerIdx: ansIdx,
            answerDisplay: `${CIRCLED_NUMS[ansIdx]} ${ansChar} (${charsMap[ansChar].hun} ${charsMap[ansChar].eum})`,
            explain: `${promptChar}(${charsMap[promptChar].hun} ${charsMap[promptChar].eum}) ↔ ${ansChar}(${charsMap[ansChar].hun} ${charsMap[ansChar].eum})`,
          });
        });
      } else if (key === "homonym") {
        const picked = shuffle(pool.homonym).slice(0, wantCount);
        picked.forEach((pair) => {
          const flip = Math.random() < 0.5;
          const promptChar = flip ? pair[0] : pair[1];
          const ansChar = flip ? pair[1] : pair[0];
          const targetEum = charsMap[promptChar].eum;
          const distractors = [];
          for (const cand of shuffle(gradeCharList)) {
            if (cand !== promptChar && cand !== ansChar && charsMap[cand].eum !== targetEum) {
              distractors.push(cand);
              if (distractors.length === 3) break;
            }
          }
          const options = shuffle([ansChar, ...distractors]);
          const ansIdx = options.indexOf(ansChar);
          items.push({
            num: qNum++,
            key,
            mode: "choice",
            promptChar,
            relLabel: "소리(音)는 같고 뜻(訓)이 다른 한자",
            options: options.map((c) => ({ code: c, label: c })),
            answerIdx: ansIdx,
            answerDisplay: `${CIRCLED_NUMS[ansIdx]} ${ansChar} (${charsMap[ansChar].hun} ${charsMap[ansChar].eum})`,
            explain: `${promptChar}(${charsMap[promptChar].hun} ${charsMap[promptChar].eum}) = 동음 ${ansChar}(${charsMap[ansChar].hun} ${charsMap[ansChar].eum})`,
          });
        });
      } else if (key === "completion") {
        const picked = shuffle(pool.completion).slice(0, wantCount);
        picked.forEach((it) => {
          const distractors = [];
          for (const cand of shuffle(gradeCharList)) {
            if (cand !== it.answerChar && !it.fullWord.includes(cand)) {
              distractors.push(cand);
              if (distractors.length === 3) break;
            }
          }
          const options = shuffle([it.answerChar, ...distractors]);
          const ansIdx = options.indexOf(it.answerChar);
          items.push({
            num: qNum++,
            key,
            mode: "choice",
            masked: it.masked,
            desc: it.desc,
            options: options.map((c) => ({ code: c, label: c })),
            answerIdx: ansIdx,
            answerDisplay: `${CIRCLED_NUMS[ansIdx]} ${it.answerChar} (${it.fullWord}: ${it.reading})`,
            explain: `${it.fullWord}(${it.reading}): ${it.desc}`,
          });
        });
      } else if (key === "meaning") {
        const picked = shuffle(pool.meaning).slice(0, wantCount);
        picked.forEach((it) => {
          const distractors = [];
          for (const cand of shuffle(pool.meaning)) {
            if (cand.word !== it.word && !distractors.some((d) => d.word === cand.word)) {
              distractors.push(cand);
              if (distractors.length === 3) break;
            }
          }
          const options = shuffle([it.word, ...distractors.map((d) => d.word)]);
          const ansIdx = options.indexOf(it.word);
          items.push({
            num: qNum++,
            key,
            mode: "choice",
            meaning: it.meaning,
            options: options.map((w) => ({ code: w, label: w })),
            answerIdx: ansIdx,
            answerDisplay: `${CIRCLED_NUMS[ansIdx]} ${it.word} (${it.reading})`,
            explain: `${it.word}(${it.reading}): ${it.meaning}`,
          });
        });
      } else if (key === "writing") {
        const picked = shuffle(pool.writing).slice(0, wantCount);
        picked.forEach((it) => {
          items.push({
            num: qNum++,
            key,
            mode: "writing",
            word: it.word,
            reading: it.reading,
            targetKo: it.targetKo,
            sentence: it.sentence,
            src: it.src,
            answerDisplay: `${it.word} (${it.reading})`,
            explain: it.word.split("").map((c) => {
              const ci = charsMap[c];
              return ci ? `${c}(${ci.hun} ${ci.eum})` : c;
            }).join(" + "),
          });
        });
      } else if (key === "stroke") {
        const strokeCandidates = gradeCharList.filter((c) => charsMap[c] && charsMap[c].s && charsMap[c].s.length >= 3);
        const picked = shuffle(strokeCandidates).slice(0, wantCount);
        picked.forEach((ch) => {
          const ci = charsMap[ch];
          const maxOrd = Math.min(ci.s.length, KOREAN_ORDINALS.length);
          const targetIdx = Math.floor(Math.random() * maxOrd);
          const otherIdxs = shuffle([...Array(maxOrd).keys()].filter((i) => i !== targetIdx)).slice(0, 3);
          const optIndices = [targetIdx, ...otherIdxs].sort((a, b) => a - b);
          const ansPos = optIndices.indexOf(targetIdx);
          items.push({
            num: qNum++,
            key,
            mode: "stroke",
            hanja: ch,
            strokeData: { s: ci.s, m: ci.m },
            targetIdx,
            options: optIndices.map((idx) => ({ code: String(idx), label: KOREAN_ORDINALS[idx] })),
            answerIdx: ansPos,
            answerDisplay: `${CIRCLED_NUMS[ansPos]} ${KOREAN_ORDINALS[targetIdx]} (${targetIdx + 1}획)`,
            explain: `${ch}(${ci.hun} ${ci.eum}) 총 ${ci.s.length}획 중 ${KOREAN_ORDINALS[targetIdx]} 획`,
          });
        });
      }

      if (items.length) {
        sections.push({
          key,
          title: secSpec.title,
          mode: secSpec.mode,
          startNum,
          endNum: qNum - 1,
          items,
        });
      }
    });

    const total = qNum - 1;
    const passScore = isMini ? Math.ceil(total * 0.7) : bp.passScore;

    state.mockPaper = {
      gradeSlug: slug,
      label: bp.label,
      mode: isMini ? "mini" : "full",
      total,
      passScore,
      timeMinutes: isMini ? 15 : bp.timeMinutes,
      genNum: state.mockGenCount,
      sections,
      answers: {},
      selfGrades: {},
      graded: false,
      result: null,
    };
    return state.mockPaper;
  }

  function gradeMockExamPaper() {
    const paper = state.mockPaper;
    if (!paper) return;
    let totalCorrect = 0;
    const bySection = [];

    paper.sections.forEach((sec) => {
      let secCorrect = 0;
      sec.items.forEach((it) => {
        let ok = false;
        if (it.mode === "text") {
          const val = normalizeMockAnswer(paper.answers[it.num]);
          ok = Boolean(val) && it.accepted.includes(val);
        } else if (it.mode === "writing") {
          const typed = normalizeMockAnswer(paper.answers[it.num]);
          if (typed) {
            ok = typed === normalizeMockAnswer(it.word);
          } else {
            ok = paper.selfGrades[it.num] === "ok";
          }
        } else {
          const sel = paper.answers[it.num];
          ok = sel !== undefined && Number(sel) === it.answerIdx;
        }
        it.isCorrect = ok;
        if (ok) {
          secCorrect += 1;
          totalCorrect += 1;
        }
      });
      bySection.push({ title: sec.title.split(" ")[0], correct: secCorrect, total: sec.items.length });
    });

    const pct = paper.total ? Math.round((totalCorrect / paper.total) * 100) : 0;
    paper.graded = true;
    paper.result = {
      score: totalCorrect,
      total: paper.total,
      pct,
      passed: totalCorrect >= paper.passScore,
      bySection,
    };
  }

  function buildMockPrintSheet() {
    const paper = state.mockPaper;
    if (!paper) return;
    const bank = window.MOCK_BANK_EOMUN;

    const secBlocks = paper.sections.map((sec) => {
      const qHtml = sec.items.map((it) => {
        if (it.key === "reading") {
          return `<div class="print-exam-q"><strong>[${it.num}]</strong> ${formatSentenceHanjaMark(it.sentence, it.word)} ( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>`;
        }
        if (it.key === "huneum") {
          return `<div class="print-exam-q"><strong>[${it.num}]</strong> <span style="font-family:var(--font-serif);font-size:13pt;font-weight:900;">${escapeHtml(it.hanja)}</span> → ( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>`;
        }
        if (it.key === "writing") {
          return `<div class="print-exam-q"><strong>[${it.num}]</strong> ${formatSentenceKoTarget(it.sentence)} → ( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>`;
        }
        if (it.key === "stroke") {
          const svg = renderMainGlyphSvg(it.hanja, it.strokeData, { showNums: false, onlyHighlightIdx: it.targetIdx });
          const optsStr = it.options.map((o, i) => `${CIRCLED_NUMS[i]} ${escapeHtml(o.label)}`).join(" &nbsp;");
          return `
            <div class="print-exam-q">
              <strong>[${it.num}]</strong> 붉은색 표시 획은?
              <div style="display:flex;align-items:center;gap:8px;margin-top:3px;">
                <div style="width:42px;height:42px;border:1px solid #888;">${svg}</div>
                <div style="font-size:8.5pt;">${optsStr}</div>
              </div>
            </div>
          `;
        }
        if (it.key === "completion") {
          const optsStr = it.options.map((o, i) => `${CIRCLED_NUMS[i]} ${escapeHtml(o.label)}`).join(" &nbsp; ");
          return `<div class="print-exam-q"><strong>[${it.num}]</strong> <span style="font-family:var(--font-serif);font-size:11pt;font-weight:900;">${escapeHtml(it.masked)}</span> (${escapeHtml(it.desc)})<br/>${optsStr}</div>`;
        }
        if (it.key === "meaning") {
          const optsStr = it.options.map((o, i) => `${CIRCLED_NUMS[i]} ${escapeHtml(o.label)}`).join(" &nbsp; ");
          return `<div class="print-exam-q"><strong>[${it.num}]</strong> ${escapeHtml(it.meaning)}<br/>${optsStr}</div>`;
        }
        const optsStr = it.options.map((o, i) => `${CIRCLED_NUMS[i]} ${escapeHtml(o.label)}`).join(" &nbsp; ");
        return `<div class="print-exam-q"><strong>[${it.num}]</strong> <span style="font-family:var(--font-serif);font-size:11pt;font-weight:900;">${escapeHtml(it.promptChar)}</span> (${escapeHtml(it.relLabel)})<br/>${optsStr}</div>`;
      }).join("");

      return `
        <div>
          <div class="print-exam-sec-title">[問 ${sec.startNum}-${sec.endNum}] ${escapeHtml(sec.title)} (${sec.items.length}문항)</div>
          <div class="print-exam-qgrid">${qHtml}</div>
        </div>
      `;
    }).join("");

    const ansCells = paper.sections.flatMap((s) => s.items).map((it) => `
      <div class="print-exam-ans-cell"><strong>${it.num}.</strong> ${escapeHtml(it.answerDisplay)}</div>
    `).join("");

    elPrintSheet.innerHTML = `
      <section>
        <div class="print-exam-header">
          <div class="print-exam-title-row">
            <h1>한자능력검정 대비 모의시험 · ${escapeHtml(paper.label)}</h1>
            <span style="font-size:9.5pt;font-weight:700;">${paper.total}문항 / ${paper.timeMinutes}분</span>
          </div>
          <div class="print-exam-meta-row">
            <span>성명: _______________</span>
            <span>수험번호: □□□-□□-□□□□</span>
            <span>합격기준: ${paper.passScore}문항 이상 (70%)</span>
          </div>
        </div>
        ${secBlocks}
      </section>
      <section class="print-exam-ans-page">
        <div class="print-exam-header">
          <div class="print-exam-title-row">
            <h1>모의시험 정답표 · ${escapeHtml(paper.label)}</h1>
            <span style="font-size:9.5pt;">총 ${paper.total}문항 · 합격 ${paper.passScore}문항+</span>
          </div>
        </div>
        <div class="print-exam-ans-grid">${ansCells}</div>
      </section>
    `;
  }

  function renderMockExamTab() {
    const bank = window.MOCK_BANK_EOMUN;
    if (!bank) {
      elStageKicker.textContent = "기출 모의시험";
      elStageTitle.textContent = "모의시험 문제 은행을 불러오지 못했습니다.";
      elStageStats.textContent = "";
      elCardsContainer.innerHTML = "";
      return;
    }

    if (!state.mockPaper || state.mockPaper.gradeSlug !== state.mockGrade) {
      generateMockExamPaper(state.mockGrade, state.mockMode);
    }
    const paper = state.mockPaper;

    elStageKicker.textContent = `한자능력검정 대비 모의시험 · ${paper.label}`;
    elStageTitle.textContent = `${paper.label} 모의시험 (${paper.total}문항 · 합격 ${paper.passScore}점)`;
    elStageStats.textContent = "출제 비율에 맞춰 문제를 무작위로 출제합니다. ‘새 시험지 생성하기’를 누를 때마다 새로운 문제 조합이 출제됩니다.";
    if (elMarkDay) elMarkDay.classList.add("hidden");
    elPagination.classList.add("hidden");

    const gradeOptsHtml = bank.grades
      .map((g) => `<option value="${g.slug}" ${g.slug === state.mockGrade ? "selected" : ""}>${escapeHtml(g.label)} (${bank.blueprints[g.slug].total}문항)</option>`)
      .join("");

    const toolbarHtml = `
      <div class="mock-toolbar">
        <div class="mock-toolbar-grid2">
          <label class="mock-select-label">
            <span>응시 급수</span>
            <select id="mock-grade-select">${gradeOptsHtml}</select>
          </label>
          <label class="mock-select-label">
            <span>출제 분량</span>
            <select id="mock-mode-select">
              <option value="full" ${state.mockMode === "full" ? "selected" : ""}>실전 전체 (${bank.blueprints[state.mockGrade].total}문항)</option>
              <option value="mini" ${state.mockMode === "mini" ? "selected" : ""}>빠른 모의고사 (20문항)</option>
            </select>
          </label>
        </div>
        <div class="mock-attempt-pill">🎯 합격 기준: ${paper.passScore}/${paper.total}문항 (70% 이상)</div>
        <div class="mock-toolbar-grid2">
          <button id="btn-mock-grade" class="btn btn-primary">✅ 채점하기</button>
          <button id="btn-mock-print" class="btn btn-secondary">🖨️ 시험지·정답표 인쇄</button>
        </div>
        <button id="btn-mock-generate" class="btn btn-secondary mock-generate-full">🔄 새 시험지 생성하기</button>
      </div>
    `;

    let scoreHtml = "";
    if (paper.graded && paper.result) {
      const r = paper.result;
      const breakPills = r.bySection
        .map((s) => `<span class="mock-break-pill">${escapeHtml(s.title)}: ${s.correct}/${s.total}</span>`)
        .join("");
      scoreHtml = `
        <div class="mock-score-banner ${r.passed ? "passed" : "failed"}">
          <div class="mock-score-top">
            <div class="mock-score-main">채점 결과: ${r.score} / ${r.total}문항 (${r.pct}%)</div>
            <span class="mock-verdict-badge ${r.passed ? "pass" : "fail"}">${r.passed ? "🎉 합격 기준 달성 (70%+)" : "📘 불합격 (오답 복습 후 재도전!)"}</span>
          </div>
          <div class="mock-breakdown">${breakPills}</div>
        </div>
      `;
    }

    const sectionsHtml = paper.sections.map((sec) => {
      const itemsHtml = sec.items.map((it) => {
        const gradedCls = paper.graded ? (it.isCorrect ? "is-correct" : "is-wrong") : "";
        let innerHtml = "";

        if (it.mode === "text") {
          const val = escapeHtml(paper.answers[it.num] || "");
          if (it.key === "reading") {
            innerHtml = `
              <div class="mock-q-prompt">${formatSentenceHanjaMark(it.sentence, it.word)}</div>
              <input type="text" class="mock-text-input" data-mock-qid="${it.num}" value="${val}" placeholder="${escapeHtml(it.placeholder)}" ${paper.graded ? "disabled" : ""} />
            `;
          } else {
            innerHtml = `
              <div class="mock-big-hanja">${escapeHtml(it.hanja)}</div>
              <input type="text" class="mock-text-input" data-mock-qid="${it.num}" value="${val}" placeholder="${escapeHtml(it.placeholder)}" ${paper.graded ? "disabled" : ""} />
            `;
          }
        } else if (it.mode === "writing") {
          const val = escapeHtml(paper.answers[it.num] || "");
          const sg = paper.selfGrades[it.num] || "";
          const c0 = bank.chars[it.word[0]];
          const c1 = bank.chars[it.word[1]];
          const writeSvgHtml = paper.graded || it.showAnswer
            ? `<div style="display:flex;gap:8px;margin-top:6px;">
                <div class="mock-stroke-tian">${renderMainGlyphSvg(it.word[0], { s: c0 ? c0.s : [], m: c0 ? c0.m : [] }, { showNums: true })}</div>
                <div class="mock-stroke-tian">${renderMainGlyphSvg(it.word[1], { s: c1 ? c1.s : [], m: c1 ? c1.m : [] }, { showNums: true })}</div>
              </div>`
            : "";
          innerHtml = `
            <div class="mock-q-prompt">${formatSentenceKoTarget(it.sentence)}</div>
            <input type="text" class="mock-text-input" data-mock-qid="${it.num}" value="${val}" placeholder="한자 직접 입력 또는 공책 쓰기 후 아래 자가채점" ${paper.graded ? "disabled" : ""} />
            <div class="mock-write-controls">
              <button type="button" class="mock-self-btn ok ${sg === "ok" ? "active" : ""}" data-self-q="${it.num}" data-self-val="ok">⭕ 공책에 맞게 씀</button>
              <button type="button" class="mock-self-btn no ${sg === "no" ? "active" : ""}" data-self-q="${it.num}" data-self-val="no">❌ 틀림</button>
              <button type="button" class="mock-self-btn" data-toggle-write-ans="${it.num}">${it.showAnswer ? "정답 숨기기" : "👀 정답 한자 보기"}</button>
            </div>
            ${writeSvgHtml}
          `;
        } else if (it.mode === "stroke") {
          const svg = renderMainGlyphSvg(it.hanja, it.strokeData, { showNums: false, onlyHighlightIdx: it.targetIdx });
          const optsHtml = it.options.map((opt, oi) => {
            const sel = paper.answers[it.num] !== undefined && Number(paper.answers[it.num]) === oi;
            let cls = sel ? "selected" : "";
            if (paper.graded) {
              if (oi === it.answerIdx) cls = "correct-ans";
              else if (sel) cls = "wrong-ans";
            }
            return `<button type="button" class="mock-choice-btn ${cls}" data-choice-q="${it.num}" data-choice-idx="${oi}" ${paper.graded ? "disabled" : ""}>${CIRCLED_NUMS[oi]} ${escapeHtml(opt.label)}</button>`;
          }).join("");
          innerHtml = `
            <div class="mock-stroke-wrap">
              <div class="mock-stroke-tian">${svg}</div>
              <div class="mock-q-prompt">짙게(붉은색) 표시한 획은 몇 번째 쓰는 획입니까?</div>
            </div>
            <div class="mock-choices-row">${optsHtml}</div>
          `;
        } else {
          let promptHtml = "";
          if (it.key === "completion") {
            promptHtml = `<div class="mock-q-prompt"><span class="mock-big-hanja" style="font-size:1.45rem;">${escapeHtml(it.masked)}</span> — ${escapeHtml(it.desc)}</div>`;
          } else if (it.key === "meaning") {
            promptHtml = `<div class="mock-q-prompt">${escapeHtml(it.meaning)}</div>`;
          } else {
            promptHtml = `<div class="mock-q-prompt"><span class="mock-big-hanja" style="font-size:1.55rem;">${escapeHtml(it.promptChar)}</span> : ${escapeHtml(it.relLabel)}</div>`;
          }
          const optsHtml = it.options.map((opt, oi) => {
            const sel = paper.answers[it.num] !== undefined && Number(paper.answers[it.num]) === oi;
            let cls = sel ? "selected" : "";
            if (paper.graded) {
              if (oi === it.answerIdx) cls = "correct-ans";
              else if (sel) cls = "wrong-ans";
            }
            return `<button type="button" class="mock-choice-btn ${cls}" data-choice-q="${it.num}" data-choice-idx="${oi}" ${paper.graded ? "disabled" : ""}>${CIRCLED_NUMS[oi]} <span style="font-family:var(--font-serif);font-size:1rem;">${escapeHtml(opt.label)}</span></button>`;
          }).join("");
          innerHtml = `${promptHtml}<div class="mock-choices-row">${optsHtml}</div>`;
        }

        const revealHtml = (paper.graded || it.showAnswer)
          ? `<div class="mock-answer-reveal"><strong class="${paper.graded ? (it.isCorrect ? "ok" : "no") : ""}">${paper.graded ? (it.isCorrect ? "✓ 정답" : "✕ 오답") + " · " : ""}정답: ${escapeHtml(it.answerDisplay)}</strong><div style="color:var(--ink-muted);margin-top:2px;">${escapeHtml(it.explain)}</div></div>`
          : "";

        return `
          <div class="mock-q-item ${gradedCls}">
            <div class="mock-q-top">
              <span class="mock-q-num">[問 ${it.num}]</span>
            </div>
            ${innerHtml}
            ${revealHtml}
          </div>
        `;
      }).join("");

      return `
        <section class="mock-section-card">
          <div class="mock-section-head">
            <h3>[問 ${sec.startNum}-${sec.endNum}] ${escapeHtml(sec.title)}</h3>
            <span class="mock-section-meta">${sec.items.length}문항</span>
          </div>
          <div class="mock-questions-grid">${itemsHtml}</div>
        </section>
      `;
    }).join("");

    elCardsContainer.innerHTML = `${toolbarHtml}${scoreHtml}${sectionsHtml}`;

    // Wire mock interactive controls cleanly
    $("mock-grade-select").addEventListener("change", (e) => {
      state.mockGrade = e.target.value;
      generateMockExamPaper(state.mockGrade, state.mockMode);
      renderMockExamTab();
    });
    $("mock-mode-select").addEventListener("change", (e) => {
      state.mockMode = e.target.value;
      generateMockExamPaper(state.mockGrade, state.mockMode);
      renderMockExamTab();
    });
    $("btn-mock-generate").addEventListener("click", () => {
      generateMockExamPaper(state.mockGrade, state.mockMode);
      renderMockExamTab();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("btn-mock-grade").addEventListener("click", () => {
      gradeMockExamPaper();
      renderMockExamTab();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("btn-mock-print").addEventListener("click", () => {
      runWithRewardedAd("모의고사 인쇄", () => {
        buildMockPrintSheet();
        setTimeout(() => window.print(), 80);
      });
    });

    elCardsContainer.querySelectorAll("[data-mock-qid]").forEach((inp) => {
      inp.addEventListener("input", () => {
        paper.answers[Number(inp.dataset.mockQid)] = inp.value;
      });
    });
    elCardsContainer.querySelectorAll("[data-choice-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = Number(btn.dataset.choiceQ);
        paper.answers[qid] = Number(btn.dataset.choiceIdx);
        const parent = btn.closest(".mock-choices-row");
        parent.querySelectorAll(".mock-choice-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });
    elCardsContainer.querySelectorAll("[data-self-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = Number(btn.dataset.selfQ);
        paper.selfGrades[qid] = btn.dataset.selfVal;
        const parent = btn.closest(".mock-write-controls");
        parent.querySelectorAll("[data-self-q]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
    elCardsContainer.querySelectorAll("[data-toggle-write-ans]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = Number(btn.dataset.toggleWriteAns);
        const targetItem = paper.sections.flatMap((s) => s.items).find((x) => x.num === qid);
        if (targetItem) {
          targetItem.showAnswer = !targetItem.showAnswer;
          renderMockExamTab();
        }
      });
    });
  }

  // ---------------- PRINT / PDF WORKBOOK (1 CHAR PER CARD, 10 PRACTICE BOXES) ----------------
  $("btn-open-print").addEventListener("click", () => {
    if (state.tab === "mock") {
      runWithRewardedAd("모의고사 인쇄", () => {
        buildMockPrintSheet();
        setTimeout(() => window.print(), 80);
      });
      return;
    }
    const isCjm = state.tab === "cheonjamun";
    const lvlKey = isCjm ? "cheonjamun" : getActiveLevelKey();
    const ds = DATASETS[lvlKey];
    const maxUnits = isCjm ? 50 : (ds ? ds.meta.totalSteps : 1);
    const curIdx = isCjm ? state.cjmUnit : state.step;

    $("print-level-name").textContent = isCjm ? "천자문 1,000자 (50강)" : `${ds.meta.orgName} ${ds.meta.label}`;
    $("print-cur-day").textContent = isCjm ? `제${String(curIdx).padStart(2, "0")}강 (20자)` : `Step ${String(curIdx).padStart(2, "0")} (20자)`;
    $("print-day-from").max = maxUnits;
    $("print-day-to").max = maxUnits;
    $("print-day-from").value = curIdx;
    $("print-day-to").value = Math.min(maxUnits, curIdx + 2);
    elPrintOverlay.classList.remove("hidden");
  });

  function renderTianPracticeSvg(strokeData, ghost) {
    const grid = `<line x1="512" y1="0" x2="512" y2="1024" stroke="#d4d4d4" stroke-width="18" stroke-dasharray="36 28" />` +
      `<line x1="0" y1="512" x2="1024" y2="512" stroke="#d4d4d4" stroke-width="18" stroke-dasharray="36 28" />`;
    const paths = ghost ? (strokeData.s || []).map((d) => `<path d="${d}" fill="#dddddd" />`).join("") : "";
    return `<svg viewBox="0 0 1024 1024">${grid}${paths}</svg>`;
  }

  function buildPrintWorkbook() {
    const isCjm = state.tab === "cheonjamun";
    const lvlKey = isCjm ? "cheonjamun" : getActiveLevelKey();
    const scope = document.querySelector('input[name="print-scope"]:checked').value;
    const optCover = $("print-opt-cover").checked;
    const optFan = $("print-opt-fanning").checked;
    const optPractice = $("print-opt-practice").checked;

    const chunks = [];
    if (isCjm) {
      const ds = DATASETS.cheonjamun;
      let units = [];
      if (scope === "current-day") units = [ds.units[state.cjmUnit - 1]];
      else if (scope === "range") {
        const f = Math.max(1, Math.min(50, Number($("print-day-from").value) || 1));
        const t = Math.max(f, Math.min(50, Number($("print-day-to").value) || f));
        units = ds.units.slice(f - 1, t);
      } else units = ds.units;

      if (optCover) {
        chunks.push(`
          <section class="print-cover">
            <div>
              <div class="print-cover-seal">千字文 1000</div>
              <h1>천자문(千字文) 1,000자</h1>
              <h2>20자 암기 · 필순 학습 교재 (${units.length}개 강 · ${units.length * 20}자)</h2>
            </div>
            <div class="print-cover-meta">
              <div>출전: 위키문헌 천자문 250구 1,000자</div>
              <div>구성: 4자 구절 원문 · 한글 독음 · 훈·음 · 단계별 획순도 · 쓰기 연습</div>
            </div>
          </section>
        `);
      }

      units.forEach((u) => {
        u.verses.forEach((v) => {
          const cells = v.chars.map((c) => {
            const sd = getStrokeData(c.hanja, "cheonjamun");
            const fanHtml = optFan
              ? `<div class="print-fan-strip">${sd.s.map((_, k) => `<div class="print-fan-box">${renderFanningStepSvg(sd, k + 1)}</div>`).join("")}</div>`
              : "";
            const pracHtml = optPractice
              ? `<div class="print-practice-row" style="grid-template-columns:repeat(4,1fr);">${[true, false, false, false].map((g) => `<div class="print-practice-cell">${renderTianPracticeSvg(sd, g)}</div>`).join("")}</div>`
              : "";
            return `
              <div class="print-cjm-cell">
                <div class="print-main-tian" style="margin:0 auto 4px;">${renderMainGlyphSvg(c.hanja, sd, { showNums: true })}</div>
                <div class="print-char-huneum">${escapeHtml(c.hun)} ${escapeHtml(c.eum)}</div>
                <div style="font-size:8pt;color:#555;">부수 ${escapeHtml(c.radical)} · ${sd.s.length}획</div>
                ${fanHtml}${pracHtml}
              </div>
            `;
          }).join("");
          chunks.push(`
            <article class="print-pair-card">
              <div class="print-pair-head">
                <div><span class="print-pair-word">${escapeHtml(v.hanja4)}</span><span class="print-pair-reading">${escapeHtml(v.reading4)}</span></div>
                <div class="print-pair-meaning">${escapeHtml(v.translation)}</div>
                <div class="print-pair-seq">제${String(u.unit).padStart(2, "0")}강 · 제${String(v.verseIndex).padStart(3, "0")}구</div>
              </div>
              <div class="print-cjm-grid">${cells}</div>
            </article>
          `);
        });
      });
      elPrintSheet.innerHTML = chunks.join("");
      return;
    }

    const ds = DATASETS[lvlKey];
    const maxSteps = ds.meta.totalSteps;
    let selectedSteps = [];
    if (scope === "current-day") selectedSteps = [ds.steps[state.step - 1]];
    else if (scope === "range") {
      const f = Math.max(1, Math.min(maxSteps, Number($("print-day-from").value) || 1));
      const t = Math.max(f, Math.min(maxSteps, Number($("print-day-to").value) || f));
      selectedSteps = ds.steps.slice(f - 1, t);
    } else selectedSteps = ds.steps;

    const levelTitle = `${ds.meta.orgName} ${ds.meta.label} 한자 학습 워크북`;
    const rangeStr = selectedSteps.length === 1
      ? `Step ${String(selectedSteps[0].step).padStart(2, "0")}`
      : `Step ${String(selectedSteps[0].step).padStart(2, "0")} ~ Step ${String(selectedSteps[selectedSteps.length - 1].step).padStart(2, "0")}`;

    if (optCover) {
      const totalC = selectedSteps.reduce((acc, s) => acc + s.pairs.length, 0);
      chunks.push(`
        <section class="print-cover">
          <div>
            <div class="print-cover-seal">檢定漢字</div>
            <h1>${escapeHtml(levelTitle)}</h1>
            <h2>하루 20자 1자 집중 필순 워크북 (${rangeStr})</h2>
          </div>
          <div class="print-cover-meta">
            <div>수록 범위: ${selectedSteps.length}개 Step · 총 ${totalC}자 (한자당 10칸 쓰기 연습)</div>
            <div>출전: ${escapeHtml(ds.meta.orgName)} 배정한자 DB</div>
          </div>
        </section>
      `);
    }

    const practicePattern10 = [true, true, false, false, false, false, false, false, false, false];
    selectedSteps.forEach((st) => {
      st.pairs.forEach((pair) => {
        const ch = pair.chars[0];
        const sd = getStrokeData(ch.hanja, lvlKey);
        const hasSd = (sd.s || []).length > 0;
        const scount = hasSd ? sd.s.length : (ch.strokeCount || "-");
        const fanHtml = optFan && hasSd
          ? `<div class="print-fan-strip">${sd.s.map((_, k) => `<div class="print-fan-box">${renderFanningStepSvg(sd, k + 1)}</div>`).join("")}</div>`
          : "";
        const practiceHtml = optPractice
          ? `<div class="print-practice-row">${practicePattern10.map((g) => `<div class="print-practice-cell">${renderTianPracticeSvg(sd, g && hasSd)}</div>`).join("")}</div>`
          : "";
        const exText = (ch.examples || []).map((e) => `${e.w}(${e.r})`).join(", ");

        chunks.push(`
          <article class="print-pair-card">
            <div class="print-pair-head">
              <div><span class="print-pair-word">${escapeHtml(ch.hanja)}</span><span class="print-pair-reading">${escapeHtml(ch.hun)} ${escapeHtml(ch.eum)}</span></div>
              <div class="print-pair-meaning">부수 ${escapeHtml(ch.radical)} (${escapeHtml(ch.radicalName)}) · 총 ${scount}획${exText ? ` · 활용: ${escapeHtml(exText)}` : ""}</div>
              <div class="print-pair-seq">Step ${String(st.step).padStart(2, "0")} · #${String(pair.seq).padStart(3, "0")}</div>
            </div>
            <div class="print-char-col" style="border-right:none;padding-right:0;">
              <div class="print-char-head">
                <div class="print-main-tian">${renderMainGlyphSvg(ch.hanja, sd, { showNums: true })}</div>
                <div class="print-char-info" style="flex:1;">
                  ${fanHtml}
                </div>
              </div>
              ${practiceHtml}
            </div>
          </article>
        `);
      });
    });

    elPrintSheet.innerHTML = chunks.join("");
  }

  $("btn-execute-print").addEventListener("click", async () => {
    runWithRewardedAd("워크북 인쇄", async () => {
      if (state.tab !== "cheonjamun" && state.org) {
        await ensureExamBundle(state.org, state.gradeSlug);
      }
      buildPrintWorkbook();
      elPrintOverlay.classList.add("hidden");
      setTimeout(() => window.print(), 80);
    });
  });

  // Android Capacitor Native Bridge (Back button + AdMob Banner & Rewarded Video)
  const ADMOB_BANNER_ID = "ca-app-pub-3940256099942544/6300978111"; // Test Banner ID
  const ADMOB_REWARDED_ID = "ca-app-pub-3940256099942544/5224354917"; // Test Rewarded Video ID
  const ADMOB_IS_TESTING = true;

  let rewardedAdReady = false;
  let rewardedAdLoading = false;
  let adGateBusy = false;

  function isNativeAdMobAvailable() {
    const cap = window.Capacitor;
    return Boolean(cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.AdMob);
  }

  function showAdToast(message) {
    let toast = document.getElementById("ad-status-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ad-status-toast";
      toast.style.cssText =
        "position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:rgba(15,23,42,0.92);" +
        "color:#fff;padding:10px 18px;border-radius:9999px;font-size:13px;font-weight:600;z-index:9999;" +
        "box-shadow:0 8px 24px rgba(0,0,0,0.25);pointer-events:none;transition:opacity 0.2s;";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = "1";
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.style.opacity = "0";
    }, 2600);
  }

  async function prepareRewardedAd() {
    if (!isNativeAdMobAvailable() || rewardedAdReady || rewardedAdLoading) return false;
    rewardedAdLoading = true;
    try {
      await window.Capacitor.Plugins.AdMob.prepareRewardVideoAd({
        adId: ADMOB_REWARDED_ID,
        isTesting: ADMOB_IS_TESTING,
      });
      rewardedAdReady = true;
      return true;
    } catch {
      rewardedAdReady = false;
      return false;
    } finally {
      rewardedAdLoading = false;
    }
  }

  async function runWithRewardedAd(featureLabel, onGranted) {
    if (!isNativeAdMobAvailable()) {
      onGranted();
      return;
    }
    if (adGateBusy) return;
    adGateBusy = true;

    const AdMob = window.Capacitor.Plugins.AdMob;
    try {
      if (!rewardedAdReady) {
        showAdToast(`${featureLabel} · 동영상 광고를 불러오는 중...`);
        const loaded = await prepareRewardedAd();
        if (!loaded) {
          // 광고 로드 실패(오프라인/재고 없음) 시 학습 흐름을 막지 않고 진행
          onGranted();
          return;
        }
      }

      rewardedAdReady = false;
      const rewardItem = await AdMob.showRewardVideoAd();
      if (rewardItem && (rewardItem.amount > 0 || rewardItem.type)) {
        onGranted();
      } else {
        showAdToast("동영상 광고 시청을 완료해야 이용할 수 있습니다.");
      }
    } catch (err) {
      // 사용자가 광고를 중간에 닫은 경우와 로드 오류 구분
      const msg = String((err && err.message) || err || "");
      if (msg.toLowerCase().includes("dismiss") || msg.toLowerCase().includes("cancel")) {
        showAdToast("동영상 광고 시청을 완료해야 이용할 수 있습니다.");
      } else {
        onGranted();
      }
    } finally {
      adGateBusy = false;
      // 다음 사용을 위해 백그라운드에서 광고 미리 로드
      prepareRewardedAd();
    }
  }

  async function initAndroidNative() {
    const cap = window.Capacitor;
    if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
    const plugins = cap.Plugins || {};

    if (plugins.App && plugins.App.addListener) {
      plugins.App.addListener("backButton", () => {
        const openModalIds = ["signup-overlay", "voice-overlay", "print-overlay", "quiz-overlay"];
        for (const mid of openModalIds) {
          const el = $(mid);
          if (el && !el.classList.contains("hidden")) {
            if (mid === "quiz-overlay" || mid === "voice-overlay") VoiceEngine.stopPlayback();
            el.classList.add("hidden");
            return;
          }
        }
        if (state.user && state.org) {
          VoiceEngine.stopPlayback();
          state.org = null;
          renderAll();
          return;
        }
        if (plugins.App.exitApp) plugins.App.exitApp();
      });
    }

    if (plugins.AdMob) {
      try {
        await plugins.AdMob.initialize({ initializeForTesting: ADMOB_IS_TESTING });
        await plugins.AdMob.showBanner({
          adId: ADMOB_BANNER_ID,
          adSize: "ADAPTIVE_BANNER",
          position: "BOTTOM_CENTER",
          margin: 0,
          isTesting: ADMOB_IS_TESTING,
        });
        document.body.style.paddingBottom = "64px";
        prepareRewardedAd();
      } catch {}
    }
  }

  // Boot (starts on organization picker landing)
  VoiceEngine.init();
  renderAll();
  initAndroidNative();
})();
