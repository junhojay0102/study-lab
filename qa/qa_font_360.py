#!/usr/bin/env python3
"""study-lab Noto Sans KR 셀프 호스팅 폰트 QA (360px 모바일, 외부 CDN 차단)
- 공신폰처럼 외부 CDN(fonts.googleapis.com, cdn.jsdelivr.net 등)이 막힌 환경을 흉내 내어
  로컬 요청 외에는 전부 abort → 로컬 fonts/NotoSansKR-Variable.woff2만으로 렌더링되는지 확인
- document.fonts(loaded, weight 100 900), document.fonts.check(400/700/900),
  body font-family 최상단 'Noto Sans KR', 콘솔/페이지/네트워크 오류 0건, 360px 가로 넘침 0건
- 실행: QA_OUT=downloads/study-lab-qa CHROME_PATH=... python3 qa/qa_font_360.py
"""
import http.server, threading, functools, os, json
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-study-shots"), "home-notosans-360.png")
PORT = int(os.environ.get("QA_PORT") or 8771)
EXE = os.environ.get("CHROME_PATH") or None
os.makedirs(os.path.dirname(OUT), exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    def log_message(self, *a): pass
srv = Q(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}/"

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"]) if EXE else p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs, blocked, local_reqs, failed_reqs = [], [], [], []
    def route(r):
        url = r.request.url
        if url.startswith(BASE) or url.startswith("data:") or url.startswith("blob:"):
            r.continue_()
        else:
            blocked.append(url)
            r.abort()
    page.route("**/*", route)
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.on("requestfailed", lambda r: failed_reqs.append((r.url, r.failure)))
    page.on("response", lambda r: local_reqs.append((r.url.replace(BASE, ""), r.status)) if r.url.startswith(BASE) else None)

    page.goto(BASE, wait_until="networkidle")
    page.evaluate("document.fonts.ready.then(()=>true)")
    page.wait_for_timeout(400)

    faces = page.evaluate("""() => Array.from(document.fonts).map(f => ({family:f.family, weight:f.weight, style:f.style, status:f.status, display:f.display}))""")
    checks = page.evaluate("""() => ({
        check400: document.fonts.check('400 16px "Noto Sans KR"', '공부'),
        check700: document.fonts.check('700 16px "Noto Sans KR"', '공부'),
        check900: document.fonts.check('900 16px "Noto Sans KR"', '공부'),
        bodyFF: getComputedStyle(document.body).fontFamily,
        scrollWidth: document.documentElement.scrollWidth
    })""")
    print("FONT FACES:", json.dumps(faces, ensure_ascii=False))
    print("EVAL:", json.dumps(checks, ensure_ascii=False))
    print("LOCAL REQS:", local_reqs)
    print("BLOCKED EXTERNAL:", blocked)
    print("FAILED REQS:", failed_reqs)
    print("ERRORS:", errs)

    check(len(faces) == 1 and faces[0]["family"].strip("'\"") == "Noto Sans KR", "document.fonts: Noto Sans KR 1개 선언")
    check(bool(faces) and faces[0]["status"] == "loaded", "document.fonts: 폰트 상태 loaded")
    check(bool(faces) and faces[0]["weight"] == "100 900", f"document.fonts: 가변 weight 범위 100-900 ({faces[0]['weight'] if faces else None})")
    check(checks["check400"] and checks["check700"] and checks["check900"], "document.fonts.check: 400/700/900 모두 사용 가능")
    check(checks["bodyFF"].replace('"', "'").startswith("'Noto Sans KR'"), f"body font-family 최상단 Noto Sans KR ({checks['bodyFF']})")
    check(any(u == "fonts/NotoSansKR-Variable.woff2" and s == 200 for u, s in local_reqs), "로컬 fonts/NotoSansKR-Variable.woff2 HTTP 200 로드")
    check(not blocked, f"외부 CDN 요청 없음 (차단 {len(blocked)}건)")
    check(not failed_reqs, f"실패한 요청 없음 ({len(failed_reqs)}건)")
    check(not errs, f"콘솔/페이지 오류 없음 ({len(errs)}건)")
    check(checks["scrollWidth"] <= 360, f"가로 넘침 없음 (scrollWidth={checks['scrollWidth']})")
    check(page.locator(".subject-card").count() == 4, "홈: 공부 카드 4개 표시")

    page.screenshot(path=OUT, full_page=True)
    print("SCREENSHOT:", OUT, os.path.getsize(OUT))
    b.close()

print(f"\n==== SUMMARY ====\nPASS {len(passed)} / FAIL {len(failed)}")
if failed:
    print("FAILED:", failed)
    raise SystemExit(1)
