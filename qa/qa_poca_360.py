#!/usr/bin/env python3
"""study-lab 🃏 포카 시즌 2(7TH YEAR) + ✨ 스페셜 홀로그램 · omr 함보카 획득 팝업 — 360px QA
- study-lab: 홈 진입 카드 → 빈 바인더(10장·40잠금·시즌 탭) → 시즌 2 탭 → 스페셜/업그레이드/교환 상태 바인더
  → 스페셜 확대 모달(무지개·골드 링·★ SPECIAL) → 업그레이드 버튼 활성/탭 → 교환 모달/교환 후 플래시
  → 다크 모드 → 과학 정답으로 S2 조각 팝업·S2 완성 팝업·여분 중복 팝업 → prefers-reduced-motion
- omr/vocab.html(같은 오리진 → study_lab_poca_v1 공유): S2 획득·완성·여분 중복 팝업 + 스트립
- 360px 가로 넘침 0 · 콘솔/페이지 오류 0 · 외부 요청 0
실행: QA_OUT=/workspace/downloads/poca-s2-qa CHROME_PATH=... python3 qa/qa_poca_360.py
"""
import http.server, threading, functools, os, json, base64
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVE = os.environ.get("QA_SERVE_ROOT") or os.path.dirname(ROOT)   # study-lab · omr 형제 폴더의 부모
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-poca-s2-shots")
PORT = int(os.environ.get("QA_PORT") or 8771)
EXE = os.environ.get("CHROME_PATH") or None
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
os.makedirs(OUT, exist_ok=True)

REL_STUDY = os.path.relpath(ROOT, SERVE).replace(os.sep, "/") + "/"
REL_OMR = os.path.relpath(os.path.join(os.path.dirname(ROOT), "omr"), SERVE).replace(os.sep, "/") + "/"

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=SERVE)
class Q(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    def log_message(self, *a): pass
srv = Q(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}/"
LAB = BASE + REL_STUDY
OMR = BASE + REL_OMR

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def shot(page, name, full=False):
    page.screenshot(path=os.path.join(OUT, name), full_page=full)

def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= 360, f"{label}: 가로 넘침 없음 (scrollWidth={sw})")

def poca_state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('study_lab_poca_v1') || 'null')")

def seed(page, state):
    page.evaluate("(s) => localStorage.setItem('study_lab_poca_v1', JSON.stringify(s))", state)
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)

def close_poca(page):
    if page.locator("#poca-root [data-poca-action]").count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(140)

def force_rand_queue(page, values):
    page.evaluate("(v) => { window.__origRand = window.__origRand || Math.random; window.__randQueue = v.slice(); Math.random = function(){ return (window.__randQueue && window.__randQueue.length) ? window.__randQueue.shift() : 0.5; }; }", values)

def restore_rand(page):
    page.evaluate("if (window.__origRand) Math.random = window.__origRand;")

def sci_answer(page, code):
    return page.evaluate("(code) => (window.SCIENCE_STUDY.questions.find(function(q){return q.code===code;})||{}).answer", code)

def answer_sci(page, code):
    a = sci_answer(page, code)
    page.locator(f'.q-item[data-code="{code}"] .opt[data-i="{a}"]').click()
    page.wait_for_timeout(220)

RICH = {
    "v": 2,
    "pieces": {"beomgyu": 4, "taehyun": 2, "soobin": 4, "yeonjun": 1, "hueningkai": 0,
               "s2_beomgyu": 1, "s2_taehyun": 4, "s2_soobin": 0, "s2_yeonjun": 4, "s2_hueningkai": 4},
    "dup": {"beomgyu": 2, "taehyun": 0, "soobin": 0, "yeonjun": 0, "hueningkai": 0,
            "s2_beomgyu": 0, "s2_taehyun": 3, "s2_soobin": 0, "s2_yeonjun": 0, "s2_hueningkai": 4},
    "special": {"soobin": True, "s2_yeonjun": True},
    "awardedQuestions": {
        "SC101": {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": 1},
        "KR104": {"member": "soobin", "card": "soobin", "season": "s1", "at": 2},
        "ENG_STREAK_1": {"member": "yeonjun", "card": "s2_yeonjun", "season": "s2", "at": 3},
        "ENG_STREAK_2": {"member": "taehyun", "card": "s2_taehyun", "season": "s2", "at": 4},
        "ENG_STREAK_3": {"member": "hueningkai", "card": "s2_hueningkai", "season": "s2", "at": 5},
        "ENG_STREAK_4": {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": 6}
    },
    "completedCount": 5, "history": []
}

with sync_playwright() as p:
    env = dict(os.environ)
    if os.path.isdir(DEPS):
        env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
    if EXE:
        b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env)
    else:
        b = p.chromium.launch(args=["--no-sandbox"], env=env)
    ctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    page = ctx.new_page()
    errs, external = [], []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.on("request", lambda r: external.append(r.url) if not (r.url.startswith(BASE) or r.url.startswith("data:") or r.url.startswith("blob:") or r.url.startswith("https://api.github.com/")) else None)
    # api.github.com(sync-data)는 QA 스텁 — 실제 진행 데이터가 시드를 덮어쓰지 않게
    def _api_stub(route):
        req = route.request
        cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers=cors); return
        route.fulfill(status=200, content_type="application/json", headers=cors,
                      body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()}))
    page.route("https://api.github.com/**", _api_stub)

    # ── 1) 홈 (빈 상태) ──
    page.goto(LAB, wait_until="networkidle")
    page.wait_for_timeout(300)
    h1 = page.locator(".hero h1")
    check(h1.count() == 1 and "국어·과학 학습실" in h1.inner_text().replace("\n", " "), "홈 제목 '국어·과학 학습실'")
    bb = h1.bounding_box()
    check(bb and bb["height"] < 48, f"홈 제목 한 줄 표시 (h={bb['height']:.0f}px)")
    entry = page.inner_text(".poca-entry")
    check("포카 바인더" in entry and "완성 0/10장" in entry and "국어·과학 0/62" in entry, f"홈: 포카 진입 카드 v2 요약 — {entry.replace(chr(10), ' / ')}")
    no_overflow(page, "홈(빈 상태)")
    shot(page, "p01-home-empty-360.png")

    # ── 2) 빈 바인더: 10장 · 40잠금 · 시즌 탭 ──
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    check(page.locator(".poca-card").count() == 10, "빈 바인더: 카드 10장")
    check(page.locator(".poca-q.locked").count() == 40, "빈 바인더: 잠금 조각 40개 (10장 × 4)")
    bh = page.inner_text(".poca-binder")
    for word in ("전체 (10)", "시즌 1 · Perfect Storm (5)", "시즌 2 · 7TH YEAR (5)", "범규", "태현", "수빈", "연준", "휴닝카이", "SSR", "40%", "25%", "20%", "10%", "5%", "0/4 조각"):
        check(word in bh, f"빈 바인더: '{word}' 표시")
    check("국어·과학 0/62" in bh and "영어 0개" in bh and "영어 보너스" not in bh, "빈 바인더: 보상 문항 분리 표시(국어·과학 0/62 · 영어 0개)")
    check(bh.count("완성 0 · ★0") == 3, "빈 바인더: 시즌 탭 배지 완성 0 · ★0 ×3")
    check(page.locator(".poca-card .poca-season-chip.s1").count() == 5 and page.locator(".poca-card .poca-season-chip.s2").count() == 5, "카드 타일 시즌 칩: S1 5장 · S2 5장")
    check("70%" in bh and "50/50" in bh and "스페셜 업그레이드" in bh and "교환" in bh, "바인더 규칙 안내: 시즌 70%/50% · 스페셜 업그레이드 · 교환")
    check(page.locator(".poca-holo").count() == 0, "빈 바인더: 완성 카드 없음(홀로그램 0)")
    no_overflow(page, "빈 바인더")
    shot(page, "p02-binder-empty-360.png")

    page.locator('.poca-tab[data-season="s2"]').click()
    page.wait_for_timeout(150)
    check(page.locator(".poca-card").count() == 5 and page.locator('.poca-card[data-m="s2_beomgyu"]').count() == 1 and page.locator('.poca-card[data-m="beomgyu"]').count() == 0, "시즌 2 탭: S2 카드 5장만")
    shot(page, "p03-binder-season2-empty-360.png")
    page.locator('.poca-tab[data-season="all"]').click()
    page.wait_for_timeout(120)
    close_poca(page)
    check(page.locator(".poca-binder").count() == 0, "바인더 닫기")

    # ── 3) 풍성한 상태: 스페셜 2장 · 업그레이드 대기 · 교환 가능 ──
    seed(page, RICH)
    entry = page.inner_text(".poca-entry")
    check("완성 5/10장" in entry and "★2" in entry and "국어·과학 2/62 · 영어 4개" in entry, f"홈(v2 상태): 완성 5/10 · ★2 · 국어·과학 2/62 · 영어 4개 — {entry.replace(chr(10), ' / ')}")
    shot(page, "p04-home-rich-360.png")
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    bh = page.inner_text(".poca-binder")
    check("완성 5 · ★2" in bh and "완성 2 · ★1" in bh and "완성 3 · ★1" in bh, "시즌 탭 배지: 전체 완성 5·★2 / S1 완성 2·★1 / S2 완성 3·★1")
    check("국어·과학 2/62" in bh and "영어 4개" in bh and "영어 보너스" not in bh and "여분 중복 9개" in bh, "보상 분리: 국어·과학 2/62 · 영어 4개 · 여분 중복 9개")
    check(page.locator(".poca-card.special").count() == 2 and page.locator(".poca-card.special .poca-special-ring").count() == 2 and page.locator(".poca-card.special .poca-special-badge").count() == 2, "바인더 타일: 스페셜 2장 — 링·광택·★ SPECIAL 배지")
    check("★ 스페셜 홀로그램 적용" in page.inner_text('.poca-card[data-m="s2_yeonjun"]'), "스페셜 타일 문구: ★ 스페셜 홀로그램 적용")
    check("✨ 업그레이드 가능 · 여분 +4" in page.inner_text('.poca-card[data-m="s2_hueningkai"]'), "업그레이드 대기 타일: ✨ 업그레이드 가능 · 여분 +4")
    check(page.locator(".poca-exchange-panel.ready").count() == 1 and "여분 중복 9개 보유" in page.inner_text(".poca-exchange-panel"), "교환 패널 활성(여분 중복 9개 보유)")
    check(page.locator(".poca-history").count() == 1, "최근 뽑은 조각 영역 표시")
    no_overflow(page, "바인더(풍성한 상태)")
    shot(page, "p05-binder-rich-top-360.png")
    page.locator(".poca-exchange-panel").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    shot(page, "p06-binder-rich-bottom-360.png")

    page.locator('.poca-tab[data-season="s2"]').click()
    page.wait_for_timeout(150)
    page.locator(".poca-binder").evaluate("el => el.scrollTo(0, 0)")
    page.wait_for_timeout(120)
    check(page.locator(".poca-card").count() == 5 and page.locator(".poca-card.special").count() == 1, "시즌 2 탭: S2 5장 · 스페셜 1장")
    no_overflow(page, "바인더 시즌 2 탭")
    shot(page, "p07-binder-season2-rich-360.png")
    page.locator(".poca-binder").evaluate("el => el.scrollTo(0, 780)")
    page.wait_for_timeout(150)
    shot(page, "p07b-binder-season2-special-360.png")
    page.locator(".poca-binder").evaluate("el => el.scrollTo(0, 0)")
    page.locator('.poca-tab[data-season="all"]').click()
    page.wait_for_timeout(120)

    # ── 4) 스페셜 확대 모달 ──
    page.locator('.poca-card[data-m="s2_yeonjun"]').click()
    page.wait_for_selector(".poca-zoom")
    zh = page.inner_text(".poca-zoom")
    check(page.locator(".poca-zoom-card.special").count() == 1 and page.locator(".poca-zoom-card.special .poca-special-ring").count() == 1, "스페셜 확대 모달: special 클래스 · 홀로그램 링")
    check("★ SPECIAL" in zh and "홀로그램 테두리 적용 완료" in zh, "스페셜 확대 모달: ★ SPECIAL · 적용 완료 문구")
    check("시즌 2 · 7TH YEAR" in zh and "가시덤불에 잠시 바람이 멈췄을 때" in zh, "확대 모달: 시즌 2 메타(7TH YEAR · 가시덤불…)")
    check(page.locator('.poca-zoom [data-poca-action="upgrade"]').count() == 0, "이미 스페셜 → 업그레이드 버튼 없음")
    ring_style = page.evaluate("""() => { const el = document.querySelector('.poca-zoom-card.special .poca-special-ring'); const cs = getComputedStyle(el); return { bg: cs.backgroundImage, anim: cs.animationName, mask: cs.webkitMaskImage || cs.maskImage }; }""")
    check("conic-gradient" in ring_style["bg"] and ring_style["anim"] != "none", f"홀로그램 링 스타일: conic-gradient + 애니메이션({ring_style['anim']})")
    card_style = page.evaluate("""() => { const cs = getComputedStyle(document.querySelector('.poca-zoom-card.special')); return { bg: cs.backgroundImage, bw: cs.borderTopWidth, anim: cs.animationName }; }""")
    check("conic-gradient" in card_style["bg"] and float(card_style["bw"].replace("px", "")) >= 2, f"스페셜 카드 테두리: conic-gradient border {card_style['bw']} · 애니메이션 {card_style['anim']}")
    shot(page, "p08-zoom-special-360.png")
    page.locator('.poca-zoom [data-poca-action="close"]').first.click()
    page.wait_for_timeout(140)
    check(page.locator(".poca-zoom").count() == 0 and page.locator(".poca-binder").count() == 1, "확대 모달 닫기 → 바인더 유지")

    # ── 5) 업그레이드 대기 카드 → 업그레이드 탭 ──
    page.locator('.poca-card[data-m="s2_hueningkai"]').scroll_into_view_if_needed()
    page.locator('.poca-card[data-m="s2_hueningkai"]').click()
    page.wait_for_selector(".poca-zoom")
    zh = page.inner_text(".poca-zoom")
    btn = page.locator('.poca-zoom [data-poca-action="upgrade"]')
    check(btn.count() == 1 and btn.inner_text().strip() == "✨ 스페셜 홀로그램 업그레이드 (중복 4조각)" and btn.is_enabled(), "업그레이드 대기: 버튼 활성 — ✨ 스페셜 홀로그램 업그레이드 (중복 4조각)")
    check("여분 중복 4개 보유 — 탭하면 4개를 쓰고 스페셜 테두리를 입힌다!" in zh, "업그레이드 대기 안내 문구")
    check("★ SPECIAL" not in zh and page.locator(".poca-zoom-card.special").count() == 0, "업그레이드 전: 스페셜 아님")
    shot(page, "p09-zoom-upgrade-ready-360.png")
    btn.click()
    page.wait_for_timeout(180)
    st = poca_state(page)
    zh2 = page.inner_text(".poca-zoom")
    check(st["special"].get("s2_hueningkai") is True and st["dup"]["s2_hueningkai"] == 0 and st["dup"]["s2_taehyun"] == 3, "업그레이드 저장: special.s2_hueningkai=true · dup 4→0 (다른 dup 유지)")
    check("스페셜 홀로그램 업그레이드 완료" in zh2 and page.locator(".poca-zoom-card.special").count() == 1 and "★ SPECIAL" in zh2, "업그레이드 후 확대 모달: 완료 플래시 + special + ★ SPECIAL")
    page.wait_for_timeout(2100)
    shot(page, "p10-zoom-upgrade-done-360.png")
    page.locator('.poca-zoom [data-poca-action="close"]').first.click()
    page.wait_for_timeout(160)
    bh = page.inner_text(".poca-binder")
    check(page.locator(".poca-card.special").count() == 3 and "완성 5 · ★3" in bh, "바인더 복귀: 스페셜 3장 · 배지 ★3")
    check("여분 중복 5개" in bh, "여분 중복 9 → 5개 (4개 차감)")

    # ── 6) 🔁 중복 4조각 교환 모달 ──
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".poca-exchange")
    xh = page.inner_text(".poca-exchange")
    check(page.locator(".poca-ex-row").count() == 10, "교환 모달: 카드 10장 선택지")
    check("여분 중복 5개 중 4개" in xh and "미완성 카드" in xh and "완성 카드" in xh, "교환 모달 안내: 여분 중복 5개 중 4개 · 미완성/완성 규칙")
    check("시즌 1 · Perfect Storm" in xh and "시즌 2 · 7TH YEAR" in xh, "교환 모달: 시즌 1·2 그룹 구분")
    no_overflow(page, "교환 모달")
    shot(page, "p11-exchange-modal-360.png")
    page.locator('.poca-ex-row[data-c="s2_soobin"]').scroll_into_view_if_needed()
    page.locator('.poca-ex-row[data-c="s2_soobin"]').click()
    page.wait_for_timeout(200)
    st = poca_state(page)
    check(st["pieces"]["s2_soobin"] == 1 and st["dup"]["s2_taehyun"] == 0 and st["dup"]["beomgyu"] == 1, "교환 저장: 수빈 S2 0→1/4 · dup 차감(태현 3→0, 범규 2→1)")
    check(page.locator(".poca-exchange").count() == 1 and page.locator(".poca-binder").count() == 0, "교환 1회 후에도 교환 창 유지(바인더로 바로 닫히지 않음)")
    xh2 = page.inner_text(".poca-exchange")
    check("방금 교환 — 조각 +1" in xh2 and "수빈" in xh2 and "1/4 조각" in xh2, "교환 직후 결과 배너: 수빈 S2 조각 +1 · 1/4")
    check("여분 중복 1개" in xh2 and "교환 가능 0회" in xh2 and "여분 중복을 모두 교환했어요" in xh2, "남은 여분 1개 · 교환 가능 0회 · 모두 교환 안내")
    check(page.locator(".poca-ex-row[disabled]").count() == 10 and page.locator(".poca-ex-go").first.inner_text().strip() == "여분 부족", "0회 → 교환 버튼 10개 비활성 · '여분 부족'")
    no_overflow(page, "교환 후 교환 창")
    shot(page, "p12-exchange-after-exchange-360.png")
    page.locator(".poca-exchange .poca-close-btn").click()
    page.wait_for_timeout(160)
    bh = page.inner_text(".poca-binder")
    check(page.locator(".poca-flash").count() == 1 and "중복 4조각 교환 완료 → 수빈 S2 조각 1/4" in bh, "교환 창 닫기 → 바인더: 완료 플래시 표시")
    check("수빈" in page.inner_text('.poca-card[data-m="s2_soobin"]') and "1/4 조각" in page.inner_text('.poca-card[data-m="s2_soobin"]'), "교환 대상 카드 진행도 1/4 반영")
    no_overflow(page, "교환 후 바인더")
    shot(page, "p13-binder-after-exchange-360.png")
    close_poca(page)
    page.wait_for_timeout(2100)

    # ── 7) 다크 모드 ──
    page.evaluate("document.documentElement.setAttribute('data-theme','dark')")
    page.wait_for_timeout(150)
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    check(page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(19, 21, 26)", "다크 테마: 배경")
    shot(page, "p13-binder-dark-360.png")
    page.locator('.poca-card[data-m="s2_yeonjun"]').scroll_into_view_if_needed()
    page.locator('.poca-card[data-m="s2_yeonjun"]').click()
    page.wait_for_selector(".poca-zoom")
    shot(page, "p14-zoom-special-dark-360.png")
    page.locator('.poca-zoom [data-poca-action="close"]').first.click()
    page.wait_for_timeout(120)
    close_poca(page)
    page.evaluate("document.documentElement.setAttribute('data-theme','light')")
    page.wait_for_timeout(120)

    # ── 8) 실제 과학 정답 → S2 조각 팝업 · S2 완성 · 여분 중복 ──
    page.evaluate("localStorage.removeItem('study_lab_poca_v1'); localStorage.removeItem('study_lab_study_science_v1'); localStorage.removeItem('study_lab_study_korean_v1');")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)
    page.locator('[data-study-open="science"]').click()
    page.wait_for_selector(".concept-card")
    check(page.locator(".poca-head-btn").count() == 1, "과학 화면 상단: 포카 도감 버튼")
    force_rand_queue(page, [0.1, 0.9])
    answer_sci(page, "SC101")
    restore_rand(page)
    check(page.locator(".poca-award").count() == 1, "SC101 첫 정답 → 조각 팝업")
    at = page.inner_text(".poca-award")
    check("새 포카 조각" in at and "범규" in at and "1/4 조각" in at, "팝업: 새 포카 조각 · 범규 · 1/4 조각")
    check("S2" in at and "시즌 2 · 7TH YEAR" in at, "팝업: 시즌 배지 S2 · 시즌 2 · 7TH YEAR")
    check("여분 중복 조각 +1! 4개 모으면 스페셜 업그레이드 or 교환" in at, "팝업: 여분 중복/스페셜 안내 문구")
    bg = page.evaluate("() => { const el = document.querySelector('.poca-award .poca-q.open .poca-q-img'); return el ? getComputedStyle(el).backgroundImage : ''; }")
    check("images/poca/s2-beomgyu.webp" in bg, f"팝업 이미지: S2 범규 ({bg[-40:]})")
    check(page.locator(".poca-award .poca-q.open").count() == 1 and page.locator(".poca-award .poca-q.locked").count() == 3, "팝업 2×2 타일: 1개 열림 + 잠금 3")
    no_overflow(page, "S2 조각 팝업")
    shot(page, "p15-award-s2-first-360.png")
    close_poca(page)

    for code in ("SC102", "SC103"):
        force_rand_queue(page, [0.1, 0.9]); answer_sci(page, code); restore_rand(page); close_poca(page)
    force_rand_queue(page, [0.1, 0.9])
    answer_sci(page, "SC104")
    restore_rand(page)
    at = page.inner_text(".poca-award")
    check(page.locator(".poca-award.is-complete").count() == 1, "SC104: S2 4/4 완성 팝업")
    check("포카 완성" in at and "완성! 4/4" in at and "S2 포카 1장 완성" in at and "여분 중복 조각 +1! 4개 모으면" in at, "완성 팝업: 축하 · 완성! 4/4 · S2 · 중복 안내")
    check(page.locator(".poca-award .poca-q.open").count() == 4 and page.locator(".poca-award .poca-holo").count() == 1, "완성 팝업: 2×2 다 열림 + 홀로그램")
    shot(page, "p16-award-s2-complete-360.png")
    close_poca(page)

    force_rand_queue(page, [0.1, 0.9])
    answer_sci(page, "SC105")
    restore_rand(page)
    at = page.inner_text(".poca-award")
    st = poca_state(page)
    check(page.locator(".poca-award.is-duplicate").count() == 1 and "여분 중복 조각!" in at and "여분 중복 +1 · 총 1개" in at, "SC105: 완성 카드 추가 조각 → 여분 중복 팝업(+1 · 총 1개)")
    check(st["pieces"]["s2_beomgyu"] == 4 and st["dup"]["s2_beomgyu"] == 1 and st["completedCount"] == 1, "저장: s2_beomgyu 4조각 완성 + dup 1 · completedCount 1")
    shot(page, "p17-award-dup-360.png")
    close_poca(page)
    check(len(errs) == 0, f"study-lab 콘솔/페이지 오류 없음 — {errs[:3]}")

    # ── 9) prefers-reduced-motion ──
    rctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR", reduced_motion="reduce")
    rp = rctx.new_page()
    rp.goto(LAB, wait_until="networkidle")
    seed(rp, RICH)
    rp.locator(".poca-entry").click()
    rp.wait_for_selector(".poca-binder")
    rm = rp.evaluate("""() => { const a = getComputedStyle(document.querySelector('.poca-card.special .poca-special-ring')); const b = getComputedStyle(document.querySelector('.poca-card.special')); const c = getComputedStyle(document.querySelector('.poca-card.special .poca-special-gloss')); const d = getComputedStyle(document.querySelector('.poca-card.special .poca-special-badge')); return [a.animationName, b.animationName, c.animationName, d.animationName]; }""")
    check(all(x == "none" for x in rm), f"prefers-reduced-motion: 스페셜 애니메이션 정지 ({rm})")
    rctx.close()

    # ── 10) omr/vocab.html 획득 팝업 (study_lab_poca_v1 공유) ──
    page.goto(OMR + "vocab.html", wait_until="networkidle")
    page.wait_for_timeout(600)
    check(page.locator("#pocaStrip").count() == 1 and "포카 조각까지" in page.inner_text("#pocaStrip"), "함보카: 포카 스트립 렌더")
    data = page.evaluate("async () => { const r = await fetch('data/hamboka.json'); const d = await r.json(); return { setId: d.sets[0].id, setName: d.sets[0].name, cards: d.sets[0].cards.map(c => ({ id: c.id, word: c.word, meaning: c.meaning || c.core || c.word })) }; }")
    word2meaning = {}
    for c in data["cards"]:
        word2meaning[c["word"]] = c["meaning"]

    def seed_omr(streak=19, poca_shared=None):
        page.evaluate("""({setId, streak, shared}) => {
            const app = { v: 1, examDate: '', selected: [setId], cards: {}, customSets: [], poca: { streak: streak },
              pref: { quizDir: 'en2ko', clozeInput: 'mc', caseInsensitive: true, typo: false, flashShowEx: false }, stats: { answered: 0, correct: 0 } };
            localStorage.setItem('omr_vocab_v1', JSON.stringify(app));
            if (shared === null) localStorage.removeItem('study_lab_poca_v1'); else localStorage.setItem('study_lab_poca_v1', JSON.stringify(shared));
        }""", {"setId": data["setId"], "streak": streak, "shared": poca_shared})
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(500)

    def answer_quiz_correct():
        page.locator('[data-act="tab"][data-tab="learn"]').click()
        page.wait_for_timeout(150)
        page.locator('[data-act="startMode"][data-mode="quiz"]').click()
        page.wait_for_selector(".q-word")
        page.wait_for_timeout(120)
        word = page.inner_text(".q-word").strip()
        meaning = word2meaning.get(word)
        opts = page.locator(".opt-list .opt")
        n = opts.count()
        clicked = False
        for i in range(n):
            if meaning and meaning.strip() in opts.nth(i).inner_text():
                opts.nth(i).click(); clicked = True; break
        if not clicked:
            opts.nth(0).click()
        page.wait_for_timeout(260)
        return clicked

    seed_omr(19, None)
    page.evaluate("window.__origRand = Math.random; Math.random = function(){ return 0.9; };")
    clicked = answer_quiz_correct()
    page.evaluate("if (window.__origRand) Math.random = window.__origRand;")
    check(clicked, "함보카 4지선다: 정답 옵션 클릭")
    check(page.locator(".award-modal").count() == 1, "함보카: 20번째 정답 → 조각 획득 팝업")
    at = page.inner_text(".award-modal")
    check("새 포카 조각" in at and "연준" in at and "1/4 조각" in at, "함보카 팝업: 새 포카 조각 · 연준 · 1/4 조각")
    check("S2" in at and "시즌 2 · 7TH YEAR" in at, "함보카 팝업: 시즌 배지 S2 · 시즌 2 · 7TH YEAR")
    check("여분 중복 조각 +1! 4개 모으면 스페셜 업그레이드 or 교환" in at, "함보카 팝업: 스페셜/중복 안내 문구")
    style = page.locator(".award-modal").get_attribute("style") or ""
    check("assets/poca/s2-yeonjun.webp" in style, "함보카 팝업: S2 이미지(assets/poca/s2-yeonjun.webp)")
    st = poca_state(page)
    check(st and st["pieces"]["s2_yeonjun"] == 1 and st["awardedQuestions"]["ENG_STREAK_1"]["card"] == "s2_yeonjun", "공유 저장소: s2_yeonjun 1/4 · ENG_STREAK_1(card=s2_yeonjun)")
    no_overflow(page, "함보카 S2 조각 팝업")
    shot(page, "p18-omr-award-s2-360.png")
    page.locator('[data-act="closeAward"]').click()
    page.wait_for_timeout(150)
    check("바인더 0장" in page.inner_text("#pocaStrip"), "함보카 스트립: 바인더 0장 →")

    # 함보카 S2 완성 팝업
    seed_omr(19, {"v": 2, "pieces": {"s2_yeonjun": 3}, "dup": {}, "special": {}, "awardedQuestions": {}})
    page.evaluate("window.__origRand = Math.random; Math.random = function(){ return 0.9; };")
    answer_quiz_correct()
    page.evaluate("if (window.__origRand) Math.random = window.__origRand;")
    at = page.inner_text(".award-modal")
    check(page.locator(".award-modal").count() == 1 and "포카 완성" in at and "완성! 4/4" in at and "S2 포카 1장 완성" in at, "함보카 S2 완성 팝업: 포카 완성 · 완성! 4/4 · S2")
    check("poca-img:url" in (page.locator(".award-modal").get_attribute("style") or "") or "s2-yeonjun.webp" in (page.locator(".award-modal").get_attribute("style") or ""), "함보카 완성 팝업: S2 이미지")
    shot(page, "p19-omr-award-complete-360.png")
    page.locator('[data-act="closeAward"]').click()
    page.wait_for_timeout(150)
    check("바인더 1장" in page.inner_text("#pocaStrip"), "함보카 스트립: 바인더 1장 →")

    # 함보카 여분 중복 팝업
    seed_omr(19, {"v": 2, "pieces": {"s2_yeonjun": 4}, "dup": {}, "special": {}, "awardedQuestions": {}})
    page.evaluate("window.__origRand = Math.random; Math.random = function(){ return 0.9; };")
    answer_quiz_correct()
    page.evaluate("if (window.__origRand) Math.random = window.__origRand;")
    at = page.inner_text(".award-modal")
    st = poca_state(page)
    check(page.locator(".award-modal").count() == 1 and "여분 중복 조각!" in at and "여분 중복 +1 · 총 1개" in at and "여분 중복 조각 +1! 4개 모으면" in at, "함보카 여분 중복 팝업: 여분 중복 +1 · 총 1개 · 안내 문구")
    check(st["pieces"]["s2_yeonjun"] == 4 and st["dup"]["s2_yeonjun"] == 1, "공유 저장소: s2_yeonjun dup 1 누적")
    shot(page, "p20-omr-award-dup-360.png")
    page.locator('[data-act="closeAward"]').click()
    page.wait_for_timeout(120)

    check(len(errs) == 0, f"전체 콘솔/페이지 오류 없음 — {errs[:5]}")
    check(len(external) == 0, f"외부 리소스/요청 0건 — {external[:5]}")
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
