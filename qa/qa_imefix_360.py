#!/usr/bin/env python3
"""study-lab 🩹 국어 서술형 입력 씹힘·스크롤 튐 수정 QA (360×800)

증상(2026-12-20): 국어 서술형 textarea(KR104·KR108·KR112·KR116)에 한글을 입력하는 도중
화면이 통째로 다시 그려져(innerHTML 교체) 조합 중 한글이 씹히고, 포커스가 풀리고,
스크롤이 튀고, 접어 둔 지문이 다시 펼쳐지던 버그.

원인:
 1) app.js progresssync:applied → StudyMode.reload() → loadAll() + renderKoreanView() (전체 innerHTML 교체)
    가 '바뀐 키'와 상관없이(다른 탭 공부 타이머 틱 study_lab_time_v1 storage 이벤트 포함) 매번 실행.
 2) reload() 는 스크롤도 보존하지 않았고, renderKoreanPreserve() 도 입력 중엔 그대로 재렌더.
 3) 입력 핸들러가 글자마다 localStorage 동기 저장 → 동기화 폴링·푸시를 계속 깨움.

검증:
 A) 키 없음: 지문 접기 → KR104 textarea 포커스 → 한글을 글자마다 조합(CDP Input.imeSetComposition
    → input → Input.insertText = compositionend)하며 progresssync:applied(국어·포카·시간·vocab 키)와
    storage 이벤트, scrollBy 를 섞어 발사 → textarea DOM 노드 동일(sameNode), 포커스 유지,
    캐럿 유지, 입력 100% 무손실(0자 유실), scrollTo 호출 0회, 스크롤 위치 유지(위로 튐 없음),
    접어 둔 지문 유지, 글자 수 라벨 즉시 갱신, 300ms 묶음 저장 + blur 플러시.
 B) 토큰 + api.github.com 상태 모의 서버: 입력 중 원격(다른 기기) 변경을 pull/push 로 반영시켜도
    입력 중엔 textarea 유지, blur 뒤(≥400ms)에만 조용히 반영(진행률 갱신), 스크롤 유지.
 C) AI 첨삭(키 있음 · 모의 Gemini, 응답 지연): 첨삭 요청 직후 다시 textarea 로 돌아가 계속 타이핑하다
    첨삭 응답이 도착해도 입력 무손실·포커스 유지, 첨삭 결과는 blur 뒤 반영.
 D) 회귀: 자가 체크 3개 → 상·1점, 포카 획득 팝업 1회, 포카 바(도감) 배지·바인더 모달 열기/닫기,
    모범 답안 토글, 새로고침 후 답안 유지, 가로 넘침 0, 콘솔/페이지 오류 0.

실행: QA_OUT=/workspace/downloads/study-lab-imefix-qa python3 qa/qa_imefix_360.py
      LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_TAG=live QA_OUT=... python3 qa/qa_imefix_360.py
"""
import http.server, threading, functools, os, json, sys, base64, time, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-imefix-shots")
PORT = int(os.environ.get("QA_PORT") or 8775)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
os.makedirs(OUT, exist_ok=True)
TAG_PREFIX = os.environ.get("QA_TAG") or "local"
W, H = 360, 800

FAKE_KEY = "AIzaSyFAKEKEYFORQATESTONLY_1234567890"
FAKE_PAT = "ghp_FAKETOKENFORQATEST1234567890abcdef"
ESSAY = "무지의 베일 뒤에서는 사람들이 자기 처지를 모른 채 규칙을 고르게 된다."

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
    """api.github.com 고정 — 실제 sync-data/data/progress.json 무수정."""
    req = route.request
    cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=cors); return
    route.fulfill(status=200, content_type="application/json", headers=cors,
                  body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()}))


def make_ctx(b, init_script=None):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    if init_script:
        ctx.add_init_script(init_script)
    return ctx


def goto_korean(page, url):
    page.goto(url, wait_until="networkidle")
    page.wait_for_timeout(380)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(250)


def dismiss_poca(page):
    if page.locator('#poca-root [data-poca-action="close"]').count() > 0:
        page.locator('#poca-root [data-poca-action="close"]').first.click()
        page.wait_for_timeout(160)


def clear_toast(page):
    page.evaluate("const t=document.getElementById('toast'); if(t) t.classList.remove('show');")
    page.wait_for_timeout(100)


def type_korean_ime(page, cdp, text, hooks=None):
    """CDP 로 한글 IME 조합을 흉내 내며 글자마다 조합→커밋.
    hooks: dict(i=호출할 함수) — 글자 인덱스별로 조합 중/커밋 후 끼어들기용."""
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


def install_probe(page):
    """노드 동일성·포커스·캐럿·스크롤·scrollTo 호출·조합 이벤트·progresssync 이벤트 계측."""
    page.evaluate("""() => {
      const t = document.getElementById('essay-KR104');
      window.__mark = t;
      window.__scrollCalls = 0;
      if (!window.__origScrollTo) {
        window.__origScrollTo = window.scrollTo.bind(window);
        window.scrollTo = function () { window.__scrollCalls += 1; return window.__origScrollTo.apply(window, arguments); };
      }
      window.__ev = { applied: [], compStart: 0, compEnd: 0, compUpdate: 0, input: 0 };
      if (!window.__probeOn) {
        window.__probeOn = true;
        window.addEventListener('progresssync:applied', (e) => { try { window.__ev.applied.push(e.detail && e.detail.keys); } catch (x) {} });
        for (const n of ['compositionstart', 'compositionend', 'compositionupdate']) {
          document.addEventListener(n, () => { window.__ev[n === 'compositionstart' ? 'compStart' : n === 'compositionend' ? 'compEnd' : 'compUpdate'] += 1; }, true);
        }
        document.addEventListener('input', (e) => { if (e.target && e.target.id === 'essay-KR104') window.__ev.input += 1; }, true);
      }
    }""")


def probe_state(page, code="KR104"):
    return page.evaluate("""(code) => {
      const t = document.getElementById('essay-' + code);
      const ae = document.activeElement;
      return {
        sameNode: t === window.__mark,
        connectedMark: !!(window.__mark && window.__mark.isConnected),
        activeIsEssay: !!(ae && ae.id === 'essay-' + code),
        activeTag: ae ? (ae.tagName + (ae.id ? '#' + ae.id : '')) : null,
        value: t ? t.value : null,
        sel: t ? [t.selectionStart, t.selectionEnd] : null,
        scrollY: window.scrollY,
        scrollCalls: window.__scrollCalls,
        ev: window.__ev,
        countLabel: (document.getElementById('essay-count-' + code) || {}).textContent || '',
        passageOpen: (() => { const d = document.querySelector('details.study-passage'); return d ? d.open : null; })(),
      };
    }""", code)


def fire_applied(page, keys):
    page.evaluate("""(keys) => {
      window.dispatchEvent(new CustomEvent('progresssync:applied', { detail: { keys: keys } }));
    }""", keys)


def fire_storage(page, key, value_json):
    page.evaluate("""([key, val]) => {
      window.dispatchEvent(new StorageEvent('storage', { key: key, newValue: val }));
    }""", [key, value_json])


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
print("URL:", URL, "| OUT:", OUT, "| TAG:", TAG_PREFIX)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env) if EXE else p.chromium.launch(args=["--no-sandbox"], env=env)

    # ═════════════ A) 키 없음: 한글 조합 중 progresssync:applied + storage + 스크롤에도 입력 무손실 ═════════════
    ctx = make_ctx(b)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("https://api.github.com/**", api_stub)
    goto_korean(page, URL)
    check(page.locator("#essay-KR104").count() == 1, "A: 국어 1세트 서술형 KR104 textarea 표시")
    check("롤스" in page.inner_text(".study-title"), "A: 국어 1세트(롤스) 진입")

    # 지문을 접고 textarea 로 스크롤 — 예전엔 재렌더가 지문을 다시 펼쳐 화면이 위로 튀었다.
    page.locator("details.study-passage > summary").click()
    page.wait_for_timeout(180)
    check(page.evaluate("document.querySelector('details.study-passage').open === false"), "A: 지문 접기 → 닫힘 상태")
    page.locator("#essay-KR104").scroll_into_view_if_needed()
    page.wait_for_timeout(200)
    page.locator("#essay-KR104").click()
    page.wait_for_timeout(180)
    install_probe(page)
    y0 = page.evaluate("window.scrollY")
    check(y0 > 50, f"A: 서술형 textarea 로 스크롤됨 (scrollY={y0:.0f})")

    cdp = ctx.new_cdp_session(page)

    # 스크롤을 한 번 더 내린 뒤(=실제 사용자가 스크롤하며 타이핑하는 상황) 기록
    page.evaluate("window.scrollBy(0, 40)")
    page.wait_for_timeout(120)
    y_ref = page.evaluate("window.scrollY")

    state = {"y": y_ref, "typed": ""}

    def mid_fire(i, done):
        if i == 1:  # 조합 중에 국어 키 progresssync:applied
            fire_applied(page, ["study_lab_study_korean_v1"])
            state["y"] = page.evaluate("window.scrollY")
        elif i == 3:  # 조합 중에 다른 탭 타이머 틱 storage 이벤트(예전엔 매 5초마다 전체 재렌더)
            fire_storage(page, "study_lab_time_v1", json.dumps({"v": 1, "total_seconds": 133, "bucket_seconds": 133, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 2}))
        elif i == 5:  # 조합 중에 포카 키 + vocab 키 applied
            fire_applied(page, ["study_lab_poca_v1", "omr_vocab_v1"])
        elif i == 7:  # 조합 중에 다른 탭이 같은 국어 키를 쓴 storage 이벤트 (원격/다른 탭 데이터로 덮어쓰기 방지)
            fire_storage(page, "study_lab_study_korean_v1", json.dumps({"choice": {}, "hints": {}, "explains": {}, "essays": {"KR104": "다른 탭의 옛 답안"}, "grades": {}, "memos": {}, "highlights": {}}))

    def post_fire(i, done):
        if i == 2:
            # 타이핑 도중 살짝 아래로 스크롤
            page.evaluate("window.scrollBy(0, 24)")
            state["y"] = page.evaluate("window.scrollY")
        elif i == 4:
            fire_applied(page, ["study_lab_time_v1", "omr_vocab_v1", "hamboka.list.stars", "study_lab_reward_receipt_v1"])
        elif i == 6:
            page.evaluate("window.scrollBy(0, -12)")
            state["y"] = page.evaluate("window.scrollY")

    typed = type_korean_ime(page, cdp, ESSAY, {("mid", k): mid_fire for k in (1, 3, 5, 7)} | {("post", k): post_fire for k in (2, 4, 6)})
    state["typed"] = typed
    st = probe_state(page)
    check(st["sameNode"] is True, "A: 타이핑·동기화 이벤트 중 KR104 textarea DOM 노드 동일 (sameNode=true)")
    check(st["activeIsEssay"] is True, "A: 포커스가 textarea 에 유지됨")
    check(st["value"] == typed, f"A: 입력 100% 무손실 — {len(st['value'] or '')}/{len(typed)}자, 유실 {len(typed) - len(st['value'] or '')}자")
    check(st["sel"] == [len(typed), len(typed)], f"A: 캐럿/선택 유지 — {st['sel']}")
    check(st["scrollCalls"] == 0, f"A: 입력 중 window.scrollTo 호출 0회 (실제 {st['scrollCalls']})")
    check(abs(st["scrollY"] - state["y"]) <= 1, f"A: 스크롤 위치 유지(위로 튐 없음) — 기대 {state['y']:.0f} / 실제 {st['scrollY']:.0f}")
    check(st["scrollY"] > 50 and st["scrollY"] >= y0 - 60, f"A: 맨 위로 되돌아가지 않음 (scrollY={st['scrollY']:.0f} > 0)")
    check(st["passageOpen"] is False, "A: 접어 둔 지문이 다시 펼쳐지지 않음")
    check(st["countLabel"] == f"{len(typed.strip())}자", f"A: 글자 수 라벨 실시간 갱신 — '{st['countLabel']}'")
    check(st["ev"]["compStart"] >= len(typed) and st["ev"]["compEnd"] >= len(typed), f"A: 한글 조합 이벤트 발생 (start {st['ev']['compStart']} · end {st['ev']['compEnd']})")
    check(len(st["ev"]["applied"]) >= 4, f"A: progresssync:applied 이벤트 {len(st['ev']['applied'])}회 수신")
    shot(page, f"{TAG_PREFIX}_360x800_A01_KR104_typing_events.png")

    # 묶음 저장(300ms) 확인 — 입력 직후엔 아직 localStorage 에 없을 수 있음(타이핑 이벤트마다 동기 쓰기 안 함)
    page.wait_for_timeout(420)
    saved = page.evaluate("JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').essays && JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').essays.KR104")
    check(saved == typed, "A: 입력 후 300ms 묶음 저장 → localStorage essays.KR104 에 그대로 저장")
    check(probe_state(page)["sameNode"] is True, "A: 저장 후에도 DOM 노드 동일")

    # 두 번째 문단 메모(textarea)에도 같은 보호 적용
    page.locator(".study-passage > summary").click()
    page.wait_for_timeout(180)
    memo = page.locator(".study-passage .para").nth(0).locator(".para-memo-input")
    page.locator(".study-passage .para").nth(0).locator("details.para-memo > summary").click()
    page.wait_for_timeout(140)
    memo.click()
    page.evaluate("() => { window.__mark = document.querySelector('.para-memo-input'); }")
    before_memo = probe_state(page)["scrollCalls"]
    cdp.send("Input.imeSetComposition", {"text": "핵", "selectionStart": 1, "selectionEnd": 1})
    fire_applied(page, ["study_lab_study_korean_v1"])
    cdp.send("Input.insertText", {"text": "핵"})
    page.wait_for_timeout(40)
    cdp.send("Input.imeSetComposition", {"text": "심", "selectionStart": 2, "selectionEnd": 2})
    cdp.send("Input.insertText", {"text": "심"})
    page.wait_for_timeout(60)
    memo_same = page.evaluate("document.querySelector('.para-memo-input') === window.__mark")
    memo_val = page.evaluate("document.querySelector('.para-memo-input').value")
    check(memo_same is True and memo_val == "핵심", f"A: 문단 메모 textarea 도 입력 중 재렌더 없음 — '{memo_val}'")
    page.wait_for_timeout(420)
    memo_saved = page.evaluate("(JSON.parse(localStorage.getItem('study_lab_study_korean_v1')||'{}').memos || {}).KR1")
    check(bool(memo_saved) and memo_saved.get("0") == "핵심", f"A: 문단 메모 묶음 저장 — {memo_saved}")
    page.evaluate("() => { const t = document.getElementById('essay-KR104'); window.__mark = t; }")
    page.locator("#essay-KR104").scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    page.locator("#essay-KR104").click()
    page.wait_for_timeout(120)

    # blur(포커스 해제) 시 즉시 플러시 + (예약된 새로고침이 있으면) blur 뒤 ≥400ms 에만 반영
    page.evaluate("document.activeElement && document.activeElement.blur()")
    page.wait_for_timeout(700)

    # ── D) 회귀: 자가 체크 → 포카 → 포카 바(도감) → 모범 답안 토글 → 새로고침 유지 ──
    q104 = page.locator('.q-item[data-code="KR104"]')
    check(q104.locator(".self-check").count() == 1 and q104.locator('input[data-st-change="kor-self"]').count() == 3,
          "D: 키 없음 → 자가 체크 3개 표시")
    grade_btn = q104.locator('[data-st-action="kor-grade"]')
    grade_btn.click()
    page.wait_for_timeout(260)
    check("Gemini 키가 없어" in q104.inner_text(), "D: AI 첨삭(키 없음) → 자가 채점 안내")
    for ci in (0, 1):
        q104.locator(f'input[data-st-change="kor-self"][data-ci="{ci}"]').check()
        page.wait_for_timeout(200)
        q104 = page.locator('.q-item[data-code="KR104"]')
    check("중 · 0.5점" in q104.locator(".grade-badge").inner_text(), "D: 자가 체크 2개 → 중 · 0.5점 뱃지")
    check(page.locator("#poca-root .poca-award").count() == 1, "D: 자가 채점 통과(0.5점) → 포카 조각 팝업 1회")
    shot(page, f"{TAG_PREFIX}_360x800_D01_award_modal.png")
    dismiss_poca(page)
    clear_toast(page)
    q104 = page.locator('.q-item[data-code="KR104"]')
    q104.locator('input[data-st-change="kor-self"][data-ci="2"]').check()
    page.wait_for_timeout(240)
    q104 = page.locator('.q-item[data-code="KR104"]')
    check("상 · 1점" in q104.locator(".grade-badge").inner_text(), "D: 자가 체크 3개 → 상 · 1점 뱃지")
    check(page.locator("#poca-root .poca-award").count() == 0, "D: 이미 지급된 포카 조각은 중복 지급되지 않음")
    dismiss_poca(page)
    clear_toast(page)

    # 포카 바(도감 배지) — 진행률 행의 도감 버튼·바인더 모달
    badge = page.locator("#app .study-progress-row .poca-head-btn")
    check(badge.count() == 1, "D: 진행률 행에 포카 도감 배지 존재")
    check(badge.locator(".phb-count").inner_text().strip().isdigit(), f"D: 포카 도감 완성 수 표시 — {badge.locator('.phb-count').inner_text().strip()}")
    check("서술형 첨삭 1/32" in page.inner_text("#app .study-progress-row .spr-text"), "D: 진행률 '서술형 첨삭 1/32' 반영")
    badge.click()
    page.wait_for_timeout(260)
    check(page.locator("#poca-root .modal-overlay").count() == 1, "D: 포카 바 클릭 → 도감(바인더) 모달 열림")
    mbc = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--modal-bottom-clear').trim()")
    check("124px" in mbc, f"D: 모달 하단 여백(--modal-bottom-clear) 유지 — '{mbc}'")
    # 모달 맨 아래(닫기 버튼)가 화면 아래로 잘리지 않는지: 모달 내부 스크롤 끝까지 내려 닫기 버튼 클릭
    page.evaluate("() => { const m = document.querySelector('#poca-root .modal'); if (m) m.scrollTop = m.scrollHeight; }")
    page.wait_for_timeout(150)
    shot(page, f"{TAG_PREFIX}_360x800_D02_poca_binder_modal.png")
    close_btns = page.locator('#poca-root [data-poca-action="close"]')
    check(close_btns.count() >= 1, "D: 바인더 모달 닫기 버튼 존재")
    close_btns.last.click()
    page.wait_for_timeout(220)
    check(page.locator("#poca-root .modal-overlay").count() == 0, "D: 바인더 모달 닫기 동작")
    clear_toast(page)

    # 모범 답안 토글(키 없음)
    q104 = page.locator('.q-item[data-code="KR104"]')
    q104.scroll_into_view_if_needed()
    page.wait_for_timeout(120)
    q104.locator(".model-toggle").click()
    page.wait_for_timeout(180)
    check("모범 답안 가리기" in page.locator('.q-item[data-code="KR104"] .model-toggle').inner_text(), "D: 모범 답안 토글 보기 동작")
    page.locator('.q-item[data-code="KR104"] .model-toggle').click()
    page.wait_for_timeout(180)
    check(page.locator('.q-item[data-code="KR104"] .model-toggle').inner_text().strip() == "👀 모범 답안 보기", "D: 모범 답안 다시 가리기")
    no_overflow(page, "A/D 국어 서술형")
    check(len(errs) == 0, f"A/D: 콘솔·페이지 오류 0건 — {errs[:3]}")

    # 새로고침 후 답안 유지
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(350)
    page.locator('[data-study-open="korean"]').click()
    page.wait_for_selector(".study-passage")
    page.wait_for_timeout(250)
    check(page.locator("#essay-KR104").input_value() == ESSAY, "D: 새로고침 후에도 서술형 답안 유지")
    check("상 · 1점" in page.locator('.q-item[data-code="KR104"]').inner_text(), "D: 새로고침 후 자가 채점 결과 유지")
    ctx.close()

    # ═════════════ B) 토큰 + 상태 모의 api.github.com: 입력 중 원격 변경 pull/push 반영 ═════════════
    base_doc = {
        "v": 1, "updated_at": "2026-12-20T14:00:00Z",
        "poca": {"v": 1, "pieces": {}, "special": {}, "dup": {}, "awardedQuestions": {}, "history": []},
        "time": {"v": 1, "total_seconds": 100, "bucket_seconds": 100, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 1},
        "study_lab": {"science": {"answers": {}, "hints": {}, "explains": {}},
                      "korean": {"choice": {}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {}},
                      "updated_at": {"science": 0, "korean": 1}},
        "vocab": {"v": 1, "updatedAt": 1, "cards": {}, "selected": [], "customSets": [], "stats": {"answered": 0, "correct": 0}, "poca": {"streak": 0}, "pref": {}},
        "listStars": {"v": 1, "resetAt": 0, "marks": {}},
        "reward": None,
    }
    api_state = {"doc": copy.deepcopy(base_doc), "sha": "sha-1", "gets": 0, "puts": 0, "put_docs": []}

    ctx2 = make_ctx(b, init_script=f"try{{localStorage.setItem('omr.v1.pat','{FAKE_PAT}');}}catch(e){{}}")
    page2 = ctx2.new_page()
    errs2 = []
    page2.on("pageerror", lambda e: errs2.append("pageerror: " + str(e)))
    page2.on("console", lambda m: errs2.append("console: " + m.text) if m.type == "error" else None)

    def api(route):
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

    page2.route("https://api.github.com/**", api)
    page2.goto(URL, wait_until="networkidle")
    page2.wait_for_timeout(1100)
    check(page2.evaluate("ProgressSync.getStatus().hasToken") is True, "B: 토큰 저장됨(모의 api.github.com)")
    page2.locator('[data-study-open="korean"]').click()
    page2.wait_for_selector(".study-passage")
    page2.wait_for_timeout(300)
    page2.locator("#essay-KR104").scroll_into_view_if_needed()
    page2.wait_for_timeout(200)
    page2.locator("#essay-KR104").click()
    page2.wait_for_timeout(150)
    install_probe(page2)
    y0b = page2.evaluate("window.scrollY")
    cdp2 = ctx2.new_cdp_session(page2)

    # 다른 기기에서 바뀐 원격: KR101 정답 + 포카 조각 1개 + 함보카 vocab — 입력 중에 pull() 로 반영시킨다
    def mutate_remote():
        d = copy.deepcopy(api_state["doc"])
        d["poca"]["pieces"] = {"hueningkai": 1}
        d["poca"]["awardedQuestions"] = {"KR101": {}}
        d["poca"]["history"] = [{"q": "KR101", "card": "hueningkai", "at": 1}]
        d["study_lab"]["korean"]["choice"] = {"KR101": 3}
        d["study_lab"]["updated_at"]["korean"] = int(time.time() * 1000) + 60000
        d["vocab"]["cards"] = {"w001": {"last": 1, "due": 1, "stability": 1, "difficulty": 1, "reps": 1, "lapses": 0}}
        d["vocab"]["updatedAt"] = int(time.time() * 1000) + 60000
        api_state["doc"] = d

    pause_state = {"y": y0b}

    def mid_remote(i, done):
        if i == 6:
            mutate_remote()
            # 다른 기기 변경이 원격에서 내려오는 상황 (visibilitychange visible → pull)
            page2.evaluate("document.dispatchEvent(new Event('visibilitychange'))")

    def post_remote(i, done):
        if i == 12:
            # 타이핑을 잠시 멈춰 sync 폴링·디바운스 푸시(PUT)까지 돌게 한다
            page2.wait_for_timeout(3200)
            pause_state["y"] = page2.evaluate("window.scrollY")

    typed2 = type_korean_ime(page2, cdp2, ESSAY[:18], {("mid", k): mid_remote for k in (6,)} | {("post", k): post_remote for k in (12,)})
    st2 = probe_state(page2)
    check(st2["sameNode"] is True, "B: 원격 변경 pull/push 중에도 KR104 textarea 노드 유지")
    check(st2["activeIsEssay"] is True, "B: 원격 반영 중 포커스 유지")
    check(st2["value"] == typed2, f"B: 원격 반영 중 입력 무손실 — {len(st2['value'] or '')}/{len(typed2)}자")
    check(abs(st2["scrollY"] - pause_state["y"]) <= 1 and st2["scrollY"] > 50, f"B: 스크롤 유지(위로 튐 없음) — {st2['scrollY']:.0f}")
    check(api_state["gets"] >= 2 and api_state["puts"] >= 1, f"B: 모의 api.github.com GET {api_state['gets']} · PUT {api_state['puts']} (입력분 자동 저장)")
    check(any(k and "study_lab_study_korean_v1" in k for k in (st2["ev"]["applied"] or [])), "B: progresssync:applied 수신됨")
    # 입력 중엔 화면을 갈아 끼우지 않고, 진행률 같은 비입력 표시만 제자리에서 갱신된다
    spr_mid = page2.inner_text("#app .study-progress-row .spr-text")
    check("객관식 1/64 정답" in spr_mid, f"B: 입력 중 원격 변경은 진행률 배지에만 제자리 반영 — '{spr_mid}'")
    # 잔여 입력도 동기화될 때까지 잠시 더 기다린 뒤 마지막 PUT 내용 확인
    page2.wait_for_timeout(3200)
    last_essay = ""
    if api_state["put_docs"]:
        last_essay = (api_state["put_docs"][-1].get("study_lab", {}).get("korean", {}).get("essays", {}) or {}).get("KR104", "")
    check(last_essay == typed2, f"B: PUT 된 progress.json 에 서술형 답안 포함 — {len(last_essay)}/{len(typed2)}자")
    st2b = probe_state(page2)
    check(st2b["sameNode"] is True and st2b["value"] == typed2, "B: 추가 동기화 뒤에도 textarea 노드·입력 유지(18/18자)")
    check(api_state["puts"] >= 2, f"B: 입력분 자동 PUT 누적 {api_state['puts']}회 (모의 GitHub, 실제 sync-data 무수정)")
    shot(page2, f"{TAG_PREFIX}_360x800_B01_KR104_remote_sync_while_typing.png")

    # blur → ≥400ms 뒤 미뤄 둔 새로고침으로 원격 변경(진행률·포카) 반영, 스크롤 유지
    y_before_blur = page2.evaluate("window.scrollY")
    page2.evaluate("document.activeElement && document.activeElement.blur()")
    page2.wait_for_timeout(1100)
    spr2 = page2.inner_text("#app .study-progress-row .spr-text")
    y_after_blur = page2.evaluate("window.scrollY")
    check("객관식 1/64 정답" in spr2, f"B: blur 뒤 미뤄 둔 새로고침으로 원격 진행률 반영 — '{spr2}'")
    check(abs(y_after_blur - y_before_blur) <= 2, f"B: blur 뒤 새로고침도 스크롤 유지 — {y_before_blur:.0f} → {y_after_blur:.0f}")
    check(page2.locator("#essay-KR104").input_value() == typed2, "B: blur 뒤 새로고침에도 입력한 답안 유지")
    check(len(errs2) == 0, f"B: 콘솔·페이지 오류 0건 — {errs2[:3]}")
    ctx2.close()

    # ═════════════ C1) 키 있음 + 모의 Gemini: AI 첨삭 정상 동작 ═════════════
    ctx3 = make_ctx(b, init_script=f"try{{localStorage.setItem('c15_gemini_key','{FAKE_KEY}');}}catch(e){{}}")
    page3 = ctx3.new_page()
    errs3 = []
    page3.on("pageerror", lambda e: errs3.append("pageerror: " + str(e)))
    page3.on("console", lambda m: errs3.append("console: " + m.text) if m.type == "error" else None)
    page3.route("https://api.github.com/**", api_stub)
    calls3 = {"grade": 0}

    def mock_gemini(route):
        req = route.request
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "*"}); return
        calls3["grade"] += 1
        inner = {"level": "상", "score": 1, "criteria": [
            {"index": 1, "met": True, "note": "처지를 모른다고 설명함"},
            {"index": 2, "met": True, "note": "차등의 원칙을 근거로 들었음"},
            {"index": 3, "met": True, "note": "핵심어를 사용함"}],
            "feedback": "지문의 핵심 개념을 근거로 잘 설명했어!"}
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps(inner, ensure_ascii=False)}]}}]}
        route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"}, body=json.dumps(payload, ensure_ascii=False))

    page3.route("**/generativelanguage.googleapis.com/**", mock_gemini)
    goto_korean(page3, URL)
    check(page3.locator('.q-item[data-code="KR104"] .self-check').count() == 0 and page3.locator('.q-item[data-code="KR104"] .model-details').count() == 0,
          "C: 키 있음 → 자가 체크·모범 답안 숨김 유지")
    page3.locator("#essay-KR104").scroll_into_view_if_needed()
    page3.wait_for_timeout(180)
    page3.locator("#essay-KR104").click()
    cdp3 = ctx3.new_cdp_session(page3)
    first_ans = "시스템 1은 빠르고 자동적인 사고다."
    type_korean_ime(page3, cdp3, first_ans)
    page3.locator('.q-item[data-code="KR104"] [data-st-action="kor-grade"]').click()
    page3.wait_for_selector('.q-item[data-code="KR104"] .ai-box.ok', timeout=8000)
    page3.wait_for_timeout(220)
    q3 = page3.locator('.q-item[data-code="KR104"]')
    check(calls3["grade"] == 1, f"C1: Gemini 채점 요청 1회 — {calls3['grade']}")
    check("핵심 개념을 근거로" in q3.locator(".ai-box.ok").inner_text(), "C1: AI 첨삭 피드백 표시")
    check(q3.locator(".crit-mark.ok").count() == 3, "C1: AI 첨삭 채점 기준 3개 ✓")
    check("상 · 1점" in q3.locator(".grade-badge").inner_text(), "C1: AI 첨삭 '상 · 1점' 뱃지")
    check(page3.locator("#poca-root .poca-award").count() == 1, "C1: AI 첨삭 통과 → 포카 조각 팝업 1회")
    dismiss_poca(page3)
    clear_toast(page3)
    shot(page3, f"{TAG_PREFIX}_360x800_C01_KR104_ai_grade.png")
    check(page3.locator("#essay-KR104").input_value() == first_ans, "C1: AI 첨삭 후 답안 유지")

    # ═════════════ C2) 첨삭 응답이 '타이핑 도중' 도착: DOM·포커스·입력 유지, 결과는 blur 뒤에 ═════════════
    page3.evaluate("""() => {
      window.__pendingGrade = null;
      const orig = window.StudyGemini.gradeEssay.bind(window.StudyGemini);
      window.StudyGemini.gradeEssay = function (o) {
        return new Promise(function (resolve) { window.__pendingGrade = function () { resolve({ level: '중', score: 0.5, criteria: [
          { index: 1, met: true, note: '처지 설명' }, { index: 2, met: false, note: '' }, { index: 3, met: true, note: '핵심어' }],
          feedback: '늦게 도착한 첨삭 피드백이야.', model: 'qa-mock' }); }; });
      };
    }""")
    q3 = page3.locator('.q-item[data-code="KR104"]')
    # 이전 첨삭 결과를 다시 첨삭 받는 상태로 초기화하지 않고, 새로 쓴 답안으로 다시 첨삭 요청
    q3.locator("#essay-KR104").click()
    page3.wait_for_timeout(80)
    q3.locator('[data-st-action="kor-grade"]').click()
    page3.wait_for_timeout(150)
    check(page3.locator('.q-item[data-code="KR104"] .ai-box.loading').count() == 1, "C2: AI 첨삭 중 로딩 표시")
    # 응답을 기다리는 동안 다시 textarea 에 포커스하고 계속 타이핑
    page3.locator("#essay-KR104").click()
    page3.wait_for_timeout(60)
    install_probe(page3)
    y3 = page3.evaluate("window.scrollY")
    extra = " 그리고 시스템 2는 느리다."
    typed3 = type_korean_ime(page3, cdp3, extra, {("mid", 3): lambda i, d: fire_applied(page3, ["study_lab_study_korean_v1"])})
    full3 = first_ans + extra
    # 첨삭 응답이 지금(타이핑 중) 도착
    page3.evaluate("window.__pendingGrade && window.__pendingGrade()")
    page3.wait_for_timeout(350)
    st3 = probe_state(page3)
    check(st3["sameNode"] is True, "C2: AI 첨삭 응답이 타이핑 중 도착해도 textarea 노드 유지")
    check(st3["activeIsEssay"] is True, "C2: AI 첨삭 응답 후에도 포커스 유지")
    check(st3["value"] == full3, f"C2: AI 첨삭 중 타이핑 무손실 — {len(st3['value'] or '')}/{len(full3)}자")
    check(st3["sel"] == [len(full3), len(full3)], f"C2: 캐럿 유지 — {st3['sel']}")
    check(abs(st3["scrollY"] - y3) <= 2, f"C2: AI 첨삭 중 스크롤 유지 — {y3:.0f} → {st3['scrollY']:.0f}")
    page3.evaluate("document.activeElement && document.activeElement.blur()")
    page3.wait_for_timeout(1000)
    q3 = page3.locator('.q-item[data-code="KR104"]')
    check(q3.locator(".ai-box.ok").count() == 1 and "늦게 도착한 첨삭" in q3.inner_text(), "C2: blur 뒤 AI 첨삭 결과 표시")
    check("중 · 0.5점" in q3.locator(".grade-badge").inner_text(), "C2: AI 첨삭 '중 · 0.5점' 뱃지")
    check(q3.locator("#essay-KR104").input_value() == full3, "C2: AI 첨삭 후에도 타이핑한 답안 유지")
    dismiss_poca(page3)
    clear_toast(page3)
    shot(page3, f"{TAG_PREFIX}_360x800_C02_KR104_ai_grade_while_typing.png")
    check(len(errs3) == 0, f"C: 콘솔·페이지 오류 0건 — {errs3[:3]}")
    ctx3.close()

    # ═════════════ E) 포카 바인더 내부 스크롤: progresssync:applied 에도 맨 위로 튀지 않는다 ═════════════
    ctx4 = make_ctx(b)
    page4 = ctx4.new_page()
    errs4 = []
    page4.on("pageerror", lambda e: errs4.append("pageerror: " + str(e)))
    page4.on("console", lambda m: errs4.append("console: " + m.text) if m.type == "error" else None)
    page4.route("https://api.github.com/**", api_stub)
    goto_korean(page4, URL)
    page4.locator("#app .study-progress-row .poca-head-btn").click()
    page4.wait_for_timeout(300)
    check(page4.locator("#poca-root .modal.poca-binder").count() == 1, "E: 포카 바인더 모달 열림")
    page4.evaluate("""() => {
      const m = document.querySelector('#poca-root .modal.poca-binder');
      window.__binderMark = m;
      window.__binderScroll = 0;
      m.scrollTop = 420;
      window.__binderScroll = m.scrollTop;
    }""")
    page4.wait_for_timeout(120)
    sc0 = page4.evaluate("document.querySelector('#poca-root .modal.poca-binder').scrollTop")
    check(sc0 > 200, f"E: 바인더를 아래로 스크롤 (scrollTop={sc0:.0f} > 200)")
    # 다른 탭 공부 타이머 틱(storage) + progresssync:applied(시간·vocab·별표·영수증·포카)를 반복 발사
    for keys in (["study_lab_time_v1"], ["omr_vocab_v1"], ["hamboka.list.stars"], ["study_lab_reward_receipt_v1"], ["study_lab_poca_v1"]):
        fire_applied(page4, keys)
        page4.wait_for_timeout(80)
    fire_storage(page4, "study_lab_time_v1", json.dumps({"v": 1, "total_seconds": 300, "bucket_seconds": 300, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 3}))
    page4.wait_for_timeout(200)
    e1 = page4.evaluate("""() => { const m = document.querySelector('#poca-root .modal.poca-binder'); return { scrollTop: m ? m.scrollTop : -1, sameNode: m === window.__binderMark, open: !!m }; }""")
    check(e1["open"] is True, "E: progresssync:applied 뒤에도 바인더 열림 유지")
    check(e1["scrollTop"] == sc0, f"E: 시간·vocab·별표·영수증 동기화 반영에 바인더 scrollTop 유지 — {sc0:.0f} → {e1['scrollTop']:.0f}")
    check(e1["sameNode"] is True, "E: 변화가 없으면 바인더 DOM 을 다시 만들지 않음 (노드 동일)")

    # 포카 데이터가 실제로 바뀐 경우(다른 기기에서 조각 획득) → 다시 그려도 scrollTop 유지
    page4.evaluate("""() => {
      const k = 'study_lab_poca_v1';
      const st = JSON.parse(localStorage.getItem(k) || '{}');
      st.v = 1; st.pieces = Object.assign({ hueningkai: 1 }, st.pieces || {});
      st.awardedQuestions = Object.assign({ KR101: {} }, st.awardedQuestions || {});
      st.history = (st.history || []).concat([{ q: 'KR101', card: 'hueningkai', at: Date.now() }]);
      localStorage.setItem(k, JSON.stringify(st));
    }""")
    fire_applied(page4, ["study_lab_poca_v1"])
    page4.wait_for_timeout(250)
    e2 = page4.evaluate("""() => { const m = document.querySelector('#poca-root .modal.poca-binder'); return { scrollTop: m ? m.scrollTop : -1, sameNode: m === window.__binderMark, text: m ? m.innerText.slice(0, 200) : '' }; }""")
    check(e2["sameNode"] is False, "E: 포카 데이터가 바뀌면 바인더를 새로 그림")
    check(e2["scrollTop"] == sc0, f"E: 다시 그려도 바인더 scrollTop 유지 — {sc0:.0f} → {e2['scrollTop']:.0f}")
    check(e2["scrollTop"] > 200, f"E: 바인더가 맨 위(0)로 튀지 않음 (scrollTop={e2['scrollTop']:.0f})")
    shot(page4, f"{TAG_PREFIX}_360x800_E01_poca_binder_scroll_after_sync.png")
    # 바인더 안에서 한 번 더 아래로 스크롤 → 5초 타이머 틱처럼 반복 applied → 그대로
    page4.evaluate("document.querySelector('#poca-root .modal.poca-binder').scrollTop = 700")
    page4.wait_for_timeout(100)
    sc1 = page4.evaluate("document.querySelector('#poca-root .modal.poca-binder').scrollTop")
    for _ in range(3):
        fire_storage(page4, "study_lab_time_v1", json.dumps({"v": 1, "total_seconds": 305, "bucket_seconds": 305, "reset_seq": 0, "spent_seq": 0, "last_active": 1, "updated_at": 4}))
        fire_applied(page4, ["study_lab_time_v1"])
        page4.wait_for_timeout(120)
    sc2 = page4.evaluate("document.querySelector('#poca-root .modal.poca-binder').scrollTop")
    check(sc2 == sc1 and sc2 > 200, f"E: 반복 타이머 동기화에도 바인더 스크롤 유지 — {sc1:.0f} → {sc2:.0f}")
    # 닫기 동작·holdScroll 정리
    page4.locator('#poca-root .poca-x').first.click()
    page4.wait_for_timeout(250)
    check(page4.locator("#poca-root .modal-overlay").count() == 0, "E: 바인더 닫기 동작")
    check(page4.evaluate("document.documentElement.classList.contains('modal-scroll-hold')") is False, "E: 바인더 닫으면 modal-scroll-hold 해제")
    check(len(errs4) == 0, f"E: 콘솔·페이지 오류 0건 — {errs4[:3]}")
    ctx4.close()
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
