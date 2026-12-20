#!/usr/bin/env python3
"""study-lab 🙈 국어 서술형 자가 체크 — 모범 답안 기본 가림 QA (360×800)

- 열기만 해도 자가 체크 영역에 모범 답안 내용이 문장째 드러나던 문제(2026-12-20) 수정 검증.
- 기본 상태: KR104·KR108·KR112·KR116 모두 모범 답안 본문·핵심 키워드가 화면에도, DOM에도 없음(조건부 렌더).
  토글 버튼 = '👀 모범 답안 보기'(aria-expanded=false). 채점 기준(criteria)은 모범 답안 문장을 베끼지 않은 질문형 루브릭.
- 탭: '👀 모범 답안 보기' → 모범 답안·키워드 표시 + '🙈 모범 답안 가리기'(aria-expanded=true) → 다시 탭 → 숨김(DOM에서도 제거).
- 새로고침 후 다시 기본 숨김(휘발성 상태 — localStorage·sync-data 저장 안 함).
- 회귀: KR101~103 객관식 정답/힌트/해설/다시 풀기, KR104 1단계 힌트·자가 체크 점수(2개=0.5점·3개=1점)·포카 조각 1회 지급·답안 지우기,
        모의 Gemini로 AI 첨삭(✓3·상·1점·포카 1회) + AI 첨삭 뒤에도 모범 답안 기본 숨김.
- api.github.com 은 QA 스텁(200)으로 고정 → sync-data / data/progress.json 무수정.
- 콘솔·페이지 오류 0, 가로 넘침 0.

실행: QA_OUT=/workspace/downloads/study-lab-selfcheck-qa python3 qa/qa_selfcheck_360.py
      LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_TAG=live QA_OUT=... python3 qa/qa_selfcheck_360.py
"""
import http.server, threading, functools, os, json, sys, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-selfcheck-shots")
PORT = int(os.environ.get("QA_PORT") or 8769)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
os.makedirs(OUT, exist_ok=True)
TAG_PREFIX = os.environ.get("QA_TAG") or "local"
W, H = 360, 800

ESSAYS = ["KR104", "KR108", "KR112", "KR116"]
# 수정 전 채점 기준(모범 답안 문장을 그대로 알려 주던 서술형 문장) — 이제 이 문구들이 화면에 없어야 한다.
OLD_SPOILERS = {
    "KR104": [
        "자신의 사회적 처지·재능·건강 등을 모른다고 설명했다",
        "불리해질 수 있는 원칙을 피하고",
        "가장 형편이 나쁜 사람에게도 유리한 원칙을 고르게 된다고 설명했다",
        "이득이 될 때만 허용",
    ],
    "KR108": [
        "퍼즐을 풀 듯 문제를 해결하는 활동이라고 설명했다",
        "실험이나 계산의 오류를 먼저 의심한다고 설명했다",
        "패러다임 자체를 바꾸는 과학 혁명이 일어난다고 설명했다",
    ],
    "KR112": [
        "빠르고 자동적·직관적이며",
        "느리고 의식적이며 많은 노력이 드는 분석적 사고라고 비교했다",
        "체계적 오류를 낼 수 있다는 점을",
        "그대로 믿지 않아야 한다고 설명했다",
    ],
    "KR116": [
        "단 한 번만 존재한다는 데서 나오는 분위기",
        "원본의 권위(아우라)를 약화시키고",
        "긍정적·새로운 가능성을",
    ],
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

def goto_korean(page, url):
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(350)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(200)

def goto_set(page, i):
    page.locator(f'.unit-tab[data-i="{i}"]').click()
    page.wait_for_timeout(220)

def essay_card(page, code):
    return page.locator(f'.q-item[data-code="{code}"]')

def hidden_checks(page, code, label, expect_self=True):
    q = essay_card(page, code)
    q.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    d = qdata(page, code)
    inner = q.inner_text()
    dom = page.content()
    check(d["modelAnswer"] not in inner, f"{code}: {label} 모범 답안 본문 화면에 없음")
    check(d["modelAnswer"] not in dom, f"{code}: {label} 모범 답안 본문 DOM에 없음(조건부 렌더)")
    check(q.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기", f"{code}: {label} 토글 라벨 '👀 모범 답안 보기'")
    check(q.locator(".model-toggle").get_attribute("aria-expanded") == "false", f"{code}: {label} aria-expanded=false")
    mb = q.locator(".model-body")
    check(mb.count() == 1 and mb.get_attribute("hidden") is not None and not mb.is_visible(), f"{code}: {label} .model-body hidden·비표시")
    check(q.locator(".kw").count() == 0, f"{code}: {label} 핵심 키워드 칩 없음")
    for frag in OLD_SPOILERS[code]:
        check(frag not in inner, f"{code}: {label} 예전 모범 답안 문장형 기준 문구 없음 — '{frag[:18]}…'")
    check(len(d["criteria"]) == 3 and all(c.endswith("?") for c in d["criteria"]), f"{code}: {label} 채점 기준 3개 모두 질문형(~했는가?)")
    if expect_self:
        checks = q.locator('input[data-st-change="kor-self"]')
        labels = [t.strip() for t in q.locator("label.crit").all_inner_texts()]
        check(checks.count() == 3 and len(labels) == 3 and all(l.endswith("?") for l in labels), f"{code}: {label} 자가 체크 기준 3개 질문형 표시")
    else:
        # AI 첨삭 결과의 기준 목록도 질문형 루브릭 그대로인지
        lis = q.locator(".crit-list li").evaluate_all("els => els.map(el => { const c = el.cloneNode(true); c.querySelectorAll('.crit-note').forEach(n => n.remove()); return c.textContent.replace(/[✓✗]/g, '').trim(); })")
        check(len(lis) == 3 and all(l.endswith("?") for l in lis), f"{code}: {label} AI 첨삭 기준 목록 3개 모두 질문형")
    return q, d

def reveal_checks(page, code, label, take_shot=None):
    q = essay_card(page, code)
    d = qdata(page, code)
    q.locator(".model-toggle").click()
    page.wait_for_timeout(200)
    inner = q.inner_text()
    check(d["modelAnswer"] in inner, f"{code}: {label} 토글 후 모범 답안 본문 표시")
    check(q.locator(".model-body").is_visible(), f"{code}: {label} .model-body 표시")
    check(q.locator(".model-toggle").get_attribute("aria-expanded") == "true", f"{code}: {label} aria-expanded=true")
    check(q.locator(".model-toggle").inner_text().strip() == "🙈 모범 답안 가리기", f"{code}: {label} 토글 라벨 '🙈 모범 답안 가리기'")
    kws = [k.strip() for k in q.locator(".kw").all_inner_texts()]
    check(kws == d["keywords"], f"{code}: {label} 핵심 키워드 칩 {len(d['keywords'])}개 표시")
    if take_shot:
        shot(page, take_shot)

def hide_checks(page, code, label, take_shot=None):
    q = essay_card(page, code)
    d = qdata(page, code)
    q.locator(".model-toggle").click()
    page.wait_for_timeout(200)
    inner = q.inner_text()
    check(d["modelAnswer"] not in inner and d["modelAnswer"] not in page.content(), f"{code}: {label} 다시 토글 → 모범 답안 숨김(DOM 제거)")
    check(q.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and q.locator(".model-toggle").get_attribute("aria-expanded") == "false", f"{code}: {label} 다시 토글 → '👀 모범 답안 보기'")
    check(q.locator(".kw").count() == 0, f"{code}: {label} 다시 토글 → 키워드 칩 없음")
    if take_shot:
        shot(page, take_shot)

def key_hidden_checks(page, code, label, expect_ai=False):
    """Gemini 키가 있을 때: 자가 체크·모범 답안이 화면에도, DOM에도 전혀 없다."""
    q = essay_card(page, code)
    q.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    d = qdata(page, code)
    inner = q.inner_text()
    dom = page.content()
    check("자가 체크" not in inner and "자가 체크" not in dom, f"{code}: {label} '자가 체크' 문구 화면·DOM에 없음")
    check("모범 답안" not in inner and "모범 답안" not in dom, f"{code}: {label} '모범 답안' 문구 화면·DOM에 없음")
    check(q.locator(".self-check").count() == 0 and q.locator('input[data-st-change="kor-self"]').count() == 0, f"{code}: {label} 자가 체크 영역·체크박스 없음")
    check(q.locator(".model-details").count() == 0 and q.locator(".model-toggle").count() == 0 and q.locator(".model-body").count() == 0, f"{code}: {label} 모범 답안 토글·본문 DOM 없음")
    check(d["modelAnswer"] not in dom and q.locator(".kw").count() == 0, f"{code}: {label} 모범 답안 본문·키워드 없음")
    check(q.locator("#essay-" + code).count() == 1, f"{code}: {label} 답안 textarea 표시")
    check(q.locator('[data-st-action="kor-grade"]').count() == 1, f"{code}: {label} AI 첨삭 버튼 유지")
    if expect_ai:
        check(q.locator(".ai-box.ok").count() == 1 and q.locator('[data-st-action="kor-grade"]').inner_text().strip() == "🔄 AI 다시 첨삭", f"{code}: {label} AI 첨삭 결과·🔄 다시 첨삭 버튼 표시")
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

    # ═══════════════ A) 키 없는 상태: 기본 숨김 · 토글 · 새로고침 · 자가 체크/객관식 회귀 ═══════════════
    ctx = make_ctx(b)
    page = ctx.new_page()
    errs = []
    api_calls = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("https://api.github.com/**", lambda r: (api_calls.append((r.request.method, r.request.url)), api_stub(r)))
    goto_korean(page, URL)
    check("국어 교양 비문학" in page.inner_text(".study-kicker") and "롤스" in page.inner_text(".study-title"), "국어 공부 모드 진입")

    # A-1) 네 세트 서술형 모두 기본 숨김 + 질문형 채점 기준
    for si, code in enumerate(ESSAYS):
        if si > 0:
            goto_set(page, si)
        q, d = hidden_checks(page, code, "기본")
        shot(page, f"{TAG_PREFIX}_360x800_{si + 1:02d}_{code}_default_hidden.png")
    no_overflow(page, "국어 4세트 서술형 기본 숨김")

    # A-2) KR104 토글: 보기 → 가리기 (before / after 스크린샷)
    goto_set(page, 0)
    q104 = essay_card(page, "KR104")
    q104.scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    clear_toast(page)
    shot(page, f"{TAG_PREFIX}_360x800_05_KR104_before_toggle.png")
    reveal_checks(page, "KR104", "토글", take_shot=f"{TAG_PREFIX}_360x800_06_KR104_after_show.png")
    no_overflow(page, "KR104 모범 답안 펼침")
    shot(page, f"{TAG_PREFIX}_360x800_06_KR104_after_show_full.png", full=True)
    hide_checks(page, "KR104", "토글", take_shot=f"{TAG_PREFIX}_360x800_07_KR104_after_hide.png")

    # A-3) 나머지 세트도 토글 보기/가리기 왕복
    for si, code in enumerate(ESSAYS[1:], start=1):
        goto_set(page, si)
        reveal_checks(page, code, "토글")
        hide_checks(page, code, "토글")

    # A-4) 펼친 채 새로고침 → 다시 기본 숨김 (휘발성, 저장 안 함)
    goto_set(page, 0)
    essay_card(page, "KR104").locator(".model-toggle").click()
    page.wait_for_timeout(200)
    check(qdata(page, "KR104")["modelAnswer"] in essay_card(page, "KR104").inner_text(), "새로고침 전 KR104 모범 답안 펼침")
    saved = page.evaluate("localStorage.getItem('study_lab_study_korean_v1') || ''")
    check(qdata(page, "KR104")["modelAnswer"] not in saved, "모범 답안 펼침 상태는 localStorage에 저장하지 않음")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(350)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(200)
    hidden_checks(page, "KR104", "새로고침 후")
    shot(page, f"{TAG_PREFIX}_360x800_08_KR104_after_reload_hidden.png")

    # A-5) 객관식 회귀: 정답·포카 1회·힌트 게이팅·해설·다시 풀기
    q101 = essay_card(page, "KR101")
    q101.scroll_into_view_if_needed()
    q101.locator('.opt[data-i="3"]').click()
    page.wait_for_timeout(250)
    check("정답!" in q101.locator(".qi-result").inner_text(), "KR101: 정답 즉시 채점")
    check(page.locator("#poca-root .poca-award").count() == 1, "KR101: 첫 정답 → 포카 조각 팝업 1회")
    dismiss_poca(page)

    q102 = essay_card(page, "KR102")
    q102.locator('[data-st-action="kor-explain"]').click()
    page.wait_for_timeout(180)
    check(q102.locator(".qi-hint").count() == 1 and q102.locator(".qi-explain").count() == 0, "KR102: 해설 첫 클릭 → 1단계 힌트 먼저")
    q102.locator('[data-st-action="kor-explain"]').click()
    page.wait_for_timeout(180)
    check(q102.locator(".qi-explain").count() == 1, "KR102: 해설 두 번째 클릭 → 전체 해설 표시")
    q102.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(250)
    check("정답!" in q102.locator(".qi-result").inner_text(), "KR102: 정답 즉시 채점")
    check(page.locator("#poca-root .poca-award").count() == 1, "KR102: 첫 정답 → 포카 조각 팝업 1회")
    dismiss_poca(page)

    q103 = essay_card(page, "KR103")
    q103.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(250)
    check("정답!" in q103.locator(".qi-result").inner_text(), "KR103: 정답 즉시 채점")
    check(page.locator("#poca-root .poca-award").count() == 1, "KR103: 첫 정답 → 포카 조각 팝업 1회")
    dismiss_poca(page)
    q103.locator('[data-st-action="kor-reset"]').click()
    page.wait_for_timeout(200)
    check(q103.locator(".qi-result").count() == 0 and q103.locator('[data-st-action="kor-reset"]').count() == 0, "KR103: 다시 풀기 → 채점 초기화")
    q103.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(250)
    check("정답!" in q103.locator(".qi-result").inner_text(), "KR103: 다시 풀기 후 재채점 정상")
    check(page.locator("#poca-root .poca-award").count() == 0, "KR103: 같은 문항 재정답 → 포카 중복 지급 없음")
    dismiss_poca(page)

    # A-6) KR104 서술형 회귀: 힌트 → 답안 → 키 없음 안내 → 자가 체크 2개(0.5점·포카 1회) → 3개(1점) → 모범 답안 토글 → 지우기
    q104 = essay_card(page, "KR104")
    q104.scroll_into_view_if_needed()
    q104.locator('[data-st-action="kor-hint"]').click()
    page.wait_for_timeout(180)
    check(q104.locator(".qi-hint").count() == 1 and "1단계 힌트" in q104.locator(".qi-hint").inner_text(), "KR104: 1단계 힌트 보기")
    q104.locator('[data-st-action="kor-hint"]').click()
    page.wait_for_timeout(180)
    check(q104.locator(".qi-hint").count() == 0, "KR104: 1단계 힌트 숨기기")
    hidden_checks(page, "KR104", "답안 입력 전")

    essay_ans = "무지의 베일 뒤에서는 사람들이 자신이 부자인지 가난한지, 재능이 많은지 없는지 모른다. 그래서 자기 처지를 모르는 합리적인 사람은 가장 형편이 나쁜 사람에게도 이득이 되는 차등의 원칙과 평등한 자유의 원칙을 고르게 된다."
    q104.locator("#essay-KR104").fill(essay_ans)
    page.wait_for_timeout(150)
    q104.locator('[data-st-action="kor-grade"]').click()
    page.wait_for_timeout(280)
    check("Gemini 키가 없어" in q104.inner_text(), "KR104: 키 없음 → 자가 체크 안내")
    check(q104.locator('input[data-st-change="kor-self"]').count() == 3, "KR104: 자가 체크 기준 3개")
    hidden_checks(page, "KR104", "자가 체크 진입")

    for ci in (0, 1):
        q104.locator(f'input[data-st-change="kor-self"][data-ci="{ci}"]').check()
        page.wait_for_timeout(180)
    q104 = essay_card(page, "KR104")
    check("중 · 0.5점" in q104.locator(".grade-badge").inner_text(), "KR104: 자가 체크 2개 → 중 · 0.5점")
    check(page.locator("#poca-root .poca-award").count() == 1, "KR104: 자가 채점 통과(0.5점) → 포카 조각 팝업 1회")
    dismiss_poca(page)
    clear_toast(page)
    shot(page, f"{TAG_PREFIX}_360x800_09_KR104_selfcheck_2of3_hidden.png")
    no_overflow(page, "KR104 자가 체크 2개")

    # 모범 답안 펼침 → 자가 체크 변경(재렌더) 뒤에도 펼침 유지 → 가리기
    reveal_checks(page, "KR104", "자가 체크 중", take_shot=f"{TAG_PREFIX}_360x800_10_KR104_selfcheck_model_open.png")
    q104 = essay_card(page, "KR104")
    q104.locator('input[data-st-change="kor-self"][data-ci="2"]').check()
    page.wait_for_timeout(220)
    q104 = essay_card(page, "KR104")
    check("상 · 1점" in q104.locator(".grade-badge").inner_text(), "KR104: 자가 체크 3개 → 상 · 1점")
    check(page.locator("#poca-root .poca-award").count() == 0, "KR104: 3개째(1점) → 포카 추가 지급 없음")
    dismiss_poca(page)
    check(qdata(page, "KR104")["modelAnswer"] in q104.inner_text(), "KR104: 자가 체크 재렌더 뒤에도 펼친 모범 답안 유지")
    hide_checks(page, "KR104", "자가 체크 중")

    q104.locator('[data-st-action="kor-essay-reset"]').click()
    page.wait_for_timeout(220)
    q104 = essay_card(page, "KR104")
    check(q104.locator("#essay-KR104").input_value() == "" and q104.locator(".grade-badge").count() == 0, "KR104: 답안·채점 지우기 → 답안·뱃지 초기화")
    hidden_checks(page, "KR104", "답안 지우기 후")

    no_overflow(page, "국어 1세트 회귀 끝")
    check(len(errs) == 0, f"콘솔/페이지 오류 0건 (ctx A) — {errs[:3]}")
    ctx.close()

    # ═══════════════ B) Gemini 키 + 모의 첨삭: AI 첨삭 뒤에도 모범 답안은 기본 숨김 ═══════════════
    fake_init = "try{localStorage.setItem('c15_gemini_key','AIzaSyFAKEKEYFORQATESTONLY_1234567890');}catch(e){}"
    ctx2 = make_ctx(b, init_script=fake_init)
    page2 = ctx2.new_page()
    errs2 = []
    calls = {"grade": 0}
    page2.on("pageerror", lambda e: errs2.append("pageerror: " + str(e)))
    page2.on("console", lambda m: errs2.append("console: " + m.text) if m.type == "error" else None)
    page2.route("https://api.github.com/**", api_stub)

    def mock_gemini(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"})
            return
        calls["grade"] += 1
        inner = {"level": "상", "score": 1, "criteria": [
            {"index": 1, "met": True, "note": "처지를 모른다고 설명함"},
            {"index": 2, "met": True, "note": "불리한 원칙을 피한다고 서술함"},
            {"index": 3, "met": True, "note": "차등의 원칙·평등한 자유의 원칙을 근거로 들었음"}],
            "feedback": "지문의 핵심 개념을 근거로 잘 설명했어! 문장을 조금 더 짧게 다듬으면 완벽해."}
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps(inner, ensure_ascii=False)}]}}]}
        route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"}, body=json.dumps(payload, ensure_ascii=False))

    page2.route("**/generativelanguage.googleapis.com/**", mock_gemini)
    page2.goto(URL, wait_until="networkidle")
    page2.wait_for_timeout(350)
    check("저장됨 · 끝 4자리 7890" in page2.inner_text("#key-panel > summary"), "키 있는 상태: 홈 키 패널에 저장됨 표시")
    page2.locator('[data-study-open="korean"]').click()
    page2.wait_for_selector(".study-passage")
    page2.wait_for_timeout(200)
    key_hidden_checks(page2, "KR104", "키 있음·첨삭 전")
    q2 = essay_card(page2, "KR104")
    q2.locator("#essay-KR104").fill(essay_ans)
    page2.wait_for_timeout(120)
    q2.locator('[data-st-action="kor-grade"]').click()
    page2.wait_for_selector('.q-item[data-code="KR104"] .ai-box.ok', timeout=8000)
    page2.wait_for_timeout(220)
    q2 = essay_card(page2, "KR104")
    ai_txt = q2.locator(".ai-box.ok").inner_text()
    check("AI 첨삭" in ai_txt and "문장을 조금 더 짧게" in ai_txt, "AI 첨삭: 피드백 표시")
    check(q2.locator(".crit-mark.ok").count() == 3, "AI 첨삭: 채점 기준 3개 ✓")
    check("상 · 1점" in q2.locator(".grade-badge").inner_text(), "AI 첨삭: 상 · 1점 뱃지")
    check(calls["grade"] == 1, f"AI 첨삭: Gemini 요청 1회 — {calls}")
    check(page2.locator("#poca-root .poca-award").count() == 1, "AI 첨삭 통과 → 포카 조각 팝업 1회")
    dismiss_poca(page2)
    check(q2.locator('[data-st-action="kor-grade"]').inner_text().strip() == "🔄 AI 다시 첨삭", "AI 첨삭 뒤 버튼 라벨 '🔄 AI 다시 첨삭'")
    key_hidden_checks(page2, "KR104", "AI 첨삭 뒤", expect_ai=True)
    q2.scroll_into_view_if_needed()
    page2.wait_for_timeout(150)
    shot(page2, f"{TAG_PREFIX}_360x800_11_KR104_ai_grade_hidewithkey.png")
    no_overflow(page2, "AI 첨삭 화면")
    check(len(errs2) == 0, f"콘솔/페이지 오류 0건 (ctx B) — {errs2[:3]}")
    ctx2.close()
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
