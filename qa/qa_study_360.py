#!/usr/bin/env python3
"""study-lab 개념·연습 공부 모드 360px QA
- 과학 6단원(SC101~SC130) · 국어 4세트(KR101~KR116) 흐름 검증 + 스크린샷
- 실행: QA_OUT=... CHROME_PATH=... python3 qa/qa_study_360.py
"""
import http.server, threading, functools, os, json, time
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-study-shots")
PORT = int(os.environ.get("QA_PORT") or 8766)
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

def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(260)

def make_ctx(b, init_script=None):
    ctx = b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"]) if EXE else p.chromium.launch(args=["--no-sandbox"])

    # ═══════════════ 1) 홈 탭 → 과학 공부 모드 ═══════════════
    ctx1 = make_ctx(b)
    page = ctx1.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(300)

    check(page.locator(".home-tab").count() == 2, "홈: 2탭(레벨테스트 / 개념·연습 공부)")
    check(page.locator(".subject-card").count() == 2, "홈(레벨테스트 탭): 기존 과목 카드 2개 유지")
    check("active" in (page.locator('.home-tab[data-tab="test"]').get_attribute("class") or ""), "홈: 기본은 레벨테스트 탭")
    shot(page, "30-study-home-test-360.png")

    page.locator('.home-tab[data-tab="study"]').click()
    page.wait_for_timeout(250)
    check(page.locator(".study-card").count() == 2, "홈(개념·연습 공부 탭): 공부 카드 2개")
    check(page.locator('[data-study-open="science"]').count() == 1 and page.locator('[data-study-open="korean"]').count() == 1, "홈: 과학/국어 공부 카드 버튼")
    check("푼 문항 0/30" in page.inner_text('[data-study-open="science"]'), "홈: 과학 진행률 표시(0/30)")
    check("객관식 0/12" in page.inner_text('[data-study-open="korean"]'), "홈: 국어 진행률 표시")
    no_overflow(page, "홈(공부 탭)")
    shot(page, "31-study-home-360.png")

    # 과학 1단원
    page.locator('[data-study-open="science"]').click()
    page.wait_for_selector(".concept-card")
    page.wait_for_timeout(200)
    check("STUDY MODE" in page.inner_text(".study-kicker"), "과학: 공부 모드 헤더")
    check("생물의 다양성" in page.inner_text(".cc-title"), "과학 1단원: 개념 카드 제목 '생물의 다양성'")
    check(page.locator(".unit-tab").count() == 6, "과학: 단원 탭 6개")
    check(page.locator(".cc-diagram svg").count() == 1, "과학 1단원: SVG 도식 표시")
    check(page.locator(".q-item").count() == 5, "과학 1단원: 확인 퀴즈 5문항")
    codes = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(5)]
    check(codes == ["SC101", "SC102", "SC103", "SC104", "SC105"], f"과학 1단원: 문항 코드 {codes}")
    check(page.locator(".cc-caution").count() == 1 and "헷갈리기 쉬운 포인트" in page.inner_text(".cc-caution"), "과학 1단원: 헷갈리기 쉬운 포인트")
    no_overflow(page, "과학 1단원")
    shot(page, "32-study-sci-unit1-360.png")

    # SC101: 해설 게이팅(힌트 먼저) → 오답 선택 → 해설 → 다시 풀기
    q1 = page.locator('.q-item[data-code="SC101"]')
    q1.locator('[data-st-action="sci-explain"]').click()
    page.wait_for_timeout(150)
    check(q1.locator(".qi-hint").count() == 1 and q1.locator(".qi-explain").count() == 0, "SC101: 해설 클릭 시 힌트를 먼저 표시")
    q1.locator('[data-st-action="sci-explain"]').click()
    page.wait_for_timeout(150)
    check(q1.locator(".qi-explain").count() == 1, "SC101: 해설 두 번째 클릭 시 전체 해설 표시")
    check("지렁이" in q1.locator(".qi-explain").inner_text(), "SC101: 해설에 근거(지렁이) 포함")
    # 오답(0번 고래) 선택
    q1.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(180)
    q1 = page.locator('.q-item[data-code="SC101"]')
    check("wrong" in (q1.get_attribute("class") or ""), "SC101: 오답 즉시 채점(테두리 wrong)")
    check("아쉬워" in q1.locator(".qi-result").inner_text() and "정답은 ④" in q1.locator(".qi-result").inner_text(), "SC101: 오답 결과 안내 + 정답 표시")
    check(q1.locator('.opt[data-i="3"].correct').count() == 1 and q1.locator('.opt[data-i="0"].wrong').count() == 1, "SC101: 정답/내 답 선지 색 구분")
    no_overflow(page, "과학 1단원 오답 후")
    shot(page, "33-study-sci-sc101-answered-360.png")
    # 다시 풀기 → 정답(3번 지렁이... SC101 정답은 index 3) 고르기
    q1.locator('[data-st-action="sci-reset"]').click()
    page.wait_for_timeout(150)
    check(page.locator('.q-item[data-code="SC101"] .qi-result').count() == 0, "SC101: 다시 풀기 → 채점 초기화")
    page.locator('.q-item[data-code="SC101"] .opt[data-i="3"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="SC101"] .qi-result').inner_text(), "SC101: 정답 선택 → 즉시 정답 표시")
    # SC102 정답(3) 선택
    page.locator('.q-item[data-code="SC103"] .opt[data-i="2"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="SC103"] .qi-result').inner_text(), "SC103: 5계 분류 정답(균계) 즉시 채점")

    # 힌트 버튼
    q2 = page.locator('.q-item[data-code="SC102"]')
    q2.locator('[data-st-action="sci-hint"]').click()
    page.wait_for_timeout(150)
    check(page.locator('.q-item[data-code="SC102"] .qi-hint').count() == 1, "SC102: 1단계 힌트 보기 동작")

    # AI에게 더 물어보기 모달 (키 없음 상태)
    page.locator('.q-item[data-code="SC102"] [data-st-action="sci-ask"]').click()
    page.wait_for_selector(".ask-modal")
    check("SC102" in page.inner_text(".ask-ctx"), "AI 질문 모달: 문항 컨텍스트(SC102) 표시")
    check(page.locator("#ask-key-input").count() == 1, "AI 질문 모달: 키 없음 → 인라인 키 입력칸 표시")
    check(page.locator(".ask-chip").count() == 3, "AI 질문 모달: 추천 질문 칩 3개")
    page.locator(".ask-chip").first.click()
    page.wait_for_timeout(80)
    check(page.input_value("#ask-input") == "이 개념을 더 쉽게 설명해 줘", "AI 질문 모달: 추천 질문 탭 → 입력칸 채움")
    clear_toast(page)
    shot(page, "34-study-sci-ask-modal-360.png", full=False)
    page.locator('.ask-modal [data-st-action="ask-close"]').first.click()
    page.wait_for_timeout(100)
    check(page.locator(".ask-modal").count() == 0, "AI 질문 모달: 닫기 동작")

    # 다른 단원 탭 이동: 2단원·3단원(그래프)·6단원(지구 내부)
    page.locator('.unit-tab[data-i="1"]').click()
    page.wait_for_timeout(180)
    check("물질의 상태 변화" in page.inner_text(".cc-title"), "과학 2단원 이동: 물질의 상태 변화")
    codes2 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(5)]
    check(codes2[0] == "SC106" and codes2[4] == "SC110", f"과학 2단원 코드 SC106~SC110 — {codes2}")
    check(page.locator(".cc-diagram svg").count() == 1, "과학 2단원: 입자 배열 SVG")
    no_overflow(page, "과학 2단원")
    clear_toast(page)
    shot(page, "35-study-sci-unit2-360.png")

    page.locator('.unit-tab[data-i="2"]').click()
    page.wait_for_timeout(180)
    check("기체의 성질" in page.inner_text(".cc-title") and page.locator(".cc-diagram svg").count() == 1, "과학 3단원: 기체의 성질 + 보일·샤를 그래프 SVG")
    clear_toast(page)
    shot(page, "36-study-sci-unit3-360.png")

    page.locator('.unit-tab[data-i="5"]').click()
    page.wait_for_timeout(180)
    check("지권의 변화" in page.inner_text(".cc-title"), "과학 6단원 이동: 지권의 변화 & 광합성 기초")
    codes6 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(5)]
    check(codes6 == ["SC126", "SC127", "SC128", "SC129", "SC130"], f"과학 6단원 코드 SC126~SC130 — {codes6}")
    clear_toast(page)
    shot(page, "37-study-sci-unit6-360.png")

    # 다크 모드 스니펫
    page.emulate_media(color_scheme="dark")
    page.wait_for_timeout(200)
    shot(page, "38-study-dark-sci-360.png")
    page.emulate_media(color_scheme="light")
    page.wait_for_timeout(100)

    # ═══════════════ 2) 국어 공부 모드 ═══════════════
    page.locator('.study-head [data-st-action="home"]').click()
    page.wait_for_selector('[data-study-open="korean"]')
    page.wait_for_timeout(200)
    check("active" in (page.locator('.home-tab[data-tab="study"]').get_attribute("class") or ""), "홈 복귀: 개념·연습 공부 탭 유지")
    check("푼 문항 2/30" in page.inner_text('[data-study-open="science"]'), "홈: 과학 진행률 반영(푼 문항 2/30)")

    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(200)
    check("롤스" in page.inner_text(".study-title"), "국어 1세트: 헤더에 롤스 세트 표시")
    check(page.locator(".unit-tab").count() == 4, "국어: 세트 탭 4개")
    check(page.locator(".study-passage .para").count() == 4, "국어 1세트: 문단 4개 + 문단 번호")
    paras = page.locator(".study-passage .para .para-text")
    body_len = sum(len(paras.nth(i).inner_text()) for i in range(4))
    check(700 <= body_len <= 1100, f"국어 1세트: 지문 분량 확인 ({body_len}자, 공백 포함)")
    kw = page.locator(".study-passage .kw-mark").count()
    check(kw >= 4, f"국어 1세트: 핵심어 하이라이트 {kw}개")
    check(page.locator(".q-item").count() == 4, "국어 1세트: 객관식 3 + 서술형 1")
    kcodes = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(4)]
    check(kcodes == ["KR101", "KR102", "KR103", "KR104"], f"국어 1세트 코드 {kcodes}")
    check(page.locator(".q-item .box").count() == 1, "국어 1세트: 〈보기〉 명제 박스 표시")
    no_overflow(page, "국어 1세트")
    clear_toast(page)
    shot(page, "39-study-kor-set1-360.png")

    # 문단 하이라이트 토글 + 메모
    page.locator(".study-passage .para").nth(1).locator(".para-text").click()
    page.wait_for_timeout(200)
    check("hl" in (page.locator(".study-passage .para").nth(1).get_attribute("class") or ""), "국어: 문단 탭 → 노란색 핵심 표시")
    page.locator(".study-passage .para").nth(0).locator(".para-memo > summary").click()
    page.wait_for_timeout(100)
    memo_inp = page.locator(".study-passage .para").nth(0).locator(".para-memo-input")
    memo_inp.fill("롤스: 자기 처지를 모르는 상태에서 규칙 고르기")
    page.wait_for_timeout(100)
    saved_memo = page.evaluate("JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').memos")
    check(saved_memo and saved_memo.get("KR1", {}).get("0", "").startswith("롤스:"), "국어: 문단 메모 localStorage 저장")

    # KR101 정답(3) 선택
    page.locator('.q-item[data-code="KR101"] .opt[data-i="3"]').click()
    page.wait_for_timeout(200)
    check("정답!" in page.locator('.q-item[data-code="KR101"] .qi-result').inner_text(), "KR101: 정답 즉시 채점")
    check(page.evaluate("document.querySelector('.study-passage .para .para-memo-input').value").startswith("롤스:"), "국어: 채점 후 재렌더에도 메모 유지")
    check("hl" in (page.locator(".study-passage .para").nth(1).get_attribute("class") or ""), "국어: 재렌더 후 문단 하이라이트 유지")

    # KR102 힌트 게이팅
    q102 = page.locator('.q-item[data-code="KR102"]')
    q102.locator('[data-st-action="kor-explain"]').click()
    page.wait_for_timeout(150)
    check(q102.locator(".qi-hint").count() == 1 and q102.locator(".qi-explain").count() == 0, "KR102: 해설 클릭 시 힌트 먼저")
    q102.locator('[data-st-action="kor-explain"]').click()
    page.wait_for_timeout(150)
    check(q102.locator(".qi-explain").count() == 1, "KR102: 해설 두 번째 클릭 시 표시")
    q102.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="KR102"] .qi-result').inner_text(), "KR102: 명제 O/X 정답 즉시 채점")

    # KR103 정답(0) 선택, KR104 서술형: 키 없음 → 자가 체크
    page.locator('.q-item[data-code="KR103"] .opt[data-i="0"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="KR103"] .qi-result').inner_text(), "KR103: 논리 적용 정답 즉시 채점")

    essay_ans = "무지의 베일 뒤에서는 사람들이 자신이 부자인지 가난한지, 재능이 많은지 없는지 모른다. 그래서 자기 처지를 모르는 합리적인 사람은 가장 형편이 나쁜 사람에게도 이득이 되는 차등의 원칙과 평등한 자유의 원칙을 고르게 된다."
    page.locator("#essay-KR104").fill(essay_ans)
    page.wait_for_timeout(120)
    check(page.evaluate("JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').essays.KR104") == essay_ans, "KR104: 서술형 답안 localStorage 자동 저장")
    check("자" in page.inner_text("#essay-count-KR104"), "KR104: 글자 수 표시")
    page.locator('.q-item[data-code="KR104"] [data-st-action="kor-grade"]').click()
    page.wait_for_timeout(250)
    check("Gemini 키가 없어" in page.inner_text('.q-item[data-code="KR104"]'), "KR104: 키 없음 → 자가 채점 안내")
    check(page.locator('.q-item[data-code="KR104"] input[data-st-change="kor-self"]').count() == 3, "KR104: 자가 체크 기준 3개")
    for ci in (0, 1):
        page.locator(f'.q-item[data-code="KR104"] input[data-st-change="kor-self"][data-ci="{ci}"]').check()
        page.wait_for_timeout(120)
    check("중 · 0.5점" in page.locator('.q-item[data-code="KR104"] .grade-badge').inner_text(), "KR104: 자가 체크 2개 → 중 · 0.5점")
    no_overflow(page, "국어 1세트 서술형 자가채점")
    clear_toast(page)
    shot(page, "40-study-kor-essay-selfcheck-360.png")

    # 세트 이동: 4세트(벤야민) 확인
    page.locator('.unit-tab[data-i="3"]').click()
    page.wait_for_timeout(200)
    check("벤야민" in page.inner_text(".study-title"), "국어 4세트 이동: 벤야민")
    k4 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(4)]
    check(k4 == ["KR113", "KR114", "KR115", "KR116"], f"국어 4세트 코드 {k4}")
    no_overflow(page, "국어 4세트")
    clear_toast(page)
    shot(page, "41-study-kor-set4-360.png")

    # 페이지 새로고침 → 진행률/탭/답 유지
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(350)
    check("active" in (page.locator('.home-tab[data-tab="study"]').get_attribute("class") or ""), "새로고침: 개념·연습 공부 탭 유지")
    sci_card = page.inner_text('[data-study-open="science"]')
    check("푼 문항 2/30" in sci_card and "맞힌 문항 2/30" in sci_card, f"새로고침: 과학 진행률 유지 — '{sci_card.splitlines()[-2] if len(sci_card.splitlines())>1 else sci_card[:60]}'")
    kor_card = page.inner_text('[data-study-open="korean"]')
    check("객관식 3/12" in kor_card and "서술형 첨삭 1/4" in kor_card, "새로고침: 국어 진행률 유지(객관식 3/12 · 서술형 첨삭 1/4)")
    check(len(errs) == 0, f"콘솔/페이지 오류 없음 (ctx1) — {errs[:3]}")
    ctx1.close()

    # ═══════════════ 3) Gemini 모의 응답: 국어 AI 첨삭 + 과학 AI 질문 ═══════════════
    fake_init = "try{localStorage.setItem('c15_gemini_key','AIzaSyFAKEKEYFORQATESTONLY_1234567890');}catch(e){}"
    ctx2 = make_ctx(b, init_script=fake_init)
    page2 = ctx2.new_page()
    errs2 = []
    page2.on("pageerror", lambda e: errs2.append(str(e)))
    page2.on("console", lambda m: errs2.append(m.text) if m.type == "error" else None)
    calls = {"grade": 0, "ask": 0}

    def mock_gemini(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"})
            return
        body = req.post_data or ""
        if "국어 서술형 채점" in body:
            calls["grade"] += 1
            inner = {"level": "상", "score": 1, "criteria": [
                {"index": 1, "met": True, "note": "처지를 모른다고 설명함"},
                {"index": 2, "met": True, "note": "불리한 원칙을 피한다고 서술함"},
                {"index": 3, "met": True, "note": "차등의 원칙·평등한 자유의 원칙을 근거로 들었음"}],
                "feedback": "지문의 핵심 개념을 근거로 잘 설명했어! 문장을 조금 더 짧게 다듬으면 완벽해."}
        else:
            calls["ask"] += 1
            inner = {"answer": "고래는 물속에 살지만 아가미가 아니라 폐로 숨 쉬고, 새끼를 낳아 젖을 먹이는 포유류라서 척추동물이야."}
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps(inner, ensure_ascii=False)}]}}]}
        route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"}, body=json.dumps(payload, ensure_ascii=False))

    page2.route("**/generativelanguage.googleapis.com/**", mock_gemini)
    page2.goto(BASE + "?mode=study", wait_until="networkidle")
    page2.wait_for_timeout(300)
    check("active" in (page2.locator('.home-tab[data-tab="study"]').get_attribute("class") or ""), "딥링크 ?mode=study: 공부 탭으로 시작")
    check("저장됨 · 끝 4자리 7890" in page2.inner_text("#key-panel > summary"), "키 있는 상태: 홈 키 패널에 저장됨 표시")

    page2.locator('[data-study-open="korean"]').click()
    page2.wait_for_selector(".study-passage")
    page2.locator("#essay-KR104").fill(essay_ans)
    page2.wait_for_timeout(120)
    page2.locator('.q-item[data-code="KR104"] [data-st-action="kor-grade"]').click()
    page2.wait_for_selector('.q-item[data-code="KR104"] .ai-box.ok', timeout=8000)
    page2.wait_for_timeout(200)
    ai_txt = page2.locator('.q-item[data-code="KR104"] .ai-box.ok').inner_text()
    check("AI 첨삭" in ai_txt and "문장을 조금 더 짧게" in ai_txt, "국어 서술형 AI 첨삭: 피드백 표시")
    check(page2.locator('.q-item[data-code="KR104"] .crit-mark.ok').count() == 3, "국어 서술형 AI 첨삭: 채점 기준 3개 ✓")
    check("상 · 1점" in page2.locator('.q-item[data-code="KR104"] .grade-badge').inner_text(), "국어 서술형 AI 첨삭: 상 · 1점 뱃지")
    check(calls["grade"] == 1, f"국어 서술형 AI 첨삭: Gemini 요청 1회 — {calls}")
    gb = page2.locator('.q-item[data-code="KR104"]')
    gb.scroll_into_view_if_needed()
    page2.wait_for_timeout(200)
    shot(page2, "42-study-kor-ai-grade-360.png", full=False)
    no_overflow(page2, "국어 AI 첨삭")

    # 과학 AI에게 더 물어보기 (모의 응답)
    page2.locator('.study-head [data-st-action="home"]').click()
    page2.wait_for_selector('[data-study-open="science"]')
    page2.locator('[data-study-open="science"]').click()
    page2.wait_for_selector(".concept-card")
    page2.locator('.q-item[data-code="SC102"] [data-st-action="sci-ask"]').click()
    page2.wait_for_selector(".ask-modal")
    check(page2.locator("#ask-key-input").count() == 0, "AI 질문 모달(키 있음): 키 입력칸 없음")
    page2.locator("#ask-input").fill("왜 고래가 척추동물이야?")
    page2.locator('.ask-modal [data-st-action="ask-send"]').click()
    page2.wait_for_selector(".ask-answer", timeout=8000)
    page2.wait_for_timeout(150)
    ans_txt = page2.inner_text(".ask-answer")
    check("포유류라서 척추동물" in ans_txt, "과학 AI 질문: 모의 응답 표시")
    check(calls["ask"] == 1, f"과학 AI 질문: Gemini 요청 1회 — {calls}")
    shot(page2, "43-study-sci-ai-answer-360.png", full=False)
    page2.locator('.ask-modal [data-st-action="ask-close"]').first.click()
    page2.wait_for_timeout(100)

    # 키 저장 상태에서 첫 진입(새 문항)에서도 AI 버튼 정상 (요청 본문에 지문 포함 확인용)
    check(len(errs2) == 0, f"콘솔/페이지 오류 없음 (ctx2) — {errs2[:3]}")
    ctx2.close()

    # ═══════════════ 4) 딥링크 (?study=science&code=SC106 / #KR113) ═══════════════
    ctx3 = make_ctx(b)
    page3 = ctx3.new_page()
    errs3 = []
    page3.on("pageerror", lambda e: errs3.append(str(e)))
    page3.goto(BASE + "?study=science&code=SC106", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="SC106"]')
    page3.wait_for_timeout(300)
    check("물질의 상태 변화" in page3.inner_text(".cc-title"), "딥링크 ?study=science&code=SC106 → 과학 2단원 바로 열기")
    check(page3.locator('.q-item[data-code="SC106"]').count() == 1, "딥링크: SC106 문항 위치 표시")
    no_overflow(page3, "딥링크 과학 2단원")
    shot(page3, "44-study-deeplink-360.png")

    page3.goto(BASE + "?code=KR113", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="KR113"]')
    page3.wait_for_timeout(300)
    check("벤야민" in page3.inner_text(".study-title"), "딥링크 ?code=KR113 → 국어 4세트(벤야민) 바로 열기")
    check(len(errs3) == 0, f"콘솔/페이지 오류 없음 (ctx3) — {errs3[:2]}")
    ctx3.close()
    b.close()
srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
for f in failed:
    print("  FAILED:", f)
print("screenshots:", sorted(n for n in os.listdir(OUT) if n.startswith(("30-", "31-", "32-", "33-", "34-", "35-", "36-", "37-", "38-", "39-", "40-", "41-", "42-", "43-", "44-"))))
if failed:
    raise SystemExit(1)
