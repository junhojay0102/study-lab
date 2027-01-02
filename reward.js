/*! study-lab · ⏱ 공부 시간 트래킹 + 🎬 시크릿 자컨 상영관(공부 보상 시청권) 연결
 *  - 저장: localStorage "study_lab_time_v1" — english/vocab.html(함보카)과 같은 스키마를 공유한다.
 *      v1 = { v:1, total_seconds, bucket_seconds, reset_seq, spent_seq, last_active, updated_at, proof }
 *      · total_seconds  : 평생 누적 공부 시간(초) — 🔒 실제 풀이 액션이 있을 때만 확정 적립
 *      · bucket_seconds : 마지막 시청권 교환 이후 공부 시간(저금통). 서버가 새 시청권을 교환하면
 *                         0으로 리셋되고, 공부 화면이 ?bucket_reset=N&spent_seq=N 로 돌아올 때 0이 된다.
 *      · reset_seq      : 서버 교환 번호(redemption_seq) 중 마지막으로 반영한 값
 *      · spent_seq      : 사용한 시청권 수(서버 redemption_seq) — 바인더 '🎬 영상 시청권 N장' 표시용
 *      · proof          : { sci_actions, kor_actions, vocab_actions, discarded_seconds,
 *                           discarded_events, last_action_at, idle_cap_s:90, version:2 }
 *                          (2026-12-21 엄격 검증 — 기존 데이터에 없으면 0 기본값으로 호환)
 *  - 🔒 엄격 검증 타이머(2026-12-21): 화면이 보이고 무입력 90초 이내일 때 흐르는 시간은
 *    임시 버퍼(pending)에만 모으고, 실제 풀이 액션(noteStudyAction)이 있을 때만 확정 적립한다.
 *    · 단순 터치·스크롤만으로는 0초도 적립되지 않는다(무입력 90초 컷 · 풀이 액션 필수).
 *    · 버퍼 상한: 기본(과학·국어 객관식) 180초 · 국어 지문/서술형(isKoreanContext) 240초.
 *      상한을 넘긴 방치 시간과 세션 종료·숨김 시 미확정 버퍼는 폐기하고 discarded_seconds 에 기록.
 *  - 상영관 링크: http://151.145.74.100:5000/study/reward/?cards=&study=&bucket=&seq=&from=study-lab
 *    (HTTPS github.io → HTTP 주소는 최상위 이동 링크라 혼합 콘텐츠 차단을 받지 않는다.)
 */
(function () {
  "use strict";

  var TIME_KEY = "study_lab_time_v1";
  var REWARD_URL = "http://151.145.74.100:5000/study/reward/";
  var CARDS_PER_TICKET = 5;
  var CARDS_TOTAL = 20;              // 4시즌 × 5멤버 — 2027-01-02 시즌 3·4 추가로 10 → 20 (최대 시청권 4장)
  var TICK_MS = 5000;
  var RECEIPT_KEY = "study_lab_reward_receipt_v1";   // 🔐 오라클 서명 영수증 미러 (sync.js 가 progress.json 으로 동기화)
  var KEY_URL = "reward-key.json";                    // 오라클 공개키(공개 정보만)
  var receiptState = null;

  /* ── 🔒 엄격 검증 타이머 코어 ────────────────────────────────────────
   *  브라우저(reward.js)와 Node 단위 테스트(qa/sync.test.js)가 같은 코드를 쓰도록 분리했다.
   *  english/vocab.js 의 TimeReward 도 같은 코어(createStrictTimerCore)를 쓴다.
   *  opts: { key, storage, now, isVisible, isStudyContext, isKoreanContext }
   * ─────────────────────────────────────────────────────────────────── */
  function createStrictTimerCore(opts) {
    opts = opts || {};
    var coreKey = opts.key || "study_lab_time_v1";
    var TICK_MS_C = 5000;
    var MAX_TICK_MS = 15000;                    // 절전·탭 정지 뒤 한 번에 많이 더하지 않도록
    var IDLE_CAP_MS = 90 * 1000;                // 무입력 90초 컷 (기존 5분 → 90초)
    var PENDING_CAP_MS = 180 * 1000;            // 기본 인정 버퍼 상한 180초 (과학·국어 객관식·영어)
    var PENDING_CAP_KOREAN_MS = 240 * 1000;     // 국어 비문학 지문/서술형 화면 상한 240초
    var MARK_THROTTLE_MS = 800;
    var PROOF_VERSION = 2;
    var nowFn = opts.now || function () { return Date.now(); };
    var isVisibleFn = opts.isVisible || function () { return true; };
    var isStudyFn = opts.isStudyContext || function () { return true; };
    var isKoreanFn = opts.isKoreanContext || function () { return false; };
    var store = opts.storage || null;

    var pendingMs = 0;        // 실제 풀이 액션이 있을 때만 확정할 임시 버퍼(영속 저장 안 함)
    var discardCarryMs = 0;   // 1초 미만 폐기분 이월
    var lastTick = nowFn();
    var lastMarkAt = 0;
    var st = load();

    function defaultProof() {
      return {
        sci_actions: 0, kor_actions: 0, vocab_actions: 0,
        discarded_seconds: 0, discarded_events: 0, last_action_at: 0,
        idle_cap_s: IDLE_CAP_MS / 1000, version: PROOF_VERSION
      };
    }
    function normalizeProof(raw) {
      var p = defaultProof();
      if (raw && typeof raw === "object") {
        p.sci_actions = Math.max(0, Math.floor(Number(raw.sci_actions) || 0));
        p.kor_actions = Math.max(0, Math.floor(Number(raw.kor_actions) || 0));
        p.vocab_actions = Math.max(0, Math.floor(Number(raw.vocab_actions) || 0));
        p.discarded_seconds = Math.max(0, Math.floor(Number(raw.discarded_seconds) || 0));
        p.discarded_events = Math.max(0, Math.floor(Number(raw.discarded_events) || 0));
        p.last_action_at = Math.max(0, Math.floor(Number(raw.last_action_at) || 0));
      }
      p.idle_cap_s = IDLE_CAP_MS / 1000;
      p.version = PROOF_VERSION;
      return p;
    }
    function defaults() {
      return {
        v: 1, total_seconds: 0, bucket_seconds: 0, reset_seq: 0, spent_seq: 0,
        last_active: 0, updated_at: 0, proof: defaultProof()
      };
    }
    function normalizeState(raw) {
      var d = defaults();
      if (raw && typeof raw === "object") {
        d.total_seconds = Math.max(0, Math.floor(Number(raw.total_seconds) || 0));
        d.bucket_seconds = Math.min(d.total_seconds, Math.max(0, Math.floor(Number(raw.bucket_seconds) || 0)));
        d.reset_seq = Math.max(0, Math.floor(Number(raw.reset_seq) || 0));
        d.spent_seq = Math.max(0, Math.floor(Number(raw.spent_seq) || 0));
        d.last_active = Math.max(0, Math.floor(Number(raw.last_active) || 0));
        d.updated_at = Math.max(0, Math.floor(Number(raw.updated_at) || 0));
        d.proof = normalizeProof(raw.proof);
      }
      return d;
    }
    function load() {
      var raw = null;
      try { raw = store ? JSON.parse(store.getItem(coreKey) || "null") : null; } catch (e) { raw = null; }
      return normalizeState(raw);
    }
    function save() {
      st.updated_at = nowFn();
      try { if (store) store.setItem(coreKey, JSON.stringify(st)); } catch (e) { /* 저장소 차단 → 메모리 유지 */ }
    }
    function clone(v) { return JSON.parse(JSON.stringify(v)); }
    function getState() { return clone(st); }
    function reload() {
      /* 동기화 반영으로 localStorage 가 바뀌어도 진행 중인 입력 신선도(last_active)와
         아직 확정하지 않은 버퍼(pendingMs)는 유지한다. */
      var l = load();
      l.last_active = Math.max(l.last_active, st.last_active);
      st = l;
    }
    function pendingCapMs() { return isKoreanFn() ? PENDING_CAP_KOREAN_MS : PENDING_CAP_MS; }
    function addDiscarded(ms) {
      if (!(ms > 0)) return;
      discardCarryMs += ms;
      var sec = Math.floor(discardCarryMs / 1000);
      discardCarryMs -= sec * 1000;
      if (sec > 0) st.proof.discarded_seconds += sec;
      st.proof.discarded_events += 1;
    }
    function discardPending() {
      if (pendingMs <= 0) return false;
      addDiscarded(pendingMs);
      pendingMs = 0;
      save();
      return true;
    }
    /* 흐르는 시간을 pending 버퍼에 모은다. 확정(total/bucket)은 절대 여기서 하지 않는다. */
    function accrue(allowHidden) {
      var now = nowFn();
      if (!allowHidden && !isVisibleFn()) { lastTick = now; return false; }
      if (!isStudyFn()) { lastTick = now; return discardPending(); }
      if (now - st.last_active > IDLE_CAP_MS) { lastTick = now; return discardPending(); }
      var delta = Math.min(Math.max(0, now - lastTick), MAX_TICK_MS);
      lastTick = now;
      if (delta <= 0) return false;
      pendingMs += delta;
      var cap = pendingCapMs();
      if (pendingMs > cap) {
        var excess = pendingMs - cap;
        pendingMs = cap;
        addDiscarded(excess);
        save();
        return true;
      }
      return false;
    }
    function tick() { return accrue(false); }
    function resume() { lastTick = nowFn(); }
    /* 화면 숨김·탭 이탈(pagehide·visibilitychange hidden): 마지막으로 흐른 시간까지 버퍼에 모은 뒤
       풀이 액션이 없었으므로 전량 폐기하고 discarded_seconds 에 기록한다. */
    function onHide() {
      var now = nowFn();
      var delta = Math.min(Math.max(0, now - lastTick), MAX_TICK_MS);
      lastTick = now;
      if (delta > 0 && isStudyFn() && now - st.last_active <= IDLE_CAP_MS) {
        pendingMs += delta;
        var cap = pendingCapMs();
        if (pendingMs > cap) {
          var excess = pendingMs - cap;
          pendingMs = cap;
          addDiscarded(excess);
        }
      }
      var discarded = discardPending();
      if (!discarded && delta > 0) {
        /* 버퍼 폐기는 없었지만 상한 초과분만 폐기된 경우 저장 */
        save();
      }
      return discarded;
    }
    function markActive() {
      var now = nowFn();
      if (now - lastMarkAt < MARK_THROTTLE_MS) return;
      lastMarkAt = now;
      st.last_active = now;
    }
    /* 🎯 진짜 풀이 액션: 지금까지 pending 버퍼를 확정(total_seconds·bucket_seconds)하고
       해당 과목의 액션 카운터를 +1 한다. meta.count === false 면 시간만 확정하고 카운터는 건너뛴다
       (서술형 타이핑 중 5초마다 버퍼만 커밋할 때 사용). */
    function noteStudyAction(kind, meta) {
      var now = nowFn();
      accrue(false);
      var sec = Math.floor(pendingMs / 1000);
      var saved = false;
      if (sec > 0) {
        pendingMs -= sec * 1000;
        st.total_seconds += sec;
        st.bucket_seconds = Math.min(st.total_seconds, st.bucket_seconds + sec);
        saved = true;
      }
      var k = String(kind || "").toLowerCase();
      var counterKey = "";
      if (k === "sci") counterKey = "sci_actions";
      else if (k === "kor" || k === "korean") counterKey = "kor_actions";
      else if (k === "vocab" || k === "vocab_actions" || k === "word" || k === "eng" || k === "english") counterKey = "vocab_actions";
      if (!counterKey) return { ok: false, committed_seconds: sec, pending_ms: pendingMs };
      var counted = !(meta && meta.count === false);
      if (counted) {
        st.proof[counterKey] += 1;
        saved = true;
      }
      if (now > st.proof.last_action_at) {
        st.proof.last_action_at = now;
        saved = true;
      }
      if (saved) save();
      return { ok: true, committed_seconds: sec, counter: counterKey, counted: counted, pending_ms: pendingMs };
    }
    /* 서버 상영관 → 공부 화면 복귀 링크(?bucket_reset=N&spent_seq=N) 처리 */
    function applyResetParams(search) {
      var p = null;
      try { p = new URLSearchParams(search || ""); } catch (e) { p = null; }
      if (!p) return { handled: false, changed: false, query: null };
      var changed = false;
      if (p.has("bucket_reset")) {
        var n = Math.max(0, parseInt(p.get("bucket_reset"), 10) || 0);
        if (n > st.reset_seq) { st.reset_seq = n; st.bucket_seconds = 0; changed = true; }
        if (p.has("spent_seq")) {
          var s1 = Math.max(0, parseInt(p.get("spent_seq"), 10) || 0);
          if (s1 > st.spent_seq) { st.spent_seq = s1; changed = true; }
        } else if (n > st.spent_seq) { st.spent_seq = n; changed = true; }
        p.delete("bucket_reset");
        p.delete("spent_seq");
      } else if (p.has("spent_seq")) {
        var s2 = Math.max(0, parseInt(p.get("spent_seq"), 10) || 0);
        if (s2 > st.spent_seq) { st.spent_seq = s2; changed = true; }
        p.delete("spent_seq");
      } else {
        return { handled: false, changed: false, query: null };
      }
      if (changed) save();
      var qs = "";
      try { qs = p.toString(); } catch (e) { qs = ""; }
      return { handled: true, changed: changed, query: qs };
    }

    return {
      KEY: coreKey, TICK_MS: TICK_MS_C, MAX_TICK_MS: MAX_TICK_MS,
      IDLE_CAP_MS: IDLE_CAP_MS, IDLE_CAP_S: IDLE_CAP_MS / 1000,
      PENDING_CAP_MS: PENDING_CAP_MS, PENDING_CAP_KOREAN_MS: PENDING_CAP_KOREAN_MS,
      PROOF_VERSION: PROOF_VERSION,
      getState: getState, reload: reload, save: save, clone: clone,
      tick: tick, resume: resume, onHide: onHide, markActive: markActive,
      noteStudyAction: noteStudyAction, applyResetParams: applyResetParams,
      pendingSeconds: function () { return pendingMs / 1000; },
      pendingCapSeconds: function () { return pendingCapMs() / 1000; },
      normalizeState: normalizeState, defaultProof: defaultProof
    };
  }

  var STRICT_TIMER_CONSTANTS = {
    TICK_MS: TICK_MS, MAX_TICK_MS: 15000,
    IDLE_CAP_MS: 90 * 1000, IDLE_CAP_S: 90,
    PENDING_CAP_MS: 180 * 1000, PENDING_CAP_KOREAN_MS: 240 * 1000,
    PROOF_VERSION: 2
  };

  /* 공부 화면(과학·국어 학습 보기)일 때만 시간을 센다. 홈·바인더만 볼 때는 세지 않음. */
  function isStudyContext() {
    if (typeof document === "undefined") return false;
    var app = document.getElementById("app");
    return !!(app && /\bstudy\b/.test(app.className || ""));
  }
  /* 국어 비문학 지문/서술형 화면 — 버퍼 상한 240초 */
  function isKoreanContext() {
    if (typeof document === "undefined") return false;
    var app = document.getElementById("app");
    return !!(app && /\bkor\b/.test(app.className || ""));
  }

  var timer = createStrictTimerCore({
    key: TIME_KEY,
    storage: (typeof localStorage !== "undefined" ? localStorage : null),
    now: function () { return Date.now(); },
    isVisible: function () {
      if (typeof document === "undefined") return true;
      return !(document.visibilityState && document.visibilityState !== "visible");
    },
    isStudyContext: isStudyContext,
    isKoreanContext: isKoreanContext
  });

  function fmtStudy(sec) {
    var m = Math.max(0, Math.floor(Number(sec || 0) / 60));
    var h = Math.floor(m / 60), mm = m % 60;
    return h > 0 ? (h + "시간 " + mm + "분") : (mm + "분");
  }
  function fmtBlocked(sec) {
    sec = Math.max(0, Math.floor(Number(sec || 0)));
    if (sec < 60) return sec + "초";
    var m = Math.floor(sec / 60), h = Math.floor(m / 60);
    if (h > 0) return h + "시간 " + (m % 60) + "분";
    return m + "분";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* 서버 상영관 → 공부 화면 복귀 링크(?bucket_reset=N&spent_seq=N) 처리 */
  function applyUrlParams() {
    var res = timer.applyResetParams(location.search);
    if (!res || !res.handled) return;
    var qs = res.query == null ? "" : res.query;
    try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + (location.hash || "")); } catch (e) { /* */ }
  }

  /* ── 🔐 오라클 RSA-2048 보상 영수증 미러 ──────────────────────────
   *  · 상영관(http://151.145.74.100:5000/study/reward/)에서 돌아올 때 URL 해시(#reward_receipt=…)
   *    로 오라클 서명 영수증을 받아 저장하고, 공개키(reward-key.json)로 브라우저에서 검증한다.
   *  · https://junhojay0102.github.io (보안 컨텍스트)라서 crypto.subtle(RSASSA-PKCS1-v1_5) 사용 가능.
   *  · 이 값은 표시용 미러다. 실제 보상은 오라클 서버 원장 + 서명 영수증만 권위있다.
   * ─────────────────────────────────────────────────────────── */
  function b64ToBytes(b64) {
    var s = String(b64 || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
    var escs = unescape(encodeURIComponent(str)), out = new Uint8Array(escs.length);
    for (var i = 0; i < escs.length; i++) out[i] = escs.charCodeAt(i);
    return out;
  }
  function canonicalJson(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canonicalJson).join(",") + "]";
    var keys = Object.keys(v).sort();
    return "{" + keys.map(function (k) { return JSON.stringify(k) + ":" + canonicalJson(v[k]); }).join(",") + "}";
  }
  function normalizeReceipt(raw) {
    if (!raw || typeof raw !== "object") return null;
    var rc = raw.receipt && typeof raw.receipt === "object" ? raw.receipt : raw;
    var p = rc.payload && typeof rc.payload === "object" ? rc.payload : null;
    if (!p || typeof rc.signature !== "string" || !rc.signature) return null;
    return {
      v: 1, seq: Math.max(0, Math.floor(Number(p.seq) || 0)),
      receipt: { payload: p, signature: rc.signature },
      verified: raw.verified === true, verified_at: Math.max(0, Math.floor(Number(raw.verified_at) || 0)),
      fingerprint: String(raw.fingerprint || ""), error: String(raw.error || "")
    };
  }
  function loadReceipt() {
    if (receiptState !== null) return receiptState;
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(RECEIPT_KEY) || "null"); } catch (e) { raw = null; }
    receiptState = normalizeReceipt(raw);
    return receiptState;
  }
  function saveReceipt(v) {
    receiptState = normalizeReceipt(v);
    try { if (receiptState) localStorage.setItem(RECEIPT_KEY, JSON.stringify(receiptState)); } catch (e) { /* 저장소 차단 */ }
  }
  function verifyReceipt(rcpt) {
    return new Promise(function (resolve) {
      try {
        if (!(typeof window !== "undefined" && window.crypto && window.crypto.subtle && window.crypto.subtle.verify)) { resolve({ ok: false, why: "no_webcrypto", fingerprint: "" }); return; }
        fetch(KEY_URL + "?t=" + Date.now(), { cache: "no-store" }).then(function (res) {
          if (!res.ok) throw new Error("no_key");
          return res.json();
        }).then(function (keyJson) {
          var pem = String((keyJson || {}).pem || "");
          var der = b64ToBytes(pem.replace(/-----[^-]+-----/g, ""));
          return crypto.subtle.importKey("spki", der.buffer, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]).then(function (key) {
            var data = utf8Bytes(canonicalJson(rcpt.receipt.payload));
            var sig = b64ToBytes(rcpt.receipt.signature);
            return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, data).then(function (ok) {
              resolve({ ok: !!ok, why: ok ? "" : "signature_mismatch", fingerprint: String((keyJson || {}).fingerprint_sha256 || "") });
            });
          });
        }).catch(function (e) { resolve({ ok: false, why: (e && e.message) || "verify_error", fingerprint: "" }); });
      } catch (e) { resolve({ ok: false, why: "verify_error", fingerprint: "" }); }
    });
  }
  function handleReceiptHash() {
    var h = String(location.hash || "").replace(/^#/, "");
    if (!h || h.indexOf("reward_receipt=") === -1) return false;
    var parts = h.split("&"), val = "";
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf("reward_receipt=") === 0) { val = parts[i].slice("reward_receipt=".length); break; }
    }
    if (!val) return false;
    try {
      var obj = JSON.parse(new TextDecoder().decode(b64ToBytes(val)));
      var st0 = normalizeReceipt({ seq: obj && obj.payload ? obj.payload.seq : 0, receipt: obj, verified: false, verified_at: Date.now(), fingerprint: "" });
      if (st0) {
        saveReceipt(st0);
        verifyReceipt(st0).then(function (r) {
          var cur = loadReceipt();
          if (!cur || cur.seq !== st0.seq || cur.receipt.signature !== st0.receipt.signature) return;
          cur.verified = !!r.ok; cur.verified_at = Date.now(); cur.fingerprint = r.fingerprint || "";
          cur.error = r.ok ? "" : (r.why || "invalid");
          saveReceipt(cur);
          try { window.dispatchEvent(new CustomEvent("rewardreceipt:updated", { detail: { verified: cur.verified, seq: cur.seq } })); } catch (e) { /* */ }
          try { if (window.Poca && typeof window.Poca.reload === "function") window.Poca.reload(); } catch (e) { /* */ }
        });
      }
    } catch (e) { /* 잘못된 해시는 무시 */ }
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* */ }
    return true;
  }

  function completedCards() {
    try { if (typeof window !== "undefined" && window.Poca && typeof window.Poca.totalCompleted === "function") return window.Poca.totalCompleted(); } catch (e) { /* */ }
    return 0;
  }
  function ticketInfo() {
    var st = timer.getState();
    var completed = completedCards();
    var earned = Math.floor(completed / CARDS_PER_TICKET);
    var spent = Math.max(0, st.spent_seq || 0);
    return {
      completed: completed, total: CARDS_TOTAL,
      earned: earned, spent: spent,
      balance: Math.max(0, earned - spent)
    };
  }
  function rewardLinkURL() {
    var st = timer.getState();
    var t = ticketInfo();
    var p = new URLSearchParams();
    p.set("cards", String(t.completed));
    p.set("study", String(Math.floor(st.total_seconds)));
    p.set("bucket", String(Math.floor(st.bucket_seconds)));
    p.set("seq", String(st.reset_seq));
    p.set("from", "study-lab"); // 상영관 '← 돌아가기'가 연구실(study-lab)로 돌아오도록 (오라클 서버 화이트리스트 키)
    return REWARD_URL + "?" + p.toString();
  }

  /* 공부 시간 검증 요약 — 실제 인정 시간 · 푼 문항 · 단어 채점 · 방치 차단 */
  function proofSummaryHTML(st) {
    var p = (st && st.proof) || {};
    var solved = Math.max(0, Math.floor(Number(p.sci_actions) || 0)) + Math.max(0, Math.floor(Number(p.kor_actions) || 0));
    var words = Math.max(0, Math.floor(Number(p.vocab_actions) || 0));
    var blocked = Math.max(0, Math.floor(Number(p.discarded_seconds) || 0));
    return '<div class="pt-proof" aria-label="공부 시간 검증 요약">' +
      '<span class="pt-proof-main">🔒 실제 인정 <b>' + esc(fmtStudy(st.total_seconds)) + '</b>' +
      ' · 푼 문항 <b>' + solved + '</b> · 단어 채점 <b>' + words + '</b> · 방치 차단 <b>' + esc(fmtBlocked(blocked)) + '</b></span>' +
      '<span class="pt-proof-rule">무입력 90초 컷 · 진짜 풀이 액션 필수 (검증 v' + (Number(p.version) || 2) + ')</span>' +
      '</div>';
  }

  /* 포카 바인더 안의 🎬 상영관 블록 */
  function binderBlockHTML() {
    var st = timer.getState();
    var t = ticketInfo();
    var url = rewardLinkURL();
    var sub = "완성 포카 " + t.completed + "/" + t.total + "장 (5장 = 1장) · 적립 " + t.earned + "장 · 사용 " + t.spent + "장 · 총 공부 " + fmtStudy(st.total_seconds) + " · 저금통 " + fmtStudy(st.bucket_seconds);
    // 정상 검증(ok)·영수증 없음 상태는 평소 UI에 표시하지 않는다 — 위조·불일치 경고만 노출.
    var rc = loadReceipt();
    var signed = (rc && rc.receipt && rc.verified === false) ? '<div class="pt-signed bad">⚠️ 영수증 서명 불일치 — 보상에 반영되지 않아요</div>' : '';
    return '<div class="poca-ticket">' +
      '<div class="pt-head"><span class="pt-kicker">🏆 학습 보상 센터</span><b class="pt-count">🎬 영상 시청권 ' + t.balance + '장</b></div>' +
      '<div class="pt-sub">' + esc(sub) + '</div>' +
      proofSummaryHTML(st) +
      signed +
      '<a class="pt-go" href="' + esc(url) + '" data-reward-link>🏆 학습 보상 센터 열기 →</a>' +
      '</div>';
  }

  function init() {
    handleReceiptHash();
    applyUrlParams();
    var evs = ["pointerdown", "keydown", "touchstart", "wheel", "scroll", "input", "change"];
    for (var i = 0; i < evs.length; i++) {
      try { document.addEventListener(evs[i], timer.markActive, { passive: true, capture: true }); } catch (e) { document.addEventListener(evs[i], timer.markActive, true); }
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") timer.onHide();
      else timer.resume();
    });
    window.addEventListener("pagehide", function () { timer.onHide(); });
    setInterval(function () { timer.tick(); }, TICK_MS);
  }

  var root = (typeof window !== "undefined") ? window : globalThis;
  root.StudyReward = {
    KEY: TIME_KEY,
    REWARD_URL: REWARD_URL,
    RECEIPT_KEY: RECEIPT_KEY,
    STRICT_TIMER: STRICT_TIMER_CONSTANTS,
    getState: function () { return timer.getState(); },
    reload: function () { timer.reload(); receiptState = null; },
    ticketInfo: ticketInfo,
    rewardLinkURL: rewardLinkURL,
    binderBlockHTML: binderBlockHTML,
    proofSummaryHTML: function () { return proofSummaryHTML(timer.getState()); },
    noteStudyAction: function (kind, meta) { return timer.noteStudyAction(kind, meta); },
    getPendingSeconds: function () { return timer.pendingSeconds(); },
    fmtStudy: fmtStudy,
    fmtBlocked: fmtBlocked,
    applyUrlParams: applyUrlParams,
    handleReceiptHash: handleReceiptHash,
    verifyReceipt: verifyReceipt,
    receiptStatus: function () { var r = loadReceipt(); return r ? JSON.parse(JSON.stringify(r)) : null; }
  };

  /* Node 단위 테스트용 내보내기 (브라우저에서는 window.StudyReward) */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { createStrictTimerCore: createStrictTimerCore, STRICT_TIMER_CONSTANTS: STRICT_TIMER_CONSTANTS };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
