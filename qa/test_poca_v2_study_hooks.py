import quickjs, json, os, sys
ROOT = os.environ.get('STUDY_LAB_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ctx = quickjs.Context()
ctx.eval(r'''
var store = {};
var localStorage = {
  getItem: function(k){ return Object.prototype.hasOwnProperty.call(store,k) ? store[k] : null; },
  setItem: function(k,v){ store[k] = String(v); },
  removeItem: function(k){ delete store[k]; }
};
var window = globalThis;
var toastLog = [];
var goHomeLog = 0;
var geminiKeyVal = '';
window.StudyLab = {
  toast: function(m){ toastLog.push(m); },
  goHome: function(){ goHomeLog++; },
  geminiKey: function(){ return geminiKeyVal; },
  geminiModel: function(){ return 'gemini-3.5-flash-lite'; },
  esc: function(s){ return String(s); }
};
var dl = {};
var appEl = { className: '', innerHTML: '' };
var rootEl = { id: 'poca-root', innerHTML: '', querySelector: function(){ return null; } };
var document = {
  readyState: 'complete',
  addEventListener: function(type, fn){ (dl[type] = dl[type] || []).push(fn); },
  getElementById: function(id){
    if (id === 'app') return appEl;
    if (id === 'poca-root') return rootEl;
    return null;
  },
  createElement: function(){ return rootEl; },
  body: { appendChild: function(){} },
  dispatchEvent: function(e){ (dl[e.type] || []).forEach(function(fn){ fn(e); }); }
};
var setTimeout = function(){ return 0; };
var clearTimeout = function(){};
var windowScrollY = 0;
window.scrollTo = function(){};
window.scrollY = 0;
window.matchMedia = function(){ return { matches: false, addEventListener: function(){} }; };
window.StudyGemini = { gradeEssay: function(opts){ return Promise.resolve({ level: '중', score: 0.5, criteria: [{index:1,met:true,note:'a'},{index:2,met:true,note:'b'},{index:3,met:false,note:'c'}], feedback: 'ok', model: 'mock-model' }); }, askQuestion: function(){ return Promise.resolve({answer:'a', model:'m'}); } };
var U = {};
function fireClick(el){
  var target = {
    closest: function(sel){
      if (sel === '[data-st-action]') return el.dataset && el.dataset.stAction ? el : null;
      if (sel === '[data-study-open]') return el.dataset && el.dataset.studyOpen ? el : null;
      return null;
    },
    matches: function(){ return false; },
    getAttribute: function(){ return null; }
  };
  document.dispatchEvent({ type: 'click', target: target });
}
function fireChange(el){
  document.dispatchEvent({ type: 'change', target: el });
}
function fireInput(el){
  document.dispatchEvent({ type: 'input', target: el });
}
function stAction(name, extra){
  var ds = { stAction: name };
  if (extra) Object.keys(extra).forEach(function(k){ ds[k] = extra[k]; });
  return { dataset: ds };
}
''')
for f in ('study-science.js', 'study-korean.js', 'poca.js', 'study.js'):
    ctx.eval(open(os.path.join(ROOT, f), encoding='utf-8').read())

def run(js, to_json=True):
    r = ctx.eval(js)
    if to_json:
        return json.loads(ctx.eval('JSON.stringify((function(){ return ' + js.strip().rstrip(';') + '; })())'))
    return r

# helper to eval python-driven JS and return JSON
def ev(js):
    ctx.eval('var __r = (function(){ ' + js + ' })(); var __j = JSON.stringify(__r);')
    return json.loads(ctx.eval('__j'))

checks = []
def ok(cond, msg):
    checks.append(('PASS ' if cond else 'FAIL ') + msg)
    print(('PASS ' if cond else 'FAIL ') + msg)

# --- 0) sanity
ok(ev("return !!(window.StudyMode && window.Poca && window.SCIENCE_STUDY && window.KOREAN_STUDY);"), '모듈 로드: StudyMode·Poca·과목 데이터')

# helper JS functions inside context
ctx.eval(r'''
function sciAnswer(code){
  var qs = window.SCIENCE_STUDY.questions;
  for (var i=0;i<qs.length;i++) if (qs[i].code===code) return qs[i].answer;
  return -1;
}
function korAnswer(code){
  var qs = window.KOREAN_STUDY.questions;
  for (var i=0;i<qs.length;i++) if (qs[i].code===code) return qs[i].answer;
  return -1;
}
function openSubject(subject){ fireClick({ dataset: { studyOpen: subject } }); }
function clickSt(name, extra){ fireClick(stAction(name, extra)); }
function pocaState(){ return JSON.parse(localStorage.getItem('study_lab_poca_v1') || 'null'); }
''')

# --- 1) home → science view, badge in header
ev("openSubject('science'); return appEl.innerHTML.indexOf('poca-head-btn') >= 0;")
ok(ev("openSubject('science'); return appEl.innerHTML.indexOf('poca-head-btn') >= 0 && appEl.className.indexOf('study sci') >= 0;"), '과학 화면 상단에 포카 도감 버튼(poca-head-btn) 렌더')
ok(ev("return appEl.innerHTML.indexOf('study-progress-row') >= 0 && appEl.innerHTML.indexOf('data-poca-action=\"open\"') >= 0;"), '진행률 줄에 data-poca-action=open 버튼 포함')

# --- 2) science wrong answer → no piece
ok(ev("""
  var ans = sciAnswer('SC101');
  clickSt('sci-choose', { code: 'SC101', i: String((ans + 1) % 4) });
  var st = pocaState();
  return (st === null || Object.keys(st.awardedQuestions).length === 0) && rootEl.innerHTML === '';
"""), '과학 오답 → 조각 지급 없음 · 팝업 없음')

# --- 3) reset then correct answer → award beomgyu with rand 0.1
ok(ev("""
  clickSt('sci-reset', { code: 'SC101' });
  var orig = Math.random; Math.random = function(){ return 0.1; };
  var ans = sciAnswer('SC101');
  clickSt('sci-choose', { code: 'SC101', i: String(ans) });
  Math.random = orig;
  var st = pocaState();
  return !!(st && st.pieces.beomgyu === 1 && st.awardedQuestions.SC101 && st.awardedQuestions.SC101.member === 'beomgyu'
    && rootEl.innerHTML.indexOf('새 포카 조각') >= 0 && rootEl.innerHTML.indexOf('범규') >= 0
    && rootEl.innerHTML.indexOf('1/4 조각') >= 0 && rootEl.innerHTML.indexOf('N') >= 0 && rootEl.innerHTML.indexOf('40%') >= 0);
"""), '과학 객관식 첫 정답 → 범규(N, 40%) 조각 1개 + 획득 팝업(1/4)')
ok(ev("""
  var st = pocaState();
  return st.history.length === 1 && st.history[0].code === 'SC101' && appEl.innerHTML.indexOf('phb-count') >= 0;
"""), 'history 1건(SC101) 저장 · 헤더 재렌더')
ok(ev("return rootEl.innerHTML.indexOf('poca-award-actions') >= 0 && rootEl.innerHTML.indexOf('계속 풀기') >= 0 && rootEl.innerHTML.indexOf('도감 보기') >= 0;"), '팝업 닫기(계속 풀기·✕)·도감 보기 버튼 존재')

# --- 4) close popup, reset & re-answer same question → no repeat award
ok(ev("""
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  var closed = rootEl.innerHTML === '';
  clickSt('sci-reset', { code: 'SC101' });
  var orig = Math.random; Math.random = function(){ return 0.1; };
  clickSt('sci-choose', { code: 'SC101', i: String(sciAnswer('SC101')) });
  Math.random = orig;
  var st = pocaState();
  return closed && st.pieces.beomgyu === 1 && Object.keys(st.awardedQuestions).length === 1 && rootEl.innerHTML === '';
"""), '같은 문제 다시 풀기 → 재지급 없음(팝업도 없음), 조각 1개 유지 · Esc 닫기 동작')

# --- 5) 3 more beomgyu pieces → complete
ok(ev("""
  var orig = Math.random; Math.random = function(){ return 0.1; };
  clickSt('sci-choose', { code: 'SC102', i: String(sciAnswer('SC102')) });
  var pop2 = rootEl.innerHTML.indexOf('2/4 조각') >= 0;
  document.dispatchEvent({ type:'click', target:{ closest:function(sel){ return sel === '[data-poca-action]' ? { getAttribute:function(n){ return n==='data-poca-action' ? 'close' : null; } } : null; }, getAttribute:function(){return null;} } });
  clickSt('sci-choose', { code: 'SC103', i: String(sciAnswer('SC103')) });
  var pop3 = rootEl.innerHTML.indexOf('3/4 조각') >= 0;
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  clickSt('sci-choose', { code: 'SC104', i: String(sciAnswer('SC104')) });
  Math.random = orig;
  var st = pocaState();
  return pop2 && pop3 && st.pieces.beomgyu === 4 && st.dup.beomgyu === 0 && st.completedCount === 1
    && rootEl.innerHTML.indexOf('포카 완성') >= 0 && rootEl.innerHTML.indexOf('4조각을 모아') >= 0
    && rootEl.innerHTML.indexOf('완성! 4/4') >= 0 && rootEl.innerHTML.indexOf('여분 중복 조각 +1! 4개 모으면 스페셜 업그레이드 or 교환') >= 0
    && (rootEl.innerHTML.match(/poca-q q\d open/g)||[]).length === 4;
"""), '범규 2/4 → 3/4 → 4/4 완성: completedCount 1, 축하 팝업(포카 완성·완성! 4/4·타일 4개 열림)')
ok(ev("""
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  var orig = Math.random; Math.random = function(){ return 0.1; };
  clickSt('sci-choose', { code: 'SC105', i: String(sciAnswer('SC105')) });
  Math.random = orig;
  var st = pocaState();
  return st.pieces.beomgyu === 4 && st.dup.beomgyu === 1 && st.completedCount === 1 && rootEl.innerHTML.indexOf('여분 중복 조각!') >= 0
    && rootEl.innerHTML.indexOf('여분 중복 +1 · 총 1개') >= 0 && rootEl.innerHTML.indexOf('여분 중복 조각 +1! 4개 모으면') >= 0;
"""), '5번째 조각 → 완성 카드 여분 중복 +1 누적(진행도 4 유지·completedCount 1 유지) 팝업')

# --- 6) Korean choice award
ok(ev("""
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  openSubject('korean');
  var orig = Math.random; Math.random = function(){ return 0.9; };
  clickSt('kor-choose', { code: 'KR101', i: String(korAnswer('KR101')) });
  Math.random = orig;
  var st = pocaState();
  return appEl.className.indexOf('study kor') >= 0 && st.pieces.s2_yeonjun === 1 && st.awardedQuestions.KR101
    && st.awardedQuestions.KR101.card === 's2_yeonjun' && st.awardedQuestions.KR101.season === 's2'
    && rootEl.innerHTML.indexOf('연준') >= 0 && rootEl.innerHTML.indexOf('SR') >= 0 && rootEl.innerHTML.indexOf('10%') >= 0
    && rootEl.innerHTML.indexOf('시즌 2 · 7TH YEAR') >= 0;
"""), '국어 객관식 첫 정답 → 연준(SR, 10%) · 시즌 2(S2) 조각 + 팝업')

# --- 7) Korean essay self-check: 1 met → 0.5? no (0) → 2 met 0.5 → award; 3 met → no extra
ok(ev("""
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  window.StudyMode.open('korean', { code: 'KR104' });
  fireChange({ matches:function(sel){ return sel === '[data-st-change=\"kor-self\"]'; }, dataset:{ code:'KR104', ci:'0' }, checked:true });
  var st1 = pocaState();
  var noAwardAfter1 = !st1.awardedQuestions.KR104;
  var orig = Math.random; Math.random = function(){ return 0.7999; };   // 수빈 roll 79 → R
  fireChange({ matches:function(sel){ return sel === '[data-st-change=\"kor-self\"]'; }, dataset:{ code:'KR104', ci:'1' }, checked:true });
  Math.random = orig;
  var st2 = pocaState();
  var awarded = st2.pieces.s2_soobin === 1 && st2.awardedQuestions.KR104 && st2.awardedQuestions.KR104.member === 'soobin'
    && st2.awardedQuestions.KR104.card === 's2_soobin' && st2.awardedQuestions.KR104.season === 's2'
    && rootEl.innerHTML.indexOf('수빈') >= 0 && rootEl.innerHTML.indexOf('R') >= 0 && rootEl.innerHTML.indexOf('20%') >= 0
    && rootEl.innerHTML.indexOf('S2') >= 0;
  document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } });
  fireChange({ matches:function(sel){ return sel === '[data-st-change=\"kor-self\"]'; }, dataset:{ code:'KR104', ci:'2' }, checked:true });
  var st3 = pocaState();
  var noRepeat = st3.pieces.s2_soobin === 1 && rootEl.innerHTML === '';
  return noAwardAfter1 && awarded && noRepeat;
"""), '국어 서술형 자가 채점: 1개(0점) 지급 없음 → 2개(중·0.5 통과) 지급 → 3개(상·1) 재지급 없음')

# --- 8) Korean essay AI grade pass → award once (KR108), then re-grade no repeat
ok(ev("""
  window.StudyMode.open('korean', { code: 'KR108' });
  fireInput({ matches:function(sel){ return sel === '[data-st-input=\"essay\"]'; }, dataset:{ code:'KR108' }, value:'쿤은 정상과학 시기에 공유된 패러다임 안에서 퍼즐을 풀고, 위기가 오면 패러다임 전환이 일어난다고 보았다.' });
  geminiKeyVal = 'AIzaSyFAKEKEYFORLOCTESTONLY_1234567890';
  var orig = Math.random; Math.random = function(){ return 0.97; };
  clickSt('kor-grade', { code: 'KR108' });
  Math.random = orig;
  return 'ASYNC';
"""), '국어 서술형 AI 채점 호출 시작(KR108)')
# flush microtasks (AI 채점 완료 시점에도 고정 난수 유지)
ctx.eval("var __origRand = Math.random; Math.random = function(){ return 0.97; };")
for _ in range(20):
    try:
        if not ctx.execute_pending_job():
            break
    except Exception as e:
        print('pending job error', e); break
ctx.eval("Math.random = __origRand;")
ok(ev("""
  var st = pocaState();
  var g = JSON.parse(localStorage.getItem('study_lab_study_korean_v1')).grades.KR108;
  return !!(g && g.source === 'ai' && g.score === 0.5 && st.pieces.s2_hueningkai === 1 && st.awardedQuestions.KR108 && st.awardedQuestions.KR108.card === 's2_hueningkai'
    && rootEl.innerHTML.indexOf('휴닝카이') >= 0 && rootEl.innerHTML.indexOf('SSR') >= 0 && rootEl.innerHTML.indexOf('5%') >= 0);
"""), '국어 서술형 AI 첨삭 통과(score 0.5) → 휴닝카이(SSR, 5%) 조각 + 팝업')
# close and re-grade AI: no repeat
ev("document.dispatchEvent({ type:'keydown', key:'Escape', target:{ matches:function(){return false;} } }); return 1;")
ev("geminiKeyVal = 'AIzaSyFAKEKEYFORLOCTESTONLY_1234567890'; clickSt('kor-grade', { code: 'KR108' }); return 1;")
for _ in range(20):
    try:
        if not ctx.execute_pending_job():
            break
    except Exception as e:
        print('pending job error', e); break
ok(ev("""
  var st = pocaState();
  return st.pieces.s2_hueningkai === 1 && Object.keys(st.awardedQuestions).length === 8 && st.history.length === 8 && rootEl.innerHTML === '';
"""), 'AI 다시 첨삭해도 같은 문제(KR108) 재지급 없음 (보상 문항 8건·history 8건 유지)')

# --- 9) essay AI fail (score 0) → no award: KR112 (essay of set 3)
ctx.eval("window.StudyGemini.gradeEssay = function(){ return Promise.resolve({ level:'하', score:0, criteria:[{index:1,met:false},{index:2,met:false},{index:3,met:false}], feedback:'nope', model:'mock' }); };")
ev("""
  window.StudyMode.open('korean', { code: 'KR112' });
  fireInput({ matches:function(sel){ return sel === '[data-st-input=\"essay\"]'; }, dataset:{ code:'KR112' }, value:'모르겠다' });
  geminiKeyVal = 'AIzaSyFAKEKEYFORLOCTESTONLY_1234567890';
  clickSt('kor-grade', { code: 'KR112' });
  return 1;
""")
for _ in range(20):
    try:
        if not ctx.execute_pending_job(): break
    except Exception as e:
        print('pending job error', e); break
ok(ev("""
  var st = pocaState();
  return !st.awardedQuestions.KR112 && st.pieces.s2_hueningkai === 1 && rootEl.innerHTML === '';
"""), '국어 서술형 AI 채점 하(0점) → 지급 없음')

# --- 10) summary + storage shape
r = ev("""
  var st = pocaState();
  return { keys: Object.keys(st), pieces: st.pieces, completedCount: st.completedCount, awarded: Object.keys(st.awardedQuestions), hist: st.history.length, totalCompleted: window.Poca.totalCompleted(), sum: window.Poca.summarize().map(function(m){return m.name+' '+m.total+'('+m.completed+'장, '+m.progress+'/4)';}).join(', ') };
""")
print(json.dumps(r, ensure_ascii=False))
ok(set(['v','pieces','dup','special','awardedQuestions','completedCount','history']).issubset(set(r['keys'])), '저장 키 구조: v2 — pieces·dup·special·awardedQuestions·completedCount·history 포함')
d = ev("var st = pocaState(); return { d: st.dup.beomgyu, p: st.pieces.beomgyu, sp: Object.keys(st.special||{}), cc: st.completedCount };")
ok(d['p'] == 4 and d['d'] == 1 and d['cc'] == 1 and d['sp'] == [] and len(r['awarded']) == 8 and len(r['awarded']) == r['hist'], '최종 상태: 범규 S1 완성(4)+여분 중복 1 · 스페셜 0 · 보상 문항 8개 전부 history와 1:1')

fails = sum(1 for c in checks if c.startswith('FAIL'))
print('TOTAL:', len(checks), 'FAIL:', fails)
if fails: sys.exit(1)
