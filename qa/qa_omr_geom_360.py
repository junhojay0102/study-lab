#!/usr/bin/env python3
"""OMR 체크판 ↔ 종합 학습실 도형 60 양방향 연동 QA (360×800)

검증 범위:
  A) omr 초기 — 원격 marks.json(기존 1회독 4건) → markLww 시드(유실 없음) · 개념 칩 60개(G-04→c107) · #wbQuickLinks 제거
  B) omr → geom — G-04 1회독 체크 → 같은 오리진 localStorage + 스텁 PUT → geom/?filter=wrong 에 G-04 노출 · c107 약점 배지
  C) geom → omr — G-02 2회독 체크 · G-04 1회독 해제(tombstone) → 스텁 PUT → omr 에 그대로 반영
  D) 개념 딥링크 — omr 개념 칩 클릭 → geom/?card=c107 의 c107 카드 열림 · ?card= · #c · ?filter= 딥링크
  E) 단순 바로가기 링크 제거 — omr #wbQuickLinks 없음 · study-lab 홈 OMR 안내 줄 없음 · geom quicklinks 없음
  F) 기존 study-lab 4카드 · time.proof v2 · hanja/geom viewed 무손상 · sync-data PUT 0 · 가로 넘침 0 · 콘솔 오류 0
  G) 매핑 60문항 전부 omr ↔ geom 일치

실행(로컬): QA_REPOS_ROOT=/workspace/work/qa-root-omr QA_OUT=/workspace/downloads/omr-geom-sync-qa python3 qa/qa_omr_geom_360.py
실행(라이브, 읽기 전용 · 토큰 없이): LIVE=1 QA_OUT=/workspace/downloads/omr-geom-sync-qa python3 qa/qa_omr_geom_360.py
"""
import base64
import copy
import functools
import http.server
import json
import os
import re
import sys
import threading

from playwright.sync_api import sync_playwright

WORKSPACE = os.environ.get("QA_WORKSPACE") or "/workspace"
OUT = os.environ.get("QA_OUT") or os.path.join(WORKSPACE, "downloads", "omr-geom-sync-qa")
os.makedirs(OUT, exist_ok=True)
LIVE = os.environ.get("LIVE") == "1" or bool(os.environ.get("LIVE_URL"))
TAG = "live" if LIVE else "local"
W, H = 360, 800
PORT = int(os.environ.get("QA_PORT") or 8811)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
REPOS_ROOT = os.environ.get("QA_REPOS_ROOT") or os.path.join(WORKSPACE, "repos")

LIVE_BASE = "https://junhojay0102.github.io/"
if LIVE:
    OMR_URL = os.environ.get("LIVE_URL_OMR") or LIVE_BASE + "omr/"
    SL_URL = os.environ.get("LIVE_URL_STUDYLAB") or LIVE_BASE + "study-lab/"
else:
    BASE = f"http://127.0.0.1:{PORT}"
    OMR_URL = BASE + "/omr/index.html"
    SL_URL = BASE + "/study-lab/index.html"
GEOM_URL = SL_URL.replace("index.html", "") + "geom/"


def b64e(s):
    return base64.b64encode(s.encode("utf-8")).decode("ascii")


def b64d(s):
    return base64.b64decode(s).decode("utf-8")


CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}

BASE_TIME = {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0,
             "last_active": 0, "updated_at": 0,
             "proof": {"sci_actions": 0, "kor_actions": 0, "vocab_actions": 0, "discarded_seconds": 0,
                       "discarded_events": 0, "last_action_at": 0, "idle_cap_s": 90, "version": 2}}


def initial_omr_doc():
    """실제 사용자 marks.json 과 같은 구조(1회독 4건: G-05·G-07·G-09·G-10, markLww 없음) — QA 격리용 사본."""
    return {
        "updated_at": "2026-12-18T14:41:23.908Z",
        "workbooks": {
            "wb1": {"title": "1권 도형 집중 마스터 60제",
                    "marks": {"G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]}},
            "sc101": {"title": "과학 중1 개념 1회독 (30제)", "marks": {}, "answers": {"SC101": 3}},
            "kr101": {"title": "국어 탈내신 비문학 (객관식 12제)", "marks": {}, "answers": {}},
        },
    }


def initial_sl_doc():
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
            "science": {"answers": {"SC101": 3}, "hints": {}, "explains": {}, "answerAt": {"SC101": 100}, "hintAt": {}, "explainAt": {}},
            "korean": {"choice": {}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {},
                       "choiceAt": {}, "hintAt": {}, "explainAt": {}, "essayAt": {}, "gradeAt": {}, "memoAt": {}, "highlightAt": {}},
            "updated_at": {"science": 100, "korean": 0}
        },
        "vocab": {"v": 1, "resetAt": 0, "examDate": "", "examTime": "", "selected": [], "cards": {},
                  "customSets": [], "poca": {"streak": 0}, "pref": {},
                  "stats": {"answered": 0, "correct": 0}, "updatedAt": 0},
        "listStars": {"v": 1, "marks": {}, "resetAt": 0, "updatedAt": 0},
        "hanja": {"v": 1, "marks": {}, "updatedAt": 0},
        "reward": None,
    }


class MockApi:
    """api.github.com 스텁 — omr/data/marks.json + study-lab sync-data/data/progress.json 둘 다 격리(실제 원격 무접촉)."""

    def __init__(self):
        self.omr_doc = initial_omr_doc()
        self.omr_sha = "c" * 40
        self.omr_gets = 0
        self.omr_puts = 0
        self.omr_put_docs = []
        self.sl_doc = initial_sl_doc()
        self.sl_sha = "f" * 40
        self.sl_gets = 0
        self.sl_puts = 0

    def _get(self, route, doc, sha):
        body = {"sha": sha, "encoding": "base64", "content": b64e(json.dumps(doc, ensure_ascii=False))}
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"}, body=json.dumps(body))

    def _put(self, route, doc, sha, newsha):
        data = json.loads(route.request.post_data or "{}")
        body = {"content": {"sha": newsha, "name": "file"}}
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"}, body=json.dumps(body))

    def handler(self, route, req):
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        u = req.url.split("?")[0]
        if u.endswith("/repos/junhojay0102/omr/contents/data/marks.json"):
            if req.method == "GET":
                self.omr_gets += 1
                return self._get(route, self.omr_doc, self.omr_sha)
            if req.method == "PUT":
                data = json.loads(req.post_data or "{}")
                try:
                    doc = json.loads(b64d(data.get("content", "")))
                except Exception:
                    doc = None
                self.omr_puts += 1
                if doc is not None:
                    self.omr_doc = doc
                    self.omr_put_docs.append(doc)
                    self.omr_sha = ("%040x" % ((self.omr_puts * 7919 + 31) % (16 ** 40)))[:40]
                return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                                     body=json.dumps({"content": {"sha": self.omr_sha, "name": "marks.json"}}))
        if u.endswith("/repos/junhojay0102/study-lab/contents/data/progress.json"):
            if req.method == "GET":
                self.sl_gets += 1
                return self._get(route, self.sl_doc, self.sl_sha)
            if req.method == "PUT":
                data = json.loads(req.post_data or "{}")
                try:
                    doc = json.loads(b64d(data.get("content", "")))
                except Exception:
                    doc = None
                self.sl_puts += 1
                if doc is not None:
                    self.sl_doc = doc
                    self.sl_sha = ("%040x" % ((self.sl_puts * 7919 + 17) % (16 ** 40)))[:40]
                return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                                     body=json.dumps({"content": {"sha": self.sl_sha, "name": "progress.json"}}))
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                             body=json.dumps({"id": 1, "name": "repo", "full_name": "junhojay0102/omr",
                                              "private": False, "default_branch": "main",
                                              "permissions": {"push": True, "pull": True}}))

    def marks_static(self, route, req):
        """GitHub Pages 의 /omr/data/marks.json 정적 파일을 스텁 문서로 흉내 — PUT 후 pull 이 최신을 보게."""
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/json"},
                             body=json.dumps(self.omr_doc, ensure_ascii=False))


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


def new_page(ctx, errs, api=None):
    page = ctx.new_page()
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    return page


def open_ctx(b, api=None, with_token=True):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR", color_scheme="light")
    if api is not None:
        ctx.route("https://api.github.com/**", api.handler)
        ctx.route("**/omr/data/marks.json*", api.marks_static)
    if with_token and not LIVE:
        token = "qa-token"
        ctx.add_init_script("(() => { try { if (!localStorage.getItem('omr.v1.pat')) localStorage.setItem('omr.v1.pat', '%s'); } catch (e) {} })();" % token)
    return ctx


def read_lww(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('omr.v1.wb1.markLww') || 'null'); } catch (e) { return null; } }")


def read_marks_storage(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('omr.v1.wb1.marks') || 'null'); } catch (e) { return null; } }")


def geom_state(page):
    return page.evaluate("() => window.GeomOmr ? window.GeomOmr.getState() : null")


def visible_fig_codes(page):
    return page.evaluate("() => Array.from(document.querySelectorAll('#figsView .figitem')).filter(e => !e.hidden && e.offsetParent !== null).map(e => e.getAttribute('data-code'))")


def omr_rows(page):
    return page.evaluate("""() => Array.from(document.querySelectorAll('#chapters .row')).map(r => ({
        code: r.dataset.code,
        checked: Array.from(r.querySelectorAll('.omr-btn')).filter(b => b.classList.contains('checked')).map(b => b.dataset.round),
        chip: (r.querySelector('.concept-chip') || {}).dataset ? r.querySelector('.concept-chip').dataset.concept : null,
        href: (r.querySelector('.concept-chip') || {}).href || null,
        chipText: (r.querySelector('.concept-chip') || {}).textContent || ''
    }))""")


def scenario_omr_initial(b):
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        page = new_page(ctx, errs)
        page.goto(OMR_URL, wait_until="load", timeout=45000)
        page.wait_for_selector("#chapters .row", timeout=20000)
        page.wait_for_timeout(900)   # 원격 marks.json pull·병합 대기
        st = page.evaluate("() => window.OMR.getState()")
        check(st["wb"] == "wb1", "omr 기본 세트 = wb1 1권 도형 60제")
        check(st["marks"] == {"G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]},
              f"원격 marks.json 기존 1회독 4건 그대로 표시 (유실 없음) — {st['marks']}")
        lw = st["markLww"]
        check(lw.get("G-05", {}).get("1") == {"v": 1, "t": 0} and lw.get("G-10", {}).get("1") == {"v": 1, "t": 0},
              f"markLww 없는 옛 marks → {{v:1,t:0}} 시드 — G-05={lw.get('G-05')} G-10={lw.get('G-10')}")
        loc_lww = read_lww(page)
        check(loc_lww and loc_lww.get("v") == 1 and (loc_lww.get("rounds") or {}).get("G-05", {}).get("1", {}).get("v") == 1,
              "공유 localStorage omr.v1.wb1.markLww 래퍼 저장")
        loc_marks = read_marks_storage(page)
        check(loc_marks == {"G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]},
              f"공유 localStorage omr.v1.wb1.marks 투영 = 기존 4건 — {loc_marks}")

        rows = omr_rows(page)
        check(len(rows) == 60, f"문항 행 60 ({len(rows)})")
        chips = [r for r in rows if r["chip"]]
        check(len(chips) == 60, f"모든 G-xx 행에 개념 칩 60개 ({len(chips)})")
        r04 = next(r for r in rows if r["code"] == "G-04")
        r02 = next(r for r in rows if r["code"] == "G-02")
        check(r04["chip"] == "c107" and r04["href"].endswith("/study-lab/geom/?card=c107"),
              f"G-04 개념 칩 = c107 · 딥링크 {r04['href']}")
        check("c107" in r04["chipText"] and "개념" in r04["chipText"], f"G-04 칩 문구 '{r04['chipText']}'")
        check(r02["chip"] == "c102" and r02["href"].endswith("/study-lab/geom/?card=c102"), "G-02 개념 칩 = c102")
        check(page.locator(".chapter:not(.exam) .col-head span").last.inner_text().strip() == "개념", "칸 머리 '개념' 열 추가")
        check(page.locator("#wbQuickLinks, .quick-links").count() == 0, "#wbQuickLinks·.quick-links 완전히 없음")
        check(page.locator("text=🧪 종합 학습실").count() == 0 and page.locator("text=📐 도형 개념·수정 도형 60").count() == 0,
              "omr 상단 단순 바로가기 버튼 2개 없음")
        check(page.locator("#cnt1").inner_text() == "4" and page.locator("#cnt2").inner_text() == "0",
              f"상단 카운트 1회독 4 ({page.locator('#cnt1').inner_text()})")
        no_overflow(page, "omr 360")
        shot(page, "omr-initial.png", full_page=False)
        check(len(errs) == 0, f"omr 초기 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_omr_to_geom(b):
    """omr 에서 G-04 1회독 체크 → geom/?filter=wrong 에 G-04 + c107 약점 배지 자동 표시."""
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        page = new_page(ctx, errs)
        page.goto(OMR_URL, wait_until="load", timeout=45000)
        page.wait_for_selector("#chapters .row", timeout=20000)
        page.wait_for_timeout(900)
        page.locator('#chapters .row[data-code="G-04"] .omr-btn[data-round="1"]').click()
        page.wait_for_timeout(1600)   # 800ms 디바운스 + PUT
        lw = read_lww(page)
        check(lw["rounds"]["G-04"]["1"]["v"] == 1 and lw["rounds"]["G-04"]["1"]["t"] > 0,
              f"omr 토글 → localStorage markLww G-04.1 = {lw['rounds'].get('G-04', {}).get('1')}")
        mk = read_marks_storage(page)
        check(mk.get("G-04") == ["1"] and mk.get("G-05") == ["1"] and len(mk) == 5,
              f"marks 투영에 G-04 추가 · 기존 4건 유지 ({sorted(mk.keys())})")
        check(api.omr_puts >= 1, f"omr → 스텁 GitHub PUT 발생 ({api.omr_puts})")
        pd = api.omr_put_docs[-1]
        wb = pd["workbooks"]["wb1"]
        check(wb["marks"].get("G-04") == ["1"] and all(wb["marks"].get(c) == ["1"] for c in ("G-05", "G-07", "G-09", "G-10")),
              "PUT wb1.marks: G-04 + 기존 4건 모두 포함")
        check(wb["markLww"]["G-04"]["1"]["v"] == 1 and wb["markLww"]["G-05"]["1"] == {"v": 1, "t": 0},
              "PUT wb1.markLww: G-04 켬 + 기존 4건 시드 보존")
        check(pd["workbooks"]["sc101"]["answers"] == {"SC101": 3} and pd["workbooks"]["kr101"]["answers"] == {},
              "PUT 시험 세트(sc101·kr101) 답안 무손상")
        check(pd.get("updated_at") != "2026-12-18T14:41:23.908Z", "PUT updated_at 갱신")

        # geom/?filter=wrong (딥링크) — 같은 컨텍스트(공유 localStorage)
        gp = new_page(ctx, errs)
        gp.goto(GEOM_URL + "?filter=wrong", wait_until="load", timeout=45000)
        gp.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        gp.wait_for_timeout(900)   # pullOmr 대기
        shown = visible_fig_codes(gp)
        check(sorted(shown) == ["G-04", "G-05", "G-07", "G-09", "G-10"], f"geom ?filter=wrong: G-04 + 기존 4건 노출 — {sorted(shown)}")
        check(gp.locator("#figsView").is_visible() and gp.locator("#conceptView").is_hidden(), "?filter=wrong → 문항 도형 탭 자동 전환")
        chip_active = gp.locator('#figChips .chip.on')
        check(chip_active.count() == 1 and chip_active.get_attribute("data-filter") == "wrong" and "틀린 문제만 5" in chip_active.inner_text(),
              f"필터 칩 활성 = 틀린 문제만 5 ('{chip_active.inner_text()}')")
        chip_texts = gp.locator("#figChips .chip").all_inner_texts()
        check(any("전체 60" in t for t in chip_texts) and any("1회독 오답 5" in t for t in chip_texts) and
              any("2회독 오답 0" in t for t in chip_texts) and any("3회독 오답 0" in t for t in chip_texts),
              f"필터 칩 5종 문구 {chip_texts}")
        g04 = gp.locator('.figitem[data-code="G-04"]')
        check(g04.is_visible() and "is-wrong" in (g04.get_attribute("class") or ""), "G-04 카드 is-wrong 강조")
        check(g04.locator('.omr-tog[data-round="1"]').get_attribute("aria-pressed") == "true" and
              "on" in (g04.locator('.omr-tog[data-round="1"]').get_attribute("class") or ""), "G-04 1회독 토글 눌림 상태")
        check(g04.locator('.wrong-badge').inner_text().strip() == "1회독", "G-04 카드 배지 '1회독'")
        check(g04.locator('.concept-link').get_attribute("data-jump") == "c107" and
              "개념 c107 · 평행선과 닮음" in g04.locator('.concept-link').inner_text(),
              f"G-04 개념 바로가기 '{g04.locator('.concept-link').inner_text()}'")
        no_overflow(gp, "geom 문항 도형(틀린 문제만)")
        g04.scroll_into_view_if_needed()
        gp.wait_for_timeout(250)
        shot(gp, "geom-wrong-filter.png", full_page=False)

        # 개념 탭 → 약점 개념 요약·배지
        gp.locator('#modeNav button[data-mode="concept"]').click()
        gp.wait_for_timeout(200)
        ww = gp.locator("#weakWrap")
        check(ww.is_visible(), "개념 사전 상단 약점 개념 요약 표시")
        wtxt = ww.inner_text()
        check("⚠️ 틀린 문제 많은 개념" in wtxt and "c107" in wtxt and "평행선과 닮음" in wtxt and "오답 1문항" in wtxt,
              f"약점 요약에 c107 · 평행선과 닮음 · 오답 1문항 ('{wtxt.replace(chr(10), ' / ')}')")
        check("c104" in wtxt and "오답 2문항" in wtxt, "약점 요약: c104(내각의 이등분선) 오답 2문항(G-05·G-09)")
        weak_order = gp.evaluate("() => Array.from(document.querySelectorAll('#weakWrap .weakchip')).map(a => a.getAttribute('data-jump'))")
        check(weak_order[0] == "c104" and "c107" in weak_order, f"약점 개념 정렬(많은 순) {weak_order}")
        check(gp.locator("#c107 .wbadge").is_visible() and gp.locator("#c107 .wbadge").inner_text().strip() == "⚠️ 오답 1문항",
              f"c107 카드 배지 '{gp.locator('#c107 .wbadge').inner_text()}'")
        check(gp.locator("#c104 .wbadge").inner_text().strip() == "⚠️ 오답 2문항", "c104 카드 배지 '⚠️ 오답 2문항'")
        check(gp.locator("#c107 .cid").inner_text() == "c107" and gp.locator("#cards .cid").count() == 25,
              "개념 카드 25장에 cid 표시")
        no_overflow(gp, "geom 개념 사전(약점 배지)")
        shot(gp, "geom-weak-concepts.png", full_page=False)
        check(len(errs) == 0, f"omr→geom 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_geom_to_omr(b):
    """geom 에서 G-02 2회독 체크 · G-04 1회독 해제 → omr 에 그대로 반영."""
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        # 1) omr 에서 G-04 1회독 먼저 체크 (초기 상태 만들기용)
        p1 = new_page(ctx, errs)
        p1.goto(OMR_URL, wait_until="load", timeout=45000)
        p1.wait_for_selector("#chapters .row", timeout=20000)
        p1.wait_for_timeout(900)
        p1.locator('#chapters .row[data-code="G-04"] .omr-btn[data-round="1"]').click()
        p1.wait_for_timeout(1600)
        puts0 = api.omr_puts
        check(puts0 >= 1 and api.omr_doc["workbooks"]["wb1"]["marks"].get("G-04") == ["1"], "준비: G-04 1회독 PUT 완료")

        # 2) geom 문항 도형 — 전체 필터에서 G-02 2회독 체크, G-04 1회독 해제
        gp = new_page(ctx, errs)
        gp.goto(GEOM_URL, wait_until="load", timeout=45000)
        gp.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        gp.wait_for_timeout(700)
        gp.locator('#modeNav button[data-mode="figs"]').click()
        gp.wait_for_timeout(200)
        check(len(visible_fig_codes(gp)) == 60, "문항 도형 기본 필터 = 전체 60")
        gp.locator('.figitem[data-code="G-02"] .omr-tog[data-round="2"]').click()
        gp.wait_for_timeout(150)
        st = geom_state(gp)
        check(st["lww"]["G-02"]["2"]["v"] == 1 and st["marks"].get("G-02") == ["2"],
              f"geom 토글 G-02 2회독 → lww {st['lww'].get('G-02')}")
        check(gp.locator('.figitem[data-code="G-02"] .omr-tog[data-round="2"]').get_attribute("aria-pressed") == "true",
              "G-02 2회독 버튼 눌림 표시")
        # G-04 1회독 해제 → tombstone
        gp.locator('.figitem[data-code="G-04"] .omr-tog[data-round="1"]').click()
        gp.wait_for_timeout(150)
        st2 = geom_state(gp)
        check(st2["lww"]["G-04"]["1"]["v"] == 0 and st2["lww"]["G-04"]["1"]["t"] > 0,
              f"geom 토글 G-04 1회독 해제 → tombstone v:0 t:{st2['lww']['G-04']['1']['t']}")
        check("G-04" not in st2["marks"], "G-04 해제 후 marks 투영에서 빠짐")
        check(st2["stats"]["any"] == 5 and st2["stats"]["2"] == 1 and st2["stats"]["1"] == 4,
              f"geom 통계: 틀린 문제 5 · 2회독 1 · 1회독 4 ({st2['stats']['any']}/{st2['stats']['2']}/{st2['stats']['1']})")
        chip_txt = {c.get_attribute("data-filter"): c.inner_text() for c in gp.locator("#figChips .chip").all()}
        check(chip_txt.get("wrong") == "틀린 문제만 5" and chip_txt.get("2") == "2회독 오답 1" and chip_txt.get("1") == "1회독 오답 4",
              f"geom 필터 칩 카운트 자동 갱신 {chip_txt}")
        # 스텁 PUT 대기 (600ms 디바운스)
        gp.wait_for_timeout(1700)
        check(api.omr_puts >= puts0 + 1, f"geom → 스텁 GitHub PUT 발생 ({api.omr_puts})")
        pd = api.omr_put_docs[-1]
        wb = pd["workbooks"]["wb1"]
        check(wb["marks"].get("G-02") == ["2"] and "G-04" not in wb["marks"],
              f"PUT wb1.marks: G-02.2 추가 · G-04 제거 — {wb['marks']}")
        check(wb["markLww"]["G-02"]["2"]["v"] == 1 and wb["markLww"]["G-04"]["1"]["v"] == 0,
              "PUT wb1.markLww: G-02 켬 · G-04 해제 tombstone")
        check(all(wb["marks"].get(c) == ["1"] for c in ("G-05", "G-07", "G-09", "G-10")),
              "PUT: 기존 1회독 4건 여전히 보존")
        check(pd["workbooks"]["sc101"]["answers"] == {"SC101": 3} and pd["workbooks"]["kr101"]["answers"] == {},
              "PUT 시험 세트 답안 무손상 (geom 경유도 동일)")

        # 3) omr 다시 열기 → 반영 확인
        p3 = new_page(ctx, errs)
        p3.goto(OMR_URL, wait_until="load", timeout=45000)
        p3.wait_for_selector("#chapters .row", timeout=20000)
        p3.wait_for_timeout(900)
        rows = {r["code"]: r for r in omr_rows(p3)}
        check(rows["G-02"]["checked"] == ["2"], f"omr: G-02 2회독 체크 반영 ({rows['G-02']['checked']})")
        check(rows["G-04"]["checked"] == [], f"omr: G-04 1회독 해제 반영 ({rows['G-04']['checked']})")
        for c in ("G-05", "G-07", "G-09", "G-10"):
            check(rows[c]["checked"] == ["1"], f"omr: {c} 1회독 유지")
        st3 = p3.evaluate("() => window.OMR.getState()")
        check(st3["marks"] == {"G-02": ["2"], "G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]},
              f"omr 최종 marks = {st3['marks']}")
        check(p3.locator("#cnt1").inner_text() == "4" and p3.locator("#cnt2").inner_text() == "1" and p3.locator("#cnt3").inner_text() == "0",
              "omr 상단 카운트 1회독 4 · 2회독 1 · 3회독 0")
        no_overflow(p3, "omr 반영 후")
        shot(p3, "omr-after-geom-sync.png", full_page=False)
        check(len(errs) == 0, f"geom→omr 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_deeplink(b):
    """omr 개념 칩 클릭 → geom/?card=c107 c107 카드 열림 · ?card= · #c · ?filter= 딥링크."""
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        page = new_page(ctx, errs)
        page.goto(OMR_URL, wait_until="load", timeout=45000)
        page.wait_for_selector("#chapters .row", timeout=20000)
        page.wait_for_timeout(900)
        chip = page.locator('#chapters .row[data-code="G-04"] .concept-chip')
        href = chip.get_attribute("href")
        check(href.endswith("/study-lab/geom/?card=c107"), f"개념 칩 href = {href}")
        with ctx.expect_page(timeout=15000) as pinfo:
            chip.click()
        gp = pinfo.value
        gerrs = []
        gp.on("pageerror", lambda e: gerrs.append("pageerror: " + str(e)))
        gp.on("console", lambda m: gerrs.append("console: " + m.text) if m.type == "error" else None)
        gp.wait_for_load_state("load", timeout=45000)
        gp.wait_for_selector("#cards .card", timeout=20000)
        gp.wait_for_timeout(600)
        check("?card=c107" in gp.url, f"칩 클릭 → geom ?card=c107 이동 ({gp.url})")
        check(gp.locator("#conceptView").is_visible() and gp.locator("#figsView").is_hidden(), "개념 사전 탭으로 열림")
        card = gp.locator("#c107")
        check(card.is_visible() and "hit" in (card.get_attribute("class") or ""), "c107 카드 표시 + hit 강조")
        box = card.bounding_box()
        check(box is not None and box["y"] >= -10 and box["y"] < H, f"c107 카드가 뷰포트 상단에 스크롤됨 (y={box and round(box['y'])})")
        check("평행선과 닮음 — 닮음비는 부분이 아니라 전체" in card.inner_text() and "DE : BC = AD : AB = AE : AC" in card.inner_text(),
              "c107 평행선과 닮음 카드 내용 정확")
        check(gp.locator("#pt").inner_text() == "25", "딥링크 시 개념 칩 '전체 25' 로 전환")
        no_overflow(gp, "geom c107 딥링크")
        shot(gp, "geom-card-c107.png", full_page=False)
        check(len(gerrs) == 0, f"딥링크 페이지 콘솔 오류 0 ({gerrs[:2]})")
        gp.close()

        # ?card=c301 / #c202 / ?filter=1 직접 진입
        for url, cid, label in ((GEOM_URL + "?card=c301", "c301", "?card=c301"),
                                (GEOM_URL + "#c202", "c202", "#c202"),
                                (GEOM_URL + "?card=c107#c301", "c107", "?card 우선")):
            gp2 = new_page(ctx, errs)
            gp2.goto(url, wait_until="load", timeout=45000)
            gp2.wait_for_selector("#cards .card", timeout=20000)
            gp2.wait_for_timeout(500)
            ok = gp2.locator("#" + cid).is_visible() and "hit" in (gp2.locator("#" + cid).get_attribute("class") or "")
            b2 = gp2.locator("#" + cid).bounding_box()
            check(ok and b2 is not None and b2["y"] < H, f"딥링크 {label} → #{cid} 카드 열림·뷰포트 표시")
            no_overflow(gp2, f"geom 딥링크 {label}")
            gp2.close()

        gf = new_page(ctx, errs)
        gf.goto(GEOM_URL + "?filter=1", wait_until="load", timeout=45000)
        gf.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        gf.wait_for_timeout(800)
        shown = visible_fig_codes(gf)
        check(gf.locator("#figsView").is_visible() and sorted(shown) == ["G-05", "G-07", "G-09", "G-10"],
              f"?filter=1 딥링크 → 1회독 오답 4건만 표시 {sorted(shown)}")
        check(gf.locator('#figChips .chip.on').get_attribute("data-filter") == "1", "?filter=1 → 칩 '1회독 오답' 활성")
        # 빈 필터(3회독 0건) → 빈 안내
        gf.locator('#figChips .chip[data-filter="3"]').click()
        gf.wait_for_timeout(200)
        check(gf.locator("#figEmpty").is_visible() and len(visible_fig_codes(gf)) == 0, "3회독 오답 0건 필터 → 빈 안내 문구 표시")
        gf.locator('#figChips .chip[data-filter="all"]').click()
        gf.wait_for_timeout(200)
        check(len(visible_fig_codes(gf)) == 60 and gf.locator("#figEmpty").is_hidden(), "전체 60 필터 복귀 → 60문항 + 빈 안내 숨김")
        no_overflow(gf, "geom 필터 전환")
        gf.close()
        check(len(errs) == 0, f"딥링크 전체 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_home_shortcuts_removed(b):
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        page = new_page(ctx, errs)
        page.goto(SL_URL, wait_until="load", timeout=45000)
        page.wait_for_selector('[data-geom-open="geom"]', timeout=20000)
        page.wait_for_timeout(800)
        info = page.evaluate("""() => ({
          cards: document.querySelectorAll('.subject-card').length,
          geom: !!document.querySelector('a.geom[data-geom-open="geom"]'),
          foot: (document.querySelector('.study-home-foot') || {}).innerText || '',
          footLinks: document.querySelectorAll('.study-home-foot a').length,
          footLinkClass: document.querySelectorAll('.study-foot-link').length,
          omrLinks: document.querySelectorAll('a[href*="/omr/"]').length,
          timeProof: (() => { try { const t = JSON.parse(localStorage.getItem('study_lab_time_v1') || 'null'); return t && t.proof ? t.proof : null; } catch (e) { return null; } })(),
          geomViewed: localStorage.getItem('study_lab_geom_viewed_v1'),
          hanja: localStorage.getItem('study_lab_hanja_v1')
        })""")
        check(info["cards"] == 4 and info["geom"], f"종합 학습실 홈 4카드 무손상 ({info['cards']})")
        check("OMR" not in info["foot"] and "체크판" not in info["foot"] and "도형 60제 오답" not in info["foot"], f"홈 하단 단순 OMR 안내 줄 삭제됨 ('{info['foot'].splitlines()[-1]}')")
        check(info["footLinks"] == 0 and info["footLinkClass"] == 0 and info["omrLinks"] == 0, "홈 OMR 바로가기 링크·study-foot-link 없음")
        proof = info["timeProof"] or {}
        check(proof.get("version") == 2 and proof.get("idle_cap_s") == 90 and "sci_actions" in proof,
              f"time.proof v2 무손상 {proof}")
        check(info["geomViewed"] is None, "geom 봤어요 키는 이 QA 에서 건드리지 않음")
        no_overflow(page, "종합 학습실 홈")
        shot(page, "study-home-4cards.png", full_page=True)

        gp = new_page(ctx, errs)
        gp.goto(GEOM_URL, wait_until="load", timeout=45000)
        gp.wait_for_selector("#cards .card", timeout=20000)
        gp.wait_for_timeout(700)
        check(gp.locator(".quicklinks").count() == 0 and gp.locator('a[href*="/omr/"]').count() == 0, "geom 상단 OMR 바로가기 링크 삭제됨")
        check(gp.locator("nav.backbar a").count() == 1, "geom 뒤로가기 링크 유지")
        check(gp.locator("#cards .card").count() == 25 and gp.locator(".figitem").count() == 60, "개념 25 · 문항 도형 60 무손상")
        check(api.sl_puts == 0, f"study-lab sync-data PUT 0 (회독 오답은 omr marks.json 로만) ({api.sl_puts})")
        check(api.sl_doc == initial_sl_doc(), "스텁 study-lab sync-data 문서 무변경")
        check(len(errs) == 0, f"홈·geom 콘솔 오류 0 ({errs[:2]})")
    finally:
        ctx.close()


def scenario_mapping_parity(b):
    """omr GEOM_G2C ↔ geom-omr.js G2C · 태그표 60문항 전부 일치."""
    if LIVE:
        # 라이브에서는 DOM 으로 대조: omr 칩 → geom GeomOmrCore.G2C
        api = None
        errs = []
        ctx = open_ctx(b, api, with_token=False)
        try:
            p = new_page(ctx, errs)
            p.goto(OMR_URL, wait_until="load", timeout=45000)
            p.wait_for_selector("#chapters .row", timeout=20000)
            p.wait_for_timeout(600)
            rows = omr_rows(p)
            omr_map = {r["code"]: r["chip"] for r in rows if r["chip"]}
            gp = new_page(ctx, errs)
            gp.goto(GEOM_URL, wait_until="load", timeout=45000)
            gp.wait_for_selector("#cards .card", timeout=20000)
            gmap = gp.evaluate("() => window.GeomOmrCore.G2C")
            check(len(omr_map) == 60 and omr_map == gmap, "라이브: omr 개념 칩 60 ↔ geom G2C 완전 일치")
            gp.close()
        finally:
            ctx.close()
        return
    omr_html = open(os.path.join(REPOS_ROOT, "omr", "index.html"), encoding="utf-8").read()
    geom_js = open(os.path.join(REPOS_ROOT, "study-lab", "geom", "geom-omr.js"), encoding="utf-8").read()
    m = re.search(r"const GEOM_G2C = \{(.*?)\};", omr_html, re.S)
    check(m is not None, "omr GEOM_G2C 정의 존재")
    omr_map = dict(re.findall(r"'?(G-\d\d)'?\s*:\s*'(c\d{3})'", m.group(1)))
    gm = re.search(r"var G2C = \{(.*?)\};", geom_js, re.S)
    geom_map = dict(re.findall(r'"(G-\d\d)"\s*:\s*"(c\d{3})"', gm.group(1)))
    check(len(omr_map) == 60 and len(geom_map) == 60 and omr_map == geom_map,
          f"매핑 60문항 전부 omr ↔ geom 일치 ({len(omr_map)}/{len(geom_map)})")
    tm = re.search(r"const GEOM_CONCEPT_TAGS = \{(.*?)\};", omr_html, re.S)
    omr_tags = dict(re.findall(r"(c\d{3})\s*:\s*'([^']+)'", tm.group(1)))
    gt = re.search(r"var CONCEPT_TAGS = \{(.*?)\};", geom_js, re.S)
    geom_tags = dict(re.findall(r'(c\d{3})\s*:\s*"([^"]+)"', gt.group(1)))
    check(len(omr_tags) == 25 and omr_tags == geom_tags, f"개념 태그 25개 omr ↔ geom 일치 ({len(omr_tags)}/{len(geom_tags)})")
    check(omr_map.get("G-04") == "c107" and geom_map.get("G-04") == "c107", "G-04 → c107")


def scenario_live_readonly(b):
    """라이브 읽기 전용 — 토큰 없이 실제 사이트에서 omr↔geom 연동 확인 (원격 쓰기 0)."""
    api = None
    errs = []
    writes = []
    ctx = open_ctx(b, api, with_token=False)
    ctx.on("request", lambda r: writes.append(r.method + " " + r.url) if r.method in ("PUT", "POST", "PATCH", "DELETE") else None)
    try:
        # 1) omr 라이브 — 기존 4건 + 개념 칩 60 + 단순 링크 없음
        p = new_page(ctx, errs)
        p.goto(OMR_URL, wait_until="load", timeout=60000)
        p.wait_for_selector("#chapters .row", timeout=25000)
        p.wait_for_timeout(1200)
        st = p.evaluate("() => window.OMR.getState()")
        check(st["marks"] == {"G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]},
              f"라이브 omr 기존 1회독 4건 유지 — {st['marks']}")
        rows = omr_rows(p)
        check(len(rows) == 60 and len([r for r in rows if r["chip"]]) == 60, "라이브 omr 개념 칩 60개")
        r04 = next(r for r in rows if r["code"] == "G-04")
        check(r04["chip"] == "c107" and r04["href"] == "https://junhojay0102.github.io/study-lab/geom/?card=c107",
              f"라이브 G-04 개념 칩 → {r04['href']}")
        check(p.locator("#wbQuickLinks, .quick-links").count() == 0, "라이브 omr #wbQuickLinks 없음")
        check(st["hasToken"] is False and len(writes) == 0, f"라이브 쓰기 요청 0 (토큰 없음) — {writes[:2]}")
        no_overflow(p, "라이브 omr")
        # 개념 칩이 잘 보이도록 Ch.1 첫 행 부근으로
        p.locator('#chapters .row[data-code="G-01"]').scroll_into_view_if_needed()
        p.wait_for_timeout(250)
        shot(p, "omr-concept-chip.png", full_page=False)

        # 2) 같은 컨텍스트에서 G-04 1회독 체크(로컬에만 · 토큰 없어 PUT 없음)
        p.locator('#chapters .row[data-code="G-04"] .omr-btn[data-round="1"]').click()
        p.wait_for_timeout(600)
        lw = read_lww(p)
        check(lw["rounds"]["G-04"]["1"]["v"] == 1 and len(writes) == 0, "라이브 omr G-04 로컬 토글(원격 쓰기 0)")
        check(p.locator("#cnt1").inner_text() == "5", "라이브 omr 1회독 5")

        # 3) 라이브 geom ?filter=wrong — 같은 오리진 localStorage 공유로 G-04 노출 + c107 약점
        gp = new_page(ctx, errs)
        gp.goto(GEOM_URL + "?filter=wrong", wait_until="load", timeout=60000)
        gp.wait_for_selector("#figsView .figitem", state="attached", timeout=25000)
        gp.wait_for_timeout(1200)
        shown = visible_fig_codes(gp)
        check(sorted(shown) == ["G-04", "G-05", "G-07", "G-09", "G-10"], f"라이브 geom 틀린 문제만: G-04 + 기존 4건 — {sorted(shown)}")
        check(gp.locator('#figChips .chip.on').inner_text() == "틀린 문제만 5", f"라이브 필터 칩 '{gp.locator('#figChips .chip.on').inner_text()}'")
        g04 = gp.locator('.figitem[data-code="G-04"]')
        check(g04.locator('.omr-tog[data-round="1"]').get_attribute("aria-pressed") == "true" and
              g04.locator('.concept-link').get_attribute("data-jump") == "c107", "라이브 geom G-04 1회독 상태·개념 링크 c107")
        no_overflow(gp, "라이브 geom 틀린 문제만")
        g04.scroll_into_view_if_needed()
        gp.wait_for_timeout(250)
        shot(gp, "geom-wrong-filter.png", full_page=False)

        gp.locator('#modeNav button[data-mode="concept"]').click()
        gp.wait_for_timeout(200)
        wtxt = gp.locator("#weakWrap").inner_text()
        check(gp.locator("#weakWrap").is_visible() and "c107" in wtxt and "오답 1문항" in wtxt,
              f"라이브 약점 개념 배지에 c107 오답 1문항 ('{wtxt.replace(chr(10), ' / ')}')")
        check(gp.locator("#c107 .wbadge").is_visible() and gp.locator("#c107 .wbadge").inner_text().strip() == "⚠️ 오답 1문항", "라이브 c107 카드 배지")
        shot(gp, "geom-weak-concepts.png", full_page=False)

        # 4) 라이브 geom → omr: G-02 2회독 체크 → omr 반영
        gp.locator('#modeNav button[data-mode="figs"]').click()
        gp.locator('#figChips .chip[data-filter="all"]').click()
        gp.wait_for_timeout(200)
        gp.locator('.figitem[data-code="G-02"] .omr-tog[data-round="2"]').click()
        gp.wait_for_timeout(300)
        check(geom_state(gp)["lww"]["G-02"]["2"]["v"] == 1, "라이브 geom G-02 2회독 토글")
        p2 = new_page(ctx, errs)
        p2.goto(OMR_URL, wait_until="load", timeout=60000)
        p2.wait_for_selector("#chapters .row", timeout=25000)
        p2.wait_for_timeout(1200)
        rows2 = {r["code"]: r for r in omr_rows(p2)}
        check(rows2["G-02"]["checked"] == ["2"] and rows2["G-04"]["checked"] == ["1"], "라이브 geom → omr 반영 (G-02 2회독 · G-04 1회독)")
        rows2_map = {r["code"]: r["chip"] for r in omr_rows(p2)}
        check(len([c for c in rows2_map.values() if c]) == 60, "라이브 omr 개념 칩 60 유지")

        # 5) 개념 칩 클릭 → 라이브 geom ?card=c107
        with ctx.expect_page(timeout=20000) as pinfo:
            p2.locator('#chapters .row[data-code="G-04"] .concept-chip').click()
        cp = pinfo.value
        cp.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        cp.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
        cp.wait_for_load_state("load", timeout=60000)
        cp.wait_for_selector("#cards .card", timeout=25000)
        cp.wait_for_timeout(800)
        check("?card=c107" in cp.url, f"라이브 칩 클릭 → {cp.url}")
        card = cp.locator("#c107")
        b2 = card.bounding_box()
        check(card.is_visible() and "hit" in (card.get_attribute("class") or "") and b2 is not None and b2["y"] < H,
              f"라이브 c107 카드 열림·스크롤 (y={b2 and round(b2['y'])})")
        check("DE : BC = AD : AB = AE : AC" in card.inner_text(), "라이브 c107 카드 공식 내용")
        no_overflow(cp, "라이브 geom c107 딥링크")
        shot(cp, "geom-card-c107.png", full_page=False)
        cp.close()

        # 6) 라이브 홈: 4카드 · OMR 안내 줄 없음
        hp = new_page(ctx, errs)
        hp.goto(SL_URL, wait_until="load", timeout=60000)
        hp.wait_for_selector('[data-geom-open="geom"]', timeout=25000)
        hp.wait_for_timeout(700)
        foot = hp.locator(".study-home-foot").inner_text()
        check(hp.locator(".subject-card").count() == 4 and "OMR" not in foot and hp.locator('.study-home-foot a').count() == 0,
              "라이브 홈 4카드 · 하단 OMR 안내 줄 없음")
        gp2 = new_page(ctx, errs)
        gp2.goto(GEOM_URL, wait_until="load", timeout=60000)
        gp2.wait_for_selector("#cards .card", timeout=25000)
        check(gp2.locator(".quicklinks").count() == 0 and gp2.locator('a[href*="/omr/"]').count() == 0, "라이브 geom 단순 OMR 링크 없음")
        check(len(writes) == 0, f"라이브 전체 원격 쓰기 요청 0 — {writes[:3]}")
        check(len(errs) == 0, f"라이브 콘솔·페이지 오류 0 ({errs[:2]})")
    finally:
        ctx.close()



def scenario_exam_untouched(b):
    """시험 세트(?wb=sc101) 기존 채점·동기화 경로 무손상 — wb1 markLww 와 공존."""
    api = MockApi()
    errs = []
    ctx = open_ctx(b, api)
    try:
        p = new_page(ctx, errs)
        p.goto(OMR_URL + "?wb=sc101", wait_until="load", timeout=45000)
        p.wait_for_selector("#chapters .row[data-code='SC101']", timeout=20000)
        p.wait_for_timeout(900)
        p.locator("#chapters .row[data-code='SC101'] .omr-btn[data-choice='4']").click()
        p.wait_for_timeout(1600)
        st = p.evaluate("() => window.OMR.getState()")
        check(st["wb"] == "sc101" and st["answers"].get("SC101") == 4, f"시험 세트 SC101 답안 4 마킹 ({st['answers']})")
        pd = api.omr_put_docs[-1]
        check(pd["workbooks"]["sc101"]["answers"] == {"SC101": 4} and pd["workbooks"]["kr101"]["answers"] == {},
              "시험 세트 답안 PUT 무손상")
        wb1 = pd["workbooks"]["wb1"]
        check(wb1["marks"] == {"G-05": ["1"], "G-07": ["1"], "G-09": ["1"], "G-10": ["1"]} and
              wb1["markLww"]["G-05"]["1"] == {"v": 1, "t": 0}, "시험 세트 PUT 에서도 wb1 marks·markLww 보존")
        p.locator("#gradeBtn").click()
        p.wait_for_timeout(300)
        check(p.locator("#examResult").is_visible() and "SC101" not in (p.locator("#examResult").inner_text() or ""),
              f"채점 결과 표시 '{p.locator('#examResult').inner_text()[:30]}'")
        no_overflow(p, "omr 시험 세트 sc101")
        check(len(errs) == 0, f"시험 세트 콘솔 오류 0 ({errs[:2]})")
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
            fns = ([scenario_live_readonly, scenario_mapping_parity] if LIVE
                   else [scenario_omr_initial, scenario_omr_to_geom, scenario_geom_to_omr,
                         scenario_deeplink, scenario_home_shortcuts_removed, scenario_exam_untouched,
                         scenario_mapping_parity])
            for fn in fns:
                try:
                    fn(b)
                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    check(False, f"[{fn.__name__}] 예외: {type(e).__name__}: {e}")
        finally:
            b.close()
    summary = {"mode": TAG, "passed": len(passed), "failed": len(failed), "failures": failed, "checks": passed}
    with open(os.path.join(OUT, f"{TAG}-summary.json"), "w", encoding="utf-8") as f:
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
