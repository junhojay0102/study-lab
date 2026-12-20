#!/usr/bin/env python3
"""study-lab 🩹 모든 모달·팝업 하단 여백 QA — 학습지원.apk 5탭 오버레이 위로 맨 아래 버튼이 완전히 보이는지.

대상(360×800 · 390×844): .poca-award · .poca-zoom · openConfirm · .poca-binder · .poca-exchange ·
.ask-modal · .psync-modal(진척도 동기화 설정) · .toast
- 학습지원.apk 하단 5탭 오버레이 시뮬레이션: TAB_BAR_DP=56 · TAB_AREA_DP=74 · 가운데 해설 원 54dp.
  (오버레이는 pointer-events 를 살려 두어, 버튼이 그 밑에 깔리면 elementFromPoint·실제 클릭이 막히게 한다.)
- 모든 모달의 맨 아래 버튼: bottom <= innerH - 74 (탭 영역 위) · top >= 0 · elementFromPoint 가 버튼 · 실제 클릭 성공.
- 카드 전체가 오버레이 위: card.bottom <= innerH - 74 · card.top >= 0 · 오버레이/문서 가로 넘침 0 · 콘솔 오류 0.
- api.github.com 은 QA 스텁으로 고정(속도제한 403 콘솔 오류 방지).
실행: QA_OUT=/workspace/downloads/study-lab-modalclear-qa python3 qa/qa_modal_clear_360.py  (로컬 http 서버)
      LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=... python3 qa/qa_modal_clear_360.py  (배포 라이브)
"""
import http.server, threading, functools, os, json, sys, base64, time
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-modalclear-shots")
PORT = int(os.environ.get("QA_PORT") or 8791)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
os.makedirs(OUT, exist_ok=True)
TAG_PREFIX = os.environ.get("QA_TAG") or "local"

TAB_BAR_DP = 56
TAB_AREA_DP = 74
TAB_CIRCLE_DP = 54
TAB_CIRCLE_BOTTOM_DP = 12
UA_IN_APP = ("Mozilla/5.0 (Linux; Android 14; SM-A960N) AppleWebKit/537.36 (KHTML, like Gecko) "
             "Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 StudySupport/1.5.1")

OVERLAY_CSS = f"""
#simTabArea {{ position: fixed; left: 0; right: 0; bottom: 0; height: {TAB_AREA_DP}px; z-index: 99999;
  pointer-events: auto; font-family: 'Noto Sans KR', sans-serif; }}
#simTabArea .bar {{ position: absolute; left: 0; right: 0; bottom: 0; height: {TAB_BAR_DP}px;
  background: linear-gradient(180deg, #222b47, #131a2e); border-radius: 20px 20px 0 0;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, .25); }}
#simTabArea .lbl {{ position: absolute; bottom: 14px; transform: translateX(-50%); color: #8f9bb5;
  font: 800 11px 'Noto Sans KR', sans-serif; white-space: nowrap; }}
#simTabArea .lbl.active {{ color: #ffffff; }}
#simTabArea .lbl.active::after {{ content: ''; position: absolute; left: 50%; top: -7px; transform: translateX(-50%);
  width: 28px; height: 3px; border-radius: 2px; background: #6f8cfa; }}
#simTabArea .circle {{ position: absolute; left: 50%; bottom: {TAB_CIRCLE_BOTTOM_DP}px; transform: translateX(-50%);
  width: {TAB_CIRCLE_DP}px; height: {TAB_CIRCLE_DP}px; border-radius: 50%; background: #5551c2;
  border: 2px solid #cfcaff; color: #fff; font: 900 12px 'Noto Sans KR', sans-serif;
  display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0, 0, 0, .3); }}
"""
OVERLAY_JS = """() => {
  const d = document.createElement('div');
  d.id = 'simTabArea';
  d.setAttribute('aria-hidden', 'true');
  const labels = ['C15', 'OMR', '', '영어', '국어·과학'];
  labels.forEach((t, i) => {
    if (i === 2) return;
    const s = document.createElement('span');
    s.className = 'lbl' + (i === 4 ? ' active' : '');
    s.style.left = ((i + 0.5) * 20) + '%';
    s.textContent = t;
    d.appendChild(s);
  });
  const bar = document.createElement('div'); bar.className = 'bar'; d.appendChild(bar);
  const c = document.createElement('div'); c.className = 'circle'; c.textContent = '해설'; d.appendChild(c);
  document.body.appendChild(d);
}"""

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

def start_server():
    handler = functools.partial(QuietHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def shot(page, name):
    path = os.path.join(OUT, name)
    page.screenshot(path=path)
    return path

MEASURE_JS = """(sel) => {
  const card = document.querySelector(sel);
  if (!card) return null;
  const ov = card.closest('.modal-overlay') || card.closest('.psync-modal') || null;
  const r = (el) => { const b = el.getBoundingClientRect(); return {top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height}; };
  const hit = (el) => {
    const b = el.getBoundingClientRect();
    const x = Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2));
    const y = Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2));
    const at = document.elementFromPoint(x, y);
    return { hit: !!at && (at === el || el.contains(at) || (at.closest && at.closest('button') === el)), at: at ? (at.tagName + '.' + (at.className || '')) : null };
  };
  const btns = Array.from(card.querySelectorAll('button, a.btn, .btn')).filter((el) => {
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }).map((el) => {
    const b = r(el); const h = hit(el);
    return { text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 26), cls: el.className || '',
             top: b.top, bottom: b.bottom, left: b.left, right: b.right, hit: h.hit, at: h.at };
  });
  // 맨 아래(시각적으로 가장 낮은) 버튼 = 카드 안에서 bottom 이 가장 큰 버튼
  let lowest = null;
  btns.forEach((b) => { if (!lowest || b.bottom > lowest.bottom) lowest = b; });
  return {
    innerH: innerHeight, innerW: innerWidth,
    card: r(card),
    btns: btns,
    lowest: lowest,
    ov: ov ? { scrollTop: ov.scrollTop, scrollHeight: ov.scrollHeight, clientHeight: ov.clientHeight,
               overflowY: getComputedStyle(ov).overflowY, padBottom: parseFloat(getComputedStyle(ov).paddingBottom) } : null,
    cardScroll: { scrollTop: card.scrollTop, scrollHeight: card.scrollHeight, clientHeight: card.clientHeight },
    docH: document.documentElement.scrollHeight, docW: document.documentElement.scrollWidth,
    overlayTop: innerHeight - 74
  };
}"""

def assert_modal(page, tag, sel, label, shot_name, require_all_btns=True):
    st = page.evaluate(MEASURE_JS, sel)
    if not st:
        check(False, f"[{tag}] {label}: '{sel}' 없음")
        return None
    H = st["innerH"]; limit = H - TAB_AREA_DP
    c = st["card"]
    check(c["top"] >= 0, f"[{tag}] {label}: 카드 위가 화면 안 (top={c['top']:.0f})")
    check(c["bottom"] <= limit + 0.5, f"[{tag}] {label}: 카드 전체가 5탭 오버레이(74px) 위 (bottom={c['bottom']:.0f} <= {limit:.0f}, 여유 {limit-c['bottom']:.0f}px)")
    check(c["left"] >= -0.5 and c["right"] <= st["innerW"] + 0.5, f"[{tag}] {label}: 카드 가로 화면 안 (left={c['left']:.0f}, right={c['right']:.0f})")
    if st["ov"]:
        ov = st["ov"]
        check(ov["scrollHeight"] <= ov["clientHeight"] + 1, f"[{tag}] {label}: 오버레이 자체 스크롤 없음(카드가 max-height 안에 쏙) ({ov['scrollHeight']} <= {ov['clientHeight']})")
        check(ov["padBottom"] >= 124 - 0.5, f"[{tag}] {label}: 오버레이 padding-bottom={ov['padBottom']:.0f}px (>=124px)")
    btns = st["btns"]
    lowest = st["lowest"]
    if require_all_btns:
        if lowest is None:
            check(False, f"[{tag}] {label}: 버튼이 없음")
        else:
            check(lowest["bottom"] <= limit + 0.5, f"[{tag}] {label}: 맨 아래 버튼 '{lowest['text']}' 이 오버레이 위 (bottom={lowest['bottom']:.0f} <= {limit:.0f}, 여유 {limit-lowest['bottom']:.0f}px)")
            check(lowest["top"] >= 0, f"[{tag}] {label}: 맨 아래 버튼 '{lowest['text']}' 위가 화면 안 (top={lowest['top']:.0f})")
            check(lowest["hit"], f"[{tag}] {label}: 맨 아래 버튼 '{lowest['text']}' 터치 지점이 버튼 (elementFromPoint={lowest['at']})")
        bad = [b for b in btns if b["bottom"] > limit + 0.5]
        check(len(bad) == 0, f"[{tag}] {label}: 보이는 버튼 {len(btns)}개 모두 오버레이 위" + (f" — 가린 버튼: {[(b['text'], round(b['bottom'])) for b in bad]}" if bad else ""))
    shot(page, shot_name)
    return st

def run_viewport(browser, w, h):
    tag = f"{w}x{h}"
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale="ko-KR", user_agent=UA_IN_APP)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    page.route("https://api.github.com/**", lambda route: route.fulfill(
        status=200, content_type="application/json",
        headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"},
        body=json.dumps({"sha": "qa-stub", "encoding": "base64", "content": base64.b64encode(b'{"v":1}').decode()})))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(500)
    # 학습지원.apk UA → html.psync-in-app 확인 + 5탭 오버레이 시뮬레이션
    in_app = page.evaluate("document.documentElement.classList.contains('psync-in-app')")
    check(in_app, f"[{tag}] StudySupport UA → html.psync-in-app 적용")
    page.add_style_tag(content=OVERLAY_CSS)
    page.evaluate(OVERLAY_JS)
    page.wait_for_timeout(150)
    shot(page, f"{TAG_PREFIX}_{tag}_00_home_overlay.png")

    # ── 1) .poca-binder ──
    page.locator(".poca-entry").click()
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(250)
    st = assert_modal(page, tag, ".modal.poca-binder", "포카 바인더(열림)", f"{TAG_PREFIX}_{tag}_01_binder_top.png", require_all_btns=False)
    # 맨 위 헤더 노출
    hd = page.evaluate("""() => { const m = document.querySelector('.poca-binder'); const h3 = m.querySelector('.poca-head h3').getBoundingClientRect(); return {top: h3.top, bottom: h3.bottom, h: innerHeight}; }""")
    check(hd["top"] >= 0 and hd["bottom"] <= hd["h"], f"[{tag}] 포카 바인더: 헤더 제목 화면 안 (top={hd['top']:.0f})")
    # 맨 아래까지 내부 스크롤 → 닫기 버튼
    page.evaluate("document.querySelector('.poca-binder').scrollTo(0, 999999)")
    page.wait_for_timeout(200)
    assert_modal(page, tag, ".modal.poca-binder", "포카 바인더(맨 아래)", f"{TAG_PREFIX}_{tag}_02_binder_bottom.png")
    # 실제 클릭으로 닫기(오버레이가 가리면 Playwright 가 실패)
    page.locator('.poca-binder .poca-close-btn').click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".poca-binder").count() == 0, f"[{tag}] 포카 바인더: 맨 아래 '닫기' 버튼 실제 클릭으로 닫힘")

    # ── 2) .poca-zoom ──
    page.evaluate("() => window.Poca.openZoom(window.Poca.CARDS[0].id)")
    page.wait_for_selector(".poca-zoom")
    page.wait_for_timeout(250)
    assert_modal(page, tag, ".modal.poca-zoom", "포카 확대", f"{TAG_PREFIX}_{tag}_03_poca_zoom.png")
    page.locator('.poca-zoom .btn[data-poca-action="close"]').click(timeout=3000)
    page.wait_for_timeout(200)
    # 닫으면 바인더로 복귀 → 닫기
    page.evaluate("() => window.Poca.closeLayer()")
    page.wait_for_timeout(150)

    # ── 3) .poca-award (새 포카 조각! — 신고 스크린샷) ──
    page.evaluate("""() => { const res = window.Poca.award('QA_AWARD_1', {rand: 0.5, seasonRand: 0.1}); window.Poca.showAward(res); }""")
    page.wait_for_selector(".poca-award")
    page.wait_for_timeout(350)
    assert_modal(page, tag, ".modal.poca-award", "새 포카 조각 팝업", f"{TAG_PREFIX}_{tag}_04_poca_award.png")
    # 팝업 안 모든 버튼(도감 보기·계속 풀기) 개별 확인
    aw = page.evaluate("""() => { const m = document.querySelector('.poca-award'); return Array.from(m.querySelectorAll('button')).map((el) => { const b = el.getBoundingClientRect(); return {t: el.textContent.trim().slice(0, 20), bottom: b.bottom, top: b.top}; }); }""")
    check(all(b["bottom"] <= h - TAB_AREA_DP + 0.5 for b in aw), f"[{tag}] 새 포카 조각 팝업: 모든 버튼 {[(b['t'], round(b['bottom'])) for b in aw]} 이 오버레이 위 (한계 {h - TAB_AREA_DP})")
    page.locator('.poca-award .btn[data-poca-action="close"]').click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".poca-award").count() == 0, f"[{tag}] 새 포카 조각 팝업: '계속 풀기' 실제 클릭으로 닫힘")
    # 완성 배너·힌트가 붙은 가장 긴 변형(justCompleted)도 탭 바 위인지
    page.evaluate("""() => window.Poca.showAward({ card: 'taehyun', member: 'taehyun', season: 's1', code: 'QA_COMPLETE', completed: true, duplicate: false, progress: 4, special: false })""")
    page.wait_for_selector(".poca-award")
    page.wait_for_timeout(300)
    assert_modal(page, tag, ".modal.poca-award", "포카 완성 팝업(긴 변형)", f"{TAG_PREFIX}_{tag}_04b_poca_award_complete.png")
    page.locator('.poca-award .btn[data-poca-action="close"]').click(timeout=3000)
    page.wait_for_timeout(200)

    # ── 4) .poca-exchange (여분 중복 4개 상태 시드) ──
    page.evaluate("""() => {
      const st = window.Poca.getState();
      st.pieces = {}; st.dup = {}; st.special = {}; st.awardedQuestions = {}; st.history = [];
      window.Poca.CARDS.forEach((c) => { st.pieces[c.id] = 0; st.dup[c.id] = 0; });
      st.pieces[window.Poca.CARDS[1].id] = 4; st.dup[window.Poca.CARDS[1].id] = 4;
      localStorage.setItem('study_lab_poca_v1', JSON.stringify(st));
      window.Poca.reload();
      window.Poca.openExchange();
    }""")
    page.wait_for_selector(".poca-exchange")
    page.wait_for_timeout(250)
    assert_modal(page, tag, ".modal.poca-exchange", "중복 조각 교환(열림)", f"{TAG_PREFIX}_{tag}_05_exchange_top.png", require_all_btns=False)
    page.evaluate("document.querySelector('.poca-exchange').scrollTo(0, 999999)")
    page.wait_for_timeout(200)
    assert_modal(page, tag, ".modal.poca-exchange", "중복 조각 교환(맨 아래)", f"{TAG_PREFIX}_{tag}_06_exchange_bottom.png")
    page.locator('.poca-exchange .poca-close-btn').click(timeout=3000)
    page.wait_for_timeout(200)
    page.evaluate("() => { if (window.Poca.closeLayer) window.Poca.closeLayer(); }")
    page.wait_for_timeout(150)

    # ── 5) openConfirm (키 붙여넣기 교체 확인창) ──
    page.evaluate("() => localStorage.setItem('c15_gemini_key', 'AIzaFAKE_EXISTING_KEY_1234567890')")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(400)
    page.add_style_tag(content=OVERLAY_CSS)
    page.evaluate(OVERLAY_JS)
    page.evaluate("() => { const d = document.getElementById('key-panel'); if (d) d.open = true; const p = document.querySelector('.kp-paste'); if (p) p.open = true; }")
    page.wait_for_timeout(150)
    env_text = page.evaluate("""async () => {
      const env = await window.C15Keys.encryptKeys({ password: 'qa-password-12345', keys: { gemini: 'AIzaFAKE_NEW_KEY_9876543210abcdef' } });
      return window.C15Keys.toJson(env);
    }""")
    page.locator("#keys-paste").fill(env_text)
    page.locator("#keys-paste-pw").fill("qa-password-12345")
    page.locator('[data-action="paste-load"]').click()
    page.wait_for_selector(".modal-overlay .modal:not(.ask-modal):not(.poca-binder):not(.poca-exchange):not(.poca-zoom):not(.poca-award)", timeout=8000)
    page.wait_for_timeout(250)
    assert_modal(page, tag, ".modal", "확인창(openConfirm)", f"{TAG_PREFIX}_{tag}_07_confirm.png")
    page.locator('.modal [data-modal="cancel"]').click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".modal-overlay").count() == 0, f"[{tag}] 확인창: '취소' 실제 클릭으로 닫힘")

    # ── 6) .ask-modal (AI에게 더 물어보기) ──
    page.evaluate("() => window.StudyMode && window.StudyMode.open('science')")
    page.wait_for_timeout(400)
    ask = page.locator('[data-st-action="sci-ask"]').first
    ask.scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    ask.click()
    page.wait_for_selector(".ask-modal", timeout=5000)
    page.wait_for_timeout(250)
    assert_modal(page, tag, ".modal.ask-modal", "AI에게 더 물어보기", f"{TAG_PREFIX}_{tag}_08_ask_modal.png")
    page.locator('.ask-modal [data-st-action="ask-close"]').first.click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".ask-modal").count() == 0, f"[{tag}] AI 질문 모달: '닫기' 실제 클릭으로 닫힘")

    # ── 7) .psync-modal (☁ 진척도 동기화 설정) ──
    # (.psync-chip 은 모달이 아니라 실제 APK 오버레이(웹뷰 바닥 20dp) 기준 36px — 보수적 74px 시뮬 밴드 안에 들어가므로 API 로 연다)
    page.evaluate("() => window.ProgressSync.openModal()")
    page.wait_for_selector(".psync-modal.open", timeout=5000)
    page.wait_for_timeout(250)
    assert_modal(page, tag, ".psync-card", "진척도 동기화 설정", f"{TAG_PREFIX}_{tag}_09_psync_modal.png")
    page.locator('.psync-modal [data-psync="close"]').last.click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".psync-modal.open").count() == 0, f"[{tag}] 동기화 설정 모달: '닫기' 실제 클릭으로 닫힘")

    # ── 8) .toast (하단 알림 — 74px 오버레이 위인지) ──
    page.evaluate("() => window.StudyLab.toast('토스트 위치 확인')")
    page.wait_for_timeout(250)
    tt = page.evaluate("""() => { const t = document.getElementById('toast'); const b = t.getBoundingClientRect(); return {top: b.top, bottom: b.bottom, show: t.classList.contains('show'), text: t.textContent}; }""")
    check(tt["show"] and tt["bottom"] <= h - TAB_AREA_DP + 0.5, f"[{tag}] 토스트: 오버레이 위 (bottom={tt['bottom']:.0f} <= {h - TAB_AREA_DP}, 여유 {h - TAB_AREA_DP - tt['bottom']:.0f}px)")
    shot(page, f"{TAG_PREFIX}_{tag}_10_toast.png")
    page.wait_for_timeout(3000)

    # ── 9) 가로 넘침·콘솔 오류 ──
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= w, f"[{tag}] 가로 넘침 없음 (scrollWidth={sw} <= {w})")
    check(len(errs) == 0, f"[{tag}] 콘솔/페이지 오류 0건" + (f" — {errs[:4]}" if errs else ""))
    ctx.close()

srv = None
if LIVE_URL:
    URL = LIVE_URL
else:
    srv = start_server()
    URL = f"http://127.0.0.1:{PORT}/"

env = dict(os.environ)
if os.path.isdir(DEPS):
    env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
print("URL:", URL, "| OUT:", OUT)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env) if EXE else p.chromium.launch(args=["--no-sandbox"], env=env)
    for w, h in [(360, 800), (390, 844)]:
        run_viewport(b, w, h)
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
