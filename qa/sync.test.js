#!/usr/bin/env node
/* sync.js 병합 로직 단위 테스트 (study-lab · english 공용)
 * 실행: node qa/sync.test.js
 */
"use strict";
const assert = require("assert");
const path = require("path");
const fs = require("fs");

const Core = require(path.join(__dirname, "..", "sync.js"));
let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ✓ " + name); }
  catch (e) { console.error("  ✗ " + name + "\n    " + (e && e.stack || e)); process.exitCode = 1; }
}

console.log("sync.js core tests");

/* ── 1. 포카 합집합 ── */
test("poca: pieces/dup 최댓값 + awardedQuestions·history 합집합 + special OR", () => {
  const local = {
    v: 2,
    pieces: { beomgyu: 2, taehyun: 4, s2_beomgyu: 0 },
    dup: { taehyun: 1 },
    special: {},
    awardedQuestions: { SC101: { member: "beomgyu", at: 100 }, KR101: { member: "taehyun", at: 110 } },
    history: [{ code: "SC101", card: "beomgyu", at: 100 }]
  };
  const remote = {
    v: 2,
    pieces: { beomgyu: 3, taehyun: 4, s2_soobin: 1 },
    dup: { taehyun: 4 },
    special: { taehyun: true },
    awardedQuestions: { SC101: { member: "beomgyu", at: 90 }, ENG_STREAK_1: { member: "s2_soobin", at: 200 } },
    history: [{ code: "SC101", card: "beomgyu", at: 100 }, { code: "ENG_STREAK_1", card: "s2_soobin", at: 200 }]
  };
  const m = Core.mergePoca(local, remote);
  assert.strictEqual(m.pieces.beomgyu, 3, "max pieces");
  assert.strictEqual(m.pieces.taehyun, 4, "completed card kept");
  assert.strictEqual(m.pieces.s2_soobin, 1, "remote-only piece kept");
  assert.strictEqual(m.dup.taehyun, 4, "dup max-safe");
  assert.strictEqual(m.special.taehyun, true, "special OR");
  assert.deepStrictEqual(Object.keys(m.awardedQuestions).sort(), ["ENG_STREAK_1", "KR101", "SC101"]);
  assert.strictEqual(m.awardedQuestions.SC101.at, 100, "newer awarded entry kept");
  assert.strictEqual(m.history.length, 2, "history deduped");
  assert.strictEqual(m.history[0].code, "ENG_STREAK_1", "history newest first");
  assert.strictEqual(m.completedCount, 1, "completedCount recomputed");
});

test("poca: v1 초과 조각은 dup 으로 보존, 빈 상태와 병합해도 유실 없음", () => {
  const v1 = { v: 1, pieces: { beomgyu: 6 } };
  const m = Core.mergePoca(v1, Core.emptyDoc().poca);
  assert.strictEqual(m.pieces.beomgyu, 4);
  assert.strictEqual(m.dup.beomgyu, 2);
  assert.strictEqual(m.v, 2);
});

test("poca: merge idempotent", () => {
  const a = { pieces: { beomgyu: 2 }, dup: {}, awardedQuestions: { SC101: { at: 1 } }, history: [{ code: "SC101", at: 1 }] };
  const b = { pieces: { beomgyu: 3, yeonjun: 1 }, dup: { yeonjun: 2 }, awardedQuestions: { KR101: { at: 2 } }, history: [{ code: "KR101", at: 2 }] };
  const m1 = Core.mergePoca(a, b);
  const m2 = Core.mergePoca(m1, b);
  assert.deepStrictEqual(m2, m1);
});

test("poca 20장(시즌 1~4): POCA_CARD_IDS 20개 · 기존 10장 완성 데이터 무손상 · 새 카드 병합 보존", () => {
  assert.strictEqual(Core.POCA_CARD_IDS.length, 20, "POCA_CARD_IDS 20장");
  const newIds = ["s3_beomgyu", "s3_taehyun", "s3_soobin", "s3_yeonjun", "s3_hueningkai",
                  "s4_beomgyu", "s4_taehyun", "s4_soobin", "s4_yeonjun", "s4_hueningkai"];
  newIds.forEach((id) => assert.ok(Core.POCA_CARD_IDS.indexOf(id) >= 0, "POCA_CARD_IDS 누락: " + id));
  assert.deepStrictEqual(Core.POCA_CARD_IDS, ["beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai",
    "s2_beomgyu", "s2_taehyun", "s2_soobin", "s2_yeonjun", "s2_hueningkai",
    "s3_beomgyu", "s3_taehyun", "s3_soobin", "s3_yeonjun", "s3_hueningkai",
    "s4_beomgyu", "s4_taehyun", "s4_soobin", "s4_yeonjun", "s4_hueningkai"], "카드 id 순서 = poca.js CARDS");
  /* 실제 sync-data 형태: 기존 시즌 1·2 10장 완성 + 포인트/이력 */
  const oldPieces = { beomgyu: 4, taehyun: 4, soobin: 4, yeonjun: 4, hueningkai: 4,
    s2_beomgyu: 4, s2_taehyun: 4, s2_soobin: 4, s2_yeonjun: 4, s2_hueningkai: 4 };
  const legacy = { v: 2, rev: 1, pieces: oldPieces, dup: { s2_beomgyu: 3 }, dupSeq: { s2_beomgyu: 5 }, special: { beomgyu: true },
    awardedQuestions: { SC101: { member: "beomgyu", card: "beomgyu", season: "s1", at: 1 } },
    history: [{ code: "SC101", card: "beomgyu", at: 1 }], completedCount: 10 };
  const n = Core.normalizePoca(legacy);
  assert.strictEqual(Object.keys(n.pieces).length, 20, "normalizePoca → 20장 키");
  assert.strictEqual(n.completedCount, 10, "기존 완성 10장 유지");
  Object.keys(oldPieces).forEach((id) => assert.strictEqual(n.pieces[id], 4, "기존 카드 유지: " + id));
  newIds.forEach((id) => { assert.strictEqual(n.pieces[id], 0, "새 카드는 0에서 시작: " + id); assert.strictEqual(n.dup[id], 0); });
  assert.strictEqual(n.dup.s2_beomgyu, 3);
  assert.strictEqual(n.special.beomgyu, true);
  assert.ok(n.awardedQuestions.SC101 && n.history.length === 1, "awardedQuestions·history 보존");
  /* 두 기기: 한쪽은 s3_yeonjun 2조각, 다른 쪽은 s4_hueningkai 3조각 + 여분 중복 2 → 새 카드도 병합 보존 */
  const a = { v: 2, rev: 1, pieces: Object.assign({}, oldPieces, { s3_yeonjun: 2 }), dup: {}, dupSeq: {}, special: {},
    awardedQuestions: { SC401: { member: "yeonjun", card: "s3_yeonjun", at: 2 } }, history: [{ code: "SC401", card: "s3_yeonjun", at: 2 }] };
  const b = { v: 2, rev: 1, pieces: Object.assign({}, oldPieces, { s4_hueningkai: 3 }), dup: { s4_hueningkai: 2 }, dupSeq: { s4_hueningkai: 1 }, special: {},
    awardedQuestions: {}, history: [] };
  const m = Core.mergePoca(a, b);
  assert.strictEqual(m.pieces.s3_yeonjun, 2, "s3 카드 조각 병합");
  assert.strictEqual(m.pieces.s4_hueningkai, 3, "s4 카드 조각 병합");
  assert.strictEqual(m.dup.s4_hueningkai, 2, "s4 여분 중복");
  assert.strictEqual(m.pieces.beomgyu, 4, "기존 시즌 1 유지");
  assert.strictEqual(m.completedCount, 10, "완성 10장 유지");
  /* 빈 상태(서버에 새 카드 키 없음)와 병합해도 새 카드 유실 없음 */
  const withEmpty = Core.mergePoca(m, Core.emptyDoc().poca);
  assert.strictEqual(withEmpty.pieces.s4_hueningkai, 3);
  assert.strictEqual(withEmpty.pieces.s3_yeonjun, 2);
  assert.strictEqual(withEmpty.completedCount, 10);
  /* 새 카드 4/4 완성분이 합쳐지면 completedCount 11 로 재계산 */
  const m2 = Core.mergePoca(m, { v: 2, rev: 1, pieces: { s3_yeonjun: 4 }, dup: {}, dupSeq: {}, special: {}, awardedQuestions: {}, history: [] });
  assert.strictEqual(m2.completedCount, 11, "새 시즌 카드 완성 시 completedCount 11");
});

/* ── 2. 공부 시간 max + reset_seq 우선 ── */
test("time: total_seconds 최댓값 · reset_seq 높은 쪽이 bucket 유지 (오래된 기기가 리셋을 되돌리지 않음)", () => {
  const local = { v: 1, total_seconds: 1200, bucket_seconds: 30, reset_seq: 2, spent_seq: 2, last_active: 500, updated_at: 1000 };
  const remote = { v: 1, total_seconds: 1500, bucket_seconds: 900, reset_seq: 1, spent_seq: 1, last_active: 400, updated_at: 900 };
  const m = Core.mergeTime(local, remote);
  assert.strictEqual(m.total_seconds, 1500, "max total");
  assert.strictEqual(m.reset_seq, 2, "higher reset_seq wins");
  assert.strictEqual(m.bucket_seconds, 30, "bucket from higher reset_seq side (reset not undone)");
  assert.strictEqual(m.spent_seq, 2, "max spent_seq");
  assert.strictEqual(m.updated_at, 1000);
});

test("time: 반대 방향(reset_seq 높은 원격)도 동일 규칙", () => {
  const local = { v: 1, total_seconds: 500, bucket_seconds: 500, reset_seq: 0, spent_seq: 0, updated_at: 100 };
  const remote = { v: 1, total_seconds: 700, bucket_seconds: 0, reset_seq: 3, spent_seq: 3, updated_at: 200 };
  const m = Core.mergeTime(local, remote);
  assert.strictEqual(m.total_seconds, 700);
  assert.strictEqual(m.reset_seq, 3);
  assert.strictEqual(m.bucket_seconds, 0);
  assert.strictEqual(m.spent_seq, 3);
});

test("time: 같은 reset_seq 면 updated_at 과 무관하게 bucket 최댓값 (작은 저금통이 덮어쓰지 않음)", () => {
  const a = { v: 1, total_seconds: 1000, bucket_seconds: 100, reset_seq: 1, updated_at: 100 };
  const b = { v: 1, total_seconds: 1000, bucket_seconds: 400, reset_seq: 1, updated_at: 300 };
  assert.strictEqual(Core.mergeTime(a, b).bucket_seconds, 400);
  assert.strictEqual(Core.mergeTime(b, a).bucket_seconds, 400);
  // 회귀(2026-12-21): updated_at 이 더 새 쪽의 작은 bucket(2586)이 큰 쪽(6352)을 덮어쓰던 버그
  const good = { v: 1, total_seconds: 6352, bucket_seconds: 6352, reset_seq: 0, spent_seq: 0, updated_at: 100 };
  const staleNewer = { v: 1, total_seconds: 6352, bucket_seconds: 2586, reset_seq: 0, spent_seq: 0, updated_at: 200 };
  const m1 = Core.mergeTime(staleNewer, good);
  const m2 = Core.mergeTime(good, staleNewer);
  assert.strictEqual(m1.bucket_seconds, 6352, "newer updated_at with smaller bucket must not overwrite");
  assert.strictEqual(m2.bucket_seconds, 6352);
  assert.strictEqual(m1.total_seconds, 6352);
});

/* ── 3. FSRS 최신 복습 우선 ── */
test("vocab: FSRS 카드는 last(최근 복습)가 최신인 쪽 우선 · 한쪽에만 있는 카드 유지", () => {
  const local = {
    v: 1, examDate: "2026-12-31", selected: ["d1"], poca: { streak: 4 },
    pref: { quizDir: "ko2en" }, stats: { answered: 10, correct: 8 },
    cards: {
      w1: { state: 2, S: 2, D: 5, reps: 2, lapses: 0, last: 100, due: 300 },
      w2: { state: 2, S: 10, D: 5, reps: 5, lapses: 0, last: 500, due: 900 }
    }
  };
  const remote = {
    v: 1, examDate: "2026-12-20", selected: ["d2"], poca: { streak: 9 },
    pref: { quizDir: "en2ko" }, stats: { answered: 20, correct: 15 }, updatedAt: 200,
    cards: {
      w1: { state: 2, S: 8, D: 4, reps: 3, lapses: 0, last: 200, due: 800 },
      w2: { state: 2, S: 4, D: 6, reps: 1, lapses: 1, last: 100, due: 150 },
      w3: { state: 2, S: 3, D: 5, reps: 1, lapses: 0, last: 150, due: 400 }
    }
  };
  local.updatedAt = 100;
  const m = Core.mergeVocab(local, remote);
  assert.strictEqual(m.cards.w1.reps, 3, "newer remote review wins");
  assert.strictEqual(m.cards.w1.last, 200);
  assert.strictEqual(m.cards.w2.reps, 5, "newer local review kept");
  assert.strictEqual(m.cards.w2.last, 500);
  assert.ok(m.cards.w3, "remote-only card kept");
  assert.strictEqual(m.stats.answered, 20, "stats max");
  assert.strictEqual(m.stats.correct, 15);
  assert.strictEqual(m.examDate, "2026-12-20", "newer container (updatedAt) wins conflict");
  assert.deepStrictEqual(m.selected, ["d2"]);
  assert.strictEqual(m.poca.streak, 9);
  assert.strictEqual(m.pref.quizDir, "en2ko");
});

test("vocab: 한쪽에만 데이터가 있으면 빈 쪽이 덮지 않음", () => {
  const local = { cards: { w1: { last: 10, reps: 1 } }, selected: ["d1"], examDate: "2026-12-31", stats: { answered: 3, correct: 2 } };
  const remote = Core.emptyDoc().vocab;
  const m = Core.mergeVocab(local, remote);
  assert.strictEqual(m.cards.w1.reps, 1);
  assert.deepStrictEqual(m.selected, ["d1"]);
  assert.strictEqual(m.examDate, "2026-12-31");
  assert.strictEqual(m.stats.answered, 3);
});

/* ── 3.4 examTime: 시험 시간("HH:MM" KST) 보존·정규화·LWW 병합 ── */
test("vocab examTime: 없음(구 기록)→빈 문자열 · 잘못된 값→빈 문자열 · '09:00' 유지 · defaultVocab/emptyDoc 에 examTime 포함", () => {
  assert.strictEqual(Core.normalizeVocab({ examDate: "2026-12-21" }).examTime, "", "missing examTime → empty (backward compat)");
  assert.strictEqual(Core.normalizeVocab({ examTime: "9:00" }).examTime, "", "unpadded invalid → empty");
  assert.strictEqual(Core.normalizeVocab({ examTime: "25:00" }).examTime, "", "out of range → empty");
  assert.strictEqual(Core.normalizeVocab({ examTime: "09:00" }).examTime, "09:00");
  assert.strictEqual(Core.normalizeVocab({ examTime: " 09:00 " }).examTime, "09:00", "trimmed");
  assert.strictEqual(Core.defaultVocab().examTime, "", "defaultVocab has examTime");
  assert.strictEqual(Core.emptyDoc().vocab.examTime, "", "emptyDoc.vocab has examTime");
  assert.strictEqual(Core.normalizeDoc({ vocab: { examTime: "09:00" } }).vocab.examTime, "09:00", "normalizeDoc keeps examTime");
  assert.strictEqual(Core.dataOfDoc(Core.normalizeDoc({ vocab: { examTime: "09:00" } })).vocab.examTime, "09:00", "dataOfDoc keeps examTime");
});

test("vocab examTime: updatedAt 이 최신인 쪽 우선(둘 다 있을 때) · 한쪽이 비면(미설정·구 기록) 있는 쪽 유지", () => {
  const local = { v: 1, examDate: "2026-12-21", examTime: "09:00", updatedAt: 300, selected: ["day23"], cards: {}, poca: { streak: 0 }, stats: { answered: 0, correct: 0 } };
  const remote = { v: 1, examDate: "2026-12-21", examTime: "10:00", updatedAt: 200, selected: ["day23"], cards: {}, poca: { streak: 0 }, stats: { answered: 0, correct: 0 } };
  assert.strictEqual(Core.mergeVocab(local, remote).examTime, "09:00", "local newer wins");
  assert.strictEqual(Core.mergeVocab(remote, local).examTime, "09:00", "order-independent: newer still wins");
  const localOlder = Object.assign({}, local, { updatedAt: 100 });
  assert.strictEqual(Core.mergeVocab(localOlder, remote).examTime, "10:00", "remote newer wins");
  const localSet = Object.assign({}, local); delete localSet.examTime;
  assert.strictEqual(Core.mergeVocab(localSet, remote).examTime, "10:00", "empty local does not wipe remote examTime");
  const remoteSet = Object.assign({}, remote); delete remoteSet.examTime;
  assert.strictEqual(Core.mergeVocab(local, remoteSet).examTime, "09:00", "empty remote does not wipe local examTime");
});

test("vocab examTime: resetAt 초기화 시 examTime 도 비워짐 · mergeDocs→dataOfDoc 경로에서 보존", () => {
  const T1 = 1000, T2 = 2000;
  const localReset = { v: 1, resetAt: T2, updatedAt: T2, examDate: "", examTime: "", selected: [], cards: {}, customSets: [], poca: { streak: 0 }, stats: { answered: 0, correct: 0 } };
  const remoteOld = { v: 1, updatedAt: T1, examDate: "2026-12-21", examTime: "09:00", selected: ["day23"], cards: {}, poca: { streak: 0 }, stats: { answered: 0, correct: 0 } };
  assert.strictEqual(Core.mergeVocab(localReset, remoteOld).examTime, "", "reset clears examTime");
  assert.strictEqual(Core.mergeVocab(remoteOld, localReset).examTime, "", "reset clears examTime (reverse)");
  const merged = Core.mergeDocs({ vocab: { v: 1, examDate: "2026-12-21", examTime: "09:00", selected: ["day23"], cards: {} }, ts: { science: 0, korean: 0, vocab: T1 } }, Core.emptyDoc(), "2026-12-20T13:00:00.000Z");
  assert.strictEqual(merged.vocab.examTime, "09:00", "mergeDocs keeps examTime");
  assert.strictEqual(Core.dataOfDoc(merged).vocab.examTime, "09:00", "dataOfDoc keeps examTime");
});

/* ── 3.5 resetAt: 학습 기록 초기화 후 좀비 카드 부활 방지 ── */
test("vocab resetAt: 로컬 초기화(resetAt=T2, cards={}) + 원격 옛 카드(last=T1<T2) → {} 유지 (부활 없음)", () => {
  const T1 = 1000, T2 = 2000;
  const localReset = {
    v: 1, resetAt: T2, updatedAt: T2, examDate: "", selected: [], cards: {}, customSets: [],
    poca: { streak: 0 }, stats: { answered: 0, correct: 0 }
  };
  const remoteOld = {
    v: 1, updatedAt: T1, examDate: "2026-12-21", selected: ["day23", "day24"],
    poca: { streak: 2 }, stats: { answered: 12, correct: 9 },
    cards: {
      w1: { state: 2, S: 2, D: 5, reps: 1, lapses: 0, last: T1, due: 3000 },
      w2: { state: 1, S: 1, D: 5, reps: 1, lapses: 0, last: T1 - 100, due: 3000 }
    }
  };
  const m = Core.mergeVocab(localReset, remoteOld);
  assert.deepStrictEqual(m.cards, {}, "no zombie cards");
  assert.strictEqual(m.resetAt, T2, "resetAt kept");
  assert.deepStrictEqual(m.selected, [], "old selected dropped");
  assert.strictEqual(m.examDate, "", "old examDate dropped");
  assert.deepStrictEqual(m.stats, { answered: 0, correct: 0 }, "old stats dropped");
  assert.strictEqual(m.poca.streak, 0, "old streak dropped");
  // 경계: last === resetAt 도 리셋 이전 카드로 버림
  const edge = Core.mergeVocab(localReset, { updatedAt: T1, cards: { e1: { last: T2, reps: 1 } } });
  assert.deepStrictEqual(edge.cards, {}, "last == resetAt dropped");
  // 반대 순서(원격이 리셋 쪽)도 동일
  const rev = Core.mergeVocab(remoteOld, localReset);
  assert.deepStrictEqual(rev.cards, {}, "reverse order: no zombie cards");
  assert.strictEqual(rev.resetAt, T2);
});

test("vocab resetAt: 초기화 후 새로 복습한 카드(last=T3>T2)는 유지됨", () => {
  const T1 = 1000, T2 = 2000, T3 = 3000;
  const local = {
    v: 1, resetAt: T2, updatedAt: T3,
    cards: { w1: { state: 2, S: 3, D: 5, reps: 1, lapses: 0, last: T3, due: 9000 } },
    selected: [], examDate: "", stats: { answered: 1, correct: 1 }, poca: { streak: 0 }
  };
  const remote = {
    v: 1, updatedAt: T1,
    cards: {
      w1: { state: 1, S: 1, D: 5, reps: 1, lapses: 0, last: T1, due: 5000 },
      w2: { state: 1, S: 1, D: 5, reps: 1, lapses: 0, last: T1, due: 5000 }
    },
    selected: ["day23"], examDate: "2026-12-21", stats: { answered: 12, correct: 9 }, poca: { streak: 2 }
  };
  const m = Core.mergeVocab(local, remote);
  assert.deepStrictEqual(Object.keys(m.cards), ["w1"], "new card kept, old w2 dropped");
  assert.strictEqual(m.cards.w1.last, T3, "post-reset review wins");
  assert.strictEqual(m.resetAt, T2);
  // 반대 순서도 동일
  const rev = Core.mergeVocab(remote, local);
  assert.deepStrictEqual(Object.keys(rev.cards), ["w1"]);
  assert.strictEqual(rev.cards.w1.last, T3);
});

test("vocab resetAt: 원격 초기화(resetAt=T2) pull → 로컬 옛 카드(last=T1<T2) 삭제 · mergeDocs/dataOfDoc 에 resetAt 유지", () => {
  const T1 = 1000, T2 = 2000;
  const remoteReset = { v: 1, resetAt: T2, updatedAt: T2, examDate: "", selected: [], cards: {}, customSets: [], poca: { streak: 0 }, stats: { answered: 0, correct: 0 } };
  const localOld = {
    v: 1, examDate: "2026-12-21", selected: ["day23"],
    cards: { w1: { last: T1, reps: 1 }, w2: { last: T1 - 50, reps: 1 } },
    stats: { answered: 5, correct: 3 }, poca: { streak: 1 }
  };
  const merged = Core.mergeDocs({
    poca: null, time: null, sci: null, kor: null, vocab: localOld,
    ts: { science: 0, korean: 0, vocab: T1 }
  }, { v: 1, updated_at: "2026-12-19T08:00:00.000Z", vocab: remoteReset }, "2026-12-19T08:01:00.000Z");
  assert.deepStrictEqual(merged.vocab.cards, {}, "remote reset clears stale local cards");
  assert.strictEqual(merged.vocab.resetAt, T2);
  assert.deepStrictEqual(merged.vocab.selected, []);
  assert.strictEqual(merged.vocab.examDate, "");
  assert.deepStrictEqual(merged.vocab.stats, { answered: 0, correct: 0 });
  assert.strictEqual(merged.vocab.poca.streak, 0);
  assert.strictEqual(Core.dataOfDoc(merged).vocab.resetAt, T2, "resetAt survives storage normalization");
  assert.strictEqual(Core.normalizeVocab(merged.vocab).resetAt, T2);
  // 반대 방향(로컬이 리셋, 원격이 옛 카드)도 동일
  const merged2 = Core.mergeDocs({
    poca: null, time: null, sci: null, kor: null, vocab: remoteReset,
    ts: { science: 0, korean: 0, vocab: T2 }
  }, { v: 1, updated_at: "2026-12-19T07:00:00.000Z", vocab: { v: 1, updatedAt: T1, examDate: "2026-12-21", selected: ["day23"], cards: { w1: { last: T1, reps: 1 } } } }, "2026-12-19T08:02:00.000Z");
  assert.deepStrictEqual(merged2.vocab.cards, {}, "local reset beats stale remote cards");
  assert.strictEqual(merged2.vocab.resetAt, T2);
  assert.deepStrictEqual(merged2.vocab.selected, []);
});

/* ── 4. study_lab ── */
test("study_lab: 문항 합집합 · 충돌은 updatedAt 최신 쪽 · 힌트/해설 OR", () => {
  const local = { answers: { SC101: 2, SC102: 1 }, hints: { SC101: true }, explains: {} };
  const remote = { answers: { SC102: 3, SC103: 4 }, hints: { SC104: true }, explains: { SC101: true } };
  // local 이 더 최신 → 충돌 SC102 는 local 승
  const mLocalNew = Core.mergeSci(local, remote, 200, 100);
  assert.strictEqual(mLocalNew.answers.SC101, 2);
  assert.strictEqual(mLocalNew.answers.SC102, 1, "local newer wins conflict");
  assert.strictEqual(mLocalNew.answers.SC103, 4, "remote-only kept");
  assert.strictEqual(mLocalNew.hints.SC104, true, "hints OR");
  assert.strictEqual(mLocalNew.explains.SC101, true);
  // remote 이 더 최신 → 충돌 SC102 는 remote 승
  const mRemoteNew = Core.mergeSci(local, remote, 100, 200);
  assert.strictEqual(mRemoteNew.answers.SC102, 3, "remote newer wins conflict");
  assert.strictEqual(mRemoteNew.answers.SC101, 2, "local-only kept");
});

test("study_lab: 국어 choice/essays/memos/highlights 병합", () => {
  const local = {
    choice: { KR101: 1 }, essays: { KR104: "내 답안" }, grades: { KR104: { score: 1, source: "self" } },
    memos: { s1: { 0: "로컬 메모" } }, highlights: { s1: [0, 2] }, hints: {}, explains: {}
  };
  const remote = {
    choice: { KR102: 2 }, essays: {}, grades: {},
    memos: { s1: { 1: "원격 메모" }, s2: { 0: "다른 세트" } }, highlights: { s1: [1, 2], s2: [3] }, hints: { KR101: true }, explains: {}
  };
  const m = Core.mergeKor(local, remote, 100, 200);
  assert.strictEqual(m.choice.KR101, 1);
  assert.strictEqual(m.choice.KR102, 2);
  assert.strictEqual(m.essays.KR104, "내 답안", "remote empty does not erase local essay");
  assert.strictEqual(m.grades.KR104.score, 1);
  assert.deepStrictEqual(m.memos.s1, { 0: "로컬 메모", 1: "원격 메모" });
  assert.deepStrictEqual(m.memos.s2, { 0: "다른 세트" });
  assert.deepStrictEqual(m.highlights.s1, [0, 1, 2]);
  assert.deepStrictEqual(m.highlights.s2, [3]);
  assert.strictEqual(m.hints.KR101, true);
});

/* ── 5. mergeDocs 통합 ── */
test("mergeDocs: 원격 문서 + 로컬 상태 통합 · 데이터 비교 idempotent", () => {
  const remote = Core.emptyDoc();
  remote.updated_at = "2026-12-19T07:40:00.000Z";
  remote.poca.pieces.beomgyu = 2;
  remote.poca.awardedQuestions.SC101 = { member: "beomgyu", at: 100 };
  remote.time = { v: 1, total_seconds: 600, bucket_seconds: 300, reset_seq: 0, spent_seq: 0, last_active: 1, updated_at: 5 };
  remote.study_lab.science.answers.SC101 = 2;
  remote.study_lab.updated_at.science = 100;
  remote.vocab.cards.w1 = { state: 2, S: 5, D: 5, reps: 2, lapses: 0, last: 100, due: 500 };
  remote.vocab.updatedAt = 100;

  const local = {
    poca: { v: 2, pieces: { beomgyu: 3, taehyun: 1 }, dup: {}, special: {}, awardedQuestions: { KR101: { at: 50 } }, history: [] },
    time: { v: 1, total_seconds: 900, bucket_seconds: 900, reset_seq: 1, spent_seq: 1, last_active: 2, updated_at: 6 },
    sci: { answers: { SC102: 3 }, hints: {}, explains: {} },
    kor: { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {} },
    vocab: { cards: { w1: { state: 2, S: 9, D: 4, reps: 3, lapses: 0, last: 200, due: 800 } }, stats: { answered: 5, correct: 4 } },
    ts: { science: 50, korean: 0, vocab: 300 }
  };
  const merged = Core.mergeDocs(local, remote, "2026-12-19T08:00:00.000Z");
  assert.strictEqual(merged.v, 1);
  assert.strictEqual(merged.poca.pieces.beomgyu, 3);
  assert.strictEqual(merged.poca.pieces.taehyun, 1);
  assert.ok(merged.poca.awardedQuestions.SC101 && merged.poca.awardedQuestions.KR101);
  assert.strictEqual(merged.time.total_seconds, 900);
  assert.strictEqual(merged.time.reset_seq, 1);
  assert.strictEqual(merged.time.bucket_seconds, 900, "higher reset_seq side bucket");
  assert.strictEqual(merged.study_lab.science.answers.SC101, 2);
  assert.strictEqual(merged.study_lab.science.answers.SC102, 3);
  assert.strictEqual(merged.study_lab.updated_at.science, 100, "max ts");
  assert.strictEqual(merged.vocab.cards.w1.reps, 3, "newer local review");
  assert.strictEqual(merged.vocab.updatedAt, 300);

  const again = Core.mergeDocs(local, merged, "2026-12-19T08:01:00.000Z");
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(again)), Core.stableStringify(Core.dataOfDoc(merged)), "idempotent data");
});

test("progress.json 이 유효한 스키마(v:1, updated_at, poca, time, study_lab, vocab, listStars, reward)이고 normalizeDoc 라운드트립", () => {
  const p = path.join(__dirname, "..", "data", "progress.json");
  const doc = JSON.parse(fs.readFileSync(p, "utf8"));
  ["v", "updated_at", "poca", "time", "study_lab", "vocab", "listStars", "reward"].forEach((k) => assert.ok(k in doc, "missing " + k));
  assert.strictEqual(doc.v, 1);
  assert.ok(doc.time && typeof doc.time.total_seconds === "number" && doc.time.total_seconds >= 0, "공부 시간 보존");
  assert.ok(typeof doc.vocab.resetAt === "number", "보카 resetAt 필드 보존");
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(Core.normalizeDoc(doc))), Core.stableStringify(Core.dataOfDoc(doc)), "normalizeDoc 라운드트립");
});

test("branch: 공개 읽기·쓰기 모두 sync-data 브랜치(gh-pages Pages 배포와 분리)", () => {
  assert.strictEqual(Core.CFG.branch, "sync-data");
  assert.strictEqual(Core.CFG.apiUrl, "https://api.github.com/repos/junhojay0102/study-lab/contents/data/progress.json", "APK 허용 호스트(api.github.com) Contents API");
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(a.indexOf('CFG.apiUrl + "?ref=" + encodeURIComponent(CFG.branch)') >= 0, "GET 에 ?ref=sync-data");
  assert.ok(/branch:\s*CFG\.branch/.test(a), "PUT 본문에 branch: sync-data");
  assert.ok(!/branch:\s*["'](gh-pages|main)["']/.test(a), "gh-pages/main 브랜치 하드코딩 없음");
  assert.ok(!/https?:\/\/raw\.githubusercontent\.com/.test(a), "APK 미허용 raw.githubusercontent.com 미사용");
  assert.ok(a.indexOf("junhojay0102.github.io/study-lab/data/progress.json") === -1, "Pages(gh-pages) progress.json URL 미사용");
  assert.ok(/async function readRemote\(\)/.test(a) && /apiGet\(null\)/.test(a), "무인증 공개 읽기 폴백");
  assert.ok(/cache:\s*"no-store"/.test(a), "cache: no-store");
});

test("sync.js 사본이 study-lab 과 english 에서 바이트 동일(칩 위치는 CSS 변수 --psync-in-app-bottom 으로 앱별 설정)", () => {
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  const eng = path.join(__dirname, "..", "..", "english", "sync.js");
  if (fs.existsSync(eng)) assert.strictEqual(a, fs.readFileSync(eng, "utf8"), "sync.js copies byte-identical");
  assert.ok(a.indexOf("var(--psync-in-app-bottom,36px)") >= 0, "칩 위치 CSS 변수 기본 36px(study-lab)");
  const vc = path.join(__dirname, "..", "..", "english", "vocab.css");
  if (fs.existsSync(vc)) assert.ok(/--psync-in-app-bottom:\s*82px/.test(fs.readFileSync(vc, "utf8")), "english vocab.css html.in-app 82px");
});

test("비밀값 없음: sync.js 에 토큰/hardcoded secret 없음", () => {
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(!/github_pat_[A-Za-z0-9_]{20,}/.test(a), "no hardcoded PAT");
  assert.ok(a.indexOf("omr.v1.pat") >= 0, "uses shared omr token key");
});

test("🔐 reward 미러: seq 높은 영수증 우선 · verified 우선 · progress.json 왕복 보존", () => {
  const rc0 = { payload: { v: 1, typ: "reward-receipt", seq: 0, receipt_id: "rcpt_a", total_study_seconds: 674 }, signature: "sig0" };
  const rc1 = { payload: { v: 1, typ: "reward-receipt", seq: 1, receipt_id: "rcpt_b", total_study_seconds: 724 }, signature: "sig1" };
  const low = { v: 1, seq: 0, receipt: rc0, verified: true, verified_at: 10, fingerprint: "fp" };
  const high = { v: 1, seq: 1, receipt: rc1, verified: false, verified_at: 20, fingerprint: "fp" };
  assert.strictEqual(Core.mergeReward(low, high).seq, 1, "higher seq wins");
  assert.strictEqual(Core.mergeReward(high, low).seq, 1, "higher seq wins (commutative)");
  assert.strictEqual(Core.mergeReward(high, Object.assign({}, high, { verified: true, verified_at: 21 })).verified, true, "verified wins on same seq");
  assert.strictEqual(Core.mergeReward(null, low).seq, 0);
  const doc = Core.mergeDocs({ reward: high }, Core.emptyDoc(), "2026-12-19T14:00:00.000Z");
  assert.strictEqual(doc.reward.seq, 1, "mergeDocs keeps reward mirror");
  assert.strictEqual(Core.dataOfDoc(doc).reward.seq, 1, "dataOfDoc keeps reward");
  const round = Core.normalizeDoc(Core.dataOfDoc(doc));
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(round)), Core.stableStringify(Core.dataOfDoc(doc)), "reward round-trip");
  assert.strictEqual(Core.normalizeReward({ seq: 3, receipt: rc1, verified: true }).seq, 1, "raw {payload,signature} also accepted (seq from payload)");
  assert.strictEqual(Core.normalizeReward({ garbage: 1 }), null);
});

/* ── 6. 📖 별표(listStars · hamboka.list.stars) 동기화 ── */
test("stars: normalizeStars — 이전 형식 ids 호환 · marks 정규화 · starsActiveIds", () => {
  const legacy = Core.normalizeStars({ v: 1, ids: { "d23-01": 1, "d23-02": 0 }, updatedAt: 111 });
  assert.deepStrictEqual(legacy.marks, { "d23-01": { v: 1, t: 111 } });
  assert.deepStrictEqual(Core.starsActiveIds(legacy), { "d23-01": 1 });
  const cur = Core.normalizeStars({ v: 1, marks: { a: { v: 1, t: 10 }, b: { v: 0, t: 20 }, junk: "x" }, resetAt: 5, updatedAt: 30 });
  assert.deepStrictEqual(cur.marks, { a: { v: 1, t: 10 }, b: { v: 0, t: 20 } });
  assert.deepStrictEqual(Core.starsActiveIds(cur), { a: 1 }, "resetAt 이하(t<=5) a 는 비활성");
  assert.deepStrictEqual(Core.normalizeStars(null), { v: 1, marks: {}, resetAt: 0, updatedAt: 0 });
  assert.strictEqual(Core.CFG.keys.stars, "hamboka.list.stars");
});

test("stars: 단어별 최신 t 우선 — 기기 A 추가 · 기기 B 추가 → 합집합 · 교환법칙 · 멱등", () => {
  const a = { marks: { w1: { v: 1, t: 100 } } };
  const b = { marks: { w2: { v: 1, t: 150 } } };
  const m = Core.mergeStars(a, b, 0);
  assert.deepStrictEqual(Core.starsActiveIds(m), { w1: 1, w2: 1 });
  assert.strictEqual(m.updatedAt, 150);
  const m2 = Core.mergeStars(b, a, 0);
  assert.strictEqual(Core.stableStringify(m), Core.stableStringify(m2), "commutative");
  assert.strictEqual(Core.stableStringify(Core.mergeStars(m, m, 0)), Core.stableStringify(m), "idempotent");
});

test("stars: 해제(v:0) tombstone — 오래된 기기의 옛 별표가 되살리지 않음 · 재별표는 최신 t 로 유지", () => {
  const removed = { marks: { w1: { v: 0, t: 200 } } };
  const stale = { marks: { w1: { v: 1, t: 100 } } };
  const m = Core.mergeStars(removed, stale, 0);
  assert.deepStrictEqual(Core.starsActiveIds(m), {});
  assert.deepStrictEqual(m.marks.w1, { v: 0, t: 200 });
  assert.deepStrictEqual(Core.starsActiveIds(Core.mergeStars(stale, removed, 0)), {});
  const reAdd = { marks: { w1: { v: 1, t: 300 } } };
  assert.deepStrictEqual(Core.starsActiveIds(Core.mergeStars(removed, reAdd, 0)), { w1: 1 });
  // 같은 t 충돌은 결정적(v=1 우선)
  assert.strictEqual(Core.mergeStars({ marks: { w1: { v: 1, t: 50 } } }, { marks: { w1: { v: 0, t: 50 } } }, 0).marks.w1.v, 1);
  assert.strictEqual(Core.mergeStars({ marks: { w1: { v: 0, t: 50 } } }, { marks: { w1: { v: 1, t: 50 } } }, 0).marks.w1.v, 1);
});

test("stars resetAt: 로컬 초기화(resetAt=T2, marks={}) + 원격 옛 별표(T1<T2) → 부활 없음", () => {
  const T1 = 1000, T2 = 2000;
  const local = {
    poca: null, time: null, sci: null, kor: null,
    vocab: Object.assign(Core.defaultVocab(), { resetAt: T2, updatedAt: T2 }),
    stars: { v: 1, marks: {}, resetAt: T2, updatedAt: T2 },
    ts: { science: 0, korean: 0, vocab: T2 }
  };
  const remote = {
    v: 1, updated_at: "2026-12-19T08:00:00.000Z",
    vocab: { v: 1, updatedAt: T1, examDate: "2026-12-21", selected: ["day23"], cards: { w1: { last: T1, reps: 1 } } },
    listStars: { v: 1, marks: { w1: { v: 1, t: T1 }, w2: { v: 1, t: T1 + 50 } }, updatedAt: T1 + 50 }
  };
  const merged = Core.mergeDocs(local, remote, "2026-12-19T08:01:00.000Z");
  assert.deepStrictEqual(Core.starsActiveIds(merged.listStars), {}, "리셋 이전 별표 부활 없음");
  assert.deepStrictEqual(merged.listStars.marks, {});
  assert.strictEqual(merged.listStars.resetAt, T2);
  assert.strictEqual(merged.vocab.resetAt, T2);
  assert.strictEqual(Core.dataOfDoc(merged).listStars.resetAt, T2, "resetAt survives storage normalization");
  assert.strictEqual(Core.normalizeDoc(Core.dataOfDoc(merged)).listStars.resetAt, T2);
});

test("stars resetAt: 원격 초기화(vocab.resetAt=T2) pull → 로컬 옛 별표 삭제 · 초기화 이후 새 별표(T3)는 유지", () => {
  const T1 = 1000, T2 = 2000, T3 = 3000;
  const remoteReset = {
    v: 1, updated_at: "2026-12-19T08:00:00.000Z",
    vocab: { v: 1, updatedAt: T2, resetAt: T2, cards: {} },
    listStars: { v: 1, marks: {}, resetAt: T2, updatedAt: T2 }
  };
  const localOld = {
    poca: null, time: null, sci: null, kor: null,
    vocab: { v: 1, updatedAt: T1, cards: { w1: { last: T1, reps: 1 } } },
    stars: { v: 1, marks: { w1: { v: 1, t: T1 }, w2: { v: 1, t: T1 } }, updatedAt: T1 },
    ts: { science: 0, korean: 0, vocab: T1 }
  };
  const m1 = Core.mergeDocs(localOld, remoteReset, "2026-12-19T08:01:00.000Z");
  assert.deepStrictEqual(Core.starsActiveIds(m1.listStars), {}, "원격 리셋이 로컬 옛 별표를 지움");
  const localAfter = Object.assign({}, localOld, {
    stars: { v: 1, marks: { w1: { v: 1, t: T1 }, w3: { v: 1, t: T3 } }, updatedAt: T3 }
  });
  const m2 = Core.mergeDocs(localAfter, remoteReset, "2026-12-19T08:02:00.000Z");
  assert.deepStrictEqual(Core.starsActiveIds(m2.listStars), { w3: 1 });
  assert.strictEqual(m2.listStars.resetAt, T2);
  const localTomb = { v: 1, marks: { w1: { v: 0, t: T1 } }, updatedAt: T1 };
  assert.deepStrictEqual(Core.mergeDocs(Object.assign({}, localOld, { stars: localTomb }), remoteReset).listStars.marks, {});
});

test("stars: mergeDocs 왕복 · dataOfDoc 에 listStars 포함 · 다른 필드(poca/time/reward/vocab) 무손상", () => {
  const rc = { payload: { v: 1, typ: "reward-receipt", seq: 2, receipt_id: "rcpt_x", total_study_seconds: 100 }, signature: "sig" };
  const remote = Core.emptyDoc();
  remote.poca.pieces.beomgyu = 2;
  remote.poca.awardedQuestions.SC101 = { member: "beomgyu", at: 100 };
  remote.time = { v: 1, total_seconds: 600, bucket_seconds: 300, reset_seq: 0, spent_seq: 0, last_active: 1, updated_at: 5 };
  remote.study_lab.science.answers.SC101 = 2;
  remote.study_lab.updated_at.science = 100;
  remote.vocab.cards.w1 = { state: 2, S: 5, D: 5, reps: 2, lapses: 0, last: 100, due: 500 };
  remote.vocab.updatedAt = 100;
  remote.reward = Core.normalizeReward({ v: 1, seq: 2, receipt: rc, verified: true, verified_at: 10, fingerprint: "fp" });
  const stripStars = (data) => { const o = Object.assign({}, data); delete o.listStars; return Core.stableStringify(o); };
  const before = stripStars(Core.dataOfDoc(remote));
  const local = { stars: { v: 1, marks: { w901: { v: 1, t: 500 } }, updatedAt: 500 }, ts: { science: 0, korean: 0, vocab: 0 } };
  const merged = Core.mergeDocs(local, remote, "2026-12-19T08:00:00.000Z");
  assert.deepStrictEqual(Core.starsActiveIds(merged.listStars), { w901: 1 });
  assert.strictEqual(stripStars(Core.dataOfDoc(merged)), before, "별표 추가는 poca/time/reward/vocab 를 건드리지 않음");
  assert.ok("listStars" in Core.dataOfDoc(merged), "dataOfDoc includes listStars");
  assert.strictEqual(Core.dataOfDoc(merged).reward.seq, 2, "reward mirror kept");
  const round = Core.normalizeDoc(Core.dataOfDoc(merged));
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(round)), Core.stableStringify(Core.dataOfDoc(merged)), "listStars round-trip");
  // dataOfLocal 도 listStars 포함
  assert.deepStrictEqual(Core.starsActiveIds(Core.dataOfLocal(local).listStars), { w901: 1 });
});

test("timeout: 요청 타임아웃 15초 · 자동 재시도 5→10초 · timeFlushMs 45000 유지", () => {
  assert.strictEqual(Core.CFG.requestTimeoutMs, 15000);
  assert.strictEqual(Core.CFG.retryBaseMs, 5000);
  assert.strictEqual(Core.CFG.retryMaxMs, 10000);
  assert.strictEqual(Core.CFG.timeFlushMs, 45000);
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(/async function fetchWithTimeout\(url, options, timeoutMs\)/.test(a), "fetchWithTimeout helper");
  assert.ok(/new AbortController\(\)/.test(a), "AbortController 사용");
  assert.ok(a.indexOf("네트워크 응답 시간 초과 (") >= 0 && a.indexOf("초) — 잠시 후 다시 시도해요") >= 0, "친절한 타임아웃 메시지");
  assert.ok(/await fetchWithTimeout\(CFG\.apiUrl \+ "\?ref="/.test(a), "apiGet 이 fetchWithTimeout 사용");
  assert.ok(/await fetchWithTimeout\(CFG\.apiUrl, \{/.test(a), "apiPut 이 fetchWithTimeout 사용");
  assert.ok(/await fetchWithTimeout\(CFG\.repoApiUrl/.test(a), "saveToken 확인 요청도 fetchWithTimeout 사용");
  assert.strictEqual((a.match(/await fetch\(/g) || []).length, 1, "타임아웃 없는 raw fetch 는 fetchWithTimeout 내부 1곳뿐");
  assert.ok(/finally \{ S\.pushing = false; \}/.test(a), "finally 에서 S.pushing 해제");
  assert.ok(/finally \{ S\.pulling = false; \}/.test(a), "finally 에서 S.pulling 해제");
  assert.ok(/function scheduleRetry\(\)/.test(a) && /pushNow\(\{ silent: !S\.dirty, background: true \}\)/.test(a), "자동 재시도는 오류 배지 유지(background pushNow)");
  assert.ok(/if \(transient\) scheduleRetry\(\); else scheduleTimeFlush\(\)/.test(a) && /if \(transient\) scheduleRetry\(\);\n/.test(a), "시간 초과/네트워크 오류만 자동 재시도");
  assert.ok(/isTransientError/.test(a), "transient 오류 판별");
  assert.ok(/S\.retryCount = 0;\n      clearRetry\(\);/.test(a), "성공 시 재시도 백오프 초기화");
});

/* ── 3.6 ▶ 이어하기 activeSession: 진행 중 학습 세션 스냅샷 LWW + tombstone ── */
const AS = (idx, at, extra) => Object.assign({
  v: 1, mode: "flash", title: "D-1 약점 압축 스캔", source: "plan",
  ids: ["d23-01", "d23-02", "d23-03", "d23-04", "d23-05", "d23-06"], idx: idx,
  correct: idx, wrong: 0, wrongIds: [], total: idx, updatedAt: at
}, extra || {});

test("activeSession: defaultVocab/normalizeVocab — 기본 {updatedAt:0,data:null} · 잘못된 data→null · 정상 스냅샷 보존", () => {
  assert.deepStrictEqual(Core.defaultVocab().activeSession, { updatedAt: 0, data: null });
  const v0 = Core.normalizeVocab({});
  assert.deepStrictEqual(v0.activeSession, { updatedAt: 0, data: null });
  assert.strictEqual(Core.normalizeVocab({ activeSession: null }).activeSession.data, null);
  // 잘못된 mode · idx 범위 밖 · ids 없음 → data:null (updatedAt 은 유지)
  assert.deepStrictEqual(Core.normalizeActiveSession({ updatedAt: 500, data: AS(0, 1, { mode: "exam" }) }), { updatedAt: 500, data: null });
  assert.deepStrictEqual(Core.normalizeActiveSession({ updatedAt: 500, data: AS(6, 1) }), { updatedAt: 500, data: null });
  assert.deepStrictEqual(Core.normalizeActiveSession({ updatedAt: 500, data: AS(-1, 1) }), { updatedAt: 500, data: null });
  assert.deepStrictEqual(Core.normalizeActiveSession({ updatedAt: 500, data: Object.assign(AS(0, 1), { ids: [] }) }), { updatedAt: 500, data: null });
  // 정상: compact 필드만 유지, ids·idx·카운터·제목 보존
  const n = Core.normalizeActiveSession({ updatedAt: 1234, data: AS(3, 1, { junk: "drop" }) });
  assert.strictEqual(n.updatedAt, 1234);
  assert.strictEqual(n.data.idx, 3);
  assert.strictEqual(n.data.ids.length, 6);
  assert.strictEqual(n.data.title, "D-1 약점 압축 스캔");
  assert.strictEqual(n.data.correct, 3);
  assert.ok(!("junk" in n.data), "unknown fields dropped");
  // answered 상태(보기 순서·찍은 답) 보존
  const ans = Core.normalizeActiveSession({ updatedAt: 9, data: AS(2, 1, {
    mode: "quiz", dir: "ko2en", answered: true, correctNow: false, picked: 1,
    options: [{ text: "A", correct: false }, { text: "B", correct: false }, { text: "C", correct: true }, { text: "D", correct: false }]
  }) });
  assert.strictEqual(ans.data.answered, true);
  assert.strictEqual(ans.data.picked, 1);
  assert.strictEqual(ans.data.options.length, 4);
  assert.strictEqual(ans.data.dir, "ko2en");
  // normalizeVocab · normalizeDoc · dataOfDoc 경로에서도 보존
  const v = Core.normalizeVocab({ activeSession: { updatedAt: 777, data: AS(4, 1) } });
  assert.strictEqual(v.activeSession.updatedAt, 777);
  assert.strictEqual(v.activeSession.data.idx, 4);
  const doc = Core.normalizeDoc({ vocab: { activeSession: { updatedAt: 777, data: AS(4, 1) } } });
  assert.strictEqual(doc.vocab.activeSession.data.idx, 4);
  assert.strictEqual(Core.dataOfDoc(doc).vocab.activeSession.data.idx, 4);
  assert.strictEqual(Core.dataOfLocal({ vocab: { activeSession: { updatedAt: 777, data: AS(4, 1) } } }).vocab.activeSession.data.idx, 4);
});

test("activeSession: updatedAt LWW — 최신 쪽 우선(순서 무관) · 같으면 data 우선/결정적", () => {
  const old = { updatedAt: 100, data: AS(1, 100) };
  const neu = { updatedAt: 200, data: AS(4, 200) };
  assert.strictEqual(Core.mergeActiveSession(old, neu).data.idx, 4, "newer wins");
  assert.strictEqual(Core.mergeActiveSession(neu, old).data.idx, 4, "order-independent");
  assert.strictEqual(Core.mergeActiveSession(old, neu).updatedAt, 200);
  // mergeVocab 경로
  const A = Object.assign({}, Core.defaultVocab(), { activeSession: old });
  const B = Object.assign({}, Core.defaultVocab(), { activeSession: neu });
  assert.strictEqual(Core.mergeVocab(A, B).activeSession.data.idx, 4);
  assert.strictEqual(Core.mergeVocab(B, A).activeSession.data.idx, 4);
  // 같은 updatedAt: data 있는 쪽 우선, 둘 다 data 면 결정적(순서 무관 동일)
  const tomb = { updatedAt: 200, data: null };
  assert.strictEqual(Core.mergeActiveSession(tomb, neu).data.idx, 4, "tie: data wins over null");
  assert.strictEqual(Core.mergeActiveSession(neu, tomb).data.idx, 4);
  const x = { updatedAt: 300, data: AS(2, 300) };
  const y = { updatedAt: 300, data: AS(5, 300) };
  assert.strictEqual(Core.stableStringify(Core.mergeActiveSession(x, y)), Core.stableStringify(Core.mergeActiveSession(y, x)), "tie deterministic");
  assert.strictEqual(Core.mergeActiveSession(x, y).updatedAt, 300);
});

test("activeSession: 완료/버리기 tombstone(data:null + 새 updatedAt)이 옛 세션을 되살리지 않는다", () => {
  const active = { updatedAt: 100, data: AS(3, 100) };
  const tomb = { updatedAt: 500, data: null };
  assert.strictEqual(Core.mergeActiveSession(active, tomb).data, null, "tombstone newer clears active");
  assert.strictEqual(Core.mergeActiveSession(tomb, active).data, null, "reverse also cleared");
  assert.strictEqual(Core.mergeActiveSession(tomb, active).updatedAt, 500);
  // 옛 기기의 오래된 active 가 나중에 도착해도 tombstone 유지
  const A = Object.assign({}, Core.defaultVocab(), { activeSession: active });
  const B = Object.assign({}, Core.defaultVocab(), { activeSession: tomb });
  assert.strictEqual(Core.mergeVocab(A, B).activeSession.data, null);
  assert.strictEqual(Core.mergeVocab(B, A).activeSession.data, null);
  // tombstone 이후 새 세션(updatedAt > tomb)은 살아난다
  const fresh = { updatedAt: 900, data: AS(0, 900, { title: "4지선다" }) };
  assert.strictEqual(Core.mergeActiveSession(tomb, fresh).data.title, "4지선다");
  assert.strictEqual(Core.mergeActiveSession(fresh, tomb).data.title, "4지선다");
});

test("activeSession: mergeDocs→dataOfDoc 왕복 — 로컬 active 유지 · 원격 active pull · resetAt 이전 세션 제거", () => {
  const local = {
    vocab: { v: 1, selected: ["day23"], cards: {}, activeSession: { updatedAt: 300, data: AS(3, 300) } },
    ts: { science: 0, korean: 0, vocab: 300 }
  };
  const m1 = Core.mergeDocs(local, Core.emptyDoc(), "2026-12-20T13:00:00.000Z");
  assert.strictEqual(m1.vocab.activeSession.data.idx, 3, "local active kept vs empty remote");
  const d1 = Core.dataOfDoc(m1);
  assert.strictEqual(d1.vocab.activeSession.data.idx, 3, "dataOfDoc keeps activeSession");
  assert.strictEqual(Core.normalizeDoc(d1).vocab.activeSession.data.idx, 3, "round-trip");
  // 원격이 더 최신이면 pull 로 로컬이 따라간다
  const remote = Core.emptyDoc();
  remote.vocab.activeSession = { updatedAt: 400, data: AS(5, 400) };
  remote.vocab.updatedAt = 400;
  const m2 = Core.mergeDocs(local, remote, "2026-12-20T13:01:00.000Z");
  assert.strictEqual(m2.vocab.activeSession.data.idx, 5, "remote newer active pulled");
  // 로컬이 더 최신이면 원격의 옛 세션을 덮지 않는다
  const m2r = Core.mergeDocs(local, Object.assign(Core.emptyDoc(), { vocab: Object.assign(Core.emptyDoc().vocab, { activeSession: { updatedAt: 200, data: AS(1, 200) } }) }), "2026-12-20T13:02:00.000Z");
  assert.strictEqual(m2r.vocab.activeSession.data.idx, 3, "local newer not overwritten by older remote");
  // resetAt 이후: resetAt 이하의 세션은 버리고 tombstone(updatedAt=resetAt)
  const T2 = 5000;
  const remoteReset = Core.emptyDoc();
  remoteReset.vocab.resetAt = T2;
  remoteReset.vocab.updatedAt = T2;
  const m3 = Core.mergeDocs(local, remoteReset, "2026-12-20T13:03:00.000Z");
  assert.strictEqual(m3.vocab.activeSession.data, null, "session before reset cleared");
  assert.strictEqual(m3.vocab.activeSession.updatedAt, T2);
  // reset 이후 시작된 새 세션(updatedAt > resetAt)은 유지
  const localAfter = { vocab: { v: 1, resetAt: T2, activeSession: { updatedAt: T2 + 10, data: AS(0, T2 + 10) } }, ts: { science: 0, korean: 0, vocab: T2 + 10 } };
  const m4 = Core.mergeDocs(localAfter, remoteReset, "2026-12-20T13:04:00.000Z");
  assert.strictEqual(m4.vocab.activeSession.data.idx, 0, "session after reset kept");
  assert.strictEqual(m4.vocab.activeSession.updatedAt, T2 + 10);
});

test("activeSession: 다른 필드 무손상 — activeSession 만 다른 두 문서 병합 시 cards/selected/examTime/stars 유지", () => {
  const a = Core.emptyDoc();
  a.vocab.selected = ["day23"]; a.vocab.examDate = "2026-12-21"; a.vocab.examTime = "09:00";
  a.vocab.cards["d23-01"] = { state: 2, S: 5, D: 5, reps: 2, lapses: 0, last: 100, due: 500 };
  a.vocab.activeSession = { updatedAt: 100, data: AS(2, 100) };
  a.vocab.updatedAt = 100;
  const b = Core.emptyDoc();
  b.vocab.activeSession = { updatedAt: 200, data: AS(4, 200) };
  b.vocab.updatedAt = 200;
  b.listStars.marks["d23-01"] = { v: 1, t: 150 };
  const local = { vocab: a.vocab, stars: { v: 1, marks: { "d23-02": { v: 1, t: 160 } }, updatedAt: 160 }, ts: { science: 0, korean: 0, vocab: 100 } };
  const m = Core.mergeDocs(local, b, "2026-12-20T13:05:00.000Z");
  assert.strictEqual(m.vocab.activeSession.data.idx, 4, "newer session");
  assert.deepStrictEqual(m.vocab.selected, ["day23"]);
  assert.strictEqual(m.vocab.examDate, "2026-12-21");
  assert.strictEqual(m.vocab.examTime, "09:00");
  assert.strictEqual(m.vocab.cards["d23-01"].reps, 2);
  assert.deepStrictEqual(Core.starsActiveIds(m.listStars), { "d23-01": 1, "d23-02": 1 });
});

test("activeSession: sync.js 런타임(pollOnce 포함 K.vocab) 감시 · vocab.html/study-lab index 캐시 버스터", () => {
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(/activeSession/.test(a) && /normalizeActiveSession/.test(a) && /mergeActiveSession/.test(a), "sync.js activeSession core");
  assert.ok(/\[\[K\.sci, "science"\], \[K\.kor, "korean"\], \[K\.vocab, "vocab"\]\]/.test(a), "pollOnce watches K.vocab (activeSession inside)");
  const en = fs.readFileSync(path.join(__dirname, "..", "..", "english", "sync.js"), "utf8");
  const core = (t) => t.slice(t.indexOf("var CFG = {"));
  assert.strictEqual(core(a), core(en), "english/study-lab sync.js Core identical");
  const slIdx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(/sync\.js\?v=20261223-geom/.test(slIdx), "study-lab index.html sync.js cache buster");
  const vh = fs.readFileSync(path.join(__dirname, "..", "..", "english", "vocab.html"), "utf8");
  assert.ok(/vocab\.js\?v=[\w-]+/.test(vh) && /vocab\.css\?v=[\w-]+/.test(vh) && /sync\.js\?v=20261223-geom/.test(vh), "english vocab.html cache busters");
});

/* ── 2026-12-21: 여분 중복 소모 인식 병합(dupSeq) — 교환 차감이 옛 dup 최댓값으로 되살아나던 버그 ── */
test("poca dupSeq: 교환 차감(−4)이 다른 기기의 옛 dup 최댓값으로 되살아나지 않는다", () => {
  const before = {
    v: 2, pieces: { soobin: 4, taehyun: 4 },
    dup: { beomgyu: 3, s2_beomgyu: 2, s2_taehyun: 2 },
    special: {}, awardedQuestions: {}, history: []
  };
  /* 로컬에서 연준 S1 교환: dup 많은 순(범규3 → s2_범규 2 중 1) 차감, dupSeq +1 */
  const after = {
    v: 2, pieces: { soobin: 4, taehyun: 4, yeonjun: 1 },
    dup: { beomgyu: 0, s2_beomgyu: 1, s2_taehyun: 2 },
    dupSeq: { beomgyu: 1, s2_beomgyu: 1, s2_taehyun: 0 },
    special: {}, awardedQuestions: {}, history: [{ type: "exchange", card: "yeonjun", at: 10 }]
  };
  const m1 = Core.mergePoca(after, before);
  assert.strictEqual(m1.dup.beomgyu, 0, "로컬 차감 우선(범규 0)");
  assert.strictEqual(m1.dup.s2_beomgyu, 1, "로컬 차감 우선(s2_범규 1)");
  assert.strictEqual(m1.dup.s2_taehyun, 2, "변경 없는 카드는 그대로");
  assert.strictEqual(m1.dupSeq.beomgyu, 1);
  assert.strictEqual(m1.dupSeq.s2_beomgyu, 1);
  const m2 = Core.mergePoca(before, after);
  assert.deepStrictEqual(m2.dup, m1.dup, "인자 순서와 무관하게 같은 결과(교환 차감 유지)");
  assert.strictEqual(Core.mergePoca(after, Core.normalizePoca(before)).dup.beomgyu, 0, "legacy 정규화 경유도 유지");
});

test("poca dupSeq: 새 적립(+1)은 더 높은 번호로 이전 차감 위에 반영되고, 옛 같은 번호 충돌은 최댓값", () => {
  /* 다른 기기에서 같은 카드에 있던 상태: seq 1 dup 0 → 적립 1개로 seq 2 dup 1 */
  const stale = { v: 2, pieces: {}, dup: { beomgyu: 0 }, dupSeq: { beomgyu: 1 }, special: {}, awardedQuestions: {}, history: [] };
  const granted = { v: 2, pieces: {}, dup: { beomgyu: 1 }, dupSeq: { beomgyu: 2 }, special: {}, awardedQuestions: {}, history: [{ code: "KR117", card: "beomgyu", duplicate: true, dup: 1, at: 20 }] };
  const m = Core.mergePoca(stale, granted);
  assert.strictEqual(m.dup.beomgyu, 1, "높은 번호의 적립이 이전 차감 위에 남는다");
  assert.strictEqual(m.dupSeq.beomgyu, 2);
  /* 같은 번호(둘 다 0 = 옛 데이터)는 최댓값 — 적립을 잃지 않는다 */
  const a = { v: 2, pieces: {}, dup: { taehyun: 2 }, special: {}, awardedQuestions: {}, history: [] };
  const b = { v: 2, pieces: {}, dup: { taehyun: 4 }, special: {}, awardedQuestions: {}, history: [] };
  assert.strictEqual(Core.mergePoca(a, b).dup.taehyun, 4, "legacy(seq 0)끼리는 최댓값");
  /* 같은 번호(동시 적립)도 최댓값 */
  const c = { v: 2, pieces: {}, dup: { taehyun: 1 }, dupSeq: { taehyun: 3 }, special: {}, awardedQuestions: {}, history: [] };
  const d = { v: 2, pieces: {}, dup: { taehyun: 2 }, dupSeq: { taehyun: 3 }, special: {}, awardedQuestions: {}, history: [] };
  assert.strictEqual(Core.mergePoca(c, d).dup.taehyun, 2, "같은 seq 충돌은 최댓값");
  assert.strictEqual(Core.mergePoca(c, d).dupSeq.taehyun, 3);
});

test("poca dupSeq: normalizePoca 가 옛 데이터에 dupSeq 0 을 채우고, mergeDocs 왕복에도 유지", () => {
  const legacy = { v: 2, pieces: { soobin: 4 }, dup: { soobin: 3 }, special: {}, awardedQuestions: {}, history: [] };
  const n = Core.normalizePoca(legacy);
  assert.strictEqual(n.dupSeq.soobin, 0);
  assert.strictEqual(n.dup.soobin, 3);
  const local = { poca: { v: 2, pieces: { soobin: 4, s2_yeonjun: 4 }, dup: { soobin: 0, s2_yeonjun: 0 }, dupSeq: { soobin: 2, s2_yeonjun: 1 }, special: {}, awardedQuestions: {}, history: [] }, ts: { science: 0, korean: 0, vocab: 0 } };
  const remote = Core.emptyDoc();
  remote.poca = legacy;
  const merged = Core.mergeDocs(local, remote, "2026-12-21T10:20:00.000Z");
  assert.strictEqual(merged.poca.dup.soobin, 0, "교환으로 0 된 dup 유지");
  assert.strictEqual(merged.poca.dupSeq.soobin, 2);
  const again = Core.mergeDocs({ poca: merged.poca, ts: { science: 0, korean: 0, vocab: 0 } }, Core.normalizeDoc(merged), "2026-12-21T10:20:01.000Z");
  assert.strictEqual(Core.stableStringify(again.poca), Core.stableStringify(merged.poca), "재병합 멱등");
});

test("poca rev: 롤백 세대(rev 높은 쪽)가 정본 — 부푼 옛 기기 조각·dup·history 가 정리본을 덮지 않는다", () => {
  /* 2026-12-21 복구 시나리오: 옛 기기(rev 0)에 무자격 교환으로 부푼 pieces 4·dup 7, 정리본(rev 1)은 pieces 2·dup 1·history 1건 */
  const stale = { v: 2, pieces: { soobin: 4, s2_soobin: 4 }, dup: { soobin: 3, s2_soobin: 2 }, special: {}, awardedQuestions: { KR101: { at: 1 }, KR102: { at: 2 } }, history: [{ code: "KR101", at: 1 }, { type: "exchange", card: "s2_soobin", at: 9 }] };
  const fixed = { v: 2, rev: 1, pieces: { soobin: 2, s2_soobin: 2 }, dup: { soobin: 0, s2_soobin: 1 }, dupSeq: { soobin: 3, s2_soobin: 1 }, special: {}, awardedQuestions: { KR101: { at: 1 }, KR102: { at: 2 }, KR103: { at: 3 } }, history: [{ code: "KR102", at: 2 }] };
  const m = Core.mergePoca(stale, fixed);
  assert.strictEqual(m.rev, 1, "rev 높은 쪽");
  assert.strictEqual(m.pieces.soobin, 2, "부푼 pieces 되살아남 없음");
  assert.strictEqual(m.pieces.s2_soobin, 2);
  assert.strictEqual(m.dup.soobin, 0);
  assert.strictEqual(m.dup.s2_soobin, 1);
  assert.strictEqual(m.dupSeq.soobin, 3);
  assert.strictEqual(m.history.length, 1, "history 는 정본(정리본)만");
  assert.ok(m.awardedQuestions.KR103 && m.awardedQuestions.KR101, "awardedQuestions 는 합집합(재지급 방지)");
  assert.deepStrictEqual(Core.mergePoca(fixed, stale).pieces, m.pieces, "인자 순서 무관");
  /* 같은 rev 면 기존대로 최댓값·dupSeq 병합 */
  const a = { v: 2, rev: 1, pieces: { soobin: 1 }, dup: {}, dupSeq: {}, special: {}, awardedQuestions: {}, history: [] };
  const b = { v: 2, rev: 1, pieces: { soobin: 2 }, dup: {}, dupSeq: {}, special: {}, awardedQuestions: {}, history: [] };
  assert.strictEqual(Core.mergePoca(a, b).pieces.soobin, 2, "같은 rev 면 조각 최댓값");
});


/* ── 2026-12-21: 다시 풀기 · 핵심 표시 취소 tombstone — 삭제·취소가 동기화 합집합으로 되살아나던 버그 ── */
test("study_lab 다시 풀기(science): 로컬 리셋(tombstone) + 구 원격 답안·힌트·해설 → 되살아나지 않는다", () => {
  const T2 = 2000;
  const local = { answers: {}, hints: {}, explains: {}, answerAt: { SC101: T2 }, hintAt: { SC101: T2 }, explainAt: { SC101: T2 } };
  const remote = { answers: { SC101: 3, SC102: 1 }, hints: { SC101: true }, explains: { SC101: true } };
  for (const [a, b, lt, rt] of [[local, remote, 100, 50], [local, remote, 50, 100]]) {
    const m = Core.mergeSci(a, b, lt, rt);
    assert.strictEqual(m.answers.SC101, undefined, "다시 푼 SC101 답안 부활 없음");
    assert.strictEqual(m.hints.SC101, undefined, "힌트 부활 없음");
    assert.strictEqual(m.explains.SC101, undefined, "해설 부활 없음");
    assert.strictEqual(m.answers.SC102, 1, "다른 문항 원격 답안은 유지");
    assert.strictEqual(m.answerAt.SC101, T2, "tombstone 시각 유지");
    assert.strictEqual(m.hintAt.SC101, T2);
    assert.strictEqual(m.explainAt.SC101, T2);
  }
  /* mergeDocs 왕복: 로컬 리셋 + 옛 원격 문서 → 병합 결과에도 SC101 없음 · 재병합 멱등 · dataOfDoc 에 tombstone 유지 */
  const remoteDoc = Core.emptyDoc();
  remoteDoc.study_lab.science = { answers: { SC101: 3, SC102: 1 }, hints: { SC101: true }, explains: { SC101: true } };
  remoteDoc.study_lab.updated_at.science = 50;
  const merged = Core.mergeDocs({ sci: local, ts: { science: 100, korean: 0, vocab: 0 } }, remoteDoc, "2026-12-21T12:00:00.000Z");
  assert.strictEqual(merged.study_lab.science.answers.SC101, undefined);
  assert.strictEqual(merged.study_lab.science.hints.SC101, undefined);
  assert.strictEqual(merged.study_lab.science.answers.SC102, 1);
  assert.strictEqual(merged.study_lab.science.answerAt.SC101, T2);
  const again = Core.mergeDocs({ sci: merged.study_lab.science, ts: { science: 100, korean: 0, vocab: 0 } }, Core.normalizeDoc(merged), "2026-12-21T12:00:01.000Z");
  assert.strictEqual(Core.stableStringify(again.study_lab.science), Core.stableStringify(merged.study_lab.science), "재병합 멱등");
});

test("study_lab 다시 풀기 후 새 답안: 리셋 시각보다 새 답안(T3)은 유지 — tombstone 원격 · 옛 원격 모두에 이긴다", () => {
  const T2 = 2000, T3 = 3000;
  const resetDoc = { answers: {}, hints: {}, explains: {}, answerAt: { SC101: T2 }, hintAt: { SC101: T2 }, explainAt: { SC101: T2 } };
  const answered = { answers: { SC101: 1 }, hints: {}, explains: {}, answerAt: { SC101: T3 }, hintAt: { SC101: T2 }, explainAt: { SC101: T3 } };
  const m1 = Core.mergeSci(answered, resetDoc, 3000, 2000);
  assert.strictEqual(m1.answers.SC101, 1, "tombstone(T2) 위에 새 답안(T3)");
  const legacyOld = { answers: { SC101: 3 }, hints: { SC101: true }, explains: {} };
  const m2 = Core.mergeSci(answered, legacyOld, 3000, 0);
  assert.strictEqual(m2.answers.SC101, 1, "옛 원격 답안(3)을 새 답안(1)이 덮는다");
  assert.strictEqual(m2.hints.SC101, undefined, "리셋된 힌트는 옛 원격에서 안 온다");
  assert.strictEqual(Core.mergeSci(answered, legacyOld, 0, 999999).answers.SC101, 1, "원격 updatedAt 이 커도 문항 타임스탬프가 우선");
});

test("study_lab 다시 풀기(korean): choice·서술형·채점 리셋 tombstone 이 옛 원격을 이긴다 (시즌 1·2)", () => {
  const T2 = 5000;
  const local = {
    choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {},
    choiceAt: { KR101: T2, KR201: T2 }, hintAt: { KR101: T2, KR201: T2 }, explainAt: { KR101: T2, KR201: T2 },
    essayAt: { KR104: T2, KR204: T2 }, gradeAt: { KR104: T2, KR204: T2 }
  };
  const remote = {
    choice: { KR101: 3, KR102: 0, KR201: 2 }, hints: { KR101: true, KR201: true }, explains: { KR101: true, KR201: true },
    essays: { KR104: "옛 답안", KR204: "시즌2 옛 답안" },
    grades: { KR104: { source: "ai", score: 0.5, ts: 100 }, KR204: { source: "ai", score: 1, ts: 100 } }
  };
  for (const [lt, rt] of [[100, 50], [50, 100]]) {
    const m = Core.mergeKor(local, remote, lt, rt);
    assert.strictEqual(m.choice.KR101, undefined, "시즌1 다시 푼 객관식 부활 없음");
    assert.strictEqual(m.choice.KR201, undefined, "시즌2 다시 푼 객관식 부활 없음");
    assert.strictEqual(m.choice.KR102, 0, "다른 문항 유지");
    assert.strictEqual(m.hints.KR101, undefined); assert.strictEqual(m.hints.KR201, undefined);
    assert.strictEqual(m.explains.KR101, undefined); assert.strictEqual(m.explains.KR201, undefined);
    assert.strictEqual(m.essays.KR104, undefined, "시즌1 서술형 답안 부활 없음");
    assert.strictEqual(m.essays.KR204, undefined, "시즌2 서술형 답안 부활 없음");
    assert.strictEqual(m.grades.KR104, undefined, "시즌1 채점 부활 없음");
    assert.strictEqual(m.grades.KR204, undefined, "시즌2 채점 부활 없음");
    assert.strictEqual(m.choiceAt.KR101, T2); assert.strictEqual(m.essayAt.KR204, T2); assert.strictEqual(m.gradeAt.KR104, T2);
  }
  /* 리셋 후 새 서술형 답안(T3) + 새 채점(T4) → 유지 */
  const T3 = 6000, T4 = 7000;
  const again = Object.assign({}, local, {
    essays: { KR104: "새 답안" }, grades: { KR104: { source: "self", score: 1, met: [true, true, true] } },
    essayAt: { KR104: T3, KR204: T2 }, gradeAt: { KR104: T4, KR204: T2 }
  });
  const m2 = Core.mergeKor(again, Core.normalizeKor(remote), 6000, 100);
  assert.strictEqual(m2.essays.KR104, "새 답안");
  assert.strictEqual(m2.grades.KR104.score, 1);
  assert.strictEqual(m2.essays.KR204, undefined);
  /* mergeDocs 왕복에서 memoAt·highlightAt·각 At 맵 보존 */
  const merged = Core.mergeDocs({ kor: local, ts: { science: 0, korean: 100, vocab: 0 } }, Core.emptyDoc(), "2026-12-21T12:10:00.000Z");
  assert.strictEqual(merged.study_lab.korean.choiceAt.KR101, T2);
  assert.ok("memoAt" in merged.study_lab.korean && "highlightAt" in merged.study_lab.korean && "gradeAt" in merged.study_lab.korean);
  const round = Core.dataOfDoc(Core.normalizeDoc(merged));
  assert.strictEqual(Core.stableStringify(round.study_lab), Core.stableStringify(Core.dataOfDoc(merged).study_lab));
});

test("study_lab 힌트·해설 숨기기(off): tombstone — 옛 원격 true 가 되살아나지 않는다", () => {
  const T2 = 2000;
  const sciLocal = { answers: {}, hints: {}, explains: {}, answerAt: {}, hintAt: { SC101: T2 }, explainAt: { SC102: T2 } };
  const sciRemote = { answers: {}, hints: { SC101: true, SC103: true }, explains: { SC102: true } };
  const ms = Core.mergeSci(sciLocal, sciRemote, 100, 200);
  assert.strictEqual(ms.hints.SC101, undefined, "숨긴 힌트 부활 없음");
  assert.strictEqual(ms.explains.SC102, undefined, "접은 해설 부활 없음");
  assert.strictEqual(ms.hints.SC103, true, "다른 문항 힌트는 유지");
  const korLocal = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {}, choiceAt: {}, hintAt: { KR105: T2 }, explainAt: { KR105: T2 }, essayAt: {}, gradeAt: {} };
  const korRemote = { choice: {}, hints: { KR105: true }, explains: { KR105: true }, essays: {}, grades: {}, memos: {}, highlights: {} };
  const mk = Core.mergeKor(korLocal, korRemote, 100, 200);
  assert.strictEqual(mk.hints.KR105, undefined); assert.strictEqual(mk.explains.KR105, undefined);
  /* 다시 켜기(T3)는 tombstone 보다 새 시각이라 유지 */
  const korOn = Object.assign({}, korLocal, { hints: { KR105: true }, hintAt: { KR105: 3000 } });
  assert.strictEqual(Core.mergeKor(korOn, Core.normalizeKor(korRemote), 3000, 0).hints.KR105, true);
});

test("study_lab 핵심 표시(highlights): ON → 취소(OFF) tombstone — 구 서버 ON 이 되살아나지 않는다 · 다른 문단 ON 유지", () => {
  const T2 = 2000;
  const local = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {}, highlightAt: { "KR7:0": T2 } };
  const remote = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: { KR7: [0, 2] } };
  for (const [lt, rt] of [[100, 50], [50, 100]]) {
    const m = Core.mergeKor(local, remote, lt, rt);
    assert.deepStrictEqual(m.highlights.KR7, [2], "취소한 문단 0 은 OFF · 다른 문단 2 는 옛 원격에서 유지");
    assert.strictEqual(m.highlightAt["KR7:0"], T2, "OFF tombstone 유지");
    assert.strictEqual(m.highlightAt["KR7:2"], undefined, "옛 데이터 문단 2 는 타임스탬프 없음");
  }
  /* 로컬이 2개 다 켰다가 하나 취소: {0,2} → {2} */
  const local2 = Object.assign({}, local, { highlights: { KR7: [2] }, highlightAt: { "KR7:0": T2, "KR7:2": T2 } });
  const m2 = Core.mergeKor(local2, Core.normalizeKor(remote), 100, 999999);
  assert.deepStrictEqual(m2.highlights.KR7, [2]);
  /* 취소 뒤 다시 켜기(T3 > T2) → ON 유지 · mergeDocs 왕복 */
  const on = Object.assign({}, local, { highlights: { KR7: [0] }, highlightAt: { "KR7:0": 3000 } });
  const m3 = Core.mergeKor(on, Core.normalizeKor({ highlights: { KR7: [] }, highlightAt: { "KR7:0": T2 } }), 3000, 2000);
  assert.deepStrictEqual(m3.highlights.KR7, [0], "다시 켠 핵심 표시 유지");
  const merged = Core.mergeDocs({ kor: local, ts: { science: 0, korean: 100, vocab: 0 } }, Core.emptyDoc(), "2026-12-21T12:20:00.000Z");
  assert.strictEqual(merged.study_lab.korean.highlights.KR7, undefined);
  assert.strictEqual(merged.study_lab.korean.highlightAt["KR7:0"], T2);
  const again = Core.mergeDocs({ kor: merged.study_lab.korean, ts: { science: 0, korean: 100, vocab: 0 } }, Core.normalizeDoc(merged), "2026-12-21T12:20:01.000Z");
  assert.strictEqual(Core.stableStringify(again.study_lab.korean), Core.stableStringify(merged.study_lab.korean), "재병합 멱등");
});

test("study_lab 메모(memos): 지운 메모(빈 문자열) tombstone — 옛 원격 메모가 되살아나지 않는다", () => {
  const T2 = 2000;
  const local = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, highlights: {}, memos: {}, memoAt: { "KR1:0": T2 } };
  const remote = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, highlights: {}, memos: { KR1: { 0: "옛 메모", 1: "남긴 메모" } } };
  for (const [lt, rt] of [[100, 50], [50, 100]]) {
    const m = Core.mergeKor(local, remote, lt, rt);
    assert.strictEqual(m.memos.KR1 && m.memos.KR1["0"], undefined, "지운 메모 부활 없음");
    assert.strictEqual(m.memos.KR1["1"], "남긴 메모", "다른 문단 메모 유지");
    assert.strictEqual(m.memoAt["KR1:0"], T2);
  }
  const edited = Object.assign({}, local, { memos: { KR1: { 0: "새 메모" } }, memoAt: { "KR1:0": 3000 } });
  const m2 = Core.mergeKor(edited, Core.normalizeKor(remote), 3000, 999999);
  assert.strictEqual(m2.memos.KR1["0"], "새 메모", "지운 뒤 새로 쓴 메모가 이긴다");
  assert.strictEqual(m2.memos.KR1["1"], "남긴 메모");
});

test("mergeDocs 통합: 구 서버 문서(옛 답안·핵심 표시 ON·별표 ON)를 강제 pull 해도 로컬 리셋/취소가 유지되고 병합이 멱등", () => {
  const T = 1700000000000;
  const local = {
    sci: { answers: { SC102: 1 }, hints: {}, explains: {}, answerAt: { SC101: T, SC102: T }, hintAt: { SC101: T }, explainAt: {} },
    kor: {
      choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {},
      choiceAt: { KR101: T }, hintAt: {}, explainAt: {}, essayAt: {}, gradeAt: {}, memoAt: {}, highlightAt: { "KR7:0": T }
    },
    stars: { v: 1, resetAt: 0, updatedAt: T, marks: { "d1-01": { v: 0, t: T } } },
    poca: { v: 2, rev: 1, pieces: {}, dup: {}, dupSeq: {}, special: {}, awardedQuestions: { SC101: { at: 1 }, KR101: { at: 1 } }, history: [] },
    time: { v: 1, total_seconds: 10, bucket_seconds: 10, reset_seq: 0, spent_seq: 0, last_active: 1, updated_at: T },
    ts: { science: T, korean: T, vocab: 0 }
  };
  const remote = Core.emptyDoc();
  remote.study_lab.science = { answers: { SC101: 3, SC102: 4 }, hints: { SC101: true }, explains: {} };
  remote.study_lab.korean = {
    choice: { KR101: 3 }, hints: { KR101: true }, explains: {}, essays: {}, grades: {}, memos: {},
    highlights: { KR7: [0, 1] }
  };
  remote.study_lab.updated_at = { science: 1, korean: 1 };
  remote.listStars = { v: 1, resetAt: 0, updatedAt: 100, marks: { "d1-01": { v: 1, t: 100 } } };
  const merged = Core.mergeDocs(local, remote, "2026-12-21T12:30:00.000Z");
  assert.strictEqual(merged.study_lab.science.answers.SC101, undefined, "구 서버 SC101 답안이 되살아나지 않음");
  assert.strictEqual(merged.study_lab.science.answers.SC102, 1, "로컬 새 답안(SC102=1) 유지");
  assert.strictEqual(merged.study_lab.korean.choice.KR101, undefined, "구 서버 KR101 답안 부활 없음");
  assert.deepStrictEqual(merged.study_lab.korean.highlights.KR7, [1], "핵심 표시 0 은 OFF 유지 · 1 은 ON 유지");
  assert.strictEqual(Core.starsActiveIds(merged.listStars)["d1-01"], undefined, "별표 OFF 유지(별표 tombstone)");
  assert.ok(merged.poca.awardedQuestions.SC101 && merged.poca.awardedQuestions.KR101, "포카 awardedQuestions 합집합 유지(재지급 방지)");
  const again = Core.mergeDocs(local, merged, "2026-12-21T12:30:01.000Z");
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(again)), Core.stableStringify(Core.dataOfDoc(merged)), "idempotent");
  /* normalizeSci/Kor/emptyDoc 이 새 맵을 담는다 */
  assert.ok("highlightAt" in Core.emptyDoc().study_lab.korean && "memoAt" in Core.emptyDoc().study_lab.korean && "answerAt" in Core.emptyDoc().study_lab.science);
});


test("study_lab 전 문항(과학 50 · 국어 객관식 36 · 서술형 12): 개별 다시 풀기 tombstone 이 옛 서버 답안·채점을 이긴다", () => {
  const sciData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "study-science.json"), "utf8"));
  const korData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "study-korean.json"), "utf8"));
  const T = 1700000000000;
  const sciCodes = sciData.questions.map((q) => q.code);
  assert.strictEqual(sciCodes.length, 50, "과학 50문항 (SC101~SC130 + 취약 보강 SC201~SC220)");
  const sciRemote = { answers: {}, hints: {}, explains: {} };
  sciCodes.forEach((c, i) => { sciRemote.answers[c] = i % 5; sciRemote.hints[c] = true; sciRemote.explains[c] = true; });
  sciCodes.forEach((c, i) => {
    const local = { answers: {}, hints: {}, explains: {}, answerAt: { [c]: T + i }, hintAt: { [c]: T + i }, explainAt: { [c]: T + i } };
    const m = Core.mergeSci(local, sciRemote, 1, 999999);
    assert.strictEqual(m.answers[c], undefined, c + " answer tombstone");
    assert.strictEqual(m.hints[c], undefined, c + " hint tombstone");
    assert.strictEqual(m.explains[c], undefined, c + " explain tombstone");
    assert.strictEqual(Object.keys(m.answers).length, 49, c + " 다른 49문항 유지");
  });
  const korQs = korData.questions;
  const choiceCodes = korQs.filter((q) => q.type === "choice").map((q) => q.code);
  const essayCodes = korQs.filter((q) => q.type === "essay").map((q) => q.code).sort();
  assert.strictEqual(choiceCodes.length, 36, "국어 객관식 36문항");
  assert.deepStrictEqual(essayCodes, ["KR104", "KR108", "KR112", "KR116", "KR204", "KR208", "KR212", "KR216", "KR311", "KR312", "KR315", "KR316"], "국어 서술형 12문항(시즌1·2·3)");
  const korRemote = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {} };
  choiceCodes.forEach((c, i) => { korRemote.choice[c] = i % 4; korRemote.hints[c] = true; korRemote.explains[c] = true; });
  essayCodes.forEach((c, i) => {
    korRemote.essays[c] = "옛 답안 " + c;
    korRemote.grades[c] = { source: i % 2 ? "ai" : "self", score: 0.5, ts: 100 };
    korRemote.hints[c] = true;
  });
  choiceCodes.forEach((c) => {
    const local = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {},
      choiceAt: { [c]: T }, hintAt: { [c]: T }, explainAt: { [c]: T }, essayAt: {}, gradeAt: {}, memoAt: {}, highlightAt: {} };
    const m = Core.mergeKor(local, korRemote, 1, 999999);
    assert.strictEqual(m.choice[c], undefined, c + " choice tombstone");
    assert.strictEqual(m.hints[c], undefined, c + " hint tombstone");
    assert.strictEqual(m.explains[c], undefined, c + " explain tombstone");
    assert.strictEqual(Object.keys(m.choice).length, 35, c + " 다른 35문항 유지");
  });
  essayCodes.forEach((c) => {
    const local = { choice: {}, hints: {}, explains: {}, essays: {}, grades: {}, memos: {}, highlights: {},
      choiceAt: {}, hintAt: { [c]: T }, explainAt: {}, essayAt: { [c]: T }, gradeAt: { [c]: T }, memoAt: {}, highlightAt: {} };
    const m = Core.mergeKor(local, korRemote, 1, 999999);
    assert.strictEqual(m.essays[c], undefined, c + " essay tombstone");
    assert.strictEqual(m.grades[c], undefined, c + " grade tombstone");
    assert.strictEqual(m.hints[c], undefined, c + " essay hint tombstone");
    assert.strictEqual(Object.keys(m.essays).length, 11, c + " 다른 11서술형 유지");
    assert.strictEqual(Object.keys(m.grades).length, 11, c + " 다른 11채점 유지");
  });
});

/* ── 2026-12-21: 🔒 어머님 투명 검증 공부 타이머 (무입력 90초 컷 + 진짜 풀이 액션 필수) ── */
function makeStrictTimer(create, opts) {
  opts = opts || {};
  let now = 1000000;
  const store = new Map();
  if (opts.seed) store.set("study_lab_time_v1", JSON.stringify(opts.seed));
  const ctx = { visible: true, study: true, korean: !!opts.korean };
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); }
  };
  const timer = create({
    key: "study_lab_time_v1",
    now: () => now,
    storage,
    isVisible: () => ctx.visible,
    isStudyContext: () => ctx.study,
    isKoreanContext: () => ctx.korean
  });
  return {
    timer, ctx, store,
    advance(ms, step) {
      step = step || 5000;
      let left = ms;
      while (left > 0) {
        const d = Math.min(step, left);
        now += d; left -= d;
        timer.tick();
      }
    },
    touch() { timer.markActive(); }
  };
}
function loadEngVocabCore() {
  const p = path.join(__dirname, "..", "..", "english", "vocab.js");
  if (!fs.existsSync(p)) return null;
  try { return require(p); } catch (e) { return null; }
}

test("strict timer 상수: 무입력 90초 컷 · 버퍼 상한 180/240초 · proof v2 (study-lab·english 동일)", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  assert.strictEqual(R.STRICT_TIMER_CONSTANTS.IDLE_CAP_MS, 90 * 1000, "90s idle cap");
  assert.strictEqual(R.STRICT_TIMER_CONSTANTS.IDLE_CAP_S, 90);
  assert.strictEqual(R.STRICT_TIMER_CONSTANTS.PENDING_CAP_MS, 180 * 1000, "180s default cap");
  assert.strictEqual(R.STRICT_TIMER_CONSTANTS.PENDING_CAP_KOREAN_MS, 240 * 1000, "240s Korean cap");
  assert.strictEqual(R.STRICT_TIMER_CONSTANTS.PROOF_VERSION, 2);
  const V = loadEngVocabCore();
  if (V && V.StrictTimer) {
    assert.deepStrictEqual(V.StrictTimer.constants, R.STRICT_TIMER_CONSTANTS, "english/study-lab strict timer constants identical");
  }
});

test("strict timer ①: 화면만 켜고 90초 방치 → 확정 0초 · 90초 초과 무입력 버퍼 폐기 기록", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  const t = makeStrictTimer(R.createStrictTimerCore, {});
  t.touch();
  t.advance(90 * 1000, 5000);
  let s = t.timer.getState();
  assert.strictEqual(s.total_seconds, 0, "90초 방치 → 0초");
  assert.strictEqual(s.bucket_seconds, 0);
  assert.strictEqual(s.proof.sci_actions + s.proof.kor_actions + s.proof.vocab_actions, 0);
  t.advance(15 * 1000, 5000);
  s = t.timer.getState();
  assert.strictEqual(s.total_seconds, 0, "90초 넘게 무입력이어도 0초");
  assert.ok(s.proof.discarded_seconds >= 90, "무입력 방치 90초 폐기 기록 (" + s.proof.discarded_seconds + "s)");
  assert.ok(s.proof.discarded_events >= 1);
});

test("strict timer ②: 50초마다 단순 터치 5회 반복 후 풀이 액션 0 → 확정 0초 & discarded_seconds 증가", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  const t = makeStrictTimer(R.createStrictTimerCore, {});
  t.touch();
  for (let i = 0; i < 5; i++) { t.advance(50 * 1000, 5000); t.touch(); }
  const s = t.timer.getState();
  assert.strictEqual(s.total_seconds, 0, "단순 터치 반복만으로는 0초");
  assert.strictEqual(s.bucket_seconds, 0);
  assert.ok(s.proof.discarded_seconds >= 60, "상한 초과 방치 폐기 기록 (" + s.proof.discarded_seconds + "s)");
  assert.ok(s.proof.discarded_events >= 1);
  assert.strictEqual(s.proof.sci_actions + s.proof.kor_actions + s.proof.vocab_actions, 0);
});

test("strict timer ③: 60초 고민 후 과학·국어·함보카 액션 → 60초 확정 적립 & 액션 카운터 +1", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  for (const [kind, ckey] of [["sci", "sci_actions"], ["kor", "kor_actions"], ["vocab", "vocab_actions"]]) {
    const t = makeStrictTimer(R.createStrictTimerCore, {});
    t.touch();
    t.advance(60 * 1000, 5000);
    assert.strictEqual(t.timer.getState().total_seconds, 0, "액션 전 확정 0초 (" + kind + ")");
    t.timer.noteStudyAction(kind, { type: "answer" });
    const s = t.timer.getState();
    assert.strictEqual(s.total_seconds, 60, kind + " 액션 → 60초 확정");
    assert.strictEqual(s.bucket_seconds, 60);
    assert.strictEqual(s.proof[ckey], 1, ckey + " +1");
    assert.ok(s.proof.last_action_at > 0);
  }
});

test("strict timer ④: 500초 방치 후 답안 선택 → 기본 상한 180초 · 국어 240초만 인정하고 초과분 폐기", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  for (const [korean, cap] of [[false, 180], [true, 240]]) {
    const t = makeStrictTimer(R.createStrictTimerCore, { korean });
    t.touch();
    for (let i = 0; i < 10; i++) { t.advance(50 * 1000, 5000); t.touch(); }
    assert.strictEqual(t.timer.getState().total_seconds, 0, "액션 전 0초");
    t.timer.noteStudyAction("sci", { type: "answer" });
    const s = t.timer.getState();
    assert.strictEqual(s.total_seconds, cap, (korean ? "국어" : "기본") + " 상한 " + cap + "초만 인정");
    assert.ok(s.proof.discarded_seconds >= (500 - cap) - 5, "초과 " + (500 - cap) + "초 폐기 기록 (" + s.proof.discarded_seconds + "s)");
    assert.strictEqual(s.proof.sci_actions, 1);
  }
});

test("strict timer: 숨김·이탈 시 미확정 버퍼 전량 폐기 · legacy(proof 없음) 호환 · count:false 버퍼 커밋", () => {
  const R = require(path.join(__dirname, "..", "reward.js"));
  const t = makeStrictTimer(R.createStrictTimerCore, {});
  t.touch();
  t.advance(40 * 1000, 5000);
  t.timer.onHide();
  let s = t.timer.getState();
  assert.strictEqual(s.total_seconds, 0, "숨김 시 확정 0초");
  assert.ok(s.proof.discarded_seconds >= 35, "숨김 시 버퍼 폐기");
  /* 다시 보이면(숨김 중 시간은 적립 X) 터치 후 30초 고민 → count:false 로 버퍼만 커밋 */
  t.timer.resume();
  t.touch();
  t.advance(30 * 1000, 5000);
  t.timer.noteStudyAction("kor", { type: "essay", count: false });
  s = t.timer.getState();
  assert.strictEqual(s.total_seconds, 30, "count:false 도 시간은 확정");
  assert.strictEqual(s.proof.kor_actions, 0, "count:false 는 액션 카운터 증가 없음");
  /* legacy 데이터(proof 없음) → 0 기본값으로 호환 + 기존 시간 보존 */
  const legacy = { v: 1, total_seconds: 600, bucket_seconds: 600, reset_seq: 0, spent_seq: 0, last_active: 900000, updated_at: 900000 };
  const tl = makeStrictTimer(R.createStrictTimerCore, { seed: legacy });
  const sl = tl.timer.getState();
  assert.strictEqual(sl.total_seconds, 600, "legacy total 보존");
  assert.deepStrictEqual(sl.proof, { sci_actions: 0, kor_actions: 0, vocab_actions: 0, discarded_seconds: 0, discarded_events: 0, last_action_at: 0, idle_cap_s: 90, version: 2 });
});

test("strict timer (english VocabCore.StrictTimer): 같은 코어로 90초 컷·터치 0초·60초 확정·180초 상한 동작", () => {
  const V = loadEngVocabCore();
  if (!V || !V.StrictTimer) return; /* english 클론이 없는 환경(예: study-lab Pages)에서는 생략 */
  const create = V.StrictTimer.create;
  const t1 = makeStrictTimer(create, {});
  t1.touch(); t1.advance(90 * 1000, 5000);
  assert.strictEqual(t1.timer.getState().total_seconds, 0, "90초 방치 0초");
  t1.advance(10 * 1000, 5000);
  assert.ok(t1.timer.getState().proof.discarded_seconds >= 90);
  const t2 = makeStrictTimer(create, {});
  t2.touch();
  for (let i = 0; i < 5; i++) { t2.advance(50 * 1000, 5000); t2.touch(); }
  assert.strictEqual(t2.timer.getState().total_seconds, 0, "단순 터치 0초");
  assert.ok(t2.timer.getState().proof.discarded_seconds >= 60);
  const t3 = makeStrictTimer(create, {});
  t3.touch(); t3.advance(60 * 1000, 5000);
  t3.timer.noteStudyAction("vocab", { type: "flash" });
  assert.strictEqual(t3.timer.getState().total_seconds, 60);
  assert.strictEqual(t3.timer.getState().proof.vocab_actions, 1);
  const t4 = makeStrictTimer(create, {});
  t4.touch();
  for (let i = 0; i < 10; i++) { t4.advance(50 * 1000, 5000); t4.touch(); }
  t4.timer.noteStudyAction("vocab", { type: "exam" });
  assert.strictEqual(t4.timer.getState().total_seconds, 180, "영어 기본 상한 180초");
  assert.ok(t4.timer.getState().proof.discarded_seconds >= 315);
  assert.strictEqual(t4.timer.getState().proof.vocab_actions, 1);
});

test("time proof: mergeTime 각 카운터 Math.max · legacy(proof 없음) 호환 · round-trip", () => {
  const legacy = { v: 1, total_seconds: 100, bucket_seconds: 100, reset_seq: 0, spent_seq: 0, last_active: 10, updated_at: 20 };
  const n = Core.normalizeTime(legacy);
  assert.deepStrictEqual(n.proof, { sci_actions: 0, kor_actions: 0, vocab_actions: 0, discarded_seconds: 0, discarded_events: 0, last_action_at: 0, idle_cap_s: 90, version: 2 });
  const a = Object.assign({}, legacy, { total_seconds: 800, proof: { sci_actions: 3, kor_actions: 1, vocab_actions: 5, discarded_seconds: 20, discarded_events: 2, last_action_at: 500, idle_cap_s: 90, version: 2 } });
  const b = Object.assign({}, legacy, { total_seconds: 900, proof: { sci_actions: 1, kor_actions: 4, vocab_actions: 2, discarded_seconds: 35, discarded_events: 1, last_action_at: 700, idle_cap_s: 90, version: 2 } });
  const m1 = Core.mergeTime(a, b), m2 = Core.mergeTime(b, a);
  assert.deepStrictEqual(m1.proof, { sci_actions: 3, kor_actions: 4, vocab_actions: 5, discarded_seconds: 35, discarded_events: 2, last_action_at: 700, idle_cap_s: 90, version: 2 });
  assert.deepStrictEqual(m2.proof, m1.proof, "proof merge commutative");
  assert.strictEqual(m1.total_seconds, 900, "total max 유지");
  assert.strictEqual(m1.bucket_seconds, 100);
  const ml = Core.mergeTime(legacy, b);
  assert.strictEqual(ml.proof.kor_actions, 4, "legacy 쪽 proof 없어도 다른 쪽 proof 유지");
  assert.strictEqual(ml.proof.sci_actions, 1);
  assert.strictEqual(ml.proof.version, 2);
  assert.strictEqual(ml.proof.idle_cap_s, 90);
  const remoteDoc = Object.assign(Core.emptyDoc(), { time: b });
  const doc = Core.mergeDocs({ time: a }, remoteDoc, "2026-12-21T15:00:00.000Z");
  assert.strictEqual(doc.time.proof.vocab_actions, 5);
  assert.strictEqual(doc.time.proof.sci_actions, 3);
  assert.strictEqual(doc.time.proof.kor_actions, 4);
  assert.strictEqual(doc.time.proof.last_action_at, 700);
  const rt = Core.normalizeDoc(Core.dataOfDoc(doc));
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(rt)), Core.stableStringify(Core.dataOfDoc(doc)), "proof round-trip idempotent");
});

test("strict timer 배선: study.js 액션 훅 · reward.js 바인더 요약 · vocab.js 액션 훅 · 캐시 버스터 20261221-stricttimer", () => {
  const sl = path.join(__dirname, "..");
  const en = path.join(__dirname, "..", "..", "english");
  const studyJs = fs.readFileSync(path.join(sl, "study.js"), "utf8");
  const rewardJs = fs.readFileSync(path.join(sl, "reward.js"), "utf8");
  const vocabJs = fs.readFileSync(path.join(en, "vocab.js"), "utf8");
  assert.ok(/noteStudyAction\("sci"/.test(studyJs) && /noteStudyAction\("kor"/.test(studyJs), "study-lab 액션 훅");
  for (const s of ['type: "answer"', 'type: "hint"', 'type: "explain"', 'type: "ai-grade"', 'type: "selfcheck"', 'type: "highlight"', 'noteTextChange("kor", "essay"', 'noteTextChange("kor", "memo"']) {
    assert.ok(studyJs.indexOf(s) >= 0, "study.js 훅 누락: " + s);
  }
  assert.ok(rewardJs.indexOf("IDLE_CAP_MS = 90 * 1000") >= 0 && rewardJs.indexOf("PENDING_CAP_KOREAN_MS = 240 * 1000") >= 0, "reward.js 90/180/240 caps");
  for (const s of ["실제 인정", "푼 문항", "단어 채점", "방치 차단"]) assert.ok(rewardJs.indexOf(s) >= 0, "binder summary: " + s);
  assert.ok(vocabJs.indexOf('TimeReward.noteStudyAction("vocab"') >= 0 && vocabJs.indexOf("IDLE_CAP_MS = 90 * 1000") >= 0 && vocabJs.indexOf("PENDING_CAP_MS = 180 * 1000") >= 0, "vocab.js strict timer");
  assert.ok(vocabJs.indexOf('type: "flash"') >= 0 && vocabJs.indexOf('type: "exam"') >= 0, "vocab exam/flash hooks");
  const slIdx = fs.readFileSync(path.join(sl, "index.html"), "utf8");
  assert.ok(/sync\.js\?v=20261223-geom/.test(slIdx) && /reward\.js\?v=20261225-rewardcenter/.test(slIdx) && /study\.js\?v=20270101-season3/.test(slIdx) && /style\.css\?v=20270101-season3/.test(slIdx), "study-lab cache busters");
  const vh = fs.readFileSync(path.join(en, "vocab.html"), "utf8");
  assert.ok(/vocab\.js\?v=20261221-stricttimer/.test(vh) && /sync\.js\?v=20261223-geom/.test(vh), "english cache busters");
});


/* ── 🀄 漢 독해 한자 (study_lab_hanja_v1) — 알겠음 k · 별표 s 항목별 LWW ── */
test("hanja: normalizeHanja · mergeHanja — 항목별 최신 t · 해제(v:0) tombstone · 합집합 · 멱등", () => {
  const T1 = 1000, T2 = 2000, T3 = 3000;
  const local = {
    v: 1, updatedAt: T2,
    marks: { "氣化": { k: { v: 1, t: T1 }, s: { v: 1, t: T2 } }, "重力": { k: { v: 1, t: T1 } } }
  };
  const remote = {
    v: 1, updatedAt: T2,
    marks: { "氣化": { k: { v: 0, t: T2 }, s: { v: 1, t: T2 } }, "密度": { k: { v: 1, t: T2 } } }
  };
  const m = Core.mergeHanja(local, remote);
  assert.ok(!m.marks["氣化"].k.v, "더 새 해제(t=T2)가 옛 알겠음(t=T1)을 되살리지 않음");
  assert.deepStrictEqual(m.marks["氣化"].s, { v: 1, t: T2 }, "별표 유지(같은 t·켬 우선)");
  assert.ok(m.marks["重力"].k.v && m.marks["密度"].k.v, "한쪽에만 있는 항목 합집합");
  assert.strictEqual(Core.stableStringify(Core.mergeHanja(local, remote)), Core.stableStringify(Core.mergeHanja(remote, local)), "교환법칙");
  assert.strictEqual(Core.stableStringify(Core.mergeHanja(m, m)), Core.stableStringify(m), "멱등");
  const tie = Core.mergeHanja({ marks: { "速率": { k: { v: 0, t: 5 } } } }, { marks: { "速率": { k: { v: 1, t: 5 } } } });
  assert.strictEqual(tie.marks["速率"].k.v, 1, "같은 t 이면 켬(1) 우선");
  const off = Core.mergeHanja(m, { marks: { "重力": { k: { v: 0, t: T3 } } } });
  assert.strictEqual(off.marks["重力"].k.v, 0, "알겠음 해제 tombstone");
  assert.strictEqual(Core.hanjaIsEmpty(null), true);
  assert.strictEqual(Core.hanjaIsEmpty({ v: 1, marks: {}, updatedAt: 0 }), true);
  assert.strictEqual(Core.hanjaIsEmpty({ marks: { "氣化": { k: { v: 1, t: 10 } } }, updatedAt: 10 }), false);
});

test("hanja: mergeDocs 왕복 — hanja 추가가 poca/time/reward/vocab/study_lab/listStars 를 건드리지 않음", () => {
  const remote = Core.emptyDoc();
  remote.reward = { v: 1, seq: 2, receipt: { payload: { seq: 2 }, signature: "sig" }, verified: true, verified_at: 1, fingerprint: "fp" };
  remote.time.total_seconds = 500;
  remote.time.bucket_seconds = 500;
  const before = Core.stableStringify(Object.assign({}, Core.dataOfDoc(remote), { hanja: undefined }));
  const local = { hanja: { v: 1, updatedAt: 900, marks: { "氣化": { k: { v: 1, t: 900 } } } } };
  const merged = Core.mergeDocs(local, remote, "2026-12-23T12:00:00.000Z");
  const after = Core.stableStringify(Object.assign({}, Core.dataOfDoc(merged), { hanja: undefined }));
  assert.strictEqual(after, before, "다른 필드 무손상");
  assert.ok("hanja" in Core.dataOfDoc(merged), "dataOfDoc includes hanja");
  assert.deepStrictEqual(Core.dataOfLocal(local).hanja.marks["氣化"], { k: { v: 1, t: 900 } });
  const round = Core.normalizeDoc(Core.dataOfDoc(merged));
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(round)), Core.stableStringify(Core.dataOfDoc(merged)), "hanja round-trip");
  const persisted = Core.mergeDocs({}, Object.assign(Core.emptyDoc(), { hanja: merged.hanja }), "2026-12-23T12:01:00.000Z");
  assert.strictEqual(persisted.hanja.marks["氣化"].k.v, 1, "원격 pull 만으로도 hanja 유지");
});

test("hanja: study-lab·english sync.js CFG/런타임 배선 · study.js/app.js/index.html 연동", () => {
  assert.strictEqual(Core.CFG.keys.hanja, "study_lab_hanja_v1");
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  for (const needle of ["K.hanja", "Core.hanjaIsEmpty(val)", "Core.hanjaForStorage(doc.hanja)", "mergeHanja(ls.hanja, R.hanja)", "hanja: normalizeHanja(r.hanja)", "hanja: hanjaForStorage(d.hanja)", "hanja: normalizeHanja(l.hanja)"]) {
    assert.ok(a.indexOf(needle) >= 0, "sync.js 누락: " + needle);
  }
  const en = fs.readFileSync(path.join(__dirname, "..", "..", "english", "sync.js"), "utf8");
  assert.strictEqual(a, en, "study-lab·english sync.js 바이트 동일");
  const studyJs = fs.readFileSync(path.join(__dirname, "..", "study.js"), "utf8");
  assert.ok(studyJs.indexOf('const KEY_HANJA = "study_lab_hanja_v1"') >= 0, "study.js KEY_HANJA");
  for (const needle of ['data-st-action="hj-know"', 'data-st-action="hj-star"', 'data-st-action="hj-filter"', 'data-st-action="hj-onlystar"', 'data-study-open="hanja"', 'hjConceptBoxHTML("sci"', 'hjConceptBoxHTML("kor"', 'hjExplainBoxHTML("sciQ"', 'hjExplainBoxHTML("korQ"', 'noteStudyAction(term.subject === "science" ? "sci" : "kor"']) {
    assert.ok(studyJs.indexOf(needle) >= 0, "study.js 누락: " + needle);
  }
  const appJs = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.ok(appJs.indexOf('"study_lab_hanja_v1"') >= 0, "app.js STUDY_SYNC_KEYS 에 hanja 키");
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(/study-hanja\.js\?v=20261223-hanja/.test(idx), "index.html study-hanja.js 로드");
  assert.ok(/study\.js\?v=20270101-season3/.test(idx) && /sync\.js\?v=20261223-geom/.test(idx) && /style\.css\?v=20270101-season3/.test(idx), "20270101-season3 캐시 버스터");
});

test("hanja: study-hanja.js 데이터 — 80단어 · id 유일 · 한자/글자수 일치 · 62문항 refs 유효 · 쓰기/획순 필드 없음", () => {
  const vm = require("vm");
  const fs2 = fs.readFileSync(path.join(__dirname, "..", "study-hanja.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(fs2, sandbox);
  const H = sandbox.window.HANJA_STUDY;
  assert.ok(H && Array.isArray(H.terms), "HANJA_STUDY.terms");
  assert.strictEqual(H.terms.length, 80, "80단어");
  const ids = H.terms.map((t) => t.id);
  assert.strictEqual(new Set(ids).size, ids.length, "id 유일(한자 표기)");
  const cnt = { science: 0, korean: 0, social: 0 };
  for (const t of H.terms) {
    assert.strictEqual(t.id, t.hanja);
    assert.strictEqual(t.chars.length, Array.from(t.hanja).length, "글자 수 = 한자 길이: " + t.id);
    assert.strictEqual(t.chars.map((c) => c[0]).join(""), t.hanja, "한자 조립: " + t.id);
    assert.ok(t.word && t.mean && t.ex && t.area, "필수 필드: " + t.id);
    assert.ok(!/획순|필순|쓰기 연습|따라 쓰기/.test(t.mean + t.ex), "쓰기·획순 요소 없음: " + t.id);
    cnt[t.subject] += 1;
  }
  assert.deepStrictEqual(cnt, { science: 37, korean: 21, social: 22 });
  for (const [name, map] of [["sciRefs", H.sciRefs], ["sciQRefs", H.sciQRefs], ["korRefs", H.korRefs], ["korQRefs", H.korQRefs]]) {
    assert.ok(Object.keys(map).length > 0, name + " 비어 있지 않음");
    for (const k of Object.keys(map)) for (const id of map[k]) assert.ok(ids.indexOf(id) >= 0, name + " " + k + " → " + id);
  }
  assert.strictEqual(Object.keys(H.sciQRefs).length, 30, "과학 30문항 refs");
  assert.strictEqual(Object.keys(H.korQRefs).length, 32, "국어 32문항 refs");
  assert.strictEqual(Object.keys(H.sciRefs).length, 6, "과학 6단원");
  assert.strictEqual(Object.keys(H.korRefs).length, 8, "국어 8세트");
  const referenced = new Set();
  Object.values(H.sciQRefs).concat(Object.values(H.korQRefs)).forEach((arr) => arr.forEach((x) => referenced.add(x)));
  assert.ok(referenced.size >= 30, "문항 해설에 붙는 한자어 종류: " + referenced.size);
});

/* ── 📐 도형 개념 봤어요 (study_lab_geom_viewed_v1) — 카드별 {v,t} LWW(tombstone) ── */
test("geom: normalizeGeom · mergeGeom — 카드별 최신 t · 해제(v:0) tombstone · 합집합 · 멱등 · legacy 맵 호환", () => {
  const T1 = 1000, T2 = 2000, T3 = 3000;
  const local = {
    v: 1, updatedAt: T2,
    viewed: { c101: { v: 1, t: T1 }, c102: { v: 1, t: T2 } }
  };
  const remote = {
    v: 1, updatedAt: T2,
    viewed: { c101: { v: 0, t: T2 }, c201: { v: 1, t: T2 } }
  };
  const m = Core.mergeGeom(local, remote);
  assert.ok(!m.viewed.c101.v, "더 새 해제(t=T2)가 옛 봤어요(t=T1)를 되살리지 않음");
  assert.deepStrictEqual(m.viewed.c102, { v: 1, t: T2 }, "한쪽에만 있는 카드 유지");
  assert.deepStrictEqual(m.viewed.c201, { v: 1, t: T2 }, "원격에만 있는 카드 합집합");
  assert.strictEqual(Core.stableStringify(Core.mergeGeom(local, remote)), Core.stableStringify(Core.mergeGeom(remote, local)), "교환법칙");
  assert.strictEqual(Core.stableStringify(Core.mergeGeom(m, m)), Core.stableStringify(m), "멱등");
  const tie = Core.mergeGeom({ viewed: { c301: { v: 0, t: 5 } } }, { viewed: { c301: { v: 1, t: 5 } } });
  assert.strictEqual(tie.viewed.c301.v, 1, "같은 t 이면 켬(1) 우선");
  const off = Core.mergeGeom(m, { viewed: { c102: { v: 0, t: T3 } } });
  assert.strictEqual(off.viewed.c102.v, 0, "봤어요 해제 tombstone");
  const legacy = Core.normalizeGeom({ c101: true, c103: true });
  assert.deepStrictEqual(legacy.viewed.c101, { v: 1, t: 1 }, "옛 단순 맵 {c101:true} 호환");
  assert.strictEqual(Core.geomIsEmpty(null), true);
  assert.strictEqual(Core.geomIsEmpty({ v: 1, viewed: {}, updatedAt: 0 }), true);
  assert.strictEqual(Core.geomIsEmpty({ viewed: { c101: { v: 1, t: 10 } }, updatedAt: 10 }), false);
  assert.strictEqual(Core.geomIsEmpty({ viewed: { c101: { v: 0, t: 10 } }, updatedAt: 10 }), false, "tombstone 은 동기화 대상");
});

test("geom: mergeDocs 왕복 — geom 추가가 poca/time/reward/vocab/study_lab/listStars/hanja 를 건드리지 않음", () => {
  const remote = Core.emptyDoc();
  remote.reward = { v: 1, seq: 2, receipt: { payload: { seq: 2 }, signature: "sig" }, verified: true, verified_at: 1, fingerprint: "fp" };
  remote.time.total_seconds = 500;
  remote.time.bucket_seconds = 500;
  remote.hanja = { v: 1, marks: { "氣化": { k: { v: 1, t: 50 } } }, updatedAt: 50 };
  const before = Core.stableStringify(Object.assign({}, Core.dataOfDoc(remote), { geom: undefined }));
  const local = { geom: { v: 1, updatedAt: 900, viewed: { c101: { v: 1, t: 900 } } } };
  const merged = Core.mergeDocs(local, remote, "2026-12-23T13:00:00.000Z");
  const after = Core.stableStringify(Object.assign({}, Core.dataOfDoc(merged), { geom: undefined }));
  assert.strictEqual(after, before, "다른 필드 무손상");
  assert.ok("geom" in Core.dataOfDoc(merged), "dataOfDoc includes geom");
  assert.deepStrictEqual(Core.dataOfLocal(local).geom.viewed.c101, { v: 1, t: 900 });
  const round = Core.normalizeDoc(Core.dataOfDoc(merged));
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(round)), Core.stableStringify(Core.dataOfDoc(merged)), "geom round-trip");
  const persisted = Core.mergeDocs({}, Object.assign(Core.emptyDoc(), { geom: merged.geom }), "2026-12-23T13:01:00.000Z");
  assert.strictEqual(persisted.geom.viewed.c101.v, 1, "원격 pull 만으로도 geom 유지");
});

test("geom: study-lab·english sync.js CFG/런타임 배선 · 홈 카드·app.js·geom/index.html·캐시 버스터 연동", () => {
  assert.strictEqual(Core.CFG.keys.geom, "study_lab_geom_viewed_v1");
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  for (const needle of ["K.geom", "Core.geomIsEmpty(val)", "Core.geomForStorage(doc.geom)", "mergeGeom(ls.geom, R.geom)", "geom: normalizeGeom(r.geom)", "geom: geomForStorage(d.geom)", "geom: normalizeGeom(l.geom)", "geom: readJson(K.geom)"]) {
    assert.ok(a.indexOf(needle) >= 0, "sync.js 누락: " + needle);
  }
  const en = fs.readFileSync(path.join(__dirname, "..", "..", "english", "sync.js"), "utf8");
  assert.strictEqual(a, en, "study-lab·english sync.js 바이트 동일");
  const studyJs = fs.readFileSync(path.join(__dirname, "..", "study.js"), "utf8");
  assert.ok(studyJs.indexOf('const KEY_GEOM = "study_lab_geom_viewed_v1"') >= 0, "study.js KEY_GEOM");
  for (const needle of ['href="geom/"', '그림 25 · 수정 도형 60', '도형 개념·도형 60', 'geomViewedCount()', '봤어요 ${gv}/${GEOM_CARD_TOTAL}', 'pageshow']) {
    assert.ok(studyJs.indexOf(needle) >= 0, "study.js 누락: " + needle);
  }
  const appJs = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.ok(appJs.indexOf('"study_lab_geom_viewed_v1"') >= 0, "app.js STUDY_SYNC_KEYS 에 geom 키");
  const idx = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(/study\.js\?v=20270101-season3/.test(idx) && /sync\.js\?v=20261223-geom/.test(idx) && /app\.js\?v=20261223-title/.test(idx) && /style\.css\?v=20270101-season3/.test(idx), "study-lab 캐시 버스터 (study.js·style.css 20261223-omr · app.js 20261223-title · sync.js 20261223-geom)");
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.ok(css.indexOf(".subject-card.geom") >= 0 && css.indexOf("--geom:") >= 0, "style.css geom 카드 색");
  const gidx = fs.readFileSync(path.join(__dirname, "..", "geom", "index.html"), "utf8");
  for (const needle of ['href="../"', '← 종합 학습실로 돌아가기', '../sync.js?v=20261223-geom', "study_lab_geom_viewed_v1", "doc.viewed[id] = { v: on ? 0 : 1, t: t }", "progresssync:applied"]) {
    assert.ok(gidx.indexOf(needle) >= 0, "geom/index.html 누락: " + needle);
  }
  const vh = fs.readFileSync(path.join(__dirname, "..", "..", "english", "vocab.html"), "utf8");
  assert.ok(/sync\.js\?v=20261223-geom/.test(vh), "english vocab.html sync.js?v=20261223-geom");
});

test("geom: 정적 자산 — 개념 카드 25 · 문항 도형 60 · 보조선 패턴 6 · figs 182개 · GEOM_CONCEPTS/GEOM_FIGS 데이터 일치", () => {
  const vm = require("vm");
  const root = path.join(__dirname, "..", "geom");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.strictEqual((html.match(/<article class="card"/g) || []).length, 25, "개념 카드 25");
  assert.strictEqual((html.match(/<div class="figitem">/g) || []).length, 60, "문항 도형 60");
  assert.strictEqual((html.match(/<div class="patitem">/g) || []).length, 6, "보조선 패턴 6");
  const ids = Array.from(html.matchAll(/<article class="card"[^>]*id="(c\d+)"/g)).map((m) => m[1]);
  assert.strictEqual(new Set(ids).size, 25, "개념 카드 id 유일");
  assert.strictEqual(fs.readdirSync(path.join(root, "figs")).length, 182, "figs 182개(PNG+SVG)");
  const js = fs.readFileSync(path.join(root, "geometry-concepts.js"), "utf8");
  const sb = { window: {} };
  vm.runInNewContext(js, sb);
  assert.strictEqual(sb.window.GEOM_CONCEPTS.concepts.length, 25, "GEOM_CONCEPTS 25");
  assert.strictEqual(sb.window.GEOM_FIGS.figures.length, 60, "GEOM_FIGS figures 60");
  assert.strictEqual(sb.window.GEOM_FIGS.patterns.length, 6, "GEOM_FIGS patterns 6");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "figs_manifest.json"), "utf8"));
  assert.ok(manifest && Array.isArray(manifest.figures) && manifest.figures.length === 60, "figs_manifest figures 60");
  const concept = JSON.parse(fs.readFileSync(path.join(root, "concept_data.json"), "utf8"));
  assert.ok(concept && Array.isArray(concept.concepts) && concept.concepts.length === 25, "concept_data concepts 25");
});

test("title: 종합 학습실 개명 — index.html title · app.js h1 · geom 뒤로가기 · 단순 바로가기 링크 제거", () => {
  const sl = path.join(__dirname, "..");
  const idx = fs.readFileSync(path.join(sl, "index.html"), "utf8");
  assert.ok(idx.indexOf("<title>종합 학습실") >= 0, "index.html <title> 종합 학습실");
  assert.ok(idx.indexOf("study-lab · 국어·과학") < 0, "index.html 옛 제목 없음");
  const appJs = fs.readFileSync(path.join(sl, "app.js"), "utf8");
  assert.ok(appJs.indexOf("<h1>🧪 종합 학습실</h1>") >= 0, "홈 h1 종합 학습실");
  assert.ok(appJs.indexOf("국어·과학 학습실") < 0, "홈 h1 옛 이름 없음");
  const studyJs = fs.readFileSync(path.join(sl, "study.js"), "utf8");
  assert.ok(studyJs.indexOf("https://junhojay0102.github.io/omr/") < 0, "홈 하단 단순 OMR 바로가기 링크 제거됨");
  assert.ok(studyJs.indexOf("study-foot-link") < 0 && studyJs.indexOf("OMR 체크판") < 0, "홈 하단 단순 안내 줄 제거됨");
  assert.ok(fs.readFileSync(path.join(sl, "style.css"), "utf8").indexOf("study-foot-link") < 0, "style.css study-foot-link 정리");
  const gidx = fs.readFileSync(path.join(sl, "geom", "index.html"), "utf8");
  assert.ok(gidx.indexOf("https://junhojay0102.github.io/omr/") < 0, "geom 상단 단순 OMR 바로가기 링크 제거됨");
  assert.ok(gidx.indexOf("quicklinks") < 0, "geom quicklinks CSS·마크업 제거됨");
  assert.ok(gidx.indexOf("study-lab으로 돌아가기") < 0, "geom 옛 이름 없음");
});

/* ── 🔗 OMR 체크판 ↔ 종합 학습실 도형 60 양방향 (회독 오답 LWW · 개념 매핑 · 딥링크) ── */
test("omr-geom: geom-omr.js — 60문항 ↔ 개념 25 매핑 · 태그/개념 id 유효 · Ch.1→c1xx/Ch.2→c2xx/Ch.3→c3xx", () => {
  const Gomr = require(path.join(__dirname, "..", "geom", "geom-omr.js"));
  assert.strictEqual(Gomr.ALL_CODES.length, 60, "ALL_CODES 60");
  assert.deepStrictEqual(Gomr.ALL_CODES.slice(0, 2), ["G-01", "G-02"]);
  assert.deepStrictEqual(Gomr.ALL_CODES.slice(-1), ["G-60"]);
  const cids = Object.keys(Gomr.G2C);
  assert.strictEqual(cids.length, 60, "G2C 60");
  const crossCh = [];
  const concept = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "geom", "concept_data.json"), "utf8"));
  const tags = {};
  concept.concepts.forEach((c) => { tags[c.id] = c.tag; });
  assert.deepStrictEqual(Object.keys(Gomr.CONCEPT_TAGS).sort(), Object.keys(tags).sort(), "CONCEPT_TAGS 25 = concept_data 25");
  for (const id of Object.keys(tags)) assert.strictEqual(Gomr.CONCEPT_TAGS[id], tags[id], "태그 일치 " + id);
  for (const code of Gomr.ALL_CODES) {
    const cid = Gomr.G2C[code];
    assert.ok(tags[cid], code + " → 존재하는 개념 " + cid);
    /* 단원 대부분은 같은 Ch 이지만, 개념 카드가 정확히 맞는 다른 단원이면 그리로 연결한다
       (예: G-32 직각삼각형의 수선 → Ch.1 c106, G-36·G-46 특수각 → Ch.2 c202) */
    const ch = Number(code.slice(2, 4));
    const wantPref = ch <= 20 ? "c1" : (ch <= 40 ? "c2" : "c3");
    crossCh.push(cid.slice(0, 2) === wantPref ? 0 : 1);
  }
  assert.strictEqual(Gomr.G2C["G-04"], "c107", "G-04 → c107 평행선과 닮음");
  assert.strictEqual(Gomr.G2C["G-02"], "c102");
  assert.deepStrictEqual(Gomr.codesOfConcept("c107"), ["G-04", "G-13", "G-16", "G-19"]);
  const covered = new Set(Object.values(Gomr.G2C));
  assert.strictEqual(covered.size, 25, "25개 개념 모두 1문항 이상 연결");
  const crossCount = crossCh.reduce((a, b) => a + b, 0);
  assert.ok(crossCount <= 8, "다른 단원 개념으로 연결된 문항은 소수만 (" + crossCount + ")");
  const same = { "G-04": "c107", "G-02": "c102", "G-05": "c104", "G-07": "c106", "G-41": "c301" };
  for (const k of Object.keys(same)) assert.strictEqual(Gomr.G2C[k], same[k], k);
});

test("omr-geom: LWW 정규화·병합 — 회독별 최신 t · 해제 tombstone(v:0) · 같은 t 켬 우선 · 옛 marks 시드 · 멱등", () => {
  const G = require(path.join(__dirname, "..", "geom", "geom-omr.js"));
  const legacy = { "G-05": ["1"], "G-09": ["1"] };
  const seeded = G.normalizeRoundLww(null, legacy);
  assert.deepStrictEqual(seeded["G-05"], { "1": { v: 1, t: 0 } }, "옛 marks → {v:1,t:0} 시드");
  assert.deepStrictEqual(G.projectMarks(seeded), { "G-05": ["1"], "G-09": ["1"] }, "시드 투영 = 원래 marks (유실 없음)");

  const a = { "G-04": { "1": { v: 1, t: 100 }, "2": { v: 0, t: 300 } } };
  const b = { "G-04": { "1": { v: 0, t: 200 }, "2": { v: 1, t: 250 } }, "G-02": { "2": { v: 1, t: 50 } } };
  const m = G.mergeRoundLww(a, b);
  assert.deepStrictEqual(m["G-04"]["1"], { v: 0, t: 200 }, "더 새 tombstone(200)이 켬(100)을 이김");
  assert.deepStrictEqual(m["G-04"]["2"], { v: 0, t: 300 }, "더 새 tombstone(300)이 옛 켬(250)을 이김");
  assert.deepStrictEqual(m["G-02"]["2"], { v: 1, t: 50 }, "한쪽만 있는 항목 유지");
  assert.deepStrictEqual(G.projectMarks(m), { "G-02": ["2"] }, "해제된 회독(G-04)은 marks 투영에서 빠지고 G-02 만 남음");
  assert.deepStrictEqual(G.mergeRoundLww(m, b), m, "멱등");
  assert.deepStrictEqual(G.mergeRoundLww(a, b), G.mergeRoundLww(b, a), "교환");

  const tieA = { "G-01": { "1": { v: 0, t: 500 } } };
  const tieB = { "G-01": { "1": { v: 1, t: 500 } } };
  assert.deepStrictEqual(G.mergeRoundLww(tieA, tieB)["G-01"]["1"], { v: 1, t: 500 }, "같은 t → 켬 우선");
  assert.deepStrictEqual(G.mergeRoundLww(tieB, tieA)["G-01"]["1"], { v: 1, t: 500 }, "같은 t → 켬 우선(방향 무관)");

  /* 토글: 켬 → 끔(tombstone) → 다시 켬 (t 단조 증가) */
  const lww = {};
  const r1 = G.toggleRound(lww, "G-04", "1", 1000, 0);
  assert.deepStrictEqual(r1, { on: true, t: 1000, code: "G-04", round: "1" });
  assert.deepStrictEqual(G.roundsOf(lww, "G-04"), ["1"]);
  const r2 = G.toggleRound(lww, "G-04", "1", 1000, 1000);   // 같은 시각(고정 시계) → prev+1
  assert.strictEqual(r2.on, false);
  assert.ok(r2.t > r1.t, "해제 tombstone t 증가");
  assert.deepStrictEqual(lww["G-04"]["1"], { v: 0, t: r2.t });
  assert.deepStrictEqual(G.projectMarks(lww), {});
  const r3 = G.toggleRound(lww, "G-02", "2", 1000, 0);
  assert.strictEqual(r3.on, true);
  assert.deepStrictEqual(G.projectMarks(lww), { "G-02": ["2"] });
  assert.strictEqual(G.mergeRoundLww(lww, seeded)["G-05"]["1"].v, 1, "다른 문항 옛 값 유지");
});

test("omr-geom: stats·필터·약점 개념 — 틀린 문제(아무 회독)·회독별 개수·개념별 묶음 정렬", () => {
  const G = require(path.join(__dirname, "..", "geom", "geom-omr.js"));
  const lww = G.normalizeRoundLww(null, { "G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"], "G-04": ["1"], "G-02": ["2"], "G-04x": ["1"] });
  G.setRound(lww, "G-04", "2", true, 10);
  const st = G.stats(lww);
  assert.strictEqual(st.any, 6, "틀린 문제 6 (G-05·07·09·10·04·02)");
  assert.strictEqual(st["1"], 5);
  assert.strictEqual(st["2"], 2);
  assert.strictEqual(st["3"], 0);
  assert.deepStrictEqual(G.filterCodes(lww, "wrong"), ["G-02", "G-04", "G-05", "G-07", "G-09", "G-10"]);
  assert.deepStrictEqual(G.filterCodes(lww, "2"), ["G-02", "G-04"]);
  assert.deepStrictEqual(G.filterCodes(lww, "3"), []);
  assert.strictEqual(G.filterCodes(lww, "all").length, 60);
  const weak = G.weakConcepts(lww);
  assert.deepStrictEqual(weak[0], { id: "c104", tag: "내각의 이등분선", count: 2, codes: ["G-05", "G-09"] }, "가장 많은 개념 먼저");
  const c107 = weak.find((w) => w.id === "c107");
  assert.deepStrictEqual(c107, { id: "c107", tag: "평행선과 닮음", count: 1, codes: ["G-04"] });
  assert.strictEqual(weak.reduce((n, w) => n + w.count, 0), 6, "약점 합계 = 틀린 문제 수");
  assert.strictEqual(G.weakConcepts({}).length, 0);
});

test("omr-geom: 딥링크 파싱 — ?card=c107 · #c107 · ?q=G-04(=?code= · #G-04) · ?filter=wrong|1|2|3|all · ?mode=figs", () => {
  const G = require(path.join(__dirname, "..", "geom", "geom-omr.js"));
  assert.deepStrictEqual(G.parseDeepLink("?card=c107", ""), { card: "c107", code: null, filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("", "#c301"), { card: "c301", code: null, filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?card=c999", ""), { card: null, code: null, filter: null, mode: null }, "없는 개념 무시");
  assert.deepStrictEqual(G.parseDeepLink("?filter=wrong", ""), { card: null, code: null, filter: "wrong", mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?filter=any", ""), { card: null, code: null, filter: "wrong", mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?filter=2", ""), { card: null, code: null, filter: "2", mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?filter=9", ""), { card: null, code: null, filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?mode=figs&filter=wrong", ""), { card: null, code: null, filter: "wrong", mode: "figs" });
  /* v2026-12-23 — 해설(answer-plz) → 문항 도형 바로가기 ?q=G-04 */
  assert.strictEqual(G.normalizeCode("G-04"), "G-04");
  assert.strictEqual(G.normalizeCode("g04"), "G-04", "소문자·하이픈 없음");
  assert.strictEqual(G.normalizeCode("g-4"), "G-04");
  assert.strictEqual(G.normalizeCode("G-60"), "G-60");
  assert.strictEqual(G.normalizeCode("G-61"), null, "없는 번호");
  assert.strictEqual(G.normalizeCode("c107"), null);
  assert.deepStrictEqual(G.parseDeepLink("?q=G-04", ""), { card: null, code: "G-04", filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?code=g04", ""), { card: null, code: "G-04", filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("", "#G-07"), { card: null, code: "G-07", filter: null, mode: null });
  assert.deepStrictEqual(G.parseDeepLink("?q=G-99", ""), { card: null, code: null, filter: null, mode: null }, "없는 문항 무시");
  assert.deepStrictEqual(G.parseDeepLink("?filter=wrong&q=G-02", ""), { card: null, code: "G-02", filter: "wrong", mode: null });
});

test("omr-geom: geom/index.html 배선 — geom-omr.js 로드 · 회독 토글·필터·약점·딥링크 · OMR 공유 키 · 단순 링크 없음", () => {
  const sl = path.join(__dirname, "..");
  const gidx = fs.readFileSync(path.join(sl, "geom", "index.html"), "utf8");
  for (const needle of [
    'geom-omr.js?v=20261223-q',
    "window.GeomOmrCore",
    "omr.v1.wb1.markLww", "omr.v1.wb1.marks", "omr.v1.wb1.updatedAt", "omr.v1.pat",
    "/omr/data/marks.json", "https://api.github.com/repos/junhojay0102/omr/contents/data/marks.json",
    "Core.mergeRoundLww", "Core.projectMarks", "Core.weakConcepts", "Core.parseDeepLink",
    'id="weakWrap"', 'id="figChips"', 'id="figEmpty"', "data-filter=", "omr-tog", "data-jump",
    "openConcept", "focusCode", "is-target", "from-answer", "hashchange", "window.addEventListener('storage'", "visibilitychange",
    "Core.toggleRound(omr.lww, code, round", "schedulePush(600)", "pullOmr();",
    "틀린 문제만 ", "1회독 오답 ", "2회독 오답 ", "3회독 오답 ", "⚠️ 틀린 문제 많은 개념",
    "개념 사전", '문항 도형 <span class="cnt">60</span>'
  ]) assert.ok(gidx.indexOf(needle) >= 0, "geom/index.html 누락: " + needle);
  assert.ok(gidx.indexOf("quicklinks") < 0 && gidx.indexOf("1권 도형 OMR 체크판 →") < 0, "geom 단순 OMR 바로가기 링크 제거");
  /* 단일 진실 원천 = omr/data/marks.json wb1 — 별도 study-lab sync-data 필드를 새로 만들지 않는다 */
  const syncJs = fs.readFileSync(path.join(sl, "sync.js"), "utf8");
  assert.ok(syncJs.indexOf("geomOmr") < 0 && syncJs.indexOf("markLww") < 0, "sync.js 는 OMR 회독 오답을 따로 싣지 않음(SSOT = omr marks.json)");
});

console.log(passed + " tests passed");
