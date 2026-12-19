/*! study-lab · 🃏 투바투 포카 조각 뽑기 + 포카 바인더(도감)
 *  의존: 없음(자체 완결) — app.js(홈 진입 카드), study.js(정답 지급)가 window.Poca를 호출한다.
 *  - 저장: localStorage "study_lab_poca_v1" = { v, pieces, awardedQuestions, completedCount, history }
 *  - 확률(합 100%): 범규 40%(N) · 태현 25%(N+) · 수빈 20%(R) · 연준 10%(SR) · 휴닝카이 5%(SSR)
 *  - 과학·국어 문제를 처음 맞히면 확률에 따라 조각 1개. 같은 문제 코드는 평생 1회만(오답 차감 없음).
 *  - 같은 멤버 4조각 = 포카 1장 완성. 초과 조각은 다음 카드 0~3/4 진행도로 이어진다.
 *  - 이미지: images/poca/*.webp (저장소 내부, 외부 CDN 없음)
 */
(function () {
  "use strict";

  const STORE_KEY = "study_lab_poca_v1";
  const IMG_DIR = "images/poca/";
  const PER_CARD = 4;
  const HISTORY_MAX = 120;

  const MEMBERS = [
    { id: "beomgyu", name: "범규", grade: "N", cls: "n", prob: 40, img: IMG_DIR + "beomgyu.webp" },
    { id: "taehyun", name: "태현", grade: "N+", cls: "np", prob: 25, img: IMG_DIR + "taehyun.webp" },
    { id: "soobin", name: "수빈", grade: "R", cls: "r", prob: 20, img: IMG_DIR + "soobin.webp" },
    { id: "yeonjun", name: "연준", grade: "SR", cls: "sr", prob: 10, img: IMG_DIR + "yeonjun.webp" },
    { id: "hueningkai", name: "휴닝카이", grade: "SSR", cls: "ssr", prob: 5, img: IMG_DIR + "hueningkai.webp" }
  ];

  /* ── helpers ── */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function memberById(id) {
    for (let i = 0; i < MEMBERS.length; i++) if (MEMBERS[i].id === id) return MEMBERS[i];
    return null;
  }
  function toast(msg) {
    if (window.StudyLab && typeof window.StudyLab.toast === "function") window.StudyLab.toast(msg);
  }
  function totalQuestionCount() {
    let n = 0;
    try {
      if (window.SCIENCE_STUDY && Array.isArray(window.SCIENCE_STUDY.questions)) n += window.SCIENCE_STUDY.questions.length;
      if (window.KOREAN_STUDY && Array.isArray(window.KOREAN_STUDY.questions)) n += window.KOREAN_STUDY.questions.length;
    } catch (e) { /* 데이터 없음 */ }
    return n || 46;
  }

  /* ── state ── */
  let mem = null;        // 정규화된 상태 캐시
  let layer = null;      // null | "binder" | "zoom" | "award"
  let zoomId = null;
  let awardRes = null;

  function emptyState() {
    const pieces = {};
    MEMBERS.forEach((m) => { pieces[m.id] = 0; });
    return { v: 1, pieces: pieces, awardedQuestions: {}, completedCount: 0, history: [] };
  }
  function totalOf(st, m) { return Math.max(0, Math.floor(Number(st.pieces[m.id]) || 0)); }
  function totalPieces(st) { return MEMBERS.reduce((s, m) => s + totalOf(st, m), 0); }
  function totalCompleted(st) { return MEMBERS.reduce((s, m) => s + Math.floor(totalOf(st, m) / PER_CARD), 0); }
  function earnedCount(st) { return Object.keys(st.awardedQuestions || {}).length; }

  function normalize(raw) {
    const st = emptyState();
    if (!raw || typeof raw !== "object") return st;
    if (raw.pieces && typeof raw.pieces === "object") {
      MEMBERS.forEach((m) => { st.pieces[m.id] = Math.max(0, Math.floor(Number(raw.pieces[m.id]) || 0)); });
    }
    if (Array.isArray(raw.awardedQuestions)) {
      raw.awardedQuestions.forEach((k) => { const c = String(k || "").trim().toUpperCase(); if (c) st.awardedQuestions[c] = {}; });
    } else if (raw.awardedQuestions && typeof raw.awardedQuestions === "object") {
      Object.keys(raw.awardedQuestions).forEach((k) => {
        const c = String(k || "").trim().toUpperCase();
        if (c) st.awardedQuestions[c] = raw.awardedQuestions[k] === true ? {} : raw.awardedQuestions[k];
      });
    }
    st.completedCount = totalCompleted(st);
    if (Array.isArray(raw.history)) st.history = raw.history.slice(0, HISTORY_MAX);
    return st;
  }

  function state() {
    if (mem) return mem;
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { raw = null; }
    mem = normalize(raw);
    return mem;
  }
  function save(st) {
    st.completedCount = totalCompleted(st);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) { /* 저장소 차단 → 메모리 유지 */ }
  }

  /* ── 확률 뽑기 ──
   * rand ∈ [0, 1) → 0~99 정수 눈금으로 40 / 25 / 20 / 10 / 5 구간 배분(경계값 명확).
   *  [0,40) 범규 · [40,65) 태현 · [65,85) 수빈 · [85,95) 연준 · [95,100) 휴닝카이 */
  function drawMember(rand) {
    let r = (typeof rand === "number" && isFinite(rand)) ? rand : Math.random();
    if (r < 0) r = 0;
    if (r >= 1) r = 0.9999999999;
    const roll = Math.floor(r * 100);
    let acc = 0;
    for (let i = 0; i < MEMBERS.length; i++) {
      acc += MEMBERS[i].prob;
      if (roll < acc) return MEMBERS[i];
    }
    return MEMBERS[MEMBERS.length - 1];
  }

  /* ── 조각 지급 ──
   * award(code, opts?) → 지급 결과 객체 | 이미 지급된 문제·빈 코드면 null
   * opts.rand 는 테스트용 고정 난수(0~1), 실제 호출은 생략. */
  function award(code, opts) {
    const o = opts || {};
    const key = String(code == null ? "" : code).trim().toUpperCase();
    if (!key) return null;
    const st = state();
    if (Object.prototype.hasOwnProperty.call(st.awardedQuestions, key)) return null;
    const m = drawMember(o.rand);
    const before = totalOf(st, m);
    const after = before + 1;
    const cardCount = Math.floor(after / PER_CARD);
    const progress = after % PER_CARD;
    const justCompleted = progress === 0;
    const now = Date.now();

    st.pieces[m.id] = after;
    st.awardedQuestions[key] = { member: m.id, at: now };
    const rec = {
      code: key, member: m.id, grade: m.grade, total: after,
      progress: progress, completed: justCompleted, cardCount: cardCount, at: now
    };
    st.history.unshift(rec);
    if (st.history.length > HISTORY_MAX) st.history.length = HISTORY_MAX;
    st.completedCount = totalCompleted(st);
    save(st);

    return {
      code: key, member: m.id, name: m.name, grade: m.grade, cls: m.cls, prob: m.prob,
      total: after, progress: progress, completed: justCompleted, cardCount: cardCount,
      completedCount: st.completedCount
    };
  }

  /* ── HTML 조각 ── */
  function quadHTML(m, litCount, freshIdx) {
    let out = "";
    for (let i = 0; i < PER_CARD; i++) {
      const open = i < litCount;
      const fresh = typeof freshIdx === "number" && freshIdx === i;
      out += `<span class="poca-q q${i} ${open ? "open" : "locked"}${fresh ? " fresh" : ""}">`
        + `<span class="poca-q-img" style="background-image:url('${m.img}')"></span>`
        + (open ? "" : `<span class="poca-q-lock" aria-hidden="true">🔒</span>`)
        + `</span>`;
    }
    return out;
  }
  function sparkHTML() {
    return `<i class="poca-spark s1" aria-hidden="true">✦</i><i class="poca-spark s2" aria-hidden="true">✦</i><i class="poca-spark s3" aria-hidden="true">✦</i>`;
  }
  function artBlock(m, litCount, freshIdx, complete) {
    return `<span class="poca-art g-${m.cls}${complete ? " complete" : " mosaic"}">`
      + quadHTML(m, litCount, freshIdx)
      + (complete ? `<span class="poca-holo" aria-hidden="true"></span>` : "")
      + (complete && (m.cls === "sr" || m.cls === "ssr") ? sparkHTML() : "")
      + `<span class="poca-grade-badge g-${m.cls}">${esc(m.grade)}</span>`
      + `<span class="poca-prob">${m.prob}%</span>`
      + (complete ? `<span class="poca-done-tag">✦ 완성 ✦</span>` : "")
      + `</span>`;
  }

  function cardHTML(st, m) {
    const total = totalOf(st, m);
    const completed = Math.floor(total / PER_CARD);
    const rem = total % PER_CARD;
    const isDone = completed > 0;
    const lit = isDone ? 4 : rem;
    const progText = isDone ? `완성! ×${completed}${rem ? ` · 다음 ${rem}/4` : ""}` : `${rem}/4 조각`;
    const aria = `${m.name} ${m.grade} · ${progText}`;
    const dots = [0, 1, 2, 3].map((i) => `<i class="${i < (isDone ? 4 : rem) ? "on" : ""}"></i>`).join("");
    return `<button type="button" class="poca-card g-${m.cls} ${isDone ? "complete" : "incomplete"}" data-poca-action="card" data-m="${m.id}" aria-label="${esc(aria)}">`
      + artBlock(m, lit, -1, isDone)
      + `<span class="poca-meta">`
      + `<span class="poca-name-row"><b class="poca-name">${esc(m.name)}</b><span class="poca-pct">확률 ${m.prob}%</span></span>`
      + `<span class="poca-prog ${isDone ? "done" : ""}">${esc(progText)}</span>`
      + `<span class="poca-dots" aria-hidden="true">${dots}</span>`
      + `</span></button>`;
  }

  function historyHTML(st) {
    const hs = (st.history || []).slice(0, 6);
    if (!hs.length) {
      return `<div class="poca-history"><div class="poca-history-title">📜 최근 뽑은 조각</div><p class="poca-history-empty">아직 뽑은 조각이 없어. 과학·국어 문제를 맞히면 여기에 쌓여!</p></div>`;
    }
    const items = hs.map((h) => {
      const m = memberById(h.member);
      if (!m) return "";
      return `<li class="g-${m.cls}"><span class="poca-hist-code">${esc(h.code || "")}</span><span class="poca-hist-name">${esc(m.name)}</span><span class="poca-grade-badge g-${m.cls} mini">${esc(m.grade)}</span>${h.completed ? `<span class="poca-hist-done">🎊 완성</span>` : ""}</li>`;
    }).join("");
    return `<div class="poca-history"><div class="poca-history-title">📜 최근 뽑은 조각</div><ul class="poca-hist-list">${items}</ul></div>`;
  }

  function binderHTML(st) {
    const done = totalCompleted(st);
    const total = totalPieces(st);
    const earned = earnedCount(st);
    const qTotal = totalQuestionCount();
    return `<div class="modal-overlay poca-overlay" data-poca-backdrop>
      <div class="modal poca-binder" role="dialog" aria-modal="true" aria-label="포카 바인더">
        <div class="poca-head">
          <div class="poca-head-main">
            <div class="poca-kicker">TXT POCA BINDER</div>
            <h3>🃏 포카 바인더</h3>
          </div>
          <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="바인더 닫기">✕</button>
        </div>
        <div class="poca-stats">
          <span class="poca-stat"><b>${done}</b><i>완성 카드</i></span>
          <span class="poca-stat"><b>${total}</b><i>모은 조각</i></span>
          <span class="poca-stat"><b>${earned}/${qTotal}</b><i>보상 문항</i></span>
        </div>
        <p class="poca-rule">문제를 처음 맞히면 확률에 따라 <b>조각 1개</b>! 같은 멤버 <b>4조각</b>을 모으면 포카 1장 완성. 완성 카드를 탭하면 크게 볼 수 있어.</p>
        <div class="poca-grid">${MEMBERS.map((m) => cardHTML(st, m)).join("")}</div>
        ${historyHTML(st)}
        <button type="button" class="btn primary big poca-close-btn" data-poca-action="close">닫기</button>
      </div>
    </div>`;
  }

  function zoomHTML(st, m) {
    const total = totalOf(st, m);
    const completed = Math.floor(total / PER_CARD);
    const rem = total % PER_CARD;
    const isDone = completed > 0;
    const prog = isDone ? `완성! ×${completed}${rem ? ` · 다음 ${rem}/4` : ""}` : `${rem}/4 조각`;
    return `<div class="modal-overlay poca-overlay poca-zoom-overlay" data-poca-backdrop>
      <div class="modal poca-zoom g-${m.cls}" role="dialog" aria-modal="true" aria-label="${esc(m.name)} 포카 크게 보기">
        <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="크게 보기 닫기">✕</button>
        <div class="poca-zoom-card g-${m.cls} ${isDone ? "complete" : "incomplete"}">
          ${artBlock(m, isDone ? 4 : rem, -1, isDone)}
        </div>
        <div class="poca-zoom-info">
          <div class="poca-zoom-name">${esc(m.name)}</div>
          <div class="poca-zoom-sub"><span class="poca-grade-badge g-${m.cls}">${esc(m.grade)}</span><span class="poca-zoom-prob">출현 확률 ${m.prob}%</span></div>
          <div class="poca-zoom-prog ${isDone ? "done" : ""}">${esc(prog)}</div>
          <div class="poca-zoom-quote">${isDone ? "✦ 홀로그램이 반짝이는 완성 포카 ✦" : `아직 ${rem}/4 조각 · ${PER_CARD - rem}조각 더 모으면 완성!`}</div>
        </div>
        <button type="button" class="btn ghost" data-poca-action="close">닫기</button>
      </div>
    </div>`;
  }

  function awardHTML(res) {
    const m = memberById(res.member);
    if (!m) return "";
    const justDone = !!res.completed;
    const lit = justDone ? 4 : res.progress;
    const fresh = justDone ? 3 : res.progress - 1;
    const banner = justDone
      ? `<div class="poca-award-banner">✦ 4조각을 모아 <b>${esc(m.name)}</b> 포카 1장 완성! ✦</div>`
      : `<div class="poca-award-hint">2×2 조각 ${res.progress}/4 — ${PER_CARD - res.progress}조각 더 모으면 완성!</div>`;
    return `<div class="modal-overlay poca-overlay poca-award-overlay" data-poca-backdrop>
      <div class="modal poca-award g-${m.cls} ${justDone ? "is-complete" : ""}" role="dialog" aria-modal="true" aria-label="포카 조각 획득">
        <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="조각 팝업 닫기">✕</button>
        <div class="poca-award-kicker">${justDone ? "🎊 포카 완성!" : "🎉 새 포카 조각!"}</div>
        <div class="poca-award-main">
          <div class="poca-award-art ${justDone ? "complete" : "mosaic"} g-${m.cls}">
            ${quadHTML(m, lit, fresh)}
            ${justDone ? `<span class="poca-holo" aria-hidden="true"></span>` : ""}
            ${justDone && (m.cls === "sr" || m.cls === "ssr") ? sparkHTML() : ""}
          </div>
          <div class="poca-award-info">
            <div class="poca-award-name">${esc(m.name)} <span class="poca-grade-badge g-${m.cls}">${esc(m.grade)}</span></div>
            <div class="poca-award-meta">출현 확률 ${m.prob}% · ${esc(res.code)} 보상</div>
            <div class="poca-award-prog ${justDone ? "done" : ""}">${justDone ? `완성! ×${res.cardCount}` : `${res.progress}/4 조각`}</div>
            <div class="poca-award-sub">${justDone ? (res.total > PER_CARD ? `완성 카드 ×${res.cardCount} · 다음 장 ${res.total % PER_CARD}/4` : "첫 완성 카드가 도감에 반짝여!") : (res.cardCount > 0 ? `완성 카드 ×${res.cardCount} · 다음 장 ${res.progress}/4` : `다음 조각까지 ${PER_CARD - res.progress}개`)}</div>
          </div>
        </div>
        ${banner}
        <div class="poca-award-actions">
          <button type="button" class="btn ghost small" data-poca-action="binder-from-award">🃏 도감 보기</button>
          <button type="button" class="btn primary small" data-poca-action="close">계속 풀기</button>
        </div>
      </div>
    </div>`;
  }

  /* ── 진입 버튼(홈 · 공부 화면) ── */
  function homeEntryHTML() {
    const st = state();
    const done = totalCompleted(st);
    const total = totalPieces(st);
    const q = earnedCount(st);
    return `<button type="button" class="poca-entry" data-poca-action="open" aria-label="포카 바인더 열기 — 완성 ${done}장, 모은 조각 ${total}개">
      <span class="poca-entry-ico" aria-hidden="true">🃏</span>
      <span class="poca-entry-main"><b>포카 바인더 <span class="poca-entry-tag">TXT</span></b><span class="poca-entry-sub">완성 ${done}장 · 조각 ${total}개 · 보상 문항 ${q}/${totalQuestionCount()}</span></span>
      <span class="poca-entry-go">열기 →</span>
    </button>`;
  }
  function studyBadgeHTML() {
    const st = state();
    const done = totalCompleted(st);
    return `<button type="button" class="poca-head-btn" data-poca-action="open" aria-label="포카 바인더 열기 — 완성 ${done}장"><span class="phb-ico" aria-hidden="true">🃏</span><span class="phb-label">도감</span><span class="phb-count">${done}</span></button>`;
  }

  /* ── 레이어(바인더 · 확대 · 획득 팝업) ── */
  function ensureRoot() {
    let r = document.getElementById("poca-root");
    if (!r) { r = document.createElement("div"); r.id = "poca-root"; document.body.appendChild(r); }
    return r;
  }
  function renderLayer() {
    const root = ensureRoot();
    if (!layer) { root.innerHTML = ""; return; }
    const st = state();
    if (layer === "binder") root.innerHTML = binderHTML(st);
    else if (layer === "zoom") { const m = memberById(zoomId); root.innerHTML = m ? zoomHTML(st, m) : ""; }
    else if (layer === "award") root.innerHTML = awardRes ? awardHTML(awardRes) : "";
  }
  function focusClose() {
    try {
      const root = document.getElementById("poca-root");
      const btn = root && root.querySelector(".poca-x");
      if (btn && btn.focus) btn.focus({ preventScroll: true });
    } catch (e) { /* */ }
  }
  function openBinder() { layer = "binder"; zoomId = null; renderLayer(); focusClose(); }
  function openZoom(id) { layer = "zoom"; zoomId = id; renderLayer(); focusClose(); }
  function showAward(res) { if (!res) return; awardRes = res; layer = "award"; zoomId = null; renderLayer(); focusClose(); }
  function closeLayer() {
    if (layer === "zoom") { layer = "binder"; zoomId = null; renderLayer(); focusClose(); return; }   // 크게 보기 닫기 → 바인더로
    layer = null; zoomId = null; awardRes = null; renderLayer();
  }

  function onCard(id) {
    const m = memberById(id);
    if (!m) return;
    const st = state();
    const total = totalOf(st, m);
    const completed = Math.floor(total / PER_CARD);
    if (completed > 0) { openZoom(id); return; }
    const rem = total % PER_CARD;
    toast(`아직 ${rem}/4 조각! ${PER_CARD - rem}조각 더 모으면 ${m.name} 포카가 완성돼.`);
  }

  /* ── 이벤트 ── */
  function onDocClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const el = t.closest("[data-poca-action]");
    if (!el) {
      if (t.getAttribute && t.getAttribute("data-poca-backdrop") !== null) closeLayer();
      return;
    }
    const act = el.getAttribute("data-poca-action");
    if (act === "open" || act === "binder" || act === "binder-from-award") { openBinder(); return; }
    if (act === "close") { closeLayer(); return; }
    if (act === "card") { onCard(el.getAttribute("data-m")); return; }
  }
  function onDocKey(e) {
    if (e.key === "Escape" && layer) closeLayer();
  }

  function init() {
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onDocKey);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.Poca = {
    STORE_KEY: STORE_KEY,
    PER_CARD: PER_CARD,
    MEMBERS: MEMBERS,
    memberById: memberById,
    drawMember: drawMember,
    award: award,
    showAward: showAward,
    openBinder: openBinder,
    closeLayer: closeLayer,
    homeEntryHTML: homeEntryHTML,
    studyBadgeHTML: studyBadgeHTML,
    getState: function () { return JSON.parse(JSON.stringify(state())); },
    reload: function () { mem = null; },
    summarize: function (st) {
      const s = st || state();
      return MEMBERS.map((m) => {
        const total = totalOf(s, m);
        return { id: m.id, name: m.name, grade: m.grade, prob: m.prob, total: total, completed: Math.floor(total / PER_CARD), progress: total % PER_CARD };
      });
    },
    totalCompleted: function () { return totalCompleted(state()); },
    totalPieces: function () { return totalPieces(state()); },
    isAwarded: function (code) { return Object.prototype.hasOwnProperty.call(state().awardedQuestions, String(code == null ? "" : code).trim().toUpperCase()); }
  };
})();
