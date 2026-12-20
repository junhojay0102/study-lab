#!/usr/bin/env python3
"""📖 함보카 암기 리스트 별표(hamboka.list.stars) 두 기기 동기화 QA
 - 로컬 정적 서버(부모 repos 폴더) + GitHub API(sync-data progress.json Contents API) 모의
 - 두 개의 독립 브라우저 컨텍스트(기기 A · 기기 B, 각자 localStorage + 토큰)
 - 시나리오: 별표 추가 → push → B pull 병합 → B 해제(tombstone) → push → A pull 병합
              → A resetProgress → 양쪽 기기 부활 없음 → 초기화 후 새 별표는 동기화
 - 포카(study_lab_poca_v1)·공부 시간(study_lab_time_v1)·보상 영수증(reward_receipt)·국어/과학 무손상
 - JS 콘솔/페이지 오류 0 · 404 0 · 임시 데이터는 모의 원격에만 존재(배포 파일은 읽기 전용)
실행: python3 qa/qa_stars_sync.py
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import threading
import time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPOS = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.abspath(os.path.join(REPOS, "..", "downloads", "qa-stars-sync"))
os.makedirs(OUT, exist_ok=True)
PORT = 8124
BASE = f"http://localhost:{PORT}"
GITHUB_BASE = "https://junhojay0102.github.io"
API_PROGRESS_URL = "https://api.github.com/repos/junhojay0102/study-lab/contents/data/progress.json"
TOKEN = "test-token-not-real-stars"

results = []


def check(name, cond, extra=""):
    ok = bool(cond)
    results.append((name, ok, extra))
    print(("  ✓ " if ok else "  ✗ ") + name + ((" — " + str(extra)) if (extra and not ok) else ""))
    return ok


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=REPOS)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


def b64(s):
    return base64.b64encode(s.encode("utf-8")).decode("ascii")


def seed_doc():
    """기존 progress.json 필드(포카·시간·국어/과학·함보카 FSRS·보상 영수증)를 채운 모의 원격 문서."""
    return {
        "v": 1,
        "updated_at": "2026-12-19T08:00:00.000Z",
        "poca": {
            "v": 2,
            "pieces": {"beomgyu": 2, "taehyun": 1},
            "dup": {"beomgyu": 1},
            "special": {},
            "awardedQuestions": {"SC101": {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": 1000}},
            "completedCount": 0,
            "history": [{"type": "award", "code": "SC101", "card": "beomgyu", "season": "s1", "at": 1000}],
        },
        "time": {"v": 1, "total_seconds": 900, "bucket_seconds": 300, "reset_seq": 0, "spent_seq": 0, "last_active": 5000, "updated_at": 5000},
        "study_lab": {
            "science": {"answers": {"SC101": 2}, "hints": {"SC102": True}, "explains": {}},
            "korean": {"choice": {"KR101": 1}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {}},
            "updated_at": {"science": 4000, "korean": 4000},
        },
        "vocab": {
            "v": 1,
            "examDate": "2026-12-21",
            "selected": ["day23"],
            "cards": {
                "d23-01": {"state": 1, "S": 0.4072, "D": 7.2102, "reps": 1, "lapses": 0, "last": 1797665199725, "due": 1797665799725}
            },
            "customSets": [],
            "poca": {"streak": 1},
            "pref": {"quizDir": "en2ko", "clozeInput": "mc", "caseInsensitive": True, "typo": False, "flashShowEx": False},
            "stats": {"answered": 5, "correct": 3},
            "resetAt": 0,
            "updatedAt": 4000,
        },
        "reward": {
            "v": 1,
            "seq": 1,
            "receipt": {"payload": {"v": 1, "typ": "reward-receipt", "seq": 1, "receipt_id": "rcpt_qa_stars", "total_study_seconds": 674}, "signature": "qa-signature-not-real"},
            "verified": False,
            "verified_at": 0,
            "fingerprint": "fp-qa",
            "error": "",
        },
    }


def attach_error_collectors(page):
    errs = {"console": [], "pageerror": [], "bad": []}
    page.on("console", lambda m: errs["console"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs["pageerror"].append(str(e)))
    page.on("response", lambda r: errs["bad"].append(f"{r.status} {r.url}") if r.status >= 400 else None)
    return errs


def parse_stars(page):
    return page.evaluate("() => { try { return JSON.parse(localStorage.getItem('hamboka.list.stars') || 'null'); } catch (e) { return null; } }")


def active_star_ids(page):
    """로컬 hamboka.list.stars 에서 resetAt 이후의 v=1 만 (vocab.js ListStore.load 와 같은 규칙)."""
    return page.evaluate("""() => {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem('hamboka.list.stars') || 'null'); } catch (e) { raw = null; }
      if (!raw || typeof raw !== 'object') return [];
      const resetAt = Math.max(0, Math.floor(Number(raw.resetAt) || 0));
      const ids = [];
      if (raw.marks && typeof raw.marks === 'object') {
        Object.keys(raw.marks).forEach(function (id) {
          const m = raw.marks[id];
          if (m && m.v === 1 && !(resetAt > 0 && !(m.t > resetAt))) ids.push(id);
        });
      } else if (raw.ids && typeof raw.ids === 'object') {
        Object.keys(raw.ids).forEach(function (id) { if (raw.ids[id]) ids.push(id); });
      }
      return ids.sort();
    }""")


def wait_for(fn, timeout=12, step=150, page=None):
    """page 를 넘기면 Playwright wait_for_timeout 으로 이벤트 루프(모의 route)를 계속 펌프한다."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            if fn():
                return True
        except Exception:
            pass
        if page is not None:
            page.wait_for_timeout(step)
        else:
            time.sleep(step / 1000)
    return False


def open_device(browser, state, errs_out):
    ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")

    def api_handler(route, request):
        url = request.url
        method = request.method
        cors = {
            "access-control-allow-origin": "*",
            "access-control-allow-headers": "*",
            "access-control-allow-methods": "GET,PUT,OPTIONS",
        }
        if method == "OPTIONS":
            route.fulfill(status=204, headers=cors, body="")
            return
        if "/contents/data/progress.json" in url and method == "GET":
            state["gets"] += 1
            state["get_urls"].append(url)
            body = {"sha": state["sha"], "content": b64(json.dumps(state["doc"]))}
            route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps(body))
            return
        if "/contents/data/progress.json" in url and method == "PUT":
            state["put_count"] += 1
            data = json.loads(request.post_data or "{}")
            state["put_branches"].append(data.get("branch"))
            if data.get("sha") != state["sha"]:
                route.fulfill(status=409, content_type="application/json", headers=cors, body=json.dumps({"message": "sha mismatch"}))
                return
            doc = json.loads(base64.b64decode(data["content"]).decode("utf-8"))
            state["puts"].append({"sha": data.get("sha"), "doc": doc, "by": state.get("actor", "?")})
            state["doc"] = doc
            state["sha"] = f"sha{len(state['puts']) + 1}"
            route.fulfill(status=200, content_type="application/json", headers=cors, body=json.dumps({"content": {"sha": state["sha"]}}))
            return
        if "/repos/junhojay0102/study-lab" in url:
            route.fulfill(status=200, content_type="application/json", headers=cors,
                          body=json.dumps({"name": "study-lab", "permissions": {"push": True, "pull": True}}))
            return
        route.fulfill(status=404, content_type="application/json", headers=cors, body=json.dumps({"message": "not mocked"}))

    ctx.route("https://api.github.com/**", api_handler)
    ctx.add_init_script("try { localStorage.setItem('omr.v1.pat', '" + TOKEN + "'); } catch (e) {}")
    page = ctx.new_page()
    errs = attach_error_collectors(page)
    errs_out.append(errs)
    resp = page.goto(BASE + "/english/vocab.html", wait_until="networkidle")
    page.wait_for_function("() => window.VocabCore && document.querySelector('#view') && document.querySelector('#view').textContent.length > 60", timeout=10000)
    return ctx, page, resp


def goto_list(page):
    page.evaluate("() => { const b = document.querySelector('button[data-act=\"tab\"][data-tab=\"list\"]'); if (b) b.click(); }")
    page.wait_for_selector(".lv-star", timeout=8000)


def click_star(page, card_id):
    page.evaluate("(id) => { const b = document.querySelector('.lv-star[data-id=\"' + id + '\"]'); if (b) b.click(); }", card_id)
    page.wait_for_timeout(120)


def star_on(page, card_id):
    return page.evaluate("""(id) => {
      const b = document.querySelector('.lv-star[data-id="' + id + '"]');
      return !!(b && b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true');
    }""", card_id)


def local_preserved(page):
    """포카·공부 시간·보상 영수증·국어/과학 로컬 키의 핵심 값(별표 조작/초기화로 변하면 안 됨)."""
    return page.evaluate("""() => {
      const j = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
      const poca = j('study_lab_poca_v1');
      const time = j('study_lab_time_v1');
      const reward = j('study_lab_reward_receipt_v1');
      const sci = j('study_lab_study_science_v1');
      const kor = j('study_lab_study_korean_v1');
      return {
        pocaBeomgyu: poca && poca.pieces ? poca.pieces.beomgyu : null,
        pocaTaehyun: poca && poca.pieces ? poca.pieces.taehyun : null,
        pocaDupBeomgyu: poca && poca.dup ? poca.dup.beomgyu : null,
        timeTotal: time ? time.total_seconds : null,
        rewardSeq: reward ? reward.seq : null,
        rewardSig: reward && reward.receipt ? reward.receipt.signature : null,
        sciSC101: sci && sci.answers ? sci.answers.SC101 : null,
        korKR101: kor && kor.choice ? kor.choice.KR101 : null,
      };
    }""")


PRESERVED = {
    "pocaBeomgyu": 2, "pocaTaehyun": 1, "pocaDupBeomgyu": 1, "timeTotal": 900,
    "rewardSeq": 1, "rewardSig": "qa-signature-not-real", "sciSC101": 2, "korKR101": 1,
}


def main():
    srv = serve()
    exe = os.environ.get("CHROME_PATH") or "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
    deps = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
    env = dict(os.environ)
    if os.path.isdir(deps):
        env["LD_LIBRARY_PATH"] = deps + ":" + env.get("LD_LIBRARY_PATH", "")
    launch_kw = {"args": ["--no-sandbox"], "env": env}
    if os.path.isfile(exe):
        launch_kw["executable_path"] = exe
    state = {"doc": seed_doc(), "sha": "sha0", "puts": [], "gets": 0, "put_count": 0, "put_branches": [], "get_urls": [], "actor": "?"}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kw)
            run_checks(browser, state)
            browser.close()
    finally:
        srv.shutdown()

    ok = sum(1 for _, k, _ in results if k)
    print(f"\n{ok}/{len(results)} checks passed")
    if ok != len(results):
        raise SystemExit(1)


def sha256_of(path):
    import hashlib
    if not os.path.isfile(path):
        return None
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def run_checks(browser, state):
    all_errs = []
    progress_file = os.path.join(REPOS, "study-lab", "data", "progress.json")
    state["progress_hash_before"] = sha256_of(progress_file)

    # ── 기기 A: 첫 로드(공개 pull) ──
    state["actor"] = "A"
    ctxA, pageA, respA = open_device(browser, state, all_errs)
    check("device A: /english/vocab.html HTTP 200", respA and respA.status == 200, respA and respA.status)
    check("A pull: 초기 원격에 listStars 없음 → 별표 키 생성 안 함(불필요 쓰기 없음)",
          pageA.evaluate("() => localStorage.getItem('hamboka.list.stars')") is None)
    check("A pull: 기존 포카·시간·보상 병합 완료", wait_for(lambda: (local_preserved(pageA) == PRESERVED), 6, page=pageA), local_preserved(pageA))

    # ── 1) A 별표 추가(2개) → push ──
    goto_list(pageA)
    oA = pageA.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
    check("A 암기 리스트 화면 360px 가로 넘침 없음(새 동기화 안내 문구 포함)", oA["sw"] <= oA["iw"], oA)
    check("A 리스트 안내 문구에 기기 간 동기화 표기", "동기화" in pageA.locator(".lv-hint").inner_text(), pageA.locator(".lv-hint").inner_text())
    click_star(pageA, "d23-01")
    click_star(pageA, "d23-02")
    ok_push = wait_for(lambda: len(state["puts"]) >= 1 and set(
        k for k, v in (state["doc"].get("listStars", {}).get("marks") or {}).items() if v.get("v") == 1) == {"d23-01", "d23-02"}, 14, page=pageA)
    check("A 별표 추가(d23-01·d23-02) → 자동 push → 원격 listStars 반영", ok_push,
          state["doc"].get("listStars"))
    doc_after_add = state["doc"]
    check("push 문서에 listStars.marks = {v:1, t>0} tombstone 형식",
          all(set(m.keys()) == {"v", "t"} and m["v"] == 1 and m["t"] > 0 for m in (doc_after_add.get("listStars", {}).get("marks") or {}).values()),
          doc_after_add.get("listStars"))
    check("별표 push 는 기존 포카·시간·보상·국어/과학·함보카 FSRS 무손상",
          doc_after_add["poca"]["pieces"]["beomgyu"] == 2 and doc_after_add["poca"]["pieces"]["taehyun"] == 1 and
          doc_after_add["poca"]["dup"]["beomgyu"] == 1 and
          doc_after_add["time"]["total_seconds"] == 900 and doc_after_add["time"]["reset_seq"] == 0 and
          doc_after_add["reward"]["seq"] == 1 and doc_after_add["reward"]["receipt"]["signature"] == "qa-signature-not-real" and
          doc_after_add["study_lab"]["science"]["answers"]["SC101"] == 2 and
          doc_after_add["study_lab"]["korean"]["choice"]["KR101"] == 1 and
          doc_after_add["vocab"]["examDate"] == "2026-12-21" and doc_after_add["vocab"]["selected"] == ["day23"] and
          "d23-01" in doc_after_add["vocab"]["cards"] and
          doc_after_add["vocab"]["stats"]["answered"] == 5 and
          not doc_after_add["vocab"].get("resetAt"),
          {"poca": doc_after_add["poca"], "time": doc_after_add["time"], "vocab": {k: doc_after_add["vocab"].get(k) for k in ["examDate", "selected", "stats", "resetAt"]}})
    check("A 로컬 별표 활성 = d23-01·d23-02", active_star_ids(pageA) == ["d23-01", "d23-02"], active_star_ids(pageA))
    check("A 별표 조작 후에도 포카·시간·보상 로컬 값 무변", local_preserved(pageA) == PRESERVED, local_preserved(pageA))
    check("A UI 별표 ★ 표시", star_on(pageA, "d23-01") and star_on(pageA, "d23-02"))

    # ── 기기 B: pull 병합 ──
    state["actor"] = "B"
    ctxB, pageB, respB = open_device(browser, state, all_errs)
    check("device B: 독립 localStorage 컨텍스트 로드 HTTP 200", respB and respB.status == 200, respB and respB.status)
    ok_b = wait_for(lambda: active_star_ids(pageB) == ["d23-01", "d23-02"], 8, page=pageB)
    check("B pull 병합: 원격 별표 d23-01·d23-02 를 B 로컬로 수신", ok_b, active_star_ids(pageB))
    goto_list(pageB)
    check("B UI 별표 ★ 표시", star_on(pageB, "d23-01") and star_on(pageB, "d23-02"))
    check("B pull 병합: 포카·시간·보상·국어/과학·FSRS 도 동일하게 수신", local_preserved(pageB) == PRESERVED and
          pageB.evaluate("() => JSON.parse(localStorage.getItem('omr_vocab_v1')||'{}').examDate") == "2026-12-21", local_preserved(pageB))

    # ── 2) B 별표 해제(d23-01) → push ──
    click_star(pageB, "d23-01")
    ok_un = wait_for(lambda: (state["doc"].get("listStars", {}).get("marks") or {}).get("d23-01", {}).get("v") == 0 and
                     (state["doc"].get("listStars", {}).get("marks") or {}).get("d23-02", {}).get("v") == 1, 14, page=pageB)
    check("B 별표 해제(d23-01) → tombstone {v:0,t} push · d23-02 는 유지", ok_un, state["doc"].get("listStars"))
    marks_un = state["doc"]["listStars"]["marks"]
    check("해제 tombstone t > 추가 t (최신 해제가 우선)", marks_un["d23-01"]["t"] > marks_un["d23-02"]["t"] > 0, marks_un)
    check("B 로컬 활성 별표 = d23-02", active_star_ids(pageB) == ["d23-02"], active_star_ids(pageB))

    # ── 3) A pull 병합 → 해제 반영 ──
    pageA.reload(wait_until="networkidle")
    pageA.wait_for_function("() => window.VocabCore && document.querySelector('#view') && document.querySelector('#view').textContent.length > 60", timeout=10000)
    ok_a = wait_for(lambda: active_star_ids(pageA) == ["d23-02"], 8, page=pageA)
    check("A reload pull 병합: 해제된 d23-01 제거 · d23-02 유지", ok_a, parse_stars(pageA))
    goto_list(pageA)
    check("A UI: d23-01 ☆ · d23-02 ★", (not star_on(pageA, "d23-01")) and star_on(pageA, "d23-02"))
    m_after_a = state["doc"].get("listStars", {}).get("marks", {})
    check("A pull 후 원격 별표는 그대로(d23-01 tombstone v:0 · d23-02 v:1) — 추월 push 없음",
          m_after_a.get("d23-01", {}).get("v") == 0 and m_after_a.get("d23-02", {}).get("v") == 1, m_after_a)
    check("병합 후에도 A 보존 데이터 무변", local_preserved(pageA) == PRESERVED, local_preserved(pageA))

    # ── 4) A resetProgress → 양쪽 기기 별표 비움 · 부활 없음 ──
    pageA.on("dialog", lambda d: d.accept())
    pageA.evaluate("() => { const b = document.querySelector('button[data-act=\"tab\"][data-tab=\"home\"]'); if (b) b.click(); }")
    pageA.wait_for_selector('button[data-act="resetProgress"]', timeout=8000)
    pageA.evaluate("() => { const b = document.querySelector('button[data-act=\"resetProgress\"]'); if (b) b.click(); }")
    ok_reset = wait_for(lambda: state["doc"]["vocab"].get("resetAt", 0) > 0 and
                        state["doc"].get("listStars", {}).get("resetAt", 0) == state["doc"]["vocab"].get("resetAt", 0) and
                        len([1 for m in (state["doc"].get("listStars", {}).get("marks") or {}).values() if m.get("v") == 1 and m.get("t", 0) > state["doc"]["listStars"].get("resetAt", 0)]) == 0, 14, page=pageA)
    check("A resetProgress → push: vocab.resetAt == listStars.resetAt > 0 · 별표 0개", ok_reset,
          {"vocab.resetAt": state["doc"]["vocab"].get("resetAt"), "listStars": state["doc"].get("listStars")})
    reset_at = state["doc"]["vocab"].get("resetAt", 0)
    check("reset 후 원격 listStars: 리셋 이전 별표·해제 tombstone 모두 정리(marks {})",
          state["doc"].get("listStars", {}).get("marks") == {}, state["doc"].get("listStars"))
    check("reset 후 원격 vocab: 카드 비움·초기화 tombstone 유지(기존 동작)",
          state["doc"]["vocab"].get("cards") == {} and state["doc"]["vocab"].get("resetAt", 0) > 0)
    check("reset 후에도 원격 포카·시간·보상·국어/과학 무변(바인더는 그대로)",
          state["doc"]["poca"]["pieces"]["beomgyu"] == 2 and state["doc"]["poca"]["pieces"]["taehyun"] == 1 and
          state["doc"]["time"]["total_seconds"] == 900 and state["doc"]["reward"]["seq"] == 1 and
          state["doc"]["reward"]["receipt"]["signature"] == "qa-signature-not-real" and
          state["doc"]["study_lab"]["science"]["answers"]["SC101"] == 2 and
          state["doc"]["study_lab"]["korean"]["choice"]["KR101"] == 1)
    check("A 로컬: 별표 비움 · 포카/시간/보상/국어·과학 유지",
          active_star_ids(pageA) == [] and local_preserved(pageA) == PRESERVED, {"stars": parse_stars(pageA), "kept": local_preserved(pageA)})
    check("A 로컬 omr_vocab_v1 은 resetAt>0 · cards {}", pageA.evaluate("() => { const v = JSON.parse(localStorage.getItem('omr_vocab_v1')||'{}'); return v.resetAt > 0 && Object.keys(v.cards||{}).length === 0; }"))

    # B 는 리셋 이전 별표(d23-02 등)를 아직 들고 있음 → reload pull 시 부활하지 않아야 함
    pageB.reload(wait_until="networkidle")
    pageB.wait_for_function("() => window.VocabCore && document.querySelector('#view') && document.querySelector('#view').textContent.length > 60", timeout=10000)
    ok_b2 = wait_for(lambda: active_star_ids(pageB) == [], 8, page=pageB)
    check("B reload pull: 리셋 이전 별표(d23-02) 삭제 · 부활 없음", ok_b2, parse_stars(pageB))
    goto_list(pageB)
    check("B UI 별표 모두 ☆", (not star_on(pageB, "d23-01")) and (not star_on(pageB, "d23-02")))
    pageB.wait_for_timeout(2500)  # B 가 혹시라도 옛 별표를 다시 push 하지 않는지 잠시 지켜봄
    check("B pull: 원격에 별표 부활 없음(listStars.resetAt 유지·활성 0)",
          (state["doc"].get("listStars", {}).get("resetAt", 0) == reset_at) and
          len([1 for m in (state["doc"].get("listStars", {}).get("marks") or {}).values() if m.get("v") == 1]) == 0,
          state["doc"].get("listStars"))
    check("B 보존 데이터(포카·시간·보상) 무변", local_preserved(pageB) == PRESERVED, local_preserved(pageB))
    check("B 로컬 omr_vocab_v1 도 리셋 상태(resetAt>0 · cards {})", pageB.evaluate("() => { const v = JSON.parse(localStorage.getItem('omr_vocab_v1')||'{}'); return v.resetAt > 0 && Object.keys(v.cards||{}).length === 0; }"))

    # ── 5) 초기화 이후 새 별표는 다시 정상 동기화 ──
    pageA.evaluate("() => { const b = document.querySelector('button[data-act=\"tab\"][data-tab=\"list\"]'); if (b) b.click(); }")
    pageA.wait_for_selector(".lv-star", timeout=8000)
    click_star(pageA, "d23-03")
    ok_new = wait_for(lambda: set(k for k, v in (state["doc"].get("listStars", {}).get("marks") or {}).items() if v.get("v") == 1) == {"d23-03"}, 14, page=pageA)
    new_mark = (state["doc"].get("listStars", {}).get("marks") or {}).get("d23-03", {})
    check("초기화 후 새 별표(d23-03) push · t > resetAt", ok_new and new_mark.get("t", 0) > reset_at,
          {"mark": new_mark, "resetAt": reset_at})
    check("원격 별표 활성 = d23-03 뿐(d23-01·d23-02 부활 없음)",
          set(k for k, v in state["doc"]["listStars"]["marks"].items() if v.get("v") == 1) == {"d23-03"} and
          "d23-02" not in state["doc"]["listStars"]["marks"] and "d23-01" not in state["doc"]["listStars"]["marks"],
          state["doc"]["listStars"]["marks"])
    pageB.reload(wait_until="networkidle")
    pageB.wait_for_function("() => window.VocabCore && document.querySelector('#view') && document.querySelector('#view').textContent.length > 60", timeout=10000)
    ok_b3 = wait_for(lambda: active_star_ids(pageB) == ["d23-03"], 8, page=pageB)
    check("B reload pull: 초기화 후 새 별표 d23-03 수신", ok_b3, parse_stars(pageB))
    goto_list(pageB)
    check("B UI: d23-03 ★ · d23-01·d23-02 ☆", star_on(pageB, "d23-03") and not star_on(pageB, "d23-01") and not star_on(pageB, "d23-02"))

    # ── 6) 최종 원격 문서 무결성 ──
    state["progress_hash_after"] = sha256_of(progress_file)
    final = state["doc"]
    check("최종 원격: 포카·시간·보상·국어/과학 기존 값 그대로",
          final["poca"]["pieces"]["beomgyu"] == 2 and final["poca"]["pieces"]["taehyun"] == 1 and
          final["poca"]["dup"]["beomgyu"] == 1 and
          final["time"]["total_seconds"] == 900 and final["time"]["reset_seq"] == 0 and
          final["reward"]["seq"] == 1 and final["reward"]["receipt"]["payload"]["receipt_id"] == "rcpt_qa_stars" and
          final["reward"]["receipt"]["signature"] == "qa-signature-not-real" and
          final["study_lab"]["science"]["answers"]["SC101"] == 2 and
          final["study_lab"]["korean"]["choice"]["KR101"] == 1)
    check("최종 원격: 스키마 키 유지(v·updated_at·poca·time·study_lab·vocab·listStars)",
          all(k in final for k in ["v", "updated_at", "poca", "time", "study_lab", "vocab", "listStars"]), list(final.keys()))
    check("최종 원격: 토큰/테스트 문자열 미노출", TOKEN not in json.dumps(final))
    check("GET 은 모두 sync-data 브랜치 대상(Contents API)", state["get_urls"] and all("ref=sync-data" in u for u in state["get_urls"]), state["get_urls"][:3])
    check("PUT 은 모두 sync-data 브랜치 대상", state["put_branches"] and all(b == "sync-data" for b in state["put_branches"]), state["put_branches"])
    check("원격 push 횟수 4회 이상(추가·해제·초기화·초기화 후 추가)", len(state["puts"]) >= 4, len(state["puts"]))
    check("초기화 전후로 별표 외 원격 데이터 변동 없음(poca·time·reward·study_lab 내용 동일)",
          final["poca"]["history"][0]["code"] == "SC101" and
          final["poca"]["awardedQuestions"]["SC101"]["member"] == "beomgyu" and
          final["study_lab"]["science"]["hints"]["SC102"] is True)
    check("임시 별표 테스트 데이터는 모의 원격에만 존재(저장소 progress.json 파일 해시 무변경)", state["progress_hash_before"] == state["progress_hash_after"], [state["progress_hash_before"], state["progress_hash_after"]])

    # ── 7) 오류 0건 ──
    console_errs = [e for errs in all_errs for e in errs["console"] if "409" not in e and "Failed to load resource" not in e]
    page_errs = [e for errs in all_errs for e in errs["pageerror"]]
    bad = [b for errs in all_errs for b in errs["bad"]]
    check("JS console error 0", not [e for errs in all_errs for e in errs["console"]], [e for errs in all_errs for e in errs["console"]])
    check("pageerror 0", not page_errs, page_errs)
    check("HTTP 4xx/5xx 응답 0", not [b for b in bad if "mock" not in b], bad)
    # 스크린샷(디버그용)
    try:
        pageA.screenshot(path=os.path.join(OUT, "deviceA_list_after.png"))
        pageB.screenshot(path=os.path.join(OUT, "deviceB_list_after.png"))
    except Exception:
        pass

    ctxA.close()
    ctxB.close()


if __name__ == "__main__":
    main()
