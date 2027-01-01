/*! geom-omr.js — 📐 도형 개념·문항 도형 60 ↔ 📝 1권 도형 OMR 체크판 양방향 연동 코어
 *  - 문항 코드(G-01~G-60) ↔ 개념 카드 id(c101~c308) 매핑
 *  - 1·2·3회독 오답 LWW 문서 정규화 · 병합 · 투영(marks 배열) · 약점 개념 집계 · 딥링크 파싱
 *  - 데이터 단일 진실 원천: junhojay0102/omr `gh-pages`(Pages 배포·데이터 브랜치) `data/marks.json` workbooks.wb1.{marks, markLww}
 *      · markLww = { "G-04": { "1": { v: 0|1, t: ms } } }  (회독별 타임스탬프 LWW · 해제는 tombstone v:0)
 *      · marks   = markLww 를 회독 켬(v:1)만 남긴 투영 { "G-04": ["1"] }  (기존 OMR 스키마 그대로 호환)
 *      · markLww 가 없는 옛 데이터(marks 만 있는 2026-12-18 marks.json)는 { v:1, t:0 } 로 시드 → 유실 없음
 *  - 같은 오리진(junhojay0102.github.io) 공유 localStorage 키는 OMR 체크판과 동일:
 *      omr.v1.wb1.markLww · omr.v1.wb1.marks · omr.v1.wb1.updatedAt  (토큰 omr.v1.pat 재사용)
 *  - UMD: 브라우저에선 window.GeomOmrCore, Node 테스트에선 module.exports
 */
(function (root, factory) {
  "use strict";
  var Core = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = Core;
  if (root) root.GeomOmrCore = Core;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";

  var ROUNDS = ["1", "2", "3"];

  /* 개념 카드 25개 태그(concept_data.json 의 tag 와 동일) — 단위 테스트로 일치 검증 */
  var CONCEPT_TAGS = {
    c101: "내심", c102: "외심", c103: "무게중심", c104: "내각의 이등분선", c105: "외각의 이등분선",
    c106: "직각삼각형의 수선", c107: "평행선과 닮음", c108: "사다리꼴의 평행선", c109: "등적변형",
    c201: "피타고라스", c202: "특수각", c203: "정삼각형", c204: "중선의 길이", c205: "종이접기",
    c206: "정사각형 내부의 점", c207: "45°와 회전", c208: "입체 최단거리",
    c301: "원주각", c302: "내접사각형", c303: "접현각", c304: "방멱(내부)", c305: "방멱(외부)",
    c306: "두 현의 교각", c307: "공통접선", c308: "사인법칙"
  };

  /* 60문항 → 개념 카드 매핑 (Ch.1→c1xx · Ch.2→c2xx · Ch.3→c3xx 중심, 실제 풀이에 쓰는 개념 기준)
     · 내접원 문항(G-10·G-17)은 전용 개념 카드가 없어 내심(c101)으로, 직각삼각형 내접원(G-39)은 피타고라스(c201)로 연결
     · G-59(원과 평행한 두 현)는 현의 중심거리 → 원의 기본 개념 c301 */
  var G2C = {
    "G-01": "c101", "G-02": "c102", "G-03": "c103", "G-04": "c107", "G-05": "c104",
    "G-06": "c102", "G-07": "c106", "G-08": "c105", "G-09": "c104", "G-10": "c101",
    "G-11": "c103", "G-12": "c108", "G-13": "c107", "G-14": "c104", "G-15": "c109",
    "G-16": "c107", "G-17": "c101", "G-18": "c104", "G-19": "c107", "G-20": "c101",
    "G-21": "c201", "G-22": "c203", "G-23": "c201", "G-24": "c205", "G-25": "c208",
    "G-26": "c201", "G-27": "c206", "G-28": "c207", "G-29": "c207", "G-30": "c205",
    "G-31": "c208", "G-32": "c106", "G-33": "c205", "G-34": "c205", "G-35": "c204",
    "G-36": "c202", "G-37": "c208", "G-38": "c103", "G-39": "c201", "G-40": "c202",
    "G-41": "c301", "G-42": "c302", "G-43": "c303", "G-44": "c303", "G-45": "c304",
    "G-46": "c202", "G-47": "c202", "G-48": "c303", "G-49": "c305", "G-50": "c304",
    "G-51": "c307", "G-52": "c308", "G-53": "c202", "G-54": "c306", "G-55": "c308",
    "G-56": "c303", "G-57": "c308", "G-58": "c303", "G-59": "c301", "G-60": "c308"
  };

  var ALL_CODES = [];
  for (var n = 1; n <= 60; n++) ALL_CODES.push("G-" + (n < 10 ? "0" + n : String(n)));

  function isObj(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function validCode(code) { return Object.prototype.hasOwnProperty.call(G2C, code); }
  /* 문항 코드 정리 — "G-04" · "g04" · "G4" · "g-4" → "G-04" (모르는 코드면 null) */
  function normalizeCode(raw) {
    if (raw == null) return null;
    var s = String(raw).trim().toUpperCase().replace(/\s+/g, "");
    var m = s.match(/^G-?0*([1-9]|[1-5][0-9]|60)$/);
    if (!m) return null;
    var code = "G-" + pad2(parseInt(m[1], 10));
    return validCode(code) ? code : null;
  }
  function toRound(r) {
    var s = String(r);
    if (s === "1" || s === "2" || s === "3") return s;
    return ROUNDS.indexOf(s) !== -1 ? s : null;
  }

  function conceptOf(code) { return validCode(code) ? G2C[code] : null; }
  function tagOf(cid) { return CONCEPT_TAGS[cid] || ""; }

  function codesOfConcept(cid) {
    var out = [];
    for (var i = 0; i < ALL_CODES.length; i++) if (G2C[ALL_CODES[i]] === cid) out.push(ALL_CODES[i]);
    return out;
  }

  /* ── LWW 문서 ──
     내부 표현: { "G-04": { "1": { v: 0|1, t: ms } } }
     입력으로 허용: 위 맵 자체 · { v:1, rounds: 맵, updatedAt } 래퍼 · { rounds: 맵 } · null */
  function normalizeRoundLww(raw, seedMarks) {
    var out = {};
    var src = null;
    if (isObj(raw)) {
      if (isObj(raw.rounds)) src = raw.rounds;
      else if (isObj(raw.lww)) src = raw.lww;
      else src = raw;
    }
    if (src) {
      Object.keys(src).forEach(function (code) {
        if (!validCode(code)) return;
        var per = src[code];
        if (!isObj(per)) return;
        Object.keys(per).forEach(function (r) {
          var round = toRound(r);
          if (!round) return;
          var m = per[r];
          var v = 0, t = 0;
          if (isObj(m)) {
            v = m.v ? 1 : 0;
            t = Math.max(0, Math.floor(Number(m.t) || 0));
          } else if (m === true || m === 1 || m === "1") {
            v = 1; t = 0;
          } else {
            return;
          }
          if (!out[code]) out[code] = {};
          out[code][round] = { v: v, t: t };
        });
      });
    }
    /* 기존 marks 배열({ "G-05": ["1"] }) 시드 — markLww 에 없는 (문항, 회독)만 켬(v:1, t:0) */
    if (isObj(seedMarks)) {
      Object.keys(seedMarks).forEach(function (code) {
        if (!validCode(code)) return;
        var rawList = seedMarks[code];
        var list = null;
        if (Array.isArray(rawList)) list = rawList;
        else if (isObj(rawList)) list = Object.keys(rawList).filter(function (k) { return rawList[k]; });
        if (!list) return;
        list.forEach(function (r) {
          var round = toRound(r);
          if (!round) return;
          if (out[code] && out[code][round]) return;
          if (!out[code]) out[code] = {};
          out[code][round] = { v: 1, t: 0 };
        });
      });
    }
    return out;
  }

  /* 두 LWW 를 회독별 최신 t 우선으로 병합 · 같은 t 면 켬(v:1) 우선 · 한쪽만 있으면 그 값 */
  function mergeRoundLww(a, b) {
    a = isObj(a) ? a : {};
    b = isObj(b) ? b : {};
    var out = {};
    var codes = {};
    Object.keys(a).forEach(function (c) { codes[c] = 1; });
    Object.keys(b).forEach(function (c) { codes[c] = 1; });
    Object.keys(codes).forEach(function (code) {
      if (!validCode(code)) return;
      var ra = isObj(a[code]) ? a[code] : {};
      var rb = isObj(b[code]) ? b[code] : {};
      var rounds = {};
      Object.keys(ra).forEach(function (r) { rounds[r] = 1; });
      Object.keys(rb).forEach(function (r) { rounds[r] = 1; });
      Object.keys(rounds).forEach(function (r) {
        if (!toRound(r)) return;
        var x = ra[r], y = rb[r];
        var win;
        if (!x) win = y;
        else if (!y) win = x;
        else if (Number(x.t) > Number(y.t)) win = x;
        else if (Number(y.t) > Number(x.t)) win = y;
        else win = { v: (x.v || y.v) ? 1 : 0, t: Math.floor(Number(x.t) || 0) };
        if (!out[code]) out[code] = {};
        out[code][r] = { v: win.v ? 1 : 0, t: Math.max(0, Math.floor(Number(win.t) || 0)) };
      });
    });
    return out;
  }

  /* 회독 켬(v:1)만 남긴 기존 OMR marks 투영 { "G-04": ["1"] } (오름차순, 빈 문항 생략) */
  function projectMarks(lww) {
    var out = {};
    if (!isObj(lww)) return out;
    ALL_CODES.forEach(function (code) {
      var per = lww[code];
      if (!isObj(per)) return;
      var on = [];
      ROUNDS.forEach(function (r) {
        if (per[r] && per[r].v) on.push(r);
      });
      if (on.length) out[code] = on;
    });
    return out;
  }

  function roundsOf(lww, code) {
    var out = [];
    var per = lww && isObj(lww[code]) ? lww[code] : null;
    if (!per) return out;
    ROUNDS.forEach(function (r) { if (per[r] && per[r].v) out.push(r); });
    return out;
  }

  function isWrong(lww, code) { return roundsOf(lww, code).length > 0; }

  function maxT(lww) {
    var m = 0;
    if (!isObj(lww)) return 0;
    Object.keys(lww).forEach(function (code) {
      var per = lww[code];
      if (!isObj(per)) return;
      Object.keys(per).forEach(function (r) {
        var t = Number(per[r] && per[r].t) || 0;
        if (t > m) m = t;
      });
    });
    return m;
  }

  function nextRoundT(lww, code, round, nowMs, docUpdatedAt) {
    var cur = lww && lww[code] && lww[code][round] ? Number(lww[code][round].t) || 0 : 0;
    return Math.max(Math.floor(Number(nowMs) || 0), cur + 1, Math.floor(Number(docUpdatedAt) || 0) + 1);
  }

  function setRound(lww, code, round, on, t) {
    if (!validCode(code)) return lww;
    var r = toRound(round);
    if (!r) return lww;
    if (!lww[code]) lww[code] = {};
    lww[code][r] = { v: on ? 1 : 0, t: Math.max(0, Math.floor(Number(t) || 0)) };
    return lww;
  }

  /* 토글 — 새 상태와 시각 반환. lww 를 직접 바꾼다 */
  function toggleRound(lww, code, round, nowMs, docUpdatedAt) {
    var r = toRound(round);
    if (!validCode(code) || !r) return null;
    var curOn = roundsOf(lww, code).indexOf(r) !== -1;
    var t = nextRoundT(lww, code, r, nowMs, docUpdatedAt);
    var on = !curOn;
    setRound(lww, code, r, on, t);
    return { on: on, t: t, code: code, round: r };
  }

  /* 통계 — any(틀린 문제 = 아무 회독이나 켬) · 회독별 개수 · 필터용 목록 */
  function stats(lww) {
    var out = { any: 0, "1": 0, "2": 0, "3": 0, total: ALL_CODES.length, codes: { any: [], "1": [], "2": [], "3": [] }, rounds: {} };
    ALL_CODES.forEach(function (code) {
      var act = roundsOf(lww, code);
      if (!act.length) return;
      out.any++; out.codes.any.push(code);
      out.rounds[code] = act;
      ROUNDS.forEach(function (r) {
        if (act.indexOf(r) !== -1) { out[r]++; out.codes[r].push(code); }
      });
    });
    return out;
  }

  function filterCodes(lww, filter) {
    var st = stats(lww);
    if (filter === "wrong" || filter === "any") return st.codes.any;
    if (filter === "1" || filter === "2" || filter === "3") return st.codes[filter];
    return ALL_CODES.slice();
  }

  /* 약점 개념 — 틀린 문제(아무 회독)를 개념별로 묶어 많은 순 → 개념 id 순 */
  function weakConcepts(lww) {
    var counts = {};
    var codes = {};
    ALL_CODES.forEach(function (code) {
      if (!isWrong(lww, code)) return;
      var cid = G2C[code];
      if (!cid) return;
      counts[cid] = (counts[cid] || 0) + 1;
      if (!codes[cid]) codes[cid] = [];
      codes[cid].push(code);
    });
    return Object.keys(counts).map(function (cid) {
      return { id: cid, tag: tagOf(cid), count: counts[cid], codes: codes[cid] };
    }).sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
  }

  /* 딥링크 — ?card=c107 / #c107 / ?q=G-04(=?code=G-04 · #G-04) / ?filter=wrong|1|2|3|all / ?mode=figs|concept */
  function parseDeepLink(search, hash) {
    var out = { card: null, code: null, filter: null, mode: null };
    var p = null;
    try { p = new URLSearchParams(search || ""); } catch (e) { p = null; }
    if (p) {
      var card = p.get("card");
      if (card && /^c\d{3}$/.test(card) && CONCEPT_TAGS[card]) out.card = card;
      var q = p.get("q") || p.get("code");
      if (q) { var norm = normalizeCode(q); if (norm) out.code = norm; }
      var f = p.get("filter");
      if (f && (f === "all" || f === "wrong" || f === "any" || f === "1" || f === "2" || f === "3")) {
        out.filter = (f === "any") ? "wrong" : f;
      }
      var m = p.get("mode");
      if (m === "figs" || m === "concept") out.mode = m;
    }
    var h = String(hash || "");
    if (!out.card && /^#c\d{3}$/.test(h) && CONCEPT_TAGS[h.slice(1)]) out.card = h.slice(1);
    if (!out.code && /^#g/i.test(h)) { var hc = normalizeCode(h.slice(1)); if (hc) out.code = hc; }
    return out;
  }

  function stableStringify(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
    var keys = Object.keys(v).sort();
    return "{" + keys.map(function (k) { return JSON.stringify(k) + ":" + stableStringify(v[k]); }).join(",") + "}";
  }

  return {
    ROUNDS: ROUNDS,
    ALL_CODES: ALL_CODES,
    CONCEPT_TAGS: CONCEPT_TAGS,
    G2C: G2C,
    pad2: pad2,
    validCode: validCode,
    normalizeCode: normalizeCode,
    conceptOf: conceptOf,
    tagOf: tagOf,
    codesOfConcept: codesOfConcept,
    normalizeRoundLww: normalizeRoundLww,
    mergeRoundLww: mergeRoundLww,
    projectMarks: projectMarks,
    roundsOf: roundsOf,
    isWrong: isWrong,
    maxT: maxT,
    nextRoundT: nextRoundT,
    setRound: setRound,
    toggleRound: toggleRound,
    stats: stats,
    filterCodes: filterCodes,
    weakConcepts: weakConcepts,
    parseDeepLink: parseDeepLink,
    stableStringify: stableStringify
  };
});
