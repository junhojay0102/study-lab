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

test("sync.js 사본이 study-lab 과 english 에서 동일한지 (칩 위치 CSS 만 문서화된 의도적 차이)", () => {
  const norm = (s) => s
    .replace(/\/\* 동기화 상태 칩[\s\S]*?\*\//, "/* chip */")
    .replace(/^.*'\.psync-chip\{position:fixed[^\n]*\n/gm, "")
    .replace(/^.*'html\.psync-in-app \.psync-chip\{[^\n]*\n/gm, "");
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  const eng = path.join(__dirname, "..", "..", "english", "sync.js");
  if (fs.existsSync(eng)) assert.strictEqual(norm(a), norm(fs.readFileSync(eng, "utf8")), "sync.js copies identical except chip position CSS");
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
  assert.ok(/sync\.js\?v=20261221-rollbackrev/.test(slIdx), "study-lab index.html sync.js cache buster");
  const vh = fs.readFileSync(path.join(__dirname, "..", "..", "english", "vocab.html"), "utf8");
  assert.ok(/vocab\.js\?v=[\w-]+/.test(vh) && /vocab\.css\?v=[\w-]+/.test(vh) && /sync\.js\?v=20261221-rollbackrev/.test(vh), "english vocab.html cache busters");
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

console.log(passed + " tests passed");
