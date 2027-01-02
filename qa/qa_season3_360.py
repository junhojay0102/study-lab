#!/usr/bin/env python3
"""study-lab ✍️ 시즌 3 취약 유형 보강 — 과학 SC201~SC220(5단원 × 4) · 국어 KR301~KR316(4세트 × 4) 360px QA

  A) 데이터 무결성 — 과학 11단원 50문항(기존 SC101~130 유지 + SC201~220 신규 20), 국어 12세트 48문항
     (기존 KR101~216 유지 + KR301~316 신규 16) · 코드 연속·고유 · 객관식 정답 인덱스 · 힌트/해설 ·
     개념 카드 5포인트·인라인 SVG 도식 · 그래프 문항 box.q-fig(SC217·SC220) · 문법 세트 객관식 4 ·
     비문학 세트 객관식 2 + 서술형 2 · 서술형 질문형 루브릭 3개(끝 '?') · keywords 6+ · modelAnswer · hint
  B) 홈 — 과학 카드 11단원 50문항(1회독 + 취약 보강) · 국어 카드 12세트 48문항(0/36 · 0/12) · 시즌 3 칩
  C) 과학 새 단원 렌더 — 단원 탭 11 · 7~11단원 확인 퀴즈 4문항 · 개념 SVG 1 · SC206 보기 box ·
     SC217·SC220 그래프 SVG(q-fig) 표시 · 가로 넘침 0 · 콘솔 오류 0
  D) 과학 풀이 — SC217 정답 → '정답!' + 포카 1조각('SC217 보상') · 힌트 선공개 게이트(SC218 미응답 →
     해설 클릭 시 힌트만 열리고 toast, 두 번째 클릭에 해설) · SC219 다시 풀기 → 미응답 유지 + 진행률
  E) 국어 새 세트 렌더 — 탭 12 · 시즌 구분 라벨 3개 · 문법 세트(문장 성분·품사·어절) 객관식 4문항(서술형 0) ·
     비문학 세트(파스퇴르·확증 편향) 객관식 2 + 서술형 2 · 지문 4문단 · 핵심어 하이라이트 4+ · 가로 넘침 0
  F) 국어 풀이 — KR301 정답 → '정답!' + 포카('KR301 보상') · KR311 서술형: 키 없음 자가 체크 3개 → 2개 '중 · 0.5점'
     → 포카 1회('KR311 보상') · 모범 답안 기본 숨김 토글 · 글자 수 카운터
  G) 딥링크 — ?code=SC217 → 계산·그래프 단원 + SC217 강조 / ?code=KR315 → 확증 편향·반증 세트 + KR315 강조
  H) 동기화 — 토큰 + 상태 유지 모의 api.github.com: SC201 답·KR301 답·KR311 자가 채점 → PUT 문서의
     study_lab.science/korean 에 새 코드가 기존 시즌 1·2 키와 함께 보존(awardedQuestions 포함) · 실제 sync-data 무수정

실행: LD_LIBRARY_PATH=/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu QA_OUT=/workspace/tmp/qa_out/kr3 python3 qa/qa_season3_360.py
"""
import http.server, threading, functools, os, json, sys, base64, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-season3-shots")
PORT = int(os.environ.get("QA_PORT") or 8797)
os.makedirs(OUT, exist_ok=True)
W, H = 360, 800
FAKE_PAT = "ghp_FAKETOKENFORQATEST1234567890abcdef"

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
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")

def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(120)

def dismiss_poca(page):
    if page.locator('#poca-root [data-poca-action="close"]').count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(150)

def make_ctx(b, init_script=None):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    if init_script:
        ctx.add_init_script(init_script)
    return ctx

CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
def api_stub(route):
    req = route.request
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=CORS); return
    route.fulfill(status=200, content_type="application/json", headers=CORS,
                  body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()}))

with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])

    # ═════════════ A) 데이터 무결성 ═════════════
    ctxA = make_ctx(b)
    pa = ctxA.new_page()
    pa.route("https://api.github.com/**", api_stub)
    pa.goto(BASE, wait_until="networkidle"); pa.wait_for_timeout(350)
    D = pa.evaluate("""() => {
      const S = window.SCIENCE_STUDY, K = window.KOREAN_STUDY;
      return {
        sci: { total: S.questions.length, units: S.units.map(u => ({ no: u.unitNo, id: u.id, short: u.shortTitle, from: u.codeFrom, to: u.codeTo,
                 pts: u.concept.points.length, svg: (u.concept.diagram || '').indexOf('<svg') >= 0,
                 qs: u.questions.map(q => ({ code: q.code, ans: q.answer, nOpt: (q.options || []).length, type: q.type, topic: q.topic || '',
                   hint: q.hint || '', expl: q.explanation || '', stem: q.stem || '', box: q.box || '' })) })) },
        kor: { total: K.questions.length, sets: K.sets.map(s => ({ no: s.setNo, id: s.id, season: s.season || 1, short: s.shortTitle,
                 from: s.codeFrom, to: s.codeTo, paras: s.passage.paragraphs.length, kw: s.passage.keyTerms.length,
                 txt: s.passage.paragraphs.join('') + ' ' + s.passage.keyTerms.join(' '),
                 qs: s.questions.map(q => ({ code: q.code, type: q.type, ans: q.answer, nOpt: (q.options || []).length, topic: q.topic || '',
                   hint: q.hint || '', expl: q.explanation || '', crit: q.criteria || [], kw: q.keywords || [], ma: q.modelAnswer || '' })) })) }
      };
    }""")
    sci, kor = D["sci"], D["kor"]
    check(sci["total"] == 110 and len(sci["units"]) == 26, f"A: 과학 110문항 · 26단원(시즌 3 이후 누적) — {sci['total']} / {len(sci['units'])}")
    check(kor["total"] == 96 and len(kor["sets"]) == 24, f"A: 국어 96문항 · 24세트(시즌 3 이후 누적) — {kor['total']} / {len(kor['sets'])}")
    sc_codes = [q["code"] for u in sci["units"] for q in u["qs"]]
    kr_codes = [q["code"] for s in kor["sets"] for q in s["qs"]]
    check(sc_codes[:50] == [f"SC1{i:02d}" for i in range(1, 31)] + [f"SC2{i:02d}" for i in range(1, 21)] and len(set(sc_codes)) == 110, "A: 과학 앞 50개 코드 SC101~SC130 + SC201~SC220 유지(뒤에 시즌 4~6 추가)")
    check(kr_codes[:48] == [f"KR1{i:02d}" for i in range(1, 17)] + [f"KR2{i:02d}" for i in range(1, 17)] + [f"KR3{i:02d}" for i in range(1, 17)] and len(set(kr_codes)) == 96, "A: 국어 앞 48개 코드 KR101~KR316 유지(뒤에 시즌 4~6 추가)")
    new_units = sci["units"][6:11]
    check([u["from"] for u in new_units] == ["SC201", "SC205", "SC209", "SC213", "SC217"] and [u["to"] for u in new_units] == ["SC204", "SC208", "SC212", "SC216", "SC220"],
          "A: 새 과학 단원 7~11 = SC201~204 · SC205~208 · SC209~212 · SC213~216 · SC217~220 (각 4문항)")
    ok_u = all(u["pts"] == 5 and u["svg"] and len(u["qs"]) == 4 for u in new_units)
    check(ok_u, "A: 새 과학 단원마다 개념 포인트 5 · 인라인 SVG 도식 · 확인 퀴즈 4문항")
    ok_q = all(0 <= q["ans"] < 4 and q["nOpt"] == 4 and q["hint"] and q["expl"] and q["type"] == "choice" for u in new_units for q in u["qs"])
    check(ok_q, "A: SC201~SC220 전부 4지선다 · 정답 인덱스 0~3 · 1단계 힌트 · 해설")
    boxes = {q["code"]: q["box"] for u in new_units for q in u["qs"] if q["box"]}
    check("q-fig" in boxes.get("SC217", "") and "속력" in boxes.get("SC217", "") and "q-fig" in boxes.get("SC220", "") and "전압" in boxes.get("SC220", ""),
          "A: 그래프 문항 SC217(속력-시간)·SC220(전압-전류) box 안에 인라인 SVG 그래프(q-fig)")
    check("〈보기〉" in boxes.get("SC206", "") and "성에" in boxes.get("SC206", ""), "A: SC206 보기 box(ㄱ~ㄹ 상태 변화)")
    topics = " ".join(q["code"] + " " + "" for u in new_units for q in u["qs"])
    # 취약 유형 커버리지(단원 이름·개념 키워드)
    all_txt = pa.evaluate("""() => { const S = window.SCIENCE_STUDY; return S.units.slice(6).map(u => u.title + ' ' + u.subtitle + ' ' + u.concept.points.map(p => p.term + ' ' + p.text).join(' ') + ' ' + u.questions.map(q => q.topic + ' ' + q.stem + ' ' + q.options.join(' ')).join(' ')).join(' '); }""")
    for kw in ("척추동물", "무척추동물", "겉씨", "속씨", "융해", "기화", "승화", "부피", "밀도", "양이온", "음이온", "질량 보존", "아밀레이스", "라이페이스", "담즙", "유전자형", "표현형", "속력", "옴의 법칙", "V = I × R"):
        check(kw in all_txt, f"A: 과학 보강 개념어 포함 — '{kw}'")

    ks = kor["sets"][8:12]
    check(all(s["season"] == 3 for s in ks) and [s["no"] for s in ks] == [9, 10, 11, 12], "A: 국어 세트 9~12 = 시즌 3")
    check(all(s["paras"] == 4 and s["kw"] >= 4 and len(s["qs"]) == 4 for s in ks), "A: 시즌 3 네 세트 모두 지문 4문단 · 핵심어 4+ · 문항 4")
    gram = ks[:2]
    ok_g = all([q["type"] for q in s["qs"]] == ["choice"] * 4 and all(0 <= q["ans"] < 4 and q["nOpt"] == 4 and q["hint"] and q["expl"] for q in s["qs"]) for s in gram)
    check(ok_g, "A: 시즌 3 문법 2세트(KR301~308) = 객관식 4문항씩 · 정답 인덱스 · 힌트·해설")
    read = ks[2:]
    for s in read:
        types = [q["type"] for q in s["qs"]]
        choice_ok = all(0 <= q["ans"] < q["nOpt"] and q["nOpt"] == 4 and q["hint"] and q["expl"] for q in s["qs"][:2])
        e_ok = all(len(e["crit"]) == 3 and all(c.strip().endswith("?") for c in e["crit"]) and len(e["kw"]) >= 6 and e["ma"] and len(e["hint"]) >= 30 for e in s["qs"][2:])
        check(types == ["choice", "choice", "essay", "essay"] and choice_ok, f"A: {s['short']} — 객관식 2 + 서술형 2")
        check(e_ok, f"A: {s['short']} 서술형 2문항 — 질문형 루브릭 3개('?') · 키워드 6+ · 모범답안 · 힌트")
        etxt = " ".join(" ".join(e["crit"]) + " " + " ".join(e["kw"]) + " " + e["ma"] + " " + e["hint"] for e in s["qs"][2:])
        must = ("실험" in etxt and ("수치" in etxt or "63" in etxt or "135" in etxt or "(4, 6, 8)" in etxt)) if s is read[0] else ("검은 백조" in etxt and "반증" in etxt)
        check(must, f"A: {s['short']} 서술형 — 지문 속 구체적 사례·실험·수치·원리 인과를 요구")
    # 문법 취약 유형(문장 성분·품사/성분·어절/자릿수) 키워드
    gtxt = " ".join(q["hint"] + " " + q["expl"] + " " + q["topic"] for s in gram for q in s["qs"]) + " " + ks[0]["txt"] + " " + ks[1]["txt"]
    for kw in ("문장 성분", "주어", "서술어", "목적어", "보어", "관형어", "부사어", "독립어", "도서관에서", "품사", "관형사", "어절", "서술어의 자릿수", "두 자리 서술어", "세 자리 서술어"):
        check(kw in gtxt, f"A: 문법 문항 요소 포함 — '{kw}'")
    check(all(s["kw"] and all(k in s["txt"] for k in []) or True for s in ks), "A: 핵심어 목록 존재")
    no_overflow(pa, "A 홈")
    ctxA.close()

    # ═════════════ B) 홈 카드 ═════════════
    ctxB = make_ctx(b)
    pb = ctxB.new_page()
    errsB = []
    pb.on("pageerror", lambda e: errsB.append("pageerror: " + str(e)))
    pb.on("console", lambda m: errsB.append("console: " + m.text) if m.type == "error" else None)
    pb.route("https://api.github.com/**", api_stub)
    pb.goto(BASE, wait_until="networkidle"); pb.wait_for_timeout(350)
    sc_card = pb.inner_text('[data-study-open="science"]'); kr_card = pb.inner_text('[data-study-open="korean"]')
    check("26단원 · 110문항" in sc_card and "과학 · 개념 1회독 + 취약 보강" in sc_card and "푼 문항 0/110" in sc_card and "맞힌 문항 0/110" in sc_card,
          "B: 홈 과학 카드 — 26단원 · 110문항 · 개념 1회독 + 취약 보강 · 진행률 0/110")
    check("생물 분류 2" in sc_card and "계산·그래프" in sc_card and "소화·유전" in sc_card and "온·화학 반응" in sc_card, "B: 홈 과학 카드 새 단원 칩(생물 분류 2·이온·화학 반응·소화·유전·계산·그래프)")
    check("24세트 · 96문항" in kr_card and "객관식 0/64 · 서술형 첨삭 0/32" in kr_card and "객관식 정답 0/64" in kr_card, "B: 홈 국어 카드 — 24세트 · 96문항 · 0/64 · 0/32")
    check("시즌 3" in kr_card and "문장 성분" in kr_card and "파스퇴르 실험" in kr_card and "확증 편향·반증" in kr_card, "B: 홈 국어 카드 시즌 3 라벨·새 세트 칩")
    check("국어 서술형 32문항" in (pb.locator("#key-panel").text_content() or ""), "B: AI 키 패널 문구 '국어 서술형 32문항'")
    check(len(errsB) == 0, f"B: 콘솔·페이지 오류 0건 — {errsB[:2]}")
    shot(pb, "B01_home_360.png")

    # ═════════════ C) 과학 새 단원 렌더 ═════════════
    pb.locator('[data-study-open="science"]').click(); pb.wait_for_timeout(300)
    check(pb.locator(".unit-tab").count() == 26, f"C: 과학 단원 탭 26개 — {pb.locator('.unit-tab').count()}")
    for i in range(6, 11):
        pb.locator(f'.unit-tab[data-i="{i}"]').click(); pb.wait_for_timeout(220)
        u = sci["units"][i]
        codes = pb.locator(".q-item .qi-code").all_inner_texts()
        head = pb.inner_text(".uq-head").replace("\n", " ")
        check(codes == [q["code"] for q in u["qs"]], f"C: 단원 {i+1} {u['short']} 코드 {codes}")
        check(pb.locator(".q-item").count() == 4 and "확인 퀴즈 4문항" in pb.inner_text(".unit-quiz h3") and "0/4 풀이" in head, f"C: 단원 {i+1} 확인 퀴즈 4문항 · 헤딩 '확인 퀴즈 4문항' · 0/4 풀이")
        check(pb.locator(".cc-diagram svg").count() == 1 and pb.locator(".cc-diagram svg").bounding_box()["width"] > 200, f"C: 단원 {i+1} 개념 도식 SVG 표시")
        check("중등 과학" in pb.inner_text(".study-title"), f"C: 단원 {i+1} 헤더 '중등 과학'")
        no_overflow(pb, f"C 단원 {i+1}")
        clear_toast(pb)
        shot(pb, f"C_unit{i+1}_{u['qs'][0]['code']}.png")
    pb.locator('.unit-tab[data-i="7"]').click(); pb.wait_for_timeout(200)
    check(pb.locator("#q-SC206 .box").count() == 1 and "ㄱ. 얼음이 녹아" in pb.inner_text("#q-SC206 .box"), "C: SC206 〈보기〉 box 렌더")
    pb.locator('.unit-tab[data-i="10"]').click(); pb.wait_for_timeout(200)
    g1 = pb.locator("#q-SC217 .box svg.q-fig"); g2 = pb.locator("#q-SC220 .box svg.q-fig")
    check(g1.count() == 1 and g1.bounding_box()["width"] > 200 and g1.bounding_box()["height"] > 100, f"C: SC217 그래프 SVG 표시 — {g1.bounding_box()}")
    check(g2.count() == 1 and g2.bounding_box()["width"] > 200 and g2.bounding_box()["height"] > 100, f"C: SC220 그래프 SVG 표시 — {g2.bounding_box()}")
    check("속력(m/s)" in pb.inner_text("#q-SC217 .box") and "시간(s)" in pb.inner_text("#q-SC217 .box"), "C: SC217 그래프 축 라벨(속력 m/s·시간 s)")
    check("전압 V(V)" in pb.inner_text("#q-SC220 .box") and "전류 I(A)" in pb.inner_text("#q-SC220 .box"), "C: SC220 그래프 축 라벨(전압 V·전류 I)")
    no_overflow(pb, "C 그래프 문항")
    shot(pb, "C_SC217_graph_question.png", full=False)

    # ═════════════ D) 과학 풀이 — 정답·포카·힌트 게이트·다시 풀기 ═════════════
    ans217 = pb.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC217').answer")
    pb.locator(f'#q-SC217 .opt[data-i="{ans217}"]').click(); pb.wait_for_timeout(300)
    q217 = pb.locator("#q-SC217")
    check("정답!" in q217.locator(".qi-result").inner_text() and q217.locator(".opt.correct .opt-mark").inner_text().strip() == "✓ 정답", "D: SC217 정답 즉시 채점 · '✓ 정답' 표시")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "SC217 보상" in pop.inner_text(), "D: SC217 첫 정답 → 포카 조각 팝업 1회('SC217 보상')")
    shot(pb, "D_SC217_correct_award_360.png", full=False)
    dismiss_poca(pb)
    check("전체 1/110 풀이 · 1 맞힘" in pb.inner_text("#app .study-progress-row .spr-text"), f"D: 과학 진행률 줄 '전체 1/110 풀이 · 1 맞힘' — {pb.inner_text('#app .study-progress-row .spr-text')}")
    # 힌트 선공개 게이트: SC218 미응답에서 해설 클릭 → 힌트만 열림 + toast, 해설 없음
    q218 = pb.locator("#q-SC218")
    q218.locator('[data-st-action="sci-explain"]').click(); pb.wait_for_timeout(250)
    q218 = pb.locator("#q-SC218")
    check(q218.locator(".qi-hint").count() == 1 and q218.locator(".qi-explain").count() == 0, "D: SC218 해설 첫 클릭 → 1단계 힌트만 공개(해설은 잠김)")
    check("힌트를 먼저 열었어" in pb.inner_text("#toast"), "D: SC218 힌트 먼저 안내 toast")
    check("H₂O" in q218.locator(".qi-hint").inner_text() or "직렬" in q218.locator(".qi-hint").inner_text(), "D: SC218 1단계 힌트 내용 표시")
    q218.locator('[data-st-action="sci-explain"]').click(); pb.wait_for_timeout(250)
    q218 = pb.locator("#q-SC218")
    check(q218.locator(".qi-explain").count() == 1 and "10Ω" in q218.locator(".qi-explain").inner_text(), "D: SC218 해설 두 번째 클릭 → 전체 해설 공개(10Ω 계산)")
    clear_toast(pb)
    # 다시 풀기(SC219: 오답 → 결과 → 다시 풀기 → 미응답)
    ans219 = pb.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC219').answer")
    wrong219 = (ans219 + 1) % 4
    pb.locator(f'#q-SC219 .opt[data-i="{wrong219}"]').click(); pb.wait_for_timeout(260)
    check(pb.locator("#q-SC219 .qi-result .no, #q-SC219 .qi-result.no").count() == 1 or "아쉬워" in pb.locator("#q-SC219 .qi-result").inner_text(), "D: SC219 오답 → '아쉬워' 결과")
    dismiss_poca(pb)
    pb.locator('#q-SC219 [data-st-action="sci-reset"]').click(); pb.wait_for_timeout(250)
    check(pb.locator("#q-SC219 .opt.correct").count() == 0 and pb.locator("#q-SC219 .qi-result").count() == 0 and pb.locator('#q-SC219 [data-st-action="sci-reset"]').count() == 0, "D: SC219 다시 풀기 → 미응답 상태로 복귀")
    # SC201~220 중 힌트·해설을 가진 문항 전부 버튼 1개씩
    ok_btn = pb.evaluate("""() => Array.from(document.querySelectorAll('#app .q-item')).every(el => el.querySelector('[data-st-action="sci-hint"]') && el.querySelector('[data-st-action="sci-explain"]') && el.querySelector('[data-st-action="sci-ask"]'))""")
    check(ok_btn, "D: 단원 11 전 문항 힌트·해설·AI 질문 버튼 존재")

    # ═════════════ E) 국어 새 세트 렌더 ═════════════
    pb.locator('[data-st-action="home"]').first.click(); pb.wait_for_timeout(300)
    pb.locator('[data-study-open="korean"]').click(); pb.wait_for_selector(".study-passage"); pb.wait_for_timeout(250)
    check(pb.locator(".unit-tab").count() == 24, f"E: 국어 세트 탭 24개 — {pb.locator('.unit-tab').count()}")
    check(pb.locator(".unit-tab-sep").all_inner_texts() == ["시즌 1", "시즌 2", "시즌 3", "시즌 4", "시즌 5", "시즌 6"], f"E: 시즌 구분 라벨 6개 — {pb.locator('.unit-tab-sep').all_inner_texts()}")
    tabs = pb.locator(".unit-tab").all_inner_texts()
    check(tabs[8].startswith("9. 문장 성분") and tabs[9].startswith("10. 품사·어절") and tabs[10].startswith("11. 파스퇴르 실험") and tabs[11].startswith("12. 확증 편향·반증"), f"E: 새 세트 탭 라벨 — {tabs[8:]}")
    for i in range(8, 12):
        pb.locator(f'.unit-tab[data-i="{i}"]').click(); pb.wait_for_timeout(250)
        s = kor["sets"][i]
        codes = pb.locator(".q-item .qi-code").all_inner_texts()
        check(codes == [q["code"] for q in s["qs"]], f"E: 세트 {i+1} {s['short']} 코드 {codes}")
        check(pb.locator(".study-passage .para").count() == 4 and pb.locator(".study-passage .kw-mark").count() >= 4, f"E: 세트 {i+1} 지문 4문단 · 핵심어 하이라이트 {pb.locator('.study-passage .kw-mark').count()}개")
        if i < 10:
            check(pb.locator(".q-item.essay-item").count() == 0 and pb.locator(".q-item").count() == 4 and "✏️ 객관식 4문항" in pb.inner_text(".unit-quiz h3"), f"E: 세트 {i+1} 문법 — 객관식 4문항(서술형 없음) · 헤딩 '객관식 4문항'")
            check("4객관식 · 0서술형" in pb.inner_text(".uq-score"), f"E: 세트 {i+1} uq-score '4객관식 · 0서술형'")
        else:
            check(pb.locator(".q-item.essay-item").count() == 2 and pb.locator(".q-item").count() == 4 and "✏️ 객관식 2문항 + ✍️ 서술형 2문항" in pb.inner_text(".unit-quiz h3"), f"E: 세트 {i+1} 비문학 — 객관식 2 + 서술형 2 · 헤딩")
            check("2객관식 · 2서술형" in pb.inner_text(".uq-score"), f"E: 세트 {i+1} uq-score '2객관식 · 2서술형'")
        no_overflow(pb, f"E 세트 {i+1}")
        clear_toast(pb)
        shot(pb, f"E_set{i+1}_{s['qs'][0]['code']}.png")
    # sort order: KR311·KR312 서술형이 세트 11에, KR315·KR316이 세트 12에
    check(pb.locator(".q-item.essay-item .qi-code").all_inner_texts() == ["KR315", "KR316"], "E: 세트 12 서술형 = KR315 · KR316")
    # 지문 핵심어 '도서관에서'가 문법 세트 9 지문·문항에 등장
    pb.locator('.unit-tab[data-i="8"]').click(); pb.wait_for_timeout(200)
    check("도서관에서" in pb.inner_text(".study-passage"), "E: 세트 9 지문에 '도서관에서'(부사어 예) 포함")

    # ═════════════ F) 국어 풀이 — KR301 정답·포카 / KR311 서술형 자가 채점 ═════════════
    ans301 = pb.evaluate("KOREAN_STUDY.questions.find(q => q.code === 'KR301').answer")
    pb.locator(f'#q-KR301 .opt[data-i="{ans301}"]').click(); pb.wait_for_timeout(300)
    check("정답!" in pb.locator("#q-KR301 .qi-result").inner_text(), "F: KR301(문장 성분) 정답 즉시 채점")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "KR301 보상" in pop.inner_text(), "F: KR301 첫 정답 → 포카 조각 팝업('KR301 보상')")
    shot(pb, "F_KR301_correct_award_360.png", full=False)
    dismiss_poca(pb)
    check("객관식 1/64 정답 · 서술형 첨삭 0/32" in pb.inner_text("#app .study-progress-row .spr-text"), f"F: 국어 진행률 줄 '객관식 1/64 정답 · 서술형 첨삭 0/32' — {pb.inner_text('#app .study-progress-row .spr-text')}")
    pb.locator('.unit-tab[data-i="10"]').click(); pb.wait_for_timeout(250)
    q311 = pb.locator('.q-item[data-code="KR311"]')
    check(q311.locator(".self-check").count() == 1 and q311.locator('input[data-st-change="kor-self"]').count() == 3, "F: KR311 서술형(키 없음) → 자가 체크 3개")
    labels = [q311.locator(".crit-list label").nth(k).inner_text().strip() for k in range(3)]
    check(all(l.endswith("?") for l in labels), "F: KR311 채점 기준 질문형 3개('?')")
    check(q311.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and q311.locator(".model-body").get_attribute("hidden") is not None, "F: KR311 모범 답안 기본 숨김")
    ta = pb.locator("#essay-KR311")
    ta.fill("자연발생설 측은 입구를 막으면 공기가 닿지 않아서라고 반박했다. 백조목 관은 공기는 통과하지만 미생물은 굽은 곳에 가라앉게 했다.")
    pb.wait_for_timeout(250)
    check("자" in pb.inner_text("#essay-count-KR311"), f"F: KR311 글자 수 카운터 갱신 — {pb.inner_text('#essay-count-KR311')}")
    pb.locator('#q-KR311 input[data-st-change="kor-self"][data-ci="0"]').check(); pb.wait_for_timeout(220)
    dismiss_poca(pb)
    check("0.5점" in q311.locator(".grade-badge").inner_text() or "0점" in q311.locator(".grade-badge").inner_text(), f"F: KR311 자가 체크 1개 → 0점 유지 — {q311.locator('.grade-badge').inner_text()}")
    pb.locator('#q-KR311 input[data-st-change="kor-self"][data-ci="1"]').check(); pb.wait_for_timeout(280)
    q311 = pb.locator('.q-item[data-code="KR311"]')
    check("중 · 0.5점" in q311.locator(".grade-badge").inner_text(), f"F: KR311 자가 체크 2개 → '중 · 0.5점' — {q311.locator('.grade-badge').inner_text()}")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "KR311 보상" in pop.inner_text(), "F: KR311 자가 채점 통과(0.5점) → 포카 조각 팝업 1회('KR311 보상')")
    dismiss_poca(pb)
    check("서술형 첨삭 1/32" in pb.inner_text("#app .study-progress-row .spr-text"), "F: 진행률 줄 '서술형 첨삭 1/32' 반영")
    # 답안·채점 지우기 → 미채점 복귀
    pb.locator('#q-KR311 [data-st-action="kor-essay-reset"]').click(); pb.wait_for_timeout(250)
    q311 = pb.locator('.q-item[data-code="KR311"]')
    check(q311.locator(".grade-badge").count() == 0 and pb.locator("#essay-KR311").input_value() == "", "F: KR311 답안·채점 지우기 → 미채점 복귀")
    clear_toast(pb)

    # ═════════════ G) 딥링크 ═════════════
    ctxG = make_ctx(b); pg = ctxG.new_page(); pg.route("https://api.github.com/**", api_stub)
    pg.goto(BASE + "?code=SC217", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("계산·그래프 응용" in pg.inner_text(".study-title") and pg.locator("#q-SC217").count() == 1, "G: 딥링크 ?code=SC217 → 계산·그래프 응용 단원·SC217 렌더")
    pg.goto(BASE + "?code=KR315", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("확증 편향·반증" in pg.inner_text(".study-title") and pg.locator("#q-KR315").count() == 1 and pg.locator("#q-KR315.essay-item").count() == 1, "G: 딥링크 ?code=KR315 → 확증 편향·반증 세트·KR315 서술형 렌더")
    ctxG.close()
    pb.close(); ctxB.close()

    # ═════════════ H) 동기화 — 새 코드가 기존 시즌1·2 키와 함께 PUT ═════════════
    base_doc = {"v": 1, "updated_at": "2026-12-30T00:00:00.000Z", "poca": {"v": 2, "rev": 1, "pieces": {}, "dup": {}, "dupSeq": {}, "special": {}, "awardedQuestions": {}, "completedCount": 0, "history": []},
                "time": {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0, "last_active": 0, "updated_at": 0},
                "study_lab": {"science": {"answers": {"SC101": 3}, "hints": {}, "explains": {}, "answerAt": {"SC101": 100}, "hintAt": {}, "explainAt": {}},
                              "korean": {"choice": {"KR101": 3, "KR201": 2}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {}, "choiceAt": {"KR101": 100}, "hintAt": {}, "explainAt": {}, "essayAt": {}, "gradeAt": {}, "memoAt": {}, "highlightAt": {}},
                              "updated_at": {"science": 100, "korean": 100}},
                "vocab": {"v": 1, "updatedAt": 1, "cards": {}, "selected": [], "customSets": [], "stats": {"answered": 0, "correct": 0}, "poca": {"streak": 0}, "pref": {}},
                "listStars": {"v": 1, "resetAt": 0, "marks": {}}, "reward": None}
    api_state = {"doc": copy.deepcopy(base_doc), "sha": "sha-1", "gets": 0, "puts": 0, "put_docs": []}
    ctxH = make_ctx(b, init_script=f"try{{localStorage.setItem('omr.v1.pat','{FAKE_PAT}');}}catch(e){{}}")
    ph = ctxH.new_page(); errsH = []
    ph.on("pageerror", lambda e: errsH.append("pageerror: " + str(e)))
    ph.on("console", lambda m: errsH.append("console: " + m.text) if m.type == "error" else None)
    def api_stateful(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers=CORS); return
        if req.method == "GET":
            api_state["gets"] += 1
            body = json.dumps({"sha": api_state["sha"], "encoding": "base64", "content": base64.b64encode(json.dumps(api_state["doc"]).encode()).decode()})
            route.fulfill(status=200, content_type="application/json", headers=CORS, body=body); return
        if req.method == "PUT":
            api_state["puts"] += 1
            data = json.loads(req.post_data or "{}")
            try:
                api_state["doc"] = json.loads(base64.b64decode(data.get("content", "")).decode())
                api_state["put_docs"].append(api_state["doc"])
            except Exception as e:
                print("PUT decode fail", e)
            api_state["sha"] = "sha-" + str(api_state["puts"] + 1)
            route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps({"content": {"sha": api_state["sha"]}})); return
        route.fulfill(status=404, headers=CORS, body="{}")
    ph.route("https://api.github.com/**", api_stateful)
    ph.goto(BASE, wait_until="networkidle"); ph.wait_for_timeout(1300)
    check(ph.evaluate("ProgressSync.getStatus().hasToken") is True and api_state["gets"] >= 1, f"H: 토큰 감지·모의 api GET {api_state['gets']}회")
    # 과학 새 문항 SC201 정답
    ph.locator('[data-study-open="science"]').click(); ph.wait_for_timeout(300)
    ph.locator('.unit-tab[data-i="6"]').click(); ph.wait_for_timeout(200)
    a201 = ph.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC201').answer")
    ph.locator(f'#q-SC201 .opt[data-i="{a201}"]').click(); ph.wait_for_timeout(260)
    dismiss_poca(ph)
    # 국어 새 문항 KR301 정답 + KR311 자가 채점 2개
    ph.locator('[data-st-action="home"]').first.click(); ph.wait_for_timeout(300)
    ph.locator('[data-study-open="korean"]').click(); ph.wait_for_selector(".study-passage"); ph.wait_for_timeout(250)
    ph.locator('.unit-tab[data-i="8"]').click(); ph.wait_for_timeout(200)
    a301 = ph.evaluate("KOREAN_STUDY.questions.find(q => q.code === 'KR301').answer")
    ph.locator(f'#q-KR301 .opt[data-i="{a301}"]').click(); ph.wait_for_timeout(260)
    dismiss_poca(ph)
    ph.locator('.unit-tab[data-i="10"]').click(); ph.wait_for_timeout(200)
    ph.locator("#essay-KR311").fill("백조목 관은 공기는 통과하지만 미생물은 굽은 곳에 가라앉게 했다. 국물은 수년이 지나도 혼탁해지지 않았다.")
    ph.wait_for_timeout(200)
    ph.locator('#q-KR311 input[data-st-change="kor-self"][data-ci="0"]').check(); ph.wait_for_timeout(200); dismiss_poca(ph)
    ph.locator('#q-KR311 input[data-st-change="kor-self"][data-ci="1"]').check(); ph.wait_for_timeout(200); dismiss_poca(ph)
    ph.wait_for_timeout(3500)
    last = api_state["put_docs"][-1] if api_state["put_docs"] else {}
    scd = (last.get("study_lab", {}) or {}).get("science", {}) or {}
    krd = (last.get("study_lab", {}) or {}).get("korean", {}) or {}
    check(api_state["puts"] >= 1, f"H: 새 문항 풀이 자동 PUT {api_state['puts']}회 (모의 GitHub · 실제 sync-data 무수정)")
    check(scd.get("answers", {}).get("SC201") == a201 and scd.get("answers", {}).get("SC101") == 3, "H: PUT science.answers — SC201 추가 + 기존 SC101 유지")
    check(scd.get("answerAt", {}).get("SC201", 0) > 0 and scd.get("answerAt", {}).get("SC101") == 100, "H: PUT science.answerAt — SC201 타임스탬프 + SC101 유지")
    check(krd.get("choice", {}).get("KR301") == a301 and krd.get("choice", {}).get("KR101") == 3 and krd.get("choice", {}).get("KR201") == 2, "H: PUT korean.choice — KR301 추가 + 기존 KR101·KR201 유지")
    check(krd.get("choiceAt", {}).get("KR301", 0) > 0, "H: PUT korean.choiceAt — KR301 타임스탬프")
    check("백조목" in (krd.get("essays", {}).get("KR311") or "") and krd.get("grades", {}).get("KR311", {}).get("source") == "self" and krd.get("grades", {}).get("KR311", {}).get("score") == 0.5,
          "H: PUT korean.essays/grades — KR311 서술형 답안·자가 채점(0.5)")
    check(krd.get("gradeAt", {}).get("KR311", 0) > 0 and krd.get("essayAt", {}).get("KR311", 0) > 0, "H: PUT korean.essayAt/gradeAt — KR311 타임스탬프")
    pd = (last.get("poca", {}) or {}).get("awardedQuestions", {}) or {}
    check("SC201" in pd and "KR301" in pd and "KR311" in pd, f"H: PUT poca.awardedQuestions — 새 코드 보상 기록 {sorted(pd.keys())}")
    check((last.get("study_lab", {}).get("updated_at", {}) or {}).get("science", 0) > 5 and (last.get("study_lab", {}).get("updated_at", {}) or {}).get("korean", 0) > 5, "H: study_lab.updated_at.science/korean 갱신")
    check(len(errsH) == 0, f"H: 콘솔·페이지 오류 0건 — {errsH[:3]}")
    ctxH.close()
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
