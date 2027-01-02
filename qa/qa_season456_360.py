#!/usr/bin/env python3
"""study-lab 📚 시즌 4·5·6 — 과학 SC401~SC620(물리·지구과학·화학·생명 15단원 × 4) · 국어 KR401~KR616(12세트 × 4) 360px QA

  A) 데이터 무결성 — 과학 26단원 110문항(기존 SC101~SC220 유지 + 시즌 4 SC401~420 · 시즌 5 SC501~520 · 시즌 6 SC601~620 신규 60),
     국어 24세트 96문항(기존 KR101~KR316 유지 + 시즌 4 KR401~416 · 시즌 5 KR501~516 · 시즌 6 KR601~616 신규 48) ·
     코드 연속·고유 · 객관식 정답 인덱스 · 힌트/해설 · 개념 카드 5포인트·인라인 SVG 도식·season 필드 ·
     과학 그래프/회로 박스(q-fig: SC404·SC409·SC410·SC413·SC414) · 국어 시즌 4 문법 2세트 객관식 4 ·
     나머지 10세트 객관식 2 + 서술형 2 · 서술형 질문형 루브릭 3개('?') · keywords 6+ · modelAnswer · hint ·
     시(詩) 지문 줄바꿈(서시·산유화) · 고전 원문/현대어 대조 · 저작권 안전(공유 저작물·창작) 표기
  B) 홈 — 과학 카드 26단원 110문항·시즌 라벨 5개 · 국어 카드 24세트 96문항(0/64 · 0/32)·시즌 라벨 6개 · AI 키 패널 '국어 서술형 32문항'
  C) 과학 새 단원 렌더 — 단원 탭 26 · 시즌 구분 라벨 · 12~26단원 확인 퀴즈 4문항 · 개념 SVG 1 · 박스 q-fig 5종 · 가로 넘침 0 · 콘솔 오류 0
  D) 과학 풀이 — SC401 정답 → '정답!' + 포카 1조각('SC401 보상') · 힌트 선공개 게이트(SC402) · SC403 다시 풀기 · 진행률 '전체 1/110 풀이 · 1 맞힘'
  E) 국어 새 세트 렌더 — 탭 24 · 시즌 구분 라벨 6개 · 문법 세트(13·14) 객관식 4 · 나머지 세트 객관식 2 + 서술형 2 · 지문 문단·핵심어 ·
     시 지문 줄바꿈(서시 3문단·산유화 4문단) · 가로 넘침 0
  F) 국어 풀이 — KR401 정답 → '정답!' + 포카('KR401 보상') · KR503 서술형(키 없음) 자가 체크 3개 → 2개 '중 · 0.5점' → 포카('KR503 보상') ·
     모범 답안 기본 숨김 토글 · 글자 수 카운터
  G) 딥링크 — ?code=SC409(운동 그래프) · ?code=SC601(질량 보존) · ?code=KR503(서시) · ?code=KR613(죄수의 딜레마)
  H) 동기화 — 토큰 + 모의 api.github.com: SC401 답·KR401 답·KR503 자가 채점 → PUT 문서의 study_lab.science/korean 에 새 코드가
     기존 시즌 1~3 키와 함께 보존(awardedQuestions 포함) · 실제 sync-data 무수정

실행(로컬): LD_LIBRARY_PATH=/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu QA_OUT=/workspace/tmp/qa_out/kr456 python3 qa/qa_season456_360.py
실행(라이브): LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=/workspace/tmp/qa_out/kr456_live python3 qa/qa_season456_360.py
"""
import http.server, threading, functools, os, json, sys, base64, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-season456-shots")
PORT = int(os.environ.get("QA_PORT") or 8798)
os.makedirs(OUT, exist_ok=True)
W, H = 360, 800
FAKE_PAT = "ghp_FAKETOKENFORQATEST1234567890abcdef"

LIVE_URL = os.environ.get("LIVE_URL") or ""
srv = None
if LIVE_URL:
    BASE = LIVE_URL if LIVE_URL.endswith("/") else LIVE_URL + "/"
else:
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
        sci: { total: S.questions.length, last: S.codeSystem.last, perUnit: S.codeSystem.perUnit,
               units: S.units.map(u => ({ no: u.unitNo, id: u.id, season: u.season || null, short: u.shortTitle, from: u.codeFrom, to: u.codeTo,
                 pts: u.concept.points.length, svg: (u.concept.diagram || '').indexOf('<svg') >= 0,
                 qs: u.questions.map(q => ({ code: q.code, ans: q.answer, nOpt: (q.options || []).length, season: q.season || null,
                   hint: q.hint || '', expl: q.explanation || '', stem: q.stem || '', box: q.box || '' })) })) },
        kor: { total: K.questions.length, codeSystem: K.codeSystem,
               sets: K.sets.map(s => ({ no: s.setNo, id: s.id, season: s.season || 1, short: s.shortTitle, field: s.field, title: s.title,
                 from: s.codeFrom, to: s.codeTo, paras: s.passage.paragraphs.length, kw: s.passage.keyTerms.length, source: s.passage.source,
                 txt: s.passage.paragraphs.join(' ') + ' ' + s.passage.keyTerms.join(' '), rawParas: s.passage.paragraphs,
                 qs: s.questions.map(q => ({ code: q.code, type: q.type, ans: q.answer, nOpt: (q.options || []).length, topic: q.topic || '',
                   hint: q.hint || '', expl: q.explanation || '', stem: q.stem || '', crit: q.criteria || [], kw: q.keywords || [], ma: q.modelAnswer || '' })) })) }
      };
    }""")
    sci, kor = D["sci"], D["kor"]
    check(sci["total"] == 110 and len(sci["units"]) == 26, f"A: 과학 110문항 · 26단원 — {sci['total']} / {len(sci['units'])}")
    check(kor["total"] == 96 and len(kor["sets"]) == 24, f"A: 국어 96문항 · 24세트 — {kor['total']} / {len(kor['sets'])}")
    check(sci["last"] == "SC620" and sci["perUnit"] == [5]*6 + [4]*20, f"A: 과학 codeSystem last SC620 · perUnit 합 {sum(sci['perUnit'])}")
    check(kor["codeSystem"]["last"] == "KR616" and [s["id"] for s in kor["codeSystem"]["seasons"]] == [1, 2, 3, 4, 5, 6], "A: 국어 codeSystem last KR616 · seasons 1~6")
    sc_codes = [q["code"] for u in sci["units"] for q in u["qs"]]
    kr_codes = [q["code"] for s in kor["sets"] for q in s["qs"]]
    exp_sc = ([f"SC1{i:02d}" for i in range(1, 31)] + [f"SC2{i:02d}" for i in range(1, 21)] +
              [f"SC4{i:02d}" for i in range(1, 21)] + [f"SC5{i:02d}" for i in range(1, 21)] + [f"SC6{i:02d}" for i in range(1, 21)])
    exp_kr = sum([[f"KR{s}{i:02d}" for i in range(1, 17)] for s in (1, 2, 3, 4, 5, 6)], [])
    check(sc_codes == exp_sc and len(set(sc_codes)) == 110, "A: 과학 코드 SC101~130 · SC201~220 · SC401~420 · SC501~520 · SC601~620 연속·고유 110개")
    check(kr_codes == exp_kr and len(set(kr_codes)) == 96, "A: 국어 코드 KR101~616(시즌 1~6 각 16) 연속·고유 96개")

    # 기존 단원·문항 무손상(시즌 1~3 앞부분 그대로)
    old_sci_ok = all(u["no"] == i + 1 and u["season"] is None for i, u in enumerate(sci["units"][:11])) and sci["units"][10]["to"] == "SC220"
    old_kr_ok = all((kor["sets"][i]["season"] == (1 if i < 4 else 2 if i < 8 else 3)) for i in range(12)) and kor["sets"][11]["to"] == "KR316"
    check(old_sci_ok, "A: 기존 과학 1~11단원(SC101~SC220) 무손상 — season 필드 없음 유지")
    check(old_kr_ok, "A: 기존 국어 1~12세트(KR101~KR316) 무손상 — 시즌 1~3 유지")

    new_units = sci["units"][11:]
    check([u["no"] for u in new_units] == list(range(12, 27)) and all(u["season"] == 4 for u in new_units[:5]) and all(u["season"] == 5 for u in new_units[5:10]) and all(u["season"] == 6 for u in new_units[10:]),
          "A: 새 과학 단원 12~16 시즌 4 · 17~21 시즌 5 · 22~26 시즌 6 (season 필드)")
    check([u["from"] for u in new_units] == ["SC401", "SC405", "SC409", "SC413", "SC417", "SC501", "SC505", "SC509", "SC513", "SC517", "SC601", "SC605", "SC609", "SC613", "SC617"],
          "A: 새 과학 단원 코드 시작 = SC401·405·409·413·417 · SC501·505·509·513·517 · SC601·605·609·613·617")
    ok_u = all(u["pts"] == 5 and u["svg"] and len(u["qs"]) == 4 for u in new_units)
    check(ok_u, "A: 새 과학 15단원 모두 개념 포인트 5 · 인라인 SVG 도식 · 확인 퀴즈 4문항")
    ok_q = all(0 <= q["ans"] < 4 and q["nOpt"] == 4 and q["hint"] and q["expl"] and q["season"] == u["season"] and len(set(q["hint"])) > 10 for u in new_units for q in u["qs"])
    check(ok_q, "A: SC401~SC620 전부 4지선다 · 정답 인덱스 0~3 · 1단계 힌트 · 해설 · season 일치")
    boxes = {q["code"]: q["box"] for u in new_units for q in u["qs"] if q["box"]}
    check(set(boxes) == {"SC404", "SC409", "SC410", "SC413", "SC414"}, f"A: 과학 인라인 그림 문항 5개 — {sorted(boxes)}")
    check(all('class="q-fig"' in v and "<svg" in v for v in boxes.values()), "A: 그림 문항 box 안에 svg.q-fig 인라인 그래프/회로")
    check("오른쪽 10N" in boxes.get("SC404", "") and "마찰력 2N" in boxes.get("SC404", "") and "알짜힘" in boxes.get("SC404", ""), "A: SC404 힘의 작용 도식(오른쪽 10N·왼쪽 4N·마찰력 2N)")
    check("속력(m/s)" in boxes.get("SC409", "") and "시간(s)" in boxes.get("SC409", "") and "0.5m" not in boxes.get("SC409", "") and "4" in boxes.get("SC409", ""), "A: SC409 속력-시간 그래프 축 라벨(속력 m/s·시간 s)")
    check("위치(m)" in boxes.get("SC410", "") and "시간(s)" in boxes.get("SC410", "") and "16" in boxes.get("SC410", ""), "A: SC410 위치-시간 그래프 축 라벨(위치 m·시간 s)")
    check("12V" in boxes.get("SC413", "") and "R₁=2Ω" in boxes.get("SC413", "") and "R₂=4Ω" in boxes.get("SC413", ""), "A: SC413 직렬 회로도(12V·R₁=2Ω·R₂=4Ω)")
    check("6V" in boxes.get("SC414", "") and "R₁=3Ω" in boxes.get("SC414", "") and "R₂=6Ω" in boxes.get("SC414", ""), "A: SC414 병렬 회로도(6V·R₁=3Ω·R₂=6Ω)")

    all_txt = pa.evaluate("""() => { const S = window.SCIENCE_STUDY; return S.units.slice(11).map(u => u.title + ' ' + u.subtitle + ' ' + u.concept.headline + ' ' + u.concept.points.map(p => p.term + ' ' + p.text).join(' ') + ' ' + u.concept.caution + ' ' + u.questions.map(q => q.topic + ' ' + q.stem + ' ' + q.options.join(' ') + ' ' + q.explanation).join(' ')).join(' '); }""")
    for kw in ("알짜힘", "탄성력", "마찰력", "부력", "아르키메데스", "위치-시간", "속력-시간", "평균 속력", "직렬", "병렬", "옴의 법칙", "자기장", "전자기력", "전동기",
               "지각", "맨틀", "외핵", "판 구조론", "암석의 순환", "대류권", "성층권", "오존층", "기압", "해륙풍", "수온약층", "염분", "난류", "한류",
               "삭", "보름달", "일식", "월식", "사리", "지구형 행성", "연주시차", "광년", "별자리",
               "질량 보존 법칙", "일정 성분비 법칙", "기체 반응 법칙", "화학 반응식", "발열 반응", "흡열 반응", "에너지 보존", "에너지 효율", "뉴런", "무조건 반사", "호르몬", "항상성", "인슐린", "글루카곤",
               "우성", "열성", "분리의 법칙", "유전자형", "표현형", "생산자", "분해자", "탄소의 순환", "온실 효과", "지구 온난화"):
        check(kw in all_txt, f"A: 과학 시즌 4~6 개념어 포함 — '{kw}'")

    ks = kor["sets"][12:]
    check(len(ks) == 12 and all(s["season"] == 4 for s in ks[:4]) and all(s["season"] == 5 for s in ks[4:8]) and all(s["season"] == 6 for s in ks[8:]),
          "A: 국어 세트 13~24 — 시즌 4(13~16) · 시즌 5(17~20) · 시즌 6(21~24)")
    check([s["no"] for s in ks] == list(range(13, 25)), "A: 국어 세트 번호 13~24 연속")
    check(all(s["paras"] >= 3 and s["kw"] >= 4 and len(s["qs"]) == 4 for s in ks), "A: 새 12세트 모두 지문 3문단+ · 핵심어 4+ · 문항 4")
    gram = ks[:2]
    ok_g = all([q["type"] for q in s["qs"]] == ["choice"] * 4 and all(0 <= q["ans"] < 4 and q["nOpt"] == 4 and q["hint"] and q["expl"] for q in s["qs"]) for s in gram)
    check(ok_g, "A: 시즌 4 문법 2세트(음운 변동·형태소) = 객관식 4문항씩 · 정답 인덱스 · 힌트·해설")
    rest = ks[2:]
    for s in rest:
        types = [q["type"] for q in s["qs"]]
        choice_ok = all(0 <= q["ans"] < 4 and q["nOpt"] == 4 and q["hint"] and q["expl"] for q in s["qs"][:2])
        e_ok = all(len(e["crit"]) == 3 and all(c.strip().endswith("?") for c in e["crit"]) and len(e["kw"]) >= 6 and e["ma"] and len(e["hint"]) >= 30 for e in s["qs"][2:])
        check(types == ["choice", "choice", "essay", "essay"] and choice_ok, f"A: {s['no']}. {s['short']} — 객관식 2 + 서술형 2")
        check(e_ok, f"A: {s['no']}. {s['short']} 서술형 2문항 — 질문형 루브릭 3개('?') · 키워드 6+ · 모범답안 · 힌트")
    # 문법 취약 유형(음운 변동·형태소) 키워드
    gtxt = " ".join(q["hint"] + " " + q["expl"] + " " + q["topic"] + " " + q["stem"] for s in gram for q in s["qs"]) + " " + " ".join(s["txt"] for s in gram)
    for kw in ("교체", "탈락", "첨가", "축약", "음절의 끝소리 규칙", "비음화", "유음화", "구개음화", "거센소리되기", "형태소", "자립 형태소", "의존 형태소", "실질 형태소", "형식 형태소", "어근", "접사", "합성어", "파생어", "접두사", "접미사"):
        check(kw in gtxt, f"A: 국어 시즌 4 문법 요소 포함 — '{kw}'")
    # 내용 갈래별 키워드
    ktxt = {s["no"]: s["txt"] + " " + " ".join(q["stem"] + q["hint"] + q["expl"] + " ".join(q["crit"]) + " " + " ".join(q["kw"]) + " " + q["ma"] for q in s["qs"]) for s in ks}
    check("검은 백조" in ktxt[15] and "반례" in ktxt[15] and "귀납" in ktxt[15] and "연역" in ktxt[15], "A: 세트 15 귀납·연역과 반례(검은 백조) 내용")
    check("제3의 변수" in ktxt[16] and "역인과" in ktxt[16] and "통제 실험" in ktxt[16] and "커피" in ktxt[16], "A: 세트 16 상관관계·인과관계(제3의 변수·역인과·커피) 내용")
    s17, s18 = ks[4], ks[5]
    check("죽는 날까지 하늘을 우러러" in s17["txt"] and "별이 바람에 스치운다" in s17["txt"] and "공유 저작물" in s17["source"], "A: 세트 17 윤동주 「서시」 전문 + 공유 저작물 표기")
    check("산에는 꽃 피네" in s18["txt"] and "저만치 혼자서 피어 있네" in s18["txt"] and "산에는 꽃 지네" in s18["txt"] and "공유 저작물" in s18["source"], "A: 세트 18 김소월 「산유화」 전문 + 공유 저작물 표기")
    check(len([p for p in s17["rawParas"] if "\n" in p]) == 2 and len([p for p in s18["rawParas"] if "\n" in p]) == 4 and len(s17["rawParas"]) == 3, "A: 시 지문 문단에 줄바꿈(\\n) — 서시 3문단(줄바꿈 문단 2) · 산유화 4문단")
    check("1인칭 주인공 시점" in ktxt[19] and "3인칭 전지적" in ktxt[20] and "창작" in ks[6]["source"] and "창작" in ks[7]["source"], "A: 세트 19·20 창작 현대소설 — 1인칭 주인공 시점·3인칭 전지적 시점")
    check("드렁칡" in ktxt[21] and "일편단심" in ktxt[21] and "백골이 진토" in ktxt[21] and "현대어 풀이" in ktxt[21] and "하여가" in ktxt[21] and "단심가" in ktxt[21], "A: 세트 21 「하여가」·「단심가」 원문+현대어 풀이 대조")
    check("始祖東明聖王" in ktxt[22] and "善射爲朱蒙" in ktxt[22] and "현대어" in ktxt[22] and "주몽" in ktxt[22], "A: 세트 22 주몽 설화 한문 핵심 구절+현대어 풀이 대조")
    check("수요 법칙" in ktxt[23] and "공급 법칙" in ktxt[23] and "균형 가격" in ktxt[23] and "초과 수요" in ktxt[23] and "기회비용" in ktxt[23] and "매몰 비용" in ktxt[23], "A: 세트 23 수요·공급·균형 가격·기회비용·매몰 비용")
    check("죄수의 딜레마" in ktxt[24] and "온실가스" in ktxt[24] and "평판" in ktxt[24] and "제3자" in ktxt[24] and "법과 제도" in ktxt[24], "A: 세트 24 죄수의 딜레마·협력·제도")
    # 박스(보기) 문항
    boxes_kr = pa.evaluate("() => KOREAN_STUDY.sets.slice(12).flatMap(s => s.questions).filter(q => q.box).map(q => q.code)")
    check(sorted(boxes_kr) == ["KR402", "KR410", "KR414", "KR610"], f"A: 국어 〈보기〉 box 문항 4개 — {sorted(boxes_kr)}")
    # 시각적 자료 없이도 모든 문항 발문에 구멍 없음
    check(all(q["stem"] and len(q["stem"]) >= 12 for s in ks for q in s["qs"]), "A: 새 국어 문항 모두 발문 존재")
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
          "B: 홈 과학 카드 — 26단원 · 110문항 · 진행률 0/110")
    sc_seps = pb.locator('[data-study-open="science"] .sc-step-sep').all_inner_texts()
    check(sc_seps == ["시즌 1 · 중1 개념", "시즌 2 · 취약 보강", "시즌 4 · 물리", "시즌 5 · 지구과학", "시즌 6 · 화학·생명"], f"B: 홈 과학 카드 시즌 라벨 5개 — {sc_seps}")
    check("시즌 4 물리" in sc_card and "시즌 5 지구과학" in sc_card and "시즌 6 화학·생명" in sc_card and "힘의 합력·탄성·마찰" in sc_card and "멘델 유전" in sc_card and "태양계" in sc_card,
          "B: 홈 과학 카드 시즌 4~6 소개 문구·새 단원 칩")
    check("24세트 · 96문항" in kr_card and "객관식 0/64 · 서술형 첨삭 0/32" in kr_card and "객관식 정답 0/64" in kr_card, "B: 홈 국어 카드 — 24세트 · 96문항 · 0/64 · 0/32")
    kr_seps = pb.locator('[data-study-open="korean"] .sc-step-sep').all_inner_texts()
    check(kr_seps == ["시즌 1", "시즌 2", "시즌 3", "시즌 4", "시즌 5", "시즌 6"], f"B: 홈 국어 카드 시즌 라벨 6개 — {kr_seps}")
    kr_steps = pb.locator('[data-study-open="korean"] .sc-step').all_inner_texts()
    check("음운 변동" in kr_steps and "형태소·단어 형성" in kr_steps and "귀납·연역·반례" in kr_steps and "상관관계·인과관계" in kr_steps and "서시 · 성찰과 다짐" in kr_steps and "산유화 · 홀로 피는 꽃" in kr_steps and "하여가·단심가" in kr_steps and "주몽 설화" in kr_steps and "수요·공급·기회비용" in kr_steps and "죄수의 딜레마" in kr_steps,
          "B: 홈 국어 카드 시즌 4~6 새 세트 칩")
    check("국어 서술형 32문항" in (pb.locator("#key-panel").text_content() or ""), "B: AI 키 패널 문구 '국어 서술형 32문항'")
    check(len(errsB) == 0, f"B: 콘솔·페이지 오류 0건 — {errsB[:2]}")
    shot(pb, "B01_home_360.png")

    # ═════════════ C) 과학 새 단원 렌더 ═════════════
    pb.locator('[data-study-open="science"]').click(); pb.wait_for_timeout(300)
    check(pb.locator(".unit-tab").count() == 26, f"C: 과학 단원 탭 26개 — {pb.locator('.unit-tab').count()}")
    sc_tab_seps = pb.locator(".unit-tab-sep").all_inner_texts()
    check(sc_tab_seps == ["시즌 1 · 중1 개념", "시즌 2 · 취약 보강", "시즌 4 · 물리", "시즌 5 · 지구과학", "시즌 6 · 화학·생명"], f"C: 과학 탭 시즌 구분 라벨 5개 — {sc_tab_seps}")
    for i in range(11, 26):
        pb.locator(f'.unit-tab[data-i="{i}"]').click(); pb.wait_for_timeout(220)
        u = sci["units"][i]
        codes = pb.locator(".q-item .qi-code").all_inner_texts()
        head = pb.inner_text(".uq-head").replace("\n", " ")
        check(codes == [q["code"] for q in u["qs"]], f"C: 단원 {i+1} {u['short']} 코드 {codes}")
        check(pb.locator(".q-item").count() == 4 and "확인 퀴즈 4문항" in pb.inner_text(".unit-quiz h3") and "0/4 풀이" in head, f"C: 단원 {i+1} 확인 퀴즈 4문항 · 헤딩 '확인 퀴즈 4문항' · 0/4 풀이")
        bb = pb.locator(".cc-diagram svg").bounding_box()
        check(pb.locator(".cc-diagram svg").count() == 1 and bb and bb["width"] > 200, f"C: 단원 {i+1} 개념 도식 SVG 표시")
        kick = pb.inner_text(".study-kicker")
        check("중등 과학" in pb.inner_text(".study-title") and ("시즌 4 · 물리" in kick if i < 16 else ("시즌 5 · 지구과학" in kick if i < 21 else "시즌 6 · 화학·생명" in kick)),
              f"C: 단원 {i+1} 헤더 '중등 과학' · 시즌 표시")
        no_overflow(pb, f"C 단원 {i+1}")
        clear_toast(pb)
        if i in (11, 13, 14, 16, 21, 25):
            shot(pb, f"C_unit{i+1}_{u['qs'][0]['code']}.png")
    # 박스 q-fig 5종
    for i, code in [(11, "SC404"), (13, "SC409"), (13, "SC410"), (14, "SC413"), (14, "SC414")]:
        pb.locator(f'.unit-tab[data-i="{i}"]').click(); pb.wait_for_timeout(200)
        g = pb.locator(f"#q-{code} .box svg.q-fig")
        bb = g.bounding_box() if g.count() else None
        check(g.count() == 1 and bb and bb["width"] > 200 and bb["height"] > 100, f"C: {code} 인라인 SVG q-fig 표시 — {bb}")
    pb.locator('.unit-tab[data-i="13"]').click(); pb.wait_for_timeout(200)
    check("속력(m/s)" in pb.inner_text("#q-SC409 .box") and "시간(s)" in pb.inner_text("#q-SC409 .box"), "C: SC409 그래프 축 라벨(속력 m/s·시간 s)")
    check("위치(m)" in pb.inner_text("#q-SC410 .box") and "16" in pb.inner_text("#q-SC410 .box"), "C: SC410 그래프 축 라벨(위치 m·시간 s)")
    pb.locator('.unit-tab[data-i="14"]').click(); pb.wait_for_timeout(200)
    check("12V" in pb.inner_text("#q-SC413 .box") and "R₁=2Ω" in pb.inner_text("#q-SC413 .box"), "C: SC413 직렬 회로도 라벨")
    check("6V" in pb.inner_text("#q-SC414 .box") and "R₂=6Ω" in pb.inner_text("#q-SC414 .box"), "C: SC414 병렬 회로도 라벨")
    no_overflow(pb, "C 그래프·회로 문항")
    shot(pb, "C_SC409_graph_question.png", full=False)
    pb.locator('.unit-tab[data-i="25"]').click(); pb.wait_for_timeout(200)
    shot(pb, "C_SC617_carbon_unit.png", full=False)

    # ═════════════ D) 과학 풀이 — 정답·포카·힌트 게이트·다시 풀기 ═════════════
    pb.locator('.unit-tab[data-i="11"]').click(); pb.wait_for_timeout(200)
    ans401 = pb.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC401').answer")
    pb.locator(f'#q-SC401 .opt[data-i="{ans401}"]').click(); pb.wait_for_timeout(300)
    q401 = pb.locator("#q-SC401")
    check("정답!" in q401.locator(".qi-result").inner_text() and q401.locator(".opt.correct .opt-mark").inner_text().strip() == "✓ 정답", "D: SC401 정답 즉시 채점 · '✓ 정답' 표시")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "SC401 보상" in pop.inner_text(), "D: SC401 첫 정답 → 포카 조각 팝업 1회('SC401 보상')")
    shot(pb, "D_SC401_correct_award_360.png", full=False)
    dismiss_poca(pb)
    check("전체 1/110 풀이 · 1 맞힘" in pb.inner_text("#app .study-progress-row .spr-text"), f"D: 과학 진행률 줄 '전체 1/110 풀이 · 1 맞힘' — {pb.inner_text('#app .study-progress-row .spr-text')}")
    # 힌트 선공개 게이트: SC402 미응답에서 해설 클릭 → 힌트만 열림
    q402 = pb.locator("#q-SC402")
    q402.locator('[data-st-action="sci-explain"]').click(); pb.wait_for_timeout(250)
    q402 = pb.locator("#q-SC402")
    check(q402.locator(".qi-hint").count() == 1 and q402.locator(".qi-explain").count() == 0, "D: SC402 해설 첫 클릭 → 1단계 힌트만 공개(해설은 잠김)")
    check("힌트를 먼저 열었어" in pb.inner_text("#toast"), "D: SC402 힌트 먼저 안내 toast")
    check("비례" in q402.locator(".qi-hint").inner_text(), "D: SC402 1단계 힌트 내용 표시")
    q402.locator('[data-st-action="sci-explain"]').click(); pb.wait_for_timeout(250)
    q402 = pb.locator("#q-SC402")
    check(q402.locator(".qi-explain").count() == 1 and "10cm" in q402.locator(".qi-explain").inner_text(), "D: SC402 해설 두 번째 클릭 → 전체 해설 공개(10cm)")
    clear_toast(pb)
    # 다시 풀기(SC403: 오답 → 결과 → 다시 풀기 → 미응답)
    ans403 = pb.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC403').answer")
    wrong403 = (ans403 + 1) % 4
    pb.locator(f'#q-SC403 .opt[data-i="{wrong403}"]').click(); pb.wait_for_timeout(260)
    check("아쉬워" in pb.locator("#q-SC403 .qi-result").inner_text(), "D: SC403 오답 → '아쉬워' 결과")
    dismiss_poca(pb)
    pb.locator('#q-SC403 [data-st-action="sci-reset"]').click(); pb.wait_for_timeout(250)
    check(pb.locator("#q-SC403 .opt.correct").count() == 0 and pb.locator("#q-SC403 .qi-result").count() == 0 and pb.locator('#q-SC403 [data-st-action="sci-reset"]').count() == 0, "D: SC403 다시 풀기 → 미응답 상태로 복귀")
    ok_btn = pb.evaluate("""() => Array.from(document.querySelectorAll('#app .q-item')).every(el => el.querySelector('[data-st-action="sci-hint"]') && el.querySelector('[data-st-action="sci-explain"]') && el.querySelector('[data-st-action="sci-ask"]'))""")
    check(ok_btn, "D: 단원 12 전 문항 힌트·해설·AI 질문 버튼 존재")

    # ═════════════ E) 국어 새 세트 렌더 ═════════════
    pb.locator('[data-st-action="home"]').first.click(); pb.wait_for_timeout(300)
    pb.locator('[data-study-open="korean"]').click(); pb.wait_for_selector(".study-passage"); pb.wait_for_timeout(250)
    check(pb.locator(".unit-tab").count() == 24, f"E: 국어 세트 탭 24개 — {pb.locator('.unit-tab').count()}")
    check(pb.locator(".unit-tab-sep").all_inner_texts() == ["시즌 1", "시즌 2", "시즌 3", "시즌 4", "시즌 5", "시즌 6"], f"E: 시즌 구분 라벨 6개 — {pb.locator('.unit-tab-sep').all_inner_texts()}")
    tabs = pb.locator(".unit-tab").all_inner_texts()
    check(tabs[12].startswith("13. 음운 변동") and tabs[13].startswith("14. 형태소") and tabs[14].startswith("15. 귀납") and tabs[15].startswith("16. 상관관계") and tabs[16].startswith("17. 서시") and tabs[17].startswith("18. 산유화") and tabs[18].startswith("19. 빌린 책") and tabs[19].startswith("20. 아버지의 낡은 라디오") and tabs[20].startswith("21. 하여가") and tabs[21].startswith("22. 주몽") and tabs[22].startswith("23. 수요") and tabs[23].startswith("24. 죄수의 딜레마"),
          f"E: 새 세트 탭 라벨 — {tabs[12:]}")
    for i in range(12, 24):
        pb.locator(f'.unit-tab[data-i="{i}"]').click(); pb.wait_for_timeout(230)
        s = kor["sets"][i]
        codes = pb.locator(".q-item .qi-code").all_inner_texts()
        check(codes == [q["code"] for q in s["qs"]], f"E: 세트 {i+1} {s['short']} 코드 {codes}")
        check(pb.locator(".study-passage .para").count() == s["paras"] and pb.locator(".study-passage .kw-mark").count() >= 4, f"E: 세트 {i+1} 지문 {s['paras']}문단 · 핵심어 하이라이트 {pb.locator('.study-passage .kw-mark').count()}개")
        kick = pb.inner_text(".study-kicker")
        check(f"시즌 {s['season']}" in kick, f"E: 세트 {i+1} 헤더 시즌 표시 — {kick}")
        if i < 14:
            check(pb.locator(".q-item.essay-item").count() == 0 and pb.locator(".q-item").count() == 4 and "✏️ 객관식 4문항" in pb.inner_text(".unit-quiz h3"), f"E: 세트 {i+1} 문법 — 객관식 4문항(서술형 없음) · 헤딩 '객관식 4문항'")
        else:
            check(pb.locator(".q-item.essay-item").count() == 2 and pb.locator(".q-item").count() == 4 and "✏️ 객관식 2문항 + ✍️ 서술형 2문항" in pb.inner_text(".unit-quiz h3"), f"E: 세트 {i+1} — 객관식 2 + 서술형 2 · 헤딩")
        no_overflow(pb, f"E 세트 {i+1}")
        clear_toast(pb)
        if i in (12, 14, 16, 18, 20, 22):
            shot(pb, f"E_set{i+1}_{s['qs'][0]['code']}.png")
    # 시 지문 줄바꿈 렌더(서시 1문단 높이 > 한 줄, 줄 수만큼 높음)
    pb.locator('.unit-tab[data-i="16"]').click(); pb.wait_for_timeout(220)
    h17 = pb.locator(".study-passage .para").first.bounding_box()["height"]
    check(h17 > 90, f"E: 세트 17 「서시」 1문단 줄바꿈 렌더(높이 {h17:.0f}px > 90)")
    check("죽는 날까지 하늘을 우러러" in pb.inner_text(".study-passage") and "오늘 밤에도 별이 바람에 스치운다" in pb.inner_text(".study-passage"), "E: 세트 17 「서시」 지문 표시")
    pb.locator('.unit-tab[data-i="17"]').click(); pb.wait_for_timeout(220)
    h18 = pb.locator(".study-passage .para").first.bounding_box()["height"]
    check(h18 > 80, f"E: 세트 18 「산유화」 1문단 줄바꿈 렌더(높이 {h18:.0f}px > 80)")
    check(pb.locator(".study-passage .para").count() == 4 and "저만치 혼자서 피어 있네" in pb.inner_text(".study-passage"), "E: 세트 18 「산유화」 4연 표시")
    shot(pb, "E_set17_KR501_poem.png", full=False)
    # 〈보기〉 box 렌더
    pb.locator('.unit-tab[data-i="12"]').click(); pb.wait_for_timeout(200)
    check(pb.locator("#q-KR402 .box").count() == 1 and "솜이불" in pb.inner_text("#q-KR402 .box") and "놓고" in pb.inner_text("#q-KR402 .box"), "E: KR402 〈보기〉 box 렌더(솜이불·신라·놓고)")
    pb.locator('.unit-tab[data-i="14"]').click(); pb.wait_for_timeout(200)
    check(pb.locator("#q-KR410 .box").count() == 1 and "펭귄" in pb.inner_text("#q-KR410 .box"), "E: KR410 〈보기〉 box 렌더(삼단 논법)")
    pb.locator('.unit-tab[data-i="22"]').click(); pb.wait_for_timeout(200)
    check(pb.locator("#q-KR610 .box").count() == 1 and "영화 표" in pb.inner_text("#q-KR610 .box"), "E: KR610 〈보기〉 box 렌더(영화 표)")

    # ═════════════ F) 국어 풀이 — KR401 정답·포카 / KR503 서술형 자가 채점 ═════════════
    pb.locator('.unit-tab[data-i="12"]').click(); pb.wait_for_timeout(220)
    ans401k = pb.evaluate("KOREAN_STUDY.questions.find(q => q.code === 'KR401').answer")
    pb.locator(f'#q-KR401 .opt[data-i="{ans401k}"]').click(); pb.wait_for_timeout(300)
    check("정답!" in pb.locator("#q-KR401 .qi-result").inner_text(), "F: KR401(음운 변동) 정답 즉시 채점")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "KR401 보상" in pop.inner_text(), "F: KR401 첫 정답 → 포카 조각 팝업('KR401 보상')")
    dismiss_poca(pb)
    check("객관식 1/64 정답 · 서술형 첨삭 0/32" in pb.inner_text("#app .study-progress-row .spr-text"), f"F: 국어 진행률 줄 '객관식 1/64 정답 · 서술형 첨삭 0/32' — {pb.inner_text('#app .study-progress-row .spr-text')}")
    pb.locator('.unit-tab[data-i="16"]').click(); pb.wait_for_timeout(250)
    q503 = pb.locator('.q-item[data-code="KR503"]')
    check(q503.locator(".self-check").count() == 1 and q503.locator('input[data-st-change="kor-self"]').count() == 3, "F: KR503 서술형(키 없음) → 자가 체크 3개")
    labels = [q503.locator(".crit-list label").nth(k).inner_text().strip() for k in range(3)]
    check(all(l.endswith("?") for l in labels), "F: KR503 채점 기준 질문형 3개('?')")
    check(q503.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and q503.locator(".model-body").get_attribute("hidden") is not None, "F: KR503 모범 답안 기본 숨김")
    ta = pb.locator("#essay-KR503")
    ta.fill("잎새에 이는 바람에도 괴로워할 만큼 자신을 돌아보는 성찰의 태도를 보이고, 별을 노래하는 마음으로 사랑하고 주어진 길을 걸어가야겠다는 결심을 다진다.")
    pb.wait_for_timeout(250)
    check("자" in pb.inner_text("#essay-count-KR503"), f"F: KR503 글자 수 카운터 갱신 — {pb.inner_text('#essay-count-KR503')}")
    pb.locator('#q-KR503 input[data-st-change="kor-self"][data-ci="0"]').check(); pb.wait_for_timeout(220)
    dismiss_poca(pb)
    check("0.5점" in q503.locator(".grade-badge").inner_text() or "0점" in q503.locator(".grade-badge").inner_text(), f"F: KR503 자가 체크 1개 → 0점 유지 — {q503.locator('.grade-badge').inner_text()}")
    pb.locator('#q-KR503 input[data-st-change="kor-self"][data-ci="1"]').check(); pb.wait_for_timeout(280)
    q503 = pb.locator('.q-item[data-code="KR503"]')
    check("중 · 0.5점" in q503.locator(".grade-badge").inner_text(), f"F: KR503 자가 체크 2개 → '중 · 0.5점' — {q503.locator('.grade-badge').inner_text()}")
    pop = pb.locator("#poca-root .poca-award")
    check(pop.count() == 1 and "KR503 보상" in pop.inner_text(), "F: KR503 자가 채점 통과(0.5점) → 포카 조각 팝업 1회('KR503 보상')")
    dismiss_poca(pb)
    check("서술형 첨삭 1/32" in pb.inner_text("#app .study-progress-row .spr-text"), "F: 진행률 줄 '서술형 첨삭 1/32' 반영")
    shot(pb, "F_KR503_essay_selfcheck_360.png", full=False)
    pb.locator('#q-KR503 [data-st-action="kor-essay-reset"]').click(); pb.wait_for_timeout(250)
    q503 = pb.locator('.q-item[data-code="KR503"]')
    check(q503.locator(".grade-badge").count() == 0 and pb.locator("#essay-KR503").input_value() == "", "F: KR503 답안·채점 지우기 → 미채점 복귀")
    clear_toast(pb)

    # ═════════════ G) 딥링크 ═════════════
    ctxG = make_ctx(b); pg = ctxG.new_page(); pg.route("https://api.github.com/**", api_stub)
    pg.goto(BASE + "?code=SC409", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("운동 그래프" in pg.inner_text(".study-title") and pg.locator("#q-SC409").count() == 1 and pg.locator("#q-SC409 .box svg.q-fig").count() == 1, "G: 딥링크 ?code=SC409 → 운동 그래프 단원·SC409 그래프 렌더")
    pg.goto(BASE + "?code=SC601", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("질량 보존" in pg.inner_text(".study-title") and pg.locator("#q-SC601").count() == 1 and "시즌 6" in pg.inner_text(".study-kicker"), "G: 딥링크 ?code=SC601 → 질량 보존 단원(시즌 6)·SC601 렌더")
    pg.goto(BASE + "?code=KR503", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("서시" in pg.inner_text(".study-title") and pg.locator("#q-KR503").count() == 1 and pg.locator("#q-KR503.essay-item").count() == 1, "G: 딥링크 ?code=KR503 → 「서시」 세트·KR503 서술형 렌더")
    pg.goto(BASE + "?code=KR613", wait_until="networkidle"); pg.wait_for_timeout(350)
    check("죄수의 딜레마" in pg.inner_text(".study-title") and pg.locator("#q-KR613").count() == 1 and "시즌 6" in pg.inner_text(".study-kicker"), "G: 딥링크 ?code=KR613 → 죄수의 딜레마 세트(시즌 6)·KR613 렌더")
    ctxG.close()
    pb.close(); ctxB.close()

    # ═════════════ H) 동기화 — 새 코드가 기존 시즌1~3 키와 함께 PUT ═════════════
    base_doc = {"v": 1, "updated_at": "2026-12-30T00:00:00.000Z", "poca": {"v": 2, "rev": 1, "pieces": {}, "dup": {}, "dupSeq": {}, "special": {}, "awardedQuestions": {}, "completedCount": 0, "history": []},
                "time": {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0, "last_active": 0, "updated_at": 0},
                "study_lab": {"science": {"answers": {"SC101": 3}, "hints": {}, "explains": {}, "answerAt": {"SC101": 100}, "hintAt": {}, "explainAt": {}},
                              "korean": {"choice": {"KR101": 3, "KR201": 2, "KR301": 1}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {}, "choiceAt": {"KR101": 100}, "hintAt": {}, "explainAt": {}, "essayAt": {}, "gradeAt": {}, "memoAt": {}, "highlightAt": {}},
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
    # 과학 새 문항 SC401 정답
    ph.locator('[data-study-open="science"]').click(); ph.wait_for_timeout(300)
    ph.locator('.unit-tab[data-i="11"]').click(); ph.wait_for_timeout(200)
    a401 = ph.evaluate("SCIENCE_STUDY.questions.find(q => q.code === 'SC401').answer")
    ph.locator(f'#q-SC401 .opt[data-i="{a401}"]').click(); ph.wait_for_timeout(260)
    dismiss_poca(ph)
    # 국어 새 문항 KR401 정답 + KR503 자가 채점 2개
    ph.locator('[data-st-action="home"]').first.click(); ph.wait_for_timeout(300)
    ph.locator('[data-study-open="korean"]').click(); ph.wait_for_selector(".study-passage"); ph.wait_for_timeout(250)
    ph.locator('.unit-tab[data-i="12"]').click(); ph.wait_for_timeout(200)
    a401k = ph.evaluate("KOREAN_STUDY.questions.find(q => q.code === 'KR401').answer")
    ph.locator(f'#q-KR401 .opt[data-i="{a401k}"]').click(); ph.wait_for_timeout(260)
    dismiss_poca(ph)
    ph.locator('.unit-tab[data-i="16"]').click(); ph.wait_for_timeout(200)
    ph.locator("#essay-KR503").fill("잎새에 이는 바람에도 괴로워했던 화자는 별을 노래하며 사랑하고 주어진 길을 걸어가겠다고 다짐한다.")
    ph.wait_for_timeout(200)
    ph.locator('#q-KR503 input[data-st-change="kor-self"][data-ci="0"]').check(); ph.wait_for_timeout(200); dismiss_poca(ph)
    ph.locator('#q-KR503 input[data-st-change="kor-self"][data-ci="1"]').check(); ph.wait_for_timeout(200); dismiss_poca(ph)
    ph.wait_for_timeout(3500)
    last = api_state["put_docs"][-1] if api_state["put_docs"] else {}
    scd = (last.get("study_lab", {}) or {}).get("science", {}) or {}
    krd = (last.get("study_lab", {}) or {}).get("korean", {}) or {}
    check(api_state["puts"] >= 1, f"H: 새 문항 풀이 자동 PUT {api_state['puts']}회 (모의 GitHub · 실제 sync-data 무수정)")
    check(scd.get("answers", {}).get("SC401") == a401 and scd.get("answers", {}).get("SC101") == 3, "H: PUT science.answers — SC401 추가 + 기존 SC101 유지")
    check(scd.get("answerAt", {}).get("SC401", 0) > 0 and scd.get("answerAt", {}).get("SC101") == 100, "H: PUT science.answerAt — SC401 타임스탬프 + SC101 유지")
    check(krd.get("choice", {}).get("KR401") == a401k and krd.get("choice", {}).get("KR101") == 3 and krd.get("choice", {}).get("KR201") == 2 and krd.get("choice", {}).get("KR301") == 1, "H: PUT korean.choice — KR401 추가 + 기존 KR101·KR201·KR301 유지")
    check(krd.get("choiceAt", {}).get("KR401", 0) > 0, "H: PUT korean.choiceAt — KR401 타임스탬프")
    check("바람" in (krd.get("essays", {}).get("KR503") or "") and krd.get("grades", {}).get("KR503", {}).get("source") == "self" and krd.get("grades", {}).get("KR503", {}).get("score") == 0.5,
          "H: PUT korean.essays/grades — KR503 서술형 답안·자가 채점(0.5)")
    check(krd.get("gradeAt", {}).get("KR503", 0) > 0 and krd.get("essayAt", {}).get("KR503", 0) > 0, "H: PUT korean.essayAt/gradeAt — KR503 타임스탬프")
    pd = (last.get("poca", {}) or {}).get("awardedQuestions", {}) or {}
    check("SC401" in pd and "KR401" in pd and "KR503" in pd, f"H: PUT poca.awardedQuestions — 새 코드 보상 기록 {sorted(pd.keys())}")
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
