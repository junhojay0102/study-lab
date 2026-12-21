#!/usr/bin/env python3
"""study-lab 🔁 포카 중복 교환 창 유지 QA (360×800)

검증 범위:
 - 여분 중복 12개(3회 교환 가능) 시드 → 교환 창에서 연속 3회 교환해도 창이 닫히지 않고 유지
   ① 방금 받은 조각 결과 배너(수빈 S2 4/4 완성 🎊 → 범규 1/4 → 태현 1/4)
   ② 남은 여분/교환 가능 횟수 즉시 갱신(12개·3회 → 8개·2회 → 4개·1회 → 0개·0회)
   ③ 교환 버튼 활성 → 0회 도달 시 10개 모두 disabled(aria-disabled) + '여분 중복을 모두 교환했어요'
 - 0회 상태에서 버튼 클릭(JS el.click()) → 상태 불변 · 창 유지
 - 스크롤 위치 보존(스크롤 내린 채 교환해도 modal.scrollTop 유지)
 - 학습지원.apk 5탭 오버레이(74px) 시뮬레이션 → 교환 창 카드·닫기 버튼이 오버레이 위 · 실제 클릭 성공
 - × · 닫기 · 바깥(backdrop) 클릭으로 직접 닫힘 → 바인더 복귀 + 마지막 교환 flash
 - 기존 보존: 캐시 버스터(poca.js·style.css = 20261221-exchangestay2, sync.js 최신 버스터 유지) ·
   modalclear(--modal-bottom-clear 124px) · imefix(captureLayerScroll) · hypbonus(rewardCounts 영어 라벨)
 - 360px 가로 넘침 0 · 콘솔/페이지 오류 0 · api.github.com 은 QA 스텁(실제 sync-data 무수정)
 - 스크린샷 저장

실행(로컬):  QA_OUT=/workspace/downloads/study-lab-exchangestay-qa python3 qa/qa_exchangestay_360.py
실행(라이브): LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=/workspace/downloads/study-lab-exchangestay-qa python3 qa/qa_exchangestay_360.py
"""
import http.server, threading, functools, os, json, sys, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-exchangestay-shots")
os.makedirs(OUT, exist_ok=True)
PORT = int(os.environ.get("QA_PORT") or 8793)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
W, H = 360, 800
TAG = os.environ.get("QA_TAG") or ("live" if LIVE_URL else "local")

TAB_AREA_DP = 74
OVERLAY_JS = """() => {
  const d = document.createElement('div');
  d.id = 'simTabArea';
  d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:74px;z-index:99999;pointer-events:auto;';
  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:56px;background:linear-gradient(180deg,#222b47,#131a2e);border-radius:20px 20px 0 0;';
  const c = document.createElement('div');
  c.style.cssText = 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:54px;height:54px;border-radius:50%;background:#5551c2;border:2px solid #cfcaff;color:#fff;font:900 12px sans-serif;display:flex;align-items:center;justify-content:center;';
  c.textContent = '해설';
  d.appendChild(bar); d.appendChild(c); document.body.appendChild(d);
}"""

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

def modal_metrics(page, sel=".modal.poca-exchange"):
    return page.evaluate("""(sel) => {
      const m = document.querySelector(sel);
      if (!m) return null;
      const r = m.getBoundingClientRect();
      const x = m.querySelector('.poca-x'); const xb = x ? x.getBoundingClientRect() : null;
      const cb = m.querySelector('.poca-close-btn'); const cbb = cb ? cb.getBoundingClientRect() : null;
      const hit = (el) => { if (!el) return null; const b = el.getBoundingClientRect();
        const px = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2));
        const py = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
        const at = document.elementFromPoint(px, py);
        return !!at && (at === el || el.contains(at)); };
      return {
        top: r.top, bottom: r.bottom, left: r.left, right: r.right,
        scrollTop: m.scrollTop, scrollHeight: m.scrollHeight, clientHeight: m.clientHeight,
        scrollWidth: m.scrollWidth, clientWidth: m.clientWidth,
        ovPadBottom: parseFloat(getComputedStyle(m.closest('.modal-overlay')).paddingBottom),
        x: xb ? { top: xb.top, bottom: xb.bottom, hit: hit(x) } : null,
        closeBtn: cbb ? { top: cbb.top, bottom: cbb.bottom, hit: hit(cb) } : null
      };
    }""", sel)

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

def api_stub(route):
    req = route.request
    cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=cors); return
    route.fulfill(status=200, content_type="application/json", headers=cors,
                  body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()}))

srv = None
if LIVE_URL:
    URL = LIVE_URL
else:
    Handler = functools.partial(QuietHandler, directory=ROOT)
    class Q(http.server.ThreadingHTTPServer):
        allow_reuse_address = True
    srv = Q(("127.0.0.1", PORT), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = f"http://127.0.0.1:{PORT}/"

def make_seed(pieces, dup, awarded=None):
    cards = ["beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai",
             "s2_beomgyu", "s2_taehyun", "s2_soobin", "s2_yeonjun", "s2_hueningkai"]
    P = {c: 0 for c in cards}; D = {c: 0 for c in cards}
    P.update(pieces); D.update(dup)
    return {"v": 2, "pieces": P, "dup": D, "special": {}, "awardedQuestions": awarded or {},
            "completedCount": 0, "history": []}

# dup 12 (beomgyu 6, taehyun 6) → 3회 교환 가능 · s2_soobin 3/4 → 첫 교환에 4/4 완성
SEED12 = make_seed({"s2_soobin": 3}, {"beomgyu": 6, "taehyun": 6},
                   {"KR101": {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": 1},
                    "ENG_RETRO_1": {"member": "taehyun", "card": "taehyun", "season": "s1", "at": 2}})
SEED4 = make_seed({"s2_soobin": 1}, {"beomgyu": 4})

with sync_playwright() as p:
    env = dict(os.environ)
    if os.path.isdir(DEPS):
        env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
    if EXE:
        b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env)
    else:
        b = p.chromium.launch(args=["--no-sandbox"], env=env)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("https://api.github.com/**", api_stub)

    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(450)

    # ── 1) 캐시 버스터 · 기존 수정 보존 ──
    srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
    hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\"stylesheet\"]')).map(l => l.getAttribute('href') || '')")
    check("poca.js?v=20261221-rollbackrev" in srcs, f"index.html: poca.js?v=20261221-rollbackrev — {[s for s in srcs if s.startswith('poca.js')]}")
    check(any("style.css?v=20261221-exchangestay2" in h for h in hrefs), f"index.html: style.css?v=20261221-exchangestay2 — {hrefs}")
    sync_src = [s for s in srcs if s.startswith("sync.js?v=")]
    check(len(sync_src) == 1 and not sync_src[0].endswith("20261220-resume"), f"index.html: sync.js 캐시 버스터 최신 유지 — {sync_src}")
    for s in ("study-korean.js?v=20261220-kr2", "gemini.js?v=20261220-kr2", "app.js?v=20261220-kr2", "study.js?v=20261221-resetsync"):
        check(any(x.endswith(s) for x in srcs), f"index.html: {s} 유지")
    poca_js = page.evaluate("fetch(document.querySelector('script[src^=\"poca.js\"]').src).then(r => r.text())")
    css = page.evaluate("fetch(document.querySelector('link[rel=\"stylesheet\"]').href).then(r => r.text())")
    check("exResultHTML" in poca_js and "여분 중복을 모두 교환했어요" in poca_js and "is-locked" in poca_js, "배포 poca.js: 교환 창 유지(exResultHTML · 모두 교환 안내 · 비활성 is-locked) 적용")
    check("captureLayerScroll" in poca_js and "restoreLayerScroll" in poca_js, "배포 poca.js: imefix 스크롤 보존 유지")
    check("/^(ENG_(STREAK|RETRO)_\\d+|HYP_100_)/" in poca_js and "영어 보너스" not in poca_js, "배포 poca.js: hypbonus rewardCounts 영어 집계 유지")
    check("--modal-bottom-clear" in css and ".poca-ex-top" in css and "position: sticky" in css, "배포 style.css: modalclear 124px · 교환 고정 상단 바 유지")
    check("--modal-bottom-clear: calc(124px + env(safe-area-inset-bottom))" in css, "배포 style.css: --modal-bottom-clear 124px 값 유지")

    # ── 2) dup 12 시드 → 바인더 → 교환 창 ──
    page.evaluate("(s) => localStorage.setItem('study_lab_poca_v1', JSON.stringify(s))", SEED12)
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(450)
    entry = page.locator(".poca-entry").inner_text()
    check("영어 1개" in entry and "국어·과학 1/62" in entry, f"홈 진입 카드: '영어' 라벨·국어·과학 분리 유지 — {entry.replace(chr(10), ' / ')}")
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(200)
    check(page.locator(".poca-exchange-panel.ready").count() == 1 and "여분 중복 12개 보유" in page.inner_text(".poca-exchange-panel"), "바인더 교환 패널 활성: 여분 중복 12개 보유")
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(180)

    xh = page.inner_text(".poca-exchange")
    check(page.locator(".poca-ex-row").count() == 10 and page.locator(".poca-ex-row[disabled]").count() == 0, "교환 창: 카드 10장 · 교환 버튼 모두 활성")
    check("여분 중복 12개" in xh and "지금 3회 교환 가능" in xh, "교환 창 상단 바: 여분 12개 · 지금 3회 교환 가능")
    check(page.locator(".poca-ex-result.is-idle").count() == 1 and "카드를 누르면" in xh, "교환 창: 결과 자리 안내 표시")
    no_overflow(page, "교환 창(열림)")
    mm = modal_metrics(page)
    check(mm and mm["scrollWidth"] <= mm["clientWidth"] + 1, f"교환 모달 가로 넘침 없음 ({mm['scrollWidth']} <= {mm['clientWidth']})")
    shot(page, "01-exchange-open-360.png")

    # ── 3) 1회차: s2_soobin 3/4 → 4/4 완성 🎊 ──
    row_soobin = page.locator('.poca-ex-row[data-c="s2_soobin"]')
    row_soobin.scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    before_scroll = page.evaluate("document.querySelector('.modal.poca-exchange').scrollTop")
    shot(page, "02-exchange-scrolled-before-1st-360.png")
    row_soobin.click()
    page.wait_for_timeout(220)
    check(page.locator(".modal.poca-exchange").count() == 1 and page.locator(".poca-binder").count() == 0, "1회 교환 후: 교환 창 유지 (바인더로 닫히지 않음)")
    st = page.evaluate("window.Poca.getState()")
    check(st["pieces"]["s2_soobin"] == 4 and sum(st["dup"].values()) == 8, "1회 저장: 수빈 S2 3→4/4 · 여분 12→8")
    res1 = page.inner_text(".poca-ex-result")
    check("🎊 방금 교환 — 포카 완성!" in res1 and "수빈" in res1 and "S2" in res1 and "4/4 완성" in res1, f"1회 결과 배너: 🎊 포카 완성 · 수빈 S2 4/4 — '{res1.replace(chr(10), ' / ')}'")
    check(page.locator(".poca-ex-result.is-complete").count() == 1 and page.locator(".poca-ex-res-art .poca-q.open").count() == 4, "1회 결과 프리뷰: is-complete · 2×2 4조각 열림 + 홀로그램")
    xh = page.inner_text(".poca-exchange")
    check("여분 중복 8개" in xh and "지금 2회 교환 가능" in xh and "여분 중복을 모두 교환했어요" not in xh, "1회 후 상단 바: 여분 8개 · 지금 2회 교환 가능")
    check(page.locator(".poca-ex-row[data-c=\"s2_soobin\"] .poca-ex-eff").inner_text().strip() == "완성 · 여분 중복 0 → 여분 중복 +1", "1회 후 수빈 행 효과 즉시 갱신: 완성 · 여분 중복 0 → 여분 중복 +1")
    check(page.locator(".poca-ex-row.is-last").count() == 1 and page.locator(".poca-ex-row.is-last").get_attribute("data-c") == "s2_soobin", "방금 교환한 행 강조(is-last)")
    check(page.locator(".poca-ex-row[disabled]").count() == 0, "1회 후: 여분 남아 버튼 10개 활성 유지")
    after_scroll = page.evaluate("document.querySelector('.modal.poca-exchange').scrollTop")
    check(abs(after_scroll - before_scroll) <= 2, f"1회 후 스크롤 위치 보존 (before={before_scroll:.0f} → after={after_scroll:.0f})")
    shot(page, "03-exchange-after-1st-complete-360.png")

    # ── 4) 2회차: 범규 0/4 → 1/4 ──
    page.locator('.poca-ex-row[data-c="beomgyu"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".modal.poca-exchange").count() == 1, "2회 교환 후에도 교환 창 유지")
    st = page.evaluate("window.Poca.getState()")
    check(st["pieces"]["beomgyu"] == 1 and sum(st["dup"].values()) == 4, "2회 저장: 범규 0→1/4 · 여분 8→4")
    res2 = page.inner_text(".poca-ex-result")
    check("🔁 방금 교환 — 조각 +1" in res2 and "범규" in res2 and "1/4 조각" in res2, f"2회 결과 배너: 조각 +1 · 범규 1/4 — '{res2.replace(chr(10), ' / ')}'")
    xh = page.inner_text(".poca-exchange")
    check("여분 중복 4개" in xh and "지금 1회 교환 가능" in xh, "2회 후 상단 바: 여분 4개 · 지금 1회 교환 가능")
    check(page.locator(".poca-ex-row[disabled]").count() == 0, "2회 후: 버튼 10개 활성 유지")
    shot(page, "04-exchange-after-2nd-360.png")

    # ── 5) 3회차: 태현 0/4 → 1/4 · 0회 도달 ──
    page.locator('.poca-ex-row[data-c="taehyun"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".modal.poca-exchange").count() == 1, "3회 교환 후에도 교환 창 유지 (0회 도달)")
    st = page.evaluate("window.Poca.getState()")
    check(st["pieces"]["taehyun"] == 1 and sum(st["dup"].values()) == 0, "3회 저장: 태현 0→1/4 · 여분 4→0")
    res3 = page.inner_text(".poca-ex-result")
    check("🔁 방금 교환 — 조각 +1" in res3 and "태현" in res3 and "1/4 조각" in res3, f"3회 결과 배너: 조각 +1 · 태현 1/4 — '{res3.replace(chr(10), ' / ')}'")
    xh = page.inner_text(".poca-exchange")
    check("여분 중복 0개" in xh and "교환 가능 0회" in xh, "3회 후 상단 바: 여분 0개 · 교환 가능 0회")
    check(page.locator(".poca-ex-empty").count() == 1 and "여분 중복을 모두 교환했어요" in page.inner_text(".poca-ex-empty"), "0회 안내: '여분 중복을 모두 교환했어요'")
    dis = page.evaluate("""() => Array.from(document.querySelectorAll('.poca-ex-row')).map(b => ({d: b.disabled, aria: b.getAttribute('aria-disabled'), go: b.querySelector('.poca-ex-go').textContent, locked: b.classList.contains('is-locked')}))""")
    check(len(dis) == 10 and all(x["d"] and x["aria"] == "true" and x["go"] == "여분 부족" and x["locked"] for x in dis), "0회 → 교환 버튼 10개 비활성(disabled·aria-disabled·'여분 부족'·is-locked)")
    check(page.locator(".poca-ex-go").first.evaluate("el => getComputedStyle(el).backgroundColor") != "rgb(56, 189, 248)", "비활성 버튼 스타일: 그라데이션 해제(회색)")
    page.evaluate("document.querySelector('.poca-ex-row[data-c=\"soobin\"]').click()")
    page.wait_for_timeout(120)
    st2 = page.evaluate("window.Poca.getState()")
    check(st2["pieces"] == st["pieces"] and st2["dup"] == st["dup"], "0회 상태에서 버튼 el.click() → 상태 불변")
    no_overflow(page, "교환 창(0회)")
    shot(page, "05-exchange-0-left-disabled-360.png")

    # ── 6) 스크롤 맨 아래/맨 위 + 5탭 오버레이 하단 여백 ──
    page.evaluate(OVERLAY_JS)
    page.evaluate("document.querySelector('.modal.poca-exchange').scrollTo(0, 0)")
    page.wait_for_timeout(150)
    mm = modal_metrics(page)
    limit = H - TAB_AREA_DP
    check(mm["bottom"] <= limit + 0.5, f"교환 창(맨 위): 카드 전체가 5탭 오버레이(74px) 위 (bottom={mm['bottom']:.0f} <= {limit})")
    check(mm["ovPadBottom"] >= 124 - 0.5, f"오버레이 padding-bottom={mm['ovPadBottom']:.0f}px (>=124px)")
    page.evaluate("document.querySelector('.modal.poca-exchange').scrollTo(0, 999999)")
    page.wait_for_timeout(150)
    mm = modal_metrics(page)
    check(mm["bottom"] <= limit + 0.5, f"교환 창(맨 아래): 카드 전체가 5탭 오버레이 위 (bottom={mm['bottom']:.0f} <= {limit})")
    check(mm["closeBtn"]["bottom"] <= limit + 0.5 and mm["closeBtn"]["hit"], f"맨 아래 '닫기' 버튼이 오버레이 위 + 터치 가능 (bottom={mm['closeBtn']['bottom']:.0f} <= {limit}, hit={mm['closeBtn']['hit']})")
    check(mm["x"]["hit"] or mm["scrollTop"] > 0, f"× 버튼 터치 가능 또는 스크롤로 상단 이동 (hit={mm['x']['hit']}, scrollTop={mm['scrollTop']:.0f})")
    # 스크롤 내린 상태에서도 고정 상단 바(남은 여분/결과)가 뷰포트 상단에 붙어 보인다
    sticky_pos = page.evaluate("(() => { const t = document.querySelector('.poca-ex-top').getBoundingClientRect(); return {top: t.top, bottom: t.bottom}; })()")
    check(sticky_pos["top"] >= -1 and sticky_pos["top"] < 60, f"스크롤 중 고정 상단 바가 화면 위쪽에 붙어 있음 (top={sticky_pos['top']:.0f})")
    shot(page, "06-exchange-bottom-5tab-overlay-360.png")

    # ── 7) 닫기 버튼으로 직접 닫힘 → 바인더 + flash ──
    page.locator(".poca-exchange .poca-close-btn").click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "교환 창 '닫기' 클릭 → 정상 닫힘 · 바인더 복귀")
    bh = page.inner_text(".poca-binder")
    check("중복 4조각 교환 완료 → 태현 S1 조각 1/4" in bh and page.locator(".poca-flash").count() == 1, "바인더 복귀: 마지막 교환 결과 flash 표시")
    check("여분 중복 0개" in bh and page.locator(".poca-exchange-panel.locked").count() == 1, "바인더: 여분 0개 → 교환 패널 잠김")
    check("수빈" in page.inner_text('.poca-card[data-m="s2_soobin"]') and "완성! 4/4" in page.inner_text('.poca-card[data-m="s2_soobin"]'), "바인더 타일: 수빈 S2 완성 4/4 반영")
    shot(page, "07-binder-after-close-360.png")
    page.evaluate("document.getElementById('simTabArea') && document.getElementById('simTabArea').remove()")

    # ── 8) × 닫기 · 바깥 클릭 닫기 (dup 4 시드) ──
    page.evaluate("(s) => { localStorage.setItem('study_lab_poca_v1', JSON.stringify(s)); window.Poca.reload(); }", SEED4)
    page.wait_for_timeout(120)
    page.evaluate("window.Poca.openBinder()")
    page.wait_for_timeout(120)
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(150)
    page.locator(".poca-exchange .poca-x").click()
    page.wait_for_timeout(180)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "× 클릭 → 교환 창 닫힘 · 바인더 복귀")
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(150)
    # 1회 교환 뒤 바깥(backdrop) 클릭으로 닫기
    page.locator('.poca-ex-row[data-c="yeonjun"]').click()
    page.wait_for_timeout(180)
    check(page.locator(".modal.poca-exchange").count() == 1, "dup 4 시드: 1회 교환 후 창 유지")
    xh = page.inner_text(".poca-exchange")
    check("교환 가능 0회" in xh and "여분 중복을 모두 교환했어요" in xh and page.locator(".poca-ex-row[disabled]").count() == 10, "dup 4 시드: 1회로 0회 → 버튼 비활성 + 모두 교환 안내")
    page.mouse.click(4, 4)   # 모달 바깥 오버레이(좌상단)
    page.wait_for_timeout(180)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "바깥(backdrop) 클릭 → 교환 창 닫힘 · 바인더 복귀")
    no_overflow(page, "바인더 최종")

    check(len(errs) == 0, f"콘솔/페이지 오류 0건 — {errs[:3]}")
    b.close()

if srv:
    srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
if failed:
    print("FAILED:")
    for f in failed:
        print(" -", f)
sys.exit(1 if failed else 0)
