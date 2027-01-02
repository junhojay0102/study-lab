#!/usr/bin/env python3
"""study-lab poca.js v2 · omr vocab.js Poca — 단위 로직 테스트 (quickjs)
- 시즌 1~4 카탈로그(20장)·확률 경계값·시즌 선택(미완성 1.0 · 완성 0.3 정규화)
- v1 → v2 하위 호환 마이그레이션(초과 조각 → dup 보존)
- 중복 누적 → ✨ 스페셜 업그레이드(중복 4) / 🔁 중복 4조각 교환(미완성 +1·완성 dup+1)
- 보상 카운터 분리(국어·과학 x/46 · 영어 y개 — ENG_STREAK_* · ENG_RETRO_* 제외)
- 바인더/확대/교환/획득 팝업 HTML
- study_lab_poca_v1 교차 호환 (study-lab Poca ↔ omr VocabCore.Poca)
실행: python3 qa/test_poca_v2_logic.py   (OMR_ROOT=../omr 로 경로 변경 가능)
"""
import os, json, sys, quickjs

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OMR = os.environ.get("OMR_ROOT") or os.path.join(os.path.dirname(ROOT), "omr")
if not os.path.exists(os.path.join(OMR, "vocab.js")):
    # 2026-12-21 함보카가 english 저장소로 분리됨(omr/vocab.html 은 리다이렉트)
    OMR = os.path.join(os.path.dirname(ROOT), "english")
ctx = quickjs.Context()

ctx.eval(r'''
var store = {};
var localStorage = {
  getItem: function(k){ return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
  setItem: function(k, v){ store[k] = String(v); },
  removeItem: function(k){ delete store[k]; }
};
var window = globalThis;
window.SCIENCE_STUDY = { questions: new Array(30) };
window.KOREAN_STUDY = { questions: new Array(16) };
var toastLog = [];
window.StudyLab = { toast: function(m){ toastLog.push(m); } };
var docListeners = {};
var rootEl = { id: 'poca-root', innerHTML: '', querySelector: function(){ return null; } };
var document = {
  readyState: 'complete',
  addEventListener: function(type, fn){ (docListeners[type] = docListeners[type] || []).push(fn); },
  getElementById: function(id){ return id === 'poca-root' ? rootEl : (id === 'toast' ? null : null); },
  createElement: function(){ return rootEl; },
  body: { appendChild: function(){} },
  dispatchEvent: function(e){ (docListeners[e.type] || []).forEach(function(fn){ fn(e); }); }
};
function clickAction(attrs){
  var fakeEl = { getAttribute: function(n){ return Object.prototype.hasOwnProperty.call(attrs, n) ? attrs[n] : null; } };
  var target = { closest: function(sel){ return sel === '[data-poca-action]' ? fakeEl : null; }, getAttribute: function(){ return null; } };
  document.dispatchEvent({ type: 'click', target: target });
}
''')
ctx.eval(open(os.path.join(ROOT, "poca.js"), encoding="utf-8").read())

res = ctx.eval(r'''
var out = { checks: [], fail: 0 };
function ok(cond, msg){ out.checks.push((cond ? 'PASS ' : 'FAIL ') + msg); if(!cond) out.fail++; }
var P = window.Poca;
function reset(){ store = {}; P.reload(); }
function setRaw(obj){ store = { study_lab_poca_v1: JSON.stringify(obj) }; P.reload(); }

/* ── 1) 카탈로그: 총 20장 (시즌 1~4 각 5) ── */
ok(P.CARDS.length === 20, '카탈로그 총 20장 (' + P.CARDS.length + ')');
var s1 = P.CARDS.filter(function(c){ return c.season === 's1'; }).map(function(c){ return c.id; });
var s2 = P.CARDS.filter(function(c){ return c.season === 's2'; }).map(function(c){ return c.id; });
var s3 = P.CARDS.filter(function(c){ return c.season === 's3'; }).map(function(c){ return c.id; });
var s4 = P.CARDS.filter(function(c){ return c.season === 's4'; }).map(function(c){ return c.id; });
ok(JSON.stringify(s1) === JSON.stringify(['beomgyu','taehyun','soobin','yeonjun','hueningkai']), '시즌 1 카드 id 그대로: ' + s1.join(', '));
ok(JSON.stringify(s2) === JSON.stringify(['s2_beomgyu','s2_taehyun','s2_soobin','s2_yeonjun','s2_hueningkai']), '시즌 2 카드 id: ' + s2.join(', '));
ok(JSON.stringify(s3) === JSON.stringify(['s3_beomgyu','s3_taehyun','s3_soobin','s3_yeonjun','s3_hueningkai']), '시즌 3 카드 id: ' + s3.join(', '));
ok(JSON.stringify(s4) === JSON.stringify(['s4_beomgyu','s4_taehyun','s4_soobin','s4_yeonjun','s4_hueningkai']), '시즌 4 카드 id: ' + s4.join(', '));
ok(P.CARDS.every(function(c){ return c.img.indexOf('images/poca/') === 0 && c.img.indexOf('://') < 0; }), '이미지 경로 저장소 내부 images/poca/ (외부 URL 없음)');
ok(P.cardById('beomgyu').img === 'images/poca/beomgyu.webp' && P.cardById('s2_beomgyu').img === 'images/poca/s2-beomgyu.webp' && P.cardById('s3_beomgyu').img === 'images/poca/s3-beomgyu.webp' && P.cardById('s4_hueningkai').img === 'images/poca/s4-hueningkai.webp', '시즌 1~4 이미지 파일명 매핑');
ok(P.SEASONS.length === 4 && P.SEASONS[0].title === 'Perfect Storm' && P.SEASONS[0].sub === '휴닝카이 핑머' && P.SEASONS[1].title === '7TH YEAR' && P.SEASONS[1].sub === '가시덤불에 잠시 바람이 멈췄을 때' && P.SEASONS[2].title === 'STAR 2019' && P.SEASONS[3].title === 'LULLABY', '시즌 메타데이터(S1 Perfect Storm / S2 7TH YEAR / S3 STAR 2019 / S4 LULLABY)');
ok(P.MEMBERS.map(function(m){ return m.prob; }).join(',') === '40,25,20,10,5', '멤버 확률 동일 40/25/20/10/5');
ok(P.PER_CARD === 4 && P.DUP_UPGRADE_COST === 4 && P.DUP_EXCHANGE_COST === 4, '4조각 완성 · 업그레이드 4 · 교환 4 상수');

/* ── 2) drawMember 경계값 ── */
var edges = [[0,'beomgyu'],[0.3999,'beomgyu'],[0.4,'taehyun'],[0.6499,'taehyun'],[0.65,'soobin'],[0.8499,'soobin'],[0.85,'yeonjun'],[0.9499,'yeonjun'],[0.95,'hueningkai'],[0.9999,'hueningkai']];
var edgeOk = edges.every(function(e){ return P.drawMember(e[0]).id === e[1]; });
ok(edgeOk, 'drawMember 경계값 10개 (범규40·태현25·수빈20·연준10·휴닝카이5)');

/* ── 3) 시즌 선택: 미완성 1.0(10) · 완성 0.3(3) 정규화 (4시즌) ── */
reset();
var p0 = P.seasonProb(P.getState(), 'beomgyu');
ok(p0.s1 === 25 && p0.s2 === 25 && p0.s3 === 25 && p0.s4 === 25, '넷 다 미완성 → 25%씩 균등');
ok(P.pickSeason(P.getState(), 'beomgyu', 0.24) === 's1' && P.pickSeason(P.getState(), 'beomgyu', 0.25) === 's2' && P.pickSeason(P.getState(), 'beomgyu', 0.49) === 's2' && P.pickSeason(P.getState(), 'beomgyu', 0.50) === 's3' && P.pickSeason(P.getState(), 'beomgyu', 0.74) === 's3' && P.pickSeason(P.getState(), 'beomgyu', 0.75) === 's4', '균등 경계: .24→S1, .25→S2, .50→S3, .75→S4');
var stA = P.normalize({ pieces: { beomgyu: 4 } });   // S1 완성
var pA = P.seasonProb(stA, 'beomgyu');
ok(pA.s1 === 9 && pA.s2 === 30 && pA.s3 === 30 && pA.s4 === 31, 'S1 완성·나머지 미완성 → weights 3·10·10·10 → 9/30/30/31');
ok(P.pickSeason(stA, 'beomgyu', 0.08) === 's1' && P.pickSeason(stA, 'beomgyu', 0.09) === 's2' && P.pickSeason(stA, 'beomgyu', 0.38) === 's2' && P.pickSeason(stA, 'beomgyu', 0.39) === 's3' && P.pickSeason(stA, 'beomgyu', 0.68) === 's3' && P.pickSeason(stA, 'beomgyu', 0.69) === 's4', 'S1 완성 경계: .08→S1, .09→S2, .39→S3, .69→S4');
var stB = P.normalize({ pieces: { s2_beomgyu: 4 } }); // S2 완성
var pB = P.seasonProb(stB, 'beomgyu');
ok(pB.s1 === 30 && pB.s2 === 9 && pB.s3 === 30 && pB.s4 === 31, 'S2 완성 → weights 10·3·10·10 → 30/9/30/31');
ok(P.pickSeason(stB, 'beomgyu', 0.29) === 's1' && P.pickSeason(stB, 'beomgyu', 0.30) === 's2' && P.pickSeason(stB, 'beomgyu', 0.38) === 's2' && P.pickSeason(stB, 'beomgyu', 0.39) === 's3', 'S2 완성 경계: .29→S1, .30→S2, .39→S3');
var stC = P.normalize({ pieces: { beomgyu: 4, s2_beomgyu: 4 } }); // S1·S2 완성
var pC = P.seasonProb(stC, 'beomgyu');
ok(pC.s1 === 11 && pC.s2 === 12 && pC.s3 === 38 && pC.s4 === 39, 'S1·S2 완성 → weights 3·3·10·10 → 11/12/38/39');
ok(P.pickSeason(stC, 'beomgyu', 0.10) === 's1' && P.pickSeason(stC, 'beomgyu', 0.11) === 's2' && P.pickSeason(stC, 'beomgyu', 0.22) === 's2' && P.pickSeason(stC, 'beomgyu', 0.23) === 's3' && P.pickSeason(stC, 'beomgyu', 0.60) === 's3' && P.pickSeason(stC, 'beomgyu', 0.61) === 's4', 'S1·S2 완성 경계: .10→S1, .11→S2, .23→S3, .61→S4');
var stC3 = P.normalize({ pieces: { beomgyu: 4, s2_beomgyu: 4, s3_beomgyu: 4 } }); // S4만 미완성
var pC3 = P.seasonProb(stC3, 'beomgyu');
ok(pC3.s1 === 15 && pC3.s2 === 16 && pC3.s3 === 16 && pC3.s4 === 53, 'S1~S3 완성·S4 미완성 → weights 3·3·3·10 → 15/16/16/53');
ok(P.pickSeason(stC3, 'beomgyu', 0.46) === 's3' && P.pickSeason(stC3, 'beomgyu', 0.47) === 's4', 'S4 미완성 경계: .46→S3, .47→S4');
var stD0 = P.normalize({ pieces: { beomgyu: 4, s2_beomgyu: 4, s3_beomgyu: 4, s4_beomgyu: 4 } });
var pD0 = P.seasonProb(stD0, 'beomgyu');
ok(pD0.s1 === 25 && pD0.s2 === 25 && pD0.s3 === 25 && pD0.s4 === 25, '넷 다 완성 → 25%씩 균등');
var dc = P.drawCard(0.97, 0.9);
ok(dc.member.id === 'hueningkai' && dc.season === 's4' && dc.card.id === 's4_hueningkai', 'drawCard(0.97, 0.9): 휴닝카이 · 넷 다 미완성 → S4');
reset();
var acc = { s1: 0, s2: 0, s3: 0, s4: 0 }; var seed = 987654321;
function rnd(){ seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }
var stD = P.normalize({ pieces: { beomgyu: 4 } });
for (var i = 0; i < 40000; i++) { acc[P.pickSeason(stD, 'beomgyu', rnd())]++; }
ok(Math.abs(acc.s2 / 40000 - 0.30) < 0.01 && Math.abs(acc.s3 / 40000 - 0.30) < 0.01 && Math.abs(acc.s4 / 40000 - 0.31) < 0.01 && Math.abs(acc.s1 / 40000 - 0.09) < 0.01, 'S1 완성 분포 근사 (S1 9% · S2 30% · S3 30% · S4 31% → ' + [acc.s1, acc.s2, acc.s3, acc.s4].map(function(x){ return (100*x/40000).toFixed(1); }).join('/') + ')');
var cardS3 = P.cardOf('yeonjun', 's3'), cardS4 = P.cardOf('soobin', 's4'), cardBad = P.cardOf('beomgyu', 'bogus');
ok(cardS3 && cardS3.id === 's3_yeonjun' && cardS3.img === 'images/poca/s3-yeonjun.webp' && cardS4 && cardS4.id === 's4_soobin' && cardBad && cardBad.id === 'beomgyu', 'cardOf: 시즌 3·4 일반화 + 알 수 없는 시즌은 S1');

/* ── 4) v1 하위 호환 마이그레이션 ── */
setRaw({ v: 1, pieces: { beomgyu: 5, taehyun: 2, soobin: 4, yeonjun: 0, hueningkai: 9 },
  awardedQuestions: { SC101: { member: 'beomgyu', at: 111 }, KR104: true },
  completedCount: 5, history: [{ code: 'SC101', member: 'beomgyu', completed: true, at: 111 }] });
var m = P.getState();
ok(m.v === 2, '마이그레이션: v → 2');
ok(m.pieces.beomgyu === 4 && m.dup.beomgyu === 1, 'v1 beomgyu 5조각 → 완성 4 + 여분 중복 1 보존');
ok(m.pieces.taehyun === 2 && m.dup.taehyun === 0, 'v1 taehyun 2조각 → 2/4 유지');
ok(m.pieces.soobin === 4 && m.dup.soobin === 0, 'v1 soobin 4조각 → 완성 4');
ok(m.pieces.hueningkai === 4 && m.dup.hueningkai === 5, 'v1 hueningkai 9조각 → 완성 4 + 여분 중복 5 보존');
ok(P.CARDS.filter(function(c){ return c.season !== 's1'; }).every(function(c){ return m.pieces[c.id] === 0 && m.dup[c.id] === 0; }), '시즌 2~4 카드 15장은 0에서 시작');
ok(m.completedCount === 3 && P.totalCompleted() === 3, 'completedCount 재계산 3장');
ok(P.totalDup() === 6 && P.totalPieces() === 20, 'totalDup 6 · totalPieces 20 (4+1+2+4+4+5)');
ok(!!m.awardedQuestions.SC101 && !!m.awardedQuestions.KR104, 'v1 awardedQuestions 키 보존(SC101·KR104)');
ok(m.history.length === 1 && m.history[0].code === 'SC101', 'v1 history 보존');
var migUp = P.upgradeSpecial('hueningkai');
ok(migUp.ok && migUp.dupLeft === 1 && P.getState().special.hueningkai === true, '마이그레이션 여분 중복으로 즉시 스페셜 업그레이드 가능 (5→1, special)');
setRaw({ v: 1, pieces: { soobin: 3 }, awardedQuestions: ['sc201', ' kr202 '] });
var m2 = P.getState();
ok(!!m2.awardedQuestions.SC201 && !!m2.awardedQuestions.KR202, 'v1 배열 awardedQuestions → 대문자 키 정규화');

/* ── 5) 추첨·중복 누적·스페셜 업그레이드 ── */
reset();
var a1 = P.award('T1', { rand: 0.1, seasonRand: 0.1 });
ok(a1 && a1.member === 'beomgyu' && a1.season === 's1' && a1.card === 'beomgyu' && a1.progress === 1 && !a1.completed && !a1.duplicate, 'T1: 범규 S1 1/4 (rand .1/.1)');
ok(a1.seasonTag === 'S1' && a1.seasonTitle === 'Perfect Storm' && a1.img === 'images/poca/beomgyu.webp', '결과에 S1 메타·이미지 포함');
ok(P.award('T1', { rand: 0.1, seasonRand: 0.1 }) === null && P.award(' t1 ') === null, '같은 문제 코드 재지급 차단');
var a2 = P.award('T2', { rand: 0.1, seasonRand: 0.9 });
ok(a2 && a2.season === 's4' && a2.card === 's4_beomgyu' && a2.progress === 1, 'T2: 넷 다 미완성 25%씩, seasonRand .9 → 범규 S4 1/4');
P.award('T3', { rand: 0.1, seasonRand: 0.1 });
P.award('T4A', { rand: 0.1, seasonRand: 0.1 });
ok(P.getState().pieces.beomgyu === 3 && !P.getState().special.beomgyu, 'T4A: 범규 S1 3/4');
var a4 = P.award('T4', { rand: 0.1, seasonRand: 0.1 });
ok(a4 && a4.completed && a4.progress === 4 && a4.completedCount === 1 && !a4.duplicate, 'T4: 범규 S1 4/4 완성 (completedCount 1)');
// 이제 범규 S1 완성 → weights 3·10·10·10 → S2·S3 30% · S4 31%
ok(P.seasonProb(P.getState(), 'beomgyu').s2 === 30 && P.seasonProb(P.getState(), 'beomgyu').s4 === 31, '범규 S1 완성 후 → S2 30% · S4 31%');
var a5 = P.award('T5', { rand: 0.1, seasonRand: 0.9 });
ok(a5 && a5.card === 's4_beomgyu' && a5.progress === 2 && !a5.completed, 'T5: seasonRand .9 → S4 31% 구간 → S4 2/4');
var d1 = P.award('T6', { rand: 0.1, seasonRand: 0.08 });
ok(d1 && d1.duplicate && !d1.completed && d1.dupCount === 1 && d1.progress === 4 && d1.card === 'beomgyu', 'T6: 완성 카드에 추가 조각 → 여분 중복 +1 (진행도 유지 4/4)');
ok(P.getState().pieces.beomgyu === 4 && P.getState().dup.beomgyu === 1 && P.getState().completedCount === 1, '저장: pieces 4 유지 · dup 1 · completedCount 1 유지');
P.award('T7', { rand: 0.1, seasonRand: 0.08 });
P.award('T8', { rand: 0.1, seasonRand: 0.08 });
ok(P.getState().dup.beomgyu === 3, '중복 누적 dup 3');
var up3 = P.upgradeSpecial('beomgyu');
ok(!up3.ok && up3.reason === 'not_enough_dup' && up3.need === 1, '중복 3개 → 업그레이드 불가 (1개 부족)');
P.award('T9', { rand: 0.1, seasonRand: 0.08 });
ok(P.getState().dup.beomgyu === 4, '중복 누적 dup 4');
var up4 = P.upgradeSpecial('beomgyu');
ok(up4.ok && up4.dupLeft === 0 && P.getState().special.beomgyu === true && P.totalSpecial() === 1, '중복 4개 → 스페셜 홀로그램 업그레이드 (dup 0 · special true)');
ok(P.upgradeSpecial('beomgyu').reason === 'already_special', '이미 스페셜인 카드 → already_special');
ok(P.upgradeSpecial('taehyun').reason === 'not_complete', '미완성 카드 → not_complete');
ok(P.getState().v === 2 && P.getState().awardedQuestions.T9.card === 'beomgyu', '저장 v2 스키마 · awardedQuestions에 card/season 기록');

/* ── 6) 🔁 중복 4조각 → 원하는 카드 교환 ── */
setRaw({ v: 2, pieces: { beomgyu: 4, taehyun: 4, soobin: 3, s2_hueningkai: 0 }, dup: { beomgyu: 3, taehyun: 1 }, special: {} });
ok(P.totalDup() === 4 && P.canExchange(P.getState()), '교환 준비: 전체 여분 중복 4');
var ex1 = P.exchangeDup('soobin');
ok(ex1.ok && ex1.pieces === 4 && ex1.completed === true && !ex1.duplicate, '교환 → 미완성 수빈(3/4) 조각 +1 → 4/4 자동 완성');
ok(ex1.totalDupLeft === 0 && P.getState().dup.beomgyu === 0 && P.getState().dup.taehyun === 0, '교환 차감: 중복 많은 범규 3 + 태현 1 → 0');
ok(ex1.deducted.length === 2 && ex1.deducted[0].card === 'beomgyu' && ex1.deducted[0].n === 3 && ex1.deducted[1].card === 'taehyun' && ex1.deducted[1].n === 1, '차감 순서: 중복 많은 카드부터 (범규 3 → 태현 1)');
ok(ex1.completedCount === 3 && P.getState().special.soobin !== true, '완성 카드 3장 · 스페셜과 무관');
ok(!P.exchangeDup('yeonjun').ok && P.exchangeDup('yeonjun').reason === 'not_enough_dup', '중복 0 → 교환 불가');
setRaw({ v: 2, pieces: { beomgyu: 4, taehyun: 4, s2_yeonjun: 0 }, dup: { beomgyu: 2, taehyun: 3 } });
var ex2 = P.exchangeDup('beomgyu');
ok(ex2.ok && ex2.duplicate === true && ex2.dupCount === 2 && P.getState().dup.beomgyu === 2, '완성 카드 교환 → 여분 중복 +1 (범규 2→1 차감 후 +1 = 2)');
ok(P.getState().dup.taehyun === 0 && ex2.totalDupLeft === 2 && ex2.deducted[0].card === 'taehyun' && ex2.deducted[0].n === 3 && ex2.deducted[1].card === 'beomgyu' && ex2.deducted[1].n === 1, '차감: 태현 3 → 범규 1 (남은 여분 2)');
setRaw({ v: 2, pieces: { beomgyu: 4 }, dup: { beomgyu: 4 }, special: { beomgyu: true } });
var ex3 = P.exchangeDup('s2_hueningkai');
ok(ex3.ok && ex3.pieces === 1 && P.getState().pieces.s2_hueningkai === 1 && P.getState().special.beomgyu === true, '시즌 2 카드(휴닝카이 SSR)도 교환 대상 · 스페셜 유지');
setRaw({ v: 2, pieces: { beomgyu: 4 }, dup: { beomgyu: 4 }, special: {} });
var ex4 = P.exchangeDup('s3_yeonjun');
ok(ex4.ok && ex4.pieces === 1 && P.getState().pieces.s3_yeonjun === 1 && ex4.seasonTag === 'S3', '시즌 3 카드(s3_yeonjun) 교환 대상 · seasonTag S3');
setRaw({ v: 2, pieces: { beomgyu: 4 }, dup: { beomgyu: 4 }, special: {} });
var ex5 = P.exchangeDup('s4_hueningkai');
ok(ex5.ok && ex5.pieces === 1 && P.getState().pieces.s4_hueningkai === 1 && ex5.seasonTag === 'S4', '시즌 4 카드(s4_hueningkai) 교환 대상 · seasonTag S4');

/* ── 7) 보상 카운터 분리 (ENG_STREAK_* 제외) ── */
setRaw({ v: 2, pieces: { beomgyu: 4 }, dup: { beomgyu: 6 }, special: { beomgyu: true },
  awardedQuestions: { SC101: { member: 'beomgyu', at: 1 }, KR104: { member: 'taehyun', at: 2 }, ENG_STREAK_1: {}, ENG_STREAK_2: {}, ENG_STREAK_3: {}, ENG_RETRO_1: {}, ENG_RETRO_2: {}, ENG_RETRO_6: {} } });
var rc = P.rewardCounts();
ok(rc.main === 2 && rc.bonus === 6 && rc.total === 8, 'rewardCounts: 국어·과학 2 · 영어 6 (ENG_STREAK_* + ENG_RETRO_* 합 8)');
P.openBinder();
var bh = document.getElementById('poca-root').innerHTML;
ok(bh.indexOf('국어·과학 2/46') >= 0 && bh.indexOf('영어 <b>6개</b>') >= 0 && bh.indexOf('영어 보너스') < 0, '바인더: 보상 문항 분리 표시 (국어·과학 2/46 · 영어 6개 · ‘영어 보너스’ 없음)');
ok(bh.indexOf('여분 중복 <b>6개</b>') >= 0, '바인더: 여분 중복 6개 표시');
ok(bh.indexOf('전체 (20)') >= 0 && bh.indexOf('시즌 1 · Perfect Storm (5)') >= 0 && bh.indexOf('시즌 2 · 7TH YEAR (5)') >= 0 && bh.indexOf('시즌 3 · STAR 2019 (5)') >= 0 && bh.indexOf('시즌 4 · LULLABY (5)') >= 0, '시즌 탭 5종: 전체 (20) / 시즌 1~4 각 (5)');
ok(bh.indexOf('TXT POCA BINDER · 시즌 1 ~ 시즌 4') >= 0 && bh.indexOf('미완성 시즌 1.0 : 완성 시즌 0.3') >= 0, '바인더 kicker·규칙 문구 시즌 1~4 가중치');
ok(bh.indexOf('완성 1 · ★1') >= 0 && bh.indexOf('완성 0 · ★0') >= 0, '시즌 탭 완성 수/스페셜 수 배지');
ok((bh.match(/class="poca-card /g) || []).length === 20, '전체 탭: 카드 20장');
ok((bh.match(/poca-season-chip /g) || []).length >= 20 && bh.indexOf('poca-card g-n complete special') >= 0 && bh.indexOf('poca-season-chip s3') >= 0 && bh.indexOf('poca-season-chip s4') >= 0, '카드마다 시즌 칩(S1~S4) · 스페셜 카드 special 클래스');
ok(bh.indexOf('poca-special-ring') >= 0 && bh.indexOf('poca-special-gloss') >= 0 && bh.indexOf('★ SPECIAL') >= 0, '스페셜 카드: 무지개·골드 링 + 광택 + ★ SPECIAL 배지');
ok(bh.indexOf('🔁 중복 4조각 → 원하는 멤버 1조각 교환') >= 0 && bh.indexOf('data-poca-action="exchange-open"') >= 0, '여분 중복 4 이상 → 교환 패널 활성');
ok(bh.indexOf('http') < 0 && bh.indexOf('url(\'images/poca/s2-beomgyu.webp\')') >= 0, '바인더 HTML: 외부 URL 없음 · S2 이미지 상대경로');
ok(P.homeEntryHTML().indexOf('국어·과학 2/46 · 영어 6개') >= 0, '홈 진입 카드: 국어·과학 2/46 · 영어 6개 분리 표기');

/* 시즌 탭 필터 */
clickAction({ 'data-poca-action': 'season', 'data-season': 's2' });
var bh2 = document.getElementById('poca-root').innerHTML;
ok((bh2.match(/class="poca-card /g) || []).length === 5 && bh2.indexOf('data-m="s2_beomgyu"') >= 0 && bh2.indexOf('data-m="beomgyu"') < 0, '시즌 2 탭: 카드 5장 (s2_*)');
clickAction({ 'data-poca-action': 'season', 'data-season': 's1' });
var bh3 = document.getElementById('poca-root').innerHTML;
ok((bh3.match(/class="poca-card /g) || []).length === 5 && bh3.indexOf('data-m="beomgyu"') >= 0 && bh3.indexOf('data-m="s2_beomgyu"') < 0, '시즌 1 탭: 카드 5장');
clickAction({ 'data-poca-action': 'season', 'data-season': 's3' });
var bh3s = document.getElementById('poca-root').innerHTML;
ok((bh3s.match(/class="poca-card /g) || []).length === 5 && bh3s.indexOf('data-m="s3_beomgyu"') >= 0 && bh3s.indexOf('data-m="s2_beomgyu"') < 0 && bh3s.indexOf('url(\'images/poca/s3-beomgyu.webp\')') >= 0, '시즌 3 탭: 카드 5장 (s3_* · s3 이미지)');
clickAction({ 'data-poca-action': 'season', 'data-season': 's4' });
var bh3t = document.getElementById('poca-root').innerHTML;
ok((bh3t.match(/class="poca-card /g) || []).length === 5 && bh3t.indexOf('data-m="s4_hueningkai"') >= 0 && bh3t.indexOf('data-m="s3_beomgyu"') < 0 && bh3t.indexOf('url(\'images/poca/s4-hueningkai.webp\')') >= 0, '시즌 4 탭: 카드 5장 (s4_* · s4 이미지)');
clickAction({ 'data-poca-action': 'season', 'data-season': 'all' });
ok((document.getElementById('poca-root').innerHTML.match(/class="poca-card /g) || []).length === 20, '전체 탭 복귀: 20장');

/* 스페셜 카드 확대 모달 */
clickAction({ 'data-poca-action': 'card', 'data-m': 'beomgyu' });
var zh = document.getElementById('poca-root').innerHTML;
ok(zh.indexOf('포카 크게 보기') >= 0 && zh.indexOf('poca-zoom-card g-n complete special') >= 0, '스페셜 카드 탭 → 확대 모달 special 클래스');
ok(zh.indexOf('★ SPECIAL') >= 0 && zh.indexOf('poca-special-ring') >= 0 && zh.indexOf('홀로그램 테두리 적용 완료') >= 0, '확대 모달: ★ SPECIAL 배지 · 홀로그램 링 · 적용 완료 문구');
ok(zh.indexOf('data-poca-action="upgrade"') < 0, '이미 스페셜 → 업그레이드 버튼 없음');
clickAction({ 'data-poca-action': 'close' });
ok(document.getElementById('poca-root').innerHTML.indexOf('포카 바인더') >= 0, '확대 모달 닫기 → 바인더 복귀');
P.closeLayer();

/* ── 8) 업그레이드 버튼(확대 모달) · 교환 모달 흐름 ── */
setRaw({ v: 2, pieces: { beomgyu: 4, taehyun: 4 }, dup: { beomgyu: 4, taehyun: 2 }, special: {} });
P.openBinder();
clickAction({ 'data-poca-action': 'card', 'data-m': 'beomgyu' });
var zh2 = document.getElementById('poca-root').innerHTML;
ok(zh2.indexOf('✨ 스페셜 홀로그램 업그레이드 (중복 4조각)') >= 0 && zh2.indexOf('data-poca-action="upgrade"') >= 0 && !/data-poca-action="upgrade"[^>]*\sdisabled/.test(zh2) && zh2.indexOf('aria-disabled="false"') >= 0, '중복 4개 완성 카드: 업그레이드 버튼 활성');
clickAction({ 'data-poca-action': 'upgrade', 'data-c': 'beomgyu' });
var zh3 = document.getElementById('poca-root').innerHTML;
ok(P.getState().special.beomgyu === true && P.getState().dup.beomgyu === 0 && P.getState().dup.taehyun === 2, '업그레이드 탭 → special true · dup 4 차감 (범규 0, 태현 2 유지)');
ok(zh3.indexOf('스페셜 홀로그램 업그레이드 완료') >= 0 && zh3.indexOf('poca-zoom-card g-n complete special') >= 0, '업그레이드 후 확대 모달: 완료 플래시 + special');
clickAction({ 'data-poca-action': 'close' });
var bh4 = document.getElementById('poca-root').innerHTML;
ok(bh4.indexOf('poca-card g-n complete special') >= 0 && bh4.indexOf('완성 2 · ★1') >= 0, '바인더 복귀: 스페셜 타일 · 배지 ★1');
ok(bh4.indexOf('여분 중복 2/4') >= 0 || bh4.indexOf('여분 중복 2') >= 0, '여분 2개 → 교환 패널 잠김 안내 (2/4)');
clickAction({ 'data-poca-action': 'card', 'data-m': 'taehyun' });
var zh4 = document.getElementById('poca-root').innerHTML;
ok(zh4.indexOf('여분 중복 2/4 — 2개 더 모으면 업그레이드!') >= 0 && /data-poca-action="upgrade"[^>]*disabled/.test(zh4), '중복 2개: 버튼 비활성 + 2/4 안내');
clickAction({ 'data-poca-action': 'close' });
setRaw({ v: 2, pieces: { beomgyu: 4 }, dup: { beomgyu: 4 }, special: {} });
P.openBinder();
clickAction({ 'data-poca-action': 'exchange-open' });
var xh = document.getElementById('poca-root').innerHTML;
ok(xh.indexOf('중복 4조각 → 원하는 멤버 1조각 교환') >= 0 && (xh.match(/poca-ex-row/g) || []).length === 20, '교환 모달: 카드 20장 선택지');
ok(xh.indexOf('시즌 3 · STAR 2019') >= 0 && xh.indexOf('시즌 4 · LULLABY') >= 0 && xh.indexOf('url(\'images/poca/s3-beomgyu.webp\')') >= 0, '교환 모달: 시즌 3·4 그룹/썸네일');
ok(xh.indexOf('여분 중복 <b>4개</b> 중 <b>4개</b>') >= 0 && xh.indexOf('미완성 카드') >= 0 && xh.indexOf('완성 카드') >= 0, '교환 모달 안내 문구(차감 4 · 미완성/완성 규칙)');
ok(xh.indexOf('지금 <b>1회</b> 교환 가능') >= 0 && !/poca-ex-row[^>]*\sdisabled/.test(xh), '교환 모달: 교환 가능 1회 · 버튼 활성');
clickAction({ 'data-poca-action': 'exchange-pick', 'data-c': 's2_hueningkai' });
var xh2 = document.getElementById('poca-root').innerHTML;
ok(P.getState().pieces.s2_hueningkai === 1 && P.getState().dup.beomgyu === 0, '교환 탭 → 휴닝카이 S2 조각 +1 · 중복 4 차감');
ok(xh2.indexOf('poca-exchange') >= 0 && xh2.indexOf('포카 바인더') < 0, '교환 1회 후에도 교환 창 유지(바인더로 바로 닫히지 않음)');
ok(xh2.indexOf('poca-ex-result') >= 0 && xh2.indexOf('방금 교환 — 조각 +1') >= 0 && xh2.indexOf('휴닝카이') >= 0 && xh2.indexOf('1/4 조각') >= 0, '교환 직후 결과 배너: 휴닝카이 조각 +1 · 1/4');
ok(xh2.indexOf('여분 중복 <b>0개</b>') >= 0 && xh2.indexOf('교환 가능 0회') >= 0 && xh2.indexOf('여분 중복을 모두 교환했어요') >= 0, '남은 여분 0 · 교환 가능 0회 · 모두 교환 안내');
ok((xh2.match(/poca-ex-row[^>]*\sdisabled/g) || []).length === 20, '0회 → 교환 버튼 20개 비활성(disabled)');
clickAction({ 'data-poca-action': 'exchange-pick', 'data-c': 'beomgyu' });
ok(P.getState().pieces.beomgyu === 4 && P.getState().dup.beomgyu === 0 && P.totalDup() === 0, '0회 상태에서 교환 시도 → 상태 불변');
clickAction({ 'data-poca-action': 'close' });
var bh5 = document.getElementById('poca-root').innerHTML;
ok(bh5.indexOf('포카 바인더') >= 0 && bh5.indexOf('중복 4조각 교환 완료') >= 0 && bh5.indexOf('휴닝카이 S2 조각 1/4') >= 0, '교환 창 닫기 → 바인더: 완료 플래시 표시');
P.closeLayer();
ok(document.getElementById('poca-root').innerHTML === '', '바인더 닫기 → 레이어 비움');

/* ── 8b) 연속 교환: dup 12 → 3회 연달아 교환해도 창 유지 · 완성 배너 🎊 · 0회 도달 시 비활성 ── */
setRaw({ v: 2, pieces: { s2_soobin: 3 }, dup: { beomgyu: 6, taehyun: 6 }, special: {} });
P.openBinder();
clickAction({ 'data-poca-action': 'exchange-open' });
var cx0 = document.getElementById('poca-root').innerHTML;
ok(cx0.indexOf('지금 <b>3회</b> 교환 가능') >= 0 && cx0.indexOf('is-idle') >= 0, '연속 교환: dup 12 → 지금 3회 교환 가능 · 결과 자리 안내');
clickAction({ 'data-poca-action': 'exchange-pick', 'data-c': 's2_soobin' });
var cx1 = document.getElementById('poca-root').innerHTML;
ok(P.getState().pieces.s2_soobin === 4 && cx1.indexOf('poca-exchange') >= 0, '연속 1회: 수빈 S2 4/4 완성 · 창 유지');
ok(cx1.indexOf('🎊 방금 교환 — 포카 완성!') >= 0 && cx1.indexOf('is-complete') >= 0, '완성 교환 → 결과 배너 🎊 포카 완성');
ok(cx1.indexOf('여분 중복 <b>8개</b>') >= 0 && cx1.indexOf('지금 <b>2회</b> 교환 가능') >= 0, '1회 후: 여분 8개 · 2회 교환 가능');
clickAction({ 'data-poca-action': 'exchange-pick', 'data-c': 'beomgyu' });
clickAction({ 'data-poca-action': 'exchange-pick', 'data-c': 'taehyun' });
var cx3 = document.getElementById('poca-root').innerHTML;
ok(P.getState().pieces.beomgyu === 1 && P.getState().pieces.taehyun === 1 && P.getState().dup.beomgyu === 0 && P.getState().dup.taehyun === 0, '연속 3회: 범규 1/4 · 태현 1/4 · dup 0');
ok(cx3.indexOf('poca-exchange') >= 0 && cx3.indexOf('여분 중복 <b>0개</b>') >= 0 && cx3.indexOf('교환 가능 0회') >= 0 && cx3.indexOf('여분 중복을 모두 교환했어요') >= 0, '3회 후: 창 유지 · 여분 0개 · 0회 · 모두 교환 안내');
ok((cx3.match(/poca-ex-row[^>]*\sdisabled/g) || []).length === 20, '3회 후: 교환 버튼 20개 비활성');
clickAction({ 'data-poca-action': 'close' });
ok(document.getElementById('poca-root').innerHTML.indexOf('포카 바인더') >= 0, '교환 창 닫기 → 바인더');
P.closeLayer();

/* ── 9) 획득 팝업: 시즌 배지 · 중복/완성 안내 ── */
reset();
var w1 = P.award('W1', { rand: 0.1, seasonRand: 0.9 });   // S4 1/4
P.showAward(w1);
var ah = document.getElementById('poca-root').innerHTML;
ok(ah.indexOf('새 포카 조각') >= 0 && ah.indexOf('S4') >= 0 && ah.indexOf('시즌 4 · LULLABY') >= 0 && ah.indexOf("url('images/poca/s4-beomgyu.webp')") >= 0, '획득 팝업(S4 1/4): 시즌 배지 S4 · 시즌 4 · LULLABY · S4 이미지');
ok(ah.indexOf('다음 조각까지 3개 · 4조각 모으면 포카 1장 완성!') >= 0 && ah.indexOf('여분 중복') < 0, '획득 팝업(미완성 1/4): 다음 조각 안내만 · 여분 중복 문구 없음');
P.award('W2', { rand: 0.1, seasonRand: 0.9 });
P.award('W3', { rand: 0.1, seasonRand: 0.9 });
var w4 = P.award('W4', { rand: 0.1, seasonRand: 0.9 });
P.showAward(w4);
var ah4 = document.getElementById('poca-root').innerHTML;
ok(w4.completed && ah4.indexOf('포카 완성') >= 0 && ah4.indexOf('완성! 4/4') >= 0 && ah4.indexOf('시즌 4 · LULLABY') >= 0 && ah4.indexOf('S4 포카 1장 완성') >= 0 && ah4.indexOf('완성 카드로 도감에 등록! 이 카드 조각이 더 나오면 여분 중복 +1 · 4개 모으면 스페셜 업그레이드 or 교환') >= 0, '완성 팝업(S4): 축하 · 완성! 4/4 · S4 배지 · 중복 안내');
ok((ah4.match(/poca-q q\d open/g) || []).length === 4 && ah4.indexOf('poca-holo') >= 0, '완성 팝업: 2×2 다 열림 + 홀로그램');
var w5 = P.award('W5', { rand: 0.1, seasonRand: 0.9 });
P.showAward(w5);
var ah5 = document.getElementById('poca-root').innerHTML;
ok(w5.duplicate && ah5.indexOf('여분 중복 조각!') >= 0 && ah5.indexOf('여분 중복 +1 · 총 1개') >= 0 && ah5.indexOf('여분 중복 조각 +1! 4개 모으면') >= 0, '여분 중복 팝업: 여분 중복 +1 · 총 1개 안내');
P.closeLayer();
out;
''')
res = json.loads(ctx.eval('JSON.stringify(out)'))
print('\n'.join(res['checks']))

# ── 10) omr VocabCore.Poca 교차 호환 (같은 localStorage 스토어 공유) ──
ctx.eval("globalThis.window = globalThis;")
_omr_src = open(os.path.join(OMR, "vocab.js"), encoding="utf-8").read()
# document를 shadowing해 앱 초기화(브라우저 전용)는 건너뛰고 VocabCore.Poca만 노출시킨다
ctx.eval("(function(){ var document; " + _omr_src + "\n})();")
res2 = ctx.eval(r'''
var out = { checks: [], fail: 0 };
function ok(cond, msg){ out.checks.push((cond ? 'PASS ' : 'FAIL ') + msg); if(!cond) out.fail++; }
var P = window.Poca;
var V = window.VocabCore.Poca;
ok(!!V, 'omr VocabCore.Poca 로드');
ok(V.STORE_KEY === 'study_lab_poca_v1' && P.STORE_KEY === 'study_lab_poca_v1', '저장 키 동일: study_lab_poca_v1');
ok(V.CARDS.length === 20 && V.CARDS.filter(function(c){ return c.season === 's4'; }).length === 5 && V.CARDS.filter(function(c){ return c.season === 's3'; }).length === 5 && V.CARDS.filter(function(c){ return c.season === 's4'; }).length === 5, 'omr 카탈로그도 20장 (시즌 1~4 각 5장)');
ok(V.cardById('s3_yeonjun').img === 'assets/poca/s3-yeonjun.webp' && V.cardById('s4_soobin').img === 'assets/poca/s4-soobin.webp', 'omr 시즌 3·4 이미지 경로 assets/poca/*');
ok(V.cardById('s2_hueningkai').img === 'assets/poca/s2-hueningkai.webp' && V.cardById('beomgyu').img === 'assets/poca/beomgyu.webp', 'omr 이미지 경로 assets/poca/*');
ok(V.MEMBERS.map(function(m){ return m.prob; }).join(',') === '40,25,20,10,5', 'omr 확률 동일 40/25/20/10/5');
ok(JSON.stringify(V.seasonProb(V.normalize({ pieces: { beomgyu: 4 } }), 'beomgyu')) === JSON.stringify({ s1: 9, s2: 30, s3: 30, s4: 31 }) && JSON.stringify(P.seasonProb(P.normalize({ pieces: { beomgyu: 4 } }), 'beomgyu')) === JSON.stringify({ s1: 9, s2: 30, s3: 30, s4: 31 }), 'study-lab·omr 시즌 확률 동일 (S1 완성 → 9/30/30/31)');

/* omr 정답 20개 누적 → 시즌 2 휴닝카이(SSR) 조각 1개 지급 */
store = {}; P.reload();
var r0 = V.recordCorrect(18, { rand: 0.97, seasonRand: 0.9 });
ok(r0.streak === 19 && r0.piece === null, 'omr: 19번째 정답 → streak 19 · 조각 없음');
var r1 = V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
ok(r1.streak === 0 && r1.piece && r1.piece.code === 'ENG_STREAK_1' && r1.piece.member === 'hueningkai' && r1.piece.season === 's4' && r1.piece.card === 's4_hueningkai' && r1.piece.progress === 1, 'omr: 20번째 정답 → ENG_STREAK_1 · 휴닝카이 S4 1/4');
P.reload();
var shared = P.getState();
ok(shared.pieces.s4_hueningkai === 1 && shared.awardedQuestions.ENG_STREAK_1.card === 's4_hueningkai' && shared.awardedQuestions.ENG_STREAK_1.season === 's4', 'study-lab이 omr 저장을 같은 스키마로 읽음 (S4 휴닝카이 1/4)');

/* study-lab 지급 → omr이 읽음 */
var s1 = P.award('SC101', { rand: 0.1, seasonRand: 0.1 });
var vst = V.load();
ok(s1 && s1.card === 'beomgyu' && vst.pieces.beomgyu === 1 && !!vst.awardedQuestions.SC101 && vst.awardedQuestions.SC101.card === 'beomgyu', 'omr이 study-lab 지급(SC101 · 범규 S1)을 읽음');

/* omr로 같은 카드 완성 + 중복까지 */
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
var rc4 = V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
ok(rc4.piece.completed === true && rc4.piece.dupCount === 0 && rc4.piece.card === 's4_hueningkai', 'omr: s4_hueningkai 4/4 완성');
var rc5 = V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
ok(rc5.piece.duplicate === true && rc5.piece.dupCount === 1 && rc5.piece.progress === 4, 'omr: 완성 카드 추가 조각 → 여분 중복 +1');
P.reload();
ok(P.getState().dup.s4_hueningkai === 1 && P.getState().completedCount === 1, 'study-lab이 omr 중복 dup 1 · completedCount 1을 읽음');
ok(P.getState().dupSeq.s4_hueningkai === 1 && V.load().dupSeq.s4_hueningkai === 1, 'dupSeq: omr 중복 적립 → 번호 +1 · study-lab도 같은 번호를 읽음');

/* study-lab 스페셜 업그레이드 → omr이 읽음 */
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
ok(V.load().dup.s4_hueningkai === 4, 'omr: 중복 4개 누적');
P.reload();
var upo = P.upgradeSpecial('s4_hueningkai');
var vst2 = V.load();
ok(upo.ok && vst2.special.s4_hueningkai === true && vst2.dup.s4_hueningkai === 0 && V.summary().special === 1, 'study-lab 스페셜 업그레이드 → omr이 special true · dup 0 · summary.special 1 로 읽음');
ok(!V.upgradeSpecial('s4_hueningkai').ok, 'omr 쪽 upgradeSpecial도 이미 스페셜이면 거부');

/* omr 교환 → study-lab이 읽음 */
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
V.recordCorrect(19, { rand: 0.97, seasonRand: 0.9 });
ok(V.load().dup.s4_hueningkai === 4, 'omr: 중복 4개 누적');
var exv = V.exchangeDup('soobin');
ok(exv.ok && exv.pieces === 1 && exv.completed === false && exv.duplicate === false && exv.totalDupLeft === 0, 'omr: 중복 4개 → 교환(미완성 수빈 조각 +1 · dup 0)');
ok(P.reload() === undefined && P.getState().pieces.soobin === 1 && P.getState().dup.s4_hueningkai === 0, 'study-lab이 omr 교환 결과(수빈 1/4 · 휴닝카이 dup 0)를 읽음');
ok(P.getState().dupSeq.s4_hueningkai === 10 && V.load().dupSeq.s4_hueningkai === 10, 'dupSeq: omr 교환 차감까지 누적 번호 10 (적립 4 + 업그레이드 1 + 적립 4 + 교환 차감 1)');

/* 같은 raw → 두 모듈 normalize 결과 동일 */
var raw = { v: 1, pieces: { beomgyu: 7, soobin: 3, hueningkai: 4 }, awardedQuestions: { SC101: { member: 'beomgyu', at: 1 }, ENG_STREAK_1: {} }, history: [{ code: 'SC101' }] };
var nA = JSON.stringify(P.normalize(raw));
var nB = JSON.stringify(V.normalize(raw));
ok(nA === nB, '같은 raw(v1) → study-lab·omr normalize 결과 완전 동일');
var raw2 = { v: 2, pieces: { beomgyu: 4, s2_taehyun: 2 }, dup: { beomgyu: 3 }, special: { beomgyu: true }, awardedQuestions: { SC101: {}, ENG_STREAK_9: {} } };
ok(JSON.stringify(P.normalize(raw2)) === JSON.stringify(V.normalize(raw2)), '같은 raw(v2) → normalize 결과 완전 동일 (special/dup 포함)');
out;
''')
res2 = json.loads(ctx.eval('JSON.stringify(out)'))
print('\n'.join(res2['checks']))

total_fail = res['fail'] + res2['fail']
print('TOTAL: %d  FAIL: %d' % (len(res['checks']) + len(res2['checks']), total_fail))
if total_fail:
    sys.exit(1)
