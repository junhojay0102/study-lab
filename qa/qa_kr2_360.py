#!/usr/bin/env python3
"""study-lab 📖 국어 탈내신 비문학 시즌 2 (KR201~KR216) + 💬 AI한테 바로 질문 QA (360×800)

검증 범위:
 A) 홈·국어 8세트 렌더: 홈 국어 카드(8세트·32문항·객관식 0/24·서술형 첨삭 0/8·시즌 1/2 구분)
    → 세트 탭 8개 + 시즌 구분 라벨 2개 → 8세트(KR101~KR116 · KR201~KR216) 각각 지문 4문단·문항 4개(3객+1서)·코드·분량·가로 넘침 0.
 B) 시즌 1 기존 진도 보존: 시즌 1 12객관식 + 4서술형 채점 + 포카 awardedQuestions 를 심고
    홈/세트1 진도·진행률(객관식 12/24 · 서술형 첨삭 4/8) 유지, 새 세트는 미응답,
    새 KR201 정답 후에도 시즌 1 choice/essays/grades/awardedQuestions 키가 그대로.
 B2) 토큰 + 상태 모의 api.github.com: 원격 시즌 1 진도 병합 → KR201 답안 PUT 문서에
    study_lab.korean 스키마(choice/hints/explains/essays/grades/memos/highlights) 그대로 + 시즌 1 키 보존 + KR201 추가.
 C) 새 객관식 채점·포카: KR201 정답 즉시 채점 → 포카 조각 팝업 1회(KR201 보상) → 다시 풀기 후 재정답 재지급 없음.
    KR202 오답 → 정답 안내·지급 없음.
 D) KR204 서술형(키 없음): selfcheckhide(질문형 루브릭 3개 '?'·모범 답안 기본 숨김·토글) +
    imefix(한글 IME 조합 중 progresssync:applied·storage·scroll 섞어도 노드/포커스/100% 입력/스크롤 유지) +
    자가 채점 2개=0.5점·포카 1회, 3개=1점 재지급 없음. 키 없으면 💬 AI한테 바로 질문 버튼 없음.
 E) KR204 서술형(키 있음 + 모의 Gemini): hidewithkey(자가 체크·모범 답안 DOM 부재) → AI 첨삭 결과 →
    결과 카드 바로 아래 `💬 AI한테 바로 질문` → .ask-modal(data-ask-mode=korean) 문맥(지문·문항·답안·첨삭 결과) 표시·
    추천 칩 3개 → 칩 입력 → 모달 안 한글 IME 타이핑 중 동기화 이벤트에도 무손실·스크롤 유지 →
    전송 시 Gemini 요청에 지문·문항·학생 답안·등급/점수·기준별 ✓/✗·피드백·질문 포함 → 답변 표시 →
    모달 하단 여백(--modal-bottom-clear 124px)으로 버튼이 탭 바 위 → 닫기.
 E2) 시즌 1 KR104 에서도 AI 첨삭 후 같은 버튼·모달(문맥 KR104) 동작.
 F) 8개 서술형(KR104/108/112/116 · KR204/208/212/216): 키+AI 첨삭 결과 있으면 모두 버튼 1개·자가체크/모범답안 0,
    키 없으면 KR204/208/212/216 모두 질문형 루브릭 3개 + 숨긴 모범 답안 토글.
 G) 데이터 무결성: 코드 KR201~KR216 연속·고유, 세트마다 문법/논리 역할 1 + 일치 1 + 명제/적용 1 + 서술형 1,
    criteria 3개 질문형, hint·explanation·keywords·modelAnswer 존재. 시즌 1 코드 KR101~KR116 불변.
 H) 모든 화면 가로 넘침 0 · 콘솔/페이지 오류 0.

실행: QA_OUT=/workspace/downloads/study-lab-kr2-qa python3 qa/qa_kr2_360.py
      LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_TAG=live QA_OUT=/workspace/downloads/study-lab-kr2-qa python3 qa/qa_kr2_360.py
"""
import http.server, threading, functools, os, json, sys, base64, time, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_BASE = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-kr2-shots")
TAG = os.environ.get("QA_TAG") or "local"
OUT = os.path.join(OUT_BASE, TAG)
os.makedirs(OUT, exist_ok=True)
PORT = int(os.environ.get("QA_PORT") or 8780)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
W, H = 360, 800

FAKE_KEY = "AIzaSyFAKEKEYFORQATESTONLY_1234567890"
FAKE_PAT = "ghp_FAKETOKENFORQATEST1234567890abcdef"

KR204_ESSAY = ("공리주의는 결과가 가져오는 행복의 양으로 옳고 그름을 판단하므로 한 사람을 희생해 다섯 명을 살리는 편이 낫다고 본다. "
               "반면 칸트의 의무론은 정언명령에 따라 인간을 수단으로 대하지 말아야 한다고 보아 한 사람을 밀어 넣는 행위는 옳지 않다고 본다.")
KR104_ESSAY = ("무지의 베일 뒤에서는 사람들이 자기 처지를 모른 채 규칙을 고르게 된다. 그래서 가장 형편이 나쁜 사람에게도 이득이 되는 "
               "차등의 원칙과 평등한 자유의 원칙을 고르게 된다.")
MOCK_FEEDBACK = "지문의 핵심 개념을 근거로 잘 설명했어! 부족한 기준을 보태면 더 좋아."
MOCK_ANSWER = "2번 기준이 ✗인 이유는 지문의 핵심 용어를 직접 언급하지 않았기 때문이야. 지문 3문단의 문장을 근거로 덧붙이면 만점이야."
SEASON1_CHOICE_CODES = ["KR101", "KR102", "KR103", "KR105", "KR106", "KR107", "KR109", "KR110", "KR111", "KR113", "KR114", "KR115"]
SEASON1_ESSAY_CODES = ["KR104", "KR108", "KR112", "KR116"]
NEW_ESSAY_CODES = ["KR204", "KR208", "KR212", "KR216"]
ALL_CODES = sum([[f"KR{sn}{i:02d}" for i in range(1, 17)] for sn in (1, 2, 3, 4, 5, 6)], [])
SET_CODES = {
    0: ["KR101", "KR102", "KR103", "KR104"], 1: ["KR105", "KR106", "KR107", "KR108"],
    2: ["KR109", "KR110", "KR111", "KR112"], 3: ["KR113", "KR114", "KR115", "KR116"],
    4: ["KR201", "KR202", "KR203", "KR204"], 5: ["KR205", "KR206", "KR207", "KR208"],
    6: ["KR209", "KR210", "KR211", "KR212"], 7: ["KR213", "KR214", "KR215", "KR216"],
    8: ["KR301", "KR302", "KR303", "KR304"], 9: ["KR305", "KR306", "KR307", "KR308"],
    10: ["KR309", "KR310", "KR311", "KR312"], 11: ["KR313", "KR314", "KR315", "KR316"],
    12: ["KR401", "KR402", "KR403", "KR404"], 13: ["KR405", "KR406", "KR407", "KR408"],
    14: ["KR409", "KR410", "KR411", "KR412"], 15: ["KR413", "KR414", "KR415", "KR416"],
    16: ["KR501", "KR502", "KR503", "KR504"], 17: ["KR505", "KR506", "KR507", "KR508"],
    18: ["KR509", "KR510", "KR511", "KR512"], 19: ["KR513", "KR514", "KR515", "KR516"],
    20: ["KR601", "KR602", "KR603", "KR604"], 21: ["KR605", "KR606", "KR607", "KR608"],
    22: ["KR609", "KR610", "KR611", "KR612"], 23: ["KR613", "KR614", "KR615", "KR616"],
}
SET_SHORT = {0: "롤스", 1: "쿤", 2: "카너먼", 3: "벤야민", 4: "공리·칸트", 5: "하딘·오스트롬", 6: "엔트로피", 7: "소쉬르",
             8: "문장 성분", 9: "품사·어절", 10: "파스퇴르 실험", 11: "확증 편향·반증",
             12: "음운 변동", 13: "형태소", 14: "귀납", 15: "상관관계", 16: "서시", 17: "산유화",
             18: "빌린 책", 19: "아버지의 낡은 라디오", 20: "하여가", 21: "주몽", 22: "수요", 23: "죄수의 딜레마"}

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def shot(page, name, full=False):
    path = os.path.join(OUT, name)
    page.screenshot(path=path, full_page=full)
    return path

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

def make_ctx(b, init_script=None, ua=None):
    kw = dict(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    if ua:
        kw["user_agent"] = ua
    ctx = b.new_context(**kw)
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx

def dismiss_poca(page):
    if page.locator('#poca-root [data-poca-action="close"]').count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(160)

def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(100)

def fire_applied(page, keys):
    page.evaluate("""(keys) => { window.dispatchEvent(new CustomEvent('progresssync:applied', { detail: { keys: keys } })); }""", keys)

def fire_storage(page, key, value_json):
    page.evaluate("""([key, val]) => { window.dispatchEvent(new StorageEvent('storage', { key: key, newValue: val })); }""", [key, value_json])

def type_korean_ime(page, cdp, text, hooks=None):
    hooks = hooks or {}
    done = ""
    for i, ch in enumerate(text):
        cdp.send("Input.imeSetComposition", {"text": ch, "selectionStart": len(done) + 1, "selectionEnd": len(done) + 1})
        page.wait_for_timeout(25)
        mid = hooks.get(("mid", i))
        if mid:
            mid(i, done)
        cdp.send("Input.insertText", {"text": ch})
        done += ch
        page.wait_for_timeout(25)
        post = hooks.get(("post", i))
        if post:
            post(i, done)
    return done

def goto_korean(page, url):
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(380)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(260)

def go_tab(page, i):
    page.locator(f'.unit-tab[data-i="{i}"]').click()
    page.wait_for_timeout(200)


def build_mock_gemini(calls):
    def mock_gemini(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"})
            return
        body = req.post_data or ""
        calls.append({"body": body, "url": req.url, "headers": dict(req.headers)})
        if "국어 서술형 채점" in body:
            inner = {"level": "중", "score": 0.5, "criteria": [
                {"index": 1, "met": True, "note": "기준 1 근거를 지문에서 찾음"},
                {"index": 2, "met": False, "note": "핵심 개념 설명 부족"},
                {"index": 3, "met": True, "note": "두 개념을 비교해 연결함"}],
                "feedback": MOCK_FEEDBACK}
        elif "국어 서술형 AI 첨삭 후속 질문" in body:
            inner = {"answer": MOCK_ANSWER}
        else:
            inner = {"answer": "과학 선생님의 답이야."}
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps(inner, ensure_ascii=False)}]}}]}
        route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"},
                      body=json.dumps(payload, ensure_ascii=False))
    return mock_gemini


srv = None
if LIVE_URL:
    URL = LIVE_URL
else:
    handler = functools.partial(QuietHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    srv.allow_reuse_address = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = f"http://127.0.0.1:{PORT}/"

env = dict(os.environ)
if os.path.isdir(DEPS):
    env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
print("URL:", URL, "| OUT:", OUT, "| TAG:", TAG)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env) if EXE else p.chromium.launch(args=["--no-sandbox"], env=env)

    # ═════════════ G) 데이터 무결성 (먼저 빠르게) ═════════════
    ctx0 = make_ctx(b)
    p0 = ctx0.new_page()
    p0.route("https://api.github.com/**", api_stub)
    p0.goto(URL, wait_until="networkidle"); p0.wait_for_timeout(300)
    d = p0.evaluate("""() => {
      const K = window.KOREAN_STUDY;
      return {
        subtitle: K.subtitle, total: K.questions.length, sets: K.sets.map(s => ({
          id: s.id, setNo: s.setNo, season: s.season || 1, short: s.shortTitle, from: s.codeFrom, to: s.codeTo,
          paras: s.passage.paragraphs.length, chars: s.passage.paragraphs.join('').length,
          keyTerms: s.passage.keyTerms.length,
          qs: s.questions.map(q => ({ code: q.code, type: q.type, topic: q.topic, answer: q.answer, nOpt: (q.options||[]).length,
            hint: q.hint || '', expl: q.explanation || '', crit: q.criteria || [], kw: q.keywords || [], ma: q.modelAnswer || '' }))
        }))
      };
    }""")
    check(d["total"] == 96 and len(d["sets"]) == 24, f"G: 국어 96문항 · 24세트 — {d['total']} / {len(d['sets'])}")
    check("24세트" in d["subtitle"] and "96문항" in d["subtitle"] and "64" in d["subtitle"] and "32" in d["subtitle"], f"G: subtitle — {d['subtitle']}")
    all_codes = [q["code"] for s in d["sets"] for q in s["qs"]]
    check(all_codes == ALL_CODES and len(set(all_codes)) == 96, "G: 문항 코드 KR101~KR116 … KR601~KR616(시즌 1~6) 연속·고유 96개")
    s1_ok = all(s["setNo"] == i + 1 and s["season"] == (1 + i // 4) for i, s in enumerate(d["sets"]))
    check(s1_ok, "G: 세트 1~4=시즌 1 · 5~8=시즌 2 · 9~12=시즌 3 · 13~16=시즌 4 · 17~20=시즌 5 · 21~24=시즌 6 메타")
    for i, s in enumerate(d["sets"]):
        if i < 12:
            ok = ([q["code"] for q in s["qs"]] == SET_CODES[i] and s["paras"] == 4 and 700 <= s["chars"] <= 1100 and s["keyTerms"] >= 4)
        else:
            ok = ([q["code"] for q in s["qs"]] == SET_CODES[i] and s["paras"] >= 3 and 100 <= s["chars"] <= 1150 and s["keyTerms"] >= 4)
        check(ok, f"G: 세트 {i+1} {s['short']} — 코드 {s['from']}~{s['to']} · {s['paras']}문단 {s['chars']}자 · 핵심어 {s['keyTerms']}")
    for s in d["sets"][4:8]:
        qs = s["qs"]
        types = [q["type"] for q in qs]
        topics = " ".join(q["topic"] for q in qs)
        grammar = any(("문장 성분" in q["topic"] or "접속 표현" in q["topic"] or "지시 표현" in q["topic"]) for q in qs)
        match = any("일치" in q["topic"] for q in qs)
        logic = any(("명제" in q["topic"] or "논리 적용" in q["topic"]) for q in qs)
        essay = len(qs) == 4 and types == ["choice", "choice", "choice", "essay"]
        choice_ok = all(0 <= q["answer"] < q["nOpt"] and q["hint"] and q["expl"] for q in qs[:3])
        e = qs[3]
        crit_ok = len(e["crit"]) == 3 and all(c.strip().endswith("?") for c in e["crit"])
        content_ok = bool(e["hint"] and e["ma"] and len(e["kw"]) >= 6)
        check(grammar and match and logic, f"G: {s['short']} 객관식 구성 — 문법/논리역할 1 · 일치 1 · 명제/적용 1")
        check(essay and choice_ok, f"G: {s['short']} 문항 유형(객3+서1) · 정답 인덱스 · 힌트·해설")
        check(crit_ok and content_ok, f"G: {s['short']} 서술형 루브릭 질문형 3개 · 힌트·모범답안·키워드({len(e['kw'])})")
    check(len({q["code"] for s in d["sets"][:4] for q in s["qs"]} & set(ALL_CODES[:16])) == 16, "G: 시즌 1 코드 KR101~KR116 그대로 존재")
    # 시즌 3 (KR301~KR316) — 문법 2세트(객관식 4·4) + 비문학 2세트(객관식 2 + 서술형 2)
    for si in (8, 9):
        qs = d["sets"][si]["qs"]
        ok = ([q["type"] for q in qs] == ["choice"] * 4 and all(0 <= q["answer"] < q["nOpt"] and q["hint"] and q["expl"] for q in qs))
        check(ok, f"G: 시즌 3 문법 세트 {si+1} {d['sets'][si]['short']} — 객관식 4 · 정답 인덱스 · 힌트·해설")
    for si in (10, 11):
        qs = d["sets"][si]["qs"]
        types = [q["type"] for q in qs]
        choice_ok = all(0 <= q["answer"] < q["nOpt"] and q["hint"] and q["expl"] for q in qs[:2])
        e_ok = all(len(e["crit"]) == 3 and all(c.strip().endswith("?") for c in e["crit"]) and e["hint"] and e["ma"] and len(e["kw"]) >= 6 for e in qs[2:])
        check(types == ["choice", "choice", "essay", "essay"] and choice_ok, f"G: 시즌 3 비문학 세트 {si+1} {d['sets'][si]['short']} — 객관식 2 + 서술형 2")
        check(e_ok, f"G: 시즌 3 비문학 세트 {si+1} 서술형 2문항 — 질문형 루브릭 3개 · 힌트·모범답안·키워드")
    check(len({q["code"] for s in d["sets"][4:8] for q in s["qs"]} & set(ALL_CODES[16:32])) == 16, "G: 시즌 2 코드 KR201~KR216 그대로 존재")
    check(len({q["code"] for s in d["sets"][8:12] for q in s["qs"]} & set(ALL_CODES[32:48])) == 16, "G: 시즌 3 코드 KR301~KR316 신규 16개")
    check(len({q["code"] for s in d["sets"][12:] for q in s["qs"]} & set(ALL_CODES[48:])) == 48, "G: 시즌 4~6 코드 KR401~KR616 신규 48개")
    ctx0.close()

    # ═════════════ A) 홈 + 8세트 렌더 ═════════════
    ctxA = make_ctx(b)
    pageA = ctxA.new_page()
    errsA = []
    pageA.on("pageerror", lambda e: errsA.append("pageerror: " + str(e)))
    pageA.on("console", lambda m: errsA.append("console: " + m.text) if m.type == "error" else None)
    pageA.route("https://api.github.com/**", api_stub)
    pageA.goto(URL, wait_until="networkidle"); pageA.wait_for_timeout(400)
    kor_card = pageA.inner_text('[data-study-open="korean"]')
    check("24세트 · 96문항" in kor_card, "A: 홈 국어 카드 배지 '24세트 · 96문항'")
    check("객관식 0/64 · 서술형 첨삭 0/32" in kor_card and "객관식 정답 0/64" in kor_card, "A: 홈 국어 카드 진행률 0/64 · 0/32")
    check(all(f"시즌 {n}" in kor_card for n in range(1, 7)), "A: 홈 국어 카드 시즌 1~6 구분 라벨")
    steps = pageA.locator('[data-study-open="korean"] .sc-step').all_inner_texts()
    check(len(steps) == 24, f"A: 홈 국어 카드 지문 칩 24개 — {len(steps)}")
    check("국어 서술형 32문항" in (pageA.locator("#key-panel").text_content() or ""), "A: AI 키 패널 문구 '국어 서술형 32문항'")
    no_overflow(pageA, "A 홈")
    clear_toast(pageA)
    shot(pageA, "A01_home_360.png", full=True)

    pageA.locator('[data-study-open="korean"]').click(); pageA.wait_for_selector(".study-passage"); pageA.wait_for_timeout(250)
    check(pageA.locator(".unit-tab").count() == 24, "A: 국어 세트 탭 24개")
    seps = pageA.locator(".unit-tab-sep").all_inner_texts()
    check(seps == ["시즌 1", "시즌 2", "시즌 3", "시즌 4", "시즌 5", "시즌 6"], f"A: 세트 탭 시즌 구분 라벨 — {seps}")
    tabs = pageA.locator(".unit-tab").all_inner_texts()
    check(len(tabs) == 24 and tabs[4].startswith("5.") and tabs[7].startswith("8.") and tabs[8].startswith("9.") and tabs[11].startswith("12.") and tabs[12].startswith("13.") and tabs[23].startswith("24."), f"A: 세트 탭 라벨 — {tabs}")
    check("객관식 0/64 정답 · 서술형 첨삭 0/32" in pageA.inner_text("#app .study-progress-row .spr-text"), "A: 국어 진행률 줄 0/64 · 0/32")
    for i in range(24):
        go_tab(pageA, i)
        codes = pageA.locator(".q-item .qi-code").all_inner_texts()
        title = pageA.inner_text(".study-title")
        check(codes == SET_CODES[i], f"A: 세트 {i+1} 코드 {codes}")
        check(SET_SHORT[i] in title, f"A: 세트 {i+1} 헤더 '{SET_SHORT[i]}' — {title}")
        check(pageA.locator(".study-passage .para").count() == d["sets"][i]["paras"] and pageA.locator(".q-item").count() == 4, f"A: 세트 {i+1} 문단 {d['sets'][i]['paras']} · 문항 4")
        paras = pageA.locator(".study-passage .para .para-text").all_inner_texts()
        clen = sum(len(x) for x in paras)
        check((700 <= clen <= 1100) if i < 12 else (100 <= clen <= 1150), f"A: 세트 {i+1} 지문 분량 {clen}자")
        check(pageA.locator(".study-passage .kw-mark").count() >= 4, f"A: 세트 {i+1} 핵심어 하이라이트 {pageA.locator('.study-passage .kw-mark').count()}개")
        no_overflow(pageA, f"A 세트 {i+1}")
        if i in (0, 3, 4, 5, 6, 7, 8, 10):
            clear_toast(pageA)
            shot(pageA, f"A02_set{i+1}_{codes[0]}.png", full=True)
    check(len(errsA) == 0, f"A: 콘솔·페이지 오류 0건 — {errsA[:3]}")
    ctxA.close()

    # ═════════════ B) 시즌 1 기존 진도 보존 ═════════════
    ctxB = make_ctx(b)
    pageB = ctxB.new_page()
    errsB = []
    pageB.on("pageerror", lambda e: errsB.append("pageerror: " + str(e)))
    pageB.on("console", lambda m: errsB.append("console: " + m.text) if m.type == "error" else None)
    pageB.route("https://api.github.com/**", api_stub)
    pageB.goto(URL, wait_until="networkidle"); pageB.wait_for_timeout(350)
    # 시즌 1 100% 진도(12객관식 정답 + 4서술형 채점) + 포카 시즌1 보상 15개를 실제 스키마 그대로 심는다
    seed_info = pageB.evaluate("""() => {
      const K = window.KOREAN_STUDY;
      const choice = {}, essays = {}, grades = {}, memos = {}, highlights = {};
      K.sets.slice(0, 4).forEach((s, si) => {
        s.questions.forEach(q => {
          if (q.type === 'choice') choice[q.code] = q.answer;
          else {
            essays[q.code] = '시즌 1 서술형 답안 ' + q.code;
            grades[q.code] = { source: 'ai', level: '상', score: 1, model: 'gemini-3.5-flash-lite',
              criteria: [{ index: 1, met: true, note: '좋음' }, { index: 2, met: true, note: '좋음' }, { index: 3, met: true, note: '좋음' }],
              feedback: '잘했어!', ts: 1797772395170 };
          }
        });
      });
      memos['KR1'] = { '0': '롤스: 무지의 베일 메모' };
      highlights['KR1'] = [1, 2];
      const kor = { choice, hints: { KR101: true }, explains: {}, essays, grades, memos, highlights };
      const awarded = {};
      ['KR101','KR102','KR103','KR104','KR105','KR106','KR107','KR108','KR109','KR110','KR111','KR112','KR113','KR114','KR115'].forEach((c, i) => {
        awarded[c] = { member: 'beomgyu', card: (i % 2 ? 's2_beomgyu' : 'beomgyu'), season: (i % 2 ? 's2' : 's1'), at: 1797772300000 + i };
      });
      const poca = { v: 2,
        pieces: { beomgyu: 4, taehyun: 3, soobin: 2, yeonjun: 0, hueningkai: 1, s2_beomgyu: 2, s2_taehyun: 2, s2_soobin: 0, s2_yeonjun: 1, s2_hueningkai: 0 },
        dup: { beomgyu: 0, taehyun: 0, soobin: 0, yeonjun: 0, hueningkai: 0, s2_beomgyu: 0, s2_taehyun: 0, s2_soobin: 0, s2_yeonjun: 0, s2_hueningkai: 0 },
        special: {}, awardedQuestions: awarded, completedCount: 1, history: [] };
      localStorage.setItem('study_lab_study_korean_v1', JSON.stringify(kor));
      localStorage.setItem('study_lab_poca_v1', JSON.stringify(poca));
      return { choiceKeys: Object.keys(choice).sort(), essayKeys: Object.keys(essays).sort(), awarded: Object.keys(awarded).length };
    }""")
    pageB.reload(wait_until="networkidle"); pageB.wait_for_timeout(450)
    kor_card = pageB.inner_text('[data-study-open="korean"]')
    check("객관식 12/64 · 서술형 첨삭 4/32" in kor_card and "객관식 정답 12/64" in kor_card, "B: 홈 카드 시즌1 진도 유지 — 객관식 12/64 · 서술형 4/32 · 정답 12/64")
    fill_pct = pageB.evaluate("getComputedStyle(document.querySelector('[data-study-open=\"korean\"] .sp-fill')).width")
    box_w = pageB.evaluate("document.querySelector('[data-study-open=\"korean\"] .sp-bar').clientWidth")
    check(abs(float(fill_pct.replace('px', '')) / box_w - (16 / 96)) < 0.03, f"B: 홈 국어 진행률 막대 17% (16/96 · {fill_pct} / {box_w}px)")
    no_overflow(pageB, "B 홈(시즌1 진도)")
    clear_toast(pageB)
    shot(pageB, "B01_home_season1_progress_360.png", full=True)

    pageB.locator('[data-study-open="korean"]').click(); pageB.wait_for_selector(".study-passage"); pageB.wait_for_timeout(250)
    check("객관식 12/64 정답 · 서술형 첨삭 4/32" in pageB.inner_text("#app .study-progress-row .spr-text"), "B: 국어 진행률 줄 시즌1 진도 유지 (12/64 · 4/32)")
    check(pageB.locator('.unit-tab.done').count() == 4, f"B: 시즌 1 네 세트 모두 완료 표시 — done {pageB.locator('.unit-tab.done').count()}개")
    q101 = pageB.locator('.q-item[data-code="KR101"]')
    check("정답!" in q101.locator(".qi-result").inner_text() and q101.locator(".opt.correct").count() == 1,
          "B: KR101 시즌1 객관식 기존 정답 표시 유지")
    q104 = pageB.locator('.q-item[data-code="KR104"]')
    check("상 · 1점" in q104.locator(".grade-badge").inner_text() and q104.locator("#essay-KR104").input_value() == "시즌 1 서술형 답안 KR104",
          "B: KR104 시즌1 서술형 답안·채점(상·1점) 유지")
    check(pageB.locator('.q-item[data-code="KR104"] .crit-mark.ok').count() == 3, "B: KR104 시즌1 AI 첨삭 기준 ✓ 3개 유지")
    check(pageB.locator(".study-passage .para").nth(1).get_attribute("class").find("hl") >= 0, "B: 시즌1 KR1 문단 하이라이트 유지")
    pageB.locator(".study-passage .para").nth(0).locator(".para-memo > summary").click(); pageB.wait_for_timeout(100)
    check(pageB.locator(".study-passage .para").nth(0).locator(".para-memo-input").input_value() == "롤스: 무지의 베일 메모", "B: 시즌1 KR1 문단 메모 유지")
    for i in (4, 5, 6, 7):
        go_tab(pageB, i)
        n_ans = pageB.locator(".q-item .qi-result").count()
        check(n_ans == 0 and pageB.locator(".q-item .grade-badge").count() == 0 and pageB.locator(".q-item.essay-item textarea").input_value() == "",
              f"B: 새 세트 {i+1} 은 미응답 상태로 시작")

    # ── C) KR201 정답 채점 + 포카 1회 지급 + 재지급 없음 ──
    go_tab(pageB, 4)
    before = pageB.evaluate("""() => {
      const p = JSON.parse(localStorage.getItem('study_lab_poca_v1'));
      const sum = Object.values(p.pieces).reduce((a, b) => a + b, 0) + Object.values(p.dup).reduce((a, b) => a + b, 0);
      return { awarded: Object.keys(p.awardedQuestions).length, total: sum, s1choice: Object.keys(JSON.parse(localStorage.getItem('study_lab_study_korean_v1')).choice).sort() };
    }""")
    kr201_ans = pageB.evaluate("window.KOREAN_STUDY.questions.find(q => q.code === 'KR201').answer")
    pageB.evaluate("window.__origRand = Math.random; Math.random = function(){ return 0.7; };")   # 수빈 S2 1/4(미완성) 고정 → '새 포카 조각' 팝업
    pageB.locator(f'.q-item[data-code="KR201"] .opt[data-i="{kr201_ans}"]').click(); pageB.wait_for_timeout(260)
    pageB.evaluate("if (window.__origRand) Math.random = window.__origRand;")
    q201 = pageB.locator('.q-item[data-code="KR201"]')
    check("정답!" in q201.locator(".qi-result").inner_text(), "C: KR201 객관식 정답 즉시 채점")
    check(q201.locator('.opt.correct .opt-mark').inner_text().strip() == "✓ 정답", "C: KR201 선택지 '✓ 정답' 표시")
    at_pop = pageB.locator("#poca-root .poca-award").count()
    pop_txt = pageB.locator("#poca-root .poca-award").inner_text() if at_pop else ""
    check(at_pop == 1 and "새 포카 조각" in pop_txt and "KR201 보상" in pop_txt, "C: KR201 정답 → 포카 조각 획득 팝업 1회 · 'KR201 보상'")
    after = pageB.evaluate("""() => {
      const p = JSON.parse(localStorage.getItem('study_lab_poca_v1'));
      const sum = Object.values(p.pieces).reduce((a, b) => a + b, 0) + Object.values(p.dup).reduce((a, b) => a + b, 0);
      const k = JSON.parse(localStorage.getItem('study_lab_study_korean_v1'));
      return { awarded: Object.keys(p.awardedQuestions).length, total: sum, has201: !!p.awardedQuestions.KR201, code201: k.choice.KR201,
               choice: Object.keys(k.choice), s1choiceIntact: ['KR101','KR102','KR103','KR105','KR106','KR107','KR109','KR110','KR111','KR113','KR114','KR115'].every(c => k.choice[c] === (window.KOREAN_STUDY.questions.find(q=>q.code===c).answer)) };
    }""")
    check(after["has201"] and after["code201"] == kr201_ans and after["awarded"] == before["awarded"] + 1 and after["total"] == before["total"] + 1,
          f"C: KR201 포카 1조각 지급 · awarded {before['awarded']}→{after['awarded']} · 조각 {before['total']}→{after['total']}")
    check(after["s1choiceIntact"] and len(after["choice"]) == 13, "C: KR201 저장 후에도 시즌1 choice 12개 값 그대로 + KR201 추가")
    clear_toast(pageB)
    shot(pageB, "C01_KR201_correct_award_360.png", full=False)
    dismiss_poca(pageB)
    # 다시 풀기 → 재정답 → 재지급 없음
    pageB.locator('.q-item[data-code="KR201"] [data-st-action="kor-reset"]').click(); pageB.wait_for_timeout(180)
    pageB.locator(f'.q-item[data-code="KR201"] .opt[data-i="{kr201_ans}"]').click(); pageB.wait_for_timeout(260)
    again = pageB.evaluate("""() => { const p = JSON.parse(localStorage.getItem('study_lab_poca_v1')); const k = JSON.parse(localStorage.getItem('study_lab_study_korean_v1'));
      return { awarded: Object.keys(p.awardedQuestions).length, total: Object.values(p.pieces).reduce((a,b)=>a+b,0)+Object.values(p.dup).reduce((a,b)=>a+b,0), has201: !!p.awardedQuestions.KR201,
               s1Choice: Object.keys(k.choice).filter(c => c.startsWith('KR1')).length, s1Essays: Object.keys(k.essays || {}).filter(c => c.startsWith('KR1')).length, s1Grades: Object.keys(k.grades || {}).filter(c => c.startsWith('KR1')).length }; }""")
    check(pageB.locator("#poca-root .poca-award").count() == 0 and again["awarded"] == after["awarded"] and again["total"] == after["total"],
          "C: KR201 다시 풀기→재정답 재지급 없음(팝업 0 · awarded/조각 동일)")
    check(again["s1Choice"] == 12 and again["s1Essays"] == 4 and again["s1Grades"] == 4, "C: 시즌1 choice 12 · essays 4 · grades 4 보존")
    # KR202 오답 → 지급 없음
    wrong_i = (pageB.evaluate("window.KOREAN_STUDY.questions.find(q => q.code === 'KR202').answer") + 1) % 4
    pageB.locator(f'.q-item[data-code="KR202"] .opt[data-i="{wrong_i}"]').click(); pageB.wait_for_timeout(240)
    check("아쉬워!" in pageB.locator('.q-item[data-code="KR202"] .qi-result').inner_text(), "C: KR202 오답 → 오답 안내")
    check(pageB.locator("#poca-root .poca-award").count() == 0 and not pageB.evaluate("!!JSON.parse(localStorage.getItem('study_lab_poca_v1')).awardedQuestions.KR202"),
          "C: KR202 오답 → 포카 미지급")
    # 정답 공개(해설) 확인
    pageB.locator('.q-item[data-code="KR202"] [data-st-action="kor-explain"]').click(); pageB.wait_for_timeout(180)
    check("정언명령" in pageB.locator('.q-item[data-code="KR202"]').inner_text() or "해설" in pageB.locator('.q-item[data-code="KR202"]').inner_text(), "C: KR202 해설 표시")
    check(len(errsB) == 0, f"B/C: 콘솔·페이지 오류 0건 — {errsB[:3]}")
    ctxB.close()

    # ═════════════ B2) 토큰 + 모의 api.github.com: 시즌1 원격 진도 병합 → KR201 PUT 스키마 ═════════════
    base_doc = {
        "v": 1, "updated_at": "2026-12-20T14:00:00Z",
        "poca": {"v": 2, "pieces": {}, "dup": {}, "special": {}, "awardedQuestions": {}, "history": []},
        "time": {"v": 1, "total_seconds": 100, "bucket_seconds": 100, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 1},
        "study_lab": {
            "science": {"answers": {}, "hints": {}, "explains": {}},
            "korean": {"choice": {"KR101": 3, "KR105": 2}, "hints": {}, "explains": {}, "essays": {"KR104": "원격 시즌1 답안"},
                       "grades": {"KR104": {"source": "ai", "level": "상", "score": 1, "feedback": "원격 피드백", "criteria": [], "ts": 1}},
                       "memos": {}, "highlights": {}},
            "updated_at": {"science": 0, "korean": 5}},
        "vocab": {"v": 1, "updatedAt": 1, "cards": {}, "selected": [], "customSets": [], "stats": {"answered": 0, "correct": 0}, "poca": {"streak": 0}, "pref": {}},
        "listStars": {"v": 1, "resetAt": 0, "marks": {}},
        "reward": None,
    }
    api_state = {"doc": copy.deepcopy(base_doc), "sha": "sha-1", "gets": 0, "puts": 0, "put_docs": []}
    ctxB2 = make_ctx(b, init_script=f"try{{localStorage.setItem('omr.v1.pat','{FAKE_PAT}');}}catch(e){{}}")
    pageB2 = ctxB2.new_page()
    errsB2 = []
    pageB2.on("pageerror", lambda e: errsB2.append("pageerror: " + str(e)))
    pageB2.on("console", lambda m: errsB2.append("console: " + m.text) if m.type == "error" else None)

    def api_stateful(route):
        req = route.request
        cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers=cors); return
        if req.method == "GET":
            api_state["gets"] += 1
            body = json.dumps({"sha": api_state["sha"], "encoding": "base64", "content": base64.b64encode(json.dumps(api_state["doc"]).encode()).decode()})
            route.fulfill(status=200, content_type="application/json", headers=cors, body=body); return
        if req.method == "PUT":
            api_state["puts"] += 1
            data = json.loads(req.post_data or "{}")
            try:
                api_state["doc"] = json.loads(base64.b64decode(data.get("content", "")).decode())
                api_state["put_docs"].append(api_state["doc"])
            except Exception as e:
                print("PUT decode fail", e)
            api_state["sha"] = "sha-" + str(api_state["puts"] + 1)
            route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"content": {"sha": api_state["sha"]}})); return
        route.fulfill(status=404, headers=cors, body="{}")

    pageB2.route("https://api.github.com/**", api_stateful)
    pageB2.goto(URL, wait_until="networkidle"); pageB2.wait_for_timeout(1300)
    check(pageB2.evaluate("ProgressSync.getStatus().hasToken") is True and api_state["gets"] >= 1, f"B2: 토큰 감지·모의 api GET {api_state['gets']}회")
    try:
        pageB2.wait_for_function("document.querySelector('[data-study-open=\"korean\"]') && document.querySelector('[data-study-open=\"korean\"]').innerText.includes('2/64')", timeout=6000)
    except Exception as e:
        print("B2 wait card fail:", pageB2.inner_text('[data-study-open="korean"]').replace(chr(10), ' | ')[:200])
    check("객관식 2/64 · 서술형 첨삭 1/32" in pageB2.inner_text('[data-study-open="korean"]'), "B2: 원격 시즌1 진도 병합 → 홈 카드 2/64 · 1/32")
    pageB2.locator('[data-study-open="korean"]').click(); pageB2.wait_for_selector(".study-passage"); pageB2.wait_for_timeout(250)
    go_tab(pageB2, 4)
    kr201 = pageB2.evaluate("window.KOREAN_STUDY.questions.find(q => q.code === 'KR201').answer")
    pageB2.locator(f'.q-item[data-code="KR201"] .opt[data-i="{kr201}"]').click(); pageB2.wait_for_timeout(260)
    dismiss_poca(pageB2)
    pageB2.wait_for_timeout(3200)
    last = api_state["put_docs"][-1] if api_state["put_docs"] else {}
    kord = (last.get("study_lab", {}) or {}).get("korean", {}) or {}
    check(api_state["puts"] >= 1, f"B2: KR201 답안 자동 PUT {api_state['puts']}회 (모의 GitHub · 실제 sync-data 무수정)")
    legacy7 = {"choice", "hints", "explains", "essays", "grades", "memos", "highlights"}
    at7 = {"choiceAt", "hintAt", "explainAt", "essayAt", "gradeAt", "memoAt", "highlightAt"}
    check(set(kord.keys()) == legacy7 | at7,
          f"B2: study_lab.korean 스키마 — 기존 7필드 + 문항별 타임스탬프 7필드(resetsync) — {sorted(kord.keys())}")
    check(kord.get("choice", {}).get("KR201") == kr201 and kord.get("choice", {}).get("KR101") == 3 and kord.get("choice", {}).get("KR105") == 2,
          "B2: PUT 문서 choice — KR201 추가 + 원격 시즌1 KR101·KR105 값 유지")
    check(kord.get("essays", {}).get("KR104") == "원격 시즌1 답안" and kord.get("grades", {}).get("KR104", {}).get("feedback") == "원격 피드백",
          "B2: PUT 문서 essays/grades 시즌1 KR104 보존")
    check((last.get("study_lab", {}).get("updated_at", {}) or {}).get("korean", 0) > 5, "B2: study_lab.updated_at.korean 갱신")
    check(len(errsB2) == 0, f"B2: 콘솔·페이지 오류 0건 — {errsB2[:3]}")
    ctxB2.close()

    # ═════════════ D) KR204 서술형 — 키 없음: selfcheckhide + imefix + 자가 채점 ═════════════
    ctxD = make_ctx(b)
    pageD = ctxD.new_page()
    errsD = []
    pageD.on("pageerror", lambda e: errsD.append("pageerror: " + str(e)))
    pageD.on("console", lambda m: errsD.append("console: " + m.text) if m.type == "error" else None)
    pageD.route("https://api.github.com/**", api_stub)
    pageD.goto(URL + "?code=KR204", wait_until="networkidle"); pageD.wait_for_timeout(500)
    check("공리·칸트" in pageD.inner_text(".study-title") and pageD.locator("#essay-KR204").count() == 1, "D: 딥링크 ?code=KR204 → 새 세트 5 서술형 바로 열기")
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check(q204.locator(".self-check").count() == 1 and q204.locator('input[data-st-change="kor-self"]').count() == 3, "D: 키 없음 → 자가 체크 3개")
    labels = [q204.locator(".crit-list label").nth(i).inner_text().strip() for i in range(3)]
    check(all(l.endswith("?") for l in labels), f"D: KR204 채점 기준 질문형 루브릭 3개 — {labels}")
    check(q204.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and q204.locator(".model-toggle").get_attribute("aria-expanded") == "false",
          "D: 모범 답안 토글 기본 닫힘(👀 모범 답안 보기)")
    ma = pageD.evaluate("window.KOREAN_STUDY.questions.find(q=>q.code==='KR204').modelAnswer")
    check(q204.locator(".model-body").count() == 1 and q204.locator(".model-body").get_attribute("hidden") is not None and ma not in pageD.content(),
          "D: 기본 상태 모범 답안 본문·키워드 DOM 부재")
    check(q204.locator('[data-st-action="kor-ask"]').count() == 0, "D: 키 없음(자가 채점)에서는 💬 AI한테 바로 질문 버튼 없음")
    # imefix: 지문 접고, 스크롤 내리고, 한글 IME 타이핑 중 동기화·storage·scroll 섞기
    pageD.locator("details.study-passage > summary").click(); pageD.wait_for_timeout(180)
    pageD.locator("#essay-KR204").scroll_into_view_if_needed(); pageD.wait_for_timeout(200)
    pageD.locator("#essay-KR204").click(); pageD.wait_for_timeout(180)
    pageD.evaluate("""() => {
      window.__mark = document.getElementById('essay-KR204');
      window.__scrollCalls = 0;
      if (!window.__origScrollTo) { window.__origScrollTo = window.scrollTo.bind(window); window.scrollTo = function(){ window.__scrollCalls += 1; return window.__origScrollTo.apply(window, arguments); }; }
      window.__ev = { applied: [] };
      window.addEventListener('progresssync:applied', (e) => window.__ev.applied.push(e.detail && e.detail.keys));
    }""")
    pageD.evaluate("window.scrollBy(0, 40)"); pageD.wait_for_timeout(120)
    yD = pageD.evaluate("window.scrollY")
    cdpD = ctxD.new_cdp_session(pageD)
    d_text = "공리주의는 행복의 총량으로 판단하고 칸트는 의무를 중시한다."
    def d_mid(i, done):
        if i == 5:
            fire_applied(pageD, ["study_lab_study_korean_v1", "study_lab_time_v1"])
            fire_storage(pageD, "study_lab_time_v1", json.dumps({"v": 1, "total_seconds": 130, "bucket_seconds": 130, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 2}))
    def d_post(i, done):
        if i == 12:
            fire_applied(pageD, ["study_lab_time_v1"])
    typedD = type_korean_ime(pageD, cdpD, d_text, {("mid", 5): d_mid, ("post", 12): d_post})
    stD = pageD.evaluate("""() => { const t = document.getElementById('essay-KR204'); const ae = document.activeElement;
      return { same: t === window.__mark, active: !!(ae && ae.id === 'essay-KR204'), val: t.value, scrollY: window.scrollY, scrollCalls: window.__scrollCalls,
               passageOpen: document.querySelector('details.study-passage').open, countLabel: (document.getElementById('essay-count-KR204')||{}).textContent,
               applied: window.__ev.applied.length }; }""")
    check(stD["same"] and stD["active"], "D: KR204 타이핑 중 progresssync·storage에도 textarea 노드·포커스 유지 (imefix)")
    check(stD["val"] == typedD, f"D: KR204 한글 입력 100% 무손실 — {len(stD['val'])}/{len(typedD)}자")
    check(abs(stD["scrollY"] - yD) <= 1 and stD["scrollCalls"] == 0 and stD["passageOpen"] is False, f"D: 스크롤 유지·scrollTo 0회·접힌 지문 유지 (y {yD:.0f}→{stD['scrollY']:.0f})")
    check(stD["countLabel"].strip() == f"{len(typedD)}자", f"D: 글자 수 라벨 즉시 갱신 — {stD['countLabel']}")
    check(stD["applied"] >= 2, f"D: progresssync:applied 수신 {stD['applied']}회")
    pageD.evaluate("document.activeElement && document.activeElement.blur()"); pageD.wait_for_timeout(750)
    savedD = pageD.evaluate("JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').essays.KR204")
    check(savedD == typedD, "D: blur 플러시 후 KR204 답안 localStorage 저장")
    clear_toast(pageD)
    shot(pageD, "D01_KR204_typing_selfcheck_360.png", full=False)
    # 모범 답안 토글
    pageD.locator('.q-item[data-code="KR204"] .model-toggle').click(); pageD.wait_for_timeout(180)
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check(q204.locator(".model-toggle").inner_text().strip() == "🙈 모범 답안 가리기" and q204.locator(".model-toggle").get_attribute("aria-expanded") == "true" and ma in q204.inner_text(),
          "D: 👀 모범 답안 보기 → 펼침(🙈 모범 답안 가리기 · 모범 답안 표시)")
    check(q204.locator(".kw").count() >= 6, f"D: 모범 답안과 함께 핵심 키워드 칩 {q204.locator('.kw').count()}개")
    pageD.locator('.q-item[data-code="KR204"] .model-toggle').click(); pageD.wait_for_timeout(180)
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check(q204.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and ma not in pageD.content(), "D: 다시 가리기 → 모범 답안 DOM 제거")
    # 자가 채점 2개 → 0.5 → 포카 1회, 3개 → 1점 재지급 없음
    q204.locator('input[data-st-change="kor-self"][data-ci="0"]').check(); pageD.wait_for_timeout(180)
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check(q204.locator(".grade-badge").count() == 0 or "0점" in q204.inner_text(), "D: 자가 체크 1개 → 0점(뱃지 없음/0점)")
    q204.locator('input[data-st-change="kor-self"][data-ci="1"]').check(); pageD.wait_for_timeout(220)
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check("중 · 0.5점" in q204.locator(".grade-badge").inner_text(), "D: 자가 체크 2개 → 중 · 0.5점")
    check(pageD.locator("#poca-root .poca-award").count() == 1 and "KR204 보상" in pageD.locator("#poca-root .poca-award").inner_text(), "D: 자가 채점 통과(0.5점) → KR204 포카 조각 팝업 1회")
    dismiss_poca(pageD)
    q204.locator('input[data-st-change="kor-self"][data-ci="2"]').check(); pageD.wait_for_timeout(220)
    q204 = pageD.locator('.q-item[data-code="KR204"]')
    check("상 · 1점" in q204.locator(".grade-badge").inner_text() and pageD.locator("#poca-root .poca-award").count() == 0, "D: 자가 체크 3개 → 상 · 1점 · 포카 재지급 없음")
    no_overflow(pageD, "D KR204 서술형")
    check(len(errsD) == 0, f"D: 콘솔·페이지 오류 0건 — {errsD[:3]}")
    ctxD.close()

    # ═════════════ E) KR204 서술형 — 키 있음 + 모의 Gemini + 💬 AI한테 바로 질문 ═════════════
    gem = []
    ctxE = make_ctx(b, init_script=f"try{{localStorage.setItem('c15_gemini_key','{FAKE_KEY}');}}catch(e){{}}",
                    ua="Mozilla/5.0 (Linux; Android 13; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 StudySupport/1.5.1")
    pageE = ctxE.new_page()
    errsE = []
    pageE.on("pageerror", lambda e: errsE.append("pageerror: " + str(e)))
    pageE.on("console", lambda m: errsE.append("console: " + m.text) if m.type == "error" else None)
    pageE.route("https://api.github.com/**", api_stub)
    pageE.route("**/generativelanguage.googleapis.com/**", build_mock_gemini(gem))
    pageE.goto(URL + "?code=KR204", wait_until="networkidle"); pageE.wait_for_timeout(500)
    qE = pageE.locator('.q-item[data-code="KR204"]')
    check(qE.locator(".self-check").count() == 0 and qE.locator(".model-details").count() == 0 and qE.locator(".model-toggle").count() == 0,
          "E: 키 있음 → 자가 체크·모범 답안 완전 숨김 (hidewithkey)")
    pageE.locator("#essay-KR204").fill(KR204_ESSAY); pageE.wait_for_timeout(150)
    qE.locator('[data-st-action="kor-grade"]').click()
    pageE.wait_for_selector('.q-item[data-code="KR204"] .ai-box.ok', timeout=8000); pageE.wait_for_timeout(250)
    qE = pageE.locator('.q-item[data-code="KR204"]')
    ai_txt = qE.locator(".ai-box.ok").inner_text()
    check("AI 첨삭" in ai_txt and MOCK_FEEDBACK in ai_txt, "E: KR204 AI 첨삭 피드백 표시")
    check(qE.locator(".crit-mark.ok").count() == 2 and qE.locator(".crit-mark.no").count() == 1 and "중 · 0.5점" in qE.locator(".grade-badge").inner_text(),
          "E: KR204 AI 첨삭 — 기준 ✓2 · ✗1 · 중 · 0.5점")
    check(qE.locator(".self-check").count() == 0 and qE.locator(".model-details").count() == 0, "E: AI 첨삭 뒤에도 자가 체크·모범 답안 없음")
    check(pageE.locator("#poca-root .poca-award").count() == 1 and "KR204 보상" in pageE.locator("#poca-root .poca-award").inner_text(), "E: KR204 AI 첨삭 통과(0.5점) → 포카 조각 팝업 1회")
    dismiss_poca(pageE)
    check(len(gem) == 1 and "국어 서술형 채점" in gem[0]["body"] and KR204_ESSAY[:30] in gem[0]["body"] and "한 대의 전차가 제어를 잃고" in gem[0]["body"],
          "E: 1차 AI 첨삭 요청에 지문·답안 포함 (모의 Gemini 1회)")
    ask_btn = pageE.locator('.q-item[data-code="KR204"] [data-st-action="kor-ask"]')
    check(ask_btn.count() == 1 and ask_btn.inner_text().strip() == "💬 AI한테 바로 질문", "E: AI 첨삭 결과 카드 아래 '💬 AI한테 바로 질문' 버튼")
    check(pageE.evaluate("document.querySelector('.q-item[data-code=\"KR204\"] .ai-box.ok').nextElementSibling.className") == "ai-followup" and
          pageE.evaluate("document.querySelector('.q-item[data-code=\"KR204\"] .ai-box.ok').nextElementSibling.querySelector('[data-st-action=\"kor-ask\"]') !== null"),
          "E: 버튼이 AI 첨삭 결과 카드 바로 아래(.ai-followup)에 위치")
    clear_toast(pageE)
    qE.scroll_into_view_if_needed(); pageE.wait_for_timeout(200)
    shot(pageE, "E01_KR204_ai_feedback_ask_button_360.png", full=False)
    ask_btn.click(); pageE.wait_for_selector(".ask-modal"); pageE.wait_for_timeout(250)
    modal = pageE.locator(".ask-modal")
    check(pageE.get_attribute(".ask-modal", "data-ask-mode") == "korean", "E: 기존 .ask-modal 재사용 (data-ask-mode=korean)")
    check(modal.locator("h3").inner_text().strip() == "💬 AI한테 바로 질문", "E: 모달 제목 '💬 AI한테 바로 질문'")
    ctx_txt = modal.locator(".ask-ctx").inner_text()
    check("KR204" in ctx_txt and "중 · 0.5점" in ctx_txt and "기준 ✓✗✓" in ctx_txt and "지문의 핵심 개념" in ctx_txt,
          f"E: 모달 문맥 요약 — {ctx_txt.replace(chr(10), ' / ')}")
    chips = modal.locator(".ask-chip").all_inner_texts()
    check(chips == ["왜 감점됐는지 알려 줘", "어떻게 고치면 만점이야?", "지문 근거 문장 찾아 줘"], f"E: 추천 질문 칩 3개 — {chips}")
    check(pageE.locator("#ask-key-input").count() == 0, "E: 키 있음 → 모달 키 입력칸 없음")
    no_overflow(pageE, "E AI 질문 모달")
    # 모달 하단 여백(4b07ebb modalclear) — StudySupport UA(오버레이 5탭 바)
    mc = pageE.evaluate("""() => { const ov = document.querySelector('.modal-overlay'); const md = document.querySelector('.ask-modal');
      const cs = getComputedStyle(ov); const r = md.getBoundingClientRect();
      return { pad: parseFloat(cs.paddingBottom), bottom: r.bottom, innerH: window.innerHeight }; }""")
    check(mc["pad"] >= 124, f"E: 모달 오버레이 padding-bottom >= 124px — {mc['pad']:.0f}px (--modal-bottom-clear)")
    check(mc["bottom"] <= mc["innerH"] - 124 + 2, f"E: AI 질문 모달 카드 하단이 탭 바 위 — bottom {mc['bottom']:.0f} <= {mc['innerH']-124}")
    pageE.evaluate("document.querySelector('.ask-modal').scrollTop = document.querySelector('.ask-modal').scrollHeight"); pageE.wait_for_timeout(150)
    send_box = pageE.locator('.ask-modal [data-st-action="ask-send"]').bounding_box()
    hit = pageE.evaluate("""([x, y]) => { const el = document.elementFromPoint(x, y); return el ? (el.closest('[data-st-action="ask-send"]') ? 'send' : (el.tagName + '.' + el.className)) : null; }""",
                         [send_box["x"] + send_box["width"] / 2, send_box["y"] + send_box["height"] / 2])
    check(hit == "send", f"E: 모달 맨 아래 '물어보기' 버튼이 탭 바에 가리지 않음 — elementFromPoint={hit}")
    shot(pageE, "E02_ask_modal_open_360.png", full=False)
    # 모달 내부 스크롤을 조금 올려 두고 칩 → 입력칸 비우고 한글 IME 타이핑(동기화 이벤트 섞기)
    pageE.evaluate("document.querySelector('.ask-modal').scrollTop = 20")
    modal.locator(".ask-chip").nth(0).click(); pageE.wait_for_timeout(120)
    check(pageE.input_value("#ask-input") == "왜 감점됐는지 알려 줘", "E: 추천 칩 클릭 → 질문 입력칸 자동 채움")
    pageE.locator("#ask-input").fill(""); pageE.wait_for_timeout(80)
    pageE.locator("#ask-input").click(); pageE.wait_for_timeout(120)
    pageE.evaluate("""() => {
      window.__askMark = document.getElementById('ask-input');
      window.__askModalMark = document.querySelector('.ask-modal');
      window.__scrollCalls = 0;
      if (!window.__origScrollTo2) { window.__origScrollTo2 = window.scrollTo.bind(window); window.scrollTo = function(){ window.__scrollCalls += 1; return window.__origScrollTo2.apply(window, arguments); }; }
      window.__askApplied = [];
      window.addEventListener('progresssync:applied', (e) => window.__askApplied.push(e.detail && e.detail.keys));
    }""")
    pageE.wait_for_timeout(100)
    yBefore = pageE.evaluate("window.scrollY")
    mTopBefore = pageE.evaluate("document.querySelector('.ask-modal').scrollTop")
    cdpE = ctxE.new_cdp_session(pageE)
    followup = "왜 이 기준이 틀렸는지 알려 줘"
    def e_mid(i, done):
        if i == 3:
            fire_applied(pageE, ["study_lab_study_korean_v1", "study_lab_time_v1"])
            fire_storage(pageE, "study_lab_time_v1", json.dumps({"v": 1, "total_seconds": 145, "bucket_seconds": 145, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 3}))
    def e_post(i, done):
        if i == 9:
            fire_applied(pageE, ["study_lab_time_v1"])
    typedE = type_korean_ime(pageE, cdpE, followup, {("mid", 3): e_mid, ("post", 9): e_post})
    stE = pageE.evaluate("""() => { const t = document.getElementById('ask-input'); const ae = document.activeElement; const m = document.querySelector('.ask-modal');
      return { same: t === window.__askMark, modalSame: m === window.__askModalMark, activeId: ae ? ae.id : null, val: t ? t.value : null,
               scrollY: window.scrollY, scrollCalls: window.__scrollCalls, modalTop: m ? m.scrollTop : -1,
               essayVal: document.getElementById('essay-KR204').value, applied: window.__askApplied.length,
               appTextareaExists: document.querySelectorAll('#app #essay-KR204').length }; }""")
    check(stE["same"] and stE["modalSame"], "E: 모달 안 한글 IME 타이핑 중 progresssync·storage에도 입력칸·모달 노드 유지 (imefix)")
    check(stE["activeId"] == "ask-input", f"E: 모달 입력칸 포커스 유지 — {stE['activeId']}")
    check(stE["val"] == typedE, f"E: 모달 한글 입력 100% 무손실 — {len(stE['val'] or '')}/{len(typedE)}자 ({typedE})")
    check(abs(stE["scrollY"] - yBefore) <= 1 and stE["scrollCalls"] == 0, f"E: 모달 타이핑 중 문서 스크롤 유지·scrollTo 0회 ({yBefore:.0f}→{stE['scrollY']:.0f}, calls {stE['scrollCalls']})")
    check(abs(stE["modalTop"] - mTopBefore) <= 1, f"E: 모달 내부 스크롤 유지 ({mTopBefore:.0f}→{stE['modalTop']:.0f})")
    check(stE["essayVal"] == KR204_ESSAY and stE["applied"] >= 2, f"E: 뒤쪽 #app 서술형 답안 유지 · applied {stE['applied']}회")
    pageE.wait_for_timeout(650)   # 방금 미뤄 둔 조용한 새로고침이 있더라도 모달 입력칸은 그대로
    still = pageE.evaluate("""() => ({ same: document.getElementById('ask-input') === window.__askMark, val: document.getElementById('ask-input').value,
                                             modalSame: document.querySelector('.ask-modal') === window.__askModalMark, active: document.activeElement && document.activeElement.id })""")
    check(still["same"] and still["modalSame"] and still["val"] == typedE and still["active"] == "ask-input", "E: 미뤄 둔 새로고침 뒤에도 모달 입력칸·포커스·입력 유지")
    shot(pageE, "E03_ask_modal_ime_typed_360.png", full=False)
    # 전송 → 모의 Gemini 요청 문맥 확인
    pageE.locator('.ask-modal [data-st-action="ask-send"]').click()
    pageE.wait_for_selector(".ask-answer", timeout=8000); pageE.wait_for_timeout(250)
    ans_txt = pageE.inner_text(".ask-answer")
    check(MOCK_ANSWER in ans_txt, f"E: 모의 AI 답변 표시 — {ans_txt.replace(chr(10), ' / ')[:80]}…")
    check(len(gem) == 2, f"E: Gemini 요청 총 2회(첨삭 1 + 후속 질문 1) — {len(gem)}")
    ask_call = gem[-1]
    body = ask_call["body"]
    need = [
        ("지문", "[지문]"), ("지문 본문", "한 대의 전차가 제어를 잃고 다섯 사람이 서 있는 쪽으로"),
        ("문항", "[문항]"), ("문항 코드", "KR204"), ("발문", "공리주의와 칸트의 의무론이 ‘트롤리 딜레마’에 대해 내리는 결론이 어떻게 다른지"),
        ("채점 기준", "1) 공리주의가 행위의 옳고 그름을 판단하는 기준"), ("학생 답안", "[학생 답안]"), ("답안 본문", KR204_ESSAY[:40]),
        ("AI 첨삭 결과", "[AI 첨삭 결과]"), ("등급", "등급: 중"), ("점수", "점수: 0.5"),
        ("기준1 충족", "1) ✓ 충족 — 기준 1 근거를 지문에서 찾음"), ("기준2 미충족", "2) ✗ 미충족 — 핵심 개념 설명 부족"),
        ("기준3 충족", "3) ✓ 충족 — 두 개념을 비교해 연결함"), ("피드백", "피드백: " + MOCK_FEEDBACK),
        ("학생 질문", "[학생 질문]"), ("질문 본문", followup),
    ]
    missing = [name for name, s in need if s not in body]
    check(not missing, f"E: 후속 질문 Gemini 요청에 지문·문항·학생 답안·첨삭 결과(등급/점수/기준 ✓✗·피드백)·질문 포함 — 누락 {missing}")
    check("x-goog-api-key" in ask_call["headers"] and ask_call["headers"]["x-goog-api-key"] == FAKE_KEY and "gemini-3.5-flash-lite" in ask_call["url"],
          "E: 후속 질문 요청 헤더 x-goog-api-key · 모델 gemini-3.5-flash-lite")
    check(pageE.get_attribute(".ask-modal", "data-ask-mode") == "korean" and pageE.locator(".ask-answer .ai-model").count() == 1, "E: 답변 카드 모델 표시 · 모달 유지")
    shot(pageE, "E04_ask_modal_answer_360.png", full=False)
    pageE.locator('.ask-modal [data-st-action="ask-close"]').last.click(); pageE.wait_for_timeout(200)
    check(pageE.locator("#modal-root .ask-modal").count() == 0, "E: 모달 닫기 동작")
    check(pageE.evaluate("document.documentElement.classList.contains('modal-scroll-hold')") is False, "E: 모달 닫으면 modal-scroll-hold 해제")
    check(pageE.locator("#essay-KR204").input_value() == KR204_ESSAY and "중 · 0.5점" in pageE.locator('.q-item[data-code="KR204"] .grade-badge').inner_text(),
          "E: 모달 닫은 뒤 KR204 답안·AI 첨삭 결과 유지")
    # ESC 닫기 + 재열기(이전 답변 초기화)
    pageE.locator('.q-item[data-code="KR204"] [data-st-action="kor-ask"]').click(); pageE.wait_for_selector(".ask-modal"); pageE.wait_for_timeout(150)
    check(pageE.locator(".ask-answer").count() == 0 and pageE.input_value("#ask-input") == "", "E: 다시 열면 새 질문 상태(이전 답변·질문 비움)")
    pageE.keyboard.press("Escape"); pageE.wait_for_timeout(150)
    check(pageE.locator("#modal-root .ask-modal").count() == 0, "E: Esc 로 모달 닫기")
    no_overflow(pageE, "E 닫은 뒤 KR204")
    # ── E2) 시즌 1 KR104 에서도 같은 버튼·모달 ──
    pageE.goto(URL + "?code=KR104", wait_until="networkidle"); pageE.wait_for_timeout(500)
    pageE.locator("#essay-KR104").fill(KR104_ESSAY); pageE.wait_for_timeout(150)
    pageE.locator('.q-item[data-code="KR104"] [data-st-action="kor-grade"]').click()
    pageE.wait_for_selector('.q-item[data-code="KR104"] .ai-box.ok', timeout=8000); pageE.wait_for_timeout(250)
    dismiss_poca(pageE)
    b104 = pageE.locator('.q-item[data-code="KR104"] [data-st-action="kor-ask"]')
    check(b104.count() == 1 and b104.inner_text().strip() == "💬 AI한테 바로 질문" and pageE.locator('.q-item[data-code="KR104"] .self-check').count() == 0,
          "E2: 시즌 1 KR104 AI 첨삭 뒤에도 💬 AI한테 바로 질문 버튼 · 자가 체크 없음")
    b104.click(); pageE.wait_for_selector(".ask-modal"); pageE.wait_for_timeout(200)
    c104 = pageE.inner_text(".ask-ctx")
    check("KR104" in c104 and "중 · 0.5점" in c104, f"E2: KR104 질문 모달 문맥 — {c104.replace(chr(10), ' / ')[:70]}")
    pageE.locator('.ask-chip').nth(1).click(); pageE.wait_for_timeout(100)
    pageE.locator('.ask-modal [data-st-action="ask-send"]').click()
    pageE.wait_for_selector(".ask-answer", timeout=8000); pageE.wait_for_timeout(200)
    b104_body = gem[-1]["body"]
    check("KR104" in b104_body and "무지의 베일 뒤에 선 사람들은" in b104_body and "차등의 원칙" in b104_body and KR104_ESSAY[:30] in b104_body and MOCK_FEEDBACK in b104_body and "어떻게 고치면 만점이야?" in b104_body,
          "E2: KR104 후속 질문 요청에 KR104 지문·답안·첨삭 결과·질문 포함")
    check(MOCK_ANSWER in pageE.inner_text(".ask-answer"), "E2: KR104 후속 질문 모의 답변 표시")
    shot(pageE, "E05_KR104_ask_modal_answer_360.png", full=False)
    pageE.locator('.ask-modal [data-st-action="ask-close"]').first.click(); pageE.wait_for_timeout(150)
    no_overflow(pageE, "E2 KR104")
    check(len(errsE) == 0, f"E: 콘솔·페이지 오류 0건 — {errsE[:3]}")
    ctxE.close()

    # ═════════════ F) 8개 서술형: 키 있음(버튼 0/1) · 키 없음(자가 체크·모범 답안 기본 숨김) ═════════════
    ctxF = make_ctx(b, init_script=f"try{{localStorage.setItem('c15_gemini_key','{FAKE_KEY}');}}catch(e){{}}")
    pageF = ctxF.new_page()
    errsF = []
    pageF.on("pageerror", lambda e: errsF.append("pageerror: " + str(e)))
    pageF.on("console", lambda m: errsF.append("console: " + m.text) if m.type == "error" else None)
    pageF.route("https://api.github.com/**", api_stub)
    pageF.goto(URL, wait_until="networkidle"); pageF.wait_for_timeout(350)
    pageF.evaluate("""() => {
      const K = window.KOREAN_STUDY, essays = {}, grades = {};
      K.questions.filter(q => q.type === 'essay').forEach(q => {
        essays[q.code] = q.code + ' 기존 답안';
        grades[q.code] = { source: 'ai', level: '상', score: 1, model: 'gemini-3.5-flash-lite',
          criteria: [{ index: 1, met: true, note: 'a' }, { index: 2, met: true, note: 'b' }, { index: 3, met: false, note: 'c' }],
          feedback: q.code + ' 피드백', ts: 1797772395170 };
      });
      localStorage.setItem('study_lab_study_korean_v1', JSON.stringify({ choice: {}, hints: {}, explains: {}, essays, grades, memos: {}, highlights: {} }));
    }""")
    pageF.reload(wait_until="networkidle"); pageF.wait_for_timeout(400)
    pageF.locator('[data-study-open="korean"]').click(); pageF.wait_for_selector(".study-passage"); pageF.wait_for_timeout(250)
    all_essay = ["KR104", "KR108", "KR112", "KR116", "KR204", "KR208", "KR212", "KR216"]
    for i in range(8):
        go_tab(pageF, i)
        code = all_essay[i]
        q = pageF.locator(f'.q-item[data-code="{code}"]')
        ok = (q.count() == 1 and q.locator('[data-st-action="kor-ask"]').count() == 1 and q.locator(".self-check").count() == 0
              and q.locator(".model-details").count() == 0 and q.locator(".ai-box.ok").count() == 1)
        check(ok, f"F: {code} 키 있음 + AI 첨삭 결과 → 💬 버튼 1개 · 자가체크/모범답안 0")
        no_overflow(pageF, f"F {code}")
    clear_toast(pageF)
    shot(pageF, "F01_all8_essay_key_ask_button_360.png", full=False)
    check(len(errsF) == 0, f"F: 콘솔·페이지 오류 0건(키 있음) — {errsF[:3]}")
    ctxF.close()

    ctxF2 = make_ctx(b)
    pageF2 = ctxF2.new_page()
    errsF2 = []
    pageF2.on("pageerror", lambda e: errsF2.append("pageerror: " + str(e)))
    pageF2.on("console", lambda m: errsF2.append("console: " + m.text) if m.type == "error" else None)
    pageF2.route("https://api.github.com/**", api_stub)
    goto_korean(pageF2, URL)
    for i in range(4, 8):
        go_tab(pageF2, i)
        code = NEW_ESSAY_CODES[i - 4]
        q = pageF2.locator(f'.q-item[data-code="{code}"]')
        labels = [q.locator(".crit-list label").nth(k).inner_text().strip() for k in range(q.locator(".crit-list label").count())]
        ma = pageF2.evaluate("(c) => window.KOREAN_STUDY.questions.find(q=>q.code===c).modelAnswer", code)
        ok = (q.locator(".self-check").count() == 1 and len(labels) == 3 and all(l.endswith("?") for l in labels)
              and q.locator(".model-toggle").inner_text().strip() == "👀 모범 답안 보기" and q.locator(".model-toggle").get_attribute("aria-expanded") == "false"
              and q.locator(".model-body").get_attribute("hidden") is not None and ma not in pageF2.content() and q.locator('[data-st-action="kor-ask"]').count() == 0)
        check(ok, f"F: {code} 키 없음 → 질문형 루브릭 3개 · 숨긴 모범 답안 토글 · 💬 버튼 없음")
    no_overflow(pageF2, "F 키 없음 KR204~216")
    check(len(errsF2) == 0, f"F: 콘솔·페이지 오류 0건(키 없음) — {errsF2[:3]}")
    ctxF2.close()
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
