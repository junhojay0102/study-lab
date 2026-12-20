#!/usr/bin/env python3
"""study-lab 🙈 Gemini 키 있을 때 자가 체크·모범 답안 완전 숨김 QA (360×800)

- Gemini API 키가 설정된 상태(hasKey=true)에서는 국어 서술형(KR104·KR108·KR112·KR116)에서
  `자가 체크`(체크박스·루브릭 목록)와 `👀 모범 답안 보기` 버튼·모범 답안 본문이
  화면에도, DOM에도 전혀 없어야 한다(AI 첨삭 전·후 · AI 오류 시 모두).
  - 유지: 답안 textarea · AI 첨삭 버튼(첨삭 후 🔄 AI 다시 첨삭) · AI 피드백/점수 · 1단계 힌트 · 답안·채점 지우기.
  - AI 첨삭 프롬프트에는 criteria 가 그대로 들어간다(JS 내부 데이터 유지).
- 키가 없는 상태(hasKey=false)에서는 99e938e 폴백 그대로: 질문형 자가 체크 3개 + 접힌 `👀 모범 답안 보기` 토글.
- 키 저장/삭제가 즉시 반영된다:
  - 다른 탭 storage 이벤트(StorageEvent) → 지금 보고 있는 국어 화면 즉시 재렌더.
  - 홈 키 패널에서 저장/삭제 → 다시 들어온 국어 화면에 반영.
- api.github.com 은 QA 스텁(200)으로 고정 → sync-data / data/progress.json 무수정.
- 콘솔·페이지 오류 0, 가로 넘침 0.

실행: QA_OUT=/workspace/downloads/study-lab-hidewithkey-qa python3 qa/qa_hidewithkey_360.py
      LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_TAG=live QA_OUT=... python3 qa/qa_hidewithkey_360.py
"""
import http.server, threading, functools, os, json, sys, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-hidewithkey-shots")
PORT = int(os.environ.get("QA_PORT") or 8770)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
os.makedirs(OUT, exist_ok=True)
TAG_PREFIX = os.environ.get("QA_TAG") or "local"
W, H = 360, 800

FAKE_KEY = "AIzaSyFAKEKEYFORQATESTONLY_1234567890"
ESSAYS = ["KR104", "KR108", "KR112", "KR116"]
ESSAY_ANS = ("무지의 베일 뒤에서는 사람들이 자신이 부자인지 가난한지, 재능이 많은지 없는지 모른다. "
             "그래서 자기 처지를 모르는 합리적인 사람은 가장 형편이 나쁜 사람에게도 이득이 되는 "
             "차등의 원칙과 평등의 자유의 원칙을 고르게 된다.")
OTHER_ANS = {
    "KR108": "정상과학은 공유된 패러다임 안에서 퍼즐을 푸는 활동이고, 이상 현상이 쌓여 위기가 오면 혁명이 일어난다.",
    "KR112": "시스템 1은 빠르고 자동적인 직관적 사고, 시스템 2는 느리고 노력이 드는 분석적 사고다.",
    "KR116": "아우라는 한 번만 존재하는 원본의 분위기이고, 복제 기술은 그 권위를 약화시켰다.",
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


passed, failed = [], []


def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)


def shot(page, name, full=False):
    path = os.path.join(OUT, name)
    page.screenshot(path=path, full_page=full)
    return path


def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")


def dismiss_poca(page):
    if page.locator('#poca-root [data-poca-action="close"]').count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(160)


def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(120)


def api_stub(route):
    route.fulfill(status=200, content_type="application/json",
                  headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
                           "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"},
                  body=json.dumps({"sha": "qa-stub", "encoding": "base64",
                                   "content": base64.b64encode(b'{"v":1}').decode()}))


def make_ctx(b, init_script=None):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx


def qdata(page, code):
    return page.evaluate("""(c) => {
      const q = window.KOREAN_STUDY.questions.find(x => x.code === c);
      return { modelAnswer: q.modelAnswer, keywords: q.keywords || [], criteria: q.criteria || [] };
    }""", code)


def goto_home(page, url):
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(350)


def enter_korean(page):
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(200)


def goto_korean(page, url):
    goto_home(page, url)
    enter_korean(page)


def goto_set(page, i):
    page.locator(f'.unit-tab[data-i="{i}"]').click()
    page.wait_for_timeout(220)


def essay_card(page, code):
    return page.locator(f'.q-item[data-code="{code}"]')


def assert_hidden_with_key(page, code, label, expect_ai=None):
    """키 있는 상태: 자가 체크·모범 답안이 화면에도 DOM에도 없어야 한다."""
    q = essay_card(page, code)
    q.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    d = qdata(page, code)
    inner = q.inner_text()
    dom = page.content()
    check("자가 체크" not in inner, f"{code}: {label} '자가 체크' 문구 화면에 없음")
    check("자가 체크" not in dom, f"{code}: {label} '자가 체크' 문구 DOM에 없음")
    check("모범 답안" not in inner, f"{code}: {label} '모범 답안' 문구 화면에 없음")
    check("모범 답안" not in dom, f"{code}: {label} '모범 답안' 문구 DOM에 없음")
    check(q.locator(".self-check").count() == 0, f"{code}: {label} .self-check DOM 없음")
    check(q.locator('input[data-st-change="kor-self"]').count() == 0, f"{code}: {label} 자가 체크 체크박스 0개")
    check(q.locator(".model-details").count() == 0, f"{code}: {label} .model-details DOM 없음")
    check(q.locator(".model-toggle").count() == 0, f"{code}: {label} 모범 답안 토글 버튼 DOM 없음")
    check(q.locator(".model-body").count() == 0, f"{code}: {label} .model-body DOM 없음")
    check(q.locator(".kw").count() == 0, f"{code}: {label} 핵심 키워드 칩 0개")
    check(d["modelAnswer"] not in dom, f"{code}: {label} 모범 답안 본문 DOM에 없음")
    # 유지되어야 하는 것
    check(q.locator(f"#essay-{code}").count() == 1, f"{code}: {label} 서술형 답안 textarea 표시")
    check(q.locator('[data-st-action="kor-hint"]').count() == 1, f"{code}: {label} 1단계 힌트 버튼 유지")
    grade_btn = q.locator('[data-st-action="kor-grade"]')
    check(grade_btn.count() == 1, f"{code}: {label} AI 첨삭 버튼 유지")
    if expect_ai == "before":
        check(grade_btn.inner_text().strip() == "🤖 AI 첨삭 받기", f"{code}: {label} 버튼 라벨 '🤖 AI 첨삭 받기'")
    elif expect_ai == "after":
        check(q.locator(".ai-box.ok").count() == 1, f"{code}: {label} AI 첨삭 결과 표시")
        check(grade_btn.inner_text().strip() == "🔄 AI 다시 첨삭", f"{code}: {label} 버튼 라벨 '🔄 AI 다시 첨삭'")
        check(q.locator(".grade-badge").count() == 1, f"{code}: {label} 점수 뱃지 표시")
        check(q.locator('[data-st-action="kor-essay-reset"]').count() == 1, f"{code}: {label} 답안·채점 지우기 버튼 표시")
    return q, d


def assert_fallback(page, code, label):
    """키 없는 상태(99e938e): 질문형 자가 체크 3개 + 접힌 모범 답안 토글."""
    q = essay_card(page, code)
    q.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    d = qdata(page, code)
    inner = q.inner_text()
    dom = page.content()
    check(q.locator(".self-check").count() == 1, f"{code}: {label} 자가 체크 영역 표시")
    checks = q.locator('input[data-st-change="kor-self"]')
    labels = [t.strip() for t in q.locator("label.crit").all_inner_texts()]
    check(checks.count() == 3 and len(labels) == 3 and all(l.endswith("?") for l in labels),
          f"{code}: {label} 자가 체크 질문형 기준 3개 표시")
    check("자가 체크" in inner, f"{code}: {label} '자가 체크' 안내 표시")
    check(q.locator(".model-toggle").count() == 1, f"{code}: {label} 모범 답안 토글 버튼 존재")
    check(q.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기", f"{code}: {label} 토글 라벨 '👀 모범 답안 보기'")
    check(q.locator(".model-toggle").get_attribute("aria-expanded") == "false", f"{code}: {label} aria-expanded=false")
    mb = q.locator(".model-body")
    check(mb.count() == 1 and mb.get_attribute("hidden") is not None and not mb.is_visible(),
          f"{code}: {label} .model-body 접힘·비표시")
    check(q.locator(".kw").count() == 0, f"{code}: {label} 핵심 키워드 칩 없음")
    check(d["modelAnswer"] not in dom, f"{code}: {label} 모범 답안 본문 DOM에 없음(기본 접힘)")
    return q, d


srv = None
if LIVE_URL:
    URL = LIVE_URL
else:
    handler = functools.partial(QuietHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = f"http://127.0.0.1:{PORT}/"

env = dict(os.environ)
if os.path.isdir(DEPS):
    env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
print("URL:", URL, "| OUT:", OUT, "| TAG:", TAG_PREFIX)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env) if EXE else p.chromium.launch(args=["--no-sandbox"], env=env)

    # ═══════════════ A) 키 없음: 99e938e 폴백 유지 (자가 체크 + 접힌 모범 답안 토글) ═══════════════
    ctx = make_ctx(b)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("https://api.github.com/**", api_stub)
    goto_korean(page, URL)
    check("국어 교양 비문학" in page.inner_text(".study-kicker"), "A: 국어 공부 모드 진입 (키 없음)")
    check(page.evaluate("localStorage.getItem('c15_gemini_key')") is None, "A: Gemini 키 없음 확인")

    for si, code in enumerate(ESSAYS):
        if si > 0:
            goto_set(page, si)
        assert_fallback(page, code, "키 없음")
        shot(page, f"{TAG_PREFIX}_360x800_A{si + 1:02d}_{code}_nokey_fallback.png")

    # KR104: 힌트 → 답안 → AI 첨삭(키 없음 → 자가 채점 안내) → 자가 체크 2개(0.5점·포카 1회) → 3개(1점)
    goto_set(page, 0)
    q104 = essay_card(page, "KR104")
    q104.scroll_into_view_if_needed()
    q104.locator('[data-st-action="kor-hint"]').click()
    page.wait_for_timeout(180)
    check(q104.locator(".qi-hint").count() == 1 and "1단계 힌트" in q104.locator(".qi-hint").inner_text(),
          "A KR104: 1단계 힌트 보기")
    q104.locator('[data-st-action="kor-hint"]').click()
    page.wait_for_timeout(180)
    check(q104.locator(".qi-hint").count() == 0, "A KR104: 1단계 힌트 숨기기")

    q104.locator("#essay-KR104").fill(ESSAY_ANS)
    page.wait_for_timeout(140)
    q104.locator('[data-st-action="kor-grade"]').click()
    page.wait_for_timeout(280)
    check("Gemini 키가 없어" in q104.inner_text(), "A KR104: 키 없음 → 자가 채점 안내")
    check(q104.locator('input[data-st-change="kor-self"]').count() == 3, "A KR104: 자가 체크 기준 3개")
    for ci in (0, 1):
        q104.locator(f'input[data-st-change="kor-self"][data-ci="{ci}"]').check()
        page.wait_for_timeout(180)
    q104 = essay_card(page, "KR104")
    check("중 · 0.5점" in q104.locator(".grade-badge").inner_text(), "A KR104: 자가 체크 2개 → 중 · 0.5점")
    check(page.locator("#poca-root .poca-award").count() == 1, "A KR104: 자가 채점 통과(0.5점) → 포카 조각 팝업 1회")
    dismiss_poca(page)
    clear_toast(page)
    shot(page, f"{TAG_PREFIX}_360x800_A05_KR104_nokey_selfcheck_2of3.png")

    # 모범 답안 토글 보기 → 가리기 (키 없음)
    q104 = essay_card(page, "KR104")
    d104 = qdata(page, "KR104")
    q104.locator(".model-toggle").click()
    page.wait_for_timeout(200)
    q104 = essay_card(page, "KR104")
    check(d104["modelAnswer"] in q104.inner_text(), "A KR104: 토글 후 모범 답안 본문 표시")
    check(q104.locator(".model-toggle").get_attribute("aria-expanded") == "true", "A KR104: 토글 후 aria-expanded=true")
    check(q104.locator(".model-toggle").inner_text().strip() == "🙈 모범 답안 가리기", "A KR104: 토글 후 '🙈 모범 답안 가리기'")
    kws = [k.strip() for k in q104.locator(".kw").all_inner_texts()]
    check(kws == d104["keywords"], f"A KR104: 핵심 키워드 칩 {len(d104['keywords'])}개 표시")
    shot(page, f"{TAG_PREFIX}_360x800_A06_KR104_nokey_model_open.png")
    q104.locator(".model-toggle").click()
    page.wait_for_timeout(200)
    q104 = essay_card(page, "KR104")
    check(d104["modelAnswer"] not in q104.inner_text() and d104["modelAnswer"] not in page.content(),
          "A KR104: 다시 토글 → 모범 답안 숨김(DOM 제거)")
    check(q104.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기", "A KR104: 다시 토글 → '👀 모범 답안 보기'")
    check(q104.locator(".kw").count() == 0, "A KR104: 다시 토글 → 키워드 칩 없음")

    q104.locator('[data-st-action="kor-essay-reset"]').click()
    page.wait_for_timeout(220)
    q104 = essay_card(page, "KR104")
    check(q104.locator("#essay-KR104").input_value() == "" and q104.locator(".grade-badge").count() == 0,
          "A KR104: 답안·채점 지우기 → 초기화")
    no_overflow(page, "A 키 없음 폴백")
    check(len(errs) == 0, f"A: 콘솔/페이지 오류 0건 — {errs[:3]}")
    ctx.close()

    # ═══════════════ B) Gemini 키 있음: 자가 체크·모범 답안 완전 숨김 + AI 첨삭 전 세트 ═══════════════
    ctx2 = make_ctx(b, init_script=f"try{{localStorage.setItem('c15_gemini_key','{FAKE_KEY}');}}catch(e){{}}")
    page2 = ctx2.new_page()
    errs2 = []
    calls = {"grade": 0, "prompts": []}
    page2.on("pageerror", lambda e: errs2.append("pageerror: " + str(e)))
    page2.on("console", lambda m: errs2.append("console: " + m.text) if m.type == "error" else None)
    page2.route("https://api.github.com/**", api_stub)

    def mock_gemini(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"})
            return
        calls["grade"] += 1
        calls["prompts"].append(req.post_data or "")
        inner = {"level": "상", "score": 1, "criteria": [
            {"index": 1, "met": True, "note": "근거를 들어 설명함"},
            {"index": 2, "met": True, "note": "지문의 개념을 정확히 연결함"},
            {"index": 3, "met": True, "note": "핵심어를 사용해 서술함"}],
            "feedback": "지문의 핵심 개념을 근거로 잘 설명했어! 문장을 조금 더 짧게 다듬으면 완벽해."}
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps(inner, ensure_ascii=False)}]}}]}
        route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"},
                      body=json.dumps(payload, ensure_ascii=False))

    page2.route("**/generativelanguage.googleapis.com/**", mock_gemini)
    goto_home(page2, URL)
    check("저장됨 · 끝 4자리 7890" in page2.inner_text("#key-panel > summary"), "B: 홈 키 패널 '저장됨 · 끝 4자리 7890'")
    check("모범 답안" not in page2.content() and "자가 체크" not in page2.content(),
          "B: 키 있는 홈 화면에도 '자가 체크'·'모범 답안' 문구 없음")
    enter_korean(page2)
    check("국어 교양 비문학" in page2.inner_text(".study-kicker"), "B: 국어 공부 모드 진입 (키 있음)")

    # B-1) 네 세트 서술형 모두 AI 첨삭 전: 자가 체크·모범 답안 완전 부재
    for si, code in enumerate(ESSAYS):
        if si > 0:
            goto_set(page2, si)
        assert_hidden_with_key(page2, code, "AI 첨삭 전", expect_ai="before")
        shot(page2, f"{TAG_PREFIX}_360x800_B{si + 1:02d}_{code}_key_before_grade.png")

    # B-2) 네 세트 모두 AI 첨삭: 피드백·점수·기준 ✓3·포카 1회·프롬프트에 criteria 포함
    for si, code in enumerate(ESSAYS):
        goto_set(page2, si)
        q = essay_card(page2, code)
        ans = ESSAY_ANS if code == "KR104" else OTHER_ANS[code]
        q.locator(f"#essay-{code}").fill(ans)
        page2.wait_for_timeout(120)
        q.locator('[data-st-action="kor-grade"]').click()
        page2.wait_for_selector(f'.q-item[data-code="{code}"] .ai-box.ok', timeout=8000)
        page2.wait_for_timeout(220)
        q = essay_card(page2, code)
        ai_txt = q.locator(".ai-box.ok").inner_text()
        check("AI 첨삭" in ai_txt and "문장을 조금 더 짧게" in ai_txt, f"{code}: AI 첨삭 피드백 표시")
        check(q.locator(".crit-mark.ok").count() == 3, f"{code}: AI 첨삭 채점 기준 3개 ✓")
        check("상 · 1점" in q.locator(".grade-badge").inner_text(), f"{code}: AI 첨삭 '상 · 1점' 뱃지")
        check(page2.locator("#poca-root .poca-award").count() == 1, f"{code}: AI 첨삭 통과 → 포카 조각 팝업 1회")
        dismiss_poca(page2)
        clear_toast(page2)
        check(calls["grade"] == si + 1, f"{code}: Gemini 채점 요청 누적 {si + 1}회 — {calls['grade']}")
        d = qdata(page2, code)
        last_prompt = calls["prompts"][-1]
        check(all(c in last_prompt for c in d["criteria"]),
              f"{code}: AI 채점 프롬프트에 criteria 3개 그대로 포함(내부 데이터 유지)")
        assert_hidden_with_key(page2, code, "AI 첨삭 뒤", expect_ai="after")
        shot(page2, f"{TAG_PREFIX}_360x800_B{si + 5:02d}_{code}_key_after_grade.png")
        no_overflow(page2, f"B {code} AI 첨삭 뒤")

    # B-3) KR104 다시 첨삭 → 포카 재지급 없음, 여전히 숨김
    goto_set(page2, 0)
    q2 = essay_card(page2, "KR104")
    q2.locator('[data-st-action="kor-grade"]').click()
    page2.wait_for_timeout(400)
    page2.wait_for_selector('.q-item[data-code="KR104"] .ai-box.ok', timeout=8000)
    page2.wait_for_timeout(220)
    check(calls["grade"] == 5, f"B KR104: 다시 첨삭 요청 1회 추가 — {calls['grade']}")
    check(page2.locator("#poca-root .poca-award").count() == 0, "B KR104: 다시 첨삭 → 포카 추가 지급 없음")
    dismiss_poca(page2)
    assert_hidden_with_key(page2, "KR104", "AI 다시 첨삭 뒤", expect_ai="after")

    # B-4) 답안·채점 지우기 → 초기화 후에도 자가 체크·모범 답안 없음
    q2 = essay_card(page2, "KR104")
    q2.locator('[data-st-action="kor-essay-reset"]').click()
    page2.wait_for_timeout(220)
    q2 = essay_card(page2, "KR104")
    check(q2.locator("#essay-KR104").input_value() == "" and q2.locator(".grade-badge").count() == 0,
          "B KR104: 답안·채점 지우기 → 초기화")
    assert_hidden_with_key(page2, "KR104", "답안·채점 지우기 뒤", expect_ai="before")
    check("자가 체크" not in page2.content() and "모범 답안" not in page2.content(),
          "B: 국어 화면 전체 DOM에 '자가 체크'·'모범 답안' 문구 없음")
    check(len(errs2) == 0, f"B: 콘솔/페이지 오류 0건 — {errs2[:3]}")
    ctx2.close()

    # ═══════════════ C) 키 있음 + Gemini 오류: 자가 체크 폴백 없이 오류 안내만 ═══════════════
    ctx3 = make_ctx(b, init_script=f"try{{localStorage.setItem('c15_gemini_key','{FAKE_KEY}');}}catch(e){{}}")
    page3 = ctx3.new_page()
    errs3 = []
    page3.on("pageerror", lambda e: errs3.append("pageerror: " + str(e)))
    # 의도적으로 400을 돌려주는 모의 Gemini 요청의 'Failed to load resource' 콘솔 로그는 제외
    page3.on("console", lambda m: errs3.append("console: " + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
    page3.route("https://api.github.com/**", api_stub)

    def mock_gemini_err(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"})
            return
        route.fulfill(status=400, content_type="application/json",
                      headers={"Access-Control-Allow-Origin": "*"},
                      body=json.dumps({"error": {"code": 400, "message": "API key not valid.", "status": "INVALID_ARGUMENT"}}))

    page3.route("**/generativelanguage.googleapis.com/**", mock_gemini_err)
    goto_korean(page3, URL)
    q3 = essay_card(page3, "KR104")
    q3.locator("#essay-KR104").fill(ESSAY_ANS)
    page3.wait_for_timeout(120)
    q3.locator('[data-st-action="kor-grade"]').click()
    page3.wait_for_selector('.q-item[data-code="KR104"] .ai-box.err', timeout=8000)
    page3.wait_for_timeout(220)
    q3 = essay_card(page3, "KR104")
    err_txt = q3.locator(".ai-box.err").inner_text()
    check("AI 첨삭에 실패했어" in err_txt, "C: AI 오류 안내 표시")
    check(q3.locator(".self-check").count() == 0 and q3.locator(".model-toggle").count() == 0,
          "C: AI 오류 시에도 자가 체크·모범 답안 폴백 없음")
    check("자가 체크" not in q3.inner_text() and "모범 답안" not in page3.content(),
          "C: AI 오류 화면에도 '자가 체크'·'모범 답안' 문구 없음")
    check(q3.locator(".ai-box.note").count() == 0, "C: 키 없음 안내(note) 없음")
    q3.scroll_into_view_if_needed()
    page3.wait_for_timeout(120)
    shot(page3, f"{TAG_PREFIX}_360x800_C01_KR104_key_ai_error_no_fallback.png")
    check(len(errs3) == 0, f"C: 콘솔/페이지 오류 0건(모의 400 리소스 로그 제외) — {errs3[:3]}")
    ctx3.close()

    # ═══════════════ D) 키 실시간 변경: 홈 설정 저장/삭제 + storage 이벤트 즉시 반영 ═══════════════
    ctx4 = make_ctx(b)
    page4 = ctx4.new_page()
    errs4 = []
    page4.on("pageerror", lambda e: errs4.append("pageerror: " + str(e)))
    page4.on("console", lambda m: errs4.append("console: " + m.text) if m.type == "error" else None)
    page4.route("https://api.github.com/**", api_stub)
    goto_korean(page4, URL)
    assert_fallback(page4, "KR104", "D 시작(키 없음)")

    # D-1) 같은 화면에서 storage 이벤트로 키 추가 → 즉시 숨김
    page4.evaluate("""(k) => {
      localStorage.setItem('c15_gemini_key', k);
      window.dispatchEvent(new StorageEvent('storage', { key: 'c15_gemini_key', newValue: k }));
    }""", FAKE_KEY)
    page4.wait_for_timeout(260)
    assert_hidden_with_key(page4, "KR104", "storage 이벤트로 키 추가", expect_ai="before")
    shot(page4, f"{TAG_PREFIX}_360x800_D01_KR104_live_key_added.png")

    # D-2) 같은 화면에서 storage 이벤트로 키 삭제 → 즉시 폴백 복귀
    page4.evaluate("""() => {
      localStorage.removeItem('c15_gemini_key');
      window.dispatchEvent(new StorageEvent('storage', { key: 'c15_gemini_key', newValue: null }));
    }""")
    page4.wait_for_timeout(260)
    assert_fallback(page4, "KR104", "storage 이벤트로 키 삭제")
    shot(page4, f"{TAG_PREFIX}_360x800_D02_KR104_live_key_removed.png")

    # D-3) focus 이벤트(다른 탭에서 바뀐 키를 탭 복귀 시 반영) — localStorage 직접 변경 후 focus
    page4.evaluate("(k) => { localStorage.setItem('c15_gemini_key', k); window.dispatchEvent(new Event('focus')); }", FAKE_KEY)
    page4.wait_for_timeout(260)
    assert_hidden_with_key(page4, "KR104", "focus 이벤트로 키 변경 감지", expect_ai="before")
    page4.evaluate("() => localStorage.removeItem('c15_gemini_key')")
    page4.evaluate("() => window.dispatchEvent(new Event('focus'))")
    page4.wait_for_timeout(260)
    assert_fallback(page4, "KR104", "focus 이벤트로 키 삭제 감지")

    # D-4) 홈 키 패널에서 저장 → 국어 다시 진입하면 숨김 / 패널에서 삭제 → 폴백
    page4.locator('.study-head [data-st-action="home"]').click()
    page4.wait_for_selector('[data-study-open="korean"]')
    page4.wait_for_timeout(220)
    if page4.locator("#key-panel").get_attribute("open") is None:
        page4.locator("#key-panel > summary").click()
        page4.wait_for_timeout(160)
    page4.locator("#gemini-key-input").fill(FAKE_KEY)
    page4.locator('[data-action="key-save"]').click()
    page4.wait_for_timeout(280)
    check("저장됨 · 끝 4자리 7890" in page4.inner_text("#key-panel > summary"), "D: 홈 키 패널에서 저장 → 저장됨 표시")
    check("모범 답안" not in page4.content() and "자가 체크" not in page4.content(),
          "D: 키 저장된 홈 화면에 '자가 체크'·'모범 답안' 문구 없음")
    enter_korean(page4)
    assert_hidden_with_key(page4, "KR104", "홈 패널 저장 후 재진입", expect_ai="before")
    page4.locator('.study-head [data-st-action="home"]').click()
    page4.wait_for_selector('[data-study-open="korean"]')
    page4.wait_for_timeout(220)
    if page4.locator("#key-panel").get_attribute("open") is None:
        page4.locator("#key-panel > summary").click()
        page4.wait_for_timeout(160)
    page4.locator('[data-action="key-delete"]').click()
    page4.wait_for_timeout(280)
    check(page4.evaluate("localStorage.getItem('c15_gemini_key')") is None, "D: 홈 키 패널에서 삭제 → localStorage 제거")
    enter_korean(page4)
    assert_fallback(page4, "KR104", "홈 패널 삭제 후 재진입")
    no_overflow(page4, "D 실시간 키 변경")
    check(len(errs4) == 0, f"D: 콘솔/페이지 오류 0건 — {errs4[:3]}")
    ctx4.close()
    b.close()

if srv:
    srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
if failed:
    print("FAILED:")
    for f in failed:
        print(" -", f)
print("screenshots:", OUT)
sys.exit(1 if failed else 0)
