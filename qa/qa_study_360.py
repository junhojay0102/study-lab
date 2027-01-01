#!/usr/bin/env python3
"""study-lab 개념·연습 공부 모드 360px QA (레벨테스트 제거 후)
- 홈(탭 없이 공부 카드 2개) · 과학 11단원(SC101~SC130 + 보강 SC201~SC220 50문항) · 국어 12세트(KR101~KR116 · KR201~KR216 · KR301~KR316 48문항)
- 테마 토글(자동/라이트/다크) · Gemini 키 패널(keys.enc.json) · 딥링크(?code=SC101/KR101)
- 데스크톱 뷰포트 · 콘솔/페이지 오류 0건
- 실행: QA_OUT=... CHROME_PATH=... python3 qa/qa_study_360.py
"""
import http.server, threading, functools, os, json, base64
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

def dismiss_poca(page):
    """정답을 처음 맞히면 뜨는 포카 조각 팝업(#poca-root)을 닫는다."""
    if page.locator("#poca-root [data-poca-action]").count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(130)

def make_ctx(b, init_script=None, width=360, height=780, mobile=True):
    ctx = b.new_context(viewport={"width": width, "height": height},
                        device_scale_factor=2 if mobile else 1,
                        is_mobile=mobile, has_touch=mobile, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx

def api_stub(route):
    """api.github.com 고정 — 실제 sync-data/data/progress.json(사용자 진도)을 읽어 테스트 상태가 오염되지 않게."""
    req = route.request
    cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=cors); return
    route.fulfill(status=200, content_type="application/json", headers=cors,
                  body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()}))


def bg(page):
    return page.evaluate("getComputedStyle(document.body).backgroundColor")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"]) if EXE else p.chromium.launch(args=["--no-sandbox"])

    # ═══════════════ 1) 홈(공부 전용) → 테마 토글 → 키 패널 ═══════════════
    ctx1 = make_ctx(b)
    page = ctx1.new_page()
    page.route("https://api.github.com/**", api_stub)
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(350)

    check(page.locator(".home-tab").count() == 0 and page.locator(".home-tabs").count() == 0, "홈: 탭 바 제거됨 (탭 전환 없음)")
    check(page.locator(".subject-card").count() == 4 and page.locator(".study-card").count() == 4, "홈: 공부 카드 4개(과학·국어·漢 독해 한자·도형) 바로 표시")
    check(page.locator('[data-study-open="science"]').count() == 1 and page.locator('[data-study-open="korean"]').count() == 1, "홈: 과학/국어 공부 카드 버튼")
    sci_card = page.inner_text('[data-study-open="science"]')
    kor_card = page.inner_text('[data-study-open="korean"]')
    check("과학 · 개념 1회독 + 취약 보강" in sci_card and "11단원 · 50문항" in sci_card and "푼 문항 0/50" in sci_card, "홈: 과학 카드(개념 1회독 + 취약 보강·11단원 50문항·진행률 0/50)")
    check("국어 · 탈내신 교양 비문학" in kor_card and "12세트 · 48문항" in kor_card and "객관식 0/36" in kor_card and "서술형 첨삭 0/12" in kor_card, "홈: 국어 카드(교양 비문학·12세트 48문항·진행률)")
    check(page.evaluate("window.SCIENCE_TEST === undefined && window.KOREAN_TEST === undefined"), "레벨테스트 데이터(SCIENCE_TEST/KOREAN_TEST) 미로드")
    title = page.title()
    desc = page.locator('meta[name="description"]').get_attribute("content") or ""
    body_txt = page.inner_text("body")
    for word in ("레벨테스트", "레테", "계단식"):
        check(word not in title and word not in desc and word not in body_txt and word not in page.content().replace("study_lab", ""), f"홈: '{word}' 문구 없음 (title·description·본문)")
    no_overflow(page, "홈")
    shot(page, "home-study-only-360.png")

    # 테마 토글: 자동 → 라이트 → 다크 → 자동
    tbtn = page.locator("#theme-toggle")
    check(tbtn.inner_text().strip() == "🌓 자동", f"테마: 기본 자동 — '{tbtn.inner_text().strip()}'")
    page.emulate_media(color_scheme="dark")
    page.wait_for_timeout(120)
    check(bg(page) == "rgb(19, 21, 26)", f"테마: 자동 + OS 다크 → 다크 배경 ({bg(page)})")
    page.emulate_media(color_scheme="light")
    page.wait_for_timeout(120)
    check(bg(page) == "rgb(244, 241, 234)", f"테마: 자동 + OS 라이트 → 라이트 배경 ({bg(page)})")
    tbtn.click(); page.wait_for_timeout(120)
    check(tbtn.inner_text().strip() == "☀️ 라이트" and page.evaluate("document.documentElement.getAttribute('data-theme')") == "light", "테마: 클릭 → 라이트")
    page.emulate_media(color_scheme="dark"); page.wait_for_timeout(120)
    check(bg(page) == "rgb(244, 241, 234)", f"테마: 라이트 고정은 OS 다크에서도 라이트 ({bg(page)})")
    shot(page, "theme-light-360.png")
    tbtn.click(); page.wait_for_timeout(150)
    check(tbtn.inner_text().strip() == "🌙 다크" and page.evaluate("document.documentElement.getAttribute('data-theme')") == "dark", "테마: 클릭 → 다크")
    check(bg(page) == "rgb(19, 21, 26)", f"테마: 다크 배경 적용 ({bg(page)})")
    check(page.locator("#theme-color").get_attribute("content") == "#13151a", "테마: theme-color 메타 다크로 변경")
    shot(page, "theme-dark-360.png")
    # 새로고침 후에도 다크 유지(헤드 스니펫이 먼저 적용)
    page.reload(wait_until="networkidle"); page.wait_for_timeout(300)
    check(page.evaluate("document.documentElement.getAttribute('data-theme')") == "dark" and page.locator("#theme-toggle").inner_text().strip() == "🌙 다크", "테마: 새로고침 후 다크 유지")
    page.locator("#theme-toggle").click(); page.wait_for_timeout(150)
    check(page.locator("#theme-toggle").inner_text().strip() == "🌓 자동" and page.evaluate("document.documentElement.getAttribute('data-theme')") is None, "테마: 다시 클릭 → 자동 복귀")
    page.emulate_media(color_scheme="light"); page.wait_for_timeout(100)

    # 키 패널: 저장소 keys.enc.json 감지 + 틀린 비밀번호 오류 + 붙여넣기 복호화 왕복 + 삭제
    page.locator("#key-panel > summary").click()
    page.wait_for_timeout(250)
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
    shot(page, "key-panel-360.png")
    page.locator('[data-action="key-delete"]').click()
    page.wait_for_timeout(200)
    check(page.evaluate("localStorage.getItem('c15_gemini_key')") is None, "키 패널: 저장한 키 삭제")
    clear_toast(page)
    page.locator("#key-panel > summary").click()  # 닫기
    page.wait_for_timeout(150)

    # ═══════════════ 2) 과학 공부 모드 ═══════════════
    page.locator('[data-study-open="science"]').click()
    page.wait_for_selector(".concept-card")
    page.wait_for_timeout(200)
    check("STUDY MODE" in page.inner_text(".study-kicker"), "과학: 공부 모드 헤더")
    check("생물의 다양성" in page.inner_text(".cc-title"), "과학 1단원: 개념 카드 제목 '생물의 다양성'")
    check(page.locator(".unit-tab").count() == 11, "과학: 단원 탭 11개 (중1 6 + 취약 보강 5)")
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
    q1.locator('.opt[data-i="0"]').click()
    page.wait_for_timeout(180)
    q1 = page.locator('.q-item[data-code="SC101"]')
    check("wrong" in (q1.get_attribute("class") or ""), "SC101: 오답 즉시 채점(테두리 wrong)")
    check("아쉬워" in q1.locator(".qi-result").inner_text() and "정답은 ④" in q1.locator(".qi-result").inner_text(), "SC101: 오답 결과 안내 + 정답 표시")
    check(q1.locator('.opt[data-i="3"].correct').count() == 1 and q1.locator('.opt[data-i="0"].wrong').count() == 1, "SC101: 정답/내 답 선지 색 구분")
    no_overflow(page, "과학 1단원 오답 후")
    shot(page, "33-study-sci-sc101-answered-360.png")
    q1.locator('[data-st-action="sci-reset"]').click()
    page.wait_for_timeout(150)
    check(page.locator('.q-item[data-code="SC101"] .qi-result').count() == 0, "SC101: 다시 풀기 → 채점 초기화")
    page.locator('.q-item[data-code="SC101"] .opt[data-i="3"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="SC101"] .qi-result').inner_text(), "SC101: 정답 선택 → 즉시 정답 표시")
    check(page.locator("#poca-root .poca-award").count() == 1, "SC101: 첫 정답 → 포카 조각 획득 팝업 표시")
    check(page.evaluate("Object.keys(JSON.parse(localStorage.getItem('study_lab_poca_v1')||'{}').awardedQuestions||{}).indexOf('SC101') >= 0"), "SC101: awardedQuestions에 1회 지급 기록")
    dismiss_poca(page)
    page.locator('.q-item[data-code="SC103"] .opt[data-i="2"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="SC103"] .qi-result').inner_text(), "SC103: 5계 분류 정답(균계) 즉시 채점")
    dismiss_poca(page)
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
    page.locator('.unit-tab[data-i="1"]').click(); page.wait_for_timeout(180)
    check("물질의 상태 변화" in page.inner_text(".cc-title"), "과학 2단원 이동: 물질의 상태 변화")
    codes2 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(5)]
    check(codes2[0] == "SC106" and codes2[4] == "SC110", f"과학 2단원 코드 SC106~SC110 — {codes2}")
    check(page.locator(".cc-diagram svg").count() == 1, "과학 2단원: 입자 배열 SVG")
    no_overflow(page, "과학 2단원")
    clear_toast(page)
    shot(page, "35-study-sci-unit2-360.png")

    page.locator('.unit-tab[data-i="2"]').click(); page.wait_for_timeout(180)
    check("기체의 성질" in page.inner_text(".cc-title") and page.locator(".cc-diagram svg").count() == 1, "과학 3단원: 기체의 성질 + 보일·샤를 그래프 SVG")
    clear_toast(page)
    shot(page, "36-study-sci-unit3-360.png")

    page.locator('.unit-tab[data-i="5"]').click(); page.wait_for_timeout(180)
    check("지권의 변화" in page.inner_text(".cc-title"), "과학 6단원 이동: 지권의 변화 & 광합성 기초")
    codes6 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(5)]
    check(codes6 == ["SC126", "SC127", "SC128", "SC129", "SC130"], f"과학 6단원 코드 SC126~SC130 — {codes6}")
    clear_toast(page)
    shot(page, "37-study-sci-unit6-360.png")

    # 다크 모드(OS 자동) 스니펫
    page.emulate_media(color_scheme="dark"); page.wait_for_timeout(200)
    check(bg(page) == "rgb(19, 21, 26)", f"다크 모드(자동): 과학 화면 다크 배경 ({bg(page)})")
    shot(page, "38-study-dark-sci-360.png")
    page.emulate_media(color_scheme="light"); page.wait_for_timeout(100)

    # ═══════════════ 3) 국어 공부 모드 ═══════════════
    page.locator('.study-head [data-st-action="home"]').click()
    page.wait_for_selector('[data-study-open="korean"]')
    page.wait_for_timeout(200)
    check(page.locator(".home-tab").count() == 0 and page.locator(".study-card").count() == 4, "홈 복귀: 탭 없이 공부 카드 4개")
    check("푼 문항 2/50" in page.inner_text('[data-study-open="science"]'), "홈: 과학 진행률 반영(푼 문항 2/50)")

    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(200)
    check("롤스" in page.inner_text(".study-title"), "국어 1세트: 헤더에 롤스 세트 표시")
    check(page.locator(".unit-tab").count() == 12, "국어: 세트 탭 12개 (시즌 1·2 8세트 + 시즌 3 4세트)")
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
    page.wait_for_timeout(450)  # 입력 저장 디바운스(300ms) + 여유
    saved_memo = page.evaluate("JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').memos")
    check(saved_memo and saved_memo.get("KR1", {}).get("0", "").startswith("롤스:"), "국어: 문단 메모 localStorage 저장")

    page.locator('.q-item[data-code="KR101"] .opt[data-i="3"]').click()
    page.wait_for_timeout(200)
    check("정답!" in page.locator('.q-item[data-code="KR101"] .qi-result').inner_text(), "KR101: 정답 즉시 채점")
    check(page.evaluate("document.querySelector('.study-passage .para .para-memo-input').value").startswith("롤스:"), "국어: 채점 후 재렌더에도 메모 유지")
    check("hl" in (page.locator(".study-passage .para").nth(1).get_attribute("class") or ""), "국어: 재렌더 후 문단 하이라이트 유지")
    dismiss_poca(page)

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
    dismiss_poca(page)

    page.locator('.q-item[data-code="KR103"] .opt[data-i="0"]').click()
    page.wait_for_timeout(150)
    check("정답!" in page.locator('.q-item[data-code="KR103"] .qi-result').inner_text(), "KR103: 논리 적용 정답 즉시 채점")
    dismiss_poca(page)

    essay_ans = "무지의 베일 뒤에서는 사람들이 자신이 부자인지 가난한지, 재능이 많은지 없는지 모른다. 그래서 자기 처지를 모르는 합리적인 사람은 가장 형편이 나쁜 사람에게도 이득이 되는 차등의 원칙과 평등한 자유의 원칙을 고르게 된다."
    page.locator("#essay-KR104").fill(essay_ans)
    page.wait_for_timeout(450)  # 입력 저장 디바운스(300ms) + 여유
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
    check(page.locator("#poca-root .poca-award").count() == 1, "KR104: 자가 채점 통과(0.5점) → 포카 조각 팝업 1회")
    dismiss_poca(page)
    no_overflow(page, "국어 1세트 서술형 자가채점")
    clear_toast(page)
    shot(page, "40-study-kor-essay-selfcheck-360.png")

    page.locator('.unit-tab[data-i="3"]').click(); page.wait_for_timeout(200)
    check("벤야민" in page.inner_text(".study-title"), "국어 4세트 이동: 벤야민")
    k4 = [page.locator(".q-item .qi-code").nth(i).inner_text().strip() for i in range(4)]
    check(k4 == ["KR113", "KR114", "KR115", "KR116"], f"국어 4세트 코드 {k4}")
    no_overflow(page, "국어 4세트")
    clear_toast(page)
    shot(page, "41-study-kor-set4-360.png")

    # 새로고침 → 진행률 유지(탭 없음)
    page.goto(BASE, wait_until="networkidle"); page.wait_for_timeout(350)
    check(page.locator(".home-tab").count() == 0 and page.locator(".study-card").count() == 4, "새로고침: 공부 홈 유지")
    sci_card = page.inner_text('[data-study-open="science"]')
    check("푼 문항 2/50" in sci_card and "맞힌 문항 2/50" in sci_card, "새로고침: 과학 진행률 유지(2/50)")
    kor_card = page.inner_text('[data-study-open="korean"]')
    check("객관식 3/36" in kor_card and "서술형 첨삭 1/12" in kor_card, "새로고침: 국어 진행률 유지(객관식 3/36 · 서술형 첨삭 1/12)")
    check(len(errs) == 0, f"콘솔/페이지 오류 없음 (ctx1) — {errs[:3]}")
    ctx1.close()

    # ═══════════════ 4) Gemini 모의 응답: 국어 AI 첨삭 + 과학 AI 질문 ═══════════════
    fake_init = "try{localStorage.setItem('c15_gemini_key','AIzaSyFAKEKEYFORQATESTONLY_1234567890');}catch(e){}"
    ctx2 = make_ctx(b, init_script=fake_init)
    page2 = ctx2.new_page()
    page2.route("https://api.github.com/**", api_stub)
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
    check(page2.locator(".home-tab").count() == 0 and page2.locator(".study-card").count() == 4, "딥링크 ?mode=study(호환): 공부 홈 바로 표시")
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
    check(page2.locator("#poca-root .poca-award").count() == 1, "KR104: AI 첨삭 통과(상·1점) → 포카 조각 팝업 1회")
    dismiss_poca(page2)
    gb = page2.locator('.q-item[data-code="KR104"]')
    gb.scroll_into_view_if_needed(); page2.wait_for_timeout(200)
    shot(page2, "42-study-kor-ai-grade-360.png", full=False)
    no_overflow(page2, "국어 AI 첨삭")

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
    check(len(errs2) == 0, f"콘솔/페이지 오류 없음 (ctx2) — {errs2[:3]}")
    ctx2.close()

    # ═══════════════ 5) 딥링크 (?code=SC101 / ?code=KR101 / ?study= / # / ?keys=1) ═══════════════
    ctx3 = make_ctx(b)
    page3 = ctx3.new_page()
    page3.route("https://api.github.com/**", api_stub)
    errs3 = []
    page3.on("pageerror", lambda e: errs3.append(str(e)))
    page3.on("console", lambda m: errs3.append(m.text) if m.type == "error" else None)

    page3.goto(BASE + "?code=SC101", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="SC101"]')
    page3.wait_for_timeout(300)
    check("생물의 다양성" in page3.inner_text(".cc-title"), "딥링크 ?code=SC101 → 과학 1단원 바로 열기")
    check(page3.locator('.q-item[data-code="SC101"]').count() == 1, "딥링크 ?code=SC101: 문항 위치 표시")
    no_overflow(page3, "딥링크 ?code=SC101")
    shot(page3, "44-study-deeplink-sc101-360.png")

    page3.goto(BASE + "?code=KR101", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="KR101"]')
    page3.wait_for_timeout(300)
    check("롤스" in page3.inner_text(".study-title"), "딥링크 ?code=KR101 → 국어 1세트(롤스) 바로 열기")
    check(page3.locator('.q-item[data-code="KR101"]').count() == 1, "딥링크 ?code=KR101: 문항 위치 표시")
    no_overflow(page3, "딥링크 ?code=KR101")
    shot(page3, "45-study-deeplink-kr101-360.png")

    page3.goto(BASE + "?code=KR104", wait_until="networkidle")
    page3.wait_for_selector('#essay-KR104')
    page3.wait_for_timeout(300)
    check("롤스" in page3.inner_text(".study-title") and page3.locator('#essay-KR104').count() == 1, "딥링크 ?code=KR104(OMR 서술형 링크) → 국어 1세트 서술형 문항 열기")

    page3.goto(BASE + "?study=science&code=SC106", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="SC106"]')
    page3.wait_for_timeout(250)
    check("물질의 상태 변화" in page3.inner_text(".cc-title"), "딥링크 ?study=science&code=SC106 → 과학 2단원")
    check(page3.locator('.q-item[data-code="SC106"]').count() == 1, "딥링크 ?code=SC106 문항 위치")

    page3.goto(BASE + "?code=KR113", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="KR113"]')
    page3.wait_for_timeout(250)
    check("벤야민" in page3.inner_text(".study-title"), "딥링크 ?code=KR113 → 국어 4세트(벤야민)")

    page3.goto(BASE + "?mode=study&study=korean", wait_until="networkidle")
    page3.wait_for_selector(".study-passage")
    page3.wait_for_timeout(250)
    check("롤스" in page3.inner_text(".study-title"), "딥링크 ?mode=study&study=korean(학습지 QR) → 국어 1세트")

    page3.goto(BASE + "?mode=study&study=science", wait_until="networkidle")
    page3.wait_for_selector(".concept-card")
    page3.wait_for_timeout(250)
    check("생물의 다양성" in page3.inner_text(".cc-title"), "딥링크 ?mode=study&study=science(학습지 QR) → 과학 1단원")

    page3.goto(BASE + "#SC106", wait_until="networkidle")
    page3.wait_for_selector('.q-item[data-code="SC106"]')
    page3.wait_for_timeout(250)
    check("물질의 상태 변화" in page3.inner_text(".cc-title"), "딥링크 #SC106 → 과학 2단원")

    page3.goto(BASE + "?keys=1", wait_until="networkidle")
    page3.wait_for_timeout(400)
    check(page3.evaluate("document.getElementById('key-panel') && document.getElementById('key-panel').open === true"), "딥링크 ?keys=1 → AI 키 패널 펼침")
    check(len(errs3) == 0, f"콘솔/페이지 오류 없음 (ctx3) — {errs3[:3]}")
    ctx3.close()

    # ═══════════════ 6) 데스크톱 뷰포트 (1280×900) ═══════════════
    ctx4 = make_ctx(b, width=1280, height=900, mobile=False)
    page4 = ctx4.new_page()
    page4.route("https://api.github.com/**", api_stub)
    errs4 = []
    page4.on("pageerror", lambda e: errs4.append(str(e)))
    page4.on("console", lambda m: errs4.append(m.text) if m.type == "error" else None)
    page4.goto(BASE, wait_until="networkidle")
    page4.wait_for_timeout(350)
    check(page4.locator(".study-card").count() == 4 and page4.locator(".home-tab").count() == 0, "데스크톱: 공부 홈 카드 3개(탭 없음)")
    box = page4.locator("#app").bounding_box()
    check(box and box["width"] <= 520 and box["x"] > 0, f"데스크톱: 앱 폭 520px 이하 중앙 정렬 (w={box['width']:.0f}, x={box['x']:.0f})")
    sw = page4.evaluate("document.documentElement.scrollWidth")
    check(sw <= 1280, f"데스크톱: 가로 넘침 없음 (scrollWidth={sw})")
    shot(page4, "46-desktop-home.png")
    page4.locator('[data-study-open="science"]').click()
    page4.wait_for_selector(".concept-card"); page4.wait_for_timeout(200)
    check(page4.locator(".q-item").count() == 5, "데스크톱: 과학 1단원 개념 카드 + 확인 5문항")
    shot(page4, "47-desktop-sci-unit1.png")
    page4.locator('.study-head [data-st-action="home"]').click()
    page4.wait_for_selector('[data-study-open="korean"]')
    page4.locator('[data-study-open="korean"]').click()
    page4.wait_for_selector(".study-passage"); page4.wait_for_timeout(200)
    check(page4.locator(".q-item").count() == 4, "데스크톱: 국어 1세트 지문 + 4문항")
    shot(page4, "48-desktop-kor-set1.png")
    check(len(errs4) == 0, f"콘솔/페이지 오류 없음 (ctx4 데스크톱) — {errs4[:3]}")
    ctx4.close()
    b.close()
srv.shutdown()

print("\n==== SUMMARY ====")
print(f"PASS {len(passed)} / FAIL {len(failed)}")
for f in failed:
    print("  FAILED:", f)
print("home screenshot:", os.path.join(OUT, "home-study-only-360.png"))
if failed:
    raise SystemExit(1)
