#!/usr/bin/env python3
"""study-lab 🩹 포카 교환 '여분 부족' 깜빡임(동기화 dup 되살아남) + 교환 시스템 감사 QA (360×800)

검증 범위:
 - 원인 재현 방지: 교환으로 dup 가 4개 줄어든 뒤 GitHub 동기화(poll→push→applyMerged→progresssync:applied)가
   돌아도 옛 dup 최댓값이 되살아나 '여분 부족'→'지금 1회 교환 가능'으로 되돌아가지 않는다.
   (상태유지 GitHub API 스텁 + 토큰: 실제 sync-data 무수정)
 - MutationObserver 로 교환 중 모든 중간 텍스트/disabled 변화를 기록 → '여분 부족' 깜빡임 0회 증명
 - dupSeq 병합: 교환 차감(−4) 저장 · 다른 기기의 옛 dup(seq 0) 되살아남 차단 · 다른 기기 새 적립(+1) 유지
 - 연속 교환(dup 12 → 8 → 4 → 0): 창 유지 · 결과 배너 · 0회 도달 시 버튼 10개 비활성 유지 · 늦게 오는 동기화에도 불변
 - progresssync:applied(다른 키) · Poca.reload() 가 교환 창 DOM 을 불필요하게 다시 그리지 않는다(노드 동일)
 - 기존 보존: exchangestay(exResultHTML·모두 교환 안내·is-locked) · modalclear(--modal-bottom-clear 124px) ·
   imefix(captureLayerScroll) · hypbonus(rewardCounts 영어) · bucketfix(sync.js mergeTime 최댓값)
 - 캐시 버스터: poca.js=20261221-rollbackrev · style.css=20261221-stricttimer · sync.js=20261221-stricttimer
 - 360px 가로 넘침 0 · 콘솔/페이지 오류 0 · 스크린샷 저장

실행(로컬):  QA_OUT=/workspace/downloads/study-lab-exchangeflicker-qa python3 qa/qa_exchangeflicker_360.py
실행(라이브): LIVE_URL=https://junhojay0102.github.io/study-lab/ QA_OUT=/workspace/downloads/study-lab-exchangeflicker-qa python3 qa/qa_exchangeflicker_360.py
"""
import http.server, threading, functools, os, json, sys, base64, copy
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-exchangeflicker-shots")
os.makedirs(OUT, exist_ok=True)
PORT = int(os.environ.get("QA_PORT") or 8795)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
LIVE_URL = os.environ.get("LIVE_URL") or ""
W, H = 360, 800
TAG = os.environ.get("QA_TAG") or ("live" if LIVE_URL else "local")

CARDS = ["beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai",
         "s2_beomgyu", "s2_taehyun", "s2_soobin", "s2_yeonjun", "s2_hueningkai"]


def make_seed(pieces, dup, awarded=None):
    P = {c: 0 for c in CARDS}; D = {c: 0 for c in CARDS}
    P.update(pieces); D.update(dup)
    return {"v": 2, "pieces": P, "dup": D, "special": {}, "awardedQuestions": awarded or {},
            "completedCount": 0, "history": []}


# dup 7 — 실제 sync-data 사고 당시 형태(범규 3, s2_범규 2, s2_태현 2) · 1회 교환 가능
SEED7 = make_seed({"soobin": 4, "taehyun": 4}, {"beomgyu": 3, "s2_beomgyu": 2, "s2_taehyun": 2})
# dup 12 — 3회 교환 가능 · s2_soobin 3/4 → 첫 교환에 4/4 완성
SEED12 = make_seed({"s2_soobin": 3}, {"beomgyu": 6, "taehyun": 6})


def doc_from_poca(poca):
    return {"v": 1, "updated_at": "", "poca": copy.deepcopy(poca), "time": {},
            "study_lab": {"science": {}, "korean": {}, "updated_at": {"science": 0, "korean": 0}},
            "vocab": {}, "listStars": {}, "reward": None}


REMOTE = {"sha": 1, "doc": doc_from_poca(SEED7)}
PUTS = []


def set_remote(poca):
    REMOTE["sha"] += 1
    REMOTE["doc"] = doc_from_poca(poca)


def api_stub(route):
    req = route.request
    cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
    if req.method == "OPTIONS":
        route.fulfill(status=204, headers=cors); return
    if req.method == "GET":
        body = {"sha": "qa-" + str(REMOTE["sha"]), "encoding": "base64",
                "content": base64.b64encode(json.dumps(REMOTE["doc"]).encode()).decode()}
        route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(body)); return
    if req.method == "PUT":
        data = json.loads(req.post_data or "{}")
        doc = json.loads(base64.b64decode(data["content"]).decode())
        REMOTE["sha"] += 1
        REMOTE["doc"] = doc
        PUTS.append(doc["poca"])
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


OBS_JS = """() => {
  window.__log = [];
  let lastKey = null;
  const snap = (why) => {
    const times = document.querySelector('.poca-ex-times');
    const gos = Array.from(document.querySelectorAll('.poca-ex-go')).map(e => e.textContent.trim());
    const rows = Array.from(document.querySelectorAll('.poca-ex-row'));
    const dis = rows.filter(b => b.disabled).length;
    const dup = document.querySelector('.poca-ex-dup');
    const empty = document.querySelector('.poca-ex-empty');
    const rec = {
      t: Math.round(performance.now()), why,
      times: times ? times.textContent.trim() : null,
      dup: dup ? dup.textContent.trim() : null,
      disabled: dis, rows: rows.length,
      goYes: gos.filter(g => g === '교환').length,
      goNo: gos.filter(g => g === '여분 부족').length,
      empty: empty ? empty.textContent.trim().slice(0, 26) : null
    };
    const key = JSON.stringify([rec.times, rec.dup, rec.disabled, rec.goYes, rec.goNo, rec.empty]);
    if (key === lastKey) return;
    lastKey = key;
    window.__log.push(rec);
  };
  snap('init');
  window.__mo && window.__mo.disconnect();
  window.__mo = new MutationObserver(() => snap('mut'));
  window.__mo.observe(document.getElementById('poca-root'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class'] });
}"""


def dump_timeline(page, label):
    log = page.evaluate("window.__log || []")
    print(f"-- timeline {label} --")
    for e in log:
        print("  ", e["t"], e["why"], "|", e["times"], "|", e["dup"], "| dis", e["disabled"], "| 교환", e["goYes"], "| 여분부족", e["goNo"])
    return log


def flicker_count(log):
    """0회/여분 부족 상태에 도달한 뒤 다시 교환 가능(버튼 활성)으로 되돌아간 횟수"""
    reached_zero = False
    flips = 0
    for e in log:
        zero = (e["times"] and "교환 가능 0회" in e["times"]) or (e["goNo"] or 0) > 0
        if zero: reached_zero = True
        elif reached_zero and ((e["goYes"] or 0) > 0 or (e["disabled"] == 0 and e["times"] and "교환 가능" in e["times"])):
            flips += 1
    return flips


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
    page.add_init_script("localStorage.setItem('omr.v1.pat', 'qa-token');")

    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(1200)
    page.evaluate("(s) => { localStorage.setItem('study_lab_poca_v1', JSON.stringify(s)); }", SEED7)
    set_remote(SEED7)
    page.evaluate("window.Poca.reload && window.Poca.reload()")

    # ── 0) 캐시 버스터 · 배포 코드 확인 ──
    srcs = page.evaluate("Array.from(document.scripts).map(s => s.getAttribute('src') || '')")
    hrefs = page.evaluate("Array.from(document.querySelectorAll('link[rel=\\\"stylesheet\\\"]')).map(l => l.getAttribute('href') || '')")
    check("poca.js?v=20261221-rollbackrev" in srcs, f"index.html: poca.js?v=20261221-rollbackrev — {[s for s in srcs if s.startswith('poca.js')]}")
    check(any("style.css?v=20261221-stricttimer" in h for h in hrefs), f"index.html: style.css?v=20261221-exchangestay2 — {hrefs}")
    check("sync.js?v=20261221-stricttimer" in srcs, f"index.html: sync.js?v=20261221-resetsync — {[s for s in srcs if s.startswith('sync.js')]}")
    for s in ("study-korean.js?v=20261220-kr2", "gemini.js?v=20261220-kr2", "app.js?v=20261220-kr2", "study.js?v=20261221-stricttimer"):
        check(any(x.endswith(s) for x in srcs), f"index.html: {s} 유지")
    poca_js = page.evaluate("fetch(document.querySelector('script[src^=\\\"poca.js\\\"]').src).then(r => r.text())")
    sync_js = page.evaluate("fetch(document.querySelector('script[src^=\\\"sync.js\\\"]').src).then(r => r.text())")
    css = page.evaluate("fetch(document.querySelector('link[rel=\\\"stylesheet\\\"]').href).then(r => r.text())")
    check("bumpDupSeq" in poca_js and "dupSeq" in poca_js, "배포 poca.js: dupSeq 변경 번호(적립·교환·업그레이드) 적용")
    check("raw === memRaw" in poca_js, "배포 poca.js: Poca.reload() 변경 없으면 재렌더 생략 가드")
    check("exResultHTML" in poca_js and "여분 중복을 모두 교환했어요" in poca_js and "is-locked" in poca_js, "배포 poca.js: exchangestay 유지(exResultHTML·모두 교환 안내·is-locked)")
    check("captureLayerScroll" in poca_js and "restoreLayerScroll" in poca_js, "배포 poca.js: imefix 스크롤 보존 유지")
    check("/^(ENG_(STREAK|RETRO)_\\d+|HYP_100_)/" in poca_js and "영어 보너스" not in poca_js, "배포 poca.js: hypbonus rewardCounts 영어 집계 유지")
    check("sa > sb" in sync_js and "out.dupSeq[id]" in sync_js and "Math.max(A.dup[id] || 0, B.dup[id] || 0)" in sync_js, "배포 sync.js: mergePoca dupSeq 높은 쪽 채택 · 같으면 최댓값")
    check("Math.max(A.bucket_seconds, B.bucket_seconds)" in sync_js, "배포 sync.js: bucketfix(같은 reset_seq bucket 최댓값) 유지")
    check("--modal-bottom-clear" in css and "--modal-bottom-clear: calc(124px + env(safe-area-inset-bottom))" in css, "배포 style.css: modalclear 124px 유지")

    # ── 1) dup 7 → 연준 교환 → 동기화가 와도 '여분 부족' 유지(깜빡임 0회) ──
    page.evaluate("window.Poca.reload()")
    page.wait_for_timeout(200)
    page.evaluate("window.Poca.openBinder()")
    page.wait_for_selector(".poca-binder")
    page.wait_for_timeout(150)
    check(page.locator(".poca-exchange-panel.ready").count() == 1 and "여분 중복 7개 보유" in page.inner_text(".poca-exchange-panel"), "바인더 교환 패널: 여분 중복 7개 보유")
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(180)
    check("여분 중복 7개" in page.inner_text(".poca-ex-top") and "지금 1회 교환 가능" in page.inner_text(".poca-ex-top"), "교환 창 초기: 여분 7개 · 지금 1회 교환 가능")
    no_overflow(page, "교환 창(열림)")
    shot(page, "01-exchange-open-dup7-360.png")
    page.evaluate(OBS_JS)
    page.locator('.poca-ex-row[data-c="yeonjun"]').click()
    page.wait_for_timeout(4800)   # poll 1s + debounce 1.5s + GET/PUT + applyMerged 여유
    log7 = dump_timeline(page, "dup7 → 연준 교환 후 4.8초")
    states = [(e["times"], e["disabled"], e["goYes"], e["goNo"]) for e in log7]
    check(len(states) >= 2 and states[0][0].find("지금 1회 교환 가능") >= 0, "관찰: 초기 상태 '지금 1회 교환 가능' 기록")
    check(any(s[0] and "교환 가능 0회" in s[0] and s[1] == 10 and s[3] == 10 for s in states), "교환 직후: 교환 가능 0회 · 버튼 10개 모두 여분 부족/disabled")
    check(flicker_count(log7) == 0, f"'여분 부족' 깜빡임 0회 — 0회 도달 뒤 교환 가능으로 되돌아간 전환 {flicker_count(log7)}회")
    check(all((s[1] == 10 and s[3] == 10) for s in states[1:]), "동기화(1초 폴링·1.5초 디바운스 PUT)가 끝날 때까지 0회·비활성 유지")
    st = page.evaluate("window.Poca.getState()")
    total_dup = sum(st["dup"].values())
    check(total_dup == 3 and st["dup"]["beomgyu"] == 0 and st["dup"]["s2_beomgyu"] == 1 and st["dup"]["s2_taehyun"] == 2, f"로컬 저장: dup 7→3 (범규 0 · s2_범규 1 · s2_태현 2) — {st['dup']}")
    check(st.get("dupSeq", {}).get("beomgyu") == 1 and st.get("dupSeq", {}).get("s2_beomgyu") == 1, f"로컬 dupSeq: 차감된 카드 번호 +1 — {st.get('dupSeq')}")
    check(len(PUTS) >= 1, f"GitHub 스텁 PUT {len(PUTS)}회 (동기화 실제 동작)")
    rp = REMOTE["doc"]["poca"]
    check(sum(rp["dup"].values()) == 3 and rp["dup"]["beomgyu"] == 0 and rp["dup"]["s2_beomgyu"] == 1, f"스텁 원격 저장: dup 3 유지(옛 7 되살아남 없음) — {rp['dup']}")
    check(rp["pieces"]["yeonjun"] == 1 and rp["dupSeq"]["beomgyu"] == 1, "스텁 원격 저장: 연준 1/4 · dupSeq 반영")
    check(page.locator(".poca-ex-row[disabled]").count() == 10 and "여분 중복을 모두 교환했어요" in page.inner_text(".poca-ex-empty"), "최종 DOM: 버튼 10개 비활성 + 모두 교환 안내")
    no_overflow(page, "교환 창(0회·동기화 후)")
    shot(page, "02-exchange-after-sync-stays-0-360.png")

    # 0회 비활성 버튼 클릭(JS) → 상태 불변
    page.evaluate("document.querySelector('.poca-ex-row[data-c=\\\"soobin\\\"]').click()")
    page.wait_for_timeout(150)
    st2 = page.evaluate("window.Poca.getState()")
    check(st2["pieces"] == st["pieces"] and st2["dup"] == st["dup"], "0회 상태 버튼 클릭 → 상태 불변")

    # progresssync:applied(다른 키) · Poca.reload() → 교환 창 DOM 노드 동일(불필요 재렌더 차단)
    page.evaluate("""() => {
      const m = document.querySelector('.modal.poca-exchange');
      window.__sameNode = m;
      window.__marker = 'keep';
      window.dispatchEvent(new CustomEvent('progresssync:applied', { detail: { keys: ['study_lab_time_v1'] } }));
      window.Poca.reload();
    }""")
    page.wait_for_timeout(120)
    same = page.evaluate("window.__sameNode === document.querySelector('.modal.poca-exchange') && window.__sameNode.__marker !== 'x'")
    check(same, "progresssync:applied(공부 시간 키) · Poca.reload() → 교환 창 DOM 노드 그대로(재렌더 없음)")
    page.evaluate("window.__sameNode = null")

    # 닫기 → 바인더 flash
    page.locator(".poca-exchange .poca-close-btn").click(timeout=3000)
    page.wait_for_timeout(200)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "교환 창 '닫기' → 바인더 복귀")
    bh = page.inner_text(".poca-binder")
    check("중복 4조각 교환 완료 → 연준 S1 조각 1/4" in bh and page.locator(".poca-flash").count() == 1, "바인더: 마지막 교환 flash · 여분 3개 잠김 패널")
    check(page.locator(".poca-exchange-panel.locked").count() == 1 and "여분 중복 3/4" in page.inner_text(".poca-exchange-panel"), "바인더 교환 패널: 여분 중복 3/4 잠김")
    shot(page, "03-binder-after-exchange-360.png")

    # ── 2) dup 12 연속 3회 교환 + 늦게 도착하는 동기화에도 0회 유지 ──
    PUTS.clear()
    page.evaluate("(s) => { localStorage.setItem('study_lab_poca_v1', JSON.stringify(s)); window.Poca.reload(); }", SEED12)
    set_remote(SEED12)
    page.wait_for_timeout(150)
    page.evaluate("window.Poca.openBinder()")
    page.wait_for_timeout(120)
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(150)
    xh = page.inner_text(".poca-ex-top")
    check("여분 중복 12개" in xh and "지금 3회 교환 가능" in xh, "dup 12: 여분 12개 · 지금 3회 교환 가능")
    page.evaluate(OBS_JS)
    page.locator('.poca-ex-row[data-c="s2_soobin"]').click()
    page.wait_for_timeout(220)
    check("여분 중복 8개" in page.inner_text(".poca-ex-top") and "지금 2회 교환 가능" in page.inner_text(".poca-ex-top"), "1회: 여분 8개 · 지금 2회 교환 가능 · 창 유지")
    check("🎊 방금 교환 — 포카 완성!" in page.inner_text(".poca-ex-result"), "1회 결과 배너: 🎊 수빈 S2 완성")
    page.locator('.poca-ex-row[data-c="beomgyu"]').click()
    page.wait_for_timeout(220)
    check("여분 중복 4개" in page.inner_text(".poca-ex-top") and "지금 1회 교환 가능" in page.inner_text(".poca-ex-top"), "2회: 여분 4개 · 지금 1회 교환 가능")
    page.locator('.poca-ex-row[data-c="taehyun"]').click()
    page.wait_for_timeout(4200)   # 3회 직후 동기화(PUT)까지 기다림
    xh = page.inner_text(".poca-ex-top")
    check("여분 중복 0개" in xh and "교환 가능 0회" in xh, "3회: 여분 0개 · 교환 가능 0회")
    check(page.locator(".poca-ex-empty").count() == 1 and "여분 중복을 모두 교환했어요" in page.inner_text(".poca-ex-empty"), "0회 안내 유지")
    check(page.locator(".poca-ex-row[disabled]").count() == 10 and page.locator(".modal.poca-exchange").count() == 1, "0회: 창 유지 · 버튼 10개 비활성")
    log12 = dump_timeline(page, "dup12 연속 3회 교환 + 동기화")
    check(flicker_count(log12) == 0, f"연속 교환 중 '여분 부족' 깜빡임 0회 (되돌아간 전환 {flicker_count(log12)}회)")
    dups_seq = [int(e["dup"].replace("여분 중복 ", "").replace("개", "")) for e in log12 if e["dup"]]
    # dup 변화가 큰 쪽으로 되돌아가는(증가) 일이 없는지 — 12 → 8 → 4 → 0 단조
    check(all(dups_seq[i] >= dups_seq[i + 1] for i in range(len(dups_seq) - 1)) and dups_seq[0] == 12 and dups_seq[-1] == 0, f"여분 중복 수 단조 감소 12→0 (증가·되살아남 0회) — {dups_seq}")
    st12 = page.evaluate("window.Poca.getState()")
    check(sum(st12["dup"].values()) == 0 and st12["pieces"]["s2_soobin"] == 4 and st12["pieces"]["beomgyu"] == 1 and st12["pieces"]["taehyun"] == 1, "로컬 최종: dup 0 · 수빈 S2 4/4 · 범규 1/4 · 태현 1/4")
    check(st12["dupSeq"]["beomgyu"] == 2 and st12["dupSeq"]["taehyun"] == 2, f"로컬 dupSeq: 범규 2 · 태현 2 — {st12['dupSeq']}")
    rp = REMOTE["doc"]["poca"]
    check(sum(rp["dup"].values()) == 0 and rp["pieces"]["s2_soobin"] == 4 and rp["dupSeq"]["beomgyu"] == 2, f"스텁 원격 최종: dup 0 · 조각 반영 · dupSeq — {rp['dupSeq']}")
    shot(page, "04-three-exchanges-synced-0-360.png")

    # ── 3) 다른 기기 병합: 옛 큰 dup(seq 0)은 되살아나지 않고, 새 적립(seq 높음)은 유지 ──
    set_remote(SEED12)   # 옛 기기가 보낸 seq 없는 큰 dup 12
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(500)
    st3 = page.evaluate("window.Poca.getState()")
    check(sum(st3["dup"].values()) == 0, f"옛 기기 데이터(dup 12·dupSeq 없음) pull → 여전히 dup 0 (되살아남 0) — total {sum(st3['dup'].values())}")
    check("교환 가능 0회" in page.inner_text(".poca-ex-top") and page.locator(".poca-ex-row[disabled]").count() == 10, "pull 뒤에도 교환 창 0회·비활성 유지")
    # 다른 기기가 새로 적립한 +4 (seq 4) → 최신 작은 dup 가 지우지 않고 반영
    awarded = copy.deepcopy(SEED12)
    awarded["pieces"] = {"soobin": 4, "taehyun": 4, "s2_soobin": 4, "beomgyu": 1, "taehyun_keep": 0}
    awarded = copy.deepcopy(st12)
    awarded["dup"]["s2_yeonjun"] = 4
    awarded["dupSeq"]["s2_yeonjun"] = 4
    awarded["pieces"]["s2_yeonjun"] = 0
    set_remote(awarded)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(600)
    st4 = page.evaluate("window.Poca.getState()")
    check(st4["dup"]["s2_yeonjun"] == 4 and sum(st4["dup"].values()) == 4, f"다른 기기 새 적립(+4, dupSeq 4) pull → 유지 (total {sum(st4['dup'].values())})")
    top = page.inner_text(".poca-ex-top")
    check("지금 1회 교환 가능" in top and page.locator(".poca-ex-row[disabled]").count() == 0, "새 적립 반영: 교환 창이 '지금 1회 교환 가능'으로 살아남(버튼 활성)")
    shot(page, "05-remote-new-award-applied-360.png")

    # ── 3.5) 롤백 세대 rev: 부푼 옛 기기 데이터(rev 없음)가 정리본(rev 1)을 덮지 않는다 ──
    stale = make_seed({"soobin": 4, "hueningkai": 4}, {"soobin": 3, "hueningkai": 2})
    stale["history"] = [{"code": "KR101", "card": "soobin", "at": 1}, {"code": "KR102", "card": "hueningkai", "at": 2}, {"type": "exchange", "card": "hueningkai", "at": 3}]
    stale["awardedQuestions"] = {"KR101": {"card": "soobin", "at": 1}, "KR102": {"card": "hueningkai", "at": 2}}
    fixed = make_seed({"soobin": 2, "hueningkai": 3}, {"hueningkai": 0})
    fixed["rev"] = 1
    fixed["dupSeq"] = {"soobin": 2, "hueningkai": 0}
    fixed["history"] = [{"code": "KR102", "card": "hueningkai", "at": 2}, {"code": "KR101", "card": "soobin", "at": 1}]
    fixed["awardedQuestions"] = {"KR101": {"card": "soobin", "at": 1}, "KR102": {"card": "hueningkai", "at": 2}}
    set_remote(fixed)
    page.evaluate("(s) => { localStorage.setItem('study_lab_poca_v1', JSON.stringify(s)); window.Poca.reload(); }", stale)
    page.wait_for_timeout(150)
    page.evaluate("window.ProgressSync.pull()")
    page.wait_for_timeout(600)
    st5 = page.evaluate("window.Poca.getState()")
    check(st5.get("rev") == 1 and st5["pieces"]["soobin"] == 2 and st5["pieces"]["hueningkai"] == 3, f"rev 1 정리본이 부푼 옛 기기 조각(soobin 4·hueningkai 4)을 정리 (soobin {st5['pieces']['soobin']} · hueningkai {st5['pieces']['hueningkai']})")
    check(st5["dup"]["soobin"] == 0 and st5["dup"]["hueningkai"] == 0 and st5["dupSeq"]["soobin"] == 2, f"rev 1 정리본 dup·dupSeq 채택 (dup soobin {st5['dup']['soobin']})")
    check(len(st5["history"]) == 2 and any(h.get("type") == "exchange" for h in st5["history"]) is False, f"rev 1 history만 유지(무자격 exchange 제거) — {len(st5['history'])}건")
    check(st5["awardedQuestions"].get("KR101") is not None and st5["awardedQuestions"].get("KR102") is not None, "awardedQuestions 합집합 유지")
    check(page.evaluate("window.Poca.getState().rev") == 1 and sum(page.evaluate("window.Poca.getState()").get("dup", {}).values()) == 0, "reload 후에도 rev 1 · dup 0 유지")

    # ── 4) 닫기 회귀: × · backdrop (dup 4 시드) ──
    page.locator(".poca-exchange .poca-x").click()
    page.wait_for_timeout(180)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "× 클릭 → 교환 창 닫힘 · 바인더 복귀")
    page.evaluate("(s) => { localStorage.setItem('study_lab_poca_v1', JSON.stringify(s)); window.Poca.reload(); }",
                  make_seed({"s2_soobin": 1}, {"beomgyu": 4}))
    set_remote(make_seed({"s2_soobin": 1}, {"beomgyu": 4}))
    page.wait_for_timeout(150)
    page.evaluate("window.Poca.openBinder()")
    page.wait_for_timeout(120)
    page.locator(".poca-exchange-panel.ready").scroll_into_view_if_needed()
    page.locator(".poca-exchange-panel.ready").click()
    page.wait_for_selector(".modal.poca-exchange")
    page.wait_for_timeout(150)
    page.locator('.poca-ex-row[data-c="yeonjun"]').click()
    page.wait_for_timeout(180)
    check("교환 가능 0회" in page.inner_text(".poca-ex-top") and page.locator(".poca-ex-row[disabled]").count() == 10, "dup 4 시드: 1회로 0회 → 비활성 + 모두 교환 안내")
    page.mouse.click(4, 4)
    page.wait_for_timeout(180)
    check(page.locator(".modal.poca-exchange").count() == 0 and page.locator(".poca-binder").count() == 1, "바깥(backdrop) 클릭 → 교환 창 닫힘 · 바인더 복귀")
    no_overflow(page, "바인더 최종")

    check(len(errs) == 0, f"콘솔/페이지 오류 0건 — {errs[:3]}")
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
