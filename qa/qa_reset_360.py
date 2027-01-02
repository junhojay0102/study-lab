#!/usr/bin/env python3
"""study-lab 🩹 '다시 풀기' · '핵심 표시 취소' 동기화 되살아남(tombstone) QA (360×800)

증거 범위:
 - 다시 풀기(과학 SC101·SC102, 국어 시즌1 KR101·KR104 서술형, 시즌2 KR201·KR204 서술형) 직후
   1초 폴링 + 1.5초 디바운스 PUT 이 실제로 돌아도 답안·채점이 되살아나지 않는다 (상태유지 GitHub API 스텁 · 실제 sync-data 무수정)
 - 다시 풀기 클릭 직후 '구 서버 옛 완료 응답'(legacy: 타임스탬프 없는 옛 답안·채점)을 pull 로 강제 주입해도
   다시 풀기 상태가 유지되고, 뒤이은 push 가 서버의 옛 값을 tombstone 으로 정리한다
 - '저장하던 도중' 레이스: ProgressSync.pushNow() 시작 직후 같은 틱에 다시 풀기 클릭 → 최종 상태 리셋 유지 · 서버도 리셋
 - 다시 푼 뒤 새 답을 입력·저장·동기화하면 tombstone 보다 새 시각으로 서버에 반영된다
 - 핵심 표시(highlights) ON → 취소(OFF) → 구 서버 ON 응답 강제 pull → 여전히 OFF · 다른 문단 ON 유지 · 다른 기기에서도 OFF
 - 국어 8세트 32문항(객관식 24 · 서술형 8 = KR104·108·112·116·204·208·212·216) 전 문항 다시 풀기/지우기 스윕 → 구 서버 강제 pull → 전부 리셋 유지
 - 서술형 자가 체크(키 없음) 2개→0.5점 → 1개 해제→0점 → 구 서버 옛 AI 첨삭(0.5) pull → 자가 0점 유지
 - 힌트/해설 숨기기(off) · 지운 메모(빈 문자열) 도 tombstone 으로 유지
 - 포카 awardedQuestions/조각/history 는 다시 풀기·재정답에도 변하지 않는다(중복 지급 없음)
 - 캐시 버스터: study.js·sync.js·style.css=20261221-stricttimer · 기존 kr2/rollbackrev 유지
 - 콘솔/페이지 오류 0 · 360px 가로 넘침 0 · 스크린샷 저장

실행(로컬):  QA_OUT=/workspace/downloads/study-lab-resetsync-qa python3 qa/qa_reset_360.py
실행(라이브): LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=/workspace/downloads/study-lab-resetsync-qa python3 qa/qa_reset_360.py
"""
import http.server, threading, functools, os, json, sys, base64, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-reset-shots")
os.makedirs(OUT, exist_ok=True)
PORT = int(os.environ.get("QA_PORT") or 8798)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
W, H = 360, 800
TAG = os.environ.get("QA_TAG") or ("live" if LIVE_URL else "local")

CARDS = ["beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai",
         "s2_beomgyu", "s2_taehyun", "s2_soobin", "s2_yeonjun", "s2_hueningkai"]

# ── 구(legacy) 데이터 — 타임스탬프 맵 없음 · 실제 sync-data 와 같은 형태 ──
SEED_SCI = {
    "answers": {"SC101": 3, "SC102": 0, "SC103": 2},
    "hints": {"SC101": True, "SC103": True},
    "explains": {"SC101": True},
}

# 국어 객관식 24문항 전부 정답/오답 시드 — 전 문항 스윕에서 24/24 다시 풀기 검증 (KR101·KR102·KR201·KR202 는 앞 단계용 값 유지)
SEED_KOR = {
    "choice": {
        "KR101": 3, "KR102": 1, "KR103": 0, "KR105": 2, "KR106": 0, "KR107": 2,
        "KR109": 3, "KR110": 1, "KR111": 0, "KR113": 2, "KR114": 0, "KR115": 1,
        "KR201": 2, "KR202": 0, "KR203": 2, "KR205": 2, "KR206": 0, "KR207": 3,
        "KR209": 3, "KR210": 2, "KR211": 2, "KR213": 2, "KR214": 3, "KR215": 0,
    },
    "hints": {"KR101": True, "KR201": True},
    "explains": {"KR201": True},
    "essays": {
        "KR104": "옛 서술형 답안 — 다시 풀기로 지워질 답", "KR108": "옛 KR108 답안", "KR112": "옛 KR112 답안", "KR116": "옛 KR116 답안",
        "KR204": "시즌2 옛 서술형 답안", "KR208": "옛 KR208 답안", "KR212": "옛 KR212 답안", "KR216": "옛 KR216 답안",
    },
    "grades": {
        "KR104": {"source": "ai", "level": "중", "score": 0.5,
                  "criteria": [{"met": True, "note": "옛 첨삭"}, {"met": False}, {"met": False}],
                  "feedback": "옛 피드백", "model": "gemini-qa", "ts": 100},
        "KR108": {"source": "ai", "level": "중", "score": 0.5, "criteria": [{"met": True}, {"met": False}, {"met": False}],
                  "feedback": "옛 KR108 피드백", "model": "gemini-qa", "ts": 100},
        "KR112": {"source": "ai", "level": "중", "score": 0.5, "criteria": [{"met": True}, {"met": False}, {"met": False}],
                  "feedback": "옛 KR112 피드백", "model": "gemini-qa", "ts": 100},
        "KR116": {"source": "ai", "level": "중", "score": 0.5, "criteria": [{"met": True}, {"met": False}, {"met": False}],
                  "feedback": "옛 KR116 피드백", "model": "gemini-qa", "ts": 100},
        "KR204": {"source": "ai", "level": "상", "score": 1,
                  "criteria": [{"met": True}, {"met": True}, {"met": True}],
                  "feedback": "시즌2 옛 피드백", "model": "gemini-qa", "ts": 100},
        "KR208": {"source": "ai", "level": "상", "score": 1, "criteria": [{"met": True}, {"met": True}, {"met": True}],
                  "feedback": "옛 KR208 피드백", "model": "gemini-qa", "ts": 100},
        "KR212": {"source": "ai", "level": "상", "score": 1, "criteria": [{"met": True}, {"met": True}, {"met": True}],
                  "feedback": "옛 KR212 피드백", "model": "gemini-qa", "ts": 100},
        "KR216": {"source": "ai", "level": "상", "score": 1, "criteria": [{"met": True}, {"met": True}, {"met": True}],
                  "feedback": "옛 KR216 피드백", "model": "gemini-qa", "ts": 100},
    },
    "memos": {"KR1": {"0": "옛 메모"}},
    "highlights": {"KR1": [0, 1], "KR5": [0]},
}


def make_poca():
    P = {c: 0 for c in CARDS}
    P["beomgyu"] = 1
    return {"v": 2, "rev": 1, "pieces": P, "dup": {}, "dupSeq": {}, "special": {},
            "awardedQuestions": {
                "SC101": {"member": "beomgyu", "card": "beomgyu", "season": 1, "at": 1},
                "SC102": {"member": "taehyun", "card": "taehyun", "season": 1, "at": 2},
                "SC103": {"member": "soobin", "card": "soobin", "season": 1, "at": 3},
                "KR101": {"member": "yeonjun", "card": "yeonjun", "season": 1, "at": 4},
                "KR201": {"member": "hueningkai", "card": "hueningkai", "season": 1, "at": 5},
                "KR104": {"member": "beomgyu", "card": "s2_beomgyu", "season": 2, "at": 6},
                "KR204": {"member": "taehyun", "card": "s2_taehyun", "season": 2, "at": 7},
            },
            "completedCount": 0,
            "history": [
                {"code": "SC101", "card": "beomgyu", "at": 1},
                {"code": "KR101", "card": "yeonjun", "at": 4},
                {"code": "KR104", "card": "s2_beomgyu", "at": 6},
                {"code": "KR201", "card": "hueningkai", "at": 5},
            ]}


SEED_TIME = {"v": 1, "total_seconds": 600, "bucket_seconds": 600, "reset_seq": 0, "spent_seq": 0,
             "last_active": 100, "updated_at": 100}


def doc_from(sci, kor, poca, ts_sci=100, ts_kor=100):
    return {
        "v": 1, "updated_at": "2026-12-21T12:00:00.000Z",
        "poca": copy.deepcopy(poca),
        "time": copy.deepcopy(SEED_TIME),
        "study_lab": {"science": copy.deepcopy(sci), "korean": copy.deepcopy(kor),
                      "updated_at": {"science": ts_sci, "korean": ts_kor}},
        "vocab": {"v": 1, "resetAt": 0, "examDate": "", "examTime": "", "selected": [], "cards": {},
                  "customSets": [], "poca": {"streak": 0}, "stats": {"answered": 0, "correct": 0},
                  "activeSession": {"updatedAt": 0, "data": None}},
        "listStars": {"v": 1, "marks": {}, "resetAt": 0, "updatedAt": 0},
        "reward": None,
    }


LEGACY_DOC = doc_from(SEED_SCI, SEED_KOR, make_poca())

REMOTE = {"sha": 1, "doc": copy.deepcopy(LEGACY_DOC)}
PUTS = []
GETS = [0]


def set_remote_doc(doc):
    REMOTE["sha"] += 1
    REMOTE["doc"] = copy.deepcopy(doc)


def api_stub(route):
    req = route.request
    cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=cors); return
    if req.method == "GET":
        GETS[0] += 1
        body = {"sha": "qa-" + str(REMOTE["sha"]), "encoding": "base64",
                "content": base64.b64encode(json.dumps(REMOTE["doc"]).encode()).decode()}
        route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(body)); return
    if req.method == "PUT":
        data = json.loads(req.post_data or "{}")
        doc = json.loads(base64.b64decode(data["content"]).decode())
        REMOTE["sha"] += 1
        REMOTE["doc"] = doc
        PUTS.append(doc)
        route.fulfill(status=200, content_type="application/json", headers=cors,
                      body=json.dumps({"content": {"sha": "qa-" + str(REMOTE["sha"])}})); return
    route.fulfill(status=404, headers=cors, body="{}")


passed, failed = [], []


def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)


def shot(page, name):
    path = os.path.join(OUT, f"{TAG}-{name}")
    page.screenshot(path=path)
    print("SHOT", path)
    return path


def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")


def storage(page, key):
    return page.evaluate("(k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }", key)


def remote_sci():
    return REMOTE["doc"]["study_lab"]["science"]


def remote_kor():
    return REMOTE["doc"]["study_lab"]["korean"]


def dismiss_poca(page):
    if page.locator("#poca-root [data-poca-action]").count() > 0:
        try:
            page.locator('#poca-root [data-poca-action="close"]').first.click(timeout=1500)
            page.wait_for_timeout(120)
        except Exception:
            pass


SNAP_JS = r"""
() => {
  const q = (code) => document.querySelector('#q-' + code);
  const answered = (code) => { const e = q(code); return e ? (e.classList.contains('correct') || e.classList.contains('wrong')) : null; };
  const has = (code, sel) => !!document.querySelector('#q-' + code + ' ' + sel);
  const ta = document.querySelector('#q-KR104 textarea, #essay-KR104');
  const ta2 = document.querySelector('#q-KR204 textarea, #essay-KR204');
  const para = (i) => document.querySelector('.para[data-set="KR1"][data-para="' + i + '"]');
  const p0 = para(0), p1 = para(1);
  const memo = document.querySelector('.para-memo-input[data-set="KR1"][data-para="0"]');
  return {
    view: (document.getElementById('app') || {}).className || '',
    SC101: answered('SC101'), SC102: answered('SC102'),
    SC101hint: has('SC101', '.qi-hint'), SC103hint: has('SC103', '.qi-hint'),
    KR101: answered('KR101'), KR201: answered('KR201'),
    KR104txt: ta ? ta.value.length : null, KR104grade: has('KR104', '.grade-badge'),
    KR204txt: ta2 ? ta2.value.length : null, KR204grade: has('KR204', '.grade-badge'),
    hl0: p0 ? p0.classList.contains('hl') : null, hl1: p1 ? p1.classList.contains('hl') : null,
    memo: memo ? memo.value : null
  };
}
"""

def start_tl(page):
    page.evaluate("""(fn) => {
      window.__snap = eval(fn);
      window.__tl = [];
      window.__tlKeys = Object.keys(window.__snap());
      if (window.__tlTimer) clearInterval(window.__tlTimer);
      const tick = () => { const s = window.__snap(); window.__tl.push({ t: Math.round(performance.now()), s }); };
      tick();
      window.__tlTimer = setInterval(tick, 70);
    }""", SNAP_JS)


def stop_tl(page):
    return page.evaluate("""() => {
      if (window.__tlTimer) { clearInterval(window.__tlTimer); window.__tlTimer = null; }
      const raw = window.__tl || [];
      const out = [];
      for (const e of raw) {
        const k = JSON.stringify(e.s);
        if (!out.length || out[out.length - 1].k !== k) out.push({ t: e.t, s: e.s, k });
      }
      return out.map(x => ({ t: x.t, s: x.s }));
    }""")


def assert_no_revive(tl, label, field, start_after_false=True):
    """리셋/취소로 false(또는 OFF)가 된 뒤 그 값이 다시 true/ON 으로 돌아간 적이 없는지"""
    seen_false = False
    revives = 0
    for e in tl:
        v = e["s"].get(field)
        if v is False:
            seen_false = True
        elif seen_false and v is True:
            revives += 1
    check(seen_false and revives == 0, f"{label}: '{field}' 리셋/취소 뒤 되살아남 0회 (false→true 전환 {revives}회)")


def init_script_for(seed=True):
    js = "try{localStorage.setItem('omr.v1.pat','qa-token');}catch(e){}"
    if seed:
        js += """
try {
  if (!localStorage.getItem('qa_reset_seed_v1')) {
    localStorage.setItem('study_lab_study_science_v1', %s);
    localStorage.setItem('study_lab_study_korean_v1', %s);
    localStorage.setItem('study_lab_poca_v1', %s);
    localStorage.setItem('study_lab_time_v1', %s);
    localStorage.setItem('qa_reset_seed_v1', '1');
  }
} catch (e) {}
""" % (json.dumps(json.dumps(SEED_SCI)), json.dumps(json.dumps(SEED_KOR)),
       json.dumps(json.dumps(make_poca())), json.dumps(json.dumps(SEED_TIME)))
    return js


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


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
    page.add_init_script(init_script_for(True))

    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(1300)
    dismiss_poca(page)

    # ── 0) 캐시 버스터 · 배포 코드 확인 ──
    srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
    hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\\\"stylesheet\\\"]')).map(l => l.getAttribute('href') || '')")
    check("study.js?v=20270102-season456" in srcs, f"index.html: study.js?v=20270102-season456 — {[s for s in srcs if s.startswith('study.js')]}")
    check("sync.js?v=20261223-geom" in srcs, f"index.html: sync.js?v=20261223-geom — {[s for s in srcs if s.startswith('sync.js')]}")
    for s in ("study-korean.js?v=20270102-kr456", "study-science.js?v=20270102-sc456", "gemini.js?v=20261220-kr2", "app.js?v=20261223-title", "poca.js?v=20261226-pocafix"):
        check(any(x.endswith(s) for x in srcs), f"index.html: {s} 유지")
    check(any("style.css?v=20270102-season456" in h for h in hrefs), f"index.html: style.css?v=20270102-season456 — {hrefs}")
    sync_js = page.evaluate("fetch(document.querySelector('script[src^=\\\"sync.js\\\"]').src).then(r => r.text())")
    study_js = page.evaluate("fetch(document.querySelector('script[src^=\\\"study.js\\\"]').src).then(r => r.text())")
    check("mergeTimedMap" in sync_js and "mergeHighlightMaps" in sync_js and "mergeMemoMaps" in sync_js and "normalizeAtMap" in sync_js,
          "배포 sync.js: 문항별 타임스탬프 LWW(mergeTimedMap·mergeHighlightMaps·mergeMemoMaps) 적용")
    check("var(--psync-in-app-bottom,36px)" in sync_js, "배포 sync.js: 칩 위치 CSS 변수(양쪽 바이트 동일) 적용")
    check("sa > sb" in sync_js and "Math.max(A.bucket_seconds, B.bucket_seconds)" in sync_js, "배포 sync.js: dupSeq·bucketfix 기존 수정 유지")
    check("nextAt" in study_js and "highlightAt" in study_js and "memoAt" in study_js and "answerAt" in study_js,
          "배포 study.js: 다시 풀기·핵심 표시·메모 tombstone 타임스탬프 적용")

    sci0 = storage(page, "study_lab_study_science_v1")
    kor0 = storage(page, "study_lab_study_korean_v1")
    check(sci0 and sci0["answers"].get("SC101") == 3 and not sci0.get("answerAt"), f"초기 로컬(legacy 시드): SC101=3 · 타임스탬프 없음")
    check(kor0 and kor0["choice"].get("KR101") == 3 and kor0["highlights"].get("KR1") == [0, 1], "초기 로컬(legacy 시드): KR101=3 · KR1 핵심 표시 [0,1]")
    poca_before = copy.deepcopy(storage(page, "study_lab_poca_v1"))

    # ═══════════ 1) 과학: 다시 풀기 → 폴링·디바운스·PUT → 되살아남 0 ═══════════
    page.locator('[data-study-open="science"]').click()
    page.wait_for_selector("#q-SC101")
    page.wait_for_timeout(200)
    check(page.locator("#q-SC101 .opt.correct").count() == 1 and page.locator('#q-SC101 [data-st-action="sci-reset"]').count() == 1,
          "과학 SC101: 초기 정답 표시 + '🔄 다시 풀기' 버튼")
    check(page.locator("#q-SC101 .qi-hint").count() == 1 and page.locator("#q-SC101 .qi-explain").count() == 1, "과학 SC101: 초기 힌트·해설 펼침")
    no_overflow(page, "과학(초기)")
    shot(page, "01-science-sc101-before-360.png")

    start_tl(page)
    page.locator('#q-SC101 [data-st-action="sci-reset"]').click()
    page.wait_for_timeout(4600)          # poll 1s + debounce 1.5s + GET/PUT + applyMerged 여유
    tl1 = stop_tl(page)
    dismiss_poca(page)
    check(page.locator("#q-SC101").get_attribute("class").find("correct") < 0 and page.locator("#q-SC101").get_attribute("class").find("wrong") < 0,
          "과학 SC101: 다시 풀기 직후 + 동기화 후에도 미응답 상태 유지")
    check(page.locator('#q-SC101 [data-st-action="sci-reset"]').count() == 0, "과학 SC101: 다시 풀기 버튼 사라짐(미응답)")
    check(page.locator("#q-SC101 .qi-hint").count() == 0 and page.locator("#q-SC101 .qi-explain").count() == 0, "과학 SC101: 힌트·해설도 닫힘")
    check(page.locator("#q-SC101 .opt[aria-disabled=true]").count() == 0, "과학 SC101: 선지 다시 선택 가능")
    assert_no_revive(tl1, "과학 SC101", "SC101")
    s1 = storage(page, "study_lab_study_science_v1")
    check("SC101" not in s1["answers"] and "SC101" not in s1["hints"] and "SC101" not in s1["explains"], "로컬 저장: SC101 답·힌트·해설 삭제")
    check((s1.get("answerAt") or {}).get("SC101", 0) > 0 and (s1.get("hintAt") or {}).get("SC101", 0) == (s1.get("answerAt") or {}).get("SC101"),
          f"로컬 저장: answerAt·hintAt·explainAt tombstone 시각 — {s1.get('answerAt', {}).get('SC101')}")
    check(s1["answers"].get("SC102") == 0 and s1["answers"].get("SC103") == 2, "로컬 저장: 다른 문항(SC102·SC103) 유지")
    rs = remote_sci()
    check("SC101" not in rs["answers"] and "SC101" not in rs["hints"] and "SC101" not in rs["explains"], "스텁 원격: SC101 삭제 반영(다시 풀기 승리)")
    check(rs["answers"].get("SC102") == 0 and rs["answers"].get("SC103") == 2, "스텁 원격: 다른 문항 유지")
    check(len(PUTS) >= 1, f"GitHub 스텁 PUT {len(PUTS)}회 (실제 동기화 동작)")
    check(tl1[0]["s"]["SC101"] is True and tl1[-1]["s"]["SC101"] is False, "관찰: 초기 answered=True → 리셋 뒤 answered=False")
    shot(page, "02-science-after-reset-synced-360.png")

    # ═══════════ 2) 다시 풀기 상태에서 '구 서버 옛 완료 응답' 강제 pull ═══════════
    puts_before = len(PUTS)
    set_remote_doc(LEGACY_DOC)           # 구 서버(옛 SC101 정답·힌트·해설·타임스탬프 없음) 강제 주입
    start_tl(page)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    dismiss_poca(page)
    check(page.locator("#q-SC101").get_attribute("class").find("correct") < 0 and page.locator("#q-SC101").get_attribute("class").find("wrong") < 0,
          "구 서버 옛 SC101 응답 강제 pull → 화면 여전히 미응답(OFF)")
    check(page.locator('#q-SC101 [data-st-action="sci-reset"]').count() == 0 and page.locator("#q-SC101 .qi-hint").count() == 0,
          "구 서버 pull 뒤에도 다시 풀기 버튼·힌트 없음")
    s2 = storage(page, "study_lab_study_science_v1")
    check("SC101" not in s2["answers"] and "SC101" not in s2["hints"], "구 서버 pull 뒤 로컬 저장에도 SC101 없음(되살아남 0)")
    shot(page, "03-science-after-stale-pull-still-reset-360.png")
    page.wait_for_timeout(3200)          # pull 이 예약한 push(1.5s) + PUT
    tl2 = stop_tl(page)
    assert_no_revive(tl2, "과학 SC101(구 서버 pull)", "SC101")
    rs2 = remote_sci()
    check(len(PUTS) > puts_before, f"구 서버 pull 뒤 자동 push {len(PUTS) - puts_before}회 — 서버의 옛 SC101 정리")
    check("SC101" not in rs2["answers"] and "SC101" not in rs2["hints"] and "SC101" not in rs2["explains"], "스텁 원격: 옛 SC101 다시 삭제됨")

    # ═══════════ 3) 다시 풀고 새 답 입력·저장·동기화 (SC101 정답 재선택 → 포카 중복 지급 없음) ═══════════
    page.locator('#q-SC101 .opt[data-i="3"]').click()
    page.wait_for_timeout(4300)
    dismiss_poca(page)
    check(page.locator("#q-SC101 .opt.correct").count() == 1 and page.locator('#q-SC101 [data-st-action="sci-reset"]').count() == 1,
          "과학 SC101: 다시 푼 새 답(③) 저장·렌더")
    s3 = storage(page, "study_lab_study_science_v1")
    rs3 = remote_sci()
    check(s3["answers"].get("SC101") == 3 and rs3["answers"].get("SC101") == 3, "로컬·원격 모두 새 답 SC101=3 반영")
    check((rs3.get("answerAt") or {}).get("SC101", 0) > (s2.get("answerAt") or {}).get("SC101", 0), "새 답의 answerAt 이 tombstone 보다 큼")
    check(page.locator("#poca-root .poca-award").count() == 0, "포카 조각 팝업 없음(이미 지급된 문항)")
    poca_now = storage(page, "study_lab_poca_v1")
    check(poca_now["awardedQuestions"] == poca_before["awardedQuestions"] and poca_now["pieces"] == poca_before["pieces"]
          and len(poca_now["history"]) == len(poca_before["history"]), "포카 중복 지급 없음(awardedQuestions·조각·history 불변)")
    shot(page, "04-science-reanswered-360.png")

    # ═══════════ 4) '저장하던 도중' 레이스: pushNow 직후 같은 틱에 다시 풀기(SC102) ═══════════
    set_remote_doc(LEGACY_DOC)           # push 가 읽어갈 원격 = 옛 완료 응답
    start_tl(page)
    page.evaluate("""() => {
      window.ProgressSync.pushNow();
      document.querySelector('#q-SC102 [data-st-action="sci-reset"]').click();
    }""")
    page.wait_for_timeout(4700)
    tl4 = stop_tl(page)
    dismiss_poca(page)
    check(page.locator("#q-SC102").get_attribute("class").find("correct") < 0 and page.locator("#q-SC102").get_attribute("class").find("wrong") < 0,
          "push 도중 SC102 다시 풀기 → 최종 화면 미응답 유지")
    check(page.locator("#q-SC101 .opt.correct").count() == 1, "push 도중 레이스에서도 SC101 새 답(③) 유지(옛 원격 3 과 충돌 없음)")
    assert_no_revive(tl4, "과학 SC102(레이스)", "SC102")
    s4 = storage(page, "study_lab_study_science_v1")
    rs4 = remote_sci()
    check("SC102" not in s4["answers"] and "SC102" not in rs4["answers"], "레이스 뒤 로컬·원격 모두 SC102 없음(옛 SC102=0 되살아남 없음)")
    check(rs4["answers"].get("SC101") == 3 and rs4["answers"].get("SC103") == 2, "레이스 뒤 원격: SC101=3 · SC103=2 유지")
    shot(page, "05-science-push-race-reset-360.png")

    # ═══════════ 5) 과학 힌트 숨기기(off) → 구 서버 true 강제 pull → OFF 유지 ═══════════
    check(page.locator("#q-SC103 .qi-hint").count() == 1, "과학 SC103: 초기 힌트 펼침")
    page.locator('#q-SC103 [data-st-action="sci-hint"]').click()
    page.wait_for_timeout(400)
    check(page.locator("#q-SC103 .qi-hint").count() == 0, "과학 SC103: 힌트 숨기기 클릭 → 닫힘")
    set_remote_doc(doc_from(dict(SEED_SCI, answers={}), SEED_KOR, make_poca()))   # 옛 힌트 true 응답
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator("#q-SC103 .qi-hint").count() == 0, "과학 SC103 힌트: 구 서버 true 강제 pull 뒤에도 OFF 유지")
    s5 = storage(page, "study_lab_study_science_v1")
    check("SC103" not in s5["hints"] and (s5.get("hintAt") or {}).get("SC103", 0) > 0, "로컬: SC103 힌트 없음 + hintAt tombstone")
    page.wait_for_timeout(3200)
    check("SC103" not in remote_sci()["hints"], "스텁 원격: SC103 힌트 정리")
    shot(page, "06-science-hint-off-360.png")

    # ═══════════ 6) 국어 시즌 1: KR101 다시 풀기 + KR104 서술형 답안·채점 지우기 ═══════════
    page.locator('#app [data-st-action="home"]').click()
    page.wait_for_selector('[data-study-open="korean"]')
    page.wait_for_timeout(250)
    dismiss_poca(page)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector("#q-KR101")
    page.wait_for_timeout(250)
    check(page.locator("#q-KR101 .opt.correct").count() == 1 and page.locator('#q-KR101 [data-st-action="kor-reset"]').count() == 1, "국어 시즌1 KR101: 초기 정답 + 다시 풀기 버튼")
    check(page.locator("#q-KR104 .grade-badge").count() == 1 and page.locator("#q-KR104 .ai-box").count() == 1
          and page.locator("#q-KR104 textarea").input_value().startswith("옛 서술형 답안"),
          "국어 시즌1 KR104: 초기 옛 답안 + AI 첨삭 표시")
    no_overflow(page, "국어 시즌1(초기)")
    shot(page, "07-korean-season1-before-360.png")

    start_tl(page)
    page.locator('#q-KR101 [data-st-action="kor-reset"]').click()
    page.wait_for_timeout(4600)
    tl6 = stop_tl(page)
    check(page.locator("#q-KR101").get_attribute("class").find("correct") < 0 and page.locator("#q-KR101").get_attribute("class").find("wrong") < 0,
          "국어 KR101: 다시 풀기 뒤 + 동기화 뒤 미응답 유지")
    check(page.locator('#q-KR101 [data-st-action="kor-reset"]').count() == 0 and page.locator("#q-KR101 .qi-hint").count() == 0,
          "국어 KR101: 다시 풀기 버튼·힌트 없음")
    assert_no_revive(tl6, "국어 KR101", "KR101")
    k1 = storage(page, "study_lab_study_korean_v1")
    rk1 = remote_kor()
    check("KR101" not in k1["choice"] and "KR101" not in k1["hints"] and (k1.get("choiceAt") or {}).get("KR101", 0) > 0, "로컬: KR101 답·힌트 삭제 + choiceAt tombstone")
    check("KR101" not in rk1["choice"] and "KR101" not in rk1["hints"], "스텁 원격: KR101 다시 풀기 반영")
    check(rk1["choice"].get("KR102") == 1 and rk1["choice"].get("KR201") == 2, "스텁 원격: KR102·KR201 유지")
    shot(page, "08-korean-kr101-reset-synced-360.png")

    # 구 서버 옛 완료 응답 강제 pull → 여전히 미응답
    start_tl(page)
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator("#q-KR101").get_attribute("class").find("correct") < 0 and page.locator("#q-KR101").get_attribute("class").find("wrong") < 0,
          "국어 KR101: 구 서버 옛 응답 강제 pull → 여전히 미응답")
    k1b = storage(page, "study_lab_study_korean_v1")
    check("KR101" not in k1b["choice"], "구 서버 pull 뒤 로컬 choice 에도 KR101 없음")
    shot(page, "09-korean-stale-pull-still-reset-360.png")
    page.wait_for_timeout(3200)
    tl6b = stop_tl(page)
    assert_no_revive(tl6b, "국어 KR101(구 서버 pull)", "KR101")
    check("KR101" not in remote_kor()["choice"], "스텁 원격: 구 서버 pull 뒤 KR101 다시 정리")

    # 새 답 선택(KR101 오답 1) → 저장·동기화
    page.locator('#q-KR101 .opt[data-i="1"]').click()
    page.wait_for_timeout(4300)
    dismiss_poca(page)
    check(page.locator("#q-KR101 .opt.wrong").count() == 1, "국어 KR101: 다시 푼 새 답(②) 화면 반영")
    k1c = storage(page, "study_lab_study_korean_v1")
    check(k1c["choice"].get("KR101") == 1 and remote_kor()["choice"].get("KR101") == 1, "국어 KR101: 로컬·원격 새 답(1) 반영")

    # KR104 서술형 답안·채점 지우기 → 동기화 → 구 서버 옛 답안·채점 강제 pull → 유지
    start_tl(page)
    page.locator('#q-KR104 [data-st-action="kor-essay-reset"]').click()
    page.wait_for_timeout(4600)
    tl7 = stop_tl(page)
    check(page.locator("#q-KR104 textarea").input_value() == "" and page.locator("#q-KR104 .grade-badge").count() == 0
          and page.locator("#q-KR104 .ai-feedback").count() == 0 and page.locator("#q-KR104 .crit-mark").count() == 0,
          "국어 KR104: 답안·채점 지우기 → 빈 입력칸 · 등급 배지·AI 첨삭 결과 없음")
    assert_no_revive(tl7, "국어 KR104 서술형", "KR104grade")
    k2 = storage(page, "study_lab_study_korean_v1")
    rk2 = remote_kor()
    check("KR104" not in k2["essays"] and "KR104" not in k2["grades"], "로컬: KR104 서술형·채점 삭제")
    check("KR104" not in rk2["essays"] and "KR104" not in rk2["grades"], "스텁 원격: KR104 서술형·채점 삭제 반영")
    check((k2.get("essayAt") or {}).get("KR104", 0) > 0 and (k2.get("gradeAt") or {}).get("KR104", 0) > 0, "로컬: essayAt·gradeAt tombstone")
    check(rk2["essays"].get("KR204") and rk2["grades"].get("KR204"), "스텁 원격: 시즌2 KR204 서술형·채점 유지")
    start_tl(page)
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator("#q-KR104 textarea").input_value() == "" and page.locator("#q-KR104 .grade-badge").count() == 0,
          "국어 KR104: 구 서버 옛 답안·채점 강제 pull → 빈 입력칸·채점 없음 유지")
    shot(page, "10-korean-kr104-stale-pull-still-cleared-360.png")
    page.wait_for_timeout(3200)
    tl7b = stop_tl(page)
    assert_no_revive(tl7b, "국어 KR104(구 서버 pull)", "KR104grade")
    rk2b = remote_kor()
    check("KR104" not in rk2b["essays"] and "KR104" not in rk2b["grades"], "스텁 원격: 구 서버 pull 뒤 KR104 다시 삭제")
    check(rk2b["choice"].get("KR101") == 1, f"스텁 원격: KR101 새 답(1) 유지 — {rk2b['choice'].get('KR101')}")

    # 새 서술형 답안 입력·저장·동기화
    ta = page.locator("#q-KR104 textarea")
    ta.click()
    ta.fill("다시 쓴 답안 — 규칙이 불확실할 때 도덕적 부담을 줄이는 원칙을 골라야 한다.")
    page.locator("#q-KR104 .qi-head").click()    # focusout → flush
    page.wait_for_timeout(4300)
    check(page.locator("#q-KR104 textarea").input_value().startswith("다시 쓴 답안"), "국어 KR104: 새 서술형 답안 유지")
    k3 = storage(page, "study_lab_study_korean_v1")
    rk3 = remote_kor()
    check(k3["essays"].get("KR104", "").startswith("다시 쓴 답안") and rk3["essays"].get("KR104", "").startswith("다시 쓴 답안"),
          "국어 KR104: 새 서술형 답안 로컬·원격 반영")
    check("KR104" not in rk3["grades"], "국어 KR104: 새 답안에도 옛 채점은 없음")
    shot(page, "11-korean-kr104-retyped-360.png")

    # 자가 체크(키 없음) ON → 일부 해제 → 구 서버 옛 AI 첨삭 강제 pull → 자가 체크 결과 유지
    checks = page.locator('#q-KR104 input[data-st-change="kor-self"]')
    check(checks.count() == 3, "국어 KR104: Gemini 키 없음 → 자가 체크 기준 3개 표시")
    checks.nth(0).check(); page.wait_for_timeout(220)
    page.locator('#q-KR104 input[data-st-change="kor-self"]').nth(1).check(); page.wait_for_timeout(250)
    g_self = (storage(page, "study_lab_study_korean_v1")["grades"].get("KR104") or {})
    check(g_self.get("source") == "self" and g_self.get("score") == 0.5, f"자가 체크 2개 → 0.5점 저장 — {g_self.get('source')} {g_self.get('score')}")
    page.wait_for_timeout(3700)
    rg = remote_kor()["grades"].get("KR104") or {}
    check(rg.get("source") == "self" and rg.get("score") == 0.5, f"스텁 원격: 자가 체크 0.5점 동기화 — {rg.get('source')} {rg.get('score')}")
    page.locator('#q-KR104 input[data-st-change="kor-self"]').nth(1).uncheck(); page.wait_for_timeout(300)
    g_self2 = (storage(page, "study_lab_study_korean_v1")["grades"].get("KR104") or {})
    check(g_self2.get("source") == "self" and g_self2.get("score") == 0, f"자가 체크 1개로 줄임 → 0점 저장 — {g_self2.get('score')}")
    set_remote_doc(LEGACY_DOC)         # 구 서버: 옛 AI 첨삭 0.5점
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    g_after = (storage(page, "study_lab_study_korean_v1")["grades"].get("KR104") or {})
    check(g_after.get("source") == "self" and g_after.get("score") == 0, f"자가 체크 해제: 구 서버 옛 AI 첨삭(0.5) 강제 pull → 자가 0점 유지 — {g_after.get('source')} {g_after.get('score')}")
    check("0점" in page.locator("#q-KR104 .grade-badge").inner_text(), f"자가 체크 해제: 화면 등급 배지 0점 — '{page.locator('#q-KR104 .grade-badge').inner_text()}'")
    shot(page, "11b-korean-kr104-selfcheck-stale-pull-360.png")
    page.wait_for_timeout(3200)
    rgs = remote_kor()["grades"].get("KR104") or {}
    check(rgs.get("source") == "self" and rgs.get("score") == 0, f"스텁 원격: 자가 0점 유지(옛 AI 0.5점 되살아남 없음) — {rgs.get('source')} {rgs.get('score')}")

    # ═══════════ 7) 국어 시즌 2: KR201 다시 풀기 + KR204 서술형 지우기 ═══════════
    page.locator('.unit-tab[data-st-action="kor-unit"][data-i="4"]').click()
    page.wait_for_selector("#q-KR201")
    page.wait_for_timeout(250)
    check(page.locator("#q-KR201 .opt.correct").count() == 1 and page.locator("#q-KR204 .grade-badge").count() == 1
          and page.locator("#q-KR204 textarea").input_value().startswith("시즌2 옛"),
          "국어 시즌2 KR201·KR204: 초기 정답·옛 서술형·첨삭 표시")
    no_overflow(page, "국어 시즌2(초기)")
    shot(page, "12-korean-season2-before-360.png")
    start_tl(page)
    page.locator('#q-KR201 [data-st-action="kor-reset"]').click()
    page.wait_for_timeout(4600)
    tl8 = stop_tl(page)
    check(page.locator("#q-KR201").get_attribute("class").find("correct") < 0 and page.locator('#q-KR201 [data-st-action="kor-reset"]').count() == 0,
          "국어 시즌2 KR201: 다시 풀기 뒤 미응답 유지")
    assert_no_revive(tl8, "국어 KR201", "KR201")
    k4 = storage(page, "study_lab_study_korean_v1")
    rk4 = remote_kor()
    check("KR201" not in k4["choice"] and "KR201" not in rk4["choice"], "시즌2 KR201: 로컬·원격 삭제 반영")
    check(rk4["choice"].get("KR202") == 0, "시즌2 KR202 유지")
    start_tl(page)
    page.locator('#q-KR204 [data-st-action="kor-essay-reset"]').click()
    page.wait_for_timeout(4600)
    tl9 = stop_tl(page)
    check(page.locator("#q-KR204 textarea").input_value() == "" and page.locator("#q-KR204 .grade-badge").count() == 0,
          "국어 시즌2 KR204: 서술형·채점 지우기 → 빈 입력칸·채점 없음")
    assert_no_revive(tl9, "국어 KR204 서술형", "KR204grade")
    k5 = storage(page, "study_lab_study_korean_v1")
    rk5 = remote_kor()
    check("KR204" not in k5["essays"] and "KR204" not in k5["grades"] and "KR204" not in rk5["essays"] and "KR204" not in rk5["grades"],
          "시즌2 KR204: 로컬·원격 서술형·채점 삭제 반영")
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator("#q-KR201").get_attribute("class").find("correct") < 0 and page.locator("#q-KR204 textarea").input_value() == ""
          and page.locator("#q-KR204 .grade-badge").count() == 0, "시즌2: 구 서버 옛 응답 강제 pull → KR201·KR204 여전히 리셋")
    shot(page, "13-korean-season2-stale-pull-still-reset-360.png")
    page.wait_for_timeout(3200)
    rk6 = remote_kor()
    check("KR201" not in rk6["choice"] and "KR204" not in rk6["essays"] and "KR204" not in rk6["grades"], "스텁 원격: 시즌2 리셋 정리")
    no_overflow(page, "국어 시즌2(동기화 후)")

    # ═══════════ 8) 핵심 표시(highlights): ON → 취소(OFF) → 구 서버 ON 강제 pull → OFF 유지 ═══════════
    page.locator('.unit-tab[data-st-action="kor-unit"][data-i="0"]').click()
    page.wait_for_selector("#q-KR101")
    page.wait_for_timeout(250)
    check(page.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 1 and page.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 1,
          "국어 KR1: 초기 핵심 표시 문단 0·1 ON")
    shot(page, "14-korean-highlight-on-before-360.png")

    # 문단 0 핵심 표시 취소(클릭) — 동기화 폴링·PUT 까지 관찰
    start_tl(page)
    page.locator('.para[data-set="KR1"][data-para="0"] .para-text').click()
    page.wait_for_timeout(4600)
    tl10 = stop_tl(page)
    check(page.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 0 and page.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 1,
          "국어 KR1 핵심 표시: 문단 0 취소(OFF) · 문단 1 ON 유지")
    assert_no_revive(tl10, "핵심 표시 KR1:0", "hl0")
    k6 = storage(page, "study_lab_study_korean_v1")
    rk7 = remote_kor()
    check(k6["highlights"].get("KR1") == [1] and rk7["highlights"].get("KR1") == [1], f"로컬·원격 highlights KR1=[1] (0 취소 반영) — local {k6['highlights'].get('KR1')} remote {rk7['highlights'].get('KR1')}")
    check((k6.get("highlightAt") or {}).get("KR1:0", 0) > 0, "로컬: highlightAt['KR1:0'] tombstone 시각")
    check(rk7["highlights"].get("KR5") == [0], "원격: 시즌2 KR5 핵심 표시 [0] 유지")
    shot(page, "15-korean-highlight-off-synced-360.png")

    # 구 서버 ON 응답 강제 주입 → 여전히 OFF
    start_tl(page)
    set_remote_doc(LEGACY_DOC)          # 구 서버: KR1 [0,1] ON · highlightAt 없음
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 0 and page.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 1,
          "핵심 표시: 구 서버 ON 응답 강제 pull → 문단 0 여전히 OFF · 문단 1 ON")
    k7 = storage(page, "study_lab_study_korean_v1")
    check(k7["highlights"].get("KR1") == [1], f"구 서버 pull 뒤 로컬 highlights KR1=[1] 유지(0 되살아남 없음) — {k7['highlights'].get('KR1')}")
    shot(page, "16-highlight-stale-on-pull-still-off-360.png")
    page.wait_for_timeout(3200)
    tl11 = stop_tl(page)
    assert_no_revive(tl11, "핵심 표시 KR1:0(구 서버 pull)", "hl0")
    check(remote_kor()["highlights"].get("KR1") == [1], f"스텁 원격: 구 서버 pull 뒤 KR1=[1](OFF tombstone 우선) — {remote_kor()['highlights'].get('KR1')}")

    # 연속 취소(문단 1) + 다시 켜기(문단 0) → 구 서버 [0,1] 강제 pull → 최종 [0] 유지
    page.locator('.para[data-set="KR1"][data-para="1"] .para-text').click()
    page.wait_for_timeout(400)
    page.locator('.para[data-set="KR1"][data-para="0"] .para-text').click()
    page.wait_for_timeout(4600)
    check(page.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 1 and page.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 0,
          "핵심 표시: 문단 1 취소 · 문단 0 다시 켜기 → [0]")
    check(remote_kor()["highlights"].get("KR1") == [0], f"스텁 원격: KR1=[0] 동기화 — {remote_kor()['highlights'].get('KR1')}")
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    check(page.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 1 and page.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 0,
          "핵심 표시: 다시 켠 0 ON · 취소한 1 OFF — 구 서버 [0,1] 강제 pull 뒤에도 유지")
    page.wait_for_timeout(3200)

    # ═══════════ 9) 메모 지우기(빈 문자열) → 구 서버 옛 메모 강제 pull → 지운 상태 유지 ═══════════
    page.evaluate("document.querySelector('.para[data-set=\\\"KR1\\\"][data-para=\\\"0\\\"] details.para-memo').open = true")
    memo_ta = page.locator('.para-memo-input[data-set="KR1"][data-para="0"]')
    check(memo_ta.input_value() == "옛 메모", f"국어 KR1 문단 0 메모: 초기 '옛 메모' — '{memo_ta.input_value()}'")
    memo_ta.click()
    memo_ta.fill("")
    page.locator("#q-KR101 .qi-head").click()
    page.wait_for_timeout(4600)
    k8 = storage(page, "study_lab_study_korean_v1")
    check(((k8["memos"].get("KR1") or {}).get("0") or "") == "" and (k8.get("memoAt") or {}).get("KR1:0", 0) > 0, "메모 지움: 로컬 KR1:0 빈 값 · memoAt tombstone")
    check(((remote_kor()["memos"].get("KR1") or {}).get("0") or "") == "", "메모 지움: 스텁 원격 KR1:0 삭제")
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(700)
    memo_ta = page.locator('.para-memo-input[data-set="KR1"][data-para="0"]')
    check(memo_ta.input_value() == "", f"메모: 구 서버 옛 메모 강제 pull → 빈 칸 유지(되살아남 없음) — '{memo_ta.input_value()}'")
    page.wait_for_timeout(3200)
    check(((remote_kor()["memos"].get("KR1") or {}).get("0") or "") == "", "메모: 구 서버 pull 뒤 원격에서도 삭제 유지")
    no_overflow(page, "국어 KR1(동기화 후)")
    shot(page, "17-korean-memo-cleared-360.png")

    # ═══════════ 9.5) 전 문항 스윕 — 국어 8세트 32문항(객관식 24 · 서술형 8) 전부 다시 풀기/지우기 → 구 서버 강제 pull → 전부 리셋 유지 ═══════════
    SETS = [
        (0, "KR101", "KR102", "KR103", "KR104"), (1, "KR105", "KR106", "KR107", "KR108"),
        (2, "KR109", "KR110", "KR111", "KR112"), (3, "KR113", "KR114", "KR115", "KR116"),
        (4, "KR201", "KR202", "KR203", "KR204"), (5, "KR205", "KR206", "KR207", "KR208"),
        (6, "KR209", "KR210", "KR211", "KR212"), (7, "KR213", "KR214", "KR215", "KR216"),
    ]
    clicked_reset = 0
    clicked_essay = 0
    for idx, c1, c2, c3, es in SETS:
        page.locator(f'.unit-tab[data-st-action="kor-unit"][data-i="{idx}"]').click()
        page.wait_for_selector("#q-" + c1)
        page.wait_for_timeout(120)
        for code in (c1, c2, c3):
            btn = page.locator(f'#q-{code} [data-st-action="kor-reset"]')
            if btn.count() > 0:
                btn.first.click(); clicked_reset += 1
                page.wait_for_timeout(90)
        eb = page.locator(f'#q-{es} [data-st-action="kor-essay-reset"]')
        if eb.count() > 0:
            eb.first.click(); clicked_essay += 1
            page.wait_for_timeout(150)
    # KR201·KR204 는 앞 단계(시즌2)에서 이미 리셋해 버튼이 없으므로 23·7 클릭 + 그 2문항은 이미 tombstone
    check(clicked_reset == 23 and clicked_essay == 7, f"스윕: 국어 객관식 다시 풀기 {clicked_reset}/24 · 서술형 지우기 {clicked_essay}/8 클릭 (KR201·KR204 는 앞 단계 리셋 완료)")
    all_kor_choice = [code for x in SETS for code in x[1:4]]
    all_essays = [x[4] for x in SETS]
    check(len(all_kor_choice) == 24 and len(set(all_kor_choice)) == 24 and len(all_essays) == 8, "스윕 대상: 객관식 24문항 · 서술형 8문항(KR104·108·112·116·204·208·212·216)")
    page.wait_for_timeout(400)
    ks = storage(page, "study_lab_study_korean_v1")
    check(all(k not in ks["choice"] for k in all_kor_choice) and not ks["choice"], f"스윕 로컬: 24객관식 choice 전부 비음(삭제) — 남은 {list(ks['choice'].keys())}")
    check(all(e not in ks["essays"] for e in all_essays) and all(e not in ks["grades"] for e in all_essays), "스윕 로컬: 8서술형 essays·grades 전부 삭제")
    check(all((ks.get("choiceAt") or {}).get(c, 0) > 0 for c in all_kor_choice) and all((ks.get("essayAt") or {}).get(e, 0) > 0 and (ks.get("gradeAt") or {}).get(e, 0) > 0 for e in all_essays),
          "스윕 로컬: choiceAt 24 · essayAt 8 · gradeAt 8 tombstone 시각 존재")
    # 구 서버 옛 답안·서술형·첨삭 전부(Legacy) 강제 pull
    for _ in range(60):
        st = page.evaluate("window.ProgressSync.getStatus()")
        if not st["pushing"] and not st["pulling"]:
            break
        page.wait_for_timeout(100)
    set_remote_doc(LEGACY_DOC)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(900)
    ks2 = storage(page, "study_lab_study_korean_v1")
    check(not ks2["choice"] and not ks2["essays"] and not ks2["grades"], "스윕: 구 서버 옛 응답 강제 pull → 32문항 모두 리셋 유지(choice·essays·grades 비음)")
    check(page.locator("#q-KR213 .opt.correct").count() == 0 and page.locator("#q-KR213 .opt.wrong").count() == 0
          and page.locator("#q-KR216 textarea").input_value() == "" and page.locator("#q-KR216 .grade-badge").count() == 0,
          "스윕 화면(시즌2 KR8 세트): KR213 미응답 · KR216 빈 서술형·채점 없음")
    shot(page, "17b-korean-all32-reset-stale-pull-360.png")
    page.wait_for_timeout(3400)
    rk_final = remote_kor()
    check(not rk_final["choice"] and not rk_final["essays"] and not rk_final["grades"],
          f"스윕 스텁 원격: 32문항 choice·essays·grades 모두 비음 — choice {rk_final['choice']} essays {rk_final['essays']} grades {rk_final['grades']}")
    check(rk_final["highlights"].get("KR1") == [0], f"스윕: 핵심 표시 KR1=[0] 유지 — {rk_final['highlights'].get('KR1')}")

    # 최종 포카 상태 재확인
    poca_end = storage(page, "study_lab_poca_v1")
    check(poca_end["awardedQuestions"] == poca_before["awardedQuestions"] and poca_end["pieces"] == poca_before["pieces"]
          and len(poca_end["history"]) == len(poca_before["history"]), "최종: 포카 데이터 변화 없음(중복 지급·조각 변동 0)")
    check(len(errs) == 0, f"콘솔/페이지 오류 0건 — {errs[:3]}")

    # ═══════════ 10) '다른 기기'가 구 로컬(legacy) 상태에서 최신 원격을 pull → 리셋·OFF 로 동기화됐는지 ═══════════
    print("REMOTE final sci answers:", remote_sci().get("answers"), "| answerAt:", remote_sci().get("answerAt"))
    print("REMOTE final kor highlights:", remote_kor().get("highlights"), "| highlightAt:", remote_kor().get("highlightAt"))
    print("REMOTE final kor memos:", remote_kor().get("memos"), "| memoAt:", remote_kor().get("memoAt"))
    ctx2 = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    page2 = ctx2.new_page()
    errs2 = []
    page2.on("pageerror", lambda e: errs2.append("pageerror: " + str(e)))
    page2.on("console", lambda m: errs2.append("console: " + m.text) if m.type == "error" else None)
    page2.route("https://api.github.com/**", api_stub)
    page2.add_init_script(init_script_for(True))      # 다른 기기: 옛 legacy 로컬 상태로 시작
    page2.goto(URL, wait_until="networkidle")
    page2.wait_for_timeout(1500)
    dismiss_poca(page2)
    d_sci = storage(page2, "study_lab_study_science_v1")
    d_kor = storage(page2, "study_lab_study_korean_v1")
    check(d_sci["answers"].get("SC102") is None and d_sci["answers"].get("SC103") == 2 and d_sci["answers"].get("SC101") == 3,
          f"다른 기기(legacy 로컬): pull 후 SC102 없음(다시 풀기 전파) · SC101=3·SC103=2 유지 — {d_sci['answers']}")
    check(d_kor["highlights"].get("KR1") == [0], f"다른 기기(legacy 로컬): 핵심 표시 KR1=[0] — 문단 1 OFF 전파 · 0 ON — {d_kor['highlights'].get('KR1')}")
    check(not d_kor["choice"] and not d_kor["essays"] and not d_kor["grades"],
          f"다른 기기(legacy 로컬): 국어 32문항 전부 리셋 전파(choice·essays·grades 비음) — choice {list(d_kor['choice'].keys())[:4]} essays {list(d_kor['essays'].keys())[:4]}")
    check(((d_kor["memos"].get("KR1") or {}).get("0") or "") == "", f"다른 기기: 지운 메모 KR1:0 전파 — {d_kor['memos']}")
    page2.locator('[data-study-open="korean"]').click()
    page2.wait_for_selector("#q-KR101")
    page2.wait_for_timeout(300)
    check(page2.locator('.para[data-set="KR1"][data-para="1"].hl').count() == 0 and page2.locator('.para[data-set="KR1"][data-para="0"].hl').count() == 1,
          "다른 기기 화면: 핵심 표시 문단 1 OFF · 문단 0 ON")
    shot(page2, "18-second-device-synced-360.png")
    check(len(errs2) == 0, f"다른 기기 콘솔/페이지 오류 0건 — {errs2[:3]}")
    ctx2.close()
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
