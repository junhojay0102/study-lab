#!/usr/bin/env python3
"""study-lab · english 🔒 어머님 투명 검증 공부 타이머(무입력 90초 컷 + 진짜 풀이 액션 필수) QA (360×800)

검증 범위 (Playwright Clock 으로 5초 틱·90초 무입력·500초 방치를 가상 시간으로 재현):
  ① 화면만 켜고 90초 방치 → total_seconds 0초(불변) · 90초 초과 무입력 버퍼 전량 폐기(discarded_seconds)
  ② 50초마다 단순 터치 5회(250초) 반복, 풀이 액션 0 → total_seconds 불변 · discarded_seconds 증가 · 액션 0
  ③ 60초 고민 후 실제 풀이 액션(과학 객관식 정답 선택 · 국어 객관식 · 국어 서술형 입력 · 함보카 플래시카드 채점)
     → 그동안의 pending 시간 확정 적립 + 과목별 액션 카운터 +1
  ④ 500초 방치(단순 터치로 무입력 컷만 회피) 후 답안 선택 → 기본 상한 180초 · 국어 240초만 인정, 초과분 폐기 기록
  ⑤ 숨김(visibilitychange hidden) 시 미확정 버퍼 전량 폐기
  ⑥ study-lab 바인더 요약 UI — '실제 인정 · 푼 문항 · 단어 채점 · 방치 차단' 표시
  ⑦ 모의 GitHub API 스텁으로 proof sync(PUT) 확인 — 실제 sync-data data/progress.json 은 건드리지 않음
  ⑧ 콘솔/페이지 오류 0 · 360px 가로 넘침 0 · 캐시 버스터 20261221-stricttimer

실행(로컬): QA_OUT=/workspace/downloads/study-lab-stricttimer-qa python3 qa/qa_stricttimer_360.py
실행(라이브): LIVE=1 QA_OUT=/workspace/downloads/study-lab-stricttimer-qa python3 qa/qa_stricttimer_360.py
"""
import base64
import copy
import functools
import http.server
import json
import os
import sys
import threading
import time

from playwright.sync_api import sync_playwright

WORKSPACE = os.environ.get("QA_WORKSPACE") or "/workspace"
OUT = os.environ.get("QA_OUT") or os.path.join(WORKSPACE, "downloads", "study-lab-stricttimer-qa")
os.makedirs(OUT, exist_ok=True)
LIVE = os.environ.get("LIVE") == "1" or bool(os.environ.get("LIVE_URL"))
TAG = "live" if LIVE else "local"
W, H = 360, 800
PORT = int(os.environ.get("QA_PORT") or 8791)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
REPOS_ROOT = os.environ.get("QA_REPOS_ROOT") or os.path.join(WORKSPACE, "repos")
FIXED_EPOCH = 1790000000  # 2026-12-21 무렵 고정 시각(초) — Date.now() 가상 시간 기준

URLS = {
    "study-lab": os.environ.get("LIVE_URL_STUDYLAB") or ("https://junhojay0102.github.io/study-lab/" if LIVE else f"http://127.0.0.1:{PORT}/study-lab/index.html"),
    "english": os.environ.get("LIVE_URL_ENGLISH") or ("https://junhojay0102.github.io/english/vocab.html" if LIVE else f"http://127.0.0.1:{PORT}/english/vocab.html"),
}

BASE_TIME = {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0,
             "spent_seq": 0, "last_active": 0, "updated_at": 0}


def vocab_seed():
    return {"v": 1, "resetAt": 0, "examDate": "", "examTime": "", "selected": ["day01"], "cards": {},
            "customSets": [], "poca": {"streak": 0}, "pref": {}, "stats": {"answered": 0, "correct": 0},
            "updatedAt": 0, "activeSession": {"updatedAt": 0, "data": None}}


def base_remote_doc(vocab=None):
    return {
        "v": 1, "updated_at": "2026-12-21T12:00:00.000Z",
        "poca": {"v": 2, "rev": 1, "pieces": {}, "dup": {}, "dupSeq": {}, "special": {},
                 "awardedQuestions": {}, "completedCount": 0, "history": []},
        "time": copy.deepcopy(BASE_TIME),
        "study_lab": {
            "science": {"answers": {}, "hints": {}, "explains": {}, "answerAt": {}, "hintAt": {}, "explainAt": {}},
            "korean": {"choice": {}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {},
                       "choiceAt": {}, "hintAt": {}, "explainAt": {}, "essayAt": {}, "gradeAt": {}, "memoAt": {}, "highlightAt": {}},
            "updated_at": {"science": 0, "korean": 0}
        },
        "vocab": copy.deepcopy(vocab) if vocab else {
            "v": 1, "resetAt": 0, "examDate": "", "examTime": "", "selected": [], "cards": {},
            "customSets": [], "poca": {"streak": 0}, "pref": {}, "stats": {"answered": 0, "correct": 0}, "updatedAt": 0
        },
        "listStars": {"v": 1, "marks": {}, "resetAt": 0, "updatedAt": 0},
        "reward": None
    }


def b64e(s):
    return base64.b64encode(s.encode("utf-8")).decode("ascii")


def b64d(s):
    return base64.b64decode(s).decode("utf-8")


CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}


class MockApi:
    """상태 유지 api.github.com 스텁 — 실제 sync-data 는 어떤 요청도 받지 않는다."""
    def __init__(self, vocab=None):
        self.doc = base_remote_doc(vocab)
        self.sha = "a" * 40
        self.gets = 0
        self.puts = 0
        self.put_docs = []

    def handler(self, route, req):
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        u = req.url.split("?")[0]
        if u.endswith("/contents/data/progress.json"):
            if req.method == "GET":
                self.gets += 1
                body = {"sha": self.sha, "encoding": "base64",
                        "content": b64e(json.dumps(self.doc, ensure_ascii=False))}
                return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                                     body=json.dumps(body))
            if req.method == "PUT":
                data = json.loads(req.post_data or "{}")
                try:
                    doc = json.loads(b64d(data.get("content", "")))
                except Exception:
                    doc = None
                self.puts += 1
                if doc is not None:
                    self.doc = doc
                    self.put_docs.append(doc)
                    self.sha = ("%040x" % ((self.puts * 7919 + 13) % (16 ** 40)))[:40]
                return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                                     body=json.dumps({"content": {"sha": self.sha, "name": "progress.json"}}))
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                             body=json.dumps({"id": 1, "name": "study-lab", "full_name": "junhojay0102/study-lab",
                                              "private": False, "default_branch": "main",
                                              "permissions": {"push": True, "pull": True}}))


def oracle_stub(route, req):
    """english HypRoulette autoCheck 등 oracle HTTP 호출을 가로채 로컬 QA 콘솔 오류/실서버 부하 방지."""
    if req.method == "OPTIONS":
        return route.fulfill(status=204, headers=CORS)
    return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                         body=json.dumps({"ok": True, "pending": [], "student": None, "items": []}))


passed, failed = [], []


def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)


def shot(page, name):
    path = os.path.join(OUT, f"{TAG}-{name}")
    page.screenshot(path=path)
    print("SHOT", path)
    return path


def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")


def read_time(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_time_v1') || 'null'); } catch (e) { return null; } }")


def proof_of(page):
    t = read_time(page)
    return (t or {}).get("proof") or {}


def fake_touch(page):
    page.evaluate("""() => {
      const el = document.getElementById('app') || document.body;
      try { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); }
      catch (e) { document.dispatchEvent(new Event('touchstart', { bubbles: true })); }
    }""")


def init_script(app):
    kv = {"omr.v1.pat": "qa-token", "study_lab_time_v1": json.dumps(BASE_TIME, ensure_ascii=False)}
    if app == "english":
        kv["omr_vocab_v1"] = json.dumps(vocab_seed(), ensure_ascii=False)
    return "(() => { try { const kv = %s; Object.keys(kv).forEach(function(k){ localStorage.setItem(k, kv[k]); }); } catch (e) {} })();" % json.dumps(kv, ensure_ascii=False)


FETCH_REWRITE_JS = """(() => { const orig = window.fetch; window.fetch = function(url, opts) {
  try { const u = String(typeof url === 'string' ? url : (url && url.url) || url);
    const B = 'http://151.145.74.100:5000/study/reward/hyp';
    if (u.indexOf(B) === 0) url = 'https://junhojay0102.github.io/english/__qa_hyp__/study/reward/hyp' + u.slice(B.length);
  } catch (e) {} return orig.call(this, url, opts); }; })();"""


def open_app(b, app):
    api = MockApi(vocab_seed() if app == "english" else None)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR", color_scheme="light")
    ctx.route("https://api.github.com/**", api.handler)
    ctx.route("http://151.145.74.100:5000/**", oracle_stub)
    ctx.route("**/__qa_hyp__/**", oracle_stub)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.clock.install(time=FIXED_EPOCH)
    if app == "english":
        # 라이브(HTTPS)에서 HypRoulette autoCheck 의 HTTP 오라클 fetch 가 Mixed Content 로 막히는 것은
        # 기존 동작이다 — QA 에서는 같은 오리진의 __qa_hyp__ 경로로 바꿔 라우트 스텁이 받게 한다(실서버 무접촉).
        page.add_init_script(FETCH_REWRITE_JS)
    page.add_init_script(init_script(app))
    page.goto(URLS[app], wait_until="load", timeout=45000)
    if app == "study-lab":
        page.wait_for_selector('[data-study-open="science"]', timeout=20000)
    else:
        page.wait_for_selector('#nav [data-tab="learn"]', timeout=20000)
        page.wait_for_timeout(500)
    page.wait_for_timeout(250)
    # 가상 시계 고정 — 이후 run_for(ms) 로 정확히 흐른다
    page.clock.pause_at(page.evaluate("Date.now()") / 1000.0)
    return ctx, page, api, errs


def enter_study(page, subject):
    page.locator(f'[data-study-open="{subject}"]').click()
    page.wait_for_selector('#q-SC101' if subject == "science" else '#q-KR101', timeout=8000)
    page.wait_for_timeout(120)


def leave_study(page):
    page.locator('[data-st-action="home"]').click()
    page.wait_for_selector('[data-study-open="science"]', timeout=8000)
    page.wait_for_timeout(120)


def enter_english_mode(page, mode):
    page.locator('#nav [data-tab="learn"]').click()
    page.wait_for_timeout(180)
    page.wait_for_selector(f'[data-act="startMode"][data-mode="{mode}"]', timeout=8000)
    page.locator(f'[data-act="startMode"][data-mode="{mode}"]').click()
    page.wait_for_timeout(220)


def run_flush_sync(page, ms=5000):
    """pollOnce(1초) → schedulePush(1.5초) → PUT 까지 가상 시간 진행 + 실제 응답 대기."""
    page.clock.run_for(ms)
    page.wait_for_timeout(450)


def scenario_cache_and_code(b, app):
    ctx, page, api, errs = open_app(b, app)
    try:
        srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
        hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\"stylesheet\"]')).map(l => l.getAttribute('href') || '')")
        if app == "study-lab":
            for needle in ("reward.js?v=20261221-stricttimer", "study.js?v=20261221-stricttimer", "sync.js?v=20261221-stricttimer"):
                check(any(needle in s for s in srcs), f"[{app}] index.html: {needle} 로드")
            check(any("style.css?v=20261221-stricttimer" in h for h in hrefs), f"[{app}] style.css?v=20261221-stricttimer")
            check(any("poca.js?v=20261221-rollbackrev" in s for s in srcs), f"[{app}] 기존 poca.js 버스터 유지")
            rjs = page.evaluate("fetch(document.querySelector('script[src^=\"reward.js\"]').src).then(r => r.text())")
            sjs = page.evaluate("fetch(document.querySelector('script[src^=\"study.js\"]').src).then(r => r.text())")
            yjs = page.evaluate("fetch(document.querySelector('script[src^=\"sync.js\"]').src).then(r => r.text())")
            check("IDLE_CAP_MS = 90 * 1000" in rjs and "PENDING_CAP_KOREAN_MS = 240 * 1000" in rjs and "noteStudyAction" in rjs,
                  f"[{app}] 배포 reward.js: 90초 컷·180/240초 상한·noteStudyAction")
            check("실제 인정" in rjs and "푼 문항" in rjs and "단어 채점" in rjs and "방치 차단" in rjs,
                  f"[{app}] 배포 reward.js: 바인더 검증 요약 문구")
            check('noteStudyAction("sci"' in sjs and 'noteStudyAction("kor"' in sjs and "noteTextChange" in sjs,
                  f"[{app}] 배포 study.js: 과학·국어 실제 풀이 액션 훅")
            check("normalizeProof" in yjs and "discarded_seconds" in yjs and "sci_actions" in yjs,
                  f"[{app}] 배포 sync.js: proof 병합·동기화")
            st0 = page.evaluate("StudyReward.getState()")
            p0 = st0.get("proof") or {}
            check(st0.get("total_seconds") == 600 and p0.get("version") == 2 and p0.get("idle_cap_s") == 90,
                  f"[{app}] legacy 시드(proof 없음) → v2 기본값 호환(total 600 유지)")
        else:
            for needle in ("vocab.js?v=20261221-stricttimer", "sync.js?v=20261221-stricttimer"):
                check(any(needle in s for s in srcs), f"[{app}] vocab.html: {needle} 로드")
            vjs = page.evaluate("fetch(document.querySelector('script[src^=\"vocab.js\"]').src).then(r => r.text())")
            yjs = page.evaluate("fetch(document.querySelector('script[src^=\"sync.js\"]').src).then(r => r.text())")
            check("IDLE_CAP_MS = 90 * 1000" in vjs and "PENDING_CAP_MS = 180 * 1000" in vjs and "createStrictTimerCore" in vjs,
                  f"[{app}] 배포 vocab.js: 90초 컷·180초 상한·strict timer 코어")
            check('TimeReward.noteStudyAction("vocab"' in vjs and 'type: "flash"' in vjs and 'type: "exam"' in vjs,
                  f"[{app}] 배포 vocab.js: flash·객관식·빈칸·받아쓰기·모의시험 채점 액션 훅")
            check("normalizeProof" in yjs and "discarded_seconds" in yjs and "vocab_actions" in yjs,
                  f"[{app}] 배포 sync.js: proof 병합·동기화")
        no_overflow(page, f"[{app}] 초기")
        check(len(errs) == 0, f"[{app}] 초기 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_90s_idle(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "science")
        base = read_time(page).get("total_seconds")
        page.clock.run_for(90000)
        t = read_time(page)
        check(t.get("total_seconds") == base, f"[{app}] ① 90초 방치: 확정 공부 시간 불변 ({base}초)")
        check((t.get("proof") or {}).get("sci_actions", 0) == 0, f"[{app}] ① 90초 방치: 액션 0")
        pend = page.evaluate("StudyReward.getPendingSeconds()")
        check(80 <= pend <= 95, f"[{app}] ① 90초 방치: pending 버퍼에만 쌓임 ({pend:.1f}s, 확정 전)")
        page.clock.run_for(15000)
        t2 = read_time(page)
        p2 = t2.get("proof") or {}
        check(t2.get("total_seconds") == base, f"[{app}] ① 90초 초과 무입력: 확정 0초 유지")
        check(p2.get("discarded_seconds", 0) >= 90 and p2.get("discarded_events", 0) >= 1,
              f"[{app}] ① 무입력 버퍼 폐기 기록 (discarded {p2.get('discarded_seconds')}초 / {p2.get('discarded_events')}회)")
        check(page.evaluate("StudyReward.getPendingSeconds()") == 0, f"[{app}] ① 폐기 후 pending 0")
        run_flush_sync(page, 5000)
        remote_time = api.doc.get("time") or {}
        check(remote_time.get("total_seconds") == base and (remote_time.get("proof") or {}).get("discarded_seconds", 0) >= 90,
              f"[{app}] ① 스텁 동기화(PUT)에 폐기 기록 포함 · total 불변")
        no_overflow(page, f"[{app}] ① 과학 화면")
        check(len(errs) == 0, f"[{app}] ① 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_fake_touches(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "science")
        base = read_time(page).get("total_seconds")
        for _ in range(5):
            page.clock.run_for(50000)
            fake_touch(page)
        t = read_time(page)
        p = t.get("proof") or {}
        check(t.get("total_seconds") == base, f"[{app}] ② 50초마다 단순 터치 5회: 확정 공부 시간 불변 ({base}초)")
        check(p.get("sci_actions", 0) + p.get("kor_actions", 0) + p.get("vocab_actions", 0) == 0, f"[{app}] ② 단순 터치: 액션 0")
        check(p.get("discarded_seconds", 0) >= 60, f"[{app}] ② 상한 초과 방치 폐기 기록 (discarded {p.get('discarded_seconds')}초)")
        pend = page.evaluate("StudyReward.getPendingSeconds()")
        check(170 <= pend <= 182, f"[{app}] ② pending 버퍼 상한 180초 적용 ({pend:.1f}s)")
        run_flush_sync(page, 5000)
        rt = api.doc.get("time") or {}
        rp = rt.get("proof") or {}
        check(rt.get("total_seconds") == base and rp.get("discarded_seconds", 0) >= 60 and rp.get("sci_actions", 0) == 0,
              f"[{app}] ② 스텁 동기화(PUT)에도 total 불변 · 방치 폐기 기록 유지")
        no_overflow(page, f"[{app}] ② 과학 화면")
        check(len(errs) == 0, f"[{app}] ② 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_60s_then_answer(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "science")
        base = read_time(page).get("total_seconds")
        page.clock.run_for(60000)
        check(read_time(page).get("total_seconds") == base, f"[{app}] ③ 60초 고민만: 아직 확정 0초")
        ans = page.evaluate("SCIENCE_STUDY.units[0].questions[0].answer")
        wrong = 0 if ans != 0 else 1
        page.locator(f'#q-SC101 .opt[data-i="{wrong}"]').click()
        page.wait_for_timeout(200)
        t = read_time(page)
        p = t.get("proof") or {}
        delta = t.get("total_seconds", 0) - base
        check(58 <= delta <= 62, f"[{app}] ③ 60초 고민 후 과학 객관식 선택 → {delta}초 확정 적립")
        check(p.get("sci_actions") == 1 and p.get("last_action_at", 0) > 0, f"[{app}] ③ 과학 액션 카운터 +1 (sci_actions={p.get('sci_actions')})")
        run_flush_sync(page, 5000)
        rt = api.doc.get("time") or {}
        rp = rt.get("proof") or {}
        check(rt.get("total_seconds") == t.get("total_seconds") and rp.get("sci_actions") == 1,
              f"[{app}] ③ 스텁 동기화(PUT)에 확정 시간·sci_actions 반영")
        # 바인더 검증 요약 UI
        leave_study(page)
        page.locator('.poca-entry[data-poca-action="open"]').first.click()
        page.wait_for_selector(".poca-binder .pt-proof", timeout=6000)
        page.wait_for_timeout(150)
        ptxt = page.locator(".poca-binder .pt-proof").inner_text()
        check("실제 인정" in ptxt and "푼 문항 1" in ptxt and "단어 채점 0" in ptxt and "방치 차단" in ptxt,
              f"[{app}] ⑥ 바인더 검증 요약: {ptxt.replace(chr(10), ' / ')}")
        check("무입력 90초 컷" in ptxt and "진짜 풀이 액션 필수" in ptxt, f"[{app}] ⑥ 바인더 규칙 배지 문구")
        no_overflow(page, f"[{app}] ⑥ 바인더")
        box = page.locator(".poca-binder .pt-proof").bounding_box()
        check(bool(box) and box["x"] >= 0 and box["x"] + box["width"] <= W, f"[{app}] ⑥ 바인더 요약 360px 안에 표시 ({box})")
        shot(page, f"{app}-binder-proof-360.png")
        check(len(errs) == 0, f"[{app}] ③⑥ 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_korean_cap(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "korean")
        base = read_time(page).get("total_seconds")
        for _ in range(10):
            page.clock.run_for(50000)
            fake_touch(page)
        t = read_time(page)
        p = t.get("proof") or {}
        check(t.get("total_seconds") == base, f"[{app}] ④ 국어 500초 방치+터치: 액션 전 확정 {base}초 불변")
        check(p.get("discarded_seconds", 0) >= 240, f"[{app}] ④ 국어 500초 방치: 초과분 폐기 누적 (discarded {p.get('discarded_seconds')}초)")
        ans = page.evaluate("""() => {
          const s = KOREAN_STUDY.sets.find(x => x.questions.some(q => q.code === 'KR101'));
          return s.questions.find(q => q.code === 'KR101').answer;
        }""")
        wrong = 0 if ans != 0 else 1
        page.locator(f'#q-KR101 .opt[data-i="{wrong}"]').click()
        page.wait_for_timeout(200)
        t2 = read_time(page)
        p2 = t2.get("proof") or {}
        delta = t2.get("total_seconds", 0) - base
        check(delta == 240, f"[{app}] ④ 국어 지문/서술형 화면 상한 240초만 인정 (delta={delta}초)")
        check(p2.get("kor_actions") == 1, f"[{app}] ④ 국어 액션 카운터 +1 (kor_actions={p2.get('kor_actions')})")
        check(p2.get("discarded_seconds", 0) >= 250, f"[{app}] ④ 국어 초과 방치 폐기 유지 (discarded {p2.get('discarded_seconds')}초)")
        shot(page, f"{app}-korean-cap240-after-answer-360.png")
        no_overflow(page, f"[{app}] ④ 국어 화면")
        check(len(errs) == 0, f"[{app}] ④ 국어 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_science_cap_and_hide(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "science")
        base = read_time(page).get("total_seconds")
        for _ in range(10):
            page.clock.run_for(50000)
            fake_touch(page)
        t = read_time(page)
        p = t.get("proof") or {}
        check(t.get("total_seconds") == base, f"[{app}] ④ 과학 500초 방치+터치: 액션 전 확정 {base}초 불변")
        check(p.get("discarded_seconds", 0) >= 300, f"[{app}] ④ 과학 500초 방치: 초과분 폐기 누적 (discarded {p.get('discarded_seconds')}초)")
        ans = page.evaluate("SCIENCE_STUDY.units[0].questions[0].answer")
        wrong = 0 if ans != 0 else 1
        page.locator(f'#q-SC101 .opt[data-i="{wrong}"]').click()
        page.wait_for_timeout(200)
        t2 = read_time(page)
        delta = t2.get("total_seconds", 0) - base
        check(delta == 180, f"[{app}] ④ 과학 기본 상한 180초만 인정 (delta={delta}초)")
        check((t2.get("proof") or {}).get("sci_actions") == 1, f"[{app}] ④ 과학 액션 카운터 +1")
        # 숨김 시 미확정 버퍼 폐기 (새 컨텍스트)
        ctx2, page2, api2, errs2 = open_app(b, app)
        try:
            enter_study(page2, "science")
            base2 = read_time(page2).get("total_seconds")
            page2.clock.run_for(40000)
            page2.evaluate("""() => {
              Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
              document.dispatchEvent(new Event('visibilitychange'));
            }""")
            page2.wait_for_timeout(120)
            t3 = read_time(page2)
            p3 = t3.get("proof") or {}
            check(t3.get("total_seconds") == base2 and p3.get("discarded_seconds", 0) >= 35,
                  f"[{app}] ⑤ 숨김 시 미확정 버퍼 전량 폐기 (total {base2} 유지 · discarded {p3.get('discarded_seconds')}초)")
            page2.evaluate("""() => {
              Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
              document.dispatchEvent(new Event('visibilitychange'));
            }""")
            fake_touch(page2)
            page2.clock.run_for(30000)
            page2.locator(f'#q-SC101 .opt[data-i="{wrong}"]').click()
            page2.wait_for_timeout(200)
            t4 = read_time(page2)
            d4 = t4.get("total_seconds", 0) - base2
            check(28 <= d4 <= 32, f"[{app}] ⑤ 복귀 후 30초 고민 → 실제 액션에서 확정 (delta={d4}초)")
            check(len(errs2) == 0, f"[{app}] ⑤ 오류 0 ({errs2[:2]})")
        finally:
            ctx2.close()
        check(len(errs) == 0, f"[{app}] ④ 과학 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_korean_essay_input(b):
    app = "study-lab"
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_study(page, "korean")
        base = read_time(page).get("total_seconds")
        page.locator("#essay-KR104").click()
        page.wait_for_timeout(120)
        page.clock.run_for(30000)
        t1 = read_time(page)
        check(t1.get("total_seconds") == base, f"[{app}] ③ 서술형 포커스만: 확정 시간 불변 ({base}초)")
        page.locator("#essay-KR104").fill("지문의 구체적인 근거를 들어 설명했다.")
        page.wait_for_timeout(150)
        t2 = read_time(page)
        p2 = t2.get("proof") or {}
        d2 = t2.get("total_seconds", 0) - base
        check(28 <= d2 <= 32, f"[{app}] ③ 서술형 실제 텍스트 입력 → 그동안 pending 확정 (delta={d2}초)")
        check(p2.get("kor_actions") == 1, f"[{app}] ③ 서술형 입력 액션 카운터 +1 (kor_actions={p2.get('kor_actions')})")
        # 힌트 열기(실제 액션) 20초 뒤 → 추가 확정 + kor_actions +1
        page.clock.run_for(20000)
        page.locator('#q-KR101 [data-st-action="kor-hint"]').click()
        page.wait_for_timeout(150)
        t3 = read_time(page)
        p3 = t3.get("proof") or {}
        d3 = t3.get("total_seconds", 0) - t2.get("total_seconds", 0)
        check(18 <= d3 <= 22 and p3.get("kor_actions") == 2, f"[{app}] ③ 국어 힌트 열기 → +{d3}초 · kor_actions=2")
        no_overflow(page, f"[{app}] ③ 국어 서술형 화면")
        check(len(errs) == 0, f"[{app}] ③ 국어 서술형 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_english(b):
    app = "english"
    # E1: 90초 방치·터치만 반복 → 0초 & 폐기
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_english_mode(page, "flash")
        base = read_time(page).get("total_seconds")
        check(base == 600, f"[{app}] legacy 시드 total 600 로드")
        p0 = proof_of(page)
        check(p0.get("version") == 2 and p0.get("idle_cap_s") == 90, f"[{app}] legacy(proof 없음) → v2 기본값 호환")
        # 90초 무입력
        page.clock.run_for(90000)
        t = read_time(page)
        check(t.get("total_seconds") == base, f"[{app}] ① 90초 방치: 확정 공부 시간 불변")
        page.clock.run_for(15000)
        p = proof_of(page)
        check(read_time(page).get("total_seconds") == base and p.get("discarded_seconds", 0) >= 90,
              f"[{app}] ① 무입력 90초 초과 버퍼 폐기 (discarded {p.get('discarded_seconds')}초)")
        no_overflow(page, f"[{app}] ① 플래시카드 화면")
        check(len(errs) == 0, f"[{app}] ① 오류 0 ({errs[:2]})")
    finally:
        ctx.close()

    # E2: 60초 고민 후 플래시카드 채점 → 60초 확정 + vocab_actions +1
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_english_mode(page, "flash")
        base = read_time(page).get("total_seconds")
        page.clock.run_for(60000)
        check(read_time(page).get("total_seconds") == base, f"[{app}] ③ 60초 고민만: 아직 확정 0초")
        check(page.locator('[data-act="grade"]').count() == 4, f"[{app}] ③ 플래시카드 채점 버튼 4개")
        page.locator('[data-act="grade"][data-g="3"]').click()
        page.wait_for_timeout(200)
        t = read_time(page)
        p = t.get("proof") or {}
        delta = t.get("total_seconds", 0) - base
        check(58 <= delta <= 62, f"[{app}] ③ 60초 고민 후 플래시카드 채점 → {delta}초 확정")
        check(p.get("vocab_actions") == 1 and p.get("last_action_at", 0) > 0, f"[{app}] ③ vocab_actions +1 (vocab_actions={p.get('vocab_actions')})")
        run_flush_sync(page, 5000)
        rt = api.doc.get("time") or {}
        rp = rt.get("proof") or {}
        check(rt.get("total_seconds") == t.get("total_seconds") and rp.get("vocab_actions") == 1,
              f"[{app}] ③ 스텁 동기화(PUT)에 확정 시간·vocab_actions 반영")
        shot(page, f"{app}-flash-after-grade-360.png")
        no_overflow(page, f"[{app}] ③ 플래시카드")
        check(len(errs) == 0, f"[{app}] ③ 오류 0 ({errs[:2]})")
    finally:
        ctx.close()

    # E3: 단순 터치 5×50초 → 0초 / 500초 방치 후 4지선다 응답 → 180초 상한
    ctx, page, api, errs = open_app(b, app)
    try:
        enter_english_mode(page, "quiz")
        base = read_time(page).get("total_seconds")
        for _ in range(5):
            page.clock.run_for(50000)
            fake_touch(page)
        t = read_time(page)
        p = t.get("proof") or {}
        check(t.get("total_seconds") == base, f"[{app}] ② 50초마다 단순 터치 5회: 확정 공부 시간 불변")
        check(p.get("vocab_actions", 0) == 0 and p.get("discarded_seconds", 0) >= 60,
              f"[{app}] ② 단순 터치: 액션 0 · 방치 폐기 {p.get('discarded_seconds')}초")
        for _ in range(5):
            page.clock.run_for(50000)
            fake_touch(page)
        t2 = read_time(page)
        check(t2.get("total_seconds") == base and (t2.get("proof") or {}).get("discarded_seconds", 0) >= 300,
              f"[{app}] ④ 500초 방치: 확정 {base}초 불변 · 폐기 {(t2.get('proof') or {}).get('discarded_seconds')}초")
        page.locator('[data-act="pickOpt"]').first.click()
        page.wait_for_timeout(200)
        t3 = read_time(page)
        d3 = t3.get("total_seconds", 0) - base
        p3 = t3.get("proof") or {}
        check(d3 == 180, f"[{app}] ④ 영어 기본 상한 180초만 인정 (delta={d3}초)")
        check(p3.get("vocab_actions") == 1, f"[{app}] ④ 4지선다 응답 vocab_actions +1 (vocab_actions={p3.get('vocab_actions')})")
        check(p3.get("discarded_seconds", 0) >= 310, f"[{app}] ④ 초과 방치 폐기 유지 ({p3.get('discarded_seconds')}초)")
        run_flush_sync(page, 5000)
        rt = api.doc.get("time") or {}
        check(rt.get("total_seconds") == t3.get("total_seconds") and (rt.get("proof") or {}).get("vocab_actions") == 1,
              f"[{app}] ④ 스텁 동기화(PUT)에 180초·vocab_actions 반영")
        no_overflow(page, f"[{app}] ④ 4지선다 화면")
        shot(page, f"{app}-quiz-after-cap-360.png")
        check(len(errs) == 0, f"[{app}] ②④ 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = None
if not LIVE:
    Handler = functools.partial(QuietHandler, directory=REPOS_ROOT)
    class Q(http.server.ThreadingHTTPServer):
        allow_reuse_address = True
    srv = Q(("127.0.0.1", PORT), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()


def main():
    env = dict(os.environ)
    if os.path.isdir(DEPS):
        env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
    with sync_playwright() as p:
        if EXE:
            b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env)
        else:
            b = p.chromium.launch(args=["--no-sandbox"], env=env)
        try:
            for app in ("study-lab", "english"):
                if app == "english" and not LIVE and not os.path.isdir(os.path.join(REPOS_ROOT, "english")):
                    print("SKIP english (local clone 없음)")
                    continue
                try:
                    scenario_cache_and_code(b, app)
                except Exception as e:
                    check(False, f"[{app}] 시나리오 예외: {type(e).__name__}: {e}")
            if not LIVE or os.path.isdir(os.path.join(REPOS_ROOT, "study-lab")):
                for fn in (scenario_90s_idle, scenario_fake_touches, scenario_60s_then_answer,
                           scenario_korean_cap, scenario_science_cap_and_hide, scenario_korean_essay_input):
                    try:
                        fn(b)
                    except Exception as e:
                        check(False, f"[{fn.__name__}] 예외: {type(e).__name__}: {e}")
            try:
                scenario_english(b)
            except Exception as e:
                check(False, f"[english] 시나리오 예외: {type(e).__name__}: {e}")
        finally:
            b.close()
    summary = {"mode": TAG, "passed": len(passed), "failed": len(failed), "failures": failed, "checks": passed}
    path = os.path.join(OUT, f"{TAG}-summary.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"\n=== {TAG.upper()} RESULT: {len(passed)} passed, {len(failed)} failed ===")
    if failed:
        for f in failed:
            print("  FAILED:", f)
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    finally:
        if srv:
            srv.shutdown()
