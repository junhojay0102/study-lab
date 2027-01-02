/*! study-lab · 📖 개념·연습 공부 모드 (과학 26단원 110문항 + 국어 24세트 96문항 · 시즌 1~6)
 *  의존: study-science.js(SCIENCE_STUDY) · study-korean.js(KOREAN_STUDY) · gemini.js(StudyGemini)
 *        app.js가 노출하는 StudyLab(goHome·toast·geminiKey·geminiModel·savePref·loadPref)
 *  - 홈(#app)의 과학·국어 공부 카드에서 진입한다.
 *  - 데이터는 SC101~SC620 / KR101~KR616 코드로 고정되어 학습지·answer-plz·OMR과 공유한다.
 *    과학: 시즌 1(SC1xx 중1 6단원) · 시즌 2(SC2xx 취약 보강 5단원) · 시즌 4(SC4xx 물리) · 시즌 5(SC5xx 지구과학) · 시즌 6(SC6xx 화학·생명)
 *    국어: 시즌 1~3(KR1xx~KR3xx) · 시즌 4(KR4xx 문법 심화·추론) · 시즌 5(KR5xx 현대시·현대소설) · 시즌 6(KR6xx 고전·경제 융합)
 *  - 진행 상황(답·힌트·메모·첨삭 결과)은 localStorage에 자동 저장한다.
 */
(function () {
  "use strict";

  const KEY_SCI = "study_lab_study_science_v1";
  const KEY_KOR = "study_lab_study_korean_v1";
  const KEY_HANJA = "study_lab_hanja_v1";   /* 🀄 漢 독해 한자 — 알겠음(k)·별표(s) 항목별 타임스탬프 LWW · sync.js hanja 필드와 동기화 */
  const KEY_GEOM = "study_lab_geom_viewed_v1";   /* 📐 도형 개념 봤어요 — 카드별 {v,t} LWW(tombstone) · sync.js geom 필드와 동기화 · geom/index.html 공용 */
  const GEOM_CARD_TOTAL = 25;
  const NUM = ["①", "②", "③", "④", "⑤"];
  const ASK_CHIPS = [
    "이 개념을 더 쉽게 설명해 줘",
    "정답이 왜 이건지 풀이 과정을 알려 줘",
    "비슷한 예시 하나만 들어 줘"
  ];
  const ESSAY_ASK_CHIPS = [
    "왜 감점됐는지 알려 줘",
    "어떻게 고치면 만점이야?",
    "지문 근거 문장 찾아 줘"
  ];

  /* ── helpers ── */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function stripTags(s) { return String(s == null ? "" : s).replace(/<[^>]+>/g, ""); }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function loadJSON(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장소 차단 */ } }
  function savePref(k, v) { try { localStorage.setItem(k, String(v)); } catch { /* */ } }
  function geminiKey() { return String((window.StudyLab && window.StudyLab.geminiKey()) || "").trim(); }
  function geminiModel() { return (window.StudyLab && window.StudyLab.geminiModel()) || "gemini-3.5-flash-lite"; }
  function toast(msg) { if (window.StudyLab && window.StudyLab.toast) window.StudyLab.toast(msg); }
  function flash(msg) { toast(msg); }
  function fmtPts(n) { const v = Number(n) || 0; return Number.isInteger(v) ? String(v) : v.toFixed(1); }
  /* 문항별 변경 시각 — 다시 풀기 tombstone 이 다른 기기의 옛 답안·채점보다 항상 새도록 단조 증가시킨다. */
  function nextAt(prev) { return Math.max(Date.now(), (Number(prev) || 0) + 1); }
  function objOr(x) { return (x && typeof x === "object" && !Array.isArray(x)) ? x : {}; }

  /* ── 국어 문항 수(세트·객관식·서술형) — 시즌 1 + 시즌 2 데이터에서 자동 계산 ── */
  function korCounts() {
    const data = window.KOREAN_STUDY || {};
    const sets = Array.isArray(data.sets) ? data.sets : [];
    const qs = Array.isArray(data.questions) ? data.questions : [];
    let choice = 0, essay = 0;
    qs.forEach(function (q) { if (q && q.type === "essay") essay += 1; else choice += 1; });
    return { sets: sets.length, total: choice + essay, choice: choice, essay: essay };
  }

  /* ── 🃏 포카 조각(poca.js · 없으면 조용히 통과) ── */
  function pocaAward(code) {
    try {
      if (window.Poca && typeof window.Poca.award === "function") return window.Poca.award(code);
    } catch { /* 포카 모듈 오류가 학습을 막지 않게 */ }
    return null;
  }
  function pocaShow(res) {
    if (!res) return;
    try { if (window.Poca && typeof window.Poca.showAward === "function") window.Poca.showAward(res); } catch { /* */ }
  }
  function pocaBadgeHTML() {
    try { if (window.Poca && typeof window.Poca.studyBadgeHTML === "function") return window.Poca.studyBadgeHTML(); } catch { /* */ }
    return "";
  }

  /* ── 🔒 공부 시간 엄격 검증(2026-12-21) — 진짜 풀이 액션만 시간을 확정 적립 ──
   *  reward.js 의 StudyReward.noteStudyAction(kind, meta) 가 지금까지 모인 pending 버퍼를
   *  total_seconds·bucket_seconds 로 커밋하고 과목별 액션 카운터를 +1 한다.
   *  단순 포인터·스크롤은 reward.js 의 markActive(last_active 갱신)만 할 뿐 시간을 적립하지 않는다. */
  const ACTION_THROTTLE_MS = 15000;   // 같은 입력칸 연속 타이핑: 15초에 1회만 액션 카운터 +1
  const TEXT_NOTE_THROTTLE_MS = 5000; // 연속 타이핑 중 버퍼 커밋 주기
  const typedActionAt = {};
  const typedCommitAt = {};
  function noteStudyAction(kind, meta) {
    try {
      if (window.StudyReward && typeof window.StudyReward.noteStudyAction === "function") {
        return window.StudyReward.noteStudyAction(kind, meta);
      }
    } catch { /* */ }
    return null;
  }
  /* 서술형·메모는 포커스만으로 인정하지 않고 실제 텍스트가 바뀐 경우에만 액션으로 인정한다. */
  function noteTextChange(kind, type, key, prevVal, nextVal) {
    const nv = String(nextVal == null ? "" : nextVal).trim();
    const pv = String(prevVal == null ? "" : prevVal).trim();
    if (!nv || nv === pv) return;
    const now = Date.now();
    if (now - (typedActionAt[key] || 0) >= ACTION_THROTTLE_MS) {
      noteStudyAction(kind, { type: type, key: key, count: true });
      typedActionAt[key] = now;
      typedCommitAt[key] = now;
      return;
    }
    if (now - (typedCommitAt[key] || 0) >= TEXT_NOTE_THROTTLE_MS) {
      noteStudyAction(kind, { type: type, key: key, count: false });
      typedCommitAt[key] = now;
    }
  }

  /* ── state ── */
  const ST = {
    view: null,                 // null | "science" | "korean"
    sciIdx: 0,
    korIdx: 0,
    sci: { answers: {}, hints: {}, explains: {}, answerAt: {}, hintAt: {}, explainAt: {} },
    kor: { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {},
      choiceAt: {}, hintAt: {}, explainAt: {}, essayAt: {}, gradeAt: {}, memoAt: {}, highlightAt: {} },
    ask: null,                  // { code, loading, answer, error, questionText, model }
    korLoading: {},
    korError: {},
    korModelOpen: {},           // 서술형 모범 답안 펼침(휘발성 · 저장/동기화 안 함 → 새로고침하면 다시 숨김)
    keySeen: "",                // 마지막 렌더 시의 Gemini 키 보유 여부(키 변경 감지 → 즉시 재렌더)
    hj: { marks: {}, sub: "all", onlyStar: false }   // 🀄 독해 한자 — marks[id] = { k:{v,t}, s:{v,t} }
  };

  function loadAll() {
    const ds = loadJSON(KEY_SCI, {}) || {};
    ST.sci = { answers: ds.answers || {}, hints: ds.hints || {}, explains: ds.explains || {},
      answerAt: objOr(ds.answerAt), hintAt: objOr(ds.hintAt), explainAt: objOr(ds.explainAt) };
    const dk = loadJSON(KEY_KOR, {}) || {};
    ST.kor = {
      choice: dk.choice || {}, hints: dk.hints || {}, explains: dk.explains || {},
      essays: dk.essays || {}, grades: dk.grades || {}, memos: dk.memos || {}, highlights: dk.highlights || {},
      choiceAt: objOr(dk.choiceAt), hintAt: objOr(dk.hintAt), explainAt: objOr(dk.explainAt),
      essayAt: objOr(dk.essayAt), gradeAt: objOr(dk.gradeAt), memoAt: objOr(dk.memoAt), highlightAt: objOr(dk.highlightAt)
    };
    const dh = loadJSON(KEY_HANJA, {}) || {};
    const prevHj = ST.hj || { sub: "all", onlyStar: false };
    ST.hj = {
      marks: objOr(dh.marks),
      sub: prevHj.sub || "all",
      onlyStar: !!prevHj.onlyStar
    };
  }
  function saveHj() {
    saveJSON(KEY_HANJA, { v: 1, marks: ST.hj.marks, updatedAt: Date.now() });
  }

  /* ── ✍️ 입력 보호(2026-12-20) ──
   * 서술형·문단 메모 textarea 를 타이핑(한글 조합 포함)하는 동안에는 #app 을 통째로 다시 그리지 않는다.
   * (동기화 progresssync:applied · AI 첨삭 완료 · 키 변경 등이 텍스트를 입력 중인 textarea DOM 을
   *  지워 버리면 조합 중이던 한글이 씹히고 포커스·스크롤·접어 둔 지문이 초기화되던 버그) */
  const EDIT = { composing: false, pendingSync: false, softTimer: null, blurAt: 0 };
  let korSaveTimer = null;

  function isTextEditingEl(el) {
    if (!el) return false;
    const tag = String(el.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      const type = String(el.getAttribute("type") || "text").toLowerCase();
      return ["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image", "hidden"].indexOf(type) < 0;
    }
    return el.isContentEditable === true;
  }
  function appEditingEl() {
    const ae = document.activeElement;
    const app = document.getElementById("app");
    if (ae && app && app.contains(ae) && isTextEditingEl(ae)) return ae;
    return null;
  }
  /* AI 질문 모달(#modal-root)의 입력칸에 타이핑 중인지 — 모달에 한글을 치는 중에 동기화 반영이
   * #app 을 다시 그려도 입력·스크롤이 끊기지 않게 isEditingOrComposing() 에 함께 반영한다. */
  function modalEditingEl() {
    const ae = document.activeElement;
    const mr = document.getElementById("modal-root");
    if (ae && mr && mr.contains(ae) && isTextEditingEl(ae)) return ae;
    return null;
  }
  function isEditingOrComposing() {
    return EDIT.composing || !!appEditingEl() || !!modalEditingEl();
  }

  function saveSci() { saveJSON(KEY_SCI, ST.sci); }
  /* 입력 이벤트마다 localStorage 를 동기로 쓰지 않고 300ms 묶음 저장(조합 중이면 조합이 끝날 때까지 미룸).
   * 입력 핸들러는 글자 수만 갱신하고, 저장은 compositionend·blur·pagehide·hidden 에서 바로 플러시한다. */
  function saveKor() {
    if (korSaveTimer) { clearTimeout(korSaveTimer); korSaveTimer = null; }
    saveJSON(KEY_KOR, ST.kor);
  }
  function scheduleKorSave() {
    if (korSaveTimer) clearTimeout(korSaveTimer);
    korSaveTimer = setTimeout(function () {
      korSaveTimer = null;
      if (EDIT.composing) { scheduleKorSave(); return; }
      saveJSON(KEY_KOR, ST.kor);
    }, 300);
  }
  function flushKorSave() {
    if (korSaveTimer) { clearTimeout(korSaveTimer); korSaveTimer = null; }
    saveJSON(KEY_KOR, ST.kor);
  }
  loadAll();

  /* ── data lookup ── */
  function sciData() { return window.SCIENCE_STUDY; }
  function korData() { return window.KOREAN_STUDY; }
  function findSciQuestion(code) {
    const units = sciData().units;
    for (let i = 0; i < units.length; i++) {
      const q = units[i].questions.find((x) => x.code === code);
      if (q) return { q, unit: units[i], unitIdx: i };
    }
    return null;
  }
  function findKorQuestion(code) {
    const sets = korData().sets;
    for (let i = 0; i < sets.length; i++) {
      const q = sets[i].questions.find((x) => x.code === code);
      if (q) return { q, set: sets[i], setIdx: i };
    }
    return null;
  }

  /* ── progress (홈 카드용) ── */
  function progressOf(subject) {
    if (subject === "science") {
      const all = sciData().questions;
      let answered = 0, correct = 0;
      all.forEach((q) => {
        const a = ST.sci.answers[q.code];
        if (a !== undefined && a !== null) { answered += 1; if (a === q.answer) correct += 1; }
      });
      return { total: all.length, answered, correct, pct: Math.round((correct / all.length) * 100) };
    }
    const all = korData().questions;
    let choiceAns = 0, choiceOk = 0, essays = 0;
    all.forEach((q) => {
      if (q.type === "choice") {
        const a = ST.kor.choice[q.code];
        if (a !== undefined && a !== null) { choiceAns += 1; if (a === q.answer) choiceOk += 1; }
      } else if (ST.kor.grades[q.code]) essays += 1;
    });
    const done = choiceAns + essays;
    return { total: all.length, answered: done, correct: choiceOk, choiceAns, choiceOk, essays, pct: Math.round((done / all.length) * 100) };
  }

  /* ══════════════════════════════════════════════
   *  🀄 漢 독해 한자 — 공통 헬퍼(데이터: study-hanja.js · window.HANJA_STUDY)
   *   쓰기·획순 없이 ‘한자 뜻 쪼개기 + 한 줄 의미 + 교과서 예시’만 읽는다.
   *   알겠음(k)·별표(s)는 항목별 타임스탬프 LWW — 해제도 tombstone(v:0, t)으로 남는다.
   * ══════════════════════════════════════════════ */
  function hanjaData() {
    return window.HANJA_STUDY || { terms: [], subjects: [], sciRefs: {}, sciQRefs: {}, korRefs: {}, korQRefs: {} };
  }
  let HJ_MAP = null;
  function hjMap() {
    if (!HJ_MAP) {
      HJ_MAP = {};
      (hanjaData().terms || []).forEach(function (t) { if (t && t.id) HJ_MAP[t.id] = t; });
    }
    return HJ_MAP;
  }
  function hjSubjectMeta(key) {
    const subs = hanjaData().subjects || [];
    for (let i = 0; i < subs.length; i++) if (subs[i].key === key) return subs[i];
    return { key: key, label: key, emoji: "" };
  }
  function hjMark(id) {
    const m = ST.hj.marks[id] || {};
    return { known: !!(m.k && Number(m.k.v)), starred: !!(m.s && Number(m.s.v)) };
  }
  function hjCounts(sub) {
    const terms = hanjaData().terms || [];
    let total = 0, known = 0, star = 0;
    terms.forEach(function (t) {
      if (sub && sub !== "all" && t.subject !== sub) return;
      total += 1;
      const m = hjMark(t.id);
      if (m.known) known += 1;
      if (m.starred) star += 1;
    });
    return { total: total, known: known, star: star };
  }
  /* 항목별 LWW — 같은 항목을 다시 토글하면 이전 시각보다 반드시 커야 해제(tombstone)가 이긴다 */
  function hjSetMark(id, field, on) {
    const prev = ST.hj.marks[id] || {};
    const curT = (prev[field] && Number(prev[field].t)) || 0;
    const next = Object.assign({}, prev);
    next[field] = { v: on ? 1 : 0, t: nextAt(curT) };
    ST.hj.marks[id] = next;
    saveHj();
  }
  function hjCharChips(t) {
    return (t.chars || []).map(function (c) {
      return `<span class="hj-ch"><b>${esc(c[0])}</b><i>${esc(c[1])}</i></span>`;
    }).join("");
  }
  function hjRowHTML(t) {
    return `<div class="hj-row">
      <div class="hj-row-top"><span class="hj-rw">${esc(t.word)}</span><span class="hj-rh">${esc(t.hanja)}</span></div>
      <div class="hj-row-chars">${hjCharChips(t)}</div>
      <div class="hj-row-mean">${esc(t.mean)}</div>
    </div>`;
  }
  /* 단원(과학)·세트(국어) 개념 카드에 붙는 접이식 ‘이 단원 독해 한자’ */
  function hjConceptBoxHTML(kind, key) {
    const d = hanjaData();
    const src = kind === "sci" ? d.sciRefs : d.korRefs;
    const ids = (src && src[key]) || [];
    if (!ids.length) return "";
    const map = hjMap();
    const rows = ids.map(function (id) { const t = map[id]; return t ? hjRowHTML(t) : ""; }).join("");
    if (!rows) return "";
    return `<details class="hj-box" data-hjk="${esc(kind)}:${esc(key)}">
      <summary><span class="hj-sum-t">🀄 독해 한자</span><span class="hj-sum-n">${ids.length}개</span><span class="hj-sum-hint">뜻만 빠르게 보기</span></summary>
      <div class="hj-rows">${rows}</div>
      <div class="hj-box-foot">쓰기·획순 없이 글자 뜻만 읽어. 알겠음·별표는 <b>漢 독해 한자</b>에서 남겨.</div>
    </details>`;
  }
  /* 문항 해설(또는 서술형 힌트) 아래에 붙는 한자어 줄 */
  function hjExplainBoxHTML(kind, code) {
    const d = hanjaData();
    const src = kind === "sciQ" ? d.sciQRefs : d.korQRefs;
    const ids = (src && src[code]) || [];
    if (!ids.length) return "";
    const map = hjMap();
    const rows = ids.map(function (id) { const t = map[id]; return t ? hjRowHTML(t) : ""; }).join("");
    if (!rows) return "";
    return `<div class="qi-hj"><div class="qi-hj-title">🀄 독해 한자 — 글자 뜻으로 읽기</div><div class="hj-rows">${rows}</div></div>`;
  }

  /* ── 홈(개념·연습 공부 탭) HTML ── */
  /* ── 📐 도형 개념 ‘봤어요’ 진행률 (study_lab_geom_viewed_v1 · geom/index.html 공용) ── */
  function geomViewedCount() {
    const d = loadJSON(KEY_GEOM, {}) || {};
    let n = 0;
    if (d.viewed && typeof d.viewed === "object" && !Array.isArray(d.viewed)) {
      Object.keys(d.viewed).forEach(function (id) {
        const m = d.viewed[id];
        if (m && Number(m.v) === 1) n += 1;
      });
    } else {
      /* 옛 단순 맵 { c101: true } 호환 */
      Object.keys(d).forEach(function (id) { if (d[id] === true) n += 1; });
    }
    return Math.min(GEOM_CARD_TOTAL, n);
  }

  /* ── 🧪 과학 시즌(1·2 기존 + 4·5·6 심화) — 단원의 season 필드, 없으면 코드(SC2xx)로 판정 ── */
  const SCI_SEASON_LABEL = { 1: "시즌 1 · 중1 개념", 2: "시즌 2 · 취약 보강", 4: "시즌 4 · 물리", 5: "시즌 5 · 지구과학", 6: "시즌 6 · 화학·생명" };
  function sciSeasonOf(u) {
    if (u && u.season) return u.season;
    return (u && u.codeFrom && u.codeFrom.charAt(2) === "2") ? 2 : 1;
  }
  function sciSeasonLabel(sn) { return SCI_SEASON_LABEL[sn] || `시즌 ${sn}`; }

  function renderHomeHTML() {
    const sp = progressOf("science");
    const kp = progressOf("korean");
    const sci = sciData(), kor = korData();
    const kc = korCounts();
    const hc = hjCounts("all");
    const gv = geomViewedCount();
    const gpct = Math.round((gv / GEOM_CARD_TOTAL) * 100);
    const hsubs = hanjaData().subjects || [];
    const hjSteps = hsubs.map(function (s) {
      const c = hjCounts(s.key);
      return `<span class="sc-step">${esc(s.emoji)} ${esc(s.label)} ${c.total}</span>`;
    }).join("");
    const hasKey = !!geminiKey();
    const korSteps = kor.sets.map(function (s, i) {
      const prev = i > 0 ? kor.sets[i - 1] : null;
      const sn = s.season || 1;
      const sep = (!prev || (prev.season || 1) !== sn) ? `<span class="sc-step-sep">시즌 ${sn}</span>` : "";
      return sep + `<span class="sc-step">${esc(s.shortTitle)}</span>`;
    }).join("");
    const sciSteps = sci.units.map(function (u, i) {
      const prev = i > 0 ? sci.units[i - 1] : null;
      const sn = sciSeasonOf(u);
      const sep = (!prev || sciSeasonOf(prev) !== sn) ? `<span class="sc-step-sep">${esc(sciSeasonLabel(sn))}</span>` : "";
      return sep + `<span class="sc-step">${esc(u.shortTitle)}</span>`;
    }).join("");
    return `<div class="study-home">
      <section class="subject-cards" aria-label="공부 모드 과목 선택">
        <button type="button" class="subject-card study-card sci" data-study-open="science">
          <div class="sc-top"><span class="sc-emoji">🔬</span><span class="sc-badge">${sci.units.length}단원 · ${sci.questions.length}문항</span></div>
          <h2>과학 · 개념 1회독 + 취약 보강</h2>
          <p>핵심 개념 카드를 읽고 바로 확인 퀴즈. 생물의 다양성·지권의 변화부터 취약 보강(생물 분류·상태 변화·이온·소화·유전·계산·그래프)에 이어, 시즌 4 물리(힘·부력·운동 그래프·전기 회로·자기장) → 시즌 5 지구과학(지구 내부·기권·해수·달·태양계) → 시즌 6 화학·생명(질량 보존·흡열·발열·신경·호르몬·멘델 유전·생태계) 심화까지.</p>
          <div class="sc-steps">${sciSteps}</div>
          <div class="study-progress">
            <div class="sp-bar"><div class="sp-fill" style="width:${sp.pct}%"></div></div>
            <div class="sp-text"><span>푼 문항 ${sp.answered}/${sp.total}</span><span>맞힌 문항 ${sp.correct}/${sp.total}</span></div>
          </div>
          <span class="sc-cta">🔬 과학 개념 공부 시작 →</span>
        </button>
        <button type="button" class="subject-card study-card kor" data-study-open="korean">
          <div class="sc-top"><span class="sc-emoji">📖</span><span class="sc-badge">${kor.sets.length}세트 · ${kc.total}문항</span></div>
          <h2>국어 · 탈내신 교양 비문학</h2>
          <p>롤스·쿤·카너먼·벤야민에서 시작해 시즌 2 윤리·경제·과학·기호, 시즌 3 중등 문법·파스퇴르·확증 편향, 시즌 4 음운 변동·형태소·귀납·연역·상관과 인과, 시즌 5 현대시(서시·산유화)·현대소설, 시즌 6 고전시가·고전산문(주몽 설화)·수요·공급·죄수의 딜레마까지 — 지문 ${kor.sets.length}편, 객관식과 서술형 AI 첨삭.</p>
          <div class="sc-steps">${korSteps}</div>
          <div class="study-progress">
            <div class="sp-bar"><div class="sp-fill" style="width:${kp.pct}%"></div></div>
            <div class="sp-text"><span>객관식 ${kp.choiceAns}/${kc.choice} · 서술형 첨삭 ${kp.essays}/${kc.essay}</span><span>객관식 정답 ${kp.choiceOk}/${kc.choice}</span></div>
          </div>
          <span class="sc-note">${hasKey ? "✍️ 서술형은 Gemini AI 첨삭으로 채점 — 피드백·점수 확인 후 포카 조각까지" : "✍️ 서술형은 Gemini 키가 있으면 AI 첨삭, 없어도 채점 기준으로 자가 채점 · 모범 답안은 버튼으로 보기"}</span>
          <span class="sc-cta">📖 국어 비문학 공부 시작 →</span>
        </button>
        <button type="button" class="subject-card study-card hanja" data-study-open="hanja">
          <div class="sc-top"><span class="sc-emoji">漢</span><span class="sc-badge">3과목 · ${hc.total}단어</span></div>
          <h2>漢 독해 한자</h2>
          <p>과학·국어·사회 교과서에 자주 나오는 한자어를 ‘뜻 쪼개기’로 한 번에 읽어. 쓰기·획순 없이 알겠음만 체크.</p>
          <div class="sc-steps">${hjSteps}</div>
          <div class="study-progress">
            <div class="sp-bar"><div class="sp-fill" style="width:${hc.total ? Math.round((hc.known / hc.total) * 100) : 0}%"></div></div>
            <div class="sp-text"><span>알겠음 ${hc.known}/${hc.total}</span><span>별표 ${hc.star}</span></div>
          </div>
          <span class="sc-cta">漢 독해 한자 훑기 시작 →</span>
        </button>
        <a class="subject-card study-card geom" href="geom/" data-geom-open="geom">
          <div class="sc-top"><span class="sc-emoji">📐</span><span class="sc-badge">그림 25 · 수정 도형 60</span></div>
          <h2>도형 개념·도형 60</h2>
          <p>내심·외심·무게중심, 각의 이등분선·닮음부터 피타고라스·회전·종이접기, 원주각·방멱·사인법칙까지. 그림 25장으로 개념을 훑고 1권 도형 60문항 도형을 한눈에 봐.</p>
          <div class="sc-steps"><span class="sc-step">Ch.1 삼각형 9</span><span class="sc-step">Ch.2 피타고라스 8</span><span class="sc-step">Ch.3 원·삼각비 8</span></div>
          <div class="study-progress">
            <div class="sp-bar"><div class="sp-fill" style="width:${gpct}%"></div></div>
            <div class="sp-text"><span>봤어요 ${gv}/${GEOM_CARD_TOTAL}</span><span>문항 도형 60</span></div>
          </div>
          <span class="sc-cta">📐 도형 개념 시작 →</span>
        </a>
      </section>
      <p class="study-home-foot">📌 지문은 문단 번호가 붙어 있고, 문단을 탭하면 노란색 핵심 표시 · ✏️ 메모를 남길 수 있어.<br>푼 답·메모·첨삭 결과·漢 독해 한자 알겠음/별표·도형 개념 봤어요는 저장되고 기기끼리 동기화돼.</p>
    </div>`;
  }

  /* ══════════════════════════════════════════════
   *  🔬 과학 공부 모드
   * ══════════════════════════════════════════════ */
  function sciQuestionHTML(q, qi) {
    const chosen = ST.sci.answers[q.code];
    const hinted = !!ST.sci.hints[q.code];
    const explained = !!ST.sci.explains[q.code];
    const isAns = chosen !== undefined && chosen !== null;
    const ok = isAns && chosen === q.answer;
    const options = q.options.map((o, i) => {
      let cls = "";
      let mark = "";
      if (isAns) {
        if (i === q.answer) { cls = "correct"; mark = "✓ 정답"; }
        else if (i === chosen) { cls = "wrong"; mark = "✕ 내 답"; }
      }
      return `<button type="button" class="opt ${cls}" data-st-action="sci-choose" data-code="${q.code}" data-i="${i}" role="radio" aria-checked="${chosen === i}" ${isAns ? 'aria-disabled="true"' : ""}>
        <span class="opt-num">${i + 1}</span><span class="opt-text">${esc(o)}</span>${mark ? `<span class="opt-mark">${mark}</span>` : ""}</button>`;
    }).join("");
    return `<article class="q-item ${isAns ? (ok ? "correct" : "wrong") : ""}" id="q-${q.code}" data-code="${q.code}">
      <div class="qi-head">
        <span class="qi-no">${String(qi + 1).padStart(2, "0")}</span>
        <span class="qi-code">${q.code}</span>
        <span class="qi-topic">${esc(q.topic)}</span>
      </div>
      ${q.box ? q.box : ""}
      <h4 class="qi-stem">${q.stem}</h4>
      <div class="qi-opts" role="radiogroup" aria-label="${q.code} 선지">${options}</div>
      ${isAns ? `<div class="qi-result ${ok ? "ok" : "no"}">${ok ? "⭕ 정답!" : `❌ 아쉬워! 정답은 ${NUM[q.answer]} ${esc(q.options[q.answer])}`}${!ok && !explained ? " — 해설을 꼭 확인해 봐." : ""}</div>` : ""}
      <div class="qi-tools">
        <button type="button" class="btn small ghost ${hinted ? "on" : ""}" data-st-action="sci-hint" data-code="${q.code}">💡 1단계 힌트 ${hinted ? "숨기기" : "보기"}</button>
        <button type="button" class="btn small ghost ${explained ? "on" : ""}" data-st-action="sci-explain" data-code="${q.code}">📖 해설 ${explained ? "접기" : "보기"}</button>
        <button type="button" class="btn small ghost" data-st-action="sci-ask" data-code="${q.code}">🤖 AI에게 더 물어보기</button>
        ${isAns ? `<button type="button" class="btn small ghost" data-st-action="sci-reset" data-code="${q.code}">🔄 다시 풀기</button>` : ""}
      </div>
      ${hinted ? `<div class="qi-hint"><b>💡 1단계 힌트</b>${esc(q.hint)}</div>` : ""}
      ${explained ? `<div class="qi-explain"><b>📖 전체 해설</b>${esc(q.explanation)}${hjExplainBoxHTML("sciQ", q.code)}</div>` : ""}
    </article>`;
  }

  function scienceHTML() {
    const data = sciData();
    const units = data.units;
    if (ST.sciIdx < 0 || ST.sciIdx >= units.length) ST.sciIdx = 0;
    const unit = units[ST.sciIdx];
    const ans = ST.sci.answers;
    let allAnswered = 0, allCorrect = 0;
    data.questions.forEach((q) => {
      if (ans[q.code] !== undefined && ans[q.code] !== null) allAnswered += 1;
      if (ans[q.code] === q.answer) allCorrect += 1;
    });
    const answeredCount = unit.questions.filter((q) => ans[q.code] !== undefined && ans[q.code] !== null).length;
    const correctCount = unit.questions.filter((q) => ans[q.code] === q.answer).length;

    const tabs = units.map((u, i) => {
      const done = u.questions.every((q) => ans[q.code] === q.answer);
      const prev = i > 0 ? units[i - 1] : null;
      const sn = sciSeasonOf(u);
      const sep = (!prev || sciSeasonOf(prev) !== sn) ? `<span class="unit-tab-sep" aria-hidden="true">${esc(sciSeasonLabel(sn))}</span>` : "";
      return sep + `<button type="button" class="unit-tab season-${sn} ${i === ST.sciIdx ? "active" : ""} ${done ? "done" : ""}" data-st-action="sci-unit" data-i="${i}" role="tab" aria-selected="${i === ST.sciIdx}">${done ? "✓ " : ""}${u.unitNo}. ${esc(u.shortTitle)}</button>`;
    }).join("");

    const points = unit.concept.points.map((p) => `<div class="cc-point"><span class="cc-term">${esc(p.term)}</span><span class="cc-text">${esc(p.text)}</span></div>`).join("");
    const diagram = unit.concept.diagram
      ? `<figure class="cc-diagram">${unit.concept.diagram}${unit.concept.diagramCaption ? `<figcaption class="cc-figcap">${esc(unit.concept.diagramCaption)}</figcaption>` : ""}</figure>`
      : "";

    const isLastUnit = ST.sciIdx === units.length - 1;
    return `
      <header class="study-head">
        <button type="button" class="icon-btn" data-st-action="home" aria-label="공부 모드 나가기">✕</button>
        <div class="study-head-main">
          <div class="study-kicker">STUDY MODE · 과학 개념 1회독 · ${esc(sciSeasonLabel(sciSeasonOf(unit)))}</div>
          <div class="study-title">🔬 중등 과학 · ${esc(unit.title)}</div>
        </div>
        <span class="study-count-pill">${ST.sciIdx + 1}/${units.length} 단원</span>
      </header>
      <div class="study-progress-row">
        <div class="sp-bar"><div class="sp-fill" style="width:${Math.round((allCorrect / data.questions.length) * 100)}%"></div></div>
        <span class="spr-text">전체 ${allAnswered}/${data.questions.length} 풀이 · ${allCorrect} 맞힘</span>
        ${pocaBadgeHTML()}
      </div>
      <nav class="unit-tabs" aria-label="단원 선택">${tabs}</nav>

      <section class="card concept-card" aria-label="핵심 개념 카드">
        <div class="cc-kicker"><span>UNIT ${unit.unitNo} · 핵심 개념 카드</span><span class="cc-codes">${unit.codeFrom}–${unit.codeTo}</span></div>
        <h2 class="cc-title">${esc(unit.title)}</h2>
        <p class="cc-headline">${esc(unit.concept.headline)}</p>
        ${diagram}
        <div class="cc-points">${points}</div>
        ${hjConceptBoxHTML("sci", unit.id)}
        <div class="cc-caution"><b>⚠️ 헷갈리기 쉬운 포인트</b> ${esc(unit.concept.caution)}</div>
      </section>

      <section class="unit-quiz" aria-label="확인 퀴즈 ${unit.questions.length}문항">
        <div class="uq-head">
          <h3>✏️ 확인 퀴즈 ${unit.questions.length}문항</h3>
          <span class="uq-score">${answeredCount}/${unit.questions.length} 풀이 · <b>${correctCount}/${unit.questions.length} 정답</b></span>
        </div>
        ${unit.questions.map(sciQuestionHTML).join("")}
      </section>

      <div class="study-nav">
        <button type="button" class="btn ghost" data-st-action="sci-prev-unit" ${ST.sciIdx === 0 ? "disabled" : ""}>← 이전 단원</button>
        <button type="button" class="btn primary" data-st-action="sci-next-unit" ${isLastUnit ? "disabled" : ""}>다음 단원 →</button>
      </div>
      <p class="study-foot-note">문항 코드 ${unit.codeFrom}–${unit.codeTo}는 종이 학습지·answer-plz·OMR과 공유돼. 진행 상황은 이 브라우저에 자동 저장돼.</p>`;
  }

  function renderScienceView() {
    const app = document.getElementById("app");
    app.className = "wrap study sci";
    app.innerHTML = scienceHTML();
  }

  /* ══════════════════════════════════════════════
   *  📖 국어 공부 모드
   * ══════════════════════════════════════════════ */
  function markTerms(text, terms) {
    let html = esc(text);
    const list = (terms || []).slice().sort((a, b) => b.length - a.length);
    if (!list.length) return html;
    const re = new RegExp(list.map((t) => escRe(esc(t))).join("|"), "g");
    return html.replace(re, (m) => `<mark class="kw-mark">${m}</mark>`);
  }

  function paragraphHTML(set, p, i) {
    const hl = (ST.kor.highlights[set.id] || []);
    const isHl = hl.indexOf(i) >= 0;
    const memo = ((ST.kor.memos[set.id] || {})[i]) || "";
    return `<div class="para ${isHl ? "hl" : ""}" data-set="${set.id}" data-para="${i}">
      <span class="para-no">${i + 1}</span>
      <div class="para-main">
        <p class="para-text" data-st-action="para-toggle" data-set="${set.id}" data-para="${i}" role="button" tabindex="0" aria-pressed="${isHl}" title="탭해서 핵심 문단 표시">${markTerms(p, set.passage.keyTerms)}</p>
        <details class="para-memo">
          <summary>✏️ 메모${memo ? " ✓" : ""}</summary>
          <textarea class="para-memo-input" data-st-input="para-memo" data-set="${set.id}" data-para="${i}" rows="2" maxlength="300" placeholder="이 문단에서 기억할 점을 메모해 둬">${esc(memo)}</textarea>
        </details>
      </div>
    </div>`;
  }

  function computeSelfGrade(metArr) {
    const met = (metArr || []).map(Boolean);
    const count = met.filter(Boolean).length;
    const score = count >= 3 ? 1 : count === 2 ? 0.5 : 0;
    const level = score >= 1 ? "상" : score >= 0.5 ? "중" : "하";
    return { source: "self", met, score, level, ts: Date.now() };
  }

  function gradeBadge(g) {
    if (!g) return `<span class="grade-badge none">미채점</span>`;
    const cls = g.score >= 1 ? "high" : g.score >= 0.5 ? "mid" : "low";
    return `<span class="grade-badge ${cls}">${esc(g.level || (g.score >= 1 ? "상" : g.score >= 0.5 ? "중" : "하"))} · ${fmtPts(g.score)}점</span>`;
  }

  function renderGradeBlock(q, g, hasKey, err) {
    let out = "";
    if (g && g.source === "ai") {
      const crit = (g.criteria || []).map((c, i) => {
        const txt = q.criteria[i] || "";
        return `<li><span class="crit-mark ${c.met ? "ok" : "no"}">${c.met ? "✓" : "✗"}</span> ${esc(txt)}${c.note ? `<div class="crit-note">${esc(c.note)}</div>` : ""}</li>`;
      }).join("");
      out += `<div class="ai-box ok"><b>🤖 AI 첨삭${g.model ? ` <span class="ai-model">· ${esc(g.model)}</span>` : ""}</b>
        <p class="ai-feedback">${esc(g.feedback || "")}</p>
        <ul class="crit-list">${crit}</ul></div>`;
      /* AI 첨삭 결과 바로 아래 — 지문·문항·학생 답안·첨삭 결과를 문맥으로 안고 AI에게 바로 후속 질문(키 있을 때만) */
      if (hasKey) {
        out += `<div class="ai-followup"><button type="button" class="btn small primary ai-ask-btn" data-st-action="kor-ask" data-code="${q.code}">💬 AI한테 바로 질문</button></div>`;
      }
      return out;
    }
    /* Gemini 키가 있으면 자가 체크 영역은 UI·DOM 모두에서 완전히 숨긴다(AI 첨삭 실패 시에도 재시도만 안내). */
    if (hasKey) {
      if (err) {
        out += `<div class="ai-box err"><b>⚠️ AI 첨삭에 실패했어</b><br>${esc(err)}<br><span class="ai-muted">‘🔄 AI 다시 첨삭’을 눌러 다시 시도해 줘.</span></div>`;
      }
      return out;
    }
    if (err) {
      out += `<div class="ai-box err"><b>⚠️ AI 첨삭에 실패했어</b><br>${esc(err)}<br><span class="ai-muted">아래 채점 기준을 직접 체크해서 자가 채점해 줘.</span></div>`;
    } else {
      out += `<div class="ai-box note">🔑 Gemini 키가 없어서 자가 채점으로 진행해. 아래 채점 기준을 직접 체크해 줘. 모범 답안은 ‘👀 모범 답안 보기’ 버튼을 누르면 볼 수 있어. (키는 홈의 <b>AI 서술형 채점 키</b>나 <b>AI에게 더 물어보기</b>에서 저장할 수 있어)</div>`;
    }
    const met = (g && g.source === "self" && Array.isArray(g.met)) ? g.met : q.criteria.map(() => false);
    const boxes = q.criteria.map((c, ci) =>
      `<label class="crit ${met[ci] ? "checked" : ""}"><input type="checkbox" data-st-change="kor-self" data-code="${q.code}" data-ci="${ci}" ${met[ci] ? "checked" : ""}><span>${esc(c)}</span></label>`).join("");
    const gLine = g && g.source === "self" ? `${fmtPts(g.score)}점 (${g.level})` : "아직 체크 전 · 0점";
    out += `<div class="self-check">
      <div class="self-title">✅ 자가 체크 — 내 답안에 들어간 채점 기준을 모두 골라 줘 (3개=1점, 2개=0.5점)</div>
      <div class="crit-list">${boxes}</div>
      <div class="self-score">자가 점수: ${gLine}</div>
    </div>`;
    return out;
  }

  function korChoiceHTML(q, qi) {
    const chosen = ST.kor.choice[q.code];
    const hinted = !!ST.kor.hints[q.code];
    const explained = !!ST.kor.explains[q.code];
    const isAns = chosen !== undefined && chosen !== null;
    const ok = isAns && chosen === q.answer;
    const options = q.options.map((o, i) => {
      let cls = "", mark = "";
      if (isAns) {
        if (i === q.answer) { cls = "correct"; mark = "✓ 정답"; }
        else if (i === chosen) { cls = "wrong"; mark = "✕ 내 답"; }
      }
      return `<button type="button" class="opt ${cls}" data-st-action="kor-choose" data-code="${q.code}" data-i="${i}" role="radio" aria-checked="${chosen === i}" ${isAns ? 'aria-disabled="true"' : ""}>
        <span class="opt-num">${i + 1}</span><span class="opt-text">${esc(o)}</span>${mark ? `<span class="opt-mark">${mark}</span>` : ""}</button>`;
    }).join("");
    return `<article class="q-item ${isAns ? (ok ? "correct" : "wrong") : ""}" id="q-${q.code}" data-code="${q.code}">
      <div class="qi-head">
        <span class="qi-no">${String(qi + 1).padStart(2, "0")}</span>
        <span class="qi-code">${q.code}</span>
        <span class="qi-topic">${esc(q.topic)}</span>
      </div>
      ${q.box ? q.box : ""}
      <h4 class="qi-stem">${q.stem}</h4>
      <div class="qi-opts" role="radiogroup" aria-label="${q.code} 선지">${options}</div>
      ${isAns ? `<div class="qi-result ${ok ? "ok" : "no"}">${ok ? "⭕ 정답!" : `❌ 아쉬워! 정답은 ${NUM[q.answer]} ${esc(q.options[q.answer])}`}${!ok && !explained ? " — 해설을 꼭 확인해 봐." : ""}</div>` : ""}
      <div class="qi-tools">
        <button type="button" class="btn small ghost ${hinted ? "on" : ""}" data-st-action="kor-hint" data-code="${q.code}">💡 1단계 힌트 ${hinted ? "숨기기" : "보기"}</button>
        <button type="button" class="btn small ghost ${explained ? "on" : ""}" data-st-action="kor-explain" data-code="${q.code}">📖 해설 ${explained ? "접기" : "보기"}</button>
        ${isAns ? `<button type="button" class="btn small ghost" data-st-action="kor-reset" data-code="${q.code}">🔄 다시 풀기</button>` : ""}
      </div>
      ${hinted ? `<div class="qi-hint"><b>💡 1단계 힌트</b>${esc(q.hint)}</div>` : ""}
      ${explained ? `<div class="qi-explain"><b>📖 전체 해설</b>${esc(q.explanation)}${hjExplainBoxHTML("korQ", q.code)}</div>` : ""}
    </article>`;
  }

  function korEssayHTML(q, qi) {
    const hasKey = !!geminiKey();
    const text = String(ST.kor.essays[q.code] || "");
    const g = ST.kor.grades[q.code] || null;
    const loading = !!ST.korLoading[q.code];
    const err = ST.korError[q.code] || "";
    const hinted = !!ST.kor.hints[q.code];
    const modelOpen = !hasKey && !!ST.korModelOpen[q.code];
    const essayGuide = hasKey
      ? "지문 속 구체적인 근거·사례를 들어 썼는지 AI가 채점해 줘."
      : "지문 속 구체적인 근거·사례를 들어 썼는지 AI가 채점해 줘. 키가 없으면 채점 기준으로 자가 채점할 수 있어(모범 답안은 버튼으로 보기).";
    const aiBtnLabel = loading ? "🤖 AI 첨삭 중…" : (g && g.source === "ai" ? "🔄 AI 다시 첨삭" : "🤖 AI 첨삭 받기");
    return `<article class="q-item essay-item ${g ? "graded" : ""}" id="q-${q.code}" data-code="${q.code}">
      <div class="qi-head">
        <span class="qi-no">${String(qi + 1).padStart(2, "0")}</span>
        <span class="qi-code">${q.code}</span>
        <span class="qi-topic">${esc(q.topic)}</span>
        <span class="q-type-chip">✍️ 서술형</span>
        ${g ? gradeBadge(g) : ""}
      </div>
      <h4 class="qi-stem">${q.stem}</h4>
      <textarea class="essay-input study-essay-input" id="essay-${q.code}" data-st-input="essay" data-code="${q.code}" rows="5" maxlength="600" placeholder="지문의 구체적인 근거·사례를 들어 2~3문장으로 써 봐." aria-label="${q.code} 서술형 답안">${esc(text)}</textarea>
      <div class="essay-guide"><span id="essay-count-${q.code}">${text.trim().length}자</span> · ${essayGuide}</div>
      <div class="qi-tools">
        <button type="button" class="btn small ghost ${hinted ? "on" : ""}" data-st-action="kor-hint" data-code="${q.code}">💡 1단계 힌트 ${hinted ? "숨기기" : "보기"}</button>
        <button type="button" class="btn small primary" data-st-action="kor-grade" data-code="${q.code}" ${loading ? "disabled" : ""}>${aiBtnLabel}</button>
        ${text || g ? `<button type="button" class="btn small ghost" data-st-action="kor-essay-reset" data-code="${q.code}">🗑 답안·채점 지우기</button>` : ""}
      </div>
      ${hinted ? `<div class="qi-hint"><b>💡 1단계 힌트</b>${esc(q.hint)}</div>${hjExplainBoxHTML("korQ", q.code)}` : ""}
      ${loading ? `<div class="ai-box loading">🤖 Gemini가 답안을 첨삭하고 있어… 잠시만 (보통 5~15초)</div>` : ""}
      ${(!loading) ? renderGradeBlock(q, g, hasKey, err) : ""}
      ${!hasKey ? `<div class="model-details${modelOpen ? " open" : ""}">
        <button type="button" class="model-toggle" data-st-action="kor-model" data-code="${q.code}" aria-expanded="${modelOpen}" aria-controls="model-body-${q.code}">${modelOpen ? "🙈 모범 답안 가리기" : "👀 모범 답안 보기"}</button>
        <div class="model-body" id="model-body-${q.code}"${modelOpen ? "" : " hidden"}>${modelOpen ? `<div class="model-label">📝 모범 답안 · 핵심 키워드</div>
          <div class="model-answer">${esc(q.modelAnswer)}</div>
          <div class="kw-chips">${(q.keywords || []).map((k) => `<span class="kw">${esc(k)}</span>`).join("")}</div>` : ""}</div>
      </div>` : ""}
    </article>`;
  }

  function koreanHTML() {
    const data = korData();
    const sets = data.sets;
    if (ST.korIdx < 0 || ST.korIdx >= sets.length) ST.korIdx = 0;
    const set = sets[ST.korIdx];

    let choiceOkAll = 0, essaysAll = 0;
    data.sets.forEach((s) => {
      s.questions.forEach((q) => {
        if (q.type === "choice") { if (ST.kor.choice[q.code] === q.answer) choiceOkAll += 1; }
        else if (ST.kor.grades[q.code]) essaysAll += 1;
      });
    });

    const kc = korCounts();
    const tabs = sets.map((s, i) => {
      const done = s.questions.every((q) => q.type === "choice" ? ST.kor.choice[q.code] === q.answer : !!ST.kor.grades[q.code]);
      const prev = i > 0 ? sets[i - 1] : null;
      const sn = s.season || 1;
      const sep = (!prev || (prev.season || 1) !== sn) ? `<span class="unit-tab-sep" aria-hidden="true">시즌 ${sn}</span>` : "";
      return sep + `<button type="button" class="unit-tab season-${sn} ${i === ST.korIdx ? "active" : ""} ${done ? "done" : ""}" data-st-action="kor-unit" data-i="${i}" role="tab" aria-selected="${i === ST.korIdx}">${done ? "✓ " : ""}${s.setNo}. ${esc(s.shortTitle)}</button>`;
    }).join("");

    const paras = set.passage.paragraphs.map((p, i) => paragraphHTML(set, p, i)).join("");
    const choiceQs = set.questions.filter((q) => q.type === "choice");
    const essayQs = set.questions.filter((q) => q.type === "essay");
    /* 세트마다 구성이 다르다: 기존 8세트 = 객관식 3 + 서술형 1 · 시즌 3 문법 = 객관식 4 · 그 밖의 비문학·문학 세트 = 객관식 2 + 서술형 2 */
    const quizLabel = (choiceQs.length && essayQs.length) ? `객관식 ${choiceQs.length}문항과 서술형 ${essayQs.length}문항` : (choiceQs.length ? `객관식 ${choiceQs.length}문항` : `서술형 ${essayQs.length}문항`);
    const quizTitle = (choiceQs.length && essayQs.length) ? `✏️ 객관식 ${choiceQs.length}문항 + ✍️ 서술형 ${essayQs.length}문항` : (choiceQs.length ? `✏️ 객관식 ${choiceQs.length}문항` : `✍️ 서술형 ${essayQs.length}문항`);
    const ordered = set.questions; // 데이터 순서 그대로(객관식 → 서술형)
    let qi = 0;
    const quizHTML = ordered.map((q) => {
      const idx = qi++;
      return q.type === "essay" ? korEssayHTML(q, idx) : korChoiceHTML(q, idx);
    }).join("");

    const isLastSet = ST.korIdx === sets.length - 1;
    return `
      <header class="study-head">
        <button type="button" class="icon-btn" data-st-action="home" aria-label="공부 모드 나가기">✕</button>
        <div class="study-head-main">
          <div class="study-kicker">STUDY MODE · 국어 교양 비문학 · 시즌 ${set.season || 1}</div>
          <div class="study-title">📖 ${esc(set.field)} · ${esc(set.shortTitle)}</div>
        </div>
        <span class="study-count-pill">${ST.korIdx + 1}/${sets.length} 세트</span>
      </header>
      <div class="study-progress-row">
        <div class="sp-bar"><div class="sp-fill" style="width:${Math.round(((choiceOkAll + essaysAll) / kc.total) * 100)}%"></div></div>
        <span class="spr-text">객관식 ${choiceOkAll}/${kc.choice} 정답 · 서술형 첨삭 ${essaysAll}/${kc.essay}</span>
        ${pocaBadgeHTML()}
      </div>
      <nav class="unit-tabs" aria-label="지문 선택">${tabs}</nav>

      <details class="passage study-passage" open>
        <summary><span>📄</span><span>지문 · ${esc(set.passage.title)}</span><span class="passage-hint">탭해서 접기/펼치기</span></summary>
        <div class="passage-body study-passage-body">
          <div class="passage-meta"><span class="pm-field">${esc(set.field)}</span><span class="pm-source">${esc(set.passage.source)}</span></div>
          ${hjConceptBoxHTML("kor", set.id)}
          <div class="passage-guide">📌 문단을 탭하면 노란색 핵심 표시 · ✏️ 메모를 펼쳐 기록 · 밑줄 친 단어는 핵심어</div>
          ${paras}
        </div>
      </details>

      <section class="unit-quiz" aria-label="${quizLabel}">
        <div class="uq-head">
          <h3>${quizTitle}</h3>
          <span class="uq-score">${choiceQs.length}객관식 · ${essayQs.length}서술형</span>
        </div>
        ${quizHTML}
      </section>

      <div class="study-nav">
        <button type="button" class="btn ghost" data-st-action="kor-prev-set" ${ST.korIdx === 0 ? "disabled" : ""}>← 이전 세트</button>
        <button type="button" class="btn primary" data-st-action="kor-next-set" ${isLastSet ? "disabled" : ""}>다음 세트 →</button>
      </div>
      <p class="study-foot-note">문항 코드 ${set.codeFrom}–${set.codeTo}는 종이 학습지·answer-plz·OMR과 공유돼. 진행 상황은 이 브라우저에 자동 저장돼.</p>`;
  }

  function renderKoreanView() {
    const app = document.getElementById("app");
    const hasKey = !!geminiKey();
    if (hasKey) ST.korModelOpen = {};   // 키가 있는 동안에는 모범 답안 펼침 상태를 남기지 않는다
    ST.keySeen = geminiKey();
    app.className = "wrap study kor";
    app.innerHTML = koreanHTML();
  }

  /* ══════════════════════════════════════════════
   *  🀄 漢 독해 한자 화면
   * ══════════════════════════════════════════════ */
  function hjCardHTML(t) {
    const m = hjMark(t.id);
    const meta = hjSubjectMeta(t.subject);
    return `<article class="hj-card${m.known ? " known" : ""}${m.starred ? " starred" : ""}" data-hj-card="${esc(t.id)}">
      <div class="hj-card-top">
        <span class="hj-word">${esc(t.word)}</span>
        <span class="hj-hanja">${esc(t.hanja)}</span>
        <span class="hj-badge hj-badge-${esc(t.subject)}">${esc(meta.emoji)} ${esc(meta.label)} · ${esc(t.area)}</span>
      </div>
      <div class="hj-chars">${hjCharChips(t)}</div>
      <div class="hj-mean">${esc(t.mean)}</div>
      <div class="hj-ex"><span class="hj-ex-k">예</span>${esc(t.ex)}</div>
      <div class="hj-tools">
        <button type="button" class="btn small hj-know-btn ${m.known ? "primary" : "ghost"}" data-st-action="hj-know" data-id="${esc(t.id)}" aria-pressed="${m.known}">${m.known ? "✓ 알겠음" : "알겠음"}</button>
        <button type="button" class="btn small ghost hj-star-btn ${m.starred ? "on" : ""}" data-st-action="hj-star" data-id="${esc(t.id)}" aria-pressed="${m.starred}">${m.starred ? "★ 별표" : "☆ 별표"}</button>
      </div>
    </article>`;
  }

  function hanjaHTML() {
    const data = hanjaData();
    const terms = data.terms || [];
    const sub = ST.hj.sub || "all";
    const onlyStar = !!ST.hj.onlyStar;
    const cAll = hjCounts("all");
    const tabs = [`<button type="button" class="unit-tab ${sub === "all" ? "active" : ""}" data-st-action="hj-filter" data-sub="all" role="tab" aria-selected="${sub === "all"}">전체 ${cAll.total}</button>`]
      .concat((data.subjects || []).map(function (s) {
        const c = hjCounts(s.key);
        return `<button type="button" class="unit-tab ${sub === s.key ? "active" : ""}" data-st-action="hj-filter" data-sub="${esc(s.key)}" role="tab" aria-selected="${sub === s.key}">${esc(s.emoji)} ${esc(s.label)} ${c.total}</button>`;
      })).join("");
    const list = terms.filter(function (t) {
      if (sub !== "all" && t.subject !== sub) return false;
      if (onlyStar && !hjMark(t.id).starred) return false;
      return true;
    });
    let cards = "";
    let lastSub = null;
    list.forEach(function (t) {
      if (sub === "all" && t.subject !== lastSub) {
        lastSub = t.subject;
        const sm = hjSubjectMeta(t.subject);
        const sc = hjCounts(t.subject);
        cards += `<h3 class="hj-subhead"><span>${esc(sm.emoji)} ${esc(sm.label)}</span><span class="hj-subhead-n">${sc.known}/${sc.total} 알겠음</span></h3>`;
      }
      cards += hjCardHTML(t);
    });
    if (!cards) cards = `<div class="hj-empty">${onlyStar ? "★ 별표한 한자가 아직 없어. 카드에서 ☆ 별표를 눌러 모아 봐." : "이 과목에는 아직 카드가 없어."}</div>`;
    const cSub = hjCounts(sub);
    const pct = cSub.total ? Math.round((cSub.known / cSub.total) * 100) : 0;
    return `
      <header class="study-head">
        <button type="button" class="icon-btn" data-st-action="home" aria-label="공부 모드 나가기">✕</button>
        <div class="study-head-main">
          <div class="study-kicker">STUDY MODE · 독해 한자</div>
          <div class="study-title">漢 독해 한자</div>
        </div>
        <span class="study-count-pill">알겠음 ${cAll.known}/${cAll.total}</span>
      </header>
      <div class="study-progress-row">
        <div class="sp-bar"><div class="sp-fill" style="width:${pct}%"></div></div>
        <span class="spr-text">알겠음 ${cSub.known}/${cSub.total} · 별표 ${cSub.star}</span>
      </div>
      <nav class="unit-tabs" aria-label="독해 한자 과목 선택">${tabs}</nav>
      <div class="hj-filterbar">
        <button type="button" class="hj-starfilter ${onlyStar ? "on" : ""}" data-st-action="hj-onlystar" aria-pressed="${onlyStar}">★ 별표만 보기</button>
        <span class="hj-filter-hint">쓰기·획순 없이 뜻만 읽어. 알겠음·별표는 기기끼리 자동 동기화돼.</span>
      </div>
      <section class="hj-list" aria-label="독해 한자 카드">${cards}</section>
      <div class="study-nav">
        <button type="button" class="btn ghost" data-st-action="home">← 학습실로 돌아가기</button>
      </div>
      <p class="study-foot-note">🀄 독해 한자 ${cAll.total}단어 — 과학·국어·사회 교과서 용어. 알겠음·별표는 ☁ 공부 기록과 함께 동기화돼.</p>`;
  }

  function renderHanjaView() {
    const app = document.getElementById("app");
    app.className = "wrap study hanja";
    app.innerHTML = hanjaHTML();
  }
  function renderHanjaPreserve() {
    if (ST.view !== "hanja") return;
    const y = window.scrollY;
    renderHanjaView();
    window.scrollTo(0, y);
  }
  /* 접어 둔 독해 한자 <details> 열림 상태 — 재렌더해도 유지 */
  function captureHjBoxState() {
    const out = {};
    const app = document.getElementById("app");
    if (!app) return out;
    app.querySelectorAll("details.hj-box[data-hjk]").forEach(function (d) { out[d.dataset.hjk] = d.open; });
    return out;
  }
  function restoreHjBoxState(st) {
    if (!st) return;
    const app = document.getElementById("app");
    if (!app) return;
    app.querySelectorAll("details.hj-box[data-hjk]").forEach(function (d) {
      if (Object.prototype.hasOwnProperty.call(st, d.dataset.hjk)) d.open = st[d.dataset.hjk];
    });
  }

  /* Gemini 키가 저장·삭제되면(다른 탭 storage 이벤트 · 설정 저장 훅 · 탭 복귀) 국어 화면을 바로 다시 그린다. */
  function refreshKey() {
    if (ST.view !== "korean") return;
    renderKoreanPreserve();
  }
  function maybeRefreshKey() {
    if (ST.view !== "korean") return;
    if (geminiKey() === ST.keySeen) return;
    if (isEditingOrComposing()) { EDIT.pendingSync = true; scheduleSoftRefresh(); return; }
    renderKoreanPreserve();
  }

  /* ── 공통 렌더 ── */
  function cancelPendingRefresh() {
    EDIT.pendingSync = false;
    if (EDIT.softTimer) { clearTimeout(EDIT.softTimer); EDIT.softTimer = null; }
  }
  function rerender(keepScroll) {
    cancelPendingRefresh();
    const y = keepScroll ? window.scrollY : 0;
    const hj = keepScroll ? captureHjBoxState() : null;
    if (ST.view === "science") renderScienceView();
    else if (ST.view === "korean") renderKoreanView();
    else if (ST.view === "hanja") renderHanjaView();
    if (hj) restoreHjBoxState(hj);
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }

  function open(subject, opts) {
    opts = opts || {};
    if (subject !== "science" && subject !== "korean" && subject !== "hanja") subject = "science";
    loadAll();   /* 홈에서 대기하는 동안 동기화로 바뀐 진행도를 바로 반영 */
    ST.view = subject;
    ST.korModelOpen = {};       // 공부 모드에 새로 들어올 때 모범 답안은 항상 숨김 상태로 시작
    let code = opts.code ? String(opts.code).toUpperCase() : "";
    if (code && subject === "hanja") code = "";
    if (code) {
      if (subject === "science") {
        const hit = findSciQuestion(code);
        if (hit) ST.sciIdx = hit.unitIdx;
      } else {
        const hit = findKorQuestion(code);
        if (hit) ST.korIdx = hit.setIdx;
      }
    }
    if (subject === "hanja") ST.hj.sub = ST.hj.sub || "all";
    rerender(false);
    if (code) {
      setTimeout(() => {
        const el = document.getElementById("q-" + code);
        if (el) {
          el.scrollIntoView({ block: "center", behavior: "smooth" });
          el.classList.add("flash");
          setTimeout(() => el.classList.remove("flash"), 1800);
        }
      }, 80);
    }
  }

  /* ══════════════════════════════════════════════
   *  🤖 AI에게 더 물어보기 모달
   * ══════════════════════════════════════════════ */
  function askModalHTML() {
    const a = ST.ask;
    if (!a) return "";
    const mode = a.mode === "korean" ? "korean" : "sci";
    let q = null, set = null, g = null;
    if (mode === "korean") {
      const found = findKorQuestion(a.code);
      if (!found) return "";
      q = found.q; set = found.set; g = ST.kor.grades[a.code] || null;
    } else {
      const found = findSciQuestion(a.code);
      if (!found) return "";
      q = found.q;
    }
    const key = geminiKey();
    const chipsList = mode === "korean" ? ESSAY_ASK_CHIPS : ASK_CHIPS;
    const chips = chipsList.map((s) => `<button type="button" class="ask-chip" data-st-action="ask-chip" data-text="${esc(s)}">${esc(s)}</button>`).join("");
    let title = "🤖 AI에게 더 물어보기", ariaLabel = "AI에게 더 물어보기", ctxHTML = "", placeholder = "이 문제나 개념에 대해 궁금한 점을 물어봐";
    if (mode === "korean") {
      title = "💬 AI한테 바로 질문";
      ariaLabel = "AI한테 바로 질문";
      placeholder = "첨삭 결과나 지문 근거에 대해 궁금한 점을 물어봐";
      const metTxt = (g && Array.isArray(g.criteria)) ? " · 기준 " + g.criteria.map((c) => c.met ? "✓" : "✗").join("") : "";
      const fb = String((g && g.feedback) || "");
      const fbShort = fb.length > 64 ? fb.slice(0, 64) + "…" : fb;
      ctxHTML = `<div class="ask-ctx ask-ctx-essay"><b>${q.code}</b> ✍️ ${esc(set.shortTitle)}${g ? ` · ${gradeBadge(g)}${esc(metTxt)}` : ""}${fbShort ? `<br>🤖 ${esc(fbShort)}` : ""}</div>`;
    } else {
      ctxHTML = `<div class="ask-ctx"><b>${q.code}</b> ${esc(q.topic)} — ${esc(stripTags(q.stem))}</div>`;
    }
    return `<div class="modal-overlay" data-st-modal-backdrop>
      <div class="modal ask-modal" data-ask-mode="${mode}" role="dialog" aria-modal="true" aria-label="${esc(ariaLabel)}">
        <div class="ask-head">
          <h3>${title}</h3>
          <button type="button" class="ask-close" data-st-action="ask-close" aria-label="닫기">✕</button>
        </div>
        ${ctxHTML}
        ${!key ? `<div class="ai-box note">🔑 Gemini 키가 아직 없어. c15-printer와 같은 키(<code>c15_gemini_key</code>)를 저장하면 AI에게 물어볼 수 있어.
          <div class="kp-row" style="margin-top:8px"><input type="password" id="ask-key-input" placeholder="Gemini API 키 붙여넣기" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Gemini API 키"><button type="button" class="btn small primary" data-st-action="ask-key-save">저장</button></div></div>` : ""}
        <div class="ask-chips">${chips}</div>
        <textarea id="ask-input" class="ask-input" rows="3" maxlength="400" placeholder="${esc(placeholder)}" aria-label="AI에게 물어볼 질문">${esc(a.questionText || "")}</textarea>
        <div class="modal-actions">
          <button type="button" class="btn ghost" data-st-action="ask-close">닫기</button>
          <button type="button" class="btn primary" data-st-action="ask-send" ${a.loading ? "disabled" : ""}>${a.loading ? "🤔 생각 중…" : "물어보기"}</button>
        </div>
        ${a.loading ? `<div class="ai-box loading">Gemini가 답을 준비하고 있어…</div>` : ""}
        ${a.error ? `<div class="ai-box err">⚠️ ${esc(a.error)}</div>` : ""}
        ${a.answer ? `<div class="ask-answer"><b>🤖 선생님의 답${a.model ? ` <span class="ai-model">· ${esc(a.model)}</span>` : ""}</b><p>${esc(a.answer).replace(/\n/g, "<br>")}</p></div>` : ""}
      </div>
    </div>`;
  }

  /* AI 모달도 내부 스크롤(.ask-modal overflow-y:auto) → 열려 있는 동안 문서 스크롤 2px 유지
   * (Android WebView SwipeRefreshLayout 당겨서 새로고침 차단 · app.js StudyLab.holdScroll) */
  function setAskScrollHold(on) {
    try {
      const lab = window.StudyLab;
      if (!lab) return;
      if (on && typeof lab.holdScroll === "function") lab.holdScroll("ask");
      if (!on && typeof lab.releaseScroll === "function") lab.releaseScroll("ask");
    } catch (e) { /* */ }
  }

  let askModalKey = null;
  function currentAskKey() {
    if (!ST.ask) return "";
    return (ST.ask.mode === "korean" ? "k:" : "s:") + ST.ask.code;
  }
  function renderAskModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    const prev = root.querySelector(".ask-modal");
    const k = currentAskKey();
    /* 같은 질문 모달을 다시 그릴 때(첨삭 질문 보내기 → 답 도착) 내부 스크롤이 맨 위로 튀지 않게 유지 */
    const keepTop = (prev && askModalKey === k) ? (prev.scrollTop || 0) : 0;
    const hadAnswer = !!(ST.ask && ST.ask.answer);
    root.innerHTML = askModalHTML();
    askModalKey = k || null;
    const modal = root.querySelector(".ask-modal");
    if (modal && keepTop > 0) modal.scrollTop = keepTop;
    setAskScrollHold(!!modal);
    const ta = document.getElementById("ask-input");
    /* 맨 처음 열었을 때만 입력칸에 포커스 — 답이 도착해 다시 그릴 때는 포커스를 건드리지 않아 스크롤이 튀지 않는다 */
    if (ta && ST.ask && !ST.ask.loading && !hadAnswer && !ST.ask.answer) {
      try { ta.focus(); } catch { /* */ }
    }
  }

  function closeAsk() {
    ST.ask = null;
    askModalKey = null;
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
    setAskScrollHold(false);
    if (EDIT.pendingSync) scheduleSoftRefresh();
  }

  async function sendAsk() {
    if (!ST.ask) return;
    const mode = ST.ask.mode === "korean" ? "korean" : "sci";
    const code = ST.ask.code;
    const found = mode === "korean" ? findKorQuestion(code) : findSciQuestion(code);
    if (!found) return;
    const inp = document.getElementById("ask-input");
    const text = String((inp && inp.value != null ? inp.value : ST.ask.questionText) || "").trim();
    if (text.length < 2) { toast("궁금한 점을 조금 더 자세히 적어 줘!"); return; }
    const key = geminiKey();
    if (!key) { toast("🔑 먼저 Gemini 키를 저장해 줘!"); return; }
    ST.ask.questionText = text;
    ST.ask.loading = true;
    ST.ask.answer = "";
    ST.ask.error = "";
    renderAskModal();

    /* 📖 국어 서술형 — 지문·문항·학생 답안·AI 첨삭 결과를 문맥으로 안고 후속 질문 */
    if (mode === "korean") {
      const q = found.q, set = found.set;
      const passageText = set.passage.paragraphs.map((p, i) => `(${i + 1}) ${p}`).join("\n");
      try {
        if (!window.StudyGemini || typeof window.StudyGemini.askEssayQuestion !== "function") {
          throw new Error("AI 질문 기능을 불러오지 못했어. 페이지를 새로고침해 줘.");
        }
        const r = await window.StudyGemini.askEssayQuestion({
          apiKey: key,
          model: geminiModel(),
          question: q,
          passageText: passageText,
          answer: String(ST.kor.essays[code] || ""),
          grade: ST.kor.grades[code] || null,
          questionText: text
        });
        if (ST.ask && ST.ask.code === code && ST.ask.mode === "korean") {
          ST.ask.answer = r.answer;
          ST.ask.model = r.model;
          ST.ask.loading = false;
        }
      } catch (e) {
        if (ST.ask && ST.ask.code === code && ST.ask.mode === "korean") {
          ST.ask.error = (e && e.message) ? e.message : String(e);
          ST.ask.loading = false;
        }
      }
      if (ST.ask && ST.ask.code === code && ST.ask.mode === "korean") renderAskModal();
      return;
    }

    const unit = found.unit;
    const conceptSummary = unit.concept.headline + " " + unit.concept.points.map((p) => `${p.term}: ${p.text}`).join(" / ");
    try {
      const r = await window.StudyGemini.askQuestion({
        apiKey: key,
        model: geminiModel(),
        question: found.q,
        chosen: ST.sci.answers[code],
        unitTitle: `${unit.unitNo}단원 ${unit.title}`,
        conceptSummary: conceptSummary,
        questionText: text
      });
      if (ST.ask && ST.ask.code === code) {
        ST.ask.answer = r.answer;
        ST.ask.model = r.model;
        ST.ask.loading = false;
      }
    } catch (e) {
      if (ST.ask && ST.ask.code === code) {
        ST.ask.error = (e && e.message) ? e.message : String(e);
        ST.ask.loading = false;
      }
    }
    if (ST.ask && ST.ask.code === code) renderAskModal();
  }

  /* ══════════════════════════════════════════════
   *  📖 국어 서술형 AI 첨삭
   * ══════════════════════════════════════════════ */
  async function gradeKoreanEssay(code) {
    const found = findKorQuestion(code);
    if (!found) return;
    const q = found.q, set = found.set;
    const text = String(ST.kor.essays[code] || "").trim();
    if (!text) {
      toast("✍️ 서술형 답안을 먼저 써 줘!");
      const ta = document.getElementById("essay-" + code);
      if (ta) { try { ta.focus(); } catch { /* */ } }
      return;
    }
    const key = geminiKey();
    if (!key) {
      ST.korError[code] = "Gemini 키가 없어. 아래 채점 기준을 직접 체크해 자가 채점해 줘.";
      renderKoreanPreserve();
      return;
    }
    if (!ST.korLoading[code]) noteStudyAction("kor", { type: "ai-grade", code: code });
    ST.korLoading[code] = true;
    delete ST.korError[code];
    renderKoreanPreserve();
    let passed = false;
    try {
      const passageText = set.passage.paragraphs.map((p, i) => `(${i + 1}) ${p}`).join("\n");
      const r = await window.StudyGemini.gradeEssay({
        apiKey: key,
        model: geminiModel(),
        question: q,
        answer: text,
        passageText: passageText
      });
      ST.kor.grades[code] = {
        source: "ai", level: r.level, score: r.score,
        criteria: r.criteria, feedback: r.feedback,
        model: r.model, fallback: !!r.fallback, ts: Date.now()
      };
      ST.kor.gradeAt[code] = nextAt(ST.kor.gradeAt[code]);
      delete ST.korError[code];
      passed = Number(r.score) >= 0.5;   // 상(1)·중(0.5) = 통과 → 포카 조각 1회 지급
    } catch (e) {
      ST.korError[code] = (e && e.message) ? e.message : String(e);
    }
    const pocaRes = passed ? pocaAward(code) : null;
    delete ST.korLoading[code];
    saveKor();
    if (ST.view === "korean") renderKoreanPreserve();
    pocaShow(pocaRes);
  }

  /* 재렌더 때 접어 둔 지문·메모 <details> 가 다시 펼쳐져 화면이 위로 튀지 않게 열림 상태를 보존한다. */
  function captureKoreanUiState() {
    const st = { passage: null, memos: {} };
    const app = document.getElementById("app");
    if (!app) return st;
    const p = app.querySelector("details.study-passage");
    if (p) st.passage = p.open;
    app.querySelectorAll("details.para-memo").forEach((d) => {
      const ta = d.querySelector(".para-memo-input");
      if (ta) st.memos[ta.dataset.set + ":" + ta.dataset.para] = d.open;
    });
    return st;
  }
  function restoreKoreanUiState(st) {
    if (!st) return;
    const app = document.getElementById("app");
    if (!app) return;
    if (st.passage !== null) {
      const p = app.querySelector("details.study-passage");
      if (p) p.open = st.passage;
    }
    app.querySelectorAll("details.para-memo").forEach((d) => {
      const ta = d.querySelector(".para-memo-input");
      if (!ta) return;
      const k = ta.dataset.set + ":" + ta.dataset.para;
      if (Object.prototype.hasOwnProperty.call(st.memos, k)) d.open = st.memos[k];
    });
  }

  /* 스크롤 위치를 지키며 국어 화면을 다시 그린다. 단, textarea 에 입력(조합) 중이면 절대 DOM 을 갈아 끼우지 않고
   * 입력이 끝난 뒤(blur 뒤)로 미룬다 — 입력 씹힘·포커스·스크롤·지문 접힘 상태 유지. */
  function renderKoreanPreserve() {
    if (ST.view !== "korean") return;
    if (isEditingOrComposing()) { EDIT.pendingSync = true; scheduleSoftRefresh(); return; }
    EDIT.pendingSync = false;
    const y = window.scrollY;
    const ui = captureKoreanUiState();
    const hj = captureHjBoxState();
    renderKoreanView();
    restoreKoreanUiState(ui);
    restoreHjBoxState(hj);
    window.scrollTo(0, y);
  }
  function renderSciencePreserve() {
    if (ST.view !== "science") return;
    if (isEditingOrComposing()) { EDIT.pendingSync = true; scheduleSoftRefresh(); return; }
    EDIT.pendingSync = false;
    const y = window.scrollY;
    const hj = captureHjBoxState();
    renderScienceView();
    restoreHjBoxState(hj);
    window.scrollTo(0, y);
  }

  /* 입력이 끝난 뒤(포커스 해제 + 최소 400ms — 버튼 클릭이 화면 교체에 먹히지 않게) 미뤄 둔 새로고침을 한 번 한다. */
  function scheduleSoftRefresh() {
    if (EDIT.softTimer) return;
    EDIT.softTimer = setTimeout(function () {
      EDIT.softTimer = null;
      if (!EDIT.pendingSync) return;
      if (ST.view !== "korean" && ST.view !== "science" && ST.view !== "hanja") { EDIT.pendingSync = false; return; }
      if (isEditingOrComposing()) { scheduleSoftRefresh(); return; }
      if (Date.now() - EDIT.blurAt < 400) { scheduleSoftRefresh(); return; }
      EDIT.pendingSync = false;
      if (ST.view === "korean") renderKoreanPreserve();
      else if (ST.view === "science") renderSciencePreserve();
      else renderHanjaPreserve();
    }, 450);
  }

  function updateEssayCount(code, value) {
    const c = document.getElementById("essay-count-" + code);
    if (c) c.textContent = String(value || "").trim().length + "자";
  }

  /* 입력 중에도 안전한 표시(진행률 막대·글자 수·포카 도감 배지)만 DOM 제자리 갱신 */
  function updateLiveBadges() {
    const row = document.querySelector("#app .study-progress-row");
    if (!row) return;
    if (ST.view === "korean") {
      const data = korData();
      let choiceOkAll = 0, essaysAll = 0;
      data.sets.forEach((s) => {
        s.questions.forEach((q) => {
          if (q.type === "choice") { if (ST.kor.choice[q.code] === q.answer) choiceOkAll += 1; }
          else if (ST.kor.grades[q.code]) essaysAll += 1;
        });
      });
      const kc = korCounts();
      const spr = row.querySelector(".spr-text");
      if (spr) spr.textContent = `객관식 ${choiceOkAll}/${kc.choice} 정답 · 서술형 첨삭 ${essaysAll}/${kc.essay}`;
      const fill = row.querySelector(".sp-fill");
      if (fill) fill.style.width = Math.round(((choiceOkAll + essaysAll) / kc.total) * 100) + "%";
    } else if (ST.view === "science") {
      const data = sciData();
      const ans = ST.sci.answers;
      let allAnswered = 0, allCorrect = 0;
      data.questions.forEach((q) => {
        if (ans[q.code] !== undefined && ans[q.code] !== null) allAnswered += 1;
        if (ans[q.code] === q.answer) allCorrect += 1;
      });
      const spr = row.querySelector(".spr-text");
      if (spr) spr.textContent = `전체 ${allAnswered}/${data.questions.length} 풀이 · ${allCorrect} 맞힘`;
      const fill = row.querySelector(".sp-fill");
      if (fill) fill.style.width = Math.round((allCorrect / data.questions.length) * 100) + "%";
    }
    const oldBadge = row.querySelector(".poca-head-btn");
    const badgeHtml = pocaBadgeHTML();
    if (oldBadge && badgeHtml) {
      const tmp = document.createElement("div");
      tmp.innerHTML = badgeHtml;
      const fresh = tmp.firstElementChild;
      if (fresh && oldBadge.parentNode) oldBadge.parentNode.replaceChild(fresh, oldBadge);
    }
  }

  /* 입력 중에 동기화가 반영됐을 때 — 메모리 상태(ST)만 최신으로 맞추되 지금 입력 중인 textarea 값은
   * 그대로 덮어쓰지 않는다(최신 원격/다른 탭 데이터로 덮어쓰기 방지). 화면 DOM 은 건드리지 않는다. */
  function refreshStateKeepEditing() {
    if (korSaveTimer) flushKorSave();
    const ae = appEditingEl();
    let essayCode = null, memoSet = null, memoPara = null, val = null;
    if (ae && ae.matches) {
      if (ae.matches('[data-st-input="essay"]')) { essayCode = ae.dataset.code; val = ae.value; }
      else if (ae.matches('[data-st-input="para-memo"]')) { memoSet = ae.dataset.set; memoPara = ae.dataset.para; val = ae.value; }
    }
    loadAll();
    if (essayCode) { ST.kor.essays[essayCode] = val; ST.kor.essayAt[essayCode] = nextAt(ST.kor.essayAt[essayCode]); }
    if (memoSet != null) {
      if (!ST.kor.memos[memoSet]) ST.kor.memos[memoSet] = {};
      ST.kor.memos[memoSet][memoPara] = val;
      const mk = memoSet + ":" + memoPara;
      ST.kor.memoAt[mk] = nextAt(ST.kor.memoAt[mk]);
    }
    updateLiveBadges();
    if (essayCode) updateEssayCount(essayCode, val);
  }

  /* ══════════════════════════════════════════════
   *  이벤트
   * ══════════════════════════════════════════════ */
  function onDocClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;

    // 공부 모드 홈 카드 진입
    const opener = t.closest("[data-study-open]");
    if (opener) {
      open(opener.dataset.studyOpen);
      window.scrollTo(0, 0);
      return;
    }

    const el = t.closest("[data-st-action]");
    if (!el) {
      if (t.matches && t.matches("[data-st-modal-backdrop]")) closeAsk();
      return;
    }
    const action = el.dataset.stAction;

    /* 다른 컨트롤(힌트·첨삭 버튼·탭 등)을 눌렀는데 서술형 입력칸에 포커스가 남아 있으면 먼저 놓아준다 —
     * 모바일에서 버튼이 포커스를 가져가지 않아 '입력 중'으로 오인해 재렌더가 미뤄지는 것을 방지. */
    const editingNow = appEditingEl();
    if (editingNow && editingNow !== el && !(el.contains && el.contains(editingNow))) {
      try { editingNow.blur(); } catch (e2) { /* */ }
    }

    /* ── 홈/모달 공통 ── */
    if (action === "home") { closeAsk(); cancelPendingRefresh(); ST.view = null; if (window.StudyLab && window.StudyLab.goHome) window.StudyLab.goHome(); return; }
    if (action === "ask-close") { closeAsk(); return; }
    if (action === "ask-send") { sendAsk(); return; }
    if (action === "ask-chip") {
      const inp = document.getElementById("ask-input");
      const txt = el.dataset.text || "";
      if (inp) { inp.value = txt; try { inp.focus(); } catch { /* */ } }
      if (ST.ask) ST.ask.questionText = txt;
      return;
    }
    if (action === "ask-key-save") {
      const inp = document.getElementById("ask-key-input");
      const v = String((inp && inp.value) || "").trim();
      if (v.length < 20) { toast("키가 너무 짧아. AI Studio에서 받은 키 전체를 붙여 넣어 줘."); return; }
      savePref("c15_gemini_key", v);
      toast(`🔑 Gemini 키를 저장했어 · 끝 4자리 ${v.slice(-4)} (이 브라우저에만)`);
      if (ST.ask) renderAskModal();
      if (ST.view === "korean") renderKoreanPreserve();
      return;
    }

    /* ── 과학 ── */
    if (action === "sci-unit") { ST.sciIdx = Number(el.dataset.i) || 0; rerender(false); return; }
    if (action === "sci-prev-unit") { if (ST.sciIdx > 0) { ST.sciIdx -= 1; rerender(false); } return; }
    if (action === "sci-next-unit") { if (ST.sciIdx < sciData().units.length - 1) { ST.sciIdx += 1; rerender(false); } return; }
    if (action === "sci-choose") {
      const code = el.dataset.code;
      if (ST.sci.answers[code] !== undefined && ST.sci.answers[code] !== null) {
        toast("이미 채점한 문항이야. 다시 풀려면 ‘🔄 다시 풀기’를 눌러 줘.");
        return;
      }
      const pick = Number(el.dataset.i);
      ST.sci.answers[code] = pick;
      ST.sci.answerAt[code] = nextAt(ST.sci.answerAt[code]);
      saveSci();
      const hit = findSciQuestion(code);
      noteStudyAction("sci", { type: "answer", code: code, pick: pick, correct: !!(hit && pick === hit.q.answer) });
      const pocaRes = (hit && pick === hit.q.answer) ? pocaAward(code) : null;   // 처음 맞힌 문제만 1회 지급
      rerender(true);
      pocaShow(pocaRes);
      return;
    }
    if (action === "sci-hint") {
      const code = el.dataset.code;
      const opening = !ST.sci.hints[code];
      if (ST.sci.hints[code]) delete ST.sci.hints[code]; else ST.sci.hints[code] = true;
      ST.sci.hintAt[code] = nextAt(ST.sci.hintAt[code]);
      if (opening) noteStudyAction("sci", { type: "hint", code: code });
      saveSci(); rerender(true); return;
    }
    if (action === "sci-explain") {
      const code = el.dataset.code;
      if (ST.sci.explains[code]) { delete ST.sci.explains[code]; ST.sci.explainAt[code] = nextAt(ST.sci.explainAt[code]); saveSci(); rerender(true); return; }
      const answered = ST.sci.answers[code] !== undefined && ST.sci.answers[code] !== null;
      if (!answered && !ST.sci.hints[code]) {
        noteStudyAction("sci", { type: "hint", code: code });
        ST.sci.hints[code] = true; ST.sci.hintAt[code] = nextAt(ST.sci.hintAt[code]); saveSci(); rerender(true);
        toast("💡 힌트를 먼저 열었어! 해설은 버튼을 한 번 더 누르면 보여 줄게.");
        return;
      }
      noteStudyAction("sci", { type: "explain", code: code });
      ST.sci.explains[code] = true; ST.sci.explainAt[code] = nextAt(ST.sci.explainAt[code]); saveSci(); rerender(true); return;
    }
    if (action === "sci-reset") {
      const code = el.dataset.code;
      /* 다시 풀기 tombstone — 시각을 새로 찍어 동기화가 옛 답안·힌트·해설을 되살리지 못하게 한다 */
      const t = nextAt(Math.max(Number(ST.sci.answerAt[code]) || 0, Number(ST.sci.hintAt[code]) || 0, Number(ST.sci.explainAt[code]) || 0));
      delete ST.sci.answers[code]; delete ST.sci.hints[code]; delete ST.sci.explains[code];
      ST.sci.answerAt[code] = t; ST.sci.hintAt[code] = t; ST.sci.explainAt[code] = t;
      saveSci(); rerender(true); return;
    }
    if (action === "sci-ask") {
      ST.ask = { code: el.dataset.code, loading: false, answer: "", error: "", questionText: "" };
      renderAskModal();
      return;
    }

    /* ── 🀄 漢 독해 한자 ── */
    if (action === "hj-filter") { ST.hj.sub = el.dataset.sub || "all"; renderHanjaPreserve(); return; }
    if (action === "hj-onlystar") { ST.hj.onlyStar = !ST.hj.onlyStar; renderHanjaPreserve(); return; }
    if (action === "hj-know" || action === "hj-star") {
      const id = el.dataset.id;
      const term = hjMap()[id];
      if (!term) return;
      const field = action === "hj-know" ? "k" : "s";
      const cur = ST.hj.marks[id] && ST.hj.marks[id][field];
      const on = !(cur && Number(cur.v));
      hjSetMark(id, field, on);
      /* 알겠음·별표 토글은 진짜 공부 액션 — 과목 계열(과학=sci · 국어/사회=kor) 카운터로 시간을 확정 적립한다. */
      noteStudyAction(term.subject === "science" ? "sci" : "kor", { type: "hanja", id: id, field: field, on: on });
      renderHanjaPreserve();
      return;
    }

    /* ── 국어 ── */
    if (action === "kor-unit") { ST.korIdx = Number(el.dataset.i) || 0; rerender(false); return; }
    if (action === "kor-prev-set") { if (ST.korIdx > 0) { ST.korIdx -= 1; rerender(false); } return; }
    if (action === "kor-next-set") { if (ST.korIdx < korData().sets.length - 1) { ST.korIdx += 1; rerender(false); } return; }
    if (action === "kor-choose") {
      const code = el.dataset.code;
      if (ST.kor.choice[code] !== undefined && ST.kor.choice[code] !== null) {
        toast("이미 채점한 문항이야. 다시 풀려면 ‘🔄 다시 풀기’를 눌러 줘.");
        return;
      }
      const pick = Number(el.dataset.i);
      ST.kor.choice[code] = pick;
      ST.kor.choiceAt[code] = nextAt(ST.kor.choiceAt[code]);
      saveKor();
      const hitK = findKorQuestion(code);
      noteStudyAction("kor", { type: "answer", code: code, pick: pick, correct: !!(hitK && pick === hitK.q.answer) });
      const pocaRes = (hitK && pick === hitK.q.answer) ? pocaAward(code) : null;   // 처음 맞힌 문제만 1회 지급
      renderKoreanPreserve();
      pocaShow(pocaRes);
      return;
    }
    if (action === "kor-hint") {
      const code = el.dataset.code;
      const opening = !ST.kor.hints[code];
      if (ST.kor.hints[code]) delete ST.kor.hints[code]; else ST.kor.hints[code] = true;
      ST.kor.hintAt[code] = nextAt(ST.kor.hintAt[code]);
      if (opening) noteStudyAction("kor", { type: "hint", code: code });
      saveKor(); renderKoreanPreserve(); return;
    }
    if (action === "kor-explain") {
      const code = el.dataset.code;
      if (ST.kor.explains[code]) { delete ST.kor.explains[code]; ST.kor.explainAt[code] = nextAt(ST.kor.explainAt[code]); saveKor(); renderKoreanPreserve(); return; }
      const answered = ST.kor.choice[code] !== undefined && ST.kor.choice[code] !== null;
      if (!answered && !ST.kor.hints[code]) {
        noteStudyAction("kor", { type: "hint", code: code });
        ST.kor.hints[code] = true; ST.kor.hintAt[code] = nextAt(ST.kor.hintAt[code]); saveKor(); renderKoreanPreserve();
        toast("💡 힌트를 먼저 열었어! 해설은 버튼을 한 번 더 누르면 보여 줄게.");
        return;
      }
      noteStudyAction("kor", { type: "explain", code: code });
      ST.kor.explains[code] = true; ST.kor.explainAt[code] = nextAt(ST.kor.explainAt[code]); saveKor(); renderKoreanPreserve(); return;
    }
    if (action === "kor-reset") {
      const code = el.dataset.code;
      const t = nextAt(Math.max(Number(ST.kor.choiceAt[code]) || 0, Number(ST.kor.hintAt[code]) || 0, Number(ST.kor.explainAt[code]) || 0));
      delete ST.kor.choice[code]; delete ST.kor.hints[code]; delete ST.kor.explains[code];
      ST.kor.choiceAt[code] = t; ST.kor.hintAt[code] = t; ST.kor.explainAt[code] = t;
      saveKor(); renderKoreanPreserve(); return;
    }
    if (action === "kor-grade") { gradeKoreanEssay(el.dataset.code); return; }
    /* 💬 국어 서술형 AI 첨삭 결과 바로 아래 — 같은 .ask-modal 을 문맥(지문·문항·답안·첨삭 결과)과 함께 연다 */
    if (action === "kor-ask") {
      const code = String(el.dataset.code || "").toUpperCase();
      if (!findKorQuestion(code)) return;
      ST.ask = { mode: "korean", code: code, loading: false, answer: "", error: "", model: "", questionText: "" };
      renderAskModal();
      return;
    }
    if (action === "kor-model") {
      if (geminiKey()) return;   // 키가 있으면 모범 답안 토글은 UI·DOM에 없다
      const code = el.dataset.code;
      if (ST.korModelOpen[code]) delete ST.korModelOpen[code]; else ST.korModelOpen[code] = true;
      renderKoreanPreserve(); return;
    }
    if (action === "kor-essay-reset") {
      const code = el.dataset.code;
      const t = nextAt(Math.max(Number(ST.kor.essayAt[code]) || 0, Number(ST.kor.gradeAt[code]) || 0));
      delete ST.kor.essays[code]; delete ST.kor.grades[code]; delete ST.korError[code]; delete ST.korModelOpen[code];
      ST.kor.essayAt[code] = t; ST.kor.gradeAt[code] = t;
      saveKor(); renderKoreanPreserve(); return;
    }
    if (action === "para-toggle") {
      const setId = el.dataset.set;
      const idx = Number(el.dataset.para);
      const arr = (ST.kor.highlights[setId] || []).slice();
      const pos = arr.indexOf(idx);
      if (pos >= 0) arr.splice(pos, 1); else arr.push(idx);
      ST.kor.highlights[setId] = arr;
      /* 핵심 표시 켜기·끄기(tombstone) 모두 시각을 새로 찍어 동기화가 옛 ON/OFF 를 되살리지 않게 한다 */
      const hk = setId + ":" + idx;
      ST.kor.highlightAt[hk] = nextAt(ST.kor.highlightAt[hk]);
      noteStudyAction("kor", { type: "highlight", setId: setId, para: idx, on: pos < 0 });
      saveKor(); renderKoreanPreserve(); return;
    }
  }

  /* 입력 핸들러 — 절대 전체 렌더·scrollTo 를 하지 않는다. 글자 수만 제자리 갱신 + 저장은 300ms 묶음 저장. */
  function onDocInput(e) {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-st-input="essay"]')) {
      const code = t.dataset.code;
      const prev = String(ST.kor.essays[code] || "");
      ST.kor.essays[code] = t.value;
      ST.kor.essayAt[code] = nextAt(ST.kor.essayAt[code]);
      updateEssayCount(code, t.value);
      noteTextChange("kor", "essay", "essay:" + code, prev, t.value);
      scheduleKorSave();
    } else if (t.matches('[data-st-input="para-memo"]')) {
      const setId = t.dataset.set;
      const idx = t.dataset.para;
      if (!ST.kor.memos[setId]) ST.kor.memos[setId] = {};
      const mk = setId + ":" + idx;
      const prev = String(ST.kor.memos[setId][idx] || "");
      ST.kor.memos[setId][idx] = t.value;
      ST.kor.memoAt[mk] = nextAt(ST.kor.memoAt[mk]);
      noteTextChange("kor", "memo", "memo:" + mk, prev, t.value);
      scheduleKorSave();
    } else if (t.id === "ask-input") {
      if (ST.ask) ST.ask.questionText = t.value;
    }
  }

  function onDocChange(e) {
    const t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-st-change="kor-self"]')) {
      if (geminiKey()) return;   // 키가 있으면 자가 체크는 UI·DOM에 없다
      const editingNow = appEditingEl();
      if (editingNow && editingNow !== t) { try { editingNow.blur(); } catch (e2) { /* */ } }
      const code = t.dataset.code;
      const ci = Number(t.dataset.ci);
      const found = findKorQuestion(code);
      if (!found) return;
      const q = found.q;
      const cur = ST.kor.grades[code];
      const met = (cur && cur.source === "self" && Array.isArray(cur.met)) ? cur.met.slice() : q.criteria.map(() => false);
      met[ci] = !!t.checked;
      ST.kor.grades[code] = computeSelfGrade(met);
      ST.kor.gradeAt[code] = nextAt(ST.kor.gradeAt[code]);
      delete ST.korError[code];
      noteStudyAction("kor", { type: "selfcheck", code: code, checked: !!t.checked });
      saveKor();
      const pocaRes = (Number(ST.kor.grades[code].score) >= 0.5) ? pocaAward(code) : null;   // 자가 채점 통과(2~3개) → 1회 지급
      renderKoreanPreserve();
      pocaShow(pocaRes);
    }
  }

  function onDocKey(e) {
    if (e.key === "Escape" && ST.ask) { closeAsk(); return; }
    const t = e.target;
    if (!t || !t.matches) return;
    if ((e.key === "Enter" || e.key === " ") && t.matches('[data-st-action="para-toggle"]')) {
      e.preventDefault();
      t.click();
    }
  }

  function init() {
    document.addEventListener("click", onDocClick);
    document.addEventListener("input", onDocInput);
    document.addEventListener("change", onDocChange);
    document.addEventListener("keydown", onDocKey);
    /* 한글 IME 조합 추적 — 조합 중에는 어떤 경로로도 학습 화면 DOM 을 갈아 끼우지 않는다.
     * AI 질문 모달(#modal-root · #ask-input)의 한글 입력도 함께 보호한다(imefix). */
    document.addEventListener("compositionstart", function (e) {
      const t = e.target;
      const app = document.getElementById("app");
      const mr = document.getElementById("modal-root");
      if (t && ((app && app.contains(t)) || (mr && mr.contains(t)))) EDIT.composing = true;
    }, true);
    document.addEventListener("compositionend", function (e) {
      const t = e.target;
      const app = document.getElementById("app");
      const mr = document.getElementById("modal-root");
      if (!t) return;
      const inApp = !!(app && app.contains(t));
      const inModal = !!(mr && mr.contains(t));
      if (!inApp && !inModal) return;
      EDIT.composing = false;
      if (inModal) return;   /* 모달 입력은 input 핸들러가 ST.ask.questionText 만 갱신 — 재렌더 없음 */
      if (t.matches && t.matches('[data-st-input="essay"]')) {
        const prev = String(ST.kor.essays[t.dataset.code] || "");
        ST.kor.essays[t.dataset.code] = t.value;
        ST.kor.essayAt[t.dataset.code] = nextAt(ST.kor.essayAt[t.dataset.code]);
        updateEssayCount(t.dataset.code, t.value);
        noteTextChange("kor", "essay", "essay:" + t.dataset.code, prev, t.value);
        flushKorSave();
      } else if (t.matches && t.matches('[data-st-input="para-memo"]')) {
        if (!ST.kor.memos[t.dataset.set]) ST.kor.memos[t.dataset.set] = {};
        const mk = t.dataset.set + ":" + t.dataset.para;
        const prev = String(ST.kor.memos[t.dataset.set][t.dataset.para] || "");
        ST.kor.memos[t.dataset.set][t.dataset.para] = t.value;
        ST.kor.memoAt[mk] = nextAt(ST.kor.memoAt[mk]);
        noteTextChange("kor", "memo", "memo:" + mk, prev, t.value);
        flushKorSave();
      }
    }, true);
    /* 서술형·메모 입력칸에서 포커스가 빠지면 묶어 둔 저장을 바로 플러시하고, 미뤄 둔 새로고침이 있으면 예약 */
    document.addEventListener("focusout", function (e) {
      const t = e.target;
      if (t && t.matches && t.matches('#app [data-st-input="essay"], #app [data-st-input="para-memo"], #modal-root #ask-input')) {
        flushKorSave();
        EDIT.blurAt = Date.now();
        if (EDIT.pendingSync) scheduleSoftRefresh();
      }
    }, true);
    if (window.addEventListener) {
      window.addEventListener("storage", function (e) { if (!e || e.key === "c15_gemini_key") maybeRefreshKey(); });
      window.addEventListener("focus", maybeRefreshKey);
      window.addEventListener("pagehide", function () { if (korSaveTimer) flushKorSave(); });
      /* geom/ 에서 돌아오기(bfcache) · 다른 탭의 봤어요 변경 → 홈 도형 카드 진행률 갱신 */
      window.addEventListener("pageshow", function (e) {
        if (!e || !e.persisted) return;
        const app = document.getElementById("app");
        if (app && /\bhome\b/.test(app.className || "") && window.StudyLab && typeof window.StudyLab.renderHome === "function") window.StudyLab.renderHome();
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (korSaveTimer) flushKorSave(); return; }
      maybeRefreshKey();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.StudyMode = {
    renderHomeHTML: renderHomeHTML,
    open: open,
    progressOf: progressOf,
    refreshKey: refreshKey,
    refreshData: function () { loadAll(); },   /* ☁ 동기화 반영 — 홈 카드가 최신 진행도(시즌 1 + 시즌 2)를 읽게 */
    /* ☁ 동기화 반영(progresssync:applied) — 예전에는 무조건 loadAll()+전체 innerHTML 재렌더라서
     * 서술형 textarea 에 한글을 치는 도중에도 화면이 통째로 갈아 끼워졌다(입력 씹힘·포커스·스크롤·지문 접힘 초기화).
     * 이제는 입력·조합 중이면 DOM 을 유지한 채 상태만 맞추고, 입력이 끝난 뒤에 조용히 다시 그린다. */
    reload: function () {
      if (ST.view !== "korean" && ST.view !== "science" && ST.view !== "hanja") return;
      if (isEditingOrComposing()) {
        refreshStateKeepEditing();
        EDIT.pendingSync = true;
        scheduleSoftRefresh();
        return;
      }
      if (korSaveTimer) flushKorSave();
      loadAll();
      if (ST.view === "korean") renderKoreanPreserve();
      else if (ST.view === "science") renderSciencePreserve();
      else renderHanjaPreserve();
    }
  };
})();
