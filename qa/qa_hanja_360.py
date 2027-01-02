#!/usr/bin/env python3
"""study-lab · 🀄 漢 독해 한자 (80단어 · 62문항 연동 · 동기화 · 타이머) QA (360×800)

검증 범위:
  A) 캐시 버스터 20261223-hanja · study-hanja.js 로드 · 80단어(과학 37·국어 21·사회 22)
  B) 홈 3카드(과학·국어·漢) · 기존 62문항 무손상(과학 30·국어 32) · 포카 바인더 열림
  C) 기존 문항 독해 한자 연동 — 과학 개념 카드 접이식(SC1), SC101 해설 .qi-hj, 국어 KR1 지문(4) · KR101 해설
     · 재렌더해도 <details> 열림 유지 · 포카 정답 지급 로직 그대로
  D) 漢 독해 한자 화면 — 카드 80 · 과목 탭(전체/과학/국어/사회) · 별표만 보기 · 알겠음/별표 토글
     · localStorage study_lab_hanja_v1 {k,s:{v,t}} LWW(해제 v:0 tombstone) · 가로 넘침 0 · 콘솔 오류 0
  E) 동기화 — api.github.com 스텁(실제 sync-data 무접촉): 원격 hanja pull 반영 · 토글 후 PUT 에 hanja 반영
     · 기존 poca/time/study_lab 무손상 · 포카 조각 추가 없음
  F) 타이머 — 독해 한자 화면 60초 대기만 → 0초 적립 · 알겠음 토글 → 60초 확정 + 과목 계열 카운터(sci/kor) +1

실행(로컬): QA_REPOS_ROOT=/workspace/work/qa-root QA_OUT=/workspace/downloads/study-lab-hanja-qa python3 qa/qa_hanja_360.py
실행(라이브): LIVE=1 QA_OUT=/workspace/downloads/study-lab-hanja-qa python3 qa/qa_hanja_360.py
"""
import base64
import copy
import functools
import http.server
import json
import os
import sys
import threading

from playwright.sync_api import sync_playwright

WORKSPACE = os.environ.get("QA_WORKSPACE") or "/workspace"
OUT = os.environ.get("QA_OUT") or os.path.join(WORKSPACE, "downloads", "study-lab-hanja-qa")
os.makedirs(OUT, exist_ok=True)
LIVE = os.environ.get("LIVE") == "1" or bool(os.environ.get("LIVE_URL"))
TAG = "live" if LIVE else "local"
W, H = 360, 800
PORT = int(os.environ.get("QA_PORT") or 8795)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
REPOS_ROOT = os.environ.get("QA_REPOS_ROOT") or os.path.join(WORKSPACE, "repos")
FIXED_EPOCH = 1798000000  # 2026-12-23 무렵 고정 시각(초)
URL = os.environ.get("LIVE_URL_STUDYLAB") or ("https://junhojay0102.github.io/study-lab/" if LIVE else f"http://127.0.0.1:{PORT}/study-lab/index.html")
BUSTER = "20261223-hanja"
STUDY_BUSTER = "20261223-geom"   # 2026-12-23 도형 개념·60도형 통합 후 study.js/app.js/sync.js/style.css 버스터

BASE_TIME = {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0,
             "last_active": 0, "updated_at": 0,
             "proof": {"sci_actions": 0, "kor_actions": 0, "vocab_actions": 0, "discarded_seconds": 0,
                       "discarded_events": 0, "last_action_at": 0, "idle_cap_s": 90, "version": 2}}


def base_remote_doc(hanja=None, sci_seed=True):
    return {
        "v": 1, "updated_at": "2026-12-22T23:42:50.131Z",
        "poca": {"v": 2, "rev": 1,
                 "pieces": {"beomgyu": 4, "taehyun": 4, "soobin": 2, "yeonjun": 0, "hueningkai": 4,
                            "s2_beomgyu": 4, "s2_taehyun": 4, "s2_soobin": 4, "s2_yeonjun": 1, "s2_hueningkai": 0},
                 "dup": {"beomgyu": 3, "taehyun": 1, "soobin": 0, "yeonjun": 0, "hueningkai": 0,
                         "s2_beomgyu": 3, "s2_taehyun": 4, "s2_soobin": 0, "s2_yeonjun": 0, "s2_hueningkai": 0},
                 "dupSeq": {"beomgyu": 7, "taehyun": 1, "soobin": 0, "yeonjun": 0, "hueningkai": 0,
                            "s2_beomgyu": 5, "s2_taehyun": 4, "s2_soobin": 0, "s2_yeonjun": 0, "s2_hueningkai": 0},
                 "special": {}, "awardedQuestions": {"SC101": {"at": 100}}, "completedCount": 6,
                 "history": [{"type": "award", "code": "SC101", "card": "beomgyu", "at": 100}]},
        "time": copy.deepcopy(BASE_TIME),
        "study_lab": {
            "science": {"answers": ({"SC101": 3} if sci_seed else {}), "hints": {}, "explains": {}, "answerAt": ({"SC101": 100} if sci_seed else {}), "hintAt": {}, "explainAt": {}},
            "korean": {"choice": {}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {},
                       "choiceAt": {}, "hintAt": {}, "explainAt": {}, "essayAt": {}, "gradeAt": {}, "memoAt": {}, "highlightAt": {}},
            "updated_at": {"science": 100, "korean": 0}
        },
        "vocab": {"v": 1, "resetAt": 0, "examDate": "", "examTime": "", "selected": [], "cards": {},
                  "customSets": [], "poca": {"streak": 0}, "pref": {},
                  "stats": {"answered": 0, "correct": 0}, "updatedAt": 0},
        "listStars": {"v": 1, "marks": {}, "resetAt": 0, "updatedAt": 0},
        "hanja": hanja if hanja is not None else {"v": 1, "marks": {}, "updatedAt": 0},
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
    def __init__(self, doc=None):
        self.doc = doc if doc is not None else base_remote_doc()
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


def read_hanja(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_hanja_v1') || 'null'); } catch (e) { return null; } }")


def init_script(api_doc):
    kv = {"omr.v1.pat": "qa-token", "study_lab_time_v1": json.dumps(api_doc.get("time") or BASE_TIME, ensure_ascii=False)}
    return "(() => { try { const kv = %s; Object.keys(kv).forEach(function(k){ localStorage.setItem(k, kv[k]); }); } catch (e) {} })();" % json.dumps(kv, ensure_ascii=False)


def open_app(b, doc=None):
    api = MockApi(doc)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR", color_scheme="light")
    ctx.route("https://api.github.com/**", api.handler)
    ctx.route("http://151.145.74.100:5000/**", oracle_stub)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.clock.install(time=FIXED_EPOCH)
    page.add_init_script(init_script(api.doc))
    page.goto(URL, wait_until="load", timeout=45000)
    page.wait_for_selector('[data-study-open="hanja"]', timeout=20000)
    page.wait_for_timeout(400)   # 초기 pull·적용 대기
    # evaluate 로 읽은 시각보다 가짜 시계가 몇 ms 더 흘러간 뒤 pause_at 이 불리면 "past" 오류(레이스) — 50ms 뒤로 잡는다
    page.clock.pause_at(page.evaluate("Date.now()") / 1000.0 + 0.05)
    return ctx, page, api, errs


def enter(page, subject, selector):
    page.locator(f'[data-study-open="{subject}"]').click()
    page.wait_for_selector(selector, timeout=10000)
    page.wait_for_timeout(150)


def run_flush_sync(page, ms=5000):
    page.clock.run_for(ms)
    page.wait_for_timeout(500)


def scenario_cache_data(b):
    ctx, page, api, errs = open_app(b)
    try:
        srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
        hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\"stylesheet\"]')).map(l => l.getAttribute('href') || '')")
        check(any(f"study-hanja.js?v={BUSTER}" in s for s in srcs), f"index.html: study-hanja.js?v={BUSTER} 로드")
        for needle in ("study.js?v=20270102-season456", "sync.js?v=20261223-geom", "app.js?v=20261223-title"):
            check(any(needle in s for s in srcs), f"index.html: {needle} 로드")
        check(any("style.css?v=20270102-season456" in h for h in hrefs), "style.css?v=20270102-season456")
        check(any("reward.js?v=20261225-rewardcenter" in s for s in srcs) and any("poca.js?v=20261226-pocafix" in s for s in srcs),
              "기존 reward.js·poca.js 버스터 유지(rewardcenter·pocafix)")
        font = page.evaluate("""async () => {
          try {
            await document.fonts.load("400 16px 'Noto Sans KR Hanja'", "氣化脊椎動物");
            const fs = Array.from(document.fonts).filter(f => (f.family || "").indexOf("Hanja") >= 0).map(f => f.family + ":" + f.status);
            const r = await fetch("fonts/NotoSansCJKkr-Hanja-subset.woff2", { cache: "no-store" });
            return { check: document.fonts.check("400 16px 'Noto Sans KR Hanja'", "氣化"), faces: fs, woff: r.status, size: Number(r.headers.get("content-length") || 0) };
          } catch (e) { return { err: String(e) }; }
        }""")
        check(font.get("check") is True and any("loaded" in x for x in font.get("faces", [])) and font.get("woff") == 200,
              f"한자 전용 서브셋 폰트 로드(Noto Sans KR Hanja · woff2 {font.get('size')}B) — 공신폰 시스템 폰트 무관하게 144자 표시")
        info = page.evaluate("""() => {
          const H = window.HANJA_STUDY || {};
          const cnt = {science:0,korean:0,social:0};
          (H.terms||[]).forEach(t => cnt[t.subject]++);
          const ids = (H.terms||[]).map(t => t.id);
          return { n: (H.terms||[]).length, cnt, uniq: new Set(ids).size, subs: (H.subjects||[]).map(s=>s.key),
                   sciQ: Object.keys(H.sciQRefs||{}).length, korQ: Object.keys(H.korQRefs||{}).length,
                   sciU: Object.keys(H.sciRefs||{}).length, korS: Object.keys(H.korRefs||{}).length,
                   sci: (window.SCIENCE_STUDY.questions||[]).length, kor: (window.KOREAN_STUDY.questions||[]).length };
        }""")
        check(info["n"] == 80 and info["uniq"] == 80, f"HANJA_STUDY 80단어 · id 유일 ({info['n']}/{info['uniq']})")
        check(info["cnt"] == {"science": 37, "korean": 21, "social": 22}, f"과목별 단어 수 {info['cnt']}")
        check(info["subs"] == ["science", "korean", "social"], "subjects 메타")
        check(info["sciQ"] == 30 and info["korQ"] == 32 and info["sciU"] == 6 and info["korS"] == 8,
              f"62문항/14영역 refs ({info['sciQ']}+{info['korQ']}, {info['sciU']}+{info['korS']})")
        old_ok = page.evaluate("""() => {
          const sc = (window.SCIENCE_STUDY.questions||[]).map(q=>q.code), kr = (window.KOREAN_STUDY.questions||[]).map(q=>q.code);
          const oldSc = [], oldKr = [];
          for (let i=1;i<=30;i++) oldSc.push("SC1"+String(i).padStart(2,"0"));
          for (let i=1;i<=16;i++) { oldKr.push("KR1"+String(i).padStart(2,"0")); oldKr.push("KR2"+String(i).padStart(2,"0")); }
          return oldSc.every(c=>sc.indexOf(c)>=0) && oldKr.every(c=>kr.indexOf(c)>=0);
        }""")
        check(info["sci"] == 110 and info["kor"] == 96 and old_ok, f"기존 데이터 무손상(SC101~130·KR101~216 유지) + 시즌 3~6 보강 — 과학 110 · 국어 96문항 ({info['sci']}/{info['kor']})")
        home = page.inner_text("#app")
        check("漢 독해 한자" in home and "3과목 · 80단어" in home and "알겠음 0/80" in home, "홈 漢 카드(3과목 · 80단어 · 알겠음 0/80)")
        check(page.locator(".subject-card").count() == 4 and page.locator(".study-card").count() == 4, "홈 공부 카드 4개(과학·국어·漢·도형)")
        no_overflow(page, "홈")
        shot(page, "home-4cards.png")
        check(len(errs) == 0, f"홈 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_existing_questions(b):
    ctx, page, api, errs = open_app(b, base_remote_doc(sci_seed=False))
    try:
        enter(page, "science", "#q-SC101")
        check(page.locator(".q-item").count() == 5 and page.locator(".unit-tab").count() == 26, "과학 1단원 확인 퀴즈 5문항 · 단원 탭 26개(중1 6 + 취약 보강 5 + 심화 15)")
        box = page.locator('details.hj-box[data-hjk="sci:SC1"]')
        check(box.count() == 1, "과학 개념 카드: 접이식 독해 한자 박스(sci:SC1)")
        summ = box.locator("summary").inner_text()
        check("독해 한자" in summ and "5개" in summ, f"개념 한자 박스 요약: {summ.replace(chr(10),' ')}")
        check(not box.evaluate("d => d.open"), "기본 접힘(가독성 유지)")
        box.locator("summary").click()
        page.wait_for_timeout(120)
        check(box.evaluate("d => d.open"), "탭하면 펼쳐짐")
        rows = box.locator(".hj-row").count()
        txt = box.inner_text()
        check(rows == 5 and "척추동물" in txt and "脊椎動物" in txt and "등뼈 척" in txt and "무리 류" in txt
              and "등뼈(척추)가 있는 동물" in txt, f"SC1 한자 5개 — 뜻 쪼개기·한 줄 의미 표시")
        no_overflow(page, "과학 개념 + 한자 박스")
        shot(page, "science-concept-hanja.png")

        # SC101 오답 선택 → 해설 열기 → 해설 아래 독해 한자 줄
        ans = page.evaluate("SCIENCE_STUDY.units[0].questions[0].answer")
        wrong = 0 if ans != 0 else 1
        page.locator(f'#q-SC101 .opt[data-i="{wrong}"]').click()
        page.wait_for_timeout(150)
        page.locator('#q-SC101 [data-st-action="sci-explain"]').click()
        page.wait_for_timeout(150)
        ex = page.locator("#q-SC101 .qi-explain")
        check(ex.count() == 1 and ex.locator(".qi-hj").count() == 1, "SC101 해설: 독해 한자 줄 .qi-hj 표시")
        ext = ex.inner_text()
        check("글자 뜻으로 읽기" in ext and "脊椎動物" in ext and "哺乳類" in ext and "兩棲類" in ext,
              "SC101 해설 한자: 척추동물·포유류·양서류 (한자+훈음)")
        check(page.locator('details.hj-box[data-hjk="sci:SC1"]').evaluate("d => d.open"), "해설 토글 재렌더 후에도 개념 한자 박스 열림 상태 유지")
        no_overflow(page, "과학 SC101 해설 + 한자")
        page.locator("#q-SC101 .qi-hj").scroll_into_view_if_needed()
        page.wait_for_timeout(150)
        shot(page, "science-explain-hanja-SC101.png")

        # SC102 정답 → 기존 포카 조각 지급 로직 그대로
        a2 = page.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC102').answer")
        page.locator(f'#q-SC102 .opt[data-i="{a2}"]').click()
        page.wait_for_timeout(250)
        # 포카 지급(모달)일 수 있으니 닫기 버튼이 있으면 닫는다
        for sel in [".poca-award .poca-x", ".poca-x", ".modal-overlay [data-poca-action='close']"]:
            loc = page.locator(sel)
            if loc.count() and loc.first.is_visible():
                try:
                    loc.first.click(); page.wait_for_timeout(150)
                except Exception:
                    pass
        poca = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_poca_v1') || 'null'); } catch (e) { return null; } }")
        aq = (poca or {}).get("awardedQuestions") or {}
        check("SC102" in aq, f"SC102 정답 → 포카 조각 최초 1회 지급 유지 (awardedQuestions 키 {sorted(aq.keys())[:5] if hasattr(aq,'keys') else aq})")
        # 포카 바인더 열림 확인
        if page.locator(".poca-head-btn").count():
            page.locator(".poca-head-btn").first.click()
            page.wait_for_timeout(250)
            check(page.locator(".modal.poca-binder").count() == 1, "포카 바인더 모달 열림(무손상)")
            page.locator(".poca-overlay .poca-x").first.click()
            page.wait_for_timeout(150)

        page.locator('[data-st-action="home"]').click()
        page.wait_for_selector('[data-study-open="korean"]', timeout=8000)
        page.wait_for_timeout(120)
        kor_card = page.inner_text('[data-study-open="korean"]')
        check("24세트 · 96문항" in kor_card and "객관식 0/64" in kor_card, "국어 카드 진행률(24세트 96문항 · 객관식 0/64)")
        enter(page, "korean", "#q-KR101")
        check(page.locator(".q-item").count() == 4, "국어 세트 1: 객관식 3 + 서술형 1")
        kbox = page.locator('details.hj-box[data-hjk="kor:KR1"]')
        check(kbox.count() == 1, "국어 지문: 독해 한자 박스(kor:KR1)")
        kbox.locator("summary").click()
        page.wait_for_timeout(120)
        ktxt = kbox.inner_text()
        check(kbox.locator(".hj-row").count() == 4 and "公正" in ktxt and "差等" in ktxt and "공평할 공" in ktxt,
              "KR1 한자 4개 — 공정·정의·평등·차등")
        kans = page.evaluate("KOREAN_STUDY.sets[0].questions[0].answer")
        kwrong = 0 if kans != 0 else 1
        page.locator(f'#q-KR101 .opt[data-i="{kwrong}"]').click()
        page.wait_for_timeout(150)
        page.locator('#q-KR101 [data-st-action="kor-explain"]').click()
        page.wait_for_timeout(150)
        kex = page.locator("#q-KR101 .qi-explain")
        check(kex.count() == 1 and kex.locator(".qi-hj .hj-row").count() == 4 and "公正" in kex.inner_text(),
              "KR101 해설: 독해 한자 4줄 표시")
        check(page.locator('details.hj-box[data-hjk="kor:KR1"]').evaluate("d => d.open"), "해설 재렌더 후 지문 한자 박스 열림 유지")
        no_overflow(page, "국어 KR1 지문·해설 + 한자")
        shot(page, "korean-passage-hanja-KR1.png")
        # 서술형 힌트에도 한자 줄
        page.locator('#q-KR104 [data-st-action="kor-hint"]').click()
        page.wait_for_timeout(150)
        essay_hint = page.locator("#q-KR104 .qi-hint")
        check(essay_hint.count() == 1, "KR104 힌트 열기")
        check(page.locator('#q-KR104 + .qi-hj, .qi-hj').count() >= 2, "KR104 서술형 힌트에도 독해 한자 줄")
        check(len(errs) == 0, f"기존 문항 시나리오 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_hanja_view(b):
    ctx, page, api, errs = open_app(b)
    try:
        enter(page, "hanja", ".hj-card")
        cls = page.evaluate("document.getElementById('app').className")
        check("study" in cls and "hanja" in cls, f"漢 화면 class: {cls}")
        n = page.locator(".hj-card").count()
        check(n == 80, f"전체 카드 80개 렌더 ({n})")
        pill = page.locator(".study-count-pill").inner_text()
        check("알겠음 0/80" in pill, f"상단 카운트 pill: {pill}")
        tabs = page.locator(".unit-tabs .unit-tab").all_inner_texts()
        check(len(tabs) == 4 and "전체 80" in tabs[0] and "과학 37" in tabs[1] and "국어 21" in tabs[2] and "사회 22" in tabs[3],
              f"과목 탭: {tabs}")
        first = page.locator(".hj-card").first.inner_text()
        check("기화" in first and "氣化" in first and "기운 기" in first and "될 화" in first
              and "액체가 기체로 변하는 상태 변화" in first and "물이 수증기로 변하는 것이 기화야" in first,
              "첫 카드(기화 氣化): 글자 뜻 + 한 줄 의미 + 교과서 예")
        # 카드마다 필수 요소
        bad = page.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.hj-card'));
          let bad = 0;
          cards.forEach(c => { if (!c.querySelector('.hj-word') || !c.querySelector('.hj-hanja') || !c.querySelector('.hj-ch')
                                  || !c.querySelector('.hj-mean') || !c.querySelector('.hj-ex') || !c.querySelector('[data-st-action="hj-know"]')
                                  || !c.querySelector('[data-st-action="hj-star"]')) bad++; });
          return bad;
        }""")
        check(bad == 0, f"80카드 모두 단어·한자·쪼개기·의미·예·버튼 보유 (누락 {bad})")
        no_overflow(page, "漢 독해 한자 전체")
        shot(page, "hanja-cards-all.png")
        page.evaluate("document.documentElement.setAttribute('data-theme', 'dark')")
        page.wait_for_timeout(120)
        shot(page, "hanja-cards-dark.png")
        page.evaluate("document.documentElement.setAttribute('data-theme', 'light')")
        page.wait_for_timeout(80)

        # 알겠음 토글
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-know"]').click()
        page.wait_for_timeout(150)
        st = read_hanja(page)
        mk = (st or {}).get("marks", {}).get("氣化", {})
        check(bool(mk.get("k")) and mk["k"]["v"] == 1 and mk["k"]["t"] > 0, f"알겠음 → study_lab_hanja_v1 marks['氣化'].k={mk.get('k')}")
        check(page.locator('.hj-card[data-hj-card="氣化"]').evaluate("e => e.classList.contains('known')"), "카드 known 표시")
        check("알겠음 1/80" in page.locator(".study-count-pill").inner_text(), "pill 알겠음 1/80")
        # 별표 토글
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-star"]').click()
        page.wait_for_timeout(150)
        st = read_hanja(page)
        mk = st["marks"]["氣化"]
        check(mk["s"]["v"] == 1 and mk["k"]["v"] == 1, f"별표 → marks['氣化'].s={mk['s']} (알겠음 유지)")
        check("별표 1" in page.locator(".study-progress-row").inner_text(), "진행줄 별표 1")
        check(page.locator('.hj-card[data-hj-card="氣化"]').evaluate("e => e.classList.contains('starred')"), "카드 starred 표시")
        # 알겠음 해제 → tombstone(v:0) + 시각 증가
        t_on = mk["k"]["t"]
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-know"]').click()
        page.wait_for_timeout(150)
        mk2 = read_hanja(page)["marks"]["氣化"]
        check(mk2["k"]["v"] == 0 and mk2["k"]["t"] > t_on, f"알겠음 해제 → tombstone v:0 · t 증가 ({t_on} → {mk2['k']['t']})")
        check("알겠음 0/80" in page.locator(".study-count-pill").inner_text(), "해제 후 pill 알겠음 0/80")
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-know"]').click()
        page.wait_for_timeout(150)

        # 과목 탭 필터
        for sub, expect, label in [("science", 37, "과학 37"), ("korean", 21, "국어 21"), ("social", 22, "사회 22"), ("all", 80, "전체 80")]:
            page.locator(f'[data-st-action="hj-filter"][data-sub="{sub}"]').click()
            page.wait_for_timeout(150)
            c = page.locator(".hj-card").count()
            check(c == expect, f"과목 탭 {label}: 카드 {c}개")
            no_overflow(page, f"漢 탭 {label}")
        # 별표만 보기
        page.locator('[data-st-action="hj-onlystar"]').click()
        page.wait_for_timeout(150)
        check(page.locator(".hj-card").count() == 1 and "기화" in page.locator(".hj-card").inner_text(), "별표만 보기: 별표한 1장만")
        shot(page, "hanja-starred-filter.png")
        page.locator('[data-st-action="hj-onlystar"]').click()
        page.wait_for_timeout(150)
        check(page.locator(".hj-card").count() == 80, "별표만 보기 해제 → 전체 80")
        # 맨 끝까지 스크롤 — 360 가로 넘침 없음
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(200)
        last = page.locator(".hj-card").last.inner_text()
        check("경계" in last and "境界" in last, "마지막 카드 경계 境界 (사회)")
        no_overflow(page, "漢 독해 한자 끝까지 스크롤")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        check(len(errs) == 0, f"漢 화면 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_sync(b):
    remote_hanja = {"v": 1, "marks": {"重力": {"k": {"v": 1, "t": 1700000000000}}, "密度": {"k": {"v": 1, "t": 1700000000000}, "s": {"v": 1, "t": 1700000000000}}}, "updatedAt": 1700000000000}
    doc = base_remote_doc(remote_hanja)
    ctx, page, api, errs = open_app(b, doc)
    try:
        # pull 반영: 다른 기기에서 알겠음한 重力·密度 가 로컬에 적용
        local = read_hanja(page)
        lm = (local or {}).get("marks", {})
        check(lm.get("重力", {}).get("k", {}).get("v") == 1 and lm.get("密度", {}).get("s", {}).get("v") == 1,
              "원격 hanja pull → 로컬 study_lab_hanja_v1 에 적용(다른 기기의 알겠음·별표)")
        page.wait_for_timeout(200)
        home = page.inner_text("#app")
        check("알겠음 2/80" in home or "알겠음 2/80" in page.inner_text('[data-study-open="hanja"]'), "홈 漢 카드에 동기화된 알겠음 2/80 반영")
        enter(page, "hanja", ".hj-card")
        check(page.locator('.hj-card[data-hj-card="重力"]').evaluate("e => e.classList.contains('known')"), "漢 화면 카드 重力 known 표시")
        # 내 기기에서 알겠음·별표 토글 → 자동 PUT
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-know"]').click()
        page.wait_for_timeout(120)
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-star"]').click()
        page.wait_for_timeout(120)
        run_flush_sync(page, 5000)
        check(api.puts >= 1, f"토글 후 자동 PUT 발생 ({api.puts})")
        pd = api.put_docs[-1] if api.put_docs else {}
        hj = pd.get("hanja") or {}
        hm = hj.get("marks") or {}
        check(hm.get("氣化", {}).get("k", {}).get("v") == 1 and hm.get("氣化", {}).get("s", {}).get("v") == 1,
              f"PUT doc.hanja 에 氣化 알겠음+별표 반영")
        check(hm.get("重力", {}).get("k", {}).get("v") == 1 and hm.get("密度", {}).get("k", {}).get("v") == 1 and hm.get("密度", {}).get("s", {}).get("v") == 1,
              "PUT doc.hanja 에 원격 항목 유지(합집합)")
        # 기존 필드 무손상
        check(pd.get("poca", {}).get("awardedQuestions") == {"SC101": {"at": 100}}, "PUT doc.poca 무손상(한자 토글은 포카 지급 없음)")
        check(pd.get("poca", {}).get("pieces") == doc["poca"]["pieces"], "PUT doc.poca pieces 무손상")
        check(pd.get("time", {}).get("total_seconds") == 600, f"PUT doc.time total_seconds 600 유지 ({pd.get('time', {}).get('total_seconds')})")
        check(pd.get("study_lab", {}).get("science", {}).get("answers", {}).get("SC101") == 3, "PUT doc.study_lab.science 무손상(SC101=3)")
        check(pd.get("listStars") == doc["listStars"], "PUT doc.listStars 무손상")
        rd = base_remote_doc(remote_hanja)
        for k in ("poca", "listStars"):
            check(pd.get(k) == rd[k], f"PUT doc.{k} 가 원격 초기값과 동일")
        check(len(errs) == 0, f"동기화 시나리오 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_timer(b):
    doc = base_remote_doc()
    ctx, page, api, errs = open_app(b, doc)
    try:
        enter(page, "hanja", ".hj-card")
        base = read_time(page).get("total_seconds")
        page.clock.run_for(60000)
        check(read_time(page).get("total_seconds") == base, "漢 화면 60초 대기만: 아직 확정 0초(무입력 컷·액션 필수)")
        page.locator('.hj-card[data-hj-card="氣化"] [data-st-action="hj-know"]').click()
        page.wait_for_timeout(200)
        t = read_time(page)
        p = t.get("proof") or {}
        delta = t.get("total_seconds", 0) - base
        check(58 <= delta <= 62, f"알겠음 토글 → 그동안 고민한 {delta}초 확정 적립")
        check(p.get("sci_actions") == 1 and p.get("last_action_at", 0) > 0, f"과학 카드 토글 → sci_actions={p.get('sci_actions')}")
        # 국어/사회 카드는 kor_actions
        page.locator('[data-st-action="hj-filter"][data-sub="korean"]').click()
        page.wait_for_timeout(120)
        page.clock.run_for(40000)
        page.locator('[data-st-action="hj-know"]').first.click()
        page.wait_for_timeout(200)
        t2 = read_time(page)
        p2 = t2.get("proof") or {}
        d2 = t2.get("total_seconds", 0) - t.get("total_seconds", 0)
        check(38 <= d2 <= 42 and p2.get("kor_actions") == 1, f"국어 카드 토글 → {d2}초 확정 · kor_actions={p2.get('kor_actions')}")
        poca = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_poca_v1') || 'null'); } catch (e) { return null; } }")
        aq = sorted(((poca or {}).get("awardedQuestions") or {}).keys())
        check(aq == ["SC101"], f"漢 독해 한자 토글은 포카 조각을 지급하지 않음 (awardedQuestions={aq}, 시드 1개 그대로)")
        check(len(errs) == 0, f"타이머 시나리오 콘솔·페이지 오류 0 ({errs[:2]})")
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
            for fn in (scenario_cache_data, scenario_existing_questions, scenario_hanja_view, scenario_sync, scenario_timer):
                try:
                    fn(b)
                except Exception as e:
                    check(False, f"[{fn.__name__}] 예외: {type(e).__name__}: {e}")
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
