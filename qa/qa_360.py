#!/usr/bin/env python3
"""study-lab 360px QA — 전체 흐름 검증 + 스크린샷 (downloads/study-lab-qa)."""
import http.server, threading, functools, os, json, shutil, time
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-shots")
PORT = int(os.environ.get("QA_PORT") or 8765)
EXE = os.environ.get("CHROME_PATH") or None   # 비우면 Playwright 기본 chromium
if os.environ.get("LD_LIBRARY_PATH"):
    pass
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

def shot(page, name, full=False):
    p = os.path.join(OUT, name)
    page.screenshot(path=p, full_page=full)
    return p

CLEAN_CSS = ".quiz-top{position:static!important}.quiz-foot{position:static!important;transform:none!important;margin:0 auto!important;box-shadow:0 -1px 0 var(--line)!important}"
def shot_full_clean(page, name):
    """전체 페이지 캡처에서 sticky 헤더·fixed 하단 바가 본문을 가리지 않게 잠시 static 으로."""
    h = page.add_style_tag(content=CLEAN_CSS)
    page.wait_for_timeout(80)
    page.screenshot(path=os.path.join(OUT, name), full_page=True)
    h.evaluate("e => e.remove()")
    page.wait_for_timeout(40)

def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(120)

def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= 360, f"{label}: 가로 넘침 없음 (scrollWidth={sw})")

def make_ctx(b, init_script=None):
    ctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"]) if EXE else p.chromium.launch(args=["--no-sandbox"])

    # ═══════════════ 1) 첫 방문 · 홈 · UI 컴포넌트 ═══════════════
    ctx1 = make_ctx(b)
    page = ctx1.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(300)
    no_overflow(page, "홈")
    check(page.locator(".subject-card").count() == 2, "홈: 과목 카드 2개(과학·국어)")
    check("국어·과학" in page.inner_text("h1"), "홈: 제목 표시")
    shot(page, "01-home-360.png", full=True)

    # 키 패널: 저장소 keys.enc.json 감지 + 틀린 비밀번호 오류 + 붙여넣기 복호화 왕복 + 삭제
    page.locator("#key-panel > summary").click()
    page.wait_for_timeout(200)
    repo_txt = page.inner_text("#keys-repo-status")
    check("암호화된 키 파일 있음" in repo_txt, f"키 패널: keys.enc.json 감지 — '{repo_txt}'")
    check(not page.evaluate("document.getElementById('keys-repo-row').hidden"), "키 패널: 백업 비밀번호 입력칸 표시")
    page.fill("#keys-repo-pw", "wrongpassword123")
    page.locator('[data-action="repo-load"]').click()
    page.wait_for_timeout(1800)
    err_txt = page.inner_text("#key-status-line")
    check("불러오지 못했어" in err_txt, f"키 패널: 틀린 비밀번호 오류 안내 — '{err_txt[:60]}'")

    env_json = page.evaluate("""async () => {
      const env = await C15Keys.encryptKeys({password:'studyLabTest123', keys:{gemini:'AIzaSyTESTKEY_studylab_000000000000'}});
      return C15Keys.toJson(env);
    }""")
    page.locator(".kp-paste > summary").click()
    page.fill("#keys-paste", env_json)
    page.fill("#keys-paste-pw", "studyLabTest123")
    page.locator('[data-action="paste-load"]').click()
    page.wait_for_timeout(1500)
    saved_key = page.evaluate("localStorage.getItem('c15_gemini_key')")
    check(saved_key == "AIzaSyTESTKEY_studylab_000000000000", "키 패널: keys.enc.json 형식 복호화 → localStorage c15_gemini_key 저장")
    check("저장됨 · 끝 4자리 0000" in page.inner_text("#key-panel > summary"), "키 패널: 저장 상태(끝 4자리) 표시")
    clear_toast(page)
    shot(page, "20-key-panel-360.png", full=True)
    page.locator('[data-action="key-delete"]').click()
    page.wait_for_timeout(200)
    check(page.evaluate("localStorage.getItem('c15_gemini_key')") is None, "키 패널: 저장한 키 삭제")
    clear_toast(page)
    page.locator("#key-panel > summary").click()  # 닫기
    page.wait_for_timeout(150)

    # 문항 목록 모달 + 나가기 확인 모달
    page.locator('.subject-card.sci').click()
    page.wait_for_selector(".q-card")
    check(page.inner_text(".count-btn").strip() == "1/15", "과학: 1/15 진행 표시")
    page.locator('.opt[data-i="1"]').click()
    check("selected" in (page.locator('.opt[data-i="1"]').get_attribute("class") or ""), "과학: 선지 선택 하이라이트")
    page.locator(".count-btn").click()
    page.wait_for_selector(".qgrid")
    shot(page, "18-grid-modal-360.png")
    check(page.locator(".qgrid button").count() == 15, "문항 목록 모달: 15개 번호")
    check(page.locator(".qgrid button.answered").count() == 1, "문항 목록 모달: 답한 문항 표시")
    page.locator('.qgrid button[data-grid-i="3"]').click()
    page.wait_for_timeout(150)
    check(page.inner_text(".count-btn").strip() == "4/15", "문항 목록 모달: 4번으로 즉시 이동")
    page.locator('[data-action="leave"]').click()
    page.wait_for_selector(".modal-overlay")
    shot(page, "19-leave-confirm-360.png")
    page.locator('[data-modal="cancel"]').click()
    page.wait_for_timeout(100)
    check(page.locator(".modal-overlay").count() == 0 and page.locator(".q-card").count() == 1, "나가기 모달: 취소하면 계속 풀이")
    page.locator('[data-action="leave"]').click()
    page.wait_for_selector(".modal-overlay")
    page.locator('[data-modal="ok"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".subject-card").count() == 2, "나가기 모달: 확인하면 홈으로")

    # ═══════════════ 2) 과학 계단식 레테 15문항 ═══════════════
    page.locator('.subject-card.sci').click()
    page.wait_for_selector(".q-card")
    sci_answers = [1, 0, 3, 0, 1, 1, 2, 0, 2, 1, 0, 1, 0, 1, 2]   # 8/15 (L1 3, L2 2, L3 1, L4 2, L5 0)
    for i, ans in enumerate(sci_answers):
        assert page.inner_text(".count-btn").strip() == f"{i+1}/15", page.inner_text(".count-btn")
        if i == 0:
            check("1단계 · 초6 기본" in page.inner_text(".stage-badge"), "과학 Q1: 단계 배지 '1단계 · 초6 기본'")
            no_overflow(page, "과학 Q1")
            shot_full_clean(page, "02-science-q1-360.png")
        if i == 1:
            check(page.locator("figure.diagram svg").count() == 1, "과학 Q2: 굴절 SVG 도식 표시")
            check(page.locator("figure.diagram svg").bounding_box()["width"] > 250, "과학 Q2: SVG가 카드 폭에 맞게 렌더")
            shot_full_clean(page, "03-science-q2-svg-360.png")
        if i == 6:
            check("3단계 · 중2" in page.inner_text(".stage-badge"), "과학 Q7: 단계 배지 '3단계 · 중2'")
            check(page.locator("figure.diagram svg").count() == 1, "과학 Q7: 회로 SVG 도식 표시")
            shot_full_clean(page, "04-science-q7-circuit-360.png")
        if i == 12:
            check("5단계 · 중등 심화" in page.inner_text(".stage-badge"), "과학 Q13: 단계 배지 '5단계 · 중등 심화'")
            check(page.locator("figure.diagram svg").count() == 1, "과학 Q13: 속력-시간 그래프 SVG 표시")
            no_overflow(page, "과학 Q13")
            shot_full_clean(page, "05-science-q13-graph-360.png")
        if i == 13:
            check(page.locator("table.data-table").count() == 1, "과학 Q14: 자료 표 표시")
            shot_full_clean(page, "06-science-q14-table-360.png")
        page.locator(f'.opt[data-i="{ans}"]').click()
        if i < 14:
            page.locator(".quiz-foot .btn.primary").click()
            page.wait_for_timeout(60)

    # 마지막 문항 버튼 = 채점하고 결과 보기
    check("채점하고 결과 보기" in page.inner_text(".quiz-foot .btn.primary"), "과학: 마지막 문항 버튼 라벨")
    page.locator(".quiz-foot .btn.primary").click()
    page.wait_for_selector(".result-hero")
    page.wait_for_timeout(200)
    no_overflow(page, "과학 결과")
    score_txt = page.inner_text(".score-big").replace("\n", " ")
    check("8" in score_txt and "15" in score_txt, f"과학 결과: 총점 8/15 — '{score_txt}'")
    check("2단계" in page.inner_text(".reach-badge") and "3단계" in page.inner_text(".reach-badge"), f"과학 결과: 도달 단계 — '{page.inner_text('.reach-badge')}'")
    shot(page, "07-science-result-top-360.png")

    bars = page.locator('section.card[aria-label="단계별 정답률"]')
    bars.scroll_into_view_if_needed()
    page.wait_for_timeout(500)
    shot(page, "08-science-result-bars-360.png")
    check(page.locator(".bar-row").count() == 5, "과학 결과: 단계별 막대 5개")
    widths = [page.locator(".bar-fill").nth(k).evaluate("e => e.style.width") for k in range(5)]
    check(widths == ["100%", "67%", "33%", "67%", "0%"], f"과학 결과: 단계별 막대 너비 {widths}")
    check("중1까지는 통과" in page.inner_text(".diag-headline"), f"과학 결과: 약점 진단 문장 — '{page.inner_text('.diag-headline')}'")
    page.locator('section.card[aria-label="약점 진단"]').scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    shot(page, "08b-science-result-diag-360.png")

    # 전 문항 해설 펼치기
    page.locator('[data-action="toggle-all-explain"]').click()
    page.wait_for_timeout(150)
    check(page.locator(".review-item[open]").count() == 15, "과학 결과: 전 문항 해설 펼치기 → 15개 열림")
    page.locator(".review-item").nth(7).scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    shot(page, "09-science-result-review-360.png", full=False)

    # 진단 결과 복사
    page.locator('[data-action="copy-result"]').scroll_into_view_if_needed()
    page.locator('[data-action="copy-result"]').click()
    page.wait_for_timeout(300)
    clip = page.evaluate("navigator.clipboard.readText()")
    open(os.path.join(OUT, "copied-science.txt"), "w", encoding="utf-8").write(clip)
    check("과학 계단식 레테" in clip and "총점: 8 / 15점" in clip, "과학 결과: 복사 텍스트에 과목·총점")
    check("[단계별 정답률]" in clip and "5단계 심화: 0/3" in clip, "과학 결과: 복사 텍스트에 단계별 정답률")
    check("틀린 문항: 6번" in clip and "정답 ②" in clip, "과학 결과: 복사 텍스트에 틀린 문항·정답")
    check(page.locator("#toast.show").count() == 1, "과학 결과: 복사 토스트 표시")
    shot(page, "10-science-copied-360.png")
    clear_toast(page)

    # 홈으로 (최근 결과 카드 확인)
    page.locator('[data-action="home"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".last-btn").count() == 1 and "8/15" in page.inner_text(".last-btn"), "홈: 최근 결과 카드(과학 8/15)")
    shot(page, "home-after-science-360.png", full=True)

    # ═══════════════ 3) 국어 계단식 레테 14문항 (키 없음 · 자가 체크) ═══════════════
    page.locator('.subject-card.kor').click()
    page.wait_for_selector(".q-card")
    kor_choice = {  # 1-based question -> chosen index (0-based)
        1: 0, 2: 0, 3: 2,           # L1 3/3
        4: 0, 5: 2, 6: 3,           # L2 3/3
        7: 0, 8: 1, 9: 1,           # L3 2/3 (K8 오답)
        10: 1, 11: 3, 12: 2,        # L4 MC 1/3 (K11만 정답)
    }
    essay13 = "바틀릿의 실험에서 참가자들이 낯선 내용인 카누를 배로 바꾸어 기억했고, 시간이 지나도 바뀐 이야기를 원래 들은 그대로라고 믿었기 때문에 기억이 재구성된다는 것을 알 수 있다."
    essay14 = "목격자의 기억은 재구성될 수 있기 때문이다."
    for n in range(1, 15):
        assert page.inner_text(".count-btn").strip() == f"{n}/14", page.inner_text(".count-btn")
        if n == 10:
            check(page.locator("details.passage[open]").count() == 1, "국어 Q10: 비문학 지문 펼쳐진 상태")
            check("재구성 기억" in page.inner_text(".passage-body"), "국어 Q10: 지문 본문 표시")
            no_overflow(page, "국어 Q10")
            shot_full_clean(page, "11-korean-q10-passage-360.png")
        if n == 11:
            check(page.locator("details.passage[open]").count() == 0, "국어 Q11: 지문 접힌 상태(탭해서 펼치기)")
            page.locator("details.passage > summary").click()
            page.wait_for_timeout(120)
            check(page.locator("details.passage[open]").count() == 1, "국어 Q11: 지문 탭해서 펼치기 동작")
        if n == 13:
            check("4단계 · 비문학·서술형" in page.inner_text(".stage-badge"), "국어 Q13: 단계 배지 '4단계 · 비문학·서술형'")
            check(page.locator("details.passage[open]").count() == 1, "국어 Q13: 서술형은 지문 기본 펼침")
            page.fill("#essay-input", essay13)
            no_overflow(page, "국어 Q13")
            shot_full_clean(page, "12-korean-q13-essay-360.png")
        if n == 14:
            page.fill("#essay-input", essay14)
        if n <= 12:
            page.locator(f'.opt[data-i="{kor_choice[n]}"]').click()
        if n < 14:
            page.locator(".quiz-foot .btn.primary").click()
            page.wait_for_timeout(60)

    # 이전/다음 이동 확인: 14번에서 이전 → 13번 답안 유지
    page.locator('[data-action="prev"]').click()
    page.wait_for_timeout(80)
    check(page.inner_text(".count-btn").strip() == "13/14" and page.input_value("#essay-input") == essay13, "국어: 이전 이동 시 서술형 답안 유지")
    page.locator(".quiz-foot .btn.primary").click()
    page.wait_for_timeout(80)
    check(page.input_value("#essay-input") == essay14, "국어: 다음 이동 시 서술형 답안 유지")

    page.locator(".quiz-foot .btn.primary").click()  # 채점하고 결과 보기
    page.wait_for_selector(".result-hero")
    page.wait_for_timeout(200)
    no_overflow(page, "국어 결과")
    check("🔑 Gemini 키가 없어서 자가 채점" in page.inner_text("#ai-banner"), "국어 결과: 키 없음 → 자가 채점 안내 배너")
    check("미채점" in page.inner_text(".grade-badge"), "국어 결과: 서술형 미채점 뱃지")
    shot(page, "13-korean-result-top-360.png")

    # 자가 체크: K13 세 기준 모두(1점) / K14 두 기준(0.5점)
    for ci in (0, 1, 2):
        page.locator(f'input[data-action="essay-check"][data-qid="K13"][data-ci="{ci}"]').check()
        page.wait_for_timeout(80)
    for ci in (0, 1):
        page.locator(f'input[data-action="essay-check"][data-qid="K14"][data-ci="{ci}"]').check()
        page.wait_for_timeout(80)
    page.wait_for_timeout(200)
    essay_card = page.locator(".essay-card")
    essay_card.scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    shot(page, "14-korean-result-essay-360.png")
    badges = [essay_card.locator(".grade-badge").nth(k).inner_text() for k in range(2)]
    check("상 · 1점" in badges[0] and "중 · 0.5점" in badges[1], f"국어 결과: 자가 체크 점수 뱃지 {badges}")
    score_txt = page.inner_text(".score-big").replace("\n", " ")
    check("10.5" in score_txt and "14" in score_txt, f"국어 결과: 자가 체크 후 총점 10.5/14 — '{score_txt}'")
    check("자가 체크" in page.inner_text("#report-text") or "자가 체크" in page.evaluate("document.getElementById('report-text').textContent"), "국어 결과: 복사 미리보기에 자가 체크 반영")

    page.locator('section.card[aria-label="단계별 정답률"]').scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    shot(page, "15-korean-result-bars-360.png")
    widths = [page.locator(".bar-fill").nth(k).evaluate("e => e.style.width") for k in range(4)]
    check(widths == ["100%", "100%", "67%", "50%"], f"국어 결과: 단계별 막대 너비 {widths}")
    check("탄탄한데" in page.inner_text(".diag-headline") and "비문학·서술형" in page.inner_text(".diag-headline"), f"국어 결과: 진단 — '{page.inner_text('.diag-headline')}'")

    page.locator('[data-action="toggle-all-explain"]').click()
    page.wait_for_timeout(150)
    check(page.locator(".review-item[open]").count() == 14, "국어 결과: 전 문항 해설 14개 열림")
    page.locator(".review-item").nth(12).scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    shot(page, "16-korean-result-review-360.png")

    page.locator('[data-action="copy-result"]').scroll_into_view_if_needed()
    page.locator('[data-action="copy-result"]').click()
    page.wait_for_timeout(300)
    clip = page.evaluate("navigator.clipboard.readText()")
    open(os.path.join(OUT, "copied-korean.txt"), "w", encoding="utf-8").write(clip)
    check("국어 계단식 레테" in clip and "총점: 10.5 / 14점" in clip, "국어 결과: 복사 텍스트 총점 10.5/14")
    check("[서술형 답안]" in clip and essay13[:20] in clip and "모범 답안:" in clip, "국어 결과: 복사 텍스트에 서술형 답안·모범 답안")
    check("자가 체크 상 · 1점" in clip and "자가 체크 중 · 0.5점" in clip, "국어 결과: 복사 텍스트에 서술형 자가 점수")
    shot(page, "17-korean-copied-360.png")
    clear_toast(page)

    # 홈 → 최근 결과 다시 보기 (국어)
    page.locator('[data-action="home"]').click()
    page.wait_for_timeout(200)
    check(page.locator(".last-btn").count() == 2, "홈: 최근 결과 카드 2개(과학·국어)")
    shot(page, "home-after-both-360.png", full=True)
    page.locator('.last-btn[data-subject="korean"]').click()
    page.wait_for_selector(".result-hero")
    page.wait_for_timeout(200)
    check("10.5" in page.inner_text(".score-big").replace("\n", " "), "최근 결과 다시 보기: 저장된 점수 복원")
    page.locator('[data-action="home"]').click()

    # 다크 모드 홈
    page.emulate_media(color_scheme="dark")
    page.wait_for_timeout(200)
    shot(page, "21-dark-home-360.png", full=True)
    page.emulate_media(color_scheme="light")

    check(len(errs) == 0, f"콘솔/페이지 오류 없음 (ctx1) — {errs[:3]}")
    ctx1.close()

    # ═══════════════ 4) 잘못된 Gemini 키 → AI 채점 오류 안내 + 자가 체크 폴백 ═══════════════
    fake_init = """try{localStorage.setItem('c15_gemini_key','AIzaSyFAKEKEYFORQATESTONLY_1234567890');}catch(e){}
    (function(){ const _f = window.fetch.bind(window); window.fetch = async function(){ const a = arguments;
      if (String(a[0]||'').indexOf('generativelanguage') >= 0) await new Promise(function(r){ setTimeout(r, 1200); });
      return _f.apply(window, a); }; })();"""
    ctx2 = make_ctx(b, init_script=fake_init)
    page2 = ctx2.new_page()
    errs2 = []
    page2.on("pageerror", lambda e: errs2.append(str(e)))
    page2.goto(BASE, wait_until="networkidle")
    page2.wait_for_timeout(300)
    check("저장됨 · 끝 4자리 7890" in page2.inner_text("#key-panel > summary"), "키 있는 상태: 홈에 저장됨 표시")
    page2.locator('.subject-card.kor').click()
    page2.wait_for_selector(".q-card")
    for n in range(1, 15):
        if n == 13:
            page2.fill("#essay-input", essay13)
        elif n == 14:
            page2.fill("#essay-input", essay14)
        else:
            page2.locator(".opt").first.click()
        if n < 14:
            page2.locator(".quiz-foot .btn.primary").click()
            page2.wait_for_timeout(30)
    page2.locator(".quiz-foot .btn.primary").click()
    page2.wait_for_selector(".result-hero")
    page2.wait_for_timeout(150)
    check(page2.locator("#ai-banner.loading").count() == 1, "AI 채점: 제출 직후 '채점 중' 배너")
    page2.screenshot(path=os.path.join(OUT, "22-korean-ai-loading-360.png"))
    # 잘못된 키 → 400 오류가 떠서 자가 체크 폴백
    page2.wait_for_selector("#ai-banner.err", timeout=30000)
    err_banner = page2.inner_text("#ai-banner")
    check("AI 채점에 실패했어" in err_banner and ("API 키" in err_banner or "Gemini" in err_banner), f"AI 채점 오류: 안내 문구 — '{err_banner[:90]}'")
    check(page2.locator("input[data-action='essay-check']").count() == 6, "AI 채점 오류: 자가 체크 체크박스 6개(2문항×3기준) 폴백 표시")
    page2.locator("#ai-banner").scroll_into_view_if_needed()
    page2.wait_for_timeout(300)
    page2.screenshot(path=os.path.join(OUT, "23-korean-ai-error-360.png"))
    check(len(errs2) == 0, f"콘솔/페이지 오류 없음 (ctx2) — {errs2[:3]}")
    ctx2.close()
    b.close()
srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
for f in failed:
    print("  FAILED:", f)
print("screenshots:", sorted(os.listdir(OUT)))
if failed:
    raise SystemExit(1)
