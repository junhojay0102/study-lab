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

test("time: 같은 reset_seq 면 더 최신(updated_at) 쪽 bucket", () => {
  const a = { v: 1, total_seconds: 1000, bucket_seconds: 100, reset_seq: 1, updated_at: 100 };
  const b = { v: 1, total_seconds: 1000, bucket_seconds: 400, reset_seq: 1, updated_at: 300 };
  assert.strictEqual(Core.mergeTime(a, b).bucket_seconds, 400);
  assert.strictEqual(Core.mergeTime(b, a).bucket_seconds, 400);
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

test("progress.json 이 유효한 스키마(v:1, updated_at, poca, time, study_lab, vocab)이고 보카가 리셋 상태인지", () => {
  const p = path.join(__dirname, "..", "data", "progress.json");
  const doc = JSON.parse(fs.readFileSync(p, "utf8"));
  ["v", "updated_at", "poca", "time", "study_lab", "vocab"].forEach((k) => assert.ok(k in doc, "missing " + k));
  assert.strictEqual(doc.v, 1);
  assert.deepStrictEqual(doc.vocab.cards, {}, "보카 카드 리셋 상태");
  assert.ok(doc.time && typeof doc.time.total_seconds === "number" && doc.time.total_seconds >= 0, "공부 시간 보존");
  assert.strictEqual(Core.stableStringify(Core.dataOfDoc(Core.normalizeDoc(doc))), Core.stableStringify(Core.dataOfDoc(doc)), "normalizeDoc 라운드트립");
});

test("branch: 공개 읽기 URL(gh-pages)과 Contents API 대상 브랜치가 gh-pages 로 통일", () => {
  assert.strictEqual(Core.CFG.branch, "gh-pages");
  assert.strictEqual(Core.CFG.rawUrl, "https://junhojay0102.github.io/study-lab/data/progress.json", "APK 허용 호스트의 공개 URL 유지");
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(a.indexOf('CFG.apiUrl + "?ref=" + encodeURIComponent(CFG.branch)') >= 0, "GET 에 ?ref=gh-pages");
  assert.ok(/branch:\s*CFG\.branch/.test(a), "PUT 본문에 branch: gh-pages");
  assert.ok(!/branch:\s*["']main["']/.test(a), "main 브랜치 하드코딩 없음");
});

test("sync.js 사본이 study-lab 과 english 에서 동일한지", () => {
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  const eng = path.join(__dirname, "..", "..", "english", "sync.js");
  if (fs.existsSync(eng)) assert.strictEqual(a, fs.readFileSync(eng, "utf8"), "sync.js copies identical");
});

test("비밀값 없음: sync.js 에 토큰/hardcoded secret 없음", () => {
  const a = fs.readFileSync(path.join(__dirname, "..", "sync.js"), "utf8");
  assert.ok(!/github_pat_[A-Za-z0-9_]{20,}/.test(a), "no hardcoded PAT");
  assert.ok(a.indexOf("omr.v1.pat") >= 0, "uses shared omr token key");
});

console.log(passed + " tests passed");
