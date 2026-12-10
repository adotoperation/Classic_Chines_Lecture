(() => {
  "use strict";

  const DATASETS = {
    middle: window.HANJA_MIDDLE,
    high: window.HANJA_HIGH,
    cheonjamun: window.CHEONJAMUN,
  };
  const STROKES = {
    basics: window.STROKES_BASICS || {},
    middle: window.STROKES_MIDDLE || {},
    high: window.STROKES_HIGH || {},
    cheonjamun: window.STROKES_CHEONJAMUN || {},
  };

  const STORAGE_KEY = "hanja1800_completed_v1";
  const GEMINI_KEY_STORAGE = "hanja_gemini_key_v1";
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
  const state = {
    tab: "middle", // 'basics' | 'middle' | 'high' | 'cheonjamun'
    day: 1, // 1..45 (middle/high)
    cjmUnit: 1, // 1..50 (cheonjamun)
    cjmMask: "none", // 'none' | 'hide-huneum' | 'hide-hanja'
    searchQuery: "",
    showStrokeNums: true,
    animSpeed: "normal",
    completed: new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")),
    activeAnim: new Map(),
    tracingBoxes: new Map(),
  };

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const elBody = document.body;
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

  function saveCompleted() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.completed]));
  }

  function getStrokeData(char, hint) {
    if (hint && STROKES[hint] && STROKES[hint][char]) return STROKES[hint][char];
    return STROKES.middle[char] || STROKES.high[char] || STROKES.cheonjamun[char] || STROKES.basics[char] || { s: [], m: [] };
  }

  // ---------------- VOICE ENGINE (Laomedeia + Browser Fallback) ----------------
  const VoiceEngine = {
    serverConfigured: false,
    userKey: localStorage.getItem(GEMINI_KEY_STORAGE) || "",
    cache: new Map(), // key -> Blob URL
    currentAudio: null,
    cjmPlaying: false,
    cjmCancelToken: 0,

    async checkServer() {
      if (window.location.protocol === "file:") {
        this.serverConfigured = false;
        this.updateStatusUi();
        return;
      }
      try {
        const res = await fetch("/api/tts?check=1");
        if (res.ok) {
          const data = await res.json();
          this.serverConfigured = Boolean(data.configured);
        }
      } catch {
        this.serverConfigured = false;
      }
      this.updateStatusUi();
    },

    getStatusLabel() {
      if (this.serverConfigured) return "🎙️ Laomedeia · Vercel 서버";
      if (this.userKey) return "🎙️ Laomedeia · 내 API 키";
      return "🔊 브라우저 기본 음성 (Laomedeia 키 미설정)";
    },

    updateStatusUi() {
      const lbl = this.getStatusLabel();
      const qBadge = $("quiz-voice-badge");
      if (qBadge) qBadge.textContent = lbl;
      const vDetail = $("voice-engine-detail");
      if (vDetail) vDetail.textContent = lbl;
    },

    pcmBase64ToWavBlob(base64Str, mimeType = "") {
      const bin = atob(base64Str);
      const len = bin.length;
      const pcm = new Uint8Array(len);
      for (let i = 0; i < len; i++) pcm[i] = bin.charCodeAt(i);
      const rateMatch = /rate=(\d+)/i.exec(mimeType);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;

      const wav = new ArrayBuffer(44 + len);
      const view = new DataView(wav);
      const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
      writeStr(0, "RIFF");
      view.setUint32(4, 36 + len, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, "data");
      view.setUint32(40, len, true);
      new Uint8Array(wav, 44).set(pcm);
      return new Blob([wav], { type: "audio/wav" });
    },

    async fetchLaomedeiaUrl(text, style = "single") {
      const cacheKey = `${style}:${text}`;
      if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

      if (this.serverConfigured) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, style }),
        });
        if (!res.ok) throw new Error(`Server TTS ${res.status}`);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        this.cache.set(cacheKey, url);
        return url;
      }

      if (this.userKey) {
        const instruction =
          style === "cheonjamun"
            ? `다음 한국어 천자문 한자 암기 구절을 쉼표마다 잠시 쉬며 리듬감 있고 또박또박하게 읽어주세요. 다른 말이나 설명은 붙이지 말고 본문만 읽으세요.\n\n${text}`
            : style === "dictation"
            ? `다음 한자 받아쓰기 문제를 한국어 선생님이 불러주듯 차분하고 또박또박한 발음으로 한 번만 읽어주세요. 부가 설명은 하지 마세요.\n\n${text}`
            : `다음 한국어 한자 훈과 음을 또박또박 정확하게 읽어주세요. 다른 말은 덧붙이지 마세요.\n\n${text}`;

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(this.userKey)}`;
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: instruction }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Laomedeia" } } },
            },
          }),
        });
        if (!res.ok) throw new Error(`Gemini TTS ${res.status}`);
        const data = await res.json();
        const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData && p.inlineData.data);
        if (!part) throw new Error("No audio returned");
        const mime = part.inlineData.mimeType || "audio/L16;rate=24000";
        let blob;
        if (/audio\/(L16|pcm)/i.test(mime) || !/audio\/(wav|mpeg|mp3|ogg|webm)/i.test(mime)) {
          blob = this.pcmBase64ToWavBlob(part.inlineData.data, mime);
        } else {
          const bin = atob(part.inlineData.data);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          blob = new Blob([arr], { type: mime });
        }
        const url = URL.createObjectURL(blob);
        this.cache.set(cacheKey, url);
        return url;
      }

      return null;
    },

    stopPlayback() {
      this.cjmCancelToken += 1;
      this.cjmPlaying = false;
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
        this.currentAudio = null;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      document.querySelectorAll(".cjm-verse-card.speaking").forEach((el) => el.classList.remove("speaking"));
      const btnPlay = $("btn-cjm-play-all");
      const btnStop = $("btn-cjm-stop");
      if (btnPlay) btnPlay.disabled = false;
      if (btnStop) btnStop.disabled = true;
      if (elCjmNowPlaying) elCjmNowPlaying.classList.add("hidden");
    },

    speakWithBrowser(text, rate = 1) {
      return new Promise((resolve) => {
        if (!("speechSynthesis" in window)) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = "ko-KR";
        utt.rate = rate;
        utt.onend = () => resolve();
        utt.onerror = () => resolve();
        window.speechSynthesis.speak(utt);
      });
    },

    async speak(text, style = "single", rate = 1) {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();

      if (this.serverConfigured || this.userKey) {
        try {
          const url = await this.fetchLaomedeiaUrl(text, style);
          if (url) {
            return await new Promise((resolve) => {
              const audio = new Audio(url);
              audio.playbackRate = rate;
              this.currentAudio = audio;
              audio.onended = () => {
                if (this.currentAudio === audio) this.currentAudio = null;
                resolve("laomedeia");
              };
              audio.onerror = () => {
                if (this.currentAudio === audio) this.currentAudio = null;
                this.speakWithBrowser(text, rate).then(() => resolve("browser"));
              };
              audio.play().catch(() => {
                this.speakWithBrowser(text, rate).then(() => resolve("browser"));
              });
            });
          }
        } catch (err) {
          console.warn("Laomedeia TTS fallback:", err);
        }
      }
      await this.speakWithBrowser(text, rate);
      return "browser";
    },

    prefetch(text, style = "cheonjamun") {
      if ((this.serverConfigured || this.userKey) && !this.cache.has(`${style}:${text}`)) {
        this.fetchLaomedeiaUrl(text, style).catch(() => {});
      }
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
    elMarkDay.classList.add("hidden");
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

  // ---------------- MIDDLE / HIGH 2-CHAR CARDS ----------------
  function renderCharPanelHtml(chObj, levelKey, boxId) {
    const strokeData = getStrokeData(chObj.hanja, levelKey);
    const totalStrokes = strokeData.s.length || chObj.strokeCount;
    const altHtml = chObj.altReadings && chObj.altReadings.length
      ? `<div class="char-alt">다음자: ${escapeHtml(chObj.altReadings.join(" · "))}</div>`
      : "";

    const exHtml = (chObj.examples || [])
      .map(
        (ex) =>
          `<button class="ex-chip" data-search="${escapeHtml(ex.w)}" title="${escapeHtml(ex.w)} 검색">${escapeHtml(ex.w)} <small>(${escapeHtml(ex.r)})</small></button>`
      )
      .join("");

    const fanSteps = [];
    for (let k = 1; k <= totalStrokes; k++) {
      fanSteps.push(
        `<div class="fan-step" data-box="${boxId}" data-step="${k}" title="${k}획까지 보기">` +
          `<span class="fan-step-num">${k}</span>` +
          renderFanningStepSvg(strokeData, k) +
        `</div>`
      );
    }

    return `
      <div class="char-panel">
        <div class="char-top">
          <div class="tian-stage-wrap">
            <div class="tian-box" id="${boxId}" data-char="${escapeHtml(chObj.hanja)}" data-level="${levelKey}">
              <div class="glyph-svg-holder">${renderMainGlyphSvg(chObj.hanja, strokeData)}</div>
            </div>
            <div class="char-controls">
              <button class="ctrl-btn btn-play" data-box="${boxId}">▶ 획순</button>
              <button class="ctrl-btn btn-trace" data-box="${boxId}">✍️ 따라쓰기</button>
              <button class="ctrl-btn btn-speak-char" data-tts="${escapeHtml(chObj.hun + " " + chObj.eum)}" title="훈·음 듣기">🔊</button>
            </div>
            <div class="trace-status"></div>
          </div>

          <div class="char-info">
            <div class="huneum-row">
              <span class="char-hun">${escapeHtml(chObj.hun)}</span>
              <span class="char-eum">${escapeHtml(chObj.eum)}</span>
            </div>
            ${altHtml}
            <div class="char-meta">
              <span>부수 <strong>${escapeHtml(chObj.radical)}</strong> (${escapeHtml(chObj.radicalName || chObj.radical)})</span>
              <span>총 <strong>${totalStrokes}획</strong></span>
            </div>
            ${exHtml ? `<div class="char-examples"><span class="ex-label">활용어</span>${exHtml}</div>` : ""}
          </div>
        </div>

        <div class="fanning-section">
          <div class="fanning-title">
            <span>단계별 획순도 (먹색: 이전 획 · 주홍: 현재 획)</span>
            <span>총 ${totalStrokes}획</span>
          </div>
          <div class="fanning-strip">${fanSteps.join("")}</div>
        </div>
      </div>
    `;
  }

  function renderPairCardHtml(pair, levelKey, dayNum) {
    const isDone = state.completed.has(pair.id);
    const levelLabel = levelKey === "middle" ? "중등" : "고등";
    const typeBadge =
      pair.pairType === "word"
        ? `<span class="badge badge-word">한자어쌍</span>`
        : `<span class="badge badge-theme">${escapeHtml(pair.themeLabel || "연관쌍")}</span>`;

    const box1 = nextUid("box");
    const box2 = nextUid("box");

    return `
      <article class="pair-card ${isDone ? "done" : ""}" data-pair-id="${pair.id}">
        <header class="pair-card-header">
          <div class="pair-header-left">
            <div class="pair-word-group">
              <span class="pair-hanja">${escapeHtml(pair.word)}</span>
              <span class="pair-reading">${escapeHtml(pair.reading)}</span>
            </div>
            <div class="pair-badges">
              <span class="badge">${levelLabel} Day ${String(dayNum).padStart(2, "0")} · #${String(pair.seq).padStart(3, "0")}</span>
              ${typeBadge}
            </div>
          </div>
          <div class="pair-meaning">${escapeHtml(pair.meaning)}</div>
          <button class="btn-done ${isDone ? "checked" : ""}" data-toggle-done="${pair.id}">
            ${isDone ? "✓ 학습 완료" : "완료 체크"}
          </button>
        </header>
        <div class="char-grid">
          ${renderCharPanelHtml(pair.chars[0], levelKey, box1)}
          ${renderCharPanelHtml(pair.chars[1], levelKey, box2)}
        </div>
      </article>
    `;
  }

  // ---------------- CHEONJAMUN TAB (20 CHARS / UNIT) ----------------
  function renderCheonjamunVerseHtml(verse) {
    const maskHanja = state.cjmMask === "hide-hanja";
    const maskHuneum = state.cjmMask === "hide-huneum";
    const verseSpeech = verse.chars.map((c) => c.ttsText).join(", ");

    const tilesHtml = verse.chars
      .map((ch) => {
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
          <div class="cjm-char-tile">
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

  async function playCheonjamun20Sequence() {
    const unitObj = DATASETS.cheonjamun.units[state.cjmUnit - 1];
    if (!unitObj) return;

    VoiceEngine.stopPlayback();
    VoiceEngine.cjmPlaying = true;
    const myToken = VoiceEngine.cjmCancelToken;
    const rate = Number($("select-cjm-rate").value) || 1;
    const btnPlay = $("btn-cjm-play-all");
    const btnStop = $("btn-cjm-stop");
    btnPlay.disabled = true;
    btnStop.disabled = false;

    const verses = unitObj.verses;
    do {
      for (let i = 0; i < verses.length; i++) {
        if (myToken !== VoiceEngine.cjmCancelToken) return;
        const v = verses[i];
        const speechText = v.chars.map((c) => c.ttsText).join(", ");
        const nextV = verses[i + 1];
        if (nextV) {
          VoiceEngine.prefetch(nextV.chars.map((c) => c.ttsText).join(", "), "cheonjamun");
        }

        document.querySelectorAll(".cjm-verse-card.speaking").forEach((el) => el.classList.remove("speaking"));
        const card = document.querySelector(`.cjm-verse-card[data-verse-idx="${v.verseIndex}"]`);
        if (card) card.classList.add("speaking");

        elCjmNowPlaying.textContent = `🔊 재생 중 (${i + 1}/5): ${v.hanja4} — ${v.chars.map((c) => c.ttsText).join(" · ")}`;
        elCjmNowPlaying.classList.remove("hidden");

        await VoiceEngine.speak(speechText, "cheonjamun", rate);
        if (myToken !== VoiceEngine.cjmCancelToken) return;
      }
    } while ($("toggle-cjm-loop").checked && myToken === VoiceEngine.cjmCancelToken);

    if (myToken === VoiceEngine.cjmCancelToken) {
      VoiceEngine.stopPlayback();
    }
  }

  // ---------------- SIDEBAR & STAGE RENDER ----------------
  function updateSidebarAndProgress() {
    if (state.tab === "basics") {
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

    const ds = DATASETS[state.tab];
    const totalPairs = ds.meta.totalPairs;
    let doneCount = 0;
    const dayButtons = ds.days.map((d) => {
      const dayDone = d.pairs.filter((p) => state.completed.has(p.id)).length;
      doneCount += dayDone;
      const isActive = !state.searchQuery && state.day === d.day;
      const isComplete = dayDone === d.pairs.length;
      return `
        <button class="day-item ${isActive ? "active" : ""}" data-day="${d.day}">
          <div class="day-item-main">
            <div class="day-item-num">Day ${String(d.day).padStart(2, "0")}</div>
            <div class="day-item-preview">${escapeHtml(d.title)}</div>
          </div>
          <span class="day-item-badge ${isComplete ? "complete" : ""}">${dayDone}/${d.pairs.length}</span>
        </button>
      `;
    });

    elDayList.innerHTML = dayButtons.join("");
    const pct = Math.round((doneCount / totalPairs) * 100);
    elProgressLabel.textContent = state.tab === "middle" ? "중등 학습 진도" : "고등 학습 진도";
    elProgressNums.textContent = `${doneCount} / ${totalPairs}쌍 (${pct}%)`;
    elProgressFill.style.width = `${pct}%`;
    elSidebarCaption.textContent = "45일 커리큘럼 (하루 10쌍 · 20자)";
  }

  function renderSearchResults(q) {
    const qLower = q.toLowerCase();
    const pairMatches = [];
    ["middle", "high"].forEach((lvl) => {
      DATASETS[lvl].days.forEach((d) => {
        d.pairs.forEach((p) => {
          const hay = [
            p.word, p.reading, p.meaning,
            ...p.chars.flatMap((c) => [c.hanja, c.hun, c.eum, ...(c.altReadings || []), ...(c.examples || []).flatMap((e) => [e.w, e.r])]),
          ].join(" ").toLowerCase();
          if (hay.includes(qLower)) pairMatches.push({ kind: "pair", pair: p, level: lvl, day: d.day });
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
    elStageKicker.textContent = "통합 검색 (중등·고등 1,800자 + 천자문 1,000자)";
    elStageTitle.textContent = `“${q}” 검색 결과 (${total}건)`;
    elStageStats.textContent = `기초 한자 1,800자 ${pairMatches.length}쌍 · 천자문 ${cjmMatches.length}구절이 검색되었습니다.`;
    elMarkDay.classList.add("hidden");
    elPagination.classList.add("hidden");
    elCjmAudioBar.classList.add("hidden");

    if (!total) {
      elCardsContainer.innerHTML = `<div class="pair-card" style="padding:36px;text-align:center;color:var(--ink-muted)">일치하는 한자나 구절이 없습니다.</div>`;
      return;
    }

    const htmlParts = [];
    pairMatches.slice(0, 25).forEach((m) => htmlParts.push(renderPairCardHtml(m.pair, m.level, m.day)));
    cjmMatches.slice(0, 15).forEach((m) => htmlParts.push(renderCheonjamunVerseHtml(m.verse)));
    elCardsContainer.innerHTML = htmlParts.join("");
  }

  function renderMainStage() {
    state.activeAnim.forEach((cancel) => cancel());
    state.activeAnim.clear();
    state.tracingBoxes.clear();
    VoiceEngine.stopPlayback();

    const q = state.searchQuery.trim();
    if (q) {
      renderSearchResults(q);
      return;
    }

    if (state.tab === "basics") {
      elCjmAudioBar.classList.add("hidden");
      renderBasicsTab();
      return;
    }

    if (state.tab === "cheonjamun") {
      elCjmAudioBar.classList.remove("hidden");
      elMarkDay.classList.remove("hidden");
      elPagination.classList.remove("hidden");

      const ds = DATASETS.cheonjamun;
      const unitObj = ds.units[state.cjmUnit - 1];
      const key = `cjm-unit-${unitObj.unit}`;
      const isDone = state.completed.has(key);

      elStageKicker.textContent = `천자문 1,000자 · 제${String(unitObj.unit).padStart(2, "0")}강 (20자 암기)`;
      elStageTitle.textContent = unitObj.title;
      elStageStats.textContent = `제${unitObj.verses[0].verseIndex}구 ~ 제${unitObj.verses[4].verseIndex}구 · 20자를 한 번에 듣고 암기하세요.`;
      elMarkDay.textContent = isDone ? "이 강 암기 완료 해제" : "이 강 암기 완료";

      elCardsContainer.innerHTML = unitObj.verses.map((v) => renderCheonjamunVerseHtml(v)).join("");
      elPaginationInfo.textContent = `제${String(state.cjmUnit).padStart(2, "0")}강 / ${ds.meta.totalUnits}강`;
      elPrevDay.textContent = "← 이전 강";
      elNextDay.textContent = "다음 강 →";
      elPrevDay.disabled = state.cjmUnit <= 1;
      elNextDay.disabled = state.cjmUnit >= ds.meta.totalUnits;
      return;
    }

    // Middle or High
    elCjmAudioBar.classList.add("hidden");
    elMarkDay.classList.remove("hidden");
    elPagination.classList.remove("hidden");

    const ds = DATASETS[state.tab];
    const dayObj = ds.days[state.day - 1];
    const levelName = state.tab === "middle" ? "중등기초 900자" : "고등기초 900자";
    const wordCnt = dayObj.pairs.filter((p) => p.pairType === "word").length;
    const themeCnt = dayObj.pairs.length - wordCnt;

    elStageKicker.textContent = `${levelName} · Day ${String(dayObj.day).padStart(2, "0")}`;
    elStageTitle.textContent = dayObj.title;
    elStageStats.textContent = `오늘의 학습: ${dayObj.pairs.length}쌍 (20자) · 한자어쌍 ${wordCnt}개${themeCnt ? ` · 연관쌍 ${themeCnt}개` : ""}`;

    const allDone = dayObj.pairs.every((p) => state.completed.has(p.id));
    elMarkDay.textContent = allDone ? "이 단원 완료 해제" : "이 단원 모두 완료";
    elCardsContainer.innerHTML = dayObj.pairs.map((p) => renderPairCardHtml(p, state.tab, dayObj.day)).join("");
    elPaginationInfo.textContent = `Day ${String(state.day).padStart(2, "0")} / ${ds.meta.totalDays}`;
    elPrevDay.textContent = "← 이전 단원";
    elNextDay.textContent = "다음 단원 →";
    elPrevDay.disabled = state.day <= 1;
    elNextDay.disabled = state.day >= ds.meta.totalDays;
  }

  function renderAll() {
    elBody.className = `tab-${state.tab}`;
    document.querySelectorAll(".level-tab").forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    updateSidebarAndProgress();
    renderMainStage();
  }

  // ---------------- HEADER & NAV EVENTS ----------------
  document.querySelectorAll(".level-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTab = btn.dataset.tab;
      if (state.tab !== nextTab || state.searchQuery) {
        state.tab = nextTab;
        state.searchQuery = "";
        elSearchInput.value = "";
        elSearchClear.classList.add("hidden");
        renderAll();
      }
    });
  });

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
    if (btn.dataset.day) state.day = Number(btn.dataset.day);
    if (btn.dataset.unit) state.cjmUnit = Number(btn.dataset.unit);
    elDayList.classList.remove("open");
    elMobileDaysBtn.setAttribute("aria-expanded", "false");
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  elMobileDaysBtn.addEventListener("click", () => {
    const open = elDayList.classList.toggle("open");
    elMobileDaysBtn.setAttribute("aria-expanded", String(open));
  });

  elPrevDay.addEventListener("click", () => {
    if (state.tab === "cheonjamun" && state.cjmUnit > 1) {
      state.cjmUnit -= 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if ((state.tab === "middle" || state.tab === "high") && state.day > 1) {
      state.day -= 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  elNextDay.addEventListener("click", () => {
    if (state.tab === "cheonjamun" && state.cjmUnit < 50) {
      state.cjmUnit += 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if ((state.tab === "middle" || state.tab === "high") && state.day < 45) {
      state.day += 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  elMarkDay.addEventListener("click", () => {
    if (state.tab === "cheonjamun") {
      const key = `cjm-unit-${state.cjmUnit}`;
      if (state.completed.has(key)) state.completed.delete(key);
      else state.completed.add(key);
      saveCompleted();
      renderAll();
      return;
    }
    const dayObj = DATASETS[state.tab].days[state.day - 1];
    const allDone = dayObj.pairs.every((p) => state.completed.has(p.id));
    dayObj.pairs.forEach((p) => {
      if (allDone) state.completed.delete(p.id);
      else state.completed.add(p.id);
    });
    saveCompleted();
    renderAll();
  });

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

  // Cheonjamun audio bar controls
  $("btn-cjm-play-all").addEventListener("click", playCheonjamun20Sequence);
  $("btn-cjm-stop").addEventListener("click", () => VoiceEngine.stopPlayback());

  document.querySelectorAll(".mask-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cjmMask = btn.dataset.mask;
      document.querySelectorAll(".mask-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderMainStage();
    });
  });

  $("btn-cjm-dictation").addEventListener("click", () => {
    openQuizModal("dictation", "day");
  });

  // Delegated card stage events
  elCardsContainer.addEventListener("click", (e) => {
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
      const rate = Number($("select-cjm-rate").value) || 1;
      VoiceEngine.speak(speakVerseBtn.dataset.tts, "cheonjamun", rate);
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
      $(btn.dataset.close).classList.add("hidden");
    });
  });

  // ---------------- VOICE SETTINGS MODAL ----------------
  $("btn-open-voice").addEventListener("click", () => {
    $("input-gemini-key").value = VoiceEngine.userKey || "";
    $("voice-test-msg").textContent = "";
    VoiceEngine.updateStatusUi();
    elVoiceOverlay.classList.remove("hidden");
  });

  $("btn-save-key").addEventListener("click", () => {
    const val = $("input-gemini-key").value.trim();
    VoiceEngine.userKey = val;
    if (val) localStorage.setItem(GEMINI_KEY_STORAGE, val);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
    VoiceEngine.cache.clear();
    VoiceEngine.updateStatusUi();
    $("voice-test-msg").textContent = val ? "저장되었습니다." : "키가 삭제되었습니다.";
  });

  $("btn-clear-key").addEventListener("click", () => {
    $("input-gemini-key").value = "";
    VoiceEngine.userKey = "";
    localStorage.removeItem(GEMINI_KEY_STORAGE);
    VoiceEngine.cache.clear();
    VoiceEngine.updateStatusUi();
    $("voice-test-msg").textContent = "키가 삭제되었습니다.";
  });

  $("btn-test-voice").addEventListener("click", async () => {
    const tmp = $("input-gemini-key").value.trim();
    if (tmp && tmp !== VoiceEngine.userKey) {
      VoiceEngine.userKey = tmp;
      localStorage.setItem(GEMINI_KEY_STORAGE, tmp);
      VoiceEngine.cache.clear();
      VoiceEngine.updateStatusUi();
    }
    $("voice-test-msg").textContent = "재생 중...";
    const used = await VoiceEngine.speak("하늘 천, 땅 지", "cheonjamun", 1);
    $("voice-test-msg").textContent = used === "laomedeia" ? "✓ Laomedeia 재생 완료" : "✓ 브라우저 음성으로 재생됨";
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
    const activeLvl = state.tab === "cheonjamun" ? "cheonjamun" : state.tab === "high" ? "high" : "middle";
    if (scope === "day") {
      if (activeLvl === "cheonjamun") {
        const u = DATASETS.cheonjamun.units[state.cjmUnit - 1];
        return { kind: "cjm", verses: u.verses, chars: u.verses.flatMap((v) => v.chars.map((c) => ({ ...c, level: "cheonjamun", context: `${v.hanja4}(${v.reading4})` }))) };
      }
      const d = DATASETS[activeLvl].days[state.day - 1];
      return {
        kind: "pairs",
        level: activeLvl,
        pairs: d.pairs,
        chars: d.pairs.flatMap((p) => p.chars.map((c) => ({ ...c, level: activeLvl, context: `${p.word}(${p.reading}) — ${p.meaning}` }))),
      };
    }
    if (scope === "cheonjamun") {
      const verses = DATASETS.cheonjamun.units.flatMap((u) => u.verses);
      return { kind: "cjm", verses, chars: verses.flatMap((v) => v.chars.map((c) => ({ ...c, level: "cheonjamun", context: `${v.hanja4}(${v.reading4})` }))) };
    }
    const pairs = DATASETS[scope].days.flatMap((d) => d.pairs);
    return {
      kind: "pairs",
      level: scope,
      pairs,
      chars: pairs.flatMap((p) => p.chars.map((c) => ({ ...c, level: scope, context: `${p.word}(${p.reading}) — ${p.meaning}` }))),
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

    const allLevelPairs = DATASETS[pool.level].days.flatMap((d) => d.pairs);
    const allLevelChars = allLevelPairs.flatMap((p) => p.chars);
    const chosenPairs = shuffle(pool.pairs).slice(0, 10);
    return chosenPairs.map((pair) => {
      let type = qtype;
      if (type === "mixed") {
        const types = ["pair-to-meaning", "char-to-huneum", "meaning-to-pair"];
        type = types[Math.floor(Math.random() * types.length)];
      }
      if (type === "char-to-huneum") {
        const ch = pair.chars[Math.floor(Math.random() * 2)];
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
          sub: `부수 ${ch.radical} · ${ch.strokeCount}획`,
          options: shuffle([correct, ...dists]),
          answer: correct,
          explain: `${ch.hanja} (${ch.hun} ${ch.eum}) — 단어: ${pair.word}(${pair.reading})`,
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
          kind: "뜻 → 2자 한자",
          prompt: pair.meaning,
          isText: true,
          sub: "알맞은 2자 한자 조합을 고르세요.",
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
        kind: "2자 한자 → 음·뜻",
        prompt: pair.word,
        isText: false,
        sub: `${pair.chars[0].hanja} + ${pair.chars[1].hanja}`,
        options: shuffle([correct, ...dists]),
        answer: correct,
        explain: `${pair.chars[0].hanja}(${pair.chars[0].hun} ${pair.chars[0].eum}) + ${pair.chars[1].hanja}(${pair.chars[1].hun} ${pair.chars[1].eum})`,
      };
    });
  }

  function renderChoiceQuestion() {
    if (!quizState) return;
    if (quizState.idx >= quizState.questions.length) {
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

  // Notebook Dictation Mode (Laomedeia 음성 듣고 공책에 쓰기)
  function buildDictationItems(scope, promptType) {
    const pool = getPoolByScope(scope);
    if (promptType === "pair-word" && pool.kind === "pairs") {
      return shuffle(pool.pairs)
        .slice(0, 10)
        .map((p) => ({
          kind: "pair",
          speech: `${p.reading}. ${p.meaning}`,
          hint: `음: ${p.reading} (${p.chars[0].hun} ${p.chars[0].eum} + ${p.chars[1].hun} ${p.chars[1].eum})`,
          pair: p,
          level: pool.level,
        }));
    }
    return shuffle(pool.chars)
      .slice(0, 10)
      .map((ch) => ({
        kind: "char",
        speech: promptType === "hun-only" ? ch.hun : `${ch.hun} ${ch.eum}`,
        hint: `음(소리): ${ch.eum} · 부수 ${ch.radical} (${ch.strokeCount}획)`,
        char: ch,
        level: ch.level,
      }));
  }

  function renderDictationQuestion() {
    if (!dictState) return;
    if (dictState.idx >= dictState.items.length) {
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
        const b1 = nextUid("dbox");
        const b2 = nextUid("dbox");
        const sd1 = getStrokeData(p.chars[0].hanja, item.level);
        const sd2 = getStrokeData(p.chars[1].hanja, item.level);
        answerHtml = `
          <div class="dict-answer-card">
            <div class="pair-word-group">
              <span class="pair-hanja">${escapeHtml(p.word)}</span>
              <span class="pair-reading">${escapeHtml(p.reading)}</span>
            </div>
            <div>${escapeHtml(p.meaning)}</div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;">
              <div class="tian-stage-wrap">
                <div class="tian-box tian-sm" id="${b1}" data-char="${p.chars[0].hanja}" data-level="${item.level}">
                  <div class="glyph-svg-holder">${renderMainGlyphSvg(p.chars[0].hanja, sd1)}</div>
                </div>
                <button class="ctrl-btn btn-play-dict" data-box="${b1}">▶ ${escapeHtml(p.chars[0].hun)} ${escapeHtml(p.chars[0].eum)}</button>
              </div>
              <div class="tian-stage-wrap">
                <div class="tian-box tian-sm" id="${b2}" data-char="${p.chars[1].hanja}" data-level="${item.level}">
                  <div class="glyph-svg-holder">${renderMainGlyphSvg(p.chars[1].hanja, sd2)}</div>
                </div>
                <button class="ctrl-btn btn-play-dict" data-box="${b2}">▶ ${escapeHtml(p.chars[1].hun)} ${escapeHtml(p.chars[1].eum)}</button>
              </div>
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
        const fanHtml = sd.s
          .map(
            (_, k) =>
              `<div class="fan-step" data-box="${boxId}" data-step="${k + 1}">` +
                `<span class="fan-step-num">${k + 1}</span>` +
                renderFanningStepSvg(sd, k + 1) +
              `</div>`
          )
          .join("");
        answerHtml = `
          <div class="dict-answer-card">
            <div class="tian-stage-wrap">
              <div class="tian-box" id="${boxId}" data-char="${escapeHtml(c.hanja)}" data-level="${item.level}">
                <div class="glyph-svg-holder">${renderMainGlyphSvg(c.hanja, sd)}</div>
              </div>
              <button class="ctrl-btn btn-play-dict" data-box="${boxId}">▶ 획순 재생</button>
            </div>
            <div>
              <strong style="font-size:1.15rem;">${escapeHtml(c.hun)} <span style="color:var(--accent)">${escapeHtml(c.eum)}</span></strong>
              <span style="margin-left:8px;color:var(--ink-muted);font-size:0.86rem;">부수 ${escapeHtml(c.radical)} · 총 ${sd.s.length}획</span>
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
    quizMode = mode;
    document.querySelectorAll(".qmode-tab").forEach((b) => b.classList.toggle("active", b.dataset.qmode === mode));
    $("quiz-toolbar-choice").classList.toggle("hidden", mode !== "choice");
    $("quiz-toolbar-dictation").classList.toggle("hidden", mode !== "dictation");
    if (defaultScope) {
      $("quiz-scope").value = defaultScope;
      $("dict-scope").value = defaultScope;
    }
    if (mode === "choice") startNewChoiceQuiz();
    else startNewDictation();
  }

  function openQuizModal(mode = "choice", scope = null) {
    VoiceEngine.updateStatusUi();
    elQuizOverlay.classList.remove("hidden");
    const fallbackScope = scope || (state.tab === "basics" ? "middle" : "day");
    setQuizMode(mode, fallbackScope);
  }

  $("btn-open-quiz").addEventListener("click", () => openQuizModal("choice"));
  document.querySelectorAll(".qmode-tab").forEach((btn) => {
    btn.addEventListener("click", () => setQuizMode(btn.dataset.qmode));
  });
  $("btn-start-quiz").addEventListener("click", startNewChoiceQuiz);
  $("btn-start-dictation").addEventListener("click", startNewDictation);

  // ---------------- PRINT / PDF WORKBOOK ----------------
  $("btn-open-print").addEventListener("click", () => {
    const isCjm = state.tab === "cheonjamun";
    const lvlKey = isCjm ? "cheonjamun" : state.tab === "high" ? "high" : "middle";
    const maxUnits = isCjm ? 50 : 45;
    const curIdx = isCjm ? state.cjmUnit : state.day;

    $("print-level-name").textContent = isCjm ? "천자문 1,000자 (50강)" : lvlKey === "high" ? "고등기초 900자" : "중등기초 900자";
    $("print-cur-day").textContent = isCjm ? `제${String(curIdx).padStart(2, "0")}강 (20자)` : `Day ${String(curIdx).padStart(2, "0")} (10쌍)`;
    $("print-day-from").max = maxUnits;
    $("print-day-to").max = maxUnits;
    $("print-day-from").value = curIdx;
    $("print-day-to").value = Math.min(maxUnits, curIdx + 4);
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
    const lvlKey = isCjm ? "cheonjamun" : state.tab === "high" ? "high" : "middle";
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
    let selectedDays = [];
    if (scope === "current-day") selectedDays = [ds.days[state.day - 1]];
    else if (scope === "range") {
      const f = Math.max(1, Math.min(45, Number($("print-day-from").value) || 1));
      const t = Math.max(f, Math.min(45, Number($("print-day-to").value) || f));
      selectedDays = ds.days.slice(f - 1, t);
    } else selectedDays = ds.days;

    const levelTitle = lvlKey === "middle" ? "중학교 기초 한자 900자" : "고등학교 기초 한자 900자";
    const rangeStr = selectedDays.length === 1
      ? `Day ${String(selectedDays[0].day).padStart(2, "0")}`
      : `Day ${String(selectedDays[0].day).padStart(2, "0")} ~ Day ${String(selectedDays[selectedDays.length - 1].day).padStart(2, "0")}`;

    if (optCover) {
      chunks.push(`
        <section class="print-cover">
          <div>
            <div class="print-cover-seal">基礎漢字 1800</div>
            <h1>${levelTitle}</h1>
            <h2>2자 조합 필순 학습 교재 (${rangeStr})</h2>
          </div>
          <div class="print-cover-meta">
            <div>수록 범위: ${selectedDays.length}개 단원 · 총 ${selectedDays.length * 10}쌍 (${selectedDays.length * 20}자)</div>
            <div>출전: 대한민국 교육부 한문 교육용 기초 한자 1,800자</div>
          </div>
        </section>
      `);
    }

    selectedDays.forEach((d) => {
      d.pairs.forEach((pair) => {
        const colsHtml = pair.chars.map((ch) => {
          const sd = getStrokeData(ch.hanja, lvlKey);
          const fanHtml = optFan
            ? `<div class="print-fan-strip">${sd.s.map((_, k) => `<div class="print-fan-box">${renderFanningStepSvg(sd, k + 1)}</div>`).join("")}</div>`
            : "";
          const practiceHtml = optPractice
            ? `<div class="print-practice-row">${[true, true, false, false, false, false].map((g) => `<div class="print-practice-cell">${renderTianPracticeSvg(sd, g)}</div>`).join("")}</div>`
            : "";
          const exText = (ch.examples || []).map((e) => `${e.w}(${e.r})`).join(", ");
          return `
            <div class="print-char-col">
              <div class="print-char-head">
                <div class="print-main-tian">${renderMainGlyphSvg(ch.hanja, sd, { showNums: true })}</div>
                <div class="print-char-info">
                  <div class="print-char-huneum">${escapeHtml(ch.hun)} ${escapeHtml(ch.eum)}</div>
                  <div>부수 ${escapeHtml(ch.radical)} (${escapeHtml(ch.radicalName)}) · 총 ${sd.s.length}획</div>
                  ${exText ? `<div>활용: ${escapeHtml(exText)}</div>` : ""}
                </div>
              </div>
              ${fanHtml}${practiceHtml}
            </div>
          `;
        }).join("");

        chunks.push(`
          <article class="print-pair-card">
            <div class="print-pair-head">
              <div><span class="print-pair-word">${escapeHtml(pair.word)}</span><span class="print-pair-reading">${escapeHtml(pair.reading)}</span></div>
              <div class="print-pair-meaning">${escapeHtml(pair.meaning)}</div>
              <div class="print-pair-seq">Day ${String(d.day).padStart(2, "0")} · #${String(pair.seq).padStart(3, "0")}</div>
            </div>
            <div class="print-char-cols">${colsHtml}</div>
          </article>
        `);
      });
    });

    elPrintSheet.innerHTML = chunks.join("");
  }

  $("btn-execute-print").addEventListener("click", () => {
    buildPrintWorkbook();
    elPrintOverlay.classList.add("hidden");
    setTimeout(() => window.print(), 80);
  });

  // Boot
  VoiceEngine.checkServer();
  renderAll();
})();
