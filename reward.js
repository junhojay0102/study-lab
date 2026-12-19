/*! study-lab · ⏱ 공부 시간 트래킹 + 🎬 시크릿 자컨 상영관(공부 보상 시청권) 연결
 *  - 저장: localStorage "study_lab_time_v1" — english/vocab.html(함보카)과 같은 스키마를 공유한다.
 *      v1 = { v:1, total_seconds, bucket_seconds, reset_seq, spent_seq, last_active, updated_at }
 *      · total_seconds  : 평생 누적 공부 시간(초)
 *      · bucket_seconds : 마지막 시청권 교환 이후 공부 시간(저금통). 서버가 새 시청권을 교환하면
 *                         0으로 리셋되고, 공부 화면이 ?bucket_reset=N&spent_seq=N 로 돌아올 때 0이 된다.
 *      · reset_seq      : 서버 교환 번호(redemption_seq) 중 마지막으로 반영한 값
 *      · spent_seq      : 사용한 시청권 수(서버 redemption_seq) — 바인더 '🎬 영상 시청권 N장' 표시용
 *  - 시간 계산: 공부 화면(과학·국어 학습 보기)이 보이고, 최근 5분 안에 입력(포인터·키·스크롤·입력)이
 *    있었을 때만 5초 틱마다 초를 더한다(탭을 켜 두고 잠들어도 8시간이 쌓이지 않음).
 *  - 상영관 링크: http://151.145.74.100:5000/study/reward/?cards=&study=&bucket=&seq=
 *    (HTTPS github.io → HTTP 주소는 최상위 이동 링크라 혼합 콘텐츠 차단을 받지 않는다.)
 */
(function () {
  "use strict";

  var TIME_KEY = "study_lab_time_v1";
  var REWARD_URL = "http://151.145.74.100:5000/study/reward/";
  var CARDS_PER_TICKET = 5;
  var CARDS_TOTAL = 10;
  var TICK_MS = 5000;
  var MAX_TICK_MS = 15000;          // 절전·탭 정지 뒤 한 번에 많이 더하지 않도록
  var IDLE_CAP_MS = 5 * 60 * 1000;  // 5분 동안 입력이 없으면 일시정지
  var MARK_THROTTLE_MS = 800;
  var RECEIPT_KEY = "study_lab_reward_receipt_v1";   // 🔐 오라클 서명 영수증 미러 (sync.js 가 progress.json 으로 동기화)
  var KEY_URL = "reward-key.json";                    // 오라클 공개키(공개 정보만)
  var receiptState = null;

  var st = load();
  var lastTick = Date.now();
  var carryMs = 0;
  var lastMarkAt = 0;

  function defaults() {
    return { v: 1, total_seconds: 0, bucket_seconds: 0, reset_seq: 0, spent_seq: 0, last_active: 0, updated_at: 0 };
  }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(TIME_KEY) || "null"); } catch (e) { raw = null; }
    var d = defaults();
    if (raw && typeof raw === "object") {
      d.total_seconds = Math.max(0, Math.floor(Number(raw.total_seconds) || 0));
      d.bucket_seconds = Math.min(d.total_seconds, Math.max(0, Math.floor(Number(raw.bucket_seconds) || 0)));
      d.reset_seq = Math.max(0, Math.floor(Number(raw.reset_seq) || 0));
      d.spent_seq = Math.max(0, Math.floor(Number(raw.spent_seq) || 0));
      d.last_active = Math.max(0, Math.floor(Number(raw.last_active) || 0));
      d.updated_at = Math.max(0, Math.floor(Number(raw.updated_at) || 0));
    }
    return d;
  }
  function save() {
    st.updated_at = Date.now();
    try { localStorage.setItem(TIME_KEY, JSON.stringify(st)); } catch (e) { /* 저장소 차단 → 메모리 유지 */ }
  }

  function fmtStudy(sec) {
    var m = Math.max(0, Math.floor(Number(sec || 0) / 60));
    var h = Math.floor(m / 60), mm = m % 60;
    return h > 0 ? (h + "시간 " + mm + "분") : (mm + "분");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* 공부 화면(과학·국어 학습 보기)일 때만 시간을 센다. 홈·바인더만 볼 때는 세지 않음. */
  function isStudyContext() {
    var app = document.getElementById("app");
    return !!(app && /\bstudy\b/.test(app.className || ""));
  }
  function commit(allowHidden) {
    var now = Date.now();
    var delta = Math.min(Math.max(0, now - lastTick), MAX_TICK_MS);
    lastTick = now;
    if (delta <= 0) return;
    if (document.visibilityState && document.visibilityState !== "visible" && !allowHidden) return;
    if (!isStudyContext()) return;
    if (now - st.last_active > IDLE_CAP_MS) return;   // 유휴 → 세지 않음
    carryMs += delta;
    var sec = Math.floor(carryMs / 1000);
    if (sec > 0) {
      carryMs -= sec * 1000;
      st.total_seconds += sec;
      st.bucket_seconds = Math.min(st.total_seconds, st.bucket_seconds + sec);
      save();
    }
  }
  function markActive() {
    var now = Date.now();
    if (now - lastMarkAt < MARK_THROTTLE_MS) return;
    lastMarkAt = now;
    st.last_active = now;
  }

  /* 서버 상영관 → 공부 화면 복귀 링크(?bucket_reset=N&spent_seq=N) 처리 */
  function applyUrlParams() {
    var p = null;
    try { p = new URLSearchParams(location.search); } catch (e) { p = null; }
    if (!p) return;
    var changed = false;
    if (p.has("bucket_reset")) {
      var n = Math.max(0, parseInt(p.get("bucket_reset"), 10) || 0);
      if (n > st.reset_seq) { st.reset_seq = n; st.bucket_seconds = 0; changed = true; }   // 저금통 리셋 적용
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
      return;
    }
    if (changed) save();
    var qs = "";
    try { qs = p.toString(); } catch (e) { qs = ""; }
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
    if (window.TextEncoder) return new TextEncoder().encode(str);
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
        if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.verify)) { resolve({ ok: false, why: "no_webcrypto", fingerprint: "" }); return; }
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
    try { if (window.Poca && typeof window.Poca.totalCompleted === "function") return window.Poca.totalCompleted(); } catch (e) { /* */ }
    return 0;
  }
  function ticketInfo() {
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
    var t = ticketInfo();
    var p = new URLSearchParams();
    p.set("cards", String(t.completed));
    p.set("study", String(Math.floor(st.total_seconds)));
    p.set("bucket", String(Math.floor(st.bucket_seconds)));
    p.set("seq", String(st.reset_seq));
    return REWARD_URL + "?" + p.toString();
  }

  /* 포카 바인더 안의 🎬 상영관 블록 */
  function binderBlockHTML() {
    var t = ticketInfo();
    var url = rewardLinkURL();
    var sub = "완성 포카 " + t.completed + "/" + t.total + "장 (5장 = 1장) · 적립 " + t.earned + "장 · 사용 " + t.spent + "장 · 총 공부 " + fmtStudy(st.total_seconds) + " · 저금통 " + fmtStudy(st.bucket_seconds);
    var rc = loadReceipt();
    var signed = '<div class="pt-signed">🔐 오라클 서명 영수증 없음 — 상영관에 다녀오면 발급돼요</div>';
    if (rc && rc.receipt && rc.verified) signed = '<div class="pt-signed ok">🔐 오라클 서명 검증됨 · 영수증 #' + esc(rc.seq) + '</div>';
    else if (rc && rc.receipt && rc.verified === false) signed = '<div class="pt-signed bad">⚠️ 영수증 서명 불일치 — 보상에 반영되지 않아요</div>';
    return '<div class="poca-ticket">' +
      '<div class="pt-head"><span class="pt-kicker">🎬 시크릿 자컨 상영관</span><b class="pt-count">🎬 영상 시청권 ' + t.balance + '장</b></div>' +
      '<div class="pt-sub">' + esc(sub) + '</div>' +
      signed +
      '<a class="pt-go" href="' + esc(url) + '" data-reward-link>🎬 시크릿 자컨 상영관 열기 →</a>' +
      '</div>';
  }

  function init() {
    handleReceiptHash();
    applyUrlParams();
    var evs = ["pointerdown", "keydown", "touchstart", "wheel", "scroll", "input", "change"];
    for (var i = 0; i < evs.length; i++) {
      try { document.addEventListener(evs[i], markActive, { passive: true, capture: true }); } catch (e) { document.addEventListener(evs[i], markActive, true); }
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") commit(true);
      else lastTick = Date.now();
    });
    window.addEventListener("pagehide", function () { commit(true); });
    setInterval(function () { commit(false); }, TICK_MS);
  }

  window.StudyReward = {
    KEY: TIME_KEY,
    REWARD_URL: REWARD_URL,
    RECEIPT_KEY: RECEIPT_KEY,
    getState: function () { return JSON.parse(JSON.stringify(st)); },
    reload: function () { st = load(); receiptState = null; },
    ticketInfo: ticketInfo,
    rewardLinkURL: rewardLinkURL,
    binderBlockHTML: binderBlockHTML,
    fmtStudy: fmtStudy,
    applyUrlParams: applyUrlParams,
    handleReceiptHash: handleReceiptHash,
    verifyReceipt: verifyReceipt,
    receiptStatus: function () { var r = loadReceipt(); return r ? JSON.parse(JSON.stringify(r)) : null; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
