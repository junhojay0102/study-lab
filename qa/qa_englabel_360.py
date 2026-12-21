#!/usr/bin/env python3
"""study-lab 🏷️ 포카 바인더 '영어' 라벨·카운터 QA (360×800)

검증 범위:
 - 포카 보상 카운터가 ENG_RETRO_1~6 까지 '영어'로 세고 국어·과학과 분리하는지:
   awardedQuestions = KR101~KR116 + ENG_RETRO_1~6 (22키) → 바인더 `국어·과학 16/62 · 영어 6개`
   (NOT `영어 보너스` · NOT `국어·과학 22/62`).
 - rewardCounts(): ENG_STREAK_* · ENG_RETRO_* → bonus, 나머지(SC/KR 등) → main.
 - 홈 진입 카드 요약도 `국어·과학 16/62 · 영어 6개`.
 - 기존 캐시 버스터/수정 보존: `sync.js?v=20261220-resume` · `poca.js?v=20261221-englabel`
   및 kr2 캐시 버스터 유지, `영어 보너스` 문자열이 화면·DOM 어디에도 없음.
 - 360px 가로 넘침 0 · 콘솔/페이지 오류 0.
 - 스크린샷 1장 저장.

실행(로컬):  QA_OUT=/workspace/downloads/study-lab-englabel-qa python3 qa/qa_englabel_360.py
실행(라이브): LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=/workspace/downloads/study-lab-englabel-qa python3 qa/qa_englabel_360.py
"""
import http.server, threading, functools, os, json, sys, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-englabel-shots")
os.makedirs(OUT, exist_ok=True)
PORT = int(os.environ.get("QA_PORT") or 8791)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
W, H = 360, 800

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")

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

# 22개 보상 키: 국어 16 + 영어(복습 RETRO) 6
AWARDED = {}
for i in range(1, 17):
    AWARDED[f"KR1{i:02d}"] = {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": i}
for i in range(1, 7):
    AWARDED[f"ENG_RETRO_{i}"] = {"member": "s2_hueningkai", "card": "s2_hueningkai", "season": "s2", "at": 100 + i}

SEED = {
    "v": 2,
    "pieces": {"beomgyu": 2, "s2_hueningkai": 3},
    "dup": {"beomgyu": 0},
    "special": {},
    "awardedQuestions": AWARDED,
    "completedCount": 0,
    "history": [],
}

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
    page.wait_for_timeout(400)

    # ── 1) 캐시 버스터 · 기존 수정 보존 ──
    srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
    check("poca.js?v=20261221-rollbackrev" in srcs, f"index.html: poca.js?v=20261221-rollbackrev 적용 — {[s for s in srcs if s.startswith('poca.js')]}")
    sync_src = [s for s in srcs if s.startswith("sync.js?v=")]
    check(len(sync_src) == 1 and not sync_src[0].endswith("20261220-resume"), f"index.html: sync.js 캐시 버스터 최신 유지 — {sync_src}")
    for s in ("style.css?v=20261221-exchangestay2", "study-korean.js?v=20261220-kr2", "gemini.js?v=20261220-kr2", "app.js?v=20261220-kr2", "study.js?v=20261221-resetsync"):
        check(any(x.endswith(s) for x in srcs) or s in page.content(), f"index.html: {s} 유지")
    poca_js = page.evaluate("fetch('poca.js').then(r => r.text())")
    check("/^(ENG_(STREAK|RETRO)_\\d+|HYP_100_)/" in poca_js and "영어 보너스" not in poca_js, "배포 poca.js: ENG_(STREAK|RETRO)·HYP_100_ 정규식 적용 · '영어 보너스' 문자열 제거")
    check("captureLayerScroll" in poca_js and "restoreLayerScroll" in poca_js, "배포 poca.js: imefix 스크롤 보존(0f81c1c) 유지")
    study_js = page.evaluate("fetch(document.querySelector('script[src^=\"study.js\"]').src).then(r => r.text())")
    check("kor-ask" in study_js and "self-check" in study_js, "배포 study.js: kr2 · hidewithkey · selfcheckhide 코드 유지")
    css = page.evaluate("fetch(document.querySelector('link[rel=\"stylesheet\"]').href).then(r => r.text())")
    check("--modal-bottom-clear" in css, "배포 style.css: 4b07ebb 모달 하단 여백(--modal-bottom-clear) 유지")

    # ── 2) 시드: KR101~KR116 + ENG_RETRO_1~6 (22키) ──
    page.evaluate("(s) => localStorage.setItem('study_lab_poca_v1', JSON.stringify(s))", SEED)
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(450)
    no_overflow(page, "홈(시드 후)")

    entry = page.locator(".poca-entry").inner_text().replace("\n", " / ")
    check("국어·과학 16/62 · 영어 6개" in entry, f"홈 진입 카드: 국어·과학 16/62 · 영어 6개 — {entry}")
    check("영어 보너스" not in page.content() and "영어 +" not in entry, "홈 화면: '영어 보너스' · '영어 +n' 표기 없음")

    # ── 3) rewardCounts() 경계 ──
    rc = page.evaluate("""(aq) => ({
        seeded: window.Poca.rewardCounts({ awardedQuestions: aq }),
        plusStreak: window.Poca.rewardCounts({ awardedQuestions: Object.assign({}, aq, { ENG_STREAK_7: {} }) }),
        plusOther: window.Poca.rewardCounts({ awardedQuestions: Object.assign({}, aq, { ENG_OTHER_1: {}, SC101: {} }) })
    })""", AWARDED)
    check(rc["seeded"] == {"main": 16, "bonus": 6, "total": 22}, f"rewardCounts(KR101~116 + ENG_RETRO_1~6) → main 16 · bonus 6 · total 22 — {rc['seeded']}")
    check(rc["plusStreak"] == {"main": 16, "bonus": 7, "total": 23}, f"rewardCounts(+ENG_STREAK_7) → bonus 7 — {rc['plusStreak']}")
    check(rc["plusOther"] == {"main": 18, "bonus": 6, "total": 24}, f"rewardCounts(+ENG_OTHER_1 +SC101) → ENG_OTHER_1·SC101 은 main — {rc['plusOther']}")

    # ── 4) 바인더 카운터 ──
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(200)
    bh = page.locator(".poca-binder").inner_text()
    norm = lambda s: " ".join(s.split())
    pr_main = norm(page.locator(".pr-main").inner_text())
    pr_bonus = norm(page.locator(".pr-bonus").inner_text())
    check(page.locator(".pr-main").count() == 1 and pr_main == "보상 문항 국어·과학 16/62", f"바인더 .pr-main: '{pr_main}'")
    check(page.locator(".pr-bonus").count() == 1 and pr_bonus == "영어 6개", f"바인더 .pr-bonus: '{pr_bonus}'")
    check(norm(page.locator(".pr-bonus b").inner_text()) == "6개", f"바인더 .pr-bonus b: '{norm(page.locator('.pr-bonus b').inner_text())}'")
    check("국어·과학 16/62" in bh and "영어 6개" in bh, "바인더 보상 문항: 국어·과학 16/62 · 영어 6개")
    check("국어·과학 22" not in bh and "영어 보너스" not in bh and "영어 보너스" not in page.content(), "바인더: '국어·과학 22' · '영어 보너스' 없음")
    no_overflow(page, "바인더")
    bw = page.evaluate("(() => { const m = document.querySelector('.poca-binder'); return {sw: m.scrollWidth, cw: m.clientWidth}; })()")
    check(bw["sw"] <= bw["cw"] + 1, f"바인더 모달 가로 넘침 없음 (scrollWidth={bw['sw']} <= clientWidth={bw['cw']})")

    shot_path = os.path.join(OUT, "study-lab-englabel-binder-360.png")
    page.screenshot(path=shot_path, full_page=False)
    print("SHOT", shot_path)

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
