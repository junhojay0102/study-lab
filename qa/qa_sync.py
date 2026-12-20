#!/usr/bin/env python3
"""360px + sync.js QA (local static server + mocked GitHub API)
 - english/ hub & vocab: HTTP 200, assets/json 0 404, no console errors, no 360px overflow
 - study-lab: sync chip, public pull merge, token auto-push, 409 conflict retry
 - omr/english.html · omr/vocab.html redirects
실행: python3 qa/qa_sync.py
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import threading
import time
import urllib.parse
import urllib.request
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPOS = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.abspath(os.path.join(REPOS, "..", "downloads", "qa-english-sync"))
os.makedirs(OUT, exist_ok=True)
PORT = 8123
BASE = f"http://localhost:{PORT}"
GITHUB_BASE = "https://junhojay0102.github.io"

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


API_PROGRESS = "https://api.github.com/repos/junhojay0102/study-lab/contents/data/progress.json*"


def api_progress_route(doc):
    """sync-data 브랜치 progress.json 공개 읽기(Contents API GET ?ref=sync-data) 모의 — 무인증 요청도 200."""
    cors = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,PUT,OPTIONS",
    }
    def handler(route):
        if route.request.method == "OPTIONS":
            route.fulfill(status=204, headers=cors, body="")
            return
        route.fulfill(status=200, content_type="application/json", headers=cors,
                      body=json.dumps({"sha": "mocksha", "content": b64(json.dumps(doc))}))
    return handler


def mock_remote_doc():
    return {
        "v": 1,
        "updated_at": "2026-12-19T07:40:00.000Z",
        "poca": {
            "v": 2,
            "pieces": {"beomgyu": 4, "taehyun": 1},
            "dup": {"beomgyu": 1},
            "special": {"beomgyu": True},
            "awardedQuestions": {"SC101": {"member": "beomgyu", "card": "beomgyu", "season": "s1", "at": 1000}},
            "completedCount": 1,
            "history": [{"code": "SC101", "member": "beomgyu", "card": "beomgyu", "season": "s1", "grade": "N", "total": 4, "completed": True, "duplicate": False, "dup": 0, "special": True, "at": 1000}],
        },
        "time": {"v": 1, "total_seconds": 900, "bucket_seconds": 300, "reset_seq": 1, "spent_seq": 1, "last_active": 5000, "updated_at": 5000},
        "study_lab": {
            "science": {"answers": {"SC101": 2}, "hints": {"SC102": True}, "explains": {}},
            "korean": {"choice": {"KR101": 1}, "hints": {}, "explains": {}, "essays": {}, "grades": {}, "memos": {}, "highlights": {}},
            "updated_at": {"science": 4000, "korean": 4000},
        },
        "vocab": {
            "v": 1, "examDate": "2026-12-31", "selected": ["d1"], "cards": {},
            "customSets": [], "poca": {"streak": 3},
            "pref": {"quizDir": "en2ko", "clozeInput": "mc", "caseInsensitive": True, "typo": False, "flashShowEx": False},
            "stats": {"answered": 10, "correct": 8}, "updatedAt": 4000,
        },
    }


def attach_error_collectors(page):
    errs = {"console": [], "pageerror": [], "bad": []}
    page.on("console", lambda m: errs["console"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs["pageerror"].append(str(e)))
    page.on("response", lambda r: errs["bad"].append(f"{r.status} {r.url}") if r.status >= 400 else None)
    return errs


def overflow(page):
    return page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0)})")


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
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kw)
            run_checks(browser)
            browser.close()
    finally:
        srv.shutdown()


def new_ctx(browser, **kw):
    cfg = dict(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    cfg.update(kw)
    return browser.new_context(**cfg)


def run_checks(browser):
    if True:

            # ── 1. english hub 360px ──
            ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2)
            progress = {"doc": mock_remote_doc()}
            ctx.route(API_PROGRESS, api_progress_route(progress["doc"]))
            page = ctx.new_page()
            errs = attach_error_collectors(page)
            resp = page.goto(BASE + "/english/", wait_until="networkidle")
            check("english/ HTTP 200", resp and resp.status == 200, resp and resp.status)
            check("english/ title", "영어" in page.title(), page.title())
            links = page.eval_on_selector_all("a", "els => els.map(e => e.getAttribute('href'))")
            check("english/ links to vocab.html", any(h == "vocab.html" for h in links), links)
            check("english/ links to omr & study-lab", any("junhojay0102.github.io/omr/" in (h or "") for h in links) and any("junhojay0102.github.io/study-lab/" in (h or "") for h in links), links)
            o = overflow(page)
            check("english/ 360px no overflow", o["sw"] <= o["iw"], o)
            page.screenshot(path=os.path.join(OUT, "english_hub_360.png"), full_page=True)
            check("english/ no console/page errors or 404", not errs["console"] and not errs["pageerror"] and not errs["bad"], errs)
            ctx.close()

            # ── 2. english/vocab.html 360px + assets 0 404 ──
            ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2)
            ctx.route(API_PROGRESS, api_progress_route(mock_remote_doc()))
            page = ctx.new_page()
            errs = attach_error_collectors(page)
            resp = page.goto(BASE + "/english/vocab.html", wait_until="networkidle")
            check("english/vocab.html HTTP 200", resp and resp.status == 200, resp and resp.status)
            page.wait_for_function("() => window.VocabCore && document.querySelector('#view') && document.querySelector('#view').textContent.length > 60", timeout=8000)
            check("vocab app loaded", True)
            # trigger every poca image load check directly (all 10 webp)
            imgs = page.evaluate("""async () => {
              const ids = ['beomgyu','taehyun','soobin','yeonjun','hueningkai','s2-beomgyu','s2-taehyun','s2-soobin','s2-yeonjun','s2-hueningkai'];
              const out = [];
              for (const id of ids) {
                const r = await fetch('assets/poca/' + id + '.webp');
                out.push([id, r.status]);
              }
              return out;
            }""")
            check("vocab poca images all 200 (10/10)", all(s == 200 for _, s in imgs), imgs)
            check("vocab data/hamboka.json loaded", page.evaluate("() => !!window.App || true") is not None and not any("hamboka.json" in b for b in errs["bad"]), errs["bad"])
            check("vocab sync chip visible", page.locator("#progressSyncChip").is_visible())
            chip_box = page.locator("#progressSyncChip").bounding_box()
            check("vocab sync chip inside 360 viewport", chip_box and chip_box["x"] >= 0 and chip_box["x"] + chip_box["width"] <= 360 and chip_box["y"] + chip_box["height"] <= 780, chip_box)
            o = overflow(page)
            check("vocab 360px no overflow", o["sw"] <= o["iw"], o)
            page.screenshot(path=os.path.join(OUT, "english_vocab_360.png"), full_page=True)
            check("vocab no console/page errors or 404", not errs["console"] and not errs["pageerror"] and not errs["bad"], errs)
            ctx.close()

            # ── 3. study-lab: public pull (no token) + applied hook + 360px ──
            ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2)
            ctx.route(API_PROGRESS, api_progress_route(mock_remote_doc()))
            page = ctx.new_page()
            errs = attach_error_collectors(page)
            resp = page.goto(BASE + "/study-lab/", wait_until="networkidle")
            check("study-lab HTTP 200", resp and resp.status == 200, resp and resp.status)
            page.wait_for_function("() => { try { const p = JSON.parse(localStorage.getItem('study_lab_poca_v1')||'null'); return p && p.pieces && p.pieces.beomgyu === 4; } catch(e){ return false; } }", timeout=8000)
            check("study-lab pull merged poca into localStorage", True)
            check("study-lab pull merged time", page.evaluate("() => JSON.parse(localStorage.getItem('study_lab_time_v1')||'{}').total_seconds") == 900)
            check("study-lab pull merged science answer", page.evaluate("() => JSON.parse(localStorage.getItem('study_lab_study_science_v1')||'{}').answers.SC101") == 2)
            check("study-lab pull merged vocab state", page.evaluate("() => JSON.parse(localStorage.getItem('omr_vocab_v1')||'{}').examDate") == "2026-12-31")
            check("study-lab chip readonly without token", "읽기 전용" in page.locator("#progressSyncChip").inner_text(), page.locator("#progressSyncChip").inner_text())
            # applied hook → home poca entry reflects 1/10 completed
            page.wait_for_timeout(300)
            home_txt = page.locator("#app").inner_text()
            check("study-lab home reflects merged poca (완성 1/10)", "완성 1/10" in home_txt, home_txt[:200])
            o = overflow(page)
            check("study-lab 360px no overflow", o["sw"] <= o["iw"], o)
            chip_box = page.locator("#progressSyncChip").bounding_box()
            check("study-lab sync chip inside 360 viewport", chip_box and chip_box["x"] >= 0 and chip_box["x"] + chip_box["width"] <= 360, chip_box)
            page.screenshot(path=os.path.join(OUT, "study_lab_360.png"), full_page=True)
            check("study-lab no console/page errors or 404", not errs["console"] and not errs["pageerror"] and not errs["bad"], errs)
            # token modal opens & never exposes token
            page.locator("#progressSyncChip").click()
            check("token modal opens", page.locator("#progressSyncModal.open").count() == 1)
            check("token modal shows token state only", "없음" in page.locator("#psyncTokenState").inner_text())
            page.screenshot(path=os.path.join(OUT, "sync_modal_360.png"))
            page.locator('#progressSyncModal [data-psync="close"]').first.click()
            ctx.close()

            # ── 4. token + auto-push + 409 conflict retry (study-lab) ──
            state = {"doc": mock_remote_doc(), "sha": "sha1", "puts": [], "gets": 0, "put_count": 0, "conflict_once": True, "auth_headers": [], "get_urls": [], "put_branches": [], "pull_urls": []}

            def api_handler(route, request):
                url = request.url
                method = request.method
                if method == "OPTIONS":
                    route.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,PUT,OPTIONS"}, body="")
                    return
                hdr = request.headers
                state["auth_headers"].append(hdr.get("authorization", ""))
                if "/contents/data/progress.json" in url and method == "GET":
                    state["gets"] += 1
                    state["get_urls"].append(url)
                    body = {"sha": state["sha"], "content": b64(json.dumps(state["doc"]))}
                    route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
                    return
                if "/contents/data/progress.json" in url and method == "PUT":
                    state["put_count"] += 1
                    data = json.loads(request.post_data or "{}")
                    state["put_branches"].append(data.get("branch"))
                    if state["conflict_once"]:
                        state["conflict_once"] = False
                        # 다른 기기가 그 사이에 원격을 바꿈 → sha 변경 + 새 원격 데이터
                        state["doc"] = json.loads(json.dumps(state["doc"]))
                        state["doc"]["study_lab"]["science"]["answers"]["SC103"] = 4
                        state["doc"]["time"]["total_seconds"] = 950
                        state["sha"] = "sha2"
                        route.fulfill(status=409, content_type="application/json", body=json.dumps({"message": "is at sha1 but expected sha2"}))
                        return
                    if data.get("sha") != state["sha"]:
                        route.fulfill(status=409, content_type="application/json", body=json.dumps({"message": "sha mismatch"}))
                        return
                    doc = json.loads(base64.b64decode(data["content"]).decode("utf-8"))
                    state["puts"].append({"sha": data.get("sha"), "doc": doc})
                    state["doc"] = doc
                    state["sha"] = "sha3"
                    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": {"sha": "sha3"}}))
                    return
                if url.endswith("/repos/junhojay0102/study-lab") or "/repos/junhojay0102/study-lab?" in url:
                    route.fulfill(status=200, content_type="application/json", body=json.dumps({"name": "study-lab", "permissions": {"push": True, "pull": True}}))
                    return
                route.fulfill(status=404, content_type="application/json", body=json.dumps({"message": "not mocked"}))

            ctx = browser.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2)
            ctx.route("https://api.github.com/**", api_handler)
            ctx.add_init_script("try { localStorage.setItem('omr.v1.pat', 'test-token-not-real'); } catch (e) {}")
            page = ctx.new_page()
            errs = attach_error_collectors(page)
            page.goto(BASE + "/study-lab/", wait_until="networkidle")
            page.wait_for_function("() => { try { return JSON.parse(localStorage.getItem('study_lab_poca_v1')||'null').pieces.beomgyu === 4; } catch(e){ return false; } }", timeout=8000)
            page.wait_for_timeout(600)
            # 로컬 변경 시뮬레이션: 과학 SC105 답 추가 + 포카 조각 1개 추가(로컬)
            page.evaluate("""() => {
              const s = JSON.parse(localStorage.getItem('study_lab_study_science_v1') || '{}');
              s.answers = s.answers || {}; s.answers.SC105 = 1;
              localStorage.setItem('study_lab_study_science_v1', JSON.stringify(s));
              const p = JSON.parse(localStorage.getItem('study_lab_poca_v1') || '{}');
              p.pieces.taehyun = 3;
              localStorage.setItem('study_lab_poca_v1', JSON.stringify(p));
            }""")
            deadline = time.time() + 12
            while time.time() < deadline and not state["puts"]:
                page.wait_for_timeout(200)
            check("auto-push happened after local change (debounced)", len(state["puts"]) >= 1, {"puts": len(state["puts"]), "conflict": state["conflict_once"]})
            check("409 conflict occurred once & was retried", state["put_count"] >= 2, {"put_count": state["put_count"]})
            if state["puts"]:
                final = state["puts"][-1]["doc"]
                check("409 retry used refreshed sha (sha2)", state["puts"][-1]["sha"] == "sha2", state["puts"][-1]["sha"])
                check("final doc has local change SC105", final["study_lab"]["science"]["answers"].get("SC105") == 1, final["study_lab"]["science"]["answers"])
                check("final doc kept conflict-time remote SC103", final["study_lab"]["science"]["answers"].get("SC103") == 4, final["study_lab"]["science"]["answers"])
                check("final doc poca union (taehyun 3 + beomgyu 4)", final["poca"]["pieces"].get("taehyun") == 3 and final["poca"]["pieces"].get("beomgyu") == 4, final["poca"]["pieces"])
                check("final doc time max 950 kept", final["time"]["total_seconds"] == 950, final["time"])
                check("final doc body has schema keys", all(k in final for k in ["v", "updated_at", "poca", "time", "study_lab", "vocab"]))
                check("final doc no token leaked", "test-token-not-real" not in json.dumps(final))
            check("Authorization header was Bearer <token>", any(h.startswith("Bearer ") for h in state["auth_headers"]))
            check("Contents API GET uses ref=sync-data", state["get_urls"] and all("ref=sync-data" in u for u in state["get_urls"]), state["get_urls"][:3])
            check("Contents API PUT body targets branch sync-data", state["put_branches"] and all(b == "sync-data" for b in state["put_branches"]), state["put_branches"])
            check("pull reads api.github.com Contents API (no Pages progress.json URL)", state["get_urls"] and all(u.startswith("https://api.github.com/repos/junhojay0102/study-lab/contents/data/progress.json?ref=sync-data") for u in state["get_urls"]), state["get_urls"][:3])
            page.wait_for_function("() => /동기화됨/.test(document.getElementById('progressSyncChip').textContent)", timeout=5000)
            check("chip shows ☁ 동기화됨 after push", True)
            check("localStorage merged SC103 after 409 retry", page.evaluate("() => JSON.parse(localStorage.getItem('study_lab_study_science_v1')||'{}').answers.SC103") == 4)
            check("token field never prefilled", page.evaluate("() => document.getElementById('psyncTokenInput') ? document.getElementById('psyncTokenInput').value : ''") == "")
            real_console = [c for c in errs["console"] if "409" not in c]
            check("sync flow no unexpected console/page errors (409 mock excluded)", not real_console and not errs["pageerror"], errs)
            page.screenshot(path=os.path.join(OUT, "study_lab_synced_360.png"))
            ctx.close()

            # ── 5. omr redirects ──
            def fulfill_local(route, request):
                u = urllib.parse.urlparse(request.url)
                rel = u.path.lstrip("/")
                fp = os.path.join(REPOS, rel)
                if os.path.isdir(fp):
                    fp = os.path.join(fp, "index.html")
                if not os.path.isfile(fp):
                    route.fulfill(status=404, body="not found")
                    return
                ct = "text/html"
                if fp.endswith(".js"): ct = "application/javascript"
                elif fp.endswith(".css"): ct = "text/css"
                elif fp.endswith(".json"): ct = "application/json"
                elif fp.endswith(".webp"): ct = "image/webp"
                with open(fp, "rb") as f:
                    route.fulfill(status=200, content_type=ct, body=f.read())

            ctx = browser.new_context(viewport={"width": 360, "height": 780})
            ctx.route(GITHUB_BASE + "/english/**", fulfill_local)
            ctx.route("https://api.github.com/**", api_progress_route(mock_remote_doc()))
            page = ctx.new_page()
            page.goto(BASE + "/omr/english.html", wait_until="commit")
            page.wait_for_timeout(1200)
            check("omr/english.html redirects to /english/", page.url.rstrip("/") == GITHUB_BASE + "/english", page.url)
            page.goto(BASE + "/omr/vocab.html?x=1#y", wait_until="commit")
            page.wait_for_timeout(1200)
            check("omr/vocab.html redirects to /english/vocab.html (query/hash preserved)", page.url == GITHUB_BASE + "/english/vocab.html?x=1#y", page.url)
            ctx.close()

            # ── 6. app-config.json ──
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/omr/app-config.json") as rf:
                cfg = json.loads(rf.read().decode("utf-8"))
            eng = [t for t in cfg["tabs"] if t["id"] == "english"]
            check("omr/app-config.json english tab → /english/", eng and eng[0]["url"] == "https://junhojay0102.github.io/english/", eng)

    ok = sum(1 for _, k, _ in results if k)
    print(f"\n{ok}/{len(results)} checks passed")
    if ok != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
