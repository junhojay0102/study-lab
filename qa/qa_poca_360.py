#!/usr/bin/env python3
"""study-lab 🃏 포카 조각 뽑기 · 포카 바인더 360px QA
- 홈 포카 진입 카드 → 빈 바인더(도감 5카드·20잠금·등급·확률)
- 과학 첫 정답 → 조각 팝업(1/4) · 같은 문제 다시 풀기 재지급 없음
- 4조각 완성(축하 배지·completedCount) · 5조각 이월(완성 ×1 · 다음 1/4)
- 완성 카드 탭 → 확대 모달 + 홀로그램 / 미완성 카드 탭 → 토스트
- SR·SSR 완성 홀로그램·반짝임(휴닝카이 SSR) · 라이트/다크 · 360px 가로 넘침 0건
- 실행: QA_OUT=... CHROME_PATH=... python3 qa/qa_poca_360.py
"""
import http.server, threading, functools, os, json
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-poca-shots")
PORT = int(os.environ.get("QA_PORT") or 8767)
EXE = os.environ.get("CHROME_PATH") or None
os.makedirs(OUT, exist_ok=True)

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

def shot(page, name, full=True):
    page.screenshot(path=os.path.join(OUT, name), full_page=full)

def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= 360, f"{label}: 가로 넘침 없음 (scrollWidth={sw})")

def poca_state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('study_lab_poca_v1') || 'null')")

def close_poca(page):
    if page.locator("#poca-root [data-poca-action]").count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(140)

def force_rand(page, value):
    page.evaluate(f"window.__origRand = window.__origRand || Math.random; Math.random = function(){{ return {value}; }};")

def restore_rand(page):
    page.evaluate("if (window.__origRand) Math.random = window.__origRand;")

def sci_answer(page, code):
    return page.evaluate(f"(window.SCIENCE_STUDY.questions.find(function(q){{return q.code==='{code}';}})||{{}}).answer")

def answer_sci(page, code):
    a = sci_answer(page, code)
    page.locator(f'.q-item[data-code="{code}"] .opt[data-i="{a}"]').click()
    page.wait_for_timeout(200)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"]) if EXE else p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(300)

    # 1) 홈: 한 줄 제목 + 포카 진입 카드 + 빈 바인더
    h1 = page.locator(".hero h1")
    check(h1.count() == 1 and "국어·과학 학습실" in h1.inner_text().replace("\n", " "), "홈 제목 '국어·과학 학습실'")
    bb = h1.bounding_box()
    check(bb and bb["height"] < 48, f"홈 제목 한 줄 표시 (h={bb['height']:.0f}px)")
    check(page.locator(".poca-entry").count() == 1 and "포카 바인더" in page.inner_text(".poca-entry"), "홈: 포카 바인더 진입 카드")
    check("완성 0장" in page.inner_text(".poca-entry") and "보상 문항 0/46" in page.inner_text(".poca-entry"), "홈: 빈 상태 요약(완성 0장 · 0/46)")
    check("뒤로 가기를 누르면 이 화면으로 돌아와요" not in page.inner_text("body"), "홈: '뒤로 가기' 안내 문구 없음")
    no_overflow(page, "홈")
    shot(page, "p01-home-360.png")

    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    check(page.locator(".poca-card").count() == 5, "빈 바인더: 카드 5개")
    check(page.locator(".poca-q.locked").count() == 20, "빈 바인더: 잠금 조각 20개")
    bh = page.inner_text(".poca-binder")
    for word in ("범규", "태현", "수빈", "연준", "휴닝카이", "N+", "SSR", "40%", "25%", "20%", "10%", "5%", "0/4 조각"):
        check(word in bh, f"빈 바인더: '{word}' 표시")
    check(page.locator(".poca-holo").count() == 0, "빈 바인더: 완성 카드 없음(홀로그램 0)")
    no_overflow(page, "빈 바인더")
    shot(page, "p02-binder-empty-360.png", full=False)
    close_poca(page)
    check(page.locator(".poca-binder").count() == 0, "바인더 닫기")

    # 2) 과학 첫 정답 → 조각 팝업
    page.locator('[data-study-open="science"]').click()
    page.wait_for_selector(".concept-card")
    check(page.locator(".poca-head-btn").count() == 1, "과학 화면 상단: 포카 도감 버튼")
    no_overflow(page, "과학 화면(도감 버튼 포함)")
    force_rand(page, 0.1)
    answer_sci(page, "SC101")
    restore_rand(page)
    check(page.locator(".poca-award").count() == 1, "SC101 첫 정답 → 조각 팝업")
    at = page.inner_text(".poca-award")
    check("새 포카 조각" in at and "범규" in at and "1/4 조각" in at, "팝업: 새 포카 조각 · 범규 · 1/4 조각")
    check(page.locator(".poca-award .poca-q.open").count() == 1 and page.locator(".poca-award .poca-q.fresh").count() == 1 and page.locator(".poca-award .poca-q.locked").count() == 3, "팝업 2×2 타일: 새 조각 1개 강조 + 잠금 3")
    no_overflow(page, "조각 팝업")
    shot(page, "p03-award-1of4-360.png", full=False)
    page.locator('.poca-award [data-poca-action="binder-from-award"]').click()
    page.wait_for_timeout(150)
    check(page.locator(".poca-binder").count() == 1 and "1/4 조각" in page.inner_text(".poca-binder"), "팝업 → 도감 보기: 바인더에 1/4 반영")
    close_poca(page)
    st = poca_state(page)
    check(st and st["pieces"]["beomgyu"] == 1 and "SC101" in st["awardedQuestions"] and st["completedCount"] == 0, "저장: pieces.beomgyu=1 · awardedQuestions.SC101 · completedCount 0")

    # 3) 같은 문제 다시 풀기 → 재지급 없음
    page.locator('.q-item[data-code="SC101"] [data-st-action="sci-reset"]').click()
    page.wait_for_timeout(150)
    force_rand(page, 0.1)
    answer_sci(page, "SC101")
    restore_rand(page)
    check(page.locator(".poca-award").count() == 0, "SC101 재풀이 → 팝업 없음(재지급 차단)")
    st = poca_state(page)
    check(st["pieces"]["beomgyu"] == 1 and len(st["awardedQuestions"]) == 1, "SC101 재풀이 → 조각 1개 유지")

    # 4) 3조각 더 → 4조각 완성
    force_rand(page, 0.1)
    answer_sci(page, "SC102"); close_poca(page)
    answer_sci(page, "SC103"); close_poca(page)
    answer_sci(page, "SC104")
    restore_rand(page)
    check(page.locator(".poca-award.is-complete").count() == 1, "SC104: 4조각 완성 팝업")
    at = page.inner_text(".poca-award")
    check("포카 완성" in at and "완성! ×1" in at and "4조각을 모아" in at, "완성 팝업: 축하 배지 + 완성! ×1")
    check(page.locator(".poca-award .poca-q.open").count() == 4 and page.locator(".poca-award .poca-holo").count() == 1, "완성 팝업: 2×2 다 열림 + 홀로그램")
    shot(page, "p04-award-complete-360.png", full=False)
    close_poca(page)
    st = poca_state(page)
    check(st["pieces"]["beomgyu"] == 4 and st["completedCount"] == 1, "저장: 범규 4조각 · completedCount 1")

    # 5) 5번째 조각 → 다음 장 1/4 이월
    force_rand(page, 0.1)
    answer_sci(page, "SC105")
    restore_rand(page)
    at = page.inner_text(".poca-award")
    check("새 포카 조각" in at and "1/4 조각" in at and "완성 카드 ×1" in at, "5번째 조각: 완성 카드 ×1 · 다음 장 1/4")
    close_poca(page)
    st = poca_state(page)
    check(st["pieces"]["beomgyu"] == 5 and st["completedCount"] == 1, "저장: 범규 5조각 · completedCount 1 유지")

    # 6) 바인더: 완성 카드 홀로그램 · 확대 모달 · 미완성 탭
    page.locator(".poca-head-btn").click()
    page.wait_for_selector(".poca-binder")
    check("완성! ×1 · 다음 1/4" in page.inner_text(".poca-binder"), "바인더: 완성! ×1 · 다음 1/4 진행도")
    check(page.locator(".poca-card.g-n.complete").count() == 1 and page.locator(".poca-card.g-n.complete .poca-holo").count() == 1, "완성 카드(범규 N): 홀로그램")
    check(page.locator(".poca-card.complete").count() == 1 and page.locator(".poca-q.locked").count() == 19, "바인더: 완성 1장 · 잠금 19타일")
    no_overflow(page, "바인더(1장 완성)")
    shot(page, "p05-binder-1complete-360.png", full=False)
    page.locator('.poca-card[data-m="beomgyu"]').click()
    page.wait_for_selector(".poca-zoom")
    check(page.locator(".poca-zoom .poca-holo").count() == 1 and "홀로그램" in page.inner_text(".poca-zoom"), "완성 카드 탭 → 확대 모달 + 홀로그램")
    shot(page, "p06-zoom-holo-360.png", full=False)
    page.locator('.poca-zoom [data-poca-action="close"]').first.click()
    page.wait_for_timeout(120)
    check(page.locator(".poca-zoom").count() == 0 and page.locator(".poca-binder").count() == 1, "확대 모달 닫기 → 바인더 유지")
    page.locator('.poca-card[data-m="taehyun"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".poca-zoom").count() == 0 and "태현" in page.inner_text("#toast"), "미완성 카드 탭 → 확대 대신 진행 안내 토스트")
    close_poca(page)

    # 7) SR·SSR 완성 홀로그램 + 다크 테마
    page.evaluate("""() => {
      for (let i = 0; i < 4; i++) { Poca.award('QA-SR-' + i, { rand: 0.9 }); Poca.award('QA-SSR-' + i, { rand: 0.97 }); }
    }""")
    page.locator(".poca-head-btn").click()
    page.wait_for_selector(".poca-binder")
    check(page.locator(".poca-card.g-sr.complete").count() == 1 and page.locator(".poca-card.g-ssr.complete").count() == 1, "SR(연준)·SSR(휴닝카이) 완성 카드")
    check(page.locator(".poca-card.g-sr.complete .poca-spark").count() >= 3 and page.locator(".poca-card.g-ssr.complete .poca-spark").count() >= 3, "SR·SSR 완성: 반짝임(spark) 요소")
    shot(page, "p07-binder-sr-ssr-360.png", full=False)
    page.locator('.poca-card[data-m="hueningkai"]').click()
    page.wait_for_selector(".poca-zoom")
    check("SSR" in page.inner_text(".poca-zoom") and "5%" in page.inner_text(".poca-zoom") and page.locator(".poca-zoom.g-ssr .poca-holo").count() >= 1, "SSR 확대 모달: 등급·확률·홀로그램")
    shot(page, "p08-zoom-ssr-360.png", full=False)
    page.locator('.poca-zoom [data-poca-action="close"]').first.click()
    page.wait_for_timeout(120)

    page.evaluate("document.documentElement.setAttribute('data-theme','dark')")
    page.wait_for_timeout(150)
    check(page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(19, 21, 26)", "다크 테마: 바인더 배경")
    shot(page, "p09-binder-dark-360.png", full=False)
    close_poca(page)
    page.evaluate("document.documentElement.setAttribute('data-theme','light')")
    page.wait_for_timeout(120)

    # 8) 새로고침 후 유지 + 도감 버튼 뱃지
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(300)
    check("완성 3장" in page.inner_text(".poca-entry"), "새로고침: 홈 진입 카드 완성 3장 유지")
    check(len(errs) == 0, f"콘솔/페이지 오류 없음 — {errs[:3]}")
    ctx.close()
    b.close()
srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
for f in failed:
    print("  FAILED:", f)
print("shots:", OUT)
if failed:
    raise SystemExit(1)
