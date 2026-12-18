/*! study-lab · 국어·과학 계단식 레벨테스트 앱 (single page, no build)
 *  의존: questions-science.js / questions-korean.js / keys.js(C15Keys) / gemini.js(StudyGemini)
 */
(function () {
  "use strict";

  const TESTS = { science: window.SCIENCE_TEST, korean: window.KOREAN_TEST };
  const GKEY = "c15_gemini_key";          // c15-printer 와 공유하는 Gemini 키 저장소
  const GMODEL = "c15_gemini_model";      // c15-printer 와 공유하는 모델 선택
  const NUM = ["①", "②", "③", "④", "⑤"];
  const LAST_KEY = (s) => "study_lab_last_" + s;

  /* ── state ── */
  const S = {
    view: "home",          // home | quiz | result
    homeTab: "test",       // test (레벨테스트) | study (개념·연습 공부)
    subject: null,         // science | korean
    index: 0,
    answers: {},           // qid -> choice index | essay text
    essayGrades: {},       // qid -> {source:'ai'|'self', level, score, met?, criteria?, feedback?}
    ai: { status: "idle", message: "" },   // idle | loading | done | error | nokey | blank | saved
    reviewAllOpen: false,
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
  function fmtPts(n) {
    const v = Number(n) || 0;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }
  function josa(word, withBatchim, withoutBatchim) {
    const s = String(word || "");
    if (!s) return withBatchim;
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return withBatchim;
    return ((c - 0xac00) % 28) ? withBatchim : withoutBatchim;
  }
  function getTest(subject) { return TESTS[subject]; }
  function currentQuestion() { return getTest(S.subject).questions[S.index]; }
  function isAnswered(q) {
    const a = S.answers[q.id];
    return q.type === "choice" ? a !== undefined && a !== null : !!(a && String(a).trim());
  }
  function dateLabel(ts) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${hh}:${mm}`;
  }

  /* ── scoring ── */
  function computeResult(subject, answers, essayGrades) {
    const test = getTest(subject);
    const perLevel = {};
    test.levels.forEach((l) => {
      perLevel[l.level] = { level: l.level, got: 0, total: 0, correctChoice: 0, choiceTotal: 0, essayGot: 0, essayTotal: 0, pct: 0 };
    });
    let got = 0;
    const max = test.questions.length;
    const rows = test.questions.map((q, i) => {
      const pl = perLevel[q.level];
      pl.total += 1;
      if (q.type === "choice") {
        pl.choiceTotal += 1;
        const chosen = Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : null;
        const ok = chosen === q.answer;
        if (ok) { pl.got += 1; pl.correctChoice += 1; got += 1; }
        return { q, i, type: "choice", chosen, ok, points: ok ? 1 : 0, max: 1 };
      }
      pl.essayTotal += 1;
      const g = essayGrades && essayGrades[q.id] ? essayGrades[q.id] : null;
      const pts = g && typeof g.score === "number" ? Math.max(0, Math.min(1, g.score)) : 0;
      pl.got += pts;
      pl.essayGot += pts;
      got += pts;
      return { q, i, type: "essay", answer: String((answers && answers[q.id]) || "").trim(), grade: g, points: pts, max: 1 };
    });
    Object.keys(perLevel).forEach((k) => {
      const pl = perLevel[k];
      pl.pct = pl.total ? Math.round((pl.got / pl.total) * 100) : 0;
    });
    return { subject, test, rows, perLevel, got, max, pct: Math.round((got / max) * 100) };
  }

  /* ── diagnosis ── */
  function diagnoseScience(res) {
    const test = res.test;
    const pl = res.perLevel;
    const lv = (n) => test.levels.find((l) => l.level === n);
    let reach = 0;
    for (let n = 1; n <= 5; n++) { if (pl[n].got >= 2) reach = n; else break; }
    const gap = reach < 5 ? reach + 1 : null;
    let reachText;
    if (reach === 0) reachText = "아직 1단계(초6 기본) 미통과";
    else if (reach === 5) reachText = "도달: 5단계(심화)까지 통과";
    else reachText = `도달: ${reach}단계(${lv(reach).name}) 통과 · ${gap}단계부터 보완`;

    let headline;
    if (gap === null) headline = "5단계(중등 심화·통합과학 맛보기)까지 통과! 중등 과학 전 범위가 탄탄해.";
    else if (reach === 0) headline = "초6 기본 개념부터 빈틈이 있어. 기초 용어부터 차근차근 다시 잡자.";
    else headline = `${lv(reach).name}까지는 통과! ${lv(gap).name} 단계부터 빈틈이 보여.`;

    const items = [];
    const fulls = [1, 2, 3, 4, 5].filter((n) => pl[n].got === pl[n].total);
    if (fulls.length) items.push({ icon: "✅", text: `만점 단계: ${fulls.map((n) => `${n}단계(${lv(n).name})`).join(" · ")}` });

    const gapTip = {
      1: "초6 기본(용해·용액, 빛의 굴절, 생물 분류) 개념부터 빈틈 확인",
      2: "1단계는 통과했지만 중1 용어부터 빈틈 확인 — 물질의 상태 변화, 힘의 평형, 광합성",
      3: "중2 개념에서 흔들 — 전기 회로(옴의 법칙), 이온과 화합물, 소화와 순환부터 빈틈 확인",
      4: "중3 개념에서 흔들 — 운동·위치 에너지 보존, 질량 보존과 화학 반응식, 유전 기초부터 빈틈 확인",
      5: "중등 개념은 잡혔어. 심화(그래프·표 자료 해석, 통합과학 연결)에서 한 번 더 다듬자"
    };
    if (gap) items.push({ icon: "⚠️", text: gapTip[gap] });
    else items.push({ icon: "✅", text: "모든 단계 통과 — 고등 통합과학 선행으로 넘어가도 좋아. 틀린 심화 개념만 확인해." });

    const almost = [1, 2, 3, 4, 5].filter((n) => gap !== null && n < gap && pl[n].got === 2);
    if (almost.length) items.push({ icon: "📎", text: `아슬아슬하게 통과한 단계: ${almost.map((n) => `${n}단계(${lv(n).name}) ${fmtPts(pl[n].got)}/${pl[n].total}`).join(" · ")} — 틀린 개념은 정리해 두자.` });

    const wrongs = res.rows.filter((r) => r.type === "choice" && !r.ok);
    if (wrongs.length) items.push({ icon: "📌", text: `다시 볼 개념: ${wrongs.map((r) => `${r.q.topic}(${r.q.id})`).join(" · ")}` });
    else items.push({ icon: "🎉", text: "틀린 문항이 없어! 전 문항 정답이야." });

    return { reach, reachText, headline, items };
  }

  function diagnoseKorean(res) {
    const test = res.test;
    const pl = res.perLevel;
    const lv = (n) => test.levels.find((l) => l.level === n);
    const need = (n) => (n === 4 ? 3 : 2);
    let reach = 0;
    for (let n = 1; n <= 4; n++) { if (pl[n].got >= need(n)) reach = n; else break; }
    let reachText;
    if (reach === 0) reachText = "아직 1단계(초6~중1 어휘·문맥) 미통과";
    else if (reach === 4) reachText = "도달: 4단계(비문학·서술형)까지 통과";
    else reachText = `도달: ${reach}단계(${lv(reach).name}) 통과 · ${reach + 1}단계부터 보완`;

    const weak = [1, 2, 3, 4].filter((n) => pl[n].got < need(n));
    const strong = [1, 2, 3, 4].filter((n) => pl[n].got >= need(n));
    let headline;
    if (reach === 4) {
      headline = "4단계(비문학·서술형)까지 통과! 중3~고1 수준의 독해력과 근거 서술이 탄탄해.";
    } else if (weak.indexOf(1) >= 0) {
      headline = "기본 어휘·문맥 파악부터 빈틈이 있어. 중1 국어 기본기부터 다시 잡자.";
    } else if (strong.length && weak.length) {
      const s = strong.map((n) => lv(n).shortName).join("·");
      const w = weak.map((n) => lv(n).shortName).join("·");
      headline = `${s}${josa(s, "은", "는")} 탄탄한데, ${w}${josa(w, "이", "가")} 약해.`;
    } else {
      headline = `${lv(reach + 1).name} 단계 보완이 필요해.`;
    }

    const items = [];
    const levelHi = {
      1: "핵심 어휘·문맥 파악·문장 호응 OK",
      2: "품사·문장 성분·음운 변동 OK",
      3: "표현법·화자 태도·시점·심경 OK",
      4: "비문학 독해·근거 서술 OK"
    };
    strong.forEach((n) => {
      if (pl[n].got === pl[n].total || pl[n].got >= pl[n].total - 0.5) {
        items.push({ icon: "✅", text: `${n}단계(${lv(n).name}) ${fmtPts(pl[n].got)}/${pl[n].total} — ${levelHi[n]}` });
      }
    });
    const tip = {
      1: "어휘·문맥: 낱말 뜻을 문맥에 맞게 고르는 힘과 주어-서술어 호응부터 점검",
      2: "문법: 품사(형태·기능·의미), 문장 성분, 음운 변동(비음화·ㄴ 첨가) 구분 정리",
      3: "문학: 시의 표현법(비유·반어)과 화자의 태도, 소설의 시점·심경 변화 구분",
      4: "비문학: 중심 화제와 세부 내용 일치(과장·반대 함정) 확인 + 지문 근거를 1~2문장으로 쓰는 연습"
    };
    weak.forEach((n) => items.push({ icon: "⚠️", text: tip[n] }));

    const mc4 = res.rows.filter((r) => r.type === "choice" && r.q.level === 4);
    const mcGot = mc4.filter((r) => r.ok).length;
    const es = res.rows.filter((r) => r.type === "essay");
    const essayGot = es.reduce((s, r) => s + r.points, 0);
    const essayGraded = es.some((r) => !!r.grade);
    if (essayGot < 1 && essayGraded) {
      items.push({ icon: "✍️", text: "서술형이 약해: 모범 답안처럼 ‘실험 사례 + 무엇이 바뀌었는지’를 한두 문장으로 묶어 쓰는 연습을 해 보자." });
    } else if (essayGot < 1 && S.ai && S.ai.status === "loading") {
      items.push({ icon: "🤖", text: "서술형 2문항은 Gemini가 채점 중이야 — 끝나면 점수와 피드백이 여기와 서술형 칸에 반영돼." });
    } else if (essayGot < 1 && !essayGraded) {
      items.push({ icon: "✍️", text: "서술형 2문항은 아직 채점 전이야 — 위 서술형 칸에서 모범 답안을 보고 채점 기준을 체크해 줘." });
    } else if (mcGot === 3 && essayGot >= 1 && weak.indexOf(4) >= 0) {
      items.push({ icon: "📖", text: "지문 이해는 좋은데 서술형 점수가 낮아 — 근거 문장을 그대로 옮기지 말고 내 말로 1~2문장에 묶어 쓰자." });
    } else if (mcGot < 3 && essayGot >= 1) {
      items.push({ icon: "📖", text: "서술은 되는데 객관식 선택지 함정에서 실수 — 글에 없는 내용이나 지나친 단정(과장·반대)을 고르지 않았는지 확인하자." });
    }

    const wrongs = res.rows.filter((r) => r.type === "choice" && !r.ok);
    if (wrongs.length) items.push({ icon: "📌", text: `틀린 문항: ${wrongs.map((r) => `${r.i + 1}번(${r.q.topic})`).join(" · ")}` });
    else items.push({ icon: "🎉", text: "객관식 12문항을 모두 맞혔어!" });

    return { reach, reachText, headline, items };
  }

  function diagnose(subject, res) { return subject === "science" ? diagnoseScience(res) : diagnoseKorean(res); }

  /* ── 최근 결과 저장 ── */
  function saveLastResult() {
    if (!S.subject) return;
    try {
      localStorage.setItem(LAST_KEY(S.subject), JSON.stringify({ ts: Date.now(), answers: S.answers, essayGrades: S.essayGrades }));
    } catch { /* */ }
  }
  function readLast(subject) {
    const raw = loadPref(LAST_KEY(subject), "");
    if (!raw) return null;
    try {
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object" || !o.answers) return null;
      return { ts: o.ts || Date.now(), answers: o.answers || {}, essayGrades: o.essayGrades || {} };
    } catch { return null; }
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

  /* ── 홈 ── */
  function renderKeyPanelHTML() {
    const key = geminiKey();
    return `<details class="key-panel" id="key-panel" ${keyPanelOpen ? "open" : ""}>
      <summary><span>🔑 AI 서술형 채점 키 (Gemini)</span><span class="kp-status ${key ? "ok" : ""}">${key ? `저장됨 · 끝 4자리 ${esc(key.slice(-4))}` : "없음 · 자가 채점 가능"}</span></summary>
      <div class="kp-body">
        <p class="kp-desc">국어 서술형 2문항을 Gemini가 채점해 줘. c15-printer와 같은 키(<code>c15_gemini_key</code>)를 이 브라우저에만 저장해. 키가 없어도 모범 답안·채점 기준으로 자가 채점할 수 있어.</p>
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

  function renderHome() {
    const app = document.getElementById("app");
    app.className = "wrap home";
    const sci = TESTS.science, kor = TESTS.korean;
    const sciSteps = sci.levels.map((l) => `<span class="sc-step">${esc(l.name)}</span>`).join("");
    const korSteps = kor.levels.map((l) => `<span class="sc-step">${esc(l.shortName)}</span>`).join("");
    const tab = S.homeTab === "study" ? "study" : "test";

    const lastCards = [];
    ["science", "korean"].forEach((sub) => {
      const snap = readLast(sub);
      if (!snap) return;
      const res = computeResult(sub, snap.answers, snap.essayGrades);
      const t = getTest(sub);
      lastCards.push(`<button type="button" class="last-btn" data-action="open-last" data-subject="${sub}">
        <span class="lb-emoji">${t.emoji}</span>
        <span class="lb-main"><span class="lb-title">${esc(t.title)}</span><span class="lb-sub">${dateLabel(snap.ts)} · 정답률 ${res.pct}%</span></span>
        <span class="lb-score">${fmtPts(res.got)}/${res.max}</span>
      </button>`);
    });
    const lastHtml = lastCards.length ? `<div class="home-section-title">최근 결과</div><div class="last-list">${lastCards.join("")}</div>` : "";

    const testHtml = `
      <section class="subject-cards" aria-label="과목 선택">
        <button type="button" class="subject-card sci" data-action="start" data-subject="science">
          <div class="sc-top"><span class="sc-emoji">🔬</span><span class="sc-badge">15문항 · 5단계 × 3</span></div>
          <h2>과학 계단식 레테</h2>
          <p>초6 기본 → 중1 → 중2 → 중3 → 중등 심화·통합과학 맛보기</p>
          <div class="sc-steps">${sciSteps}</div>
          <span class="sc-cta">🔬 과학 테스트 시작하기 →</span>
        </button>
        <button type="button" class="subject-card kor" data-action="start" data-subject="korean">
          <div class="sc-top"><span class="sc-emoji">📖</span><span class="sc-badge">14문항 · 4단계</span></div>
          <h2>국어 계단식 레테</h2>
          <p>핵심 어휘·문맥 → 중등 문법 → 문학 감상 → 비문학 독해 + 서술형 2문항</p>
          <div class="sc-steps">${korSteps}</div>
          <span class="sc-note">✍️ 서술형 2문항은 Gemini 키가 있으면 AI 첨삭, 없어도 모범 답안·자가 체크로 채점</span>
          <span class="sc-cta">📖 국어 테스트 시작하기 →</span>
        </button>
      </section>
      ${lastHtml}`;

    const studyHtml = (window.StudyMode && typeof window.StudyMode.renderHomeHTML === "function")
      ? window.StudyMode.renderHomeHTML()
      : `<section class="card"><p>개념·연습 공부 데이터를 불러오지 못했어. 페이지를 새로고침해 줘.</p></section>`;

    app.innerHTML = `
      <header class="hero">
        <div class="hero-kicker">STUDY-LAB · 계단식 레테 + 개념·연습 공부</div>
        <h1>🧪 국어·과학<br>학습실</h1>
        <p class="hero-sub">계단식 레테로 빈틈을 찾고,<br>개념 카드·확인 퀴즈·비문학 서술형으로 바로 채워</p>
      </header>
      <div class="home-tabs" role="tablist" aria-label="학습 모드">
        <button type="button" role="tab" class="home-tab ${tab === "test" ? "active" : ""}" data-action="home-tab" data-tab="test" aria-selected="${tab === "test"}">📝 레벨테스트</button>
        <button type="button" role="tab" class="home-tab ${tab === "study" ? "active" : ""}" data-action="home-tab" data-tab="study" aria-selected="${tab === "study"}">📖 개념·연습 공부</button>
      </div>
      ${tab === "study" ? studyHtml : testHtml}
      ${renderKeyPanelHTML()}
      <p class="home-foot">${tab === "study"
        ? "📌 공부 모드 진행 상황은 이 브라우저(localStorage)에 자동 저장돼.<br>국어 서술형 AI 첨삭과 ‘AI에게 더 물어보기’는 위의 Gemini 키를 써."
        : "📎 결과 화면의 <b>진단 결과 복사</b>를 누르면 채팅에 붙여넣어 닝닝이에게 바로 보낼 수 있어.<br>푼 답안과 최근 결과는 이 브라우저(localStorage)에만 저장돼."}</p>`;

    const kp = document.getElementById("key-panel");
    if (kp) kp.addEventListener("toggle", () => { keyPanelOpen = kp.open; });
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

  function handleKeySave() {
    const inp = document.getElementById("gemini-key-input");
    const v = String((inp && inp.value) || "").trim();
    if (v.length < 20) {
      setKeyLine("키가 너무 짧아. AI Studio에서 받은 키 전체를 붙여 넣어 줘.", "err");
      return;
    }
    savePref(GKEY, v);
    toast(`🔑 Gemini 키를 저장했어 · 끝 4자리 ${v.slice(-4)} (이 브라우저에만)`);
    renderHome();
  }

  async function handleKeyDelete() {
    delPref(GKEY);
    toast("저장한 Gemini 키를 지웠어. 이제 자가 채점으로 진행돼.");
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
      renderHome();
    } catch (e) {
      setKeyLine("불러오지 못했어: " + window.C15Keys.friendlyError(e), "err");
    }
  }

  /* ── 퀴즈 ── */
  function startTest(subject) {
    if (!TESTS[subject]) return;
    S.subject = subject;
    S.view = "quiz";
    S.index = 0;
    S.answers = {};
    S.essayGrades = {};
    S.ai = { status: "idle", message: "" };
    S.reviewAllOpen = false;
    renderQuiz();
    window.scrollTo(0, 0);
  }

  function renderQuiz() {
    const app = document.getElementById("app");
    const test = getTest(S.subject);
    const q = test.questions[S.index];
    const total = test.questions.length;
    const pct = Math.round(((S.index + 1) / total) * 100);
    const chosen = S.answers[q.id];

    app.className = "wrap " + (S.subject === "korean" ? "kor" : "sci");
    const passage = q.passageId ? test.passages[q.passageId] : null;
    const firstOfPassage = !!passage && test.questions.find((x) => x.passageId === q.passageId) === q;
    const passageOpen = !!passage && (q.type === "essay" || firstOfPassage);

    const lvls = test.levels.map((l) =>
      `<span class="pip ${l.level < q.level ? "done" : l.level === q.level ? "now" : ""}"></span>`).join("");

    let body = "";
    if (passage) {
      body += `<details class="passage" ${passageOpen ? "open" : ""}>
        <summary><span>📄</span><span>지문 · ${esc(passage.title)}</span><span class="passage-hint">탭해서 ${passageOpen ? "접기" : "펼치기"}</span></summary>
        <div class="passage-body">${passage.html}</div>
      </details>`;
    }
    if (q.box) body += q.box;
    if (q.diagram) body += `<figure class="diagram" style="margin-left:0;margin-right:0">${q.diagram}</figure>`;
    if (q.table) body += q.table;
    body += `<h2 class="q-stem">${q.stem}</h2>`;
    if (q.type === "choice") {
      body += `<div class="options" role="radiogroup" aria-label="선지">${q.options.map((o, i) =>
        `<button type="button" class="opt ${chosen === i ? "selected" : ""}" data-action="choose" data-i="${i}" role="radio" aria-checked="${chosen === i}">
          <span class="opt-num">${i + 1}</span><span class="opt-text">${esc(o)}</span>
        </button>`).join("")}</div>`;
    } else {
      body += `<textarea class="essay-input" id="essay-input" data-action="essay-input" rows="5" placeholder="여기에 1~2문장으로 답을 써 줘." maxlength="600" aria-label="서술형 답안">${esc(S.answers[q.id] || "")}</textarea>
        <div class="essay-guide">✍️ 지문에서 근거가 되는 부분을 골라 1~2문장으로 쓰세요. 제출하면 모범 답안·채점 기준이 열리고, Gemini 키가 있으면 AI가 첨삭해 줘요.</div>`;
    }

    const isLast = S.index === total - 1;
    app.innerHTML = `
      <div class="quiz-top">
        <header class="quiz-head">
          <button type="button" class="icon-btn" data-action="leave" aria-label="그만두고 나가기">✕</button>
          <div class="quiz-head-title">${test.emoji} ${esc(test.title)}</div>
          <button type="button" class="count-btn" data-action="open-grid" aria-label="문항 목록 열기">${S.index + 1}/${total}</button>
        </header>
        <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${S.index + 1}" aria-label="진행률"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="ladder" aria-hidden="true">${lvls}</div>
      </div>
      <section class="card q-card">
        <div class="q-meta">
          <span class="stage-badge">${esc(test.levels.find((l) => l.level === q.level).badge)}</span>
          <span class="topic-chip">${esc(q.topic)}</span>
          ${q.type === "essay" ? `<span class="q-type-chip">✍️ 서술형</span>` : ""}
        </div>
        ${body}
      </section>
      <footer class="quiz-foot">
        <button type="button" class="btn ghost" data-action="prev" ${S.index === 0 ? "disabled" : ""}>← 이전</button>
        ${isLast
          ? `<button type="button" class="btn primary" data-action="submit">채점하고 결과 보기 ✓</button>`
          : `<button type="button" class="btn primary" data-action="next">다음 →</button>`}
      </footer>`;
  }

  function handleChoose(idxStr) {
    const q = currentQuestion();
    const i = Number(idxStr);
    S.answers[q.id] = i;
    document.querySelectorAll(".opt").forEach((b) => {
      const sel = Number(b.dataset.i) === i;
      b.classList.toggle("selected", sel);
      b.setAttribute("aria-checked", sel ? "true" : "false");
    });
  }

  function openGrid() {
    const test = getTest(S.subject);
    const root = document.getElementById("modal-root");
    root.innerHTML = `<div class="modal-overlay" data-modal-backdrop>
      <div class="modal grid-modal" role="dialog" aria-modal="true" aria-label="문항 목록">
        <h3>문항 목록</h3>
        <p>번호를 누르면 바로 이동해. 채운 칸 = 답한 문항, 테두리 = 지금 문항</p>
        <div class="qgrid">${test.questions.map((q, i) =>
          `<button type="button" data-grid-i="${i}" class="${i === S.index ? "current" : ""} ${isAnswered(q) ? "answered" : ""}" aria-label="${i + 1}번 문항${isAnswered(q) ? " (답함)" : ""}">${i + 1}${isAnswered(q) ? '<span class="dot"></span>' : ""}</button>`).join("")}</div>
        <div class="modal-actions"><button type="button" class="btn ghost" data-modal="close">닫기</button></div>
      </div></div>`;
    const close = () => { root.innerHTML = ""; };
    root.querySelectorAll("[data-grid-i]").forEach((b) => {
      b.addEventListener("click", () => {
        S.index = Number(b.dataset.gridI);
        close();
        renderQuiz();
        window.scrollTo(0, 0);
      });
    });
    root.querySelector('[data-modal="close"]').addEventListener("click", close);
    root.querySelector("[data-modal-backdrop]").addEventListener("click", (e) => { if (e.target === e.currentTarget) close(); });
  }

  async function handleLeave() {
    const test = getTest(S.subject);
    const any = test.questions.some(isAnswered);
    if (any) {
      const ok = await openConfirm({ title: "그만둘까?", message: "지금까지 푼 답안은 저장되지 않아. 홈으로 돌아갈까?", okText: "나가기", cancelText: "계속 풀기" });
      if (!ok) return;
    }
    S.view = "home";
    S.subject = null;
    S.index = 0;
    render();
    window.scrollTo(0, 0);
  }

  /* ── 제출 & 서술형 AI 채점 ── */
  function computeSelfGrade(q, metArr) {
    const met = metArr.map(Boolean);
    const count = met.filter(Boolean).length;
    const score = count >= 3 ? 1 : count === 2 ? 0.5 : 0;
    const level = score >= 1 ? "상" : score >= 0.5 ? "중" : "하";
    return { source: "self", met, score, level };
  }

  function startEssayAiIfPossible() {
    if (S.subject !== "korean") { S.ai = { status: "idle", message: "" }; return; }
    const key = geminiKey();
    const essays = TESTS.korean.questions.filter((q) => q.type === "essay");
    if (!key) { S.ai = { status: "nokey", message: "" }; return; }
    const anyAnswer = essays.some((q) => String(S.answers[q.id] || "").trim().length > 0);
    if (!anyAnswer) { S.ai = { status: "blank", message: "" }; return; }
    S.ai = { status: "loading", message: "" };
    runAiGrading(key);
  }

  async function runAiGrading(key) {
    const essays = TESTS.korean.questions.filter((q) => q.type === "essay");
    const model = geminiModel();
    let failed = null;
    for (const q of essays) {
      const ans = String(S.answers[q.id] || "").trim();
      if (!ans) {
        S.essayGrades[q.id] = {
          source: "ai", level: "하", score: 0, blank: true,
          criteria: q.criteria.map((c, i) => ({ index: i + 1, met: false, note: "" })),
          feedback: "답안을 쓰지 않았어. 지문에서 근거가 되는 부분을 찾아 1~2문장으로 써 보자."
        };
        continue;
      }
      try {
        const r = await window.StudyGemini.gradeEssay({ apiKey: key, model, question: q, answer: ans });
        S.essayGrades[q.id] = { source: "ai", level: r.level, score: r.score, criteria: r.criteria, feedback: r.feedback, model: r.model, fallback: !!r.fallback };
      } catch (e) {
        failed = (e && e.message) ? e.message : String(e);
        break;
      }
    }
    S.ai = failed ? { status: "error", message: failed } : { status: "done", message: "" };
    saveLastResult();
    if (S.view === "result" && S.subject === "korean") {
      const y = window.scrollY;
      renderResult();
      window.scrollTo(0, y);
    }
  }

  async function submitQuiz() {
    const test = getTest(S.subject);
    const unanswered = test.questions.filter((q) => !isAnswered(q));
    if (unanswered.length) {
      const list = unanswered.slice(0, 8).map((q) => (test.questions.indexOf(q) + 1) + "번").join(", ");
      const ok = await openConfirm({
        title: "아직 안 푼 문항이 있어",
        message: `${unanswered.length}개 문항이 비어 있어 (${list}${unanswered.length > 8 ? " …" : ""}). 빈 문항은 0점 처리돼. 그래도 채점할까?`,
        okText: "채점하기", cancelText: "더 풀기"
      });
      if (!ok) return;
    }
    S.view = "result";
    S.reviewAllOpen = false;
    S.ai = { status: "idle", message: "" };
    if (S.subject === "korean") startEssayAiIfPossible();
    saveLastResult();
    renderResult();
    window.scrollTo(0, 0);
  }

  function handleEssayCheck(cb) {
    const qid = cb.dataset.qid;
    const ci = Number(cb.dataset.ci);
    const q = TESTS.korean.questions.find((x) => x.id === qid);
    if (!q) return;
    const cur = S.essayGrades[qid];
    const met = (cur && Array.isArray(cur.met)) ? cur.met.slice() : q.criteria.map(() => false);
    met[ci] = !!cb.checked;
    S.essayGrades[qid] = computeSelfGrade(q, met);
    saveLastResult();
    const y = window.scrollY;
    renderResult();
    window.scrollTo(0, y);
  }

  /* ── 결과 ── */
  function essayBadge(g) {
    if (!g) return `<span class="grade-badge none">미채점</span>`;
    const cls = g.score >= 1 ? "high" : g.score >= 0.5 ? "mid" : "low";
    return `<span class="grade-badge ${cls}">${esc(g.level || (g.score >= 1 ? "상" : g.score >= 0.5 ? "중" : "하"))} · ${fmtPts(g.score)}점</span>`;
  }

  function renderEssayItem(row) {
    const q = row.q;
    const g = row.grade;
    const hasAI = !!(g && g.source === "ai");
    let block = "";
    if (!row.answer) {
      block += `<div class="ai-box note">답안을 쓰지 않았어 · 0점 처리됐어. 아래 모범 답안을 참고해 줘.</div>`;
    } else if (hasAI) {
      const crit = (g.criteria || []).map((c, i) => {
        const text = q.criteria[i] || "";
        return `<li><span class="crit-mark ${c.met ? "ok" : "no"}">${c.met ? "✓" : "✗"}</span> ${esc(text)}${c.note ? `<div class="crit-note">${esc(c.note)}</div>` : ""}</li>`;
      }).join("");
      block += `<div class="ai-box ok"><b>🤖 AI 첨삭${g.model ? ` <span style="font-weight:600;color:var(--muted)">· ${esc(g.model)}</span>` : ""}</b>
        <p class="ai-feedback">${esc(g.feedback)}</p>
        <ul class="crit-list">${crit}</ul></div>`;
    } else {
      const met = (g && Array.isArray(g.met)) ? g.met : q.criteria.map(() => false);
      const boxes = q.criteria.map((c, ci) =>
        `<label class="crit ${met[ci] ? "checked" : ""}"><input type="checkbox" data-action="essay-check" data-qid="${q.id}" data-ci="${ci}" ${met[ci] ? "checked" : ""}><span>${esc(c)}</span></label>`).join("");
      block += `<div class="self-check">
        <div class="self-title">✅ 자가 체크 — 내 답안에 들어간 채점 기준을 모두 골라 줘 (3개=1점, 2개=0.5점)</div>
        <div class="crit-list">${boxes}</div>
        <div class="self-score">자가 점수: ${g ? fmtPts(g.score) + "점 (" + g.level + ")" : "아직 체크 전 · 0점"}</div>
      </div>`;
    }
    const model = `<details class="model-details"><summary>📝 모범 답안 · 핵심 키워드 보기</summary>
      <div class="model-body">${esc(q.modelAnswer)}
        <div class="kw-chips">${(q.keywords || []).map((k) => `<span class="kw">${esc(k)}</span>`).join("")}</div>
      </div></details>`;
    return `<article class="essay-item" data-essay="${q.id}">
      <div class="er-head"><span class="er-no">${row.i + 1}번 서술형</span><span class="er-topic">${esc(q.topic)}</span>${essayBadge(g)}</div>
      <div class="er-stem">${esc(q.stem)}</div>
      <div class="er-answer"><b>내 답안</b>${row.answer ? esc(row.answer) : '<span style="color:var(--muted)">(비어 있음)</span>'}</div>
      ${block}
      ${model}
    </article>`;
  }

  function renderEssaySection(res) {
    const essays = res.rows.filter((r) => r.type === "essay");
    if (!essays.length) return "";
    const ai = S.ai;
    let banner = "";
    if (ai.status === "loading") {
      banner = `<div class="ai-box loading" id="ai-banner">🤖 Gemini가 서술형 답안을 채점하고 있어… 잠시만 (보통 5~15초)</div>`;
    } else if (ai.status === "error") {
      banner = `<div class="ai-box err" id="ai-banner"><b>⚠️ AI 채점에 실패했어</b><br>${esc(ai.message)}<br><span style="color:var(--muted)">아래 채점 기준을 직접 체크해서 자가 채점해 줘.</span><br><button type="button" class="btn small ghost" data-action="retry-ai" style="margin-top:8px">🔄 AI 채점 다시 시도</button></div>`;
    } else if (ai.status === "done") {
      banner = `<div class="ai-box ok" id="ai-banner">🤖 Gemini가 채점했어 — 점수와 피드백을 확인해 줘</div>`;
    } else if (ai.status === "nokey") {
      banner = `<div class="ai-box note" id="ai-banner">🔑 Gemini 키가 없어서 자가 채점으로 진행해. 모범 답안과 채점 기준을 보고 직접 체크해 줘. (키는 홈 화면 <b>AI 서술형 채점 키</b>에서 저장할 수 있어)</div>`;
    } else if (ai.status === "blank") {
      banner = `<div class="ai-box note" id="ai-banner">✍️ 서술형 답안이 비어 있어서 AI가 채점할 내용이 없어. 아래 모범 답안을 참고해 줘.</div>`;
    }
    return `<section class="card essay-card">
      <h3>✍️ 서술형 2문항</h3>
      ${banner}
      ${essays.map(renderEssayItem).join("")}
    </section>`;
  }

  function renderBars(res) {
    return res.test.levels.map((l) => {
      const pl = res.perLevel[l.level];
      return `<div class="bar-row">
        <div class="bar-label"><b>${l.level}단계</b><span>${esc(l.barSub)}</span></div>
        <div class="bar-track"><div class="bar-fill lv${l.level}" style="width:${pl.pct}%"></div></div>
        <div class="bar-val">${fmtPts(pl.got)}/${pl.total} · ${pl.pct}%</div>
      </div>`;
    }).join("");
  }

  function renderReview(res) {
    return res.rows.map((row) => {
      const q = row.q;
      let markCls = "essay", markTxt = "✍";
      let pills = "";
      let answerBlock = "";
      if (row.type === "choice") {
        markCls = row.ok ? "ok" : "no";
        markTxt = row.ok ? "○" : "✕";
        pills = `<span class="rv-pill ${row.ok ? "ok" : "no"}">${row.chosen === null || row.chosen === undefined ? "답 없음" : `내 답 ${NUM[row.chosen]} ${row.ok ? "✓" : "✕"}`}</span><span class="rv-pill ok">정답 ${NUM[q.answer]}</span>`;
        answerBlock = `<div class="rv-exp"><b>내가 고른 답</b>${row.chosen === null || row.chosen === undefined ? "고르지 않음" : `${NUM[row.chosen]} ${esc(q.options[row.chosen])}`}</div>`;
      } else {
        const g = row.grade;
        pills = `<span class="rv-pill ${g ? "accent" : "no"}">서술형 · ${g ? `${esc(g.level)} · ${fmtPts(g.score)}점 (${g.source === "ai" ? "AI" : "자가"})` : "미채점"}</span>`;
        answerBlock = `<div class="rv-exp"><b>내 답안</b><div class="rv-ans">${row.answer ? esc(row.answer) : "—"}</div></div>`;
      }
      return `<details class="review-item" data-review="${q.id}" ${S.reviewAllOpen ? "open" : ""}>
        <summary>
          <span class="rv-no">${row.i + 1}</span>
          <span class="rv-mark ${markCls}">${markTxt}</span>
          <span class="rv-topic">${esc(q.topic)}</span>
          <span class="rv-stage">${q.level}단계</span>
          <span class="rv-caret">▶</span>
        </summary>
        <div class="rv-body">
          <div class="rv-q">${q.stem}</div>
          ${pills}
          ${answerBlock}
          <div class="rv-exp"><b>해설</b>${esc(q.explanation)}</div>
        </div>
      </details>`;
    }).join("");
  }

  function renderResult() {
    const app = document.getElementById("app");
    const subject = S.subject || "science";
    const test = getTest(subject);
    const res = computeResult(subject, S.answers, S.essayGrades);
    const diag = diagnose(subject, res);

    const choiceRows = res.rows.filter((r) => r.type === "choice");
    const mcGot = choiceRows.filter((r) => r.ok).length;
    const essayRows = res.rows.filter((r) => r.type === "essay");
    const essayGot = essayRows.reduce((s, r) => s + r.points, 0);

    let scoreSub;
    if (subject === "korean") {
      const essayPart = S.ai.status === "loading" ? "서술형 채점 중…" : `서술형 ${fmtPts(essayGot)}/${essayRows.length}`;
      scoreSub = `객관식 ${mcGot}/${choiceRows.length} + ${essayPart} · 정답률 ${res.pct}%`;
    } else {
      scoreSub = `객관식 15문항 자동 채점 · 정답률 ${res.pct}%`;
    }

    app.className = "wrap " + (subject === "korean" ? "kor" : "sci");
    const copyText = buildCopyText(subject, res, diag);

    app.innerHTML = `
      <header class="result-hero">
        <div class="rh-top">${test.emoji} ${esc(test.title)}</div>
        <div class="score-big">${fmtPts(res.got)}<span>/ ${res.max}점</span></div>
        <div class="score-sub">${scoreSub}</div>
        <div class="reach-badge">${esc(diag.reachText)}</div>
      </header>

      <section class="card" aria-label="단계별 정답률">
        <h3>📶 단계별 정답률</h3>
        <div class="bars" role="img" aria-label="단계별 정답률 막대그래프">${renderBars(res)}</div>
      </section>

      <section class="card" aria-label="약점 진단">
        <h3>🔍 한눈에 보는 약점 진단</h3>
        <p class="diag-headline">${esc(diag.headline)}</p>
        <ul class="diag-list">${diag.items.map((it) => `<li><span class="di">${it.icon}</span><span>${esc(it.text)}</span></li>`).join("")}</ul>
      </section>

      ${subject === "korean" ? renderEssaySection(res) : ""}

      <section class="card" aria-label="전 문항 해설">
        <div class="review-head">
          <h3>📚 전 문항 해설</h3>
          <button type="button" class="btn small ghost" data-action="toggle-all-explain">${S.reviewAllOpen ? "전 문항 해설 접기" : "전 문항 해설 펼치기"}</button>
        </div>
        <div class="review-list">${renderReview(res)}</div>
      </section>

      <section class="result-actions">
        <button type="button" class="btn primary big" data-action="copy-result">📋 진단 결과 복사</button>
        <details class="copy-box"><summary>복사될 텍스트 미리 보기</summary><pre id="report-text">${esc(copyText)}</pre></details>
        <div class="row">
          <button type="button" class="btn ghost" data-action="retry">🔄 다시 풀기</button>
          <button type="button" class="btn ghost" data-action="home">🏠 과목 선택으로</button>
        </div>
      </section>`;
  }

  /* ── 복사용 진단 텍스트 ── */
  function buildCopyText(subject, res, diag) {
    const test = res.test;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const L = [];
    L.push(`📊 study-lab 진단 결과 · ${test.emoji} ${test.title}`);
    L.push(`날짜: ${now.getFullYear()}. ${now.getMonth() + 1}. ${now.getDate()}. ${hh}:${mm}`);
    L.push(`총점: ${fmtPts(res.got)} / ${res.max}점 (${res.pct}%)`);
    L.push(diag.reachText);
    L.push("");
    L.push("[단계별 정답률]");
    test.levels.forEach((l) => {
      const pl = res.perLevel[l.level];
      L.push(`· ${l.level}단계 ${l.name}: ${fmtPts(pl.got)}/${pl.total} (${pl.pct}%)`);
    });
    L.push("");
    L.push("[한눈에 보는 약점 진단]");
    L.push(diag.headline);
    diag.items.forEach((it) => L.push(`- ${it.text}`));
    L.push("");
    L.push("[객관식 문항별]");
    const choiceRows = res.rows.filter((r) => r.type === "choice");
    L.push(choiceRows.map((r) => `${r.i + 1}${r.ok ? "○" : "✕"}`).join(" "));
    const wrongChoices = choiceRows.filter((r) => !r.ok);
    if (wrongChoices.length) {
      L.push("틀린 문항: " + wrongChoices.map((r) =>
        `${r.i + 1}번(내 답 ${r.chosen === null || r.chosen === undefined ? "없음" : NUM[r.chosen]}, 정답 ${NUM[r.q.answer]})`).join(", "));
    }
    if (subject === "korean") {
      L.push("");
      L.push("[서술형 답안]");
      res.rows.filter((r) => r.type === "essay").forEach((r) => {
        const g = r.grade;
        const tag = g ? `${g.source === "ai" ? "AI 첨삭" : "자가 체크"} ${g.level} · ${fmtPts(g.score)}점` : "미채점 0점";
        L.push(`${r.i + 1}번 [${tag}] ${r.q.topic}`);
        L.push(`  발문: ${r.q.stem}`);
        L.push(`  내 답: ${r.answer || "(비어 있음)"}`);
        if (g && g.feedback) L.push(`  피드백: ${g.feedback}`);
        if (g && g.met) L.push(`  기준 체크: ${g.met.map((m, i) => `${i + 1}${m ? "✓" : "✗"}`).join(" ")}`);
        if (g && g.criteria) L.push(`  기준 판정: ${g.criteria.map((c, i) => `${i + 1}${c.met ? "✓" : "✗"}`).join(" ")}`);
        L.push(`  모범 답안: ${r.q.modelAnswer}`);
      });
    }
    return L.join("\n");
  }

  function getCopyText() {
    const res = computeResult(S.subject, S.answers, S.essayGrades);
    const diag = diagnose(S.subject, res);
    return buildCopyText(S.subject, res, diag);
  }

  async function copyResult() {
    const text = getCopyText();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "0";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch { ok = false; }
    }
    if (ok) toast("📋 진단 결과를 복사했어! 채팅에 붙여넣어 닝닝이에게 보내 줘");
    else await openAlert("자동 복사가 안 됐어", "아래 ‘복사될 텍스트 미리 보기’를 열어 내용을 길게 눌러 전체 선택 → 복사해 줘.");
  }

  function openLastResult(subject) {
    const snap = readLast(subject);
    if (!snap) { toast("저장된 결과가 없어."); return; }
    S.subject = subject;
    S.view = "result";
    S.answers = snap.answers;
    S.essayGrades = snap.essayGrades;
    S.ai = { status: "saved", message: "" };
    S.reviewAllOpen = false;
    render();
    window.scrollTo(0, 0);
  }

  /* ── 렌더 진입 ── */
  function render() {
    if (S.view === "home") renderHome();
    else if (S.view === "quiz") renderQuiz();
    else renderResult();
  }

  /* ── 이벤트 ── */
  function onAppClick(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const app = document.getElementById("app");
    if (!app || !app.contains(el)) return;
    const action = el.dataset.action;
    switch (action) {
      case "start": startTest(el.dataset.subject); break;
      case "home-tab":
        S.homeTab = el.dataset.tab === "study" ? "study" : "test";
        savePref("study_lab_home_tab", S.homeTab);
        renderHome();
        window.scrollTo(0, 0);
        break;
      case "open-last": openLastResult(el.dataset.subject); break;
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
      case "choose": handleChoose(el.dataset.i); break;
      case "prev":
        if (S.index > 0) { S.index -= 1; renderQuiz(); window.scrollTo(0, 0); }
        break;
      case "next":
        if (S.index < getTest(S.subject).questions.length - 1) { S.index += 1; renderQuiz(); window.scrollTo(0, 0); }
        break;
      case "submit": submitQuiz(); break;
      case "leave": handleLeave(); break;
      case "open-grid": openGrid(); break;
      case "toggle-all-explain": {
        S.reviewAllOpen = !S.reviewAllOpen;
        document.querySelectorAll(".review-item").forEach((d) => { d.open = S.reviewAllOpen; });
        el.textContent = S.reviewAllOpen ? "전 문항 해설 접기" : "전 문항 해설 펼치기";
        break;
      }
      case "copy-result": copyResult(); break;
      case "retry": startTest(S.subject); break;
      case "home":
        S.view = "home"; S.subject = null; S.index = 0;
        render(); window.scrollTo(0, 0);
        break;
      case "retry-ai": {
        const key = geminiKey();
        if (!key) { toast("Gemini 키가 없어. 홈 화면에서 먼저 저장해 줘."); break; }
        S.ai = { status: "loading", message: "" };
        renderResult();
        runAiGrading(key);
        break;
      }
      default: break;
    }
  }

  function onAppInput(e) {
    const t = e.target;
    if (t && t.matches && t.matches('[data-action="essay-input"]')) {
      const q = currentQuestion();
      if (q) S.answers[q.id] = t.value;
    }
  }

  function onAppChange(e) {
    const t = e.target;
    if (t && t.matches && t.matches('[data-action="essay-check"]')) handleEssayCheck(t);
  }

  window.StudyLab = {
    goHome: function () {
      S.view = "home"; S.subject = null; S.index = 0;
      render(); window.scrollTo(0, 0);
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
      if (p.get("mode") === "study") S.homeTab = "study";
      else if (p.get("mode") === "test") S.homeTab = "test";
      else S.homeTab = loadPref("study_lab_home_tab", "test") === "study" ? "study" : "test";
    } catch { /* */ }
    if ("scrollRestoration" in history) { try { history.scrollRestoration = "manual"; } catch { /* */ } }
    const app = document.getElementById("app");
    app.addEventListener("click", onAppClick);
    app.addEventListener("input", onAppInput);
    app.addEventListener("change", onAppChange);
    render();
    // 딥링크: ?study=science|korean · ?code=SC106 · ?code=KR101 · #SC106
    try {
      let code = p ? String(p.get("code") || "") : "";
      if (!code && location.hash) code = decodeURIComponent(location.hash.replace(/^#/, ""));
      code = code.trim().toUpperCase();
      let subject = p ? String(p.get("study") || p.get("subject") || "").toLowerCase() : "";
      if (/^SC\d{3}$/.test(code)) subject = "science";
      else if (/^KR\d{3}$/.test(code)) subject = "korean";
      if ((subject === "science" || subject === "korean") && window.StudyMode && typeof window.StudyMode.open === "function") {
        S.homeTab = "study"; savePref("study_lab_home_tab", "study");
        window.StudyMode.open(subject, code ? { code: code } : null);
      }
    } catch { /* */ }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
