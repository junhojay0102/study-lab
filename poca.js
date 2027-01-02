/*! study-lab · 🃏 투바투 포카 조각 뽑기 + 포카 바인더(도감) — 시즌 1~4(20장) + 스페셜 홀로그램
 *  의존: 없음(자체 완결) — app.js(홈 진입 카드), study.js(정답 지급)가 window.Poca를 호출한다.
 *  - 저장: localStorage "study_lab_poca_v1" — english/vocab.html(함보카)과 정확히 같은 스키마를 공유한다.
 *      v2 = { v:2, pieces:{cardId:0..4}, dup:{cardId:n}, special:{cardId:true},
 *             awardedQuestions:{CODE:{member,card,season,at}}, completedCount, history }
 *      · v1({v:1, pieces:{beomgyu:n,...}})은 normalize()에서 자동 마이그레이션:
 *        n>4 초과분은 dup(여분 중복 조각)으로 보존 → 기존 진행도 100% 유지.
 *  - 바인더 총 20장(4시즌 × 5멤버):
 *      시즌 1 · Perfect Storm (휴닝카이 핑머)                5장 — card id = beomgyu · taehyun · soobin · yeonjun · hueningkai
 *      시즌 2 · 7TH YEAR (가시덤불에 잠시 바람이 멈췄을 때)    5장 — card id = s2_beomgyu · s2_taehyun · s2_soobin · s2_yeonjun · s2_hueningkai
 *      시즌 3 · STAR 2019 (데뷔 초 아기 투바투)               5장 — card id = s3_beomgyu · s3_taehyun · s3_soobin · s3_yeonjun · s3_hueningkai
 *      시즌 4 · LULLABY (TEMPTATION 'Lullaby' · 연준 NO LABELS 새깅룩) 5장 — card id = s4_beomgyu · s4_taehyun · s4_soobin · s4_yeonjun · s4_hueningkai
 *  - 멤버 확률(합 100%): 범규 40%(N) · 태현 25%(N+) · 수빈 20%(R) · 연준 10%(SR) · 휴닝카이 5%(SSR)
 *      → 먼저 멤버를 뽑고, 그 멤버의 시즌 1~4 중 하나를 고른다(pickSeason):
 *        미완성 시즌 가중치 1.0(10) · 완성 시즌 가중치 0.3(3) 으로 합 100 정규화.
 *        예) 3개 미완성 + 1개 완성 ≈ 미완성 각 30% · 완성 10%, 전부 미완성·전부 완성이면 25%씩 균등.
 *  - 같은 카드 4조각 = 포카 1장 완성.
 *      · 완성 카드의 조각이 또 나오면 dup(여분 중복 조각) +1.
 *      · ✨ 스페셜 홀로그램 업그레이드: 완성 카드 dup 4개 소모 → special:true 영구 적용
 *      · 🔁 중복 조각 교환: 전체 dup 합계 4개 소모 → 원하는 카드 1조각(미완성이면 조각+1, 완성이면 dup+1)
 *  - 과학·국어 문제를 처음 맞히면 확률에 따라 조각 1개. 같은 문제 코드는 평생 1회만(오답 차감 없음).
 *  - 이미지: images/poca/*.webp (저장소 내부, 외부 CDN 없음)
 */
(function () {
  "use strict";

  const STORE_KEY = "study_lab_poca_v1";
  const IMG_DIR = "images/poca/";
  const PER_CARD = 4;
  const DUP_UPGRADE_COST = 4;
  const DUP_EXCHANGE_COST = 4;
  const HISTORY_MAX = 120;
  const SCHEMA_VERSION = 2;

  const MEMBERS = [
    { id: "beomgyu", name: "범규", grade: "N", cls: "n", prob: 40 },
    { id: "taehyun", name: "태현", grade: "N+", cls: "np", prob: 25 },
    { id: "soobin", name: "수빈", grade: "R", cls: "r", prob: 20 },
    { id: "yeonjun", name: "연준", grade: "SR", cls: "sr", prob: 10 },
    { id: "hueningkai", name: "휴닝카이", grade: "SSR", cls: "ssr", prob: 5 }
  ];

  const SEASONS = [
    { id: "s1", tag: "S1", label: "시즌 1", title: "Perfect Storm", sub: "휴닝카이 핑머", imgPrefix: "", idPrefix: "" },
    { id: "s2", tag: "S2", label: "시즌 2", title: "7TH YEAR", sub: "가시덤불에 잠시 바람이 멈췄을 때", imgPrefix: "s2-", idPrefix: "s2_" },
    { id: "s3", tag: "S3", label: "시즌 3", title: "STAR 2019", sub: "데뷔 초 아기 투바투 · The Dream Chapter: STAR (CROWN)", imgPrefix: "s3-", idPrefix: "s3_" },
    { id: "s4", tag: "S4", label: "시즌 4", title: "LULLABY", sub: "섹시/다크 · TEMPTATION 'Lullaby' (연준: NO LABELS 새깅룩)", imgPrefix: "s4-", idPrefix: "s4_" }
  ];

  /* 카드 20장 — 시즌 1~4 각 5장 (시즌 1 id는 기존 그대로) */
  const CARDS = [];
  SEASONS.forEach((sea) => {
    MEMBERS.forEach((m) => {
      CARDS.push({
        id: sea.idPrefix + m.id, member: m.id, name: m.name, grade: m.grade, cls: m.cls, prob: m.prob,
        season: sea.id, seasonTag: sea.tag, seasonLabel: sea.label, seasonTitle: sea.title, seasonSub: sea.sub,
        img: IMG_DIR + sea.imgPrefix + m.id + ".webp"
      });
    });
  });

  /* ── helpers ── */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function memberById(id) {
    for (let i = 0; i < MEMBERS.length; i++) if (MEMBERS[i].id === id) return MEMBERS[i];
    return null;
  }
  function cardById(id) {
    const k = String(id == null ? "" : id);
    for (let i = 0; i < CARDS.length; i++) if (CARDS[i].id === k) return CARDS[i];
    return null;
  }
  function cardOf(memberId, season) {
    const sea = seasonById(season) || SEASONS[0];
    return cardById(sea.idPrefix + memberId);
  }
  function seasonById(id) {
    for (let i = 0; i < SEASONS.length; i++) if (SEASONS[i].id === id) return SEASONS[i];
    return null;
  }
  function seasonCards(id) {
    return CARDS.filter((c) => c.season === id);
  }
  function toast(msg) {
    if (window.StudyLab && typeof window.StudyLab.toast === "function") window.StudyLab.toast(msg);
    else {
      const el = document.getElementById("toast");
      if (el) { el.textContent = msg; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { el.hidden = true; }, 2000); }
    }
  }
  function totalQuestionCount() {
    let n = 0;
    try {
      if (window.SCIENCE_STUDY && Array.isArray(window.SCIENCE_STUDY.questions)) n += window.SCIENCE_STUDY.questions.length;
      if (window.KOREAN_STUDY && Array.isArray(window.KOREAN_STUDY.questions)) n += window.KOREAN_STUDY.questions.length;
    } catch (e) { /* 데이터 없음 */ }
    return n || 46;
  }
  function clampRand(r) {
    let x = (typeof r === "number" && isFinite(r)) ? r : Math.random();
    if (x < 0) x = 0;
    if (x >= 1) x = 0.9999999999;
    return x;
  }

  /* ── state ── */
  let mem = null;          // 정규화된 상태 캐시
  let memRaw = null;       // mem 을 만든 localStorage 원문 — Poca.reload() 중복 재렌더 차단용
  let layer = null;        // null | "binder" | "zoom" | "award" | "exchange"
  let zoomId = null;       // 확대 중인 카드 id
  let awardRes = null;     // 마지막 획득 결과
  let seasonFilter = "all"; // 바인더 탭: "all" | 시즌 id(s1~s4)
  let flash = null;        // 바인더 상단 1회 안내(교환/업그레이드 결과)
  let exResult = null;     // 교환 창에서 방금 교환한 결과(창을 직접 닫을 때까지 유지)

  function emptyState() {
    const pieces = {}, dup = {}, dupSeq = {};
    CARDS.forEach((c) => { pieces[c.id] = 0; dup[c.id] = 0; dupSeq[c.id] = 0; });
    return { v: SCHEMA_VERSION, rev: 0, pieces: pieces, dup: dup, dupSeq: dupSeq, special: {}, awardedQuestions: {}, completedCount: 0, history: [] };
  }
  /* dup 변경 번호(카드별) — 여분 중복은 적립(+1)뿐 아니라 교환·스페셜 업그레이드로 차감(−4)된다.
     sync.js mergePoca 는 이 번호가 높은 쪽의 dup 을 채택해, 차감이 다른 기기의 옛 dup 최댓값으로
     되살아나던 버그(2026-12-21 '여분 부족' 깜빡임)를 막는다. dup 을 바꿀 때마다 +1. */
  function bumpDupSeq(st, cardId) {
    if (!st.dupSeq || typeof st.dupSeq !== "object") st.dupSeq = {};
    st.dupSeq[cardId] = Math.max(0, Math.floor(Number(st.dupSeq[cardId]) || 0)) + 1;
  }
  function pieceCount(st, card) {
    if (!card) return 0;
    return Math.max(0, Math.min(PER_CARD, Math.floor(Number(st.pieces[card.id]) || 0)));
  }
  function dupCountOf(st, card) {
    if (!card) return 0;
    return Math.max(0, Math.floor(Number(st.dup && st.dup[card.id]) || 0));
  }
  function isComplete(st, card) { return pieceCount(st, card) >= PER_CARD; }
  function isSpecial(st, card) { return !!(card && st.special && st.special[card.id]); }
  function totalPieces(st) {
    let n = 0;
    CARDS.forEach((c) => { n += pieceCount(st, c) + dupCountOf(st, c); });
    return n;
  }
  function totalDup(st) {
    let n = 0;
    CARDS.forEach((c) => { n += dupCountOf(st, c); });
    return n;
  }
  function totalCompleted(st) {
    let n = 0;
    CARDS.forEach((c) => { if (isComplete(st, c)) n++; });
    return n;
  }
  function totalSpecial(st) {
    let n = 0;
    CARDS.forEach((c) => { if (isComplete(st, c) && isSpecial(st, c)) n++; });
    return n;
  }
  function completedIn(st, season) {
    let n = 0;
    CARDS.forEach((c) => { if ((season === "all" || c.season === season) && isComplete(st, c)) n++; });
    return n;
  }
  function specialIn(st, season) {
    let n = 0;
    CARDS.forEach((c) => { if ((season === "all" || c.season === season) && isComplete(st, c) && isSpecial(st, c)) n++; });
    return n;
  }
  function dupIn(st, season) {
    let n = 0;
    CARDS.forEach((c) => { if (season === "all" || c.season === season) n += dupCountOf(st, c); });
    return n;
  }
  /* 보상 문항: 국어·과학(SC101·KR101 등)과 영어(ENG_STREAK_n · ENG_RETRO_n · HYP_100_…,
     english 함보카 + HYP 영어 100점 보상)를 분리해서 센다 */
  function rewardCounts(st) {
    const keys = Object.keys((st && st.awardedQuestions) || {});
    let main = 0, bonus = 0;
    keys.forEach((k) => { if (/^(ENG_(STREAK|RETRO)_\d+|HYP_100_)/.test(k)) bonus++; else main++; });
    return { main: main, bonus: bonus, total: keys.length };
  }
  function earnedCount(st) { return Object.keys((st && st.awardedQuestions) || {}).length; }

  function normalize(raw) {
    const st = emptyState();
    if (!raw || typeof raw !== "object") return st;
    /* rev: 서버 데이터 롤백 세대 — 높은 쪽이 정본(sync.js mergePoca). 일반 적립·교환은 올리지 않는다 */
    st.rev = Math.max(0, Math.floor(Number(raw.rev) || 0));
    const srcPieces = (raw.pieces && typeof raw.pieces === "object") ? raw.pieces : {};
    const srcDup = (raw.dup && typeof raw.dup === "object") ? raw.dup : {};
    const srcSeq = (raw.dupSeq && typeof raw.dupSeq === "object") ? raw.dupSeq : {};
    CARDS.forEach((c) => {
      let n = Math.max(0, Math.floor(Number(srcPieces[c.id]) || 0));
      let d = Math.max(0, Math.floor(Number(srcDup[c.id]) || 0));
      /* v1 마이그레이션: 기존 초과 조각(예: 5조각 = 완성 1장 + 다음 장 1/4)은 dup으로 보존 */
      if (n > PER_CARD) { d += n - PER_CARD; n = PER_CARD; }
      st.pieces[c.id] = n;
      st.dup[c.id] = d;
      st.dupSeq[c.id] = Math.max(0, Math.floor(Number(srcSeq[c.id]) || 0));
    });
    /* special: {cardId:true} 또는 배열 */
    if (Array.isArray(raw.special)) {
      raw.special.forEach((k) => { if (cardById(k) && isComplete(st, cardById(k))) st.special[String(k)] = true; });
    } else if (raw.special && typeof raw.special === "object") {
      Object.keys(raw.special).forEach((k) => { if (raw.special[k] && cardById(k) && isComplete(st, cardById(k))) st.special[k] = true; });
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
    let rawStr = null, raw = null;
    try { rawStr = localStorage.getItem(STORE_KEY); raw = JSON.parse(rawStr || "null"); } catch (e) { raw = null; }
    mem = normalize(raw);
    memRaw = rawStr;
    return mem;
  }
  function save(st) {
    st.v = SCHEMA_VERSION;
    st.completedCount = totalCompleted(st);
    try {
      const json = JSON.stringify(st);
      localStorage.setItem(STORE_KEY, json);
      memRaw = json;
    } catch (e) { /* 저장소 차단 → 메모리 유지 */ }
  }

  /* ── 확률 뽑기 ──
   * rand ∈ [0, 1) → 0~99 정수 눈금으로 40 / 25 / 20 / 10 / 5 구간 배분(경계값 명확).
   *  [0,40) 범규 · [40,65) 태현 · [65,85) 수빈 · [85,95) 연준 · [95,100) 휴닝카이 */
  function drawMember(rand) {
    const roll = Math.floor(clampRand(rand) * 100);
    let acc = 0;
    for (let i = 0; i < MEMBERS.length; i++) {
      acc += MEMBERS[i].prob;
      if (roll < acc) return MEMBERS[i];
    }
    return MEMBERS[MEMBERS.length - 1];
  }

  /* 시즌 선택 — 멤버를 뽑은 뒤 시즌 1~4 중 하나.
   *  미완성 시즌 weight 10(1.0) · 완성 시즌 weight 3(0.3) → 총합으로 정규화(미완성 도감을 먼저 채우도록).
   *  rand ∈ [0,1) → 0~99 정수 눈금을 누적 가중치 경계(floor(cum*100/total))로 나눈다.
   *  오라클 hyp_score_sync.py(draw_piece) 와 정확히 같은 정수 계산을 쓴다. */
  const SEASON_W_INCOMPLETE = 10;
  const SEASON_W_COMPLETE = 3;
  function seasonWeights(st, memberId) {
    return SEASONS.map((sea) => ({
      id: sea.id,
      w: isComplete(st, cardOf(memberId, sea.id)) ? SEASON_W_COMPLETE : SEASON_W_INCOMPLETE
    }));
  }
  function seasonBounds(ws) {
    let total = 0;
    for (let i = 0; i < ws.length; i++) total += ws[i].w;
    const bounds = [];
    let cum = 0;
    for (let i = 0; i < ws.length; i++) {
      cum += ws[i].w;
      bounds.push(i === ws.length - 1 ? 100 : Math.floor(cum * 100 / total));
    }
    return bounds;
  }
  function pickSeason(st, memberId, rand) {
    const ws = seasonWeights(st, memberId);
    const bounds = seasonBounds(ws);
    const roll = Math.floor(clampRand(rand) * 100);
    for (let i = 0; i < ws.length; i++) if (roll < bounds[i]) return ws[i].id;
    return ws[ws.length - 1].id;
  }
  function seasonProb(st, memberId) {
    const ws = seasonWeights(st, memberId);
    const bounds = seasonBounds(ws);
    const out = {};
    let prev = 0;
    for (let i = 0; i < ws.length; i++) { out[ws[i].id] = bounds[i] - prev; prev = bounds[i]; }
    return out;
  }
  function drawCard(randMember, randSeason) {
    const st = state();
    const m = drawMember(randMember);
    const season = pickSeason(st, m.id, randSeason);
    return { member: m, season: season, card: cardOf(m.id, season) };
  }

  /* ── 조각 지급 ──
   * award(code, opts?) → 지급 결과 객체 | 이미 지급된 문제·빈 코드면 null
   * opts.rand(멤버 뽑기) · opts.seasonRand(시즌 선택) · opts.now 는 테스트용 고정값, 실제 호출은 생략. */
  function award(code, opts) {
    const o = opts || {};
    const key = String(code == null ? "" : code).trim().toUpperCase();
    if (!key) return null;
    const st = state();
    if (hasOwn(st.awardedQuestions, key)) return null;
    const m = drawMember(o.rand);
    const season = pickSeason(st, m.id, o.seasonRand);
    const card = cardOf(m.id, season);
    const before = pieceCount(st, card);
    const wasDone = before >= PER_CARD;
    let justCompleted = false, duplicate = false;
    if (wasDone) {
      st.dup[card.id] = dupCountOf(st, card) + 1;
      bumpDupSeq(st, card.id);
      duplicate = true;
    } else {
      st.pieces[card.id] = before + 1;
      justCompleted = st.pieces[card.id] >= PER_CARD;
    }
    const now = (typeof o.now === "number" && isFinite(o.now)) ? o.now : Date.now();
    st.awardedQuestions[key] = { member: m.id, card: card.id, season: season, at: now };
    const piecesAfter = pieceCount(st, card);
    const dupAfter = dupCountOf(st, card);
    const rec = {
      code: key, member: m.id, card: card.id, season: season, grade: m.grade,
      total: piecesAfter, progress: piecesAfter, completed: justCompleted,
      duplicate: duplicate, dup: dupAfter, special: isSpecial(st, card), at: now
    };
    st.history.unshift(rec);
    if (st.history.length > HISTORY_MAX) st.history.length = HISTORY_MAX;
    st.completedCount = totalCompleted(st);
    save(st);

    return {
      code: key, member: m.id, name: m.name, grade: m.grade, cls: m.cls, prob: m.prob,
      card: card.id, season: card.season, seasonTag: card.seasonTag, seasonLabel: card.seasonLabel,
      seasonTitle: card.seasonTitle, seasonSub: card.seasonSub, img: card.img,
      total: piecesAfter, progress: piecesAfter, completed: justCompleted,
      duplicate: duplicate, dupCount: dupAfter, special: isSpecial(st, card),
      completedCount: st.completedCount, totalSpecial: totalSpecial(st)
    };
  }

  /* ── ✨ 스페셜 홀로그램 업그레이드: 완성 카드의 여분 중복 4개 → special:true ── */
  function canUpgradeSpecial(st, card) {
    return !!card && isComplete(st, card) && !isSpecial(st, card) && dupCountOf(st, card) >= DUP_UPGRADE_COST;
  }
  function upgradeSpecial(cardId, opts) {
    const o = opts || {};
    const st = state();
    const card = cardById(cardId);
    if (!card) return { ok: false, reason: "not_found" };
    if (!isComplete(st, card)) return { ok: false, reason: "not_complete" };
    if (isSpecial(st, card)) return { ok: false, reason: "already_special" };
    const d = dupCountOf(st, card);
    if (d < DUP_UPGRADE_COST) return { ok: false, reason: "not_enough_dup", need: DUP_UPGRADE_COST - d, dup: d };
    st.dup[card.id] = d - DUP_UPGRADE_COST;
    bumpDupSeq(st, card.id);
    st.special[card.id] = true;
    st.history.unshift({
      type: "special", code: "스페셜", member: card.member, card: card.id, season: card.season,
      grade: card.grade, special: true, dup: st.dup[card.id], at: (typeof o.now === "number" ? o.now : Date.now())
    });
    if (st.history.length > HISTORY_MAX) st.history.length = HISTORY_MAX;
    save(st);
    return { ok: true, card: card.id, name: card.name, season: card.season, dupLeft: st.dup[card.id], specialCount: totalSpecial(st) };
  }

  /* ── 🔁 중복 조각 교환: 전체 dup 합계 4개 → 원하는 카드 1조각 ──
   *  대상이 미완성이면 pieces+1(4/4가 되면 자동 완성), 완성이면 dup+1(스페셜 업그레이드용).
   *  차감은 dup이 많은 카드부터, 같으면 카드 순서대로. */
  function canExchange(st) { return totalDup(st) >= DUP_EXCHANGE_COST; }
  function exchangeDup(targetId, opts) {
    const o = opts || {};
    const st = state();
    const target = cardById(targetId);
    if (!target) return { ok: false, reason: "not_found" };
    const have = totalDup(st);
    if (have < DUP_EXCHANGE_COST) return { ok: false, reason: "not_enough_dup", need: DUP_EXCHANGE_COST - have, dup: have };
    let need = DUP_EXCHANGE_COST;
    const deducted = [];
    const order = CARDS.slice().sort((a, b) => dupCountOf(st, b) - dupCountOf(st, a));
    for (let i = 0; i < order.length && need > 0; i++) {
      const c = order[i];
      const d = dupCountOf(st, c);
      if (d <= 0) continue;
      const take = Math.min(d, need);
      st.dup[c.id] = d - take;
      bumpDupSeq(st, c.id);
      need -= take;
      deducted.push({ card: c.id, n: take });
    }
    let completed = false, duplicate = false;
    if (!isComplete(st, target)) {
      st.pieces[target.id] = pieceCount(st, target) + 1;
      completed = st.pieces[target.id] >= PER_CARD;
    } else {
      st.dup[target.id] = dupCountOf(st, target) + 1;
      bumpDupSeq(st, target.id);
      duplicate = true;
    }
    const now = (typeof o.now === "number" && isFinite(o.now)) ? o.now : Date.now();
    st.history.unshift({
      type: "exchange", code: "교환", member: target.member, card: target.id, season: target.season,
      grade: target.grade, total: pieceCount(st, target), progress: pieceCount(st, target),
      completed: completed, duplicate: duplicate, dup: dupCountOf(st, target), deducted: deducted, at: now
    });
    if (st.history.length > HISTORY_MAX) st.history.length = HISTORY_MAX;
    st.completedCount = totalCompleted(st);
    save(st);
    return {
      ok: true, target: target.id, name: target.name, season: target.season, seasonTag: target.seasonTag,
      pieces: pieceCount(st, target), completed: completed, duplicate: duplicate,
      dupCount: dupCountOf(st, target), deducted: deducted, totalDupLeft: totalDup(st),
      completedCount: st.completedCount
    };
  }

  /* ── 🎬 자컨 상영관 블록 (reward.js 가 있으면 넣는다 · 없으면 조용히 통과) ── */
  function ticketBlockHTML() {
    try {
      if (window.StudyReward && typeof window.StudyReward.binderBlockHTML === "function") return window.StudyReward.binderBlockHTML();
    } catch (e) { /* 리워드 모듈 오류가 바인더를 막지 않게 */ }
    return "";
  }

  /* ── HTML 조각 ── */
  function quadHTML(card, litCount, freshIdx) {
    let out = "";
    for (let i = 0; i < PER_CARD; i++) {
      const open = i < litCount;
      const fresh = typeof freshIdx === "number" && freshIdx === i;
      out += `<span class="poca-q q${i} ${open ? "open" : "locked"}${fresh ? " fresh" : ""}">`
        + `<span class="poca-q-img" style="background-image:url('${card.img}')"></span>`
        + (open ? "" : `<span class="poca-q-lock" aria-hidden="true">🔒</span>`)
        + `</span>`;
    }
    return out;
  }
  function sparkHTML() {
    return `<i class="poca-spark s1" aria-hidden="true">✦</i><i class="poca-spark s2" aria-hidden="true">✦</i><i class="poca-spark s3" aria-hidden="true">✦</i>`;
  }
  function specialSparksHTML() {
    return `<i class="poca-spark sp1" aria-hidden="true">✦</i><i class="poca-spark sp2" aria-hidden="true">✧</i>`
      + `<i class="poca-spark sp3" aria-hidden="true">✦</i><i class="poca-spark sp4" aria-hidden="true">✧</i>`;
  }
  function specialFXHTML() {
    return `<span class="poca-special-ring" aria-hidden="true"></span><span class="poca-special-gloss" aria-hidden="true"></span>`;
  }
  function artBlock(card, litCount, freshIdx, complete, special) {
    const sp = !!special;
    return `<span class="poca-art g-${card.cls}${complete ? " complete" : " mosaic"}${sp ? " special" : ""}">`
      + quadHTML(card, litCount, freshIdx)
      + (complete ? `<span class="poca-holo" aria-hidden="true"></span>` : "")
      + (sp ? specialFXHTML() : "")
      + (complete && (card.cls === "sr" || card.cls === "ssr") ? sparkHTML() : "")
      + (sp ? specialSparksHTML() : "")
      + `<span class="poca-grade-badge g-${card.cls}">${esc(card.grade)}</span>`
      + `<span class="poca-season-chip ${card.season}" title="${esc(card.seasonLabel)} · ${esc(card.seasonTitle)}">${esc(card.seasonTag)}</span>`
      + `<span class="poca-prob">${card.prob}%</span>`
      + (sp ? `<span class="poca-special-badge">★ SPECIAL</span>` : "")
      + (complete ? `<span class="poca-done-tag">✦ 완성 ✦</span>` : "")
      + `</span>`;
  }

  function cardHTML(st, card) {
    const p = pieceCount(st, card);
    const done = p >= PER_CARD;
    const sp = isComplete(st, card) && isSpecial(st, card);
    const d = dupCountOf(st, card);
    let progText;
    if (done) progText = sp ? "★ 스페셜 완성" : "완성! 4/4";
    else progText = `${p}/4 조각`;
    const aria = `${card.seasonLabel} ${card.name} ${card.grade} · ${progText}${done && d ? ` · 여분 중복 ${d}개` : ""}${sp ? " · 스페셜" : ""}`;
    const dots = [0, 1, 2, 3].map((i) => `<i class="${i < p ? "on" : ""}"></i>`).join("");
    let extra = "";
    if (done && sp) extra = `<span class="poca-dup-line special">★ 스페셜 홀로그램 적용</span>`;
    else if (done && d >= DUP_UPGRADE_COST) extra = `<span class="poca-dup-line ready">✨ 업그레이드 가능 · 여분 +${d}</span>`;
    else if (done && d > 0) extra = `<span class="poca-dup-line">여분 중복 +${d}</span>`;
    return `<button type="button" class="poca-card g-${card.cls} ${done ? "complete" : "incomplete"}${sp ? " special" : ""}" data-poca-action="card" data-m="${card.id}" data-season="${card.season}" aria-label="${esc(aria)}">`
      + artBlock(card, p, -1, done, sp)
      + `<span class="poca-meta">`
      + `<span class="poca-name-row"><b class="poca-name">${esc(card.name)}</b><span class="poca-pct">확률 ${card.prob}%</span></span>`
      + `<span class="poca-prog ${done ? "done" : ""}">${esc(progText)}</span>`
      + extra
      + `<span class="poca-dots" aria-hidden="true">${dots}</span>`
      + `</span></button>`;
  }

  function historyHTML(st) {
    const hs = (st.history || []).slice(0, 8);
    if (!hs.length) {
      return `<div class="poca-history"><div class="poca-history-title">📜 최근 뽑은 조각</div><p class="poca-history-empty">아직 뽑은 조각이 없어. 과학·국어 문제를 맞히면 여기에 쌓여!</p></div>`;
    }
    const items = hs.map((h) => {
      const m = memberById(h.member);
      if (!m) return "";
      const card = cardById(h.card);
      const sea = card ? seasonById(card.season) : seasonById(h.season);
      const tag = card ? card.seasonTag : (sea ? sea.tag : "S1");
      const chipCls = sea ? sea.id : "s1";
      let mark = "";
      if (h.type === "special") mark = `<span class="poca-hist-done">★ 스페셜</span>`;
      else if (h.type === "exchange") mark = `<span class="poca-hist-done">🔁 교환</span>`;
      else if (h.duplicate) mark = `<span class="poca-hist-done">여분 +1</span>`;
      else if (h.completed) mark = `<span class="poca-hist-done">🎊 완성</span>`;
      return `<li class="g-${m.cls}"><span class="poca-season-chip ${chipCls} mini">${esc(tag)}</span><span class="poca-hist-code">${esc(h.type === "exchange" || h.type === "special" ? "" : (h.code || ""))}</span><span class="poca-hist-name">${esc(m.name)}</span><span class="poca-grade-badge g-${m.cls} mini">${esc(m.grade)}</span>${mark}</li>`;
    }).join("");
    return `<div class="poca-history"><div class="poca-history-title">📜 최근 뽑은 조각</div><ul class="poca-hist-list">${items}</ul></div>`;
  }

  function tabsHTML(st) {
    const defs = [{ id: "all", label: `전체 (${CARDS.length})` }].concat(SEASONS.map((sea) => ({
      id: sea.id, label: `${sea.label} · ${sea.title} (${seasonCards(sea.id).length})`
    })));
    return `<div class="poca-tabs" role="tablist" aria-label="시즌별 보기">` + defs.map((d) => {
      const on = seasonFilter === d.id;
      const done = completedIn(st, d.id), sp = specialIn(st, d.id);
      return `<button type="button" role="tab" aria-selected="${on ? "true" : "false"}" class="poca-tab${on ? " active" : ""}" data-poca-action="season" data-season="${d.id}">`
        + `<b>${esc(d.label)}</b><i>완성 ${done} · ★${sp}</i></button>`;
    }).join("") + `</div>`;
  }

  function exchangePanelHTML(st) {
    const dup = totalDup(st);
    if (dup < DUP_EXCHANGE_COST) {
      return `<div class="poca-exchange-panel locked"><span class="pxp-title">🔁 중복 4조각 → 원하는 멤버 1조각 교환</span>`
        + `<span class="pxp-sub">여분 중복 ${dup}/${DUP_EXCHANGE_COST} — 완성 카드에서 중복 조각을 4개 모으면 원하는 카드를 교환할 수 있어.</span></div>`;
    }
    return `<button type="button" class="poca-exchange-panel ready" data-poca-action="exchange-open">`
      + `<span class="pxp-title">🔁 중복 4조각 → 원하는 멤버 1조각 교환</span>`
      + `<span class="pxp-sub">여분 중복 ${dup}개 보유 · 원하는 카드 1장 골라 교환하기 →</span></button>`;
  }

  function binderHTML(st) {
    const done = totalCompleted(st);
    const sp = totalSpecial(st);
    const total = totalPieces(st);
    const dup = totalDup(st);
    const earned = rewardCounts(st);
    const qTotal = totalQuestionCount();
    const shown = CARDS.filter((c) => seasonFilter === "all" || c.season === seasonFilter);
    const flashHtml = flash ? `<div class="poca-flash" role="status">${esc(flash)}</div>` : "";
    return `<div class="modal-overlay poca-overlay" data-poca-backdrop>
      <div class="modal poca-binder" role="dialog" aria-modal="true" aria-label="포카 바인더">
        <div class="poca-head">
          <div class="poca-head-main">
            <div class="poca-kicker">TXT POCA BINDER · 시즌 1 ~ 시즌 4</div>
            <h3>🃏 포카 바인더</h3>
          </div>
          <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="바인더 닫기">✕</button>
        </div>
        <div class="poca-stats">
          <span class="poca-stat"><b>${done}/${CARDS.length}</b><i>완성 카드</i></span>
          <span class="poca-stat"><b>${sp}</b><i>★ 스페셜</i></span>
          <span class="poca-stat"><b>${total}</b><i>모은 조각</i></span>
        </div>
        <div class="poca-reward">
          <span class="pr-main">보상 문항 <b>국어·과학 ${earned.main}/${qTotal}</b></span>
          <span class="pr-sep">·</span>
          <span class="pr-bonus">영어 <b>${earned.bonus}개</b></span>
          <span class="pr-dup">여분 중복 <b>${dup}개</b></span>
        </div>
        ${ticketBlockHTML()}
        ${flashHtml}
        ${tabsHTML(st)}
        <p class="poca-rule">문제를 처음 맞히면 확률에 따라 <b>조각 1개</b>! 멤버를 먼저 뽑고(<b>범규 40%</b>·태현 25%·수빈 20%·연준 10%·휴닝카이 5%) 그 멤버의 <b>시즌 1~4</b> 중 하나를 고른다 — <b>미완성 시즌 1.0 : 완성 시즌 0.3</b> 가중치로 정규화(전부 미완성·전부 완성이면 <b>25%씩</b>). 같은 카드 <b>4조각</b>을 모으면 완성! 완성 카드에 조각이 더 나오면 <b>여분 중복</b>으로 쌓여(4개 → ✨ 스페셜 업그레이드 or 🔁 교환).</p>
        <div class="poca-grid">${shown.map((c) => cardHTML(st, c)).join("")}</div>
        ${exchangePanelHTML(st)}
        ${historyHTML(st)}
        <button type="button" class="btn primary big poca-close-btn" data-poca-action="close">닫기</button>
      </div>
    </div>`;
  }

  function zoomHTML(st, card) {
    const p = pieceCount(st, card);
    const done = p >= PER_CARD;
    const sp = done && isSpecial(st, card);
    const d = dupCountOf(st, card);
    const prog = done ? (sp ? "★ 스페셜 완성! 4/4" : "완성! 4/4") : `${p}/4 조각`;
    const flashHtml = flash ? `<div class="poca-flash" role="status">${esc(flash)}</div>` : "";
    let action = "";
    if (done && !sp) {
      const ok = d >= DUP_UPGRADE_COST;
      action = `<button type="button" class="btn ${ok ? "primary" : "ghost"} poca-upgrade-btn" data-poca-action="upgrade" data-c="${card.id}"${ok ? "" : " disabled"} aria-disabled="${ok ? "false" : "true"}">✨ 스페셜 홀로그램 업그레이드 (중복 4조각)</button>`
        + (ok ? `<div class="poca-zoom-hint ready">여분 중복 ${d}개 보유 — 탭하면 4개를 쓰고 스페셜 테두리를 입힌다!</div>`
              : `<div class="poca-zoom-hint">여분 중복 ${d}/${DUP_UPGRADE_COST} — ${DUP_UPGRADE_COST - d}개 더 모으면 업그레이드!</div>`);
    } else if (sp) {
      action = `<div class="poca-special-line">★ SPECIAL — 무지개·골드 홀로그램 테두리 적용 완료</div>`
        + (d > 0 ? `<div class="poca-zoom-hint">여분 중복 ${d}개</div>` : "");
    } else if (canExchange(st)) {
      action = `<button type="button" class="btn primary poca-upgrade-btn" data-poca-action="exchange-pick" data-c="${card.id}">🔁 중복 4조각으로 이 카드 1조각 교환</button>`;
    }
    return `<div class="modal-overlay poca-overlay poca-zoom-overlay" data-poca-backdrop>
      <div class="modal poca-zoom g-${card.cls}" role="dialog" aria-modal="true" aria-label="${esc(card.name)} ${esc(card.seasonTag)} 포카 크게 보기">
        <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="크게 보기 닫기">✕</button>
        <div class="poca-zoom-card g-${card.cls} ${done ? "complete" : "incomplete"}${sp ? " special" : ""}">
          ${artBlock(card, p, -1, done, sp)}
        </div>
        <div class="poca-zoom-info">
          <div class="poca-zoom-name">${esc(card.name)}</div>
          <div class="poca-zoom-sub"><span class="poca-season-chip ${card.season}">${esc(card.seasonTag)}</span><span class="poca-grade-badge g-${card.cls}">${esc(card.grade)}</span><span class="poca-zoom-prob">출현 확률 ${card.prob}%</span></div>
          <div class="poca-zoom-season">${esc(card.seasonLabel)} · ${esc(card.seasonTitle)} — ${esc(card.seasonSub)}</div>
          <div class="poca-zoom-prog ${done ? "done" : ""}">${esc(prog)}</div>
          ${sp ? "" : `<div class="poca-zoom-quote">${done ? (d ? `여분 중복 조각 ${d}개 보유` : "여분 중복 조각 없음 · 완성 카드에서 중복이 나오면 여기에 쌓여") : `아직 ${p}/4 조각 · ${PER_CARD - p}조각 더 모으면 완성!`}</div>`}
        </div>
        ${flashHtml}
        ${action}
        <button type="button" class="btn ghost" data-poca-action="close">닫기</button>
      </div>
    </div>`;
  }

  /* 방금 교환한 결과 인라인 배너 — ① 받은 조각 프리뷰(+완성이면 🎊) ② 카드 진행도 */
  function exResultHTML(res) {
    const card = res && cardById(res.target);
    if (!card) return "";
    const justDone = !!res.completed;
    const dupGained = !!res.duplicate;
    const lit = justDone || dupGained ? PER_CARD : res.pieces;
    const fresh = justDone ? PER_CARD - 1 : (dupGained ? -1 : res.pieces - 1);
    let sub;
    if (justDone) sub = "4/4 완성! 도감에 등록됐어 🎊";
    else if (dupGained) sub = `완성 카드 여분 중복 → 총 ${res.dupCount}개`;
    else sub = `${res.pieces}/4 조각 · ${PER_CARD - res.pieces}조각 더 모으면 완성`;
    return `<div class="poca-ex-result${justDone ? " is-complete" : ""}${dupGained ? " is-dup" : ""} g-${card.cls}">`
      + `<span class="poca-ex-res-art${justDone || dupGained ? " complete" : ""}${dupGained && isSpecial(state(), card) ? " special" : ""}" aria-hidden="true">`
      + quadHTML(card, lit, fresh)
      + (justDone || dupGained ? `<span class="poca-holo" aria-hidden="true"></span>` : "")
      + `</span>`
      + `<span class="poca-ex-res-main">`
      + `<span class="poca-ex-res-kicker">${justDone ? "🎊 방금 교환 — 포카 완성!" : dupGained ? "🔁 방금 교환 — 여분 중복 +1" : "🔁 방금 교환 — 조각 +1"}</span>`
      + `<span class="poca-ex-res-name"><b>${esc(card.name)}</b><span class="poca-season-chip ${card.season} mini">${esc(card.seasonTag)}</span><span class="poca-grade-badge g-${card.cls} mini">${esc(card.grade)}</span></span>`
      + `<span class="poca-ex-res-sub">${esc(sub)}</span>`
      + `</span></div>`;
  }

  function exchangeModalHTML(st) {
    const dup = totalDup(st);
    const can = dup >= DUP_EXCHANGE_COST;
    const times = Math.floor(dup / DUP_EXCHANGE_COST);
    /* 결과 배너 자리(미교환 시 안내)를 항상 같은 높이로 두어, 첫 교환 뒤에도 버튼 위치가 튀지 않게 한다 */
    const resHtml = exResult
      ? exResultHTML(exResult)
      : `<div class="poca-ex-result is-idle"><span class="poca-ex-res-idle">👇 카드를 누르면 방금 받은 조각 결과가 여기에 바로 표시돼 · 창은 그대로 열려 있어!</span></div>`;
    const emptyHtml = !can
      ? `<div class="poca-ex-empty"><b>여분 중복을 모두 교환했어요</b><span>${dup > 0 ? `여분 중복 ${dup}개 남음 · ${DUP_EXCHANGE_COST - dup}개 더 모이면 다시 교환할 수 있어.` : "여분 중복 0개 · 완성 카드에서 여분 중복 조각이 나오면 다시 모여!"}</span></div>`
      : "";
    const groups = SEASONS.map((sea) => {
      const rows = seasonCards(sea.id).map((c) => {
        const p = pieceCount(st, c), done = p >= PER_CARD, d = dupCountOf(st, c), sp = done && isSpecial(st, c);
        const effect = done ? `완성 · 여분 중복 ${d} → <b>여분 중복 +1</b>` : `${p}/4 조각 → <b>${p + 1}/4${p === 3 ? " (자동 완성!)" : ""}</b>`;
        const last = !!(exResult && exResult.target === c.id);
        return `<button type="button" class="poca-ex-row g-${c.cls}${done ? " is-done" : ""}${sp ? " is-special" : ""}${last ? " is-last" : ""}${can ? "" : " is-locked"}" data-poca-action="exchange-pick" data-c="${c.id}"${can ? "" : ` disabled aria-disabled="true"`}>`
          + `<span class="poca-ex-thumb" style="background-image:url('${c.img}')" aria-hidden="true"></span>`
          + `<span class="poca-ex-main"><span class="poca-ex-name"><b>${esc(c.name)}</b><span class="poca-grade-badge g-${c.cls} mini">${esc(c.grade)}</span>${sp ? `<span class="poca-ex-star">★</span>` : ""}</span>`
          + `<span class="poca-ex-eff">${effect}</span></span>`
          + `<span class="poca-ex-go">${can ? "교환" : "여분 부족"}</span></button>`;
      }).join("");
      return `<div class="poca-ex-group"><div class="poca-ex-group-title"><span class="poca-season-chip ${sea.id}">${sea.tag}</span> ${esc(sea.label)} · ${esc(sea.title)}</div>${rows}</div>`;
    }).join("");
    return `<div class="modal-overlay poca-overlay" data-poca-backdrop>
      <div class="modal poca-exchange" role="dialog" aria-modal="true" aria-label="중복 조각 교환">
        <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="교환 닫기">✕</button>
        <div class="poca-kicker">DUPLICATE EXCHANGE</div>
        <h3>🔁 중복 4조각 → 원하는 멤버 1조각 교환</h3>
        <div class="poca-ex-top" role="status" aria-live="polite">
          <div class="poca-ex-counts">
            <span class="poca-ex-dup">여분 중복 <b>${dup}개</b></span>
            <span class="poca-ex-sep">·</span>
            <span class="poca-ex-times${can ? "" : " is-zero"}">${can ? `지금 <b>${times}회</b> 교환 가능` : "교환 가능 0회"}</span>
          </div>
          ${resHtml}
          ${emptyHtml}
        </div>
        <p class="poca-ex-lead">여분 중복 <b>${dup}개</b> 중 <b>4개</b>를 차감하고, 고른 카드 1장에 조각을 넣어. <b>미완성 카드</b>는 조각 +1(4/4가 되면 자동 완성!), <b>완성 카드</b>는 여분 중복 +1(스페셜 업그레이드용). 차감은 중복이 많은 카드부터!</p>
        ${groups}
        <button type="button" class="btn ghost poca-close-btn" data-poca-action="close">닫기</button>
      </div>
    </div>`;
  }

  function awardHTML(res) {
    const card = cardById(res.card) || cardOf(res.member, res.season);
    if (!card) return "";
    const justDone = !!res.completed;
    const dupGained = !!res.duplicate;
    const sp = !!res.special && (justDone || dupGained || isComplete(state(), card));
    const lit = justDone ? PER_CARD : (dupGained ? PER_CARD : res.progress);
    const fresh = justDone ? PER_CARD - 1 : (dupGained ? -1 : res.progress - 1);
    const seasonText = `${card.seasonLabel} · ${card.seasonTitle}`;
    const kicker = justDone ? "🎊 포카 완성!" : dupGained ? "✨ 여분 중복 조각!" : "🎉 새 포카 조각!";
    const progText = justDone ? "완성! 4/4" : dupGained ? `여분 중복 +1 · 총 ${res.dupCount}개` : `${res.progress}/4 조각`;
    /* 문구는 세 경우를 엄격히 분리한다 — 미완성 새 조각(1/4~3/4)에는 여분 중복 안내를 붙이지 않고,
       완성(4/4)·여분 중복(+1)에만 여분 중복 안내를 쓴다. */
    let sub, banner;
    if (justDone) {
      sub = "완성 카드로 도감에 등록! 이 카드 조각이 더 나오면 여분 중복 +1 · 4개 모으면 스페셜 업그레이드 or 교환";
      banner = `✦ 4조각을 모아 <b>${esc(card.name)}</b> ${esc(card.seasonTag)} 포카 1장 완성! ✦`;
    } else if (dupGained) {
      const ready = res.dupCount >= DUP_UPGRADE_COST;
      const dupHint = ready
        ? (sp ? `여분 중복 ${res.dupCount}개 — 🔁 교환 가능!` : `여분 중복 ${res.dupCount}개 — 4개 모았어! ✨ 스페셜 업그레이드 or 🔁 교환 가능!`)
        : (sp ? "여분 중복 조각 +1! 4개 모으면 🔁 교환" : "여분 중복 조각 +1! 4개 모으면 ✨ 스페셜 업그레이드 or 🔁 교환");
      sub = dupHint;
      banner = dupHint;
    } else {
      sub = `다음 조각까지 ${PER_CARD - res.progress}개 · 4조각 모으면 포카 1장 완성!`;
      banner = "";
    }
    return `<div class="modal-overlay poca-overlay poca-award-overlay" data-poca-backdrop>
      <div class="modal poca-award g-${card.cls}${justDone ? " is-complete" : ""}${dupGained ? " is-duplicate" : ""}${sp ? " is-special" : ""}" role="dialog" aria-modal="true" aria-label="포카 조각 획득">
        <button type="button" class="ask-close poca-x" data-poca-action="close" aria-label="조각 팝업 닫기">✕</button>
        <div class="poca-award-kicker">${kicker}</div>
        <div class="poca-award-season"><span class="poca-season-chip ${card.season}">${esc(card.seasonTag)}</span> ${esc(seasonText)}</div>
        <div class="poca-award-main">
          <div class="poca-award-art${justDone || dupGained ? " complete" : " mosaic"}${sp ? " special" : ""}">
            ${artBlock(card, lit, fresh, justDone || dupGained, sp)}
          </div>
          <div class="poca-award-info">
            <div class="poca-award-name">${esc(card.name)} <span class="poca-grade-badge g-${card.cls}">${esc(card.grade)}</span></div>
            <div class="poca-award-meta">출현 확률 ${card.prob}% · ${esc(res.code)} 보상</div>
            <div class="poca-award-prog ${justDone ? "done" : ""}">${esc(progText)}</div>
            <div class="poca-award-sub">${esc(sub)}</div>
          </div>
        </div>
        ${banner ? `<div class="poca-award-banner">${banner}</div>` : ""}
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
    const sp = totalSpecial(st);
    const total = totalPieces(st);
    const earned = rewardCounts(st);
    const qTotal = totalQuestionCount();
    const sub = `완성 ${done}/${CARDS.length}장${sp ? ` · ★${sp}` : ""} · 조각 ${total}개 · 국어·과학 ${earned.main}/${qTotal}${earned.bonus ? ` · 영어 ${earned.bonus}개` : ""}`;
    return `<button type="button" class="poca-entry" data-poca-action="open" aria-label="포카 바인더 열기 — 완성 ${done}장, 스페셜 ${sp}장, 모은 조각 ${total}개">`
      + `<span class="poca-entry-ico" aria-hidden="true">🃏</span>`
      + `<span class="poca-entry-main"><b>포카 바인더 <span class="poca-entry-tag">TXT</span><span class="poca-entry-tag s2">S1–S4</span></b><span class="poca-entry-sub">${esc(sub)}</span></span>`
      + `<span class="poca-entry-go">열기 →</span>`
      + `</button>`;
  }
  function studyBadgeHTML() {
    const st = state();
    const done = totalCompleted(st);
    const sp = totalSpecial(st);
    return `<button type="button" class="poca-head-btn" data-poca-action="open" aria-label="포카 바인더 열기 — 완성 ${done}장"><span class="phb-ico" aria-hidden="true">🃏</span><span class="phb-label">도감</span><span class="phb-count">${done}</span>${sp ? `<span class="phb-star" aria-hidden="true">★${sp}</span>` : ""}</button>`;
  }

  /* ── 레이어(바인더 · 확대 · 교환 · 획득 팝업) ── */
  function ensureRoot() {
    let r = document.getElementById("poca-root");
    if (!r) { r = document.createElement("div"); r.id = "poca-root"; document.body.appendChild(r); }
    return r;
  }
  /* 모달(내부 스크롤)이 열려 있는 동안 문서 스크롤을 2px 유지 — Android WebView 당겨서 새로고침 차단.
   * app.js 의 StudyLab.holdScroll/releaseScroll (없으면 무시). */
  function setModalScrollHold(on) {
    try {
      const lab = window.StudyLab;
      if (!lab) return;
      if (on && typeof lab.holdScroll === "function") lab.holdScroll("poca");
      if (!on && typeof lab.releaseScroll === "function") lab.releaseScroll("poca");
    } catch (e) { /* */ }
  }
  let lastLayerHtml = null;
  let lastLayerKey = null;
  /* 모달(.modal)·오버레이의 스크롤 위치를 잡아 두었다 되돌린다.
   * progresssync:applied 마다 Poca.reload() → renderLayer() 가 innerHTML 을 갈아 끼워
   * 포카 바인더를 내리다가도 스크롤이 맨 위로 튀던 버그(2026-12-20) 수정. */
  function captureLayerScroll(root) {
    const ov = root.querySelector(".modal-overlay");
    const md = root.querySelector(".modal");
    return { overlay: ov ? (ov.scrollTop || 0) : 0, modal: md ? (md.scrollTop || 0) : 0 };
  }
  function restoreLayerScroll(root, sc) {
    if (!sc) return;
    const ov = root.querySelector(".modal-overlay");
    if (ov && sc.overlay > 0) ov.scrollTop = sc.overlay;
    const md = root.querySelector(".modal");
    if (md && sc.modal > 0) md.scrollTop = sc.modal;
  }
  function renderLayer() {
    const root = ensureRoot();
    if (!layer) { root.innerHTML = ""; lastLayerHtml = ""; lastLayerKey = null; setModalScrollHold(false); return; }
    const st = state();
    let html = "";
    if (layer === "binder") html = binderHTML(st);
    else if (layer === "zoom") { const c = cardById(zoomId); html = c ? zoomHTML(st, c) : ""; }
    else if (layer === "exchange") html = exchangeModalHTML(st);
    else if (layer === "award") html = awardRes ? awardHTML(awardRes) : "";
    const key = layer + ":" + (layer === "zoom" ? zoomId : "");
    /* 내용이 그대로면 DOM 을 다시 만들지 않는다 — 스크롤·포커스·관성 스크롤 유지 */
    if (html === lastLayerHtml && root.firstChild) { lastLayerKey = key; return; }
    /* 같은 레이어를 다시 그릴 때만 스크롤 위치를 보존한다(바인더→크게 보기 같은 레이어 전환은 맨 위부터) */
    const sameLayer = key === lastLayerKey;
    const sc = sameLayer ? captureLayerScroll(root) : null;
    root.innerHTML = html;
    lastLayerHtml = html;
    lastLayerKey = key;
    restoreLayerScroll(root, sc);
    if (root.querySelector(".modal-overlay")) setModalScrollHold(true);
    else setModalScrollHold(false);
  }
  function focusClose() {
    try {
      const root = document.getElementById("poca-root");
      const btn = root && root.querySelector(".poca-x");
      if (btn && btn.focus) btn.focus({ preventScroll: true });
    } catch (e) { /* */ }
  }
  function openBinder() { layer = "binder"; zoomId = null; flash = null; exResult = null; renderLayer(); focusClose(); }
  function openZoom(id, keepFlash) { if (!keepFlash) flash = null; exResult = null; layer = "zoom"; zoomId = id; renderLayer(); focusClose(); }
  function openExchange() { if (!canExchange(state())) { toast(`여분 중복이 ${DUP_EXCHANGE_COST - totalDup(state())}개 부족해!`); return; } layer = "exchange"; zoomId = null; flash = null; exResult = null; renderLayer(); focusClose(); }
  function showAward(res) { if (!res) return; awardRes = res; layer = "award"; zoomId = null; flash = null; exResult = null; renderLayer(); focusClose(); }
  function closeLayer() {
    if (layer === "zoom") { flash = null; exResult = null; layer = "binder"; zoomId = null; renderLayer(); focusClose(); return; }   // 크게 보기 닫기 → 바인더로
    /* 교환 창 닫기 → 바인더로 (마지막 교환 결과 flash 는 바인더 상단에 남긴다) */
    if (layer === "exchange") { exResult = null; layer = "binder"; zoomId = null; renderLayer(); focusClose(); return; }
    flash = null; exResult = null;
    layer = null; zoomId = null; awardRes = null; renderLayer();
  }

  function onCard(id) {
    const card = cardById(id);
    if (!card) return;
    const st = state();
    const p = pieceCount(st, card);
    if (p >= PER_CARD) { openZoom(id); return; }
    toast(`아직 ${p}/4 조각! ${PER_CARD - p}조각 더 모으면 ${card.name} ${card.seasonTag} 포카가 완성돼.`);
  }

  function doUpgrade(cardId) {
    const res = upgradeSpecial(cardId);
    if (!res.ok) {
      if (res.reason === "not_enough_dup") toast(`여분 중복이 ${res.need}개 부족해! (${res.dup}/4)`);
      else if (res.reason === "already_special") toast("이미 스페셜 홀로그램이 적용된 카드야!");
      else toast("완성 카드만 스페셜 업그레이드할 수 있어.");
      return;
    }
    const sea = seasonById(res.season);
    flash = `✨ ${res.name} ${sea ? sea.tag : "S1"} 스페셜 홀로그램 업그레이드 완료! (여분 중복 ${res.dupLeft}개 남음)`;
    toast(`✨ ${res.name} 스페셜 홀로그램 업그레이드 완료!`);
    openZoom(cardId, true);
  }

  function doExchange(cardId) {
    const res = exchangeDup(cardId);
    if (!res.ok) {
      if (res.reason === "not_enough_dup") toast(`여분 중복이 ${res.need}개 부족해!`);
      else toast("교환할 수 없어.");
      if (layer === "exchange") renderLayer();   // 남은 여분이 바뀌었으면 버튼 비활성 상태를 즉시 반영
      return;
    }
    const what = res.completed ? `🎊 ${res.name} ${res.seasonTag} 포카 완성!` : res.duplicate ? `${res.name} ${res.seasonTag} 여분 중복 +1` : `${res.name} ${res.seasonTag} 조각 ${res.pieces}/4`;
    flash = `🔁 중복 4조각 교환 완료 → ${what} (남은 여분 중복 ${res.totalDupLeft}개)`;
    toast(`🔁 교환 완료 → ${what}`);
    exResult = res;
    if (layer === "exchange") {
      /* 교환 창은 그대로 유지 — 같은 레이어라 스크롤 위치도 보존되고 결과·남은 여분·버튼 상태만 즉시 갱신된다 */
      renderLayer();
    } else {
      /* 확대 모달에서 교환한 경우에도 교환 창으로 넘어가 결과 배너와 함께 연달아 교환할 수 있게 */
      layer = "exchange"; zoomId = null; renderLayer(); focusClose();
    }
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
    if (act === "season") {
      const s = el.getAttribute("data-season");
      seasonFilter = seasonById(s) ? s : "all";
      flash = null;
      renderLayer();
      return;
    }
    if (act === "exchange-open") { openExchange(); return; }
    if (act === "exchange-pick") { doExchange(el.getAttribute("data-c")); return; }
    if (act === "upgrade") { doUpgrade(el.getAttribute("data-c")); return; }
  }
  function onDocKey(e) {
    if (e.key === "Escape" && layer) closeLayer();
  }

  function init() {
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onDocKey);
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  window.Poca = {
    STORE_KEY: STORE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    PER_CARD: PER_CARD,
    DUP_UPGRADE_COST: DUP_UPGRADE_COST,
    DUP_EXCHANGE_COST: DUP_EXCHANGE_COST,
    MEMBERS: MEMBERS,
    SEASONS: SEASONS,
    CARDS: CARDS,
    memberById: memberById,
    cardById: cardById,
    cardOf: cardOf,
    seasonById: seasonById,
    normalize: normalize,
    drawMember: drawMember,
    pickSeason: pickSeason,
    seasonWeights: seasonWeights,
    seasonProb: seasonProb,
    drawCard: drawCard,
    award: award,
    upgradeSpecial: upgradeSpecial,
    exchangeDup: exchangeDup,
    canUpgradeSpecial: canUpgradeSpecial,
    canExchange: canExchange,
    showAward: showAward,
    openBinder: openBinder,
    openZoom: openZoom,
    openExchange: openExchange,
    closeLayer: closeLayer,
    homeEntryHTML: homeEntryHTML,
    studyBadgeHTML: studyBadgeHTML,
    getState: function () { return JSON.parse(JSON.stringify(state())); },
    reload: function () {
      /* poca 저장값이 실제로 바뀌었을 때만 다시 읽고 그린다 — 공부 시간 틱·함보카 등 다른 키만 바뀐
         progresssync:applied(1초 폴링마다 반복)로 교환 창이 불필요하게 다시 그려지지 않게. */
      let raw = null;
      try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
      if (mem && raw === memRaw) return;
      mem = null; memRaw = null;
      if (layer) renderLayer();
    },
    rewardCounts: function (st) { return rewardCounts(st || state()); },
    summarize: function (st) {
      const s = st || state();
      return CARDS.map((c) => {
        const p = pieceCount(s, c);
        return {
          id: c.id, card: c.id, member: c.member, season: c.season, name: c.name, grade: c.grade, prob: c.prob,
          total: p, pieces: p, completed: p >= PER_CARD ? 1 : 0, progress: p >= PER_CARD ? 0 : p,
          done: p >= PER_CARD, dup: dupCountOf(s, c), special: isComplete(s, c) && isSpecial(s, c)
        };
      });
    },
    totalCompleted: function () { return totalCompleted(state()); },
    totalSpecial: function () { return totalSpecial(state()); },
    totalDup: function () { return totalDup(state()); },
    totalPieces: function () { return totalPieces(state()); },
    isAwarded: function (code) { return hasOwn(state().awardedQuestions, String(code == null ? "" : code).trim().toUpperCase()); }
  };
})();
