#!/usr/bin/env python3
"""study-lab · 📐 도형 개념·60도형 온라인 배포·동기화 QA (360×800)

검증 범위:
  A) 캐시 버스터 20261223-geom · 홈 4카드(과학·국어·漢·도형) · 기존 62문항/포카/시간 무손상 · 가로 넘침 0
  B) 홈 도형 카드 → geom/ 이동 · 뒤로가기 링크 · 개념 카드 25 · 문항 도형 60 · 패턴 6 · 그림 로드 · 가로 넘침 0
  C) 봤어요 토글 — study_lab_geom_viewed_v1 { v:1, viewed:{id:{v,t}}, updatedAt } LWW(tombstone v:0) · 진행률 · 탭 전환
  D) 동기화 — api.github.com 스텁(실제 sync-data 무접촉): 원격 geom pull · 토글 후 PUT geom 반영 · tombstone 왕복
     · 기존 poca/time/study_lab/hanja/listStars 무손상 · 포카 조각 추가 없음
  E) 기존 과학·국어·漢 독해 한자 카드 진입 무손상

실행(로컬): QA_REPOS_ROOT=/workspace/work/qa-root QA_OUT=/workspace/downloads/study-lab-geom-qa python3 qa/qa_geom_360.py
실행(라이브): LIVE=1 QA_OUT=/workspace/downloads/study-lab-geom-qa python3 qa/qa_geom_360.py
"""
import base64
import copy
import functools
import http.server
import json
import os
import sys
import threading
import urllib.parse

from playwright.sync_api import sync_playwright

WORKSPACE = os.environ.get("QA_WORKSPACE") or "/workspace"
OUT = os.environ.get("QA_OUT") or os.path.join(WORKSPACE, "downloads", "study-lab-geom-qa")
os.makedirs(OUT, exist_ok=True)
LIVE = os.environ.get("LIVE") == "1" or bool(os.environ.get("LIVE_URL"))
TAG = "live" if LIVE else "local"
W, H = 360, 800
PORT = int(os.environ.get("QA_PORT") or 8796)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
REPOS_ROOT = os.environ.get("QA_REPOS_ROOT") or os.path.join(WORKSPACE, "repos")
FIXED_EPOCH = 1798000000  # 2026-12-23 무렵 고정 시각(초)
URL = os.environ.get("LIVE_URL_STUDYLAB") or ("https://junhojay0102.github.io/study-lab/" if LIVE else f"http://127.0.0.1:{PORT}/study-lab/index.html")
GEOM_URL = urllib.parse.urljoin(URL, "geom/")
BUSTER = "20270102-season456"  # study.js·style.css (2027-01-02 시즌 4~6 과학 SC401~620·국어 KR401~616) · app.js 는 20261223-title 유지
SYNC_BUSTER = "20261223-geom"  # sync.js 는 그대로
APP_BUSTER = "20261223-title"  # app.js 는 그대로

BASE_TIME = {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0,
             "last_active": 0, "updated_at": 0,
             "proof": {"sci_actions": 0, "kor_actions": 0, "vocab_actions": 0, "discarded_seconds": 0,
                       "discarded_events": 0, "last_action_at": 0, "idle_cap_s": 90, "version": 2}}


def base_remote_doc(geom=None, hanja=None, sci_seed=True):
    return {
        "v": 1, "updated_at": "2026-12-23T12:00:00.000Z",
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
        "geom": geom if geom is not None else {"v": 1, "viewed": {}, "updatedAt": 0},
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


def shot(page, name, full_page=False):
    path = os.path.join(OUT, f"{TAG}-{name}")
    page.screenshot(path=path, full_page=full_page)
    print("SHOT", path)
    return path


def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")


def read_time(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_time_v1') || 'null'); } catch (e) { return null; } }")


def read_geom(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('study_lab_geom_viewed_v1') || 'null'); } catch (e) { return null; } }")


def init_script(api_doc):
    kv = {"omr.v1.pat": "qa-token",
          "study_lab_time_v1": json.dumps(api_doc.get("time") or BASE_TIME, ensure_ascii=False)}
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
    page.wait_for_selector('[data-geom-open="geom"]', timeout=20000)
    page.wait_for_timeout(400)   # 초기 pull·적용 대기
    page.clock.pause_at(page.evaluate("Date.now()") / 1000.0)
    return ctx, page, api, errs


def run_flush_sync(page, ms=5000):
    page.clock.run_for(ms)
    page.wait_for_timeout(500)


def goto_geom_from_home(page):
    page.locator('a.geom[data-geom-open="geom"]').click()
    page.wait_for_selector("#cards .card", timeout=20000)
    page.wait_for_timeout(300)


def scenario_home_and_cache(b):
    ctx, page, api, errs = open_app(b)
    try:
        srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
        hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\"stylesheet\"]')).map(l => l.getAttribute('href') || '')")
        for needle in (f"study.js?v={BUSTER}", f"sync.js?v={SYNC_BUSTER}", f"app.js?v={APP_BUSTER}"):
            check(any(needle in s for s in srcs), f"index.html: {needle} 로드")
        check(any(f"style.css?v={BUSTER}" in h for h in hrefs), f"style.css?v={BUSTER}")
        check(any("study-hanja.js?v=20261223-hanja" in s for s in srcs), "기존 study-hanja.js?v=20261223-hanja 유지")
        check(any("reward.js?v=20261225-rewardcenter" in s for s in srcs) and any("poca.js?v=20261226-pocafix" in s for s in srcs),
              "기존 reward.js·poca.js 버스터 유지(rewardcenter·pocafix)")

        info = page.evaluate("""() => ({
          sci: (window.SCIENCE_STUDY && window.SCIENCE_STUDY.questions || []).length,
          kor: (window.KOREAN_STUDY && window.KOREAN_STUDY.questions || []).length,
          hanja: (window.HANJA_STUDY && window.HANJA_STUDY.terms || []).length,
          study: !!(window.StudyMode && window.StudyMode.open),
          poca: !!(window.Poca && window.Poca.homeEntryHTML),
          reward: !!(window.StudyReward && window.StudyReward.getState),
          cards: document.querySelectorAll('.subject-card').length,
          studyCards: document.querySelectorAll('.study-card').length,
          geomA: !!document.querySelector('a.geom[data-geom-open="geom"]'),
          geomHref: (document.querySelector('a.geom') || {}).getAttribute ? document.querySelector('a.geom').getAttribute('href') : '',
          geomTag: (document.querySelector('a.geom') || {}).tagName || ''
        })""")
        check(info["sci"] == 110 and info["kor"] == 96, f"데이터 무손상 — 기존 62문항 + 시즌 3~6 보강 = 과학 {info['sci']} · 국어 {info['kor']}문항")
        check(info["hanja"] == 80, f"漢 독해 한자 80단어 무손상 ({info['hanja']})")
        check(info["study"] and info["poca"] and info["reward"], "StudyMode·Poca·StudyReward 로드")
        check(info["cards"] == 4 and info["studyCards"] == 4, f"홈 공부 카드 4개 ({info['cards']}/{info['studyCards']})")
        check(info["geomA"] and info["geomTag"] == "A" and info["geomHref"] == "geom/", f"4번째 카드 = geom/ 링크 <a> ({info['geomHref']})")

        cards_txt = page.locator(".subject-card").all_inner_texts()
        check("과학 · 개념 1회독 + 취약 보강" in cards_txt[0] and "푼 문항 1/110" in cards_txt[0], "1번 카드 과학 무손상(1회독 + 취약 보강 · 1/110)")
        check("국어 · 탈내신 교양 비문학" in cards_txt[1] and "객관식 0/64" in cards_txt[1], "2번 카드 국어 무손상(24세트 96문항 · 0/64)")
        check("漢 독해 한자" in cards_txt[2] and "3과목 · 80단어" in cards_txt[2] and "알겠음 0/80" in cards_txt[2], "3번 카드 漢 독해 한자 무손상")
        g = cards_txt[3]
        check("도형 개념·도형 60" in g and "그림 25 · 수정 도형 60" in g and "봤어요 0/25" in g, f"4번 카드 도형 개념·도형 60 (그림 25 · 수정 도형 60 · 봤어요 0/25)")
        check("Ch.1 삼각형 9" in g and "Ch.2 피타고라스 8" in g and "Ch.3 원·삼각비 8" in g, "도형 카드 단원 칩 9·8·8")
        no_overflow(page, "홈 4카드")
        shot(page, "home-4cards.png", full_page=True)
        check(len(errs) == 0, f"홈 콘솔·페이지 오류 0 ({errs[:2]})")

        # 기존 3카드 진입 무손상 (과학 → 홈 → 국어 → 홈 → 漢 → 홈)
        page.locator('[data-study-open="science"]').click()
        page.wait_for_selector("#app.study", timeout=8000)
        check(page.locator(".q-item").count() >= 5, "기존 과학 카드 진입 → 문항 표시")
        page.locator('[data-st-action="home"]').first.click()
        page.wait_for_selector('[data-geom-open="geom"]', timeout=8000)
        page.locator('[data-study-open="korean"]').click()
        page.wait_for_selector(".study-passage", timeout=8000)
        check(page.locator(".study-passage").count() >= 1, "기존 국어 카드 진입 → 지문 표시")
        page.locator('[data-st-action="home"]').first.click()
        page.wait_for_selector('[data-geom-open="geom"]', timeout=8000)
        page.locator('[data-study-open="hanja"]').click()
        page.wait_for_selector(".hj-card", timeout=8000)
        check(page.locator(".hj-card").count() == 80, "기존 漢 독해 한자 카드 진입 → 80카드")
        page.locator('[data-st-action="home"]').first.click()
        page.wait_for_selector('[data-geom-open="geom"]', timeout=8000)
        check(page.locator(".subject-card").count() == 4 and page.locator(".study-card").count() == 4, "홈 복귀 → 4카드 유지")
        check(len(errs) == 0, f"기존 카드 왕복 후 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_geom_page(b):
    ctx, page, api, errs = open_app(b)
    try:
        goto_geom_from_home(page)
        check(page.url.rstrip("/").endswith("/geom"), f"홈 도형 카드 → geom/ 이동 ({page.url})")
        srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
        check(any("../sync.js?v=20261223-geom" in s for s in srcs), "geom/index.html: ../sync.js?v=20261223-geom 로드")
        check(page.locator(".psync-chip").count() == 1, "geom/ 화면에도 동기화 상태 칩 표시")

        back = page.locator("nav.backbar a")
        check(back.count() == 1 and back.get_attribute("href") == "../" and "← 종합 학습실로 돌아가기" in back.inner_text(),
              "상단 뒤로가기 링크 '← 종합 학습실로 돌아가기' (../)")

        counts = page.evaluate("""() => ({
          cards: document.querySelectorAll('#cards .card').length,
          figitems: document.querySelectorAll('.figitem').length,
          patitems: document.querySelectorAll('.patitem').length,
          imgs: document.querySelectorAll('img').length,
          chips: Array.from(document.querySelectorAll('#chChips .chip')).map(c => c.innerText.replace(/\\s+/g,' ').trim()),
          modes: Array.from(document.querySelectorAll('#modeNav button')).map(c => c.innerText.replace(/\\s+/g,' ').trim()),
          title: document.title,
          pv: document.getElementById('pv').textContent,
          pt: document.getElementById('pt').textContent,
          visibleCards: Array.from(document.querySelectorAll('#cards .card')).filter(c => !c.hidden).length,
          c101: (document.querySelector('#c101') || {}).innerText || ''
        })""")
        check(counts["cards"] == 25, f"개념 카드 25 ({counts['cards']})")
        check(counts["figitems"] == 60, f"문항 도형 60 ({counts['figitems']})")
        check(counts["patitems"] == 6, f"보조선 패턴 6 ({counts['patitems']})")
        check(counts["imgs"] == 91, f"그림 img 요소 91 (개념 25+문항 60+패턴 6) ({counts['imgs']})")
        check(counts["pv"] == "0" and counts["pt"] == "9" and counts["visibleCards"] == 9, f"기본 Ch.1 9장 · 봤어요 0/9 ({counts['pv']}/{counts['pt']}, visible={counts['visibleCards']})")
        check("Ch.1 삼각형 9" in counts["chips"] and "Ch.2 피타고라스 8" in counts["chips"] and "Ch.3 원·삼각비 8" in counts["chips"] and "전체 25" in counts["chips"],
              f"단원 칩 {counts['chips']}")
        check(any("개념 사전 25" in m for m in counts["modes"]) and any("문항 도형 60" in m for m in counts["modes"]), f"모드 탭 {counts['modes']}")
        check("내심 — 세 각의 이등분선이 만나는 한 점" in counts["c101"] and "∠BIC = 90° + ½∠A" in counts["c101"], "c101 내심 개념 카드 내용")

        # 개념 Ch.1 끝까지 스크롤 — 그림 로드·가로 넘침 0
        h = page.evaluate("document.body.scrollHeight")
        y = 0
        while y < h:
            page.evaluate("(v) => window.scrollTo(0, v)", y)
            page.wait_for_timeout(70)
            y += 600
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(700)
        broken = page.evaluate("Array.from(document.querySelectorAll('#cards .card:not([hidden]) img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'))")
        check(len(broken) == 0, f"개념 Ch.1 그림 모두 로드 (깨진 그림 {broken[:3]})")
        no_overflow(page, "도형 개념 Ch.1")
        shot(page, "geom-ch1.png")

        # 봤어요 토글 — LWW(tombstone) 구조
        page.locator('#c101 .viewed').click()
        page.wait_for_timeout(150)
        st = read_geom(page)
        v101 = ((st or {}).get("viewed") or {}).get("c101") or {}
        check(st and st.get("v") == 1 and v101.get("v") == 1 and v101.get("t", 0) > 0 and st.get("updatedAt", 0) >= v101.get("t", 0),
              f"봤어요 켬 → study_lab_geom_viewed_v1 viewed.c101={v101}")
        check(page.locator('#c101 .viewed').inner_text() == "봤어요 ✓" and page.locator("#pv").inner_text() == "1", "UI: c101 봤어요 ✓ · 진행 1")
        t_on = v101["t"]
        page.locator('#c101 .viewed').click()
        page.wait_for_timeout(150)
        st2 = read_geom(page)
        v101b = st2["viewed"]["c101"]
        check(v101b["v"] == 0 and v101b["t"] > t_on, f"봤어요 해제 → tombstone v:0 · t 증가 ({t_on} → {v101b['t']})")
        check(page.locator("#pv").inner_text() == "0" and page.locator('#c101 .viewed').inner_text() == "봤어요", "UI: 해제 후 진행 0")
        page.locator('#c101 .viewed').click()
        page.wait_for_timeout(150)
        v101c = read_geom(page)["viewed"]["c101"]
        check(v101c["v"] == 1 and v101c["t"] > v101b["t"], "다시 봤어요 켬 → v:1 · t 증가")

        # 칩 전환
        page.locator('#chChips .chip[data-ch="all"]').click()
        page.wait_for_timeout(150)
        check(page.locator("#pt").inner_text() == "25" and page.locator("#pv").inner_text() == "1", "전체 칩: 25장 중 봤어요 1")
        page.locator('#chChips .chip[data-ch="2"]').click()
        page.wait_for_timeout(150)
        check(page.locator("#pt").inner_text() == "8" and page.locator("#pv").inner_text() == "0", "Ch.2 칩: 8장 · 봤어요 0")
        check(page.locator("#c101").is_hidden() and page.locator("#c201").is_visible(), "Ch.2 칩: c101 숨김 · c201 표시")
        page.locator('#chChips .chip[data-ch="1"]').click()
        page.wait_for_timeout(150)

        # 문항 도형 탭 — 60개 로드
        page.locator('#modeNav button[data-mode="figs"]').click()
        page.wait_for_timeout(250)
        figs = page.evaluate("""() => ({
          hidden: document.getElementById('figsView').hidden,
          conceptHidden: document.getElementById('conceptView').hidden,
          shown: Array.from(document.querySelectorAll('.figitem')).filter(e => e.offsetParent !== null).length,
          firstText: (document.querySelector('.figitem') || {}).innerText || ''
        })""")
        check(not figs["hidden"] and figs["conceptHidden"] and figs["shown"] == 60, f"문항 도형 탭: 60문항 표시 ({figs['shown']})")
        check("G-01" in figs["firstText"] and "정답 보기" in figs["firstText"], "문항 도형 G-01 카드 내용")
        page.locator('.figitem img[src="figs/g01.svg"]').scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        ok_g01 = page.evaluate("() => { const i = document.querySelector('.figitem img[src=\"figs/g01.svg\"]'); return !!(i && i.complete && i.naturalWidth > 0); }")
        check(ok_g01, "문항 도형 g01.svg 로드")
        no_overflow(page, "문항 도형 탭")
        page.locator('#modeNav button[data-mode="concept"]').click()
        page.wait_for_timeout(200)

        # 뒤로가기 → 홈 카드 진행률 반영
        page.locator("nav.backbar a").click()
        page.wait_for_selector('[data-geom-open="geom"]', timeout=15000)
        page.wait_for_timeout(400)
        home_geom = page.locator('a.geom').inner_text()
        check("봤어요 1/25" in home_geom, f"돌아가기 후 홈 도형 카드 봤어요 1/25 반영")
        fill_pct = page.evaluate("() => { const f = document.querySelector('a.geom .sp-fill'); const b = document.querySelector('a.geom .sp-bar'); return { fill: parseFloat(getComputedStyle(f).width), bar: b.clientWidth }; }")
        check(fill_pct["bar"] > 0 and abs(fill_pct["fill"] - fill_pct["bar"] * 0.04) <= 2.5, f"홈 진행 바 4% ({fill_pct['fill']:.1f}/{fill_pct['bar']:.1f})")
        no_overflow(page, "돌아가기 후 홈")
        check(len(errs) == 0, f"geom 화면 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_sync(b):
    remote_geom = {"v": 1, "updatedAt": 1700000000000,
                   "viewed": {"c101": {"v": 1, "t": 1700000000000},
                              "c102": {"v": 0, "t": 1700000000000},
                              "c103": {"v": 1, "t": 1700000000000}}}
    remote_hanja = {"v": 1, "marks": {"氣化": {"k": {"v": 1, "t": 100}, "s": {"v": 1, "t": 100}}}, "updatedAt": 100}
    doc = base_remote_doc(geom=remote_geom, hanja=remote_hanja)
    ctx, page, api, errs = open_app(b, doc)
    try:
        local = read_geom(page)
        lv = (local or {}).get("viewed") or {}
        check(lv.get("c101", {}).get("v") == 1 and lv.get("c102", {}).get("v") == 0 and lv.get("c103", {}).get("v") == 1,
              "원격 geom pull → 로컬 study_lab_geom_viewed_v1 에 적용(c101·c103 켬, c102 tombstone)")
        check("봤어요 2/25" in page.locator("a.geom").inner_text(), "홈 도형 카드에 동기화된 봤어요 2/25 반영")

        goto_geom_from_home(page)
        check(page.locator("#pv").inner_text() == "2", "geom 화면 Ch.1 봤어요 2/9 (c101·c103)")
        check(page.locator('#c101 .viewed').inner_text() == "봤어요 ✓" and page.locator('#c102 .viewed').inner_text() == "봤어요" and page.locator('#c103 .viewed').inner_text() == "봤어요 ✓",
              "geom 화면: c101 ✓ · c102 해제 상태 유지 · c103 ✓")

        # 내 기기에서 c104 켬 · c101 해제 → tombstone
        page.locator('#c104 .viewed').click()
        page.wait_for_timeout(120)
        page.locator('#c101 .viewed').click()
        page.wait_for_timeout(120)
        run_flush_sync(page, 5000)
        check(api.puts >= 1, f"봤어요 토글 후 자동 PUT 발생 ({api.puts})")
        pd = api.put_docs[-1] if api.put_docs else {}
        g = pd.get("geom") or {}
        gv = g.get("viewed") or {}
        check(gv.get("c104", {}).get("v") == 1 and gv.get("c104", {}).get("t", 0) > 0, f"PUT doc.geom c104 켬 ({gv.get('c104')})")
        check(gv.get("c101", {}).get("v") == 0 and gv.get("c101", {}).get("t", 0) > 1700000000000, f"PUT doc.geom c101 해제 tombstone ({gv.get('c101')})")
        check(gv.get("c103", {}).get("v") == 1 and gv.get("c102", {}).get("v") == 0, "PUT doc.geom 원격 항목(c103 켬·c102 해제) 유지")
        check(pd.get("poca", {}).get("awardedQuestions") == {"SC101": {"at": 100}}, "PUT doc.poca awardedQuestions 무손상(포카 지급 없음)")
        check(pd.get("poca", {}).get("pieces") == doc["poca"]["pieces"], "PUT doc.poca pieces 무손상")
        check(pd.get("time", {}).get("total_seconds") == 600, f"PUT doc.time total_seconds 600 유지 ({pd.get('time', {}).get('total_seconds')})")
        check(pd.get("study_lab", {}).get("science", {}).get("answers", {}).get("SC101") == 3, "PUT doc.study_lab.science 무손상(SC101=3)")
        check(pd.get("hanja") == remote_hanja, "PUT doc.hanja 무손상")
        check(pd.get("listStars") == doc["listStars"], "PUT doc.listStars 무손상")

        # 다른 기기 최신 변경: c103 해제(t=2e12, 더 새 tombstone) · c101 다시 켬(t=1.2e12, 내 로컬 해제 tombstone 보다 옛) → pull
        api.doc["geom"] = {"v": 1, "updatedAt": 2000000000000,
                           "viewed": {"c101": {"v": 1, "t": 1200000000000},
                                      "c102": {"v": 0, "t": 1700000000000},
                                      "c103": {"v": 0, "t": 2000000000000},
                                      "c104": {"v": 1, "t": 1700000000000}}}
        page.evaluate("() => window.ProgressSync.pull()")
        page.wait_for_timeout(700)
        lv2 = (read_geom(page) or {}).get("viewed") or {}
        check(lv2.get("c103", {}).get("v") == 0, f"더 새 원격 tombstone(c103 v:0 t=2e12) → 로컬 해제 유지 ({lv2.get('c103')})")
        check(lv2.get("c101", {}).get("v") == 0, f"내 로컬 최신 해제 tombstone 이 옛 원격 켬(t=1.2e12)을 되살리지 않음 ({lv2.get('c101')})")
        check(lv2.get("c104", {}).get("v") == 1, "c104 켬 유지")
        page.wait_for_timeout(200)
        check(page.locator("#pv").inner_text() == "1", f"pull 후 geom 화면 진행률 1 (c104 만) ({page.locator('#pv').inner_text()})")
        check(page.locator('#c103 .viewed').inner_text() == "봤어요" and page.locator('#c101 .viewed').inner_text() == "봤어요" and page.locator('#c104 .viewed').inner_text() == "봤어요 ✓",
              "pull 후 geom 화면 버튼 상태 갱신(c101·c103 해제 · c104 ✓)")

        page.locator("nav.backbar a").click()
        page.wait_for_selector('[data-geom-open="geom"]', timeout=15000)
        page.wait_for_timeout(300)
        check("봤어요 1/25" in page.locator("a.geom").inner_text(), "pull 후 홈 카드 봤어요 1/25")
        check(len(errs) == 0, f"동기화 시나리오 콘솔·페이지 오류 0 ({errs[:2]})")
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
            for fn in (scenario_home_and_cache, scenario_geom_page, scenario_sync):
                try:
                    fn(b)
                except Exception as e:
                    import traceback
                    traceback.print_exc()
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
