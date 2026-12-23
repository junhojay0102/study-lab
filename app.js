/*! 종합 학습실 (study-lab) · 국어·과학 개념·연습 공부 · 漢 독해 한자 · 도형 개념 (single page, no build)
 *  의존: study-science.js(SCIENCE_STUDY) / study-korean.js(KOREAN_STUDY)
 *        keys.js(C15Keys) / gemini.js(StudyGemini) / study.js(StudyMode)
 *  - 홈(#app)은 개념·연습 공부 홈(과학·국어 공부 카드 + AI 키 패널)을 바로 렌더링한다.
 *  - study.js가 쓰는 window.StudyLab(goHome·toast·geminiKey·geminiModel·savePref·loadPref)을 노출한다.
 */
(function () {
  "use strict";

  const GKEY = "c15_gemini_key";          // c15-printer 와 공유하는 Gemini 키 저장소
  const GMODEL = "c15_gemini_model";      // c15-printer 와 공유하는 모델 선택
  const THEME_KEY = "study_lab_theme";    // auto | light | dark

  /* ── state ── */
  const S = {
    repoStatus: "idle",    // idle | loading | ready | none | offline | bad | error
    repoBackupText: "",
    repoMsg: ""
  };
  let keyPanelOpen = false;
  let toastTimer = null;

  /* ── helpers ── */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function loadPref(k, def) { try { const v = localStorage.getItem(k); return v !== null ? v : def; } catch { return def; } }
  function savePref(k, v) { try { localStorage.setItem(k, String(v)); } catch { /* 저장소 차단 */ } }
  function delPref(k) { try { localStorage.removeItem(k); } catch { /* */ } }
  function geminiKey() { return String(loadPref(GKEY, "") || "").trim(); }
  function geminiModel() {
    const m = String(loadPref(GMODEL, "") || "").trim();
    const gm = window.StudyGemini;
    return gm && gm.MODELS.indexOf(m) >= 0 ? m : (gm ? gm.DEFAULT_MODEL : "gemini-3.5-flash-lite");
  }

  /* ── 테마 (자동 → 라이트 → 다크) ── */
  function themePref() {
    const v = loadPref(THEME_KEY, "auto");
    return v === "light" || v === "dark" ? v : "auto";
  }
  function themeLabel(pref) {
    return pref === "light" ? "☀️ 라이트" : pref === "dark" ? "🌙 다크" : "🌓 자동";
  }
  function isDarkNow(pref) {
    if (pref === "dark") return true;
    if (pref === "light") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function applyTheme(pref) {
    const p = pref === "light" || pref === "dark" ? pref : "auto";
    const root = document.documentElement;
    if (p === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", p);
    const meta = document.getElementById("theme-color");
    if (meta) meta.setAttribute("content", isDarkNow(p) ? "#13151a" : "#f4f1ea");
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const label = themeLabel(p);
      btn.textContent = label;
      btn.setAttribute("aria-label", `테마 전환 — 현재 ${label} (누르면 다음 테마)`);
      btn.setAttribute("title", "테마: 자동 → 라이트 → 다크");
      btn.dataset.theme = p;
    }
  }
  function cycleTheme() {
    const cur = themePref();
    const next = cur === "auto" ? "light" : cur === "light" ? "dark" : "auto";
    savePref(THEME_KEY, next);
    applyTheme(next);
  }

  /* ── 토스트 / 모달 ── */
  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove("show"); }, 2800);
  }

  function openConfirm(opts) {
    const o = opts || {};
    return new Promise((resolve) => {
      const root = document.getElementById("modal-root");
      root.innerHTML = `<div class="modal-overlay" data-modal-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(o.title || "")}">
          <h3>${esc(o.title || "")}</h3>
          <p>${esc(o.message || "")}</p>
          <div class="modal-actions">
            ${o.alert ? "" : `<button type="button" class="btn ghost" data-modal="cancel">${esc(o.cancelText || "취소")}</button>`}
            <button type="button" class="btn primary" data-modal="ok">${esc(o.okText || "확인")}</button>
          </div>
        </div></div>`;
      const close = (v) => {
        root.innerHTML = "";
        document.removeEventListener("keydown", onKey);
        resolve(v);
      };
      const onKey = (e) => { if (e.key === "Escape") close(false); };
      document.addEventListener("keydown", onKey);
      const ok = root.querySelector('[data-modal="ok"]');
      const cancel = root.querySelector('[data-modal="cancel"]');
      const backdrop = root.querySelector("[data-modal-backdrop]");
      if (ok) ok.addEventListener("click", () => close(true));
      if (cancel) cancel.addEventListener("click", () => close(false));
      if (backdrop) backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(false); });
      if (ok) ok.focus();
    });
  }
  function openAlert(title, message) {
    return openConfirm({ title, message, okText: "알겠어", alert: true });
  }

  /* 국어 서술형 문항 수 — 시즌 1 + 시즌 2 데이터(KOREAN_STUDY)에서 자동 계산 */
  function korEssayCount() {
    try {
      const qs = (window.KOREAN_STUDY && window.KOREAN_STUDY.questions) || [];
      const n = qs.filter(function (q) { return q && q.type === "essay"; }).length;
      return n || 4;
    } catch { return 4; }
  }

  /* ── 홈: AI 서술형 채점 키 패널 ── */
  function renderKeyPanelHTML() {
    const key = geminiKey();
    const ec = korEssayCount();
    const keyDesc = key
      ? `국어 서술형 ${ec}문항과 과학 ‘AI에게 더 물어보기’에 Gemini 키를 써. c15-printer와 같은 키(<code>c15_gemini_key</code>)를 이 브라우저에만 저장해. 지금은 국어 서술형이 AI 첨삭으로 진행돼.`
      : `국어 서술형 ${ec}문항과 과학 ‘AI에게 더 물어보기’에 Gemini 키를 써. c15-printer와 같은 키(<code>c15_gemini_key</code>)를 이 브라우저에만 저장해. 키가 없어도 모범 답안·채점 기준으로 자가 채점할 수 있어.`;
    return `<details class="key-panel" id="key-panel" ${keyPanelOpen ? "open" : ""}>
      <summary><span>🔑 AI 서술형 채점 키 (Gemini)</span><span class="kp-status ${key ? "ok" : ""}">${key ? `저장됨 · 끝 4자리 ${esc(key.slice(-4))}` : "없음 · 자가 채점 가능"}</span></summary>
      <div class="kp-body">
        <p class="kp-desc">${keyDesc}</p>
        <div class="kp-row">
          <input type="password" id="gemini-key-input" placeholder="Gemini API 키 붙여넣기 (AI Studio 무료 키)" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Gemini API 키">
          <button type="button" class="btn small primary" data-action="key-save">${key ? "바꾸기" : "저장"}</button>
        </div>
        ${key ? `<button type="button" class="btn small ghost" data-action="key-delete">저장한 키 지우기</button>` : ""}
        <div class="kp-status-line" id="key-status-line"></div>
        <div class="kp-backup">
          <b>📦 저장소 keys.enc.json 불러오기</b>
          <div class="kp-repo-status" id="keys-repo-status">저장소 백업 파일 확인 중…</div>
          <div id="keys-repo-row" hidden>
            <div class="kp-row">
              <input type="password" id="keys-repo-pw" placeholder="백업 비밀번호 (10자 이상)" autocomplete="off" aria-label="백업 비밀번호">
              <button type="button" class="btn small" data-action="repo-load">불러오기</button>
            </div>
          </div>
          <details class="kp-paste"><summary>직접 붙여넣기로 불러오기</summary>
            <textarea id="keys-paste" rows="3" placeholder="keys.enc.json 파일 내용을 그대로 붙여넣어" aria-label="암호문 붙여넣기"></textarea>
            <div class="kp-row"><input type="password" id="keys-paste-pw" placeholder="백업 비밀번호" autocomplete="off" aria-label="붙여넣기용 백업 비밀번호"><button type="button" class="btn small" data-action="paste-load">불러오기</button></div>
          </details>
        </div>
      </div>
    </details>`;
  }

  function pocaHomeHTML() {
    try {
      if (window.Poca && typeof window.Poca.homeEntryHTML === "function") return window.Poca.homeEntryHTML();
    } catch { /* 포카 모듈 없음/오류 → 홈은 그대로 */ }
    return "";
  }

  function renderHome() {
    const app = document.getElementById("app");
    app.className = "wrap home";

    const studyHtml = (window.StudyMode && typeof window.StudyMode.renderHomeHTML === "function")
      ? window.StudyMode.renderHomeHTML()
      : `<section class="card"><p>개념·연습 공부 데이터를 불러오지 못했어. 페이지를 새로고침해 줘.</p></section>`;
    const pocaHtml = pocaHomeHTML();

    app.innerHTML = `
      <header class="hero">
        <div class="hero-top">
          <div class="hero-kicker">종합 학습실 · 개념·연습 공부</div>
          <button type="button" class="theme-toggle" id="theme-toggle" data-action="theme-toggle" aria-label="테마 전환">🌓 자동</button>
        </div>
        <h1>🧪 종합 학습실</h1>
        <p class="hero-sub">과학·국어·漢 독해 한자·도형 개념을 한 곳에서</p>
      </header>
      ${pocaHtml}
      ${studyHtml}
      ${renderKeyPanelHTML()}
      <p class="home-foot">📌 국어 서술형 AI 첨삭과 ‘AI에게 더 물어보기’는 위의 Gemini 키를 써.<br>진행 상황은 이 브라우저(localStorage)에 자동 저장돼.</p>`;

    const kp = document.getElementById("key-panel");
    if (kp) kp.addEventListener("toggle", () => { keyPanelOpen = kp.open; });
    applyTheme(themePref());
    if (S.repoStatus === "idle") detectRepoBackup();
    else updateKeyUi();
  }

  async function detectRepoBackup() {
    if (S.repoStatus === "loading") return;
    S.repoStatus = "loading";
    updateKeyUi();
    let res;
    try {
      res = await fetch("./keys.enc.json", { cache: "no-store" });
    } catch {
      S.repoStatus = "offline";
      updateKeyUi();
      return;
    }
    if (!res.ok) {
      S.repoStatus = res.status === 404 ? "none" : "error";
      updateKeyUi();
      return;
    }
    let text = "";
    try { text = await res.text(); } catch { text = ""; }
    try {
      window.C15Keys.parseEnvelope(text);
    } catch (e) {
      S.repoStatus = "bad";
      S.repoMsg = window.C15Keys.friendlyError(e);
      updateKeyUi();
      return;
    }
    S.repoBackupText = text;
    S.repoStatus = "ready";
    updateKeyUi();
  }

  function updateKeyUi() {
    const st = document.getElementById("keys-repo-status");
    const row = document.getElementById("keys-repo-row");
    if (!st || !row) return;
    if (S.repoStatus === "idle" || S.repoStatus === "loading") { st.textContent = "저장소 백업 파일 확인 중…"; row.hidden = true; return; }
    if (S.repoStatus === "none") { st.textContent = "저장소에 keys.enc.json 없음 — 키를 직접 저장하면 돼."; row.hidden = true; return; }
    if (S.repoStatus === "offline") { st.textContent = "저장소 백업 파일을 확인하지 못했어(오프라인·차단). 아래 붙여넣기로 불러올 수 있어."; row.hidden = true; return; }
    if (S.repoStatus === "bad") { st.textContent = "저장소 keys.enc.json 을 읽을 수 없어: " + (S.repoMsg || ""); row.hidden = true; return; }
    if (S.repoStatus === "error") { st.textContent = "저장소 백업 파일을 읽지 못했어."; row.hidden = true; return; }
    if (S.repoStatus === "ready") {
      const kb = Math.max(1, Math.round((S.repoBackupText.length / 1024) * 10) / 10);
      st.textContent = `저장소에 암호화된 키 파일 있음 · ${kb}KB — 비밀번호를 넣고 불러와`;
      row.hidden = false;
    }
  }

  function setKeyLine(text, kind) {
    const line = document.getElementById("key-status-line");
    if (line) { line.textContent = text; line.className = "kp-status-line " + (kind || ""); }
  }

  function notifyKeyChanged() {
    try { if (window.StudyMode && typeof window.StudyMode.refreshKey === "function") window.StudyMode.refreshKey(); } catch { /* */ }
  }

  function handleKeySave() {
    const inp = document.getElementById("gemini-key-input");
    const v = String((inp && inp.value) || "").trim();
    if (v.length < 20) {
      setKeyLine("키가 너무 짧아. AI Studio에서 받은 키 전체를 붙여 넣어 줘.", "err");
      return;
    }
    savePref(GKEY, v);
    toast(`🔑 Gemini 키를 저장했어 · 끝 4자리 ${v.slice(-4)} (이 브라우저에만)`);
    notifyKeyChanged();
    renderHome();
  }

  async function handleKeyDelete() {
    delPref(GKEY);
    toast("저장한 Gemini 키를 지웠어. 이제 자가 채점으로 진행돼.");
    notifyKeyChanged();
    renderHome();
  }

  async function loadEncryptedKeys(text, pw, sourceLabel) {
    if (!text || !text.trim()) { setKeyLine("암호문이 비어 있어. keys.enc.json 내용을 붙여넣어 줘.", "err"); return; }
    if (!pw) { setKeyLine("백업 비밀번호를 넣어 줘.", "err"); return; }
    try {
      const payload = await window.C15Keys.decryptKeys({ password: pw, text: text.trim() });
      const k = payload && payload.keys ? String(payload.keys.gemini || "").trim() : "";
      if (!k) { setKeyLine("복호화는 됐는데 Gemini 키가 들어 있지 않아.", "err"); return; }
      const prev = geminiKey();
      if (prev && prev !== k) {
        const ok = await openConfirm({
          title: "이 기기의 키를 바꿀까?",
          message: "이 브라우저에 저장된 Gemini 키를 백업 파일의 키로 바꿔. 되돌리려면 지금 키를 먼저 백업해 둬.",
          okText: "바꾸기", cancelText: "취소"
        });
        if (!ok) { setKeyLine("취소했어. 기존 키는 그대로야.", ""); return; }
      }
      savePref(GKEY, k);
      toast(`🔓 ${sourceLabel}에서 Gemini 키 ${k.slice(-4)}를 불러왔어`);
      notifyKeyChanged();
      renderHome();
    } catch (e) {
      setKeyLine("불러오지 못했어: " + window.C15Keys.friendlyError(e), "err");
    }
  }

  /* ── 이벤트 ── */
  function onAppClick(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const app = document.getElementById("app");
    if (!app || !app.contains(el)) return;
    const action = el.dataset.action;
    switch (action) {
      case "theme-toggle": cycleTheme(); break;
      case "key-save": handleKeySave(); break;
      case "key-delete": handleKeyDelete(); break;
      case "repo-load": {
        const pw = (document.getElementById("keys-repo-pw") || {}).value || "";
        loadEncryptedKeys(S.repoBackupText, pw, "저장소 keys.enc.json");
        break;
      }
      case "paste-load": {
        const text = (document.getElementById("keys-paste") || {}).value || "";
        const pw = (document.getElementById("keys-paste-pw") || {}).value || "";
        loadEncryptedKeys(text, pw, "붙여넣은 암호문");
        break;
      }
      default: break;
    }
  }

  /* ── ☁ GitHub 진척도 동기화 반영 (sync.js → progresssync:applied) ──
   * 바뀐 키(detail.keys) 중 학습 화면을 실제로 바꾸는 키(국어·과학 진행도·포카)만 반영한다.
   * 공부 시간(study_lab_time_v1) 타이머 틱·함보카 vocab·별표·영수증만 바뀐 동기화
   * (예: 다른 탭에서 5초마다 올라가는 타이머 틱 → storage 이벤트)로는
   * 보고 있는 학습 화면을 다시 그리지 않는다 — 서술형 textarea 입력 중 화면이 통째로
   * 갈아끼워져 한글 입력이 씹히고 포커스·스크롤이 튀던 원인(2026-12-20). */
  var STUDY_SYNC_KEYS = ["study_lab_study_korean_v1", "study_lab_study_science_v1", "study_lab_poca_v1", "study_lab_hanja_v1", "study_lab_geom_viewed_v1"];
  function isTextInputFocused(root) {
    var ae = document.activeElement;
    if (!ae) return false;
    if (root && !root.contains(ae)) return false;
    var tag = String(ae.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      var type = String(ae.getAttribute("type") || "text").toLowerCase();
      return ["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image", "hidden"].indexOf(type) < 0;
    }
    return ae.isContentEditable === true;
  }
  window.addEventListener("progresssync:applied", function (ev) {
    var keys = ev && ev.detail && Array.isArray(ev.detail.keys) ? ev.detail.keys : null;
    try { if (window.StudyReward && typeof window.StudyReward.reload === "function") window.StudyReward.reload(); } catch (e) { /* */ }
    try { if (window.Poca && typeof window.Poca.reload === "function") window.Poca.reload(); } catch (e) { /* */ }
    var app = document.getElementById("app");
    var cls = app ? (app.className || "") : "";
    var studyRelevant = !keys || keys.some(function (k) { return STUDY_SYNC_KEYS.indexOf(k) >= 0; });
    if (!studyRelevant) return;
    if (/\bstudy\b/.test(cls)) {
      try { if (window.StudyMode && typeof window.StudyMode.reload === "function") window.StudyMode.reload(); } catch (e) { /* */ }
      return;
    }
    if (/\bhome\b/.test(cls)) {
      /* 홈에서도 Gemini 키·붙여넣기 칸에 입력 중이면 통째로 다시 그리지 않는다 */
      if (isTextInputFocused(app)) return;
      try { if (window.StudyMode && typeof window.StudyMode.refreshData === "function") window.StudyMode.refreshData(); } catch (e) { /* */ }
      renderHome();
    }
  });

  /* ── Android WebView 당겨서 새로고침(SwipeRefreshLayout) 대응 ──
   * SwipeRefreshLayout 은 WebView.canScrollVertically(-1) 이 false 일 때(=문서가 맨 위일 때)
   * 아래로 쓸어내리는 제스처를 가로채 webView.reload() 를 부른다. 이 값은 문서(root scroller)의
   * 스크롤 오프셋만 보므로, 모달처럼 내부 div(overflow-y:auto)만 스크롤되는 화면에서는
   * 문서가 0 인 동안 모달을 위로 올리려는 드래그가 새로고침으로 먹힌다(2026-12-20 제보).
   * → 모달이 열려 있는 동안 문서를 2px 내려 둔 채 유지해 canScrollVertically(-1)=true 로 만들고,
   *   닫을 때 원래 스크롤 위치로 되돌린다. 모달 경계의 스크롤 전파는 CSS overscroll-behavior-y 로 차단. */
  const scrollHoldTokens = new Set();
  let scrollHoldY = 0;
  function holdScroll(token) {
    const t = token || "modal";
    if (scrollHoldTokens.has(t)) return;
    if (scrollHoldTokens.size === 0) {
      const se = document.scrollingElement || document.documentElement;
      scrollHoldY = Math.max(0, Math.round(window.scrollY || se.scrollTop || 0));
      document.documentElement.classList.add("modal-scroll-hold");
      /* 텍스트 입력칸(textarea·input)에 포커스가 있으면 문서 스크롤을 건드리지 않는다 —
       * 모바일에서 입력 중 화면이 위로 튀는 원인. */
      if ((window.scrollY || 0) < 2 && !isTextInputFocused()) window.scrollTo(0, 2);
    }
    scrollHoldTokens.add(t);
  }
  function releaseScroll(token) {
    const t = token || "modal";
    if (!scrollHoldTokens.has(t)) return;
    scrollHoldTokens.delete(t);
    if (scrollHoldTokens.size > 0) return;
    const y = scrollHoldY;
    scrollHoldY = 0;
    document.documentElement.classList.remove("modal-scroll-hold");
    window.scrollTo(0, y);
  }

  window.StudyLab = {
    holdScroll: holdScroll,
    releaseScroll: releaseScroll,
    isHoldingScroll: function () { return scrollHoldTokens.size > 0; },
    goHome: function () {
      renderHome();
      window.scrollTo(0, 0);
    },
    renderHome: renderHome,
    toast: toast,
    esc: esc,
    geminiKey: geminiKey,
    geminiModel: geminiModel,
    savePref: savePref,
    loadPref: loadPref
  };

  function boot() {
    let p = null;
    try {
      p = new URLSearchParams(location.search);
      if (p.get("keys") === "1" || (p.has("keys") && p.get("keys") !== "0")) keyPanelOpen = true;
    } catch { /* */ }
    if ("scrollRestoration" in history) { try { history.scrollRestoration = "manual"; } catch { /* */ } }
    const app = document.getElementById("app");
    app.addEventListener("click", onAppClick);
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => applyTheme(themePref());
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
    applyTheme(themePref());
    renderHome();
    // 딥링크: ?study=science|korean|hanja · ?code=SC106 · ?code=KR101 · #SC106 (answer-plz·OMR 학습지 QR과 공유)
    try {
      let code = p ? String(p.get("code") || "") : "";
      if (!code && location.hash) code = decodeURIComponent(location.hash.replace(/^#/, ""));
      code = code.trim().toUpperCase();
      let subject = p ? String(p.get("study") || p.get("subject") || "").toLowerCase() : "";
      if (/^SC\d{3}$/.test(code)) subject = "science";
      else if (/^KR\d{3}$/.test(code)) subject = "korean";
      if ((subject === "science" || subject === "korean" || subject === "hanja") && window.StudyMode && typeof window.StudyMode.open === "function") {
        window.StudyMode.open(subject, code ? { code: code } : null);
      } else if (subject === "geom") {
        location.href = "geom/";
      }
    } catch { /* */ }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
