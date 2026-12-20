#!/usr/bin/env python3
"""study-lab 🃏 포카 바인더 모달 — Android WebView 당겨서 새로고침(SwipeRefreshLayout) 대응 QA
- 증상(2026-12-20 제보): 모달 안을 위로 올리려고 아래로 쓸어내리면 모달이 스크롤되는 대신 새로고침으로 페이지가 다시 로드됨.
  원인: SwipeRefreshLayout 은 WebView.canScrollVertically(-1) == false(문서가 맨 위) 일 때 드래그를 가로채 reload().
        모달은 내부 div(overflow-y:auto)만 스크롤돼서 문서 scrollTop 이 0 그대로 → 항상 가로채짐.
  수정: 모달이 열려 있는 동안 문서를 2px 내려 둔 채 유지(StudyLab.holdScroll, html.modal-scroll-hold)
        + html/body/모달 스크롤러 overscroll-behavior-y: none · 오버레이 contain.
- 검증(360×800 · 390×844 모바일 뷰포트):
  1) 모달 열기 직후 — 문서 scrollTop >= 2 (canScrollVertically(-1) == true) · 모달 scrollTop 0
  2) 헤더·닫기(×)·시즌 탭이 화면 안에 온전히 보임(상단 잘림 없음)
  3) overscroll-behavior computed style 확인
  4) 맨 아래 → 맨 위로 스크롤: 모달 scrollTop == 0, 그동안 문서 scrollTop 은 계속 >= 2 (0 으로 돌아가지 않음)
     · 맨 아래에서 초록색 닫기 버튼이 하단 탭 바(+솟은 해설 원)에 안 가리도록 화면 아래끝에서 112px 이상 떠 있음 · 오버레이 padding-bottom >= 124px(카드 하단도 124px 위)
  5) 모달 맨 위에서 더 위로(overscroll) · 배경(오버레이) 쓸어내림 → 문서 scrollTop 유지(체이닝 없음)
  6) 닫기 → 문서 scrollTop 원래대로(0), hold 해제
  7) 스크롤된 공부 화면에서 열기 → 문서 위치 보존 · 닫으면 복원 / AI 질문 모달(.ask-modal)도 동일
  8) 콘솔/페이지 오류 0 · 360px 가로 넘침 0
실행: QA_OUT=/workspace/downloads/study-lab-poca-scroll-qa CHROME_PATH=... python3 qa/qa_poca_scroll_360.py
"""
import http.server, threading, functools, os, json, sys, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-poca-scroll-shots")
PORT = int(os.environ.get("QA_PORT") or 8774)
EXE = os.environ.get("CHROME_PATH") or None
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
os.makedirs(OUT, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    def log_message(self, *a): pass
srv = Q(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
LAB = f"http://127.0.0.1:{PORT}/index.html"

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def shot(page, name):
    page.screenshot(path=os.path.join(OUT, name))

def doc_top(page):
    return page.evaluate("document.scrollingElement.scrollTop")

def bind_state(page):
    return page.evaluate("""() => {
      const m = document.querySelector('.poca-binder');
      const ov = document.querySelector('.poca-overlay');
      if (!m) return null;
      const r = (el) => { const b = el.getBoundingClientRect(); return {top: b.top, bottom: b.bottom, left: b.left, right: b.right}; };
      const hit = (el) => { const b = el.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
        const at = document.elementFromPoint(x, y); return !!at && (at === el || el.contains(at)); };
      const cs = getComputedStyle(m), co = getComputedStyle(ov);
      const h3 = m.querySelector('.poca-head h3'), x = m.querySelector('.poca-x'), tabs = m.querySelector('.poca-tabs');
      const closeBtn = m.querySelector('.poca-close-btn');
      return {
        doc: document.scrollingElement.scrollTop, m: m.scrollTop,
        mMax: m.scrollHeight - m.clientHeight,
        padBottom: parseFloat(cs.paddingBottom), ovPadBottom: parseFloat(co.paddingBottom),
        held: !!(window.StudyLab && window.StudyLab.isHoldingScroll()),
        cls: document.documentElement.className,
        htmlOS: getComputedStyle(document.documentElement).overscrollBehaviorY,
        bodyOS: getComputedStyle(document.body).overscrollBehaviorY,
        modalOS: cs.overscrollBehaviorY, ovOS: co.overscrollBehaviorY, ovOverflowY: co.overflowY,
        innerH: innerHeight, innerW: innerWidth,
        h3: r(h3), h3Hit: hit(h3), x: r(x), xHit: hit(x), tabs: r(tabs), tabsHit: hit(tabs),
        closeBtn: closeBtn ? r(closeBtn) : null, closeBtnHit: closeBtn ? hit(closeBtn) : false,
        modal: r(m)
      };
    }""")

def run_viewport(browser, env, w, h):
    tag = f"{w}x{h}"
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    # sync.js 는 api.github.com(무인증 60회/시)을 불러온다 — 스크롤 검증과 무관한 속도제한 403 콘솔 오류를 막기 위해 QA 에서는 고정 응답
    page.route("https://api.github.com/**", lambda route: route.fulfill(
        status=200, content_type="application/json",
        headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"},
        body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()})))
    page.goto(LAB, wait_until="networkidle")
    page.wait_for_timeout(400)

    # 1) 홈 → 바인더 열기 (문서 scrollTop 0 에서)
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(200)
    s = bind_state(page)
    check(s["doc"] >= 2, f"[{tag}] 열기 직후: 문서 scrollTop={s['doc']} (>=2 → WebView.canScrollVertically(-1)=true, SwipeRefreshLayout 가로채기 차단)")
    check(s["m"] == 0, f"[{tag}] 열기 직후: 모달 scrollTop=0")
    check(s["held"] and "modal-scroll-hold" in s["cls"], f"[{tag}] 열기 직후: scroll hold 활성 (html.modal-scroll-hold)")
    check(s["mMax"] > 400, f"[{tag}] 바인더 내부 스크롤 존재 (max scroll={s['mMax']}px)")
    # 2) 헤더·닫기·시즌 탭 온전히 노출
    check(s["h3"]["top"] >= 0 and s["h3"]["bottom"] <= s["innerH"] and s["h3Hit"], f"[{tag}] 헤더 제목 화면 안에 노출·터치 가능 (top={s['h3']['top']:.0f})")
    check(s["x"]["top"] >= 0 and s["x"]["right"] <= s["innerW"] and s["xHit"], f"[{tag}] 닫기 × 버튼 화면 안에 노출·터치 가능 (top={s['x']['top']:.0f}, right={s['x']['right']:.0f})")
    check(s["tabs"]["top"] >= 0 and s["tabs"]["bottom"] <= s["innerH"] and s["tabsHit"], f"[{tag}] 시즌 탭 화면 안에 노출 (top={s['tabs']['top']:.0f})")
    check(s["modal"]["top"] >= 0 and s["modal"]["bottom"] <= s["innerH"] - 124 + 1, f"[{tag}] 모달 카드가 하단 탭 바 여백(124px) 위에 올라옴 (top={s['modal']['top']:.0f}, bottom={s['modal']['bottom']:.0f}, innerH={s['innerH']})")
    # 3) overscroll-behavior computed style
    check(s["htmlOS"] == "none" and s["bodyOS"] == "none", f"[{tag}] html/body overscroll-behavior-y=none ({s['htmlOS']}/{s['bodyOS']})")
    check(s["modalOS"] == "none", f"[{tag}] .poca-binder overscroll-behavior-y=none ({s['modalOS']})")
    check(s["ovOS"] == "contain" and s["ovOverflowY"] == "auto", f"[{tag}] .poca-overlay overscroll-behavior-y=contain · overflow-y=auto ({s['ovOS']}/{s['ovOverflowY']})")
    check(s["ovPadBottom"] >= 124, f"[{tag}] 오버레이 padding-bottom={s['ovPadBottom']:.0f}px (>=124px + safe-area → 카드·맨 아래 버튼이 하단 탭 바 위로)")
    shot(page, f"poca-scroll-{tag}-01-open.png")

    # 4) 맨 아래 → 다시 맨 위
    page.evaluate("document.querySelector('.poca-binder').scrollTo(0, 999999)")
    page.wait_for_timeout(150)
    sb = page.evaluate("({doc: document.scrollingElement.scrollTop, m: document.querySelector('.poca-binder').scrollTop, max: document.querySelector('.poca-binder').scrollHeight - document.querySelector('.poca-binder').clientHeight})")
    check(abs(sb["m"] - sb["max"]) <= 1, f"[{tag}] 맨 아래 스크롤 도달 (scrollTop={sb['m']:.0f}/{sb['max']:.0f})")
    check(sb["doc"] >= 2, f"[{tag}] 맨 아래에서도 문서 scrollTop={sb['doc']} 유지(>=2) → 위로 올릴 때 새로고침 가로채기 없음")
    sb2 = bind_state(page)
    cb = sb2["closeBtn"]
    clearance = (sb2["innerH"] - cb["bottom"]) if cb else 0
    check(cb is not None and clearance >= 112, f"[{tag}] 맨 아래: 닫기 버튼이 화면 아래끝에서 {clearance:.0f}px 떠 있음 (>=112px → 탭 바·솟은 해설 원에 안 가려짐, bottom={cb['bottom']:.0f}/innerH={sb2['innerH']})")
    check(cb is not None and cb["top"] >= 0 and sb2["closeBtnHit"], f"[{tag}] 맨 아래: 닫기 버튼 온전히 보이고 터치 가능 (top={cb['top']:.0f})")
    check(sb2["m"] >= sb2["mMax"] - 1, f"[{tag}] 맨 아래 끝까지 스크롤됨 (scrollTop={sb2['m']:.0f}/{sb2['mMax']:.0f})")
    shot(page, f"poca-scroll-{tag}-02-bottom.png")
    # 위로 스크롤 (실제 휠 제스처 여러 번)
    box = page.locator(".poca-binder").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    for _ in range(30):
        page.mouse.wheel(0, -300)
        page.wait_for_timeout(25)
    page.wait_for_timeout(250)
    stp = page.evaluate("({doc: document.scrollingElement.scrollTop, m: document.querySelector('.poca-binder').scrollTop})")
    check(stp["m"] == 0, f"[{tag}] 위로 스크롤 → 모달 scrollTop=0 (맨 위 도달)")
    check(stp["doc"] >= 2, f"[{tag}] 그동안 문서 scrollTop={stp['doc']} 유지(0 으로 안 떨어짐)")
    s2 = bind_state(page)
    check(s2["h3"]["top"] >= 0 and s2["h3Hit"] and s2["xHit"] and s2["tabsHit"], f"[{tag}] 맨 위 복귀 후 헤더·닫기·시즌 탭 다시 온전히 노출 (h3 top={s2['h3']['top']:.0f})")
    shot(page, f"poca-scroll-{tag}-03-back-top.png")

    # 5) 모달 맨 위에서 더 위로(overscroll) · 배경(오버레이 왼쪽 여백) 쓸어내림 → 문서 유지
    for _ in range(5):
        page.mouse.wheel(0, -300)
        page.wait_for_timeout(30)
    page.wait_for_timeout(120)
    o1 = page.evaluate("document.scrollingElement.scrollTop")
    check(o1 >= 2, f"[{tag}] 모달 맨 위 overscroll 후에도 문서 scrollTop={o1} (체이닝 없음)")
    page.mouse.move(3, int(h / 2))
    for _ in range(5):
        page.mouse.wheel(0, 300)
        page.wait_for_timeout(30)
    page.wait_for_timeout(120)
    o2 = page.evaluate("({doc: document.scrollingElement.scrollTop, m: document.querySelector('.poca-binder').scrollTop})")
    check(o2["doc"] >= 2, f"[{tag}] 배경(오버레이) 쓸어내림 후에도 문서 scrollTop={o2['doc']} 유지")
    check(o2["m"] == 0, f"[{tag}] 배경 쓸어내림이 모달을 스크롤하지 않음 (m={o2['m']})")

    # 6) 닫기 → 원래 스크롤 위치 복원 · hold 해제
    page.locator('#poca-root [data-poca-action="close"]').last.click()
    page.wait_for_timeout(180)
    cl = page.evaluate("({doc: document.scrollingElement.scrollTop, cls: document.documentElement.className, held: window.StudyLab.isHoldingScroll(), n: document.querySelector('#poca-root').children.length})")
    check(cl["doc"] == 0 and "modal-scroll-hold" not in cl["cls"] and not cl["held"] and cl["n"] == 0, f"[{tag}] 닫기 → 문서 scrollTop=0 복원·hold 해제 ({cl})")

    # 7) 스크롤된 공부 화면에서 열기 → 문서 위치 보존, 닫으면 복원
    page.evaluate("window.StudyMode && window.StudyMode.open('science')")
    page.wait_for_timeout(300)
    page.evaluate("window.scrollTo(0, 420)")
    page.wait_for_timeout(120)
    y0 = doc_top(page)
    page.evaluate("document.querySelector('.poca-head-btn').click()")
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(180)
    y1 = doc_top(page)
    check(y1 >= 2 and abs(y1 - y0) <= 1, f"[{tag}] 스크롤된 화면(공부)에서 열기: 문서 scrollTop {y0}→{y1} 유지")
    page.locator('#poca-root [data-poca-action="close"]').last.click()
    page.wait_for_timeout(180)
    y2 = doc_top(page)
    check(abs(y2 - y0) <= 1, f"[{tag}] 닫기 후 문서 scrollTop={y2} (원래 {y0} 복원)")

    # 8) AI 질문 모달(.ask-modal 내부 스크롤)도 같은 hold 적용
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(100)
    ask = page.locator('[data-st-action="sci-ask"]').first
    if ask.count() > 0:
        ask.scroll_into_view_if_needed()
        page.wait_for_timeout(150)
        ask.click()
        page.wait_for_selector(".ask-modal")
        page.wait_for_timeout(150)
        ah = page.evaluate("""() => { const m = document.querySelector('.ask-modal');
            return {doc: document.scrollingElement.scrollTop, held: window.StudyLab.isHoldingScroll(),
                    os: getComputedStyle(m).overscrollBehaviorY, padBottom: parseFloat(getComputedStyle(m.closest('.modal-overlay')).paddingBottom),
                    h3top: m.querySelector('.ask-head h3').getBoundingClientRect().top}; }""")
        check(ah["doc"] >= 2 and ah["held"] and ah["os"] == "none", f"[{tag}] AI 질문 모달 hold: doc={ah['doc']} held={ah['held']} overscroll={ah['os']}")
        check(ah["padBottom"] >= 124, f"[{tag}] AI 질문 모달 오버레이 padding-bottom={ah['padBottom']:.0f}px (>=124px)")
        check(ah["h3top"] >= 0, f"[{tag}] AI 질문 모달 헤더 노출 (top={ah['h3top']:.0f})")
        page.locator('.ask-modal [data-st-action="ask-close"]').first.click()
        page.wait_for_timeout(150)
        check(not page.evaluate("window.StudyLab.isHoldingScroll()") and page.locator(".ask-modal").count() == 0, f"[{tag}] AI 질문 모달 닫기 → hold 해제")

    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= w, f"[{tag}] 가로 넘침 없음 (scrollWidth={sw})")
    check(len(errs) == 0, f"[{tag}] 콘솔/페이지 오류 0건 — {errs}")
    ctx.close()

env = dict(os.environ)
if os.path.isdir(DEPS):
    env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
with sync_playwright() as p:
    if EXE:
        b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env)
    else:
        b = p.chromium.launch(args=["--no-sandbox"], env=env)
    run_viewport(b, env, 360, 800)
    run_viewport(b, env, 390, 844)
    b.close()
srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
if failed:
    print("FAILED:", failed)
print("screenshots:", OUT)
sys.exit(1 if failed else 0)
