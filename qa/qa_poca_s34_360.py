#!/usr/bin/env python3
"""🃏 포카 시즌 3·4 (STAR 2019 · LULLABY) + 20장 / 시청권 최대 4장 — study-lab · english · HYP 룰렛 360px QA

  A) study-lab 포카 바인더 (시드: 기존 시즌 1·2 10장 완성 + 새 시즌 3·4 일부)
     — sync merge 후에도 새 카드 조각 보존 · 홈 진입 카드 '완성 11/20장' · 바인더 카드 20장 ·
       탭 5종(전체 (20) / 시즌 1~4 각 (5)) · 시즌 칩 S1~S4 각 5장 · 탭 전환(시즌 3·4 → 5장씩) ·
       이미지 20장 로드(509×800 자연크기) · 콘솔 오류 0 · 가로 넘침 0
  B) study-lab 보상 블록 — 완성 11/20장 (5장 = 1장 · 최대 20장 → 4장) · 영어 함보카 스트립 '바인더 10장' 등
  C) english vocab.html — VocabCore.Poca 20장 · 시즌 확률(미완성 1.0 · 완성 0.3) · 이미지 20장 로드 ·
       보상 칩/티켓 계산(완성 10 → 2장 / 20 → 4장) · 콘솔 오류 0 · 가로 넘침 0
  D) english HYP 100점 룰렛(모의 오라클 · 실제 reward_data 무수정) — 20칸(18°) 룰렛 · stop → 서버 모의
       결과 s3_yeonjun → 결과 카드 'S3 · 시즌 3 · STAR 2019 · 연준' + poca 반영(s3_yeonjun 2→3/4) ·
       targetRotation(20칸) 인덱스 12/19 확인 · 콘솔 오류 0 · 가로 넘침 0
  E) 카드 ID 20개 3곳 일치 (study-lab Poca.CARDS · english VocabCore.Poca.CARDS · HypRoulette.CARDS)

실행(로컬): LD_LIBRARY_PATH=/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu QA_OUT=/workspace/tmp/qa_out/poca34 python3 qa/qa_poca_s34_360.py
실행(라이브): LIVE_URL=1 QA_OUT=/workspace/tmp/qa_out/poca34_live python3 qa/qa_poca_s34_360.py
"""
import base64, copy, functools, http.server, json, os, socketserver, subprocess, sys, threading, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.environ.get("STUDY_LAB_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN_ROOT = os.environ.get("ENGLISH_ROOT") or os.path.join(os.path.dirname(ROOT), "english")
OUT = os.environ.get("QA_OUT") or os.path.join(ROOT, "qa-poca34-shots")
os.makedirs(OUT, exist_ok=True)
W, H = 360, 800
LIVE = bool(os.environ.get("LIVE_URL"))
SL_LIVE = "https://junhojay0102.github.io/study-lab/"
EN_LIVE = "https://junhojay0102.github.io/english/"

EXPECT_IDS = ["beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai",
              "s2_beomgyu", "s2_taehyun", "s2_soobin", "s2_yeonjun", "s2_hueningkai",
              "s3_beomgyu", "s3_taehyun", "s3_soobin", "s3_yeonjun", "s3_hueningkai",
              "s4_beomgyu", "s4_taehyun", "s4_soobin", "s4_yeonjun", "s4_hueningkai"]
NEW_IMAGES = [("s3-%s.webp" % m, "s3_%s.webp" % m) for m in ("beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai")] + \
             [("s4-%s.webp" % m, "s4_%s.webp" % m) for m in ("beomgyu", "taehyun", "soobin", "yeonjun", "hueningkai")]

passed, failed = [], []
def check(cond, msg):
    (passed if cond else failed).append(msg)
    print(("PASS " if cond else "FAIL ") + msg)

def shot(page, name):
    page.screenshot(path=os.path.join(OUT, name))

def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, f"{label}: 가로 넘침 없음 (scrollWidth={sw} <= {W})")

# ── 로컬 정적 서버 2개 (study-lab · english) ──
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Reuse(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
def start_server(directory):
    srv = Reuse(("127.0.0.1", 0), functools.partial(Quiet, directory=directory))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

srv_sl = srv_en = None
if LIVE:
    SL_BASE, EN_BASE = SL_LIVE, EN_LIVE
else:
    srv_sl, p_sl = start_server(ROOT)
    srv_en, p_en = start_server(EN_ROOT)
    SL_BASE, EN_BASE = f"http://127.0.0.1:{p_sl}/", f"http://127.0.0.1:{p_en}/"

# ── 실제 sync-data 스냅샷(읽기 전용 · 실제 저장소 무수정) ──
def live_doc():
    r = subprocess.run(["gh", "api", "repos/junhojay0102/study-lab/contents/data/progress.json?ref=sync-data", "--jq", ".content"],
                       capture_output=True, text=True)
    return json.loads(base64.b64decode(r.stdout.strip().replace("\n", "")).decode("utf-8"))
DOC = live_doc()
# QA 격리용: 실제 sync-data 문서를 그대로 읽되, 시청권 사용/리셋 카운터만 0 으로 두고 스텁(실제 저장소 무수정)
if isinstance(DOC.get("time"), dict):
    DOC["time"]["spent_seq"] = 0
    DOC["time"]["reset_seq"] = 0
OLD_PIECES = {"beomgyu": 4, "taehyun": 4, "soobin": 4, "yeonjun": 4, "hueningkai": 4,
              "s2_beomgyu": 4, "s2_taehyun": 4, "s2_soobin": 4, "s2_yeonjun": 4, "s2_hueningkai": 4}
# 시드: 실제 기존 상태(시즌 1·2 10장 완성) + 새 카드(s3_beomgyu 완성, s3_yeonjun 2/4, s4_hueningkai 3/4)
SEED_POCA = {"v": 2, "rev": 1,
             "pieces": dict(OLD_PIECES, s3_beomgyu=4, s3_yeonjun=2, s4_hueningkai=3),
             "dup": {"s2_beomgyu": 1}, "dupSeq": {"s2_beomgyu": 3}, "special": {},
             "awardedQuestions": {"SC401": {"member": "beomgyu", "card": "s3_beomgyu", "season": "s3", "at": 10},
                                  "SC402": {"member": "yeonjun", "card": "s3_yeonjun", "season": "s3", "at": 11},
                                  "SC403": {"member": "hueningkai", "card": "s4_hueningkai", "season": "s4", "at": 12}},
             "completedCount": 11, "history": []}

LS_SET_JS = """(() => { try { if (sessionStorage.getItem('__qa_ls_seeded__')) return; const kv = %s;
  Object.keys(kv).forEach(k => localStorage.setItem(k, kv[k])); sessionStorage.setItem('__qa_ls_seeded__', '1'); } catch (e) {} })();"""
FETCH_REWRITE_JS = """(() => { const orig = window.fetch; window.fetch = function(url, opts) {
  try { const u = String(typeof url === 'string' ? url : (url && url.url) || url);
    const B = 'http://151.145.74.100:5000/study/reward/hyp';
    if (u.indexOf(B) === 0) { const pre = new URL('.', location.href).pathname + '__qa_hyp__/study/reward/hyp';
      url = location.origin + pre + u.slice(B.length); }
  } catch (e) {} return orig.call(this, url, opts); }; })();"""

CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"}
class MockApi:
    """api.github.com (sync-data) 스텁 — GET 스냅샷 · PUT 은 기록만(실제 저장소 무수정)."""
    def __init__(self, doc): self.doc = copy.deepcopy(doc); self.puts = []; self.gets = 0
    def handler(self, route, req):
        if req.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
        if req.method == "GET":
            self.gets += 1
            s = json.dumps(self.doc, ensure_ascii=False)
            body = {"name": "progress.json", "path": "data/progress.json", "sha": "a" * 40, "size": len(s),
                    "encoding": "base64", "content": base64.b64encode(s.encode("utf-8")).decode("ascii")}
            return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(body))
        if req.method == "PUT":
            body = json.loads(req.post_data or "{}")
            try: self.puts.append(json.loads(base64.b64decode(body.get("content", "")).decode("utf-8")))
            except Exception: self.puts.append({})
            return route.fulfill(status=200, content_type="application/json", headers=CORS,
                                 body=json.dumps({"content": {"sha": "qa-stub"}, "commit": {"sha": "qa-stub"}}))
        return route.fulfill(status=200, content_type="application/json", headers=CORS, body="{}")

EXAM = {"event_id": "HYP_100_2027-01-02_77777777-7777-7777-7777-777777777777", "date": "2027-01-02",
        "exam_id": "77777777-7777-7777-7777-777777777777", "title": "(초6) DAY 27,28", "category": "단어",
        "score": 100, "cutline": 75, "classAvg": 70.2, "result": "통과"}
CLAIM_CARD = {"member": "yeonjun", "name": "연준", "grade": "SR", "prob": 10, "season": "s3", "seasonTag": "S3", "card": "s3_yeonjun"}
class OracleMock:
    """오라클 /study/reward/hyp/* 모의 — 실제 서버·reward_data 무수정(지급 0)."""
    def __init__(self, empty=False): self.claims = []; self.calls = []; self.empty = empty
    def handler(self, route, req):
        self.calls.append((req.method, req.url))
        if "/check" in req.url and self.empty:
            body = {"ok": True, "checked_at": "2027-01-02T14:30:00+09:00", "student": {"name": "임준호"},
                    "since": "2026-09-01", "scores_total": 60, "pending": [], "pending_count": 0, "pieces_per_exam": 4}
            return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(body, ensure_ascii=False))
        if "/check" in req.url:
            pend = [dict(EXAM, pieces_total=4, claimed=0, remaining=4, claimed_slots=[], audit_text="HYP 영어 100점 보상 - %s (%s) · 포카 4조각" % (EXAM["title"], EXAM["category"]))]
            body = {"ok": True, "checked_at": "2027-01-02T14:30:00+09:00",
                    "student": {"id": "3bb712ec-892d-8076-82e4-e26485cc5cbf", "name": "임준호", "grade": "초6"},
                    "since": "2026-09-01", "scores_total": 60, "pending": pend, "pending_count": 1, "pieces_per_exam": 4}
            return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(body, ensure_ascii=False))
        if "/claim" in req.url:
            slot = len(self.claims) + 1
            eid = EXAM["event_id"]
            res = {"ok": True, "duplicate": False, "event_id": eid, "slot": slot, "pieces_total": 4, "claimed": slot, "remaining": 4 - slot,
                   "result": CLAIM_CARD, "poca_code": "%s_P%d" % (eid, slot),
                   "receipt": {"payload": {"typ": "reward-receipt", "iss": "study-gate-oracle", "alg": "RS256", "kind": "hyp100",
                                           "event_id": "%s:P%d" % (eid, slot), "seq": 200 + slot, "receipt_id": "rcpt_mock_%d" % slot,
                                           "bonus_pieces_total": 9, "hyp_claims_count": 9, "mock": True}, "signature": "MOCK", "hash": "mockhash"},
                   "receipt_seq": 200 + slot, "receipt_id": "rcpt_mock_%d" % slot, "complete": slot >= 4,
                   "audit_text": "", "audit_text_preview": "HYP 영어 100점 보상 - %s (%s) · 포카 4조각" % (EXAM["title"], EXAM["category"])}
            self.claims.append(res)
            return route.fulfill(status=200, content_type="application/json", headers=CORS, body=json.dumps(res, ensure_ascii=False))
        return route.fulfill(status=404, content_type="application/json", headers=CORS, body="{}")

IMG_CHECK_JS = """async (urls) => {
  const out = [];
  for (const u of urls) {
    let status = 0, bytes = 0, w = 0, h = 0;
    try { const r = await fetch(u, { cache: 'no-store' }); status = r.status; const b = await r.blob(); bytes = b.size;
      const img = new Image(); img.src = URL.createObjectURL(b); await img.decode(); w = img.naturalWidth; h = img.naturalHeight; URL.revokeObjectURL(img.src);
    } catch (e) {}
    out.push({ u, status, bytes, w, h });
  }
  return out;
}"""

def open_page(b, url, seed, oracle=None):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=True, has_touch=True,
                        locale="ko-KR", timezone_id="Asia/Seoul", color_scheme="light")
    pg = ctx.new_page()
    pg.add_init_script(LS_SET_JS % json.dumps(seed, ensure_ascii=False))
    if oracle is not None:
        pg.add_init_script(FETCH_REWRITE_JS)
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errs.append("console.error: " + m.text) if m.type == "error" else None)
    pg.on("dialog", lambda d: d.accept())
    api = MockApi(DOC)
    pg.route("https://api.github.com/**", api.handler)
    if oracle is not None:
        pg.route("**/__qa_hyp__/**", oracle.handler)
    return ctx, pg, api, errs

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])

    # ═══════════ A) study-lab 포카 바인더 20장 ═══════════
    ctxA, pa, apiA, errsA = open_page(b, SL_BASE, {"study_lab_poca_v1": json.dumps(SEED_POCA, ensure_ascii=False)})
    pa.goto(SL_BASE, wait_until="networkidle"); pa.wait_for_timeout(500)
    D = pa.evaluate("""() => ({
      ids: window.Poca.CARDS.map(c => c.id), seasons: window.Poca.SEASONS.map(s => [s.id, s.tag, s.label, s.title]),
      cards: window.Poca.CARDS.map(c => ({ id: c.id, img: c.img, season: c.season, tag: c.seasonTag })),
      st: window.Poca.getState()
    })""")
    check(D["ids"] == EXPECT_IDS, f"A: study-lab Poca.CARDS 20장 id 순서 일치 — {len(D['ids'])}장")
    check(D["seasons"] == [["s1", "S1", "시즌 1", "Perfect Storm"], ["s2", "S2", "시즌 2", "7TH YEAR"], ["s3", "S3", "시즌 3", "STAR 2019"], ["s4", "S4", "시즌 4", "LULLABY"]], "A: SEASONS 4시즌 메타(S3 STAR 2019 · S4 LULLABY)")
    st = D["st"]
    check(st["pieces"]["s3_beomgyu"] == 4 and st["pieces"]["s3_yeonjun"] == 2 and st["pieces"]["s4_hueningkai"] == 3 and all(st["pieces"][k] == 4 for k in OLD_PIECES), "A: 시드 병합 후 기존 시즌 1·2 10장 완성 유지 + 새 카드(s3_beomgyu 4 · s3_yeonjun 2 · s4_hueningkai 3) 보존")
    check(st["completedCount"] == 11 and len(st["pieces"]) == 20, f"A: completedCount 11 · pieces 20키 — {st['completedCount']}/{len(st['pieces'])}")
    entry = pa.inner_text(".poca-entry")
    check("완성 11/20장" in entry and "S1–S4" in entry, f"A: 홈 진입 카드 '완성 11/20장 · S1–S4' — {entry.replace(chr(10), ' / ')[:90]}")
    no_overflow(pa, "A 홈")

    pa.locator(".poca-entry").click(); pa.wait_for_selector(".poca-binder"); pa.wait_for_timeout(350)
    bh = pa.inner_text(".poca-binder")
    check(pa.locator(".poca-card").count() == 20, f"A: 바인더 전체 탭 카드 20장 — {pa.locator('.poca-card').count()}")
    check(pa.locator(".poca-q.locked").count() == 80 - (11 * 4 + 2 + 3), f"A: 잠금 조각 = 80 - 49 = 31 — {pa.locator('.poca-q.locked').count()}")
    for word in ("전체 (20)", "시즌 1 · Perfect Storm (5)", "시즌 2 · 7TH YEAR (5)", "시즌 3 · STAR 2019 (5)", "시즌 4 · LULLABY (5)"):
        check(word in bh, f"A: 탭 '{word}'")
    check("TXT POCA BINDER · 시즌 1 ~ 시즌 4" in bh and "미완성 시즌 1.0 : 완성 시즌 0.3" in bh, "A: kicker '시즌 1 ~ 시즌 4' · 규칙 문구 가중치")
    for sid in ("s1", "s2", "s3", "s4"):
        check(pa.locator(f".poca-card .poca-season-chip.{sid}").count() == 5, f"A: 카드 타일 시즌 칩 {sid.upper()} 5장")
    t_s4 = pa.inner_text('.poca-card[data-m="s4_hueningkai"]'); t_s3 = pa.inner_text('.poca-card[data-m="s3_yeonjun"]')
    check("3/4 조각" in t_s4 and "SSR" in t_s4 and "S4" in t_s4, f"A: s4_hueningkai 타일 3/4 · SSR · S4 — {t_s4.replace(chr(10), ' ')[:70]}")
    check("2/4 조각" in t_s3 and "SR" in t_s3 and "S3" in t_s3, f"A: s3_yeonjun 타일 2/4 · SR · S3 — {t_s3.replace(chr(10), ' ')[:70]}")
    check(pa.locator(".poca-tab").count() == 5, f"A: 탭 버튼 5개 — {pa.locator('.poca-tab').count()}")
    shot(pa, "01_studylab_binder_all_20.png")

    pa.locator('.poca-tab[data-season="s3"]').click(); pa.wait_for_timeout(300)
    check(pa.locator(".poca-card").count() == 5 and pa.locator('.poca-card[data-m="s3_yeonjun"]').count() == 1 and pa.locator('.poca-card[data-m="beomgyu"]').count() == 0,
          f"A: 시즌 3 탭 → 카드 5장(s3_*)만 — {pa.locator('.poca-card').count()}")
    check("시즌 3" in (pa.locator('.poca-card[data-m="s3_yeonjun"]').get_attribute("aria-label") or ""), "A: 시즌 3 카드 aria-label 메타(시즌 3 연준 SR)")
    pa.locator(".poca-grid").scroll_into_view_if_needed(); pa.wait_for_timeout(200)
    shot(pa, "02_studylab_binder_s3_tab.png")
    pa.locator('.poca-tab[data-season="s4"]').click(); pa.wait_for_timeout(300)
    check(pa.locator(".poca-card").count() == 5 and pa.locator('.poca-card[data-m="s4_hueningkai"]').count() == 1 and pa.locator('.poca-card[data-m="s3_yeonjun"]').count() == 0,
          f"A: 시즌 4 탭 → 카드 5장(s4_*)만 — {pa.locator('.poca-card').count()}")
    pa.locator(".poca-grid").scroll_into_view_if_needed(); pa.wait_for_timeout(200)
    shot(pa, "03_studylab_binder_s4_tab.png")
    pa.locator('.poca-tab[data-season="all"]').click(); pa.wait_for_timeout(300)
    check(pa.locator(".poca-card").count() == 20, "A: 전체 탭 복귀 → 20장")
    # 카드 탭(완성) → 확대 모달 시즌 메타 (s3_beomgyu 완성)
    pa.locator('.poca-card[data-m="s3_beomgyu"]').click(); pa.wait_for_timeout(300)
    zt = pa.inner_text(".poca-zoom") if pa.locator(".poca-zoom").count() else ""
    check("시즌 3 · STAR 2019" in zt and "S3" in zt and "범규" in zt and "완성! 4/4" in zt, f"A: 완성 카드(s3_beomgyu) 확대 모달 — 시즌 3 · STAR 2019 · S3 · 완성 4/4")
    shot(pa, "04_studylab_zoom_s3_complete.png")
    pa.locator('.poca-zoom [data-poca-action="close"]').first.click(); pa.wait_for_timeout(200)

    # 이미지 20장 로드 (509×800)
    imgs = pa.evaluate(IMG_CHECK_JS, [SL_BASE + c["img"] for c in D["cards"]])
    check(all(i["status"] == 200 and i["bytes"] > 0 for i in imgs), f"A: study-lab 포카 이미지 20장 HTTP 200 — {sum(1 for i in imgs if i['status']==200)}/20")
    check(all(i["w"] > 0 and i["h"] > 0 for i in imgs), f"A: 포카 이미지 20장 모두 디코드(자연크기 > 0) — {sorted(set((i['w'], i['h']) for i in imgs))}")
    new_imgs = {i["u"].split("/")[-1]: i for i in imgs if i["u"].split("/")[-1].startswith(("s3-", "s4-"))}
    check(len(new_imgs) == 10 and all(i["w"] == 509 and i["h"] == 800 and i["bytes"] > 20000 for i in new_imgs.values()), f"A: 새 이미지 10장(시즌 3·4) 509×800 · 20KB+ 로드 — {sorted(new_imgs)[:2]} … {len(new_imgs)}장")

    # 보상 블록 (5장=1장 · 최대 20장 → 4장)
    pblk = pa.evaluate("() => document.querySelector('.poca-ticket') ? document.querySelector('.poca-ticket').innerText : ''")
    check("완성 포카 11/20장" in pblk and "적립 2장" in pblk, f"A: 바인더 보상 블록 '완성 포카 11/20장 · 적립 2장' — {pblk.replace(chr(10), ' / ')[:120]}")
    rj = pa.evaluate("() => ({ total: StudyReward.ticketInfo().total, earned: StudyReward.ticketInfo().earned, balance: StudyReward.ticketInfo().balance, t20: (() => { const s = JSON.parse(JSON.stringify(window.Poca.getState())); return null; })() })")
    check(rj["total"] == 20 and rj["earned"] == 2, f"A: StudyReward.ticketInfo() total 20 · earned 2 — {rj}")
    check(len(errsA) == 0, f"A: study-lab 콘솔/페이지 오류 0 — {errsA[:2]}")
    ctxA.close()

    # 보상 최대 4장 계산: 완성 20장 상태를 별도 컨텍스트에서 확인
    ctxA2, pa2, _, errsA2 = open_page(b, SL_BASE, {"study_lab_poca_v1": json.dumps(dict(SEED_POCA, pieces={k: 4 for k in EXPECT_IDS}, completedCount=20), ensure_ascii=False)})
    pa2.goto(SL_BASE, wait_until="networkidle"); pa2.wait_for_timeout(400)
    ti = pa2.evaluate("() => StudyReward.ticketInfo()")
    check(ti["total"] == 20 and ti["earned"] == 4 and ti["completed"] == 20, f"A: 20장 완성 → 시청권 최대 4장 적립 (ticketInfo earned 4) — {ti}")
    check(len(errsA2) == 0, f"A: 20장 완성 컨텍스트 오류 0 — {errsA2[:2]}")
    ctxA2.close()

    # ═══════════ C) english 함보카 — Poca 20장 · 이미지 · 티켓 ═══════════
    ctxC, pc, apiC, errsC = open_page(b, EN_BASE, {"study_lab_poca_v1": json.dumps(SEED_POCA, ensure_ascii=False)}, oracle=OracleMock(empty=True))
    pc.goto(EN_BASE + "vocab.html", wait_until="networkidle"); pc.wait_for_timeout(700)
    EC = pc.evaluate("""() => ({
      ids: VocabCore.Poca.CARDS.map(c => c.id), n: VocabCore.Poca.CARDS.length,
      s3: VocabCore.Poca.CARDS.filter(c => c.season === 's3').map(c => c.id),
      s4: VocabCore.Poca.CARDS.filter(c => c.season === 's4').map(c => c.id),
      prob9: VocabCore.Poca.seasonProb(VocabCore.Poca.normalize({ pieces: { beomgyu: 4 } }), 'beomgyu'),
      probAll: VocabCore.Poca.seasonProb(VocabCore.Poca.normalize({}), 'beomgyu'),
      pick: [0.08, 0.09, 0.39, 0.69].map(r => VocabCore.Poca.pickSeason(VocabCore.Poca.normalize({ pieces: { beomgyu: 4 } }), 'beomgyu', r)),
      imgs: VocabCore.Poca.CARDS.map(c => c.img),
      strip: (document.getElementById('pocaStrip') || {}).innerText || ''
    })""")
    check(EC["ids"] == EXPECT_IDS, f"C: english VocabCore.Poca.CARDS 20장 id 순서 일치 — {EC['n']}장")
    check(EC["s3"] == EXPECT_IDS[10:15] and EC["s4"] == EXPECT_IDS[15:20], "C: 시즌 3·4 카드 id 10개 정확")
    check(EC["probAll"] == {"s1": 25, "s2": 25, "s3": 25, "s4": 25}, f"C: 넷 다 미완성 → 25%씩 — {EC['probAll']}")
    check(EC["prob9"] == {"s1": 9, "s2": 30, "s3": 30, "s4": 31}, f"C: S1 완성 → 9/30/30/31 (poca.js 동일) — {EC['prob9']}")
    check(EC["pick"] == ["s1", "s2", "s3", "s4"], f"C: pickSeason 경계 .08→S1 .09→S2 .39→S3 .69→S4 — {EC['pick']}")
    check("바인더 11장" in EC["strip"] and "영상 시청권 2장" in EC["strip"], f"C: 함보카 스트립 '바인더 11장 · 영상 시청권 2장' — {EC['strip'].replace(chr(10), ' / ')[:110]}")
    eimgs = pc.evaluate(IMG_CHECK_JS, [EN_BASE + p for p in EC["imgs"]])
    check(all(i["status"] == 200 and i["w"] > 0 and i["h"] > 0 for i in eimgs), f"C: english 포카 이미지 20장 HTTP 200 · 디코드 — {sum(1 for i in eimgs if i['status']==200)}/20")
    enew = [i for i in eimgs if "/s3-" in i["u"] or "/s4-" in i["u"]]
    check(len(enew) == 10 and all(i["w"] == 509 and i["h"] == 800 and i["bytes"] > 20000 for i in enew), f"C: english 새 이미지 10장(assets/poca/s3-·s4-) 509×800 · 20KB+ 로드 — {len(enew)}장")
    no_overflow(pc, "C 함보카")
    check(len(errsC) == 0, f"C: 함보카 콘솔/페이지 오류 0 — {errsC[:2]}")
    shot(pc, "05_english_vocab_poca_strip.png")
    ctxC2, pc2, _, errsC2 = open_page(b, EN_BASE, {"study_lab_poca_v1": json.dumps(dict(SEED_POCA, pieces={k: 4 for k in EXPECT_IDS}, completedCount=20), ensure_ascii=False)}, oracle=OracleMock(empty=True))
    pc2.goto(EN_BASE + "vocab.html", wait_until="networkidle"); pc2.wait_for_timeout(600)
    strip20 = pc2.inner_text("#pocaStrip")
    check("바인더 20장" in strip20 and "영상 시청권 4장" in strip20, f"C: 20장 완성 → '바인더 20장 · 영상 시청권 4장' (최대 4장) — {strip20.replace(chr(10), ' / ')[:120]}")
    check(len(errsC2) == 0, f"C: 20장 완성 함보카 오류 0 — {errsC2[:2]}")
    ctxC2.close()

    # ═══════════ D) english HYP 룰렛 — 20칸 · 시즌 3 결과 ═══════════
    orc = OracleMock()
    ctxD, pd, apiD, errsD = open_page(b, EN_BASE, {"study_lab_poca_v1": json.dumps(SEED_POCA, ensure_ascii=False)}, oracle=orc)
    pd.goto(EN_BASE + "vocab.html", wait_until="networkidle"); pd.wait_for_timeout(600)
    HD = pd.evaluate("""() => ({
      n: HypRoulette.CARDS.length, seg: HypRoulette.WHEEL_SEG, ids: HypRoulette.CARDS.map(c => c.id),
      seasons: HypRoulette.SEASONS.map(s => [s.id, s.tag, s.title]),
      tr12: HypRoulette.targetRotation(0, 's3_soobin'), tr19: HypRoulette.targetRotation(0, 's4_hueningkai'),
      ver: HypRoulette.version
    })""")
    check(HD["n"] == 20 and abs(HD["seg"] - 18) < 1e-9, f"D: 룰렛 CARDS 20칸 · WHEEL_SEG 18° — {HD['n']} / {HD['seg']}")
    check(HD["ids"] == EXPECT_IDS, "D: HypRoulette.CARDS 20장 id 순서 study-lab·english 와 일치")
    check(HD["seasons"] == [["s1", "S1", "Perfect Storm"], ["s2", "S2", "7TH YEAR"], ["s3", "S3", "STAR 2019"], ["s4", "S4", "LULLABY"]], "D: 룰렛 SEASONS 4시즌")
    check(HD["tr12"]["index"] == 12 and abs(HD["tr12"]["targetMod"] - 135) < 1e-9, f"D: targetRotation s3_soobin → index 12 · targetMod 135 — {HD['tr12']['index']}/{HD['tr12']['targetMod']}")
    check(HD["tr19"]["index"] == 19 and abs(HD["tr19"]["targetMod"] - 9) < 1e-9, f"D: targetRotation s4_hueningkai → index 19 · targetMod 9 — {HD['tr19']['index']}/{HD['tr19']['targetMod']}")
    pd.wait_for_function("() => { const b=document.querySelector('[data-hyp=\"badge\"]'); return b && !b.hidden; }", timeout=8000)
    check(pd.locator('[data-hyp="badge"]').inner_text().strip() == "미수령 1건", "D: 미수령 배지 '미수령 1건' (모의 오라클)")
    pd.locator(".hyp-check-btn").click(); pd.wait_for_selector(".hyp-overlay .hyp-celebrate-panel", timeout=8000); pd.wait_for_timeout(300)
    pd.locator('[data-hyp="start"]').click()
    pd.wait_for_selector(".hyp-wheel-canvas", timeout=8000); pd.wait_for_timeout(900)
    canvas_info = pd.evaluate("""() => { const c = document.querySelector('.hyp-wheel-canvas'); if (!c) return null;
      const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, colors = {};
      for (let i = 0; i < d.length; i += 4 * 97) { if (d[i + 3] > 0) n++; const k = d[i] + ',' + d[i+1] + ',' + d[i+2]; colors[k] = 1; }
      return { w: c.width, h: c.height, painted: n, colors: Object.keys(colors).length }; }""")
    check(canvas_info and canvas_info["painted"] > 1000 and canvas_info["colors"] > 15, f"D: 룰렛 20칸 캔버스 그려짐(색상 다양) — {canvas_info}")
    shot(pd, "06_english_hyp_roulette_20.png")
    pd.locator('[data-hyp="stop"]').click()
    pd.wait_for_selector(".hyp-result-card", timeout=15000); pd.wait_for_timeout(500)
    res_txt = pd.inner_text(".hyp-result-panel")
    check("S3 · 시즌 3 · STAR 2019" in res_txt and "연준" in res_txt and "SR" in res_txt, f"D: 룰렛 결과 'S3 · 시즌 3 · STAR 2019 · 연준 SR' — {res_txt.replace(chr(10), ' / ')[:120]}")
    stD = pd.evaluate("() => JSON.parse(localStorage.getItem('study_lab_poca_v1'))")
    check(stD["pieces"]["s3_yeonjun"] == 3, f"D: HYP 결과 poca 반영 s3_yeonjun 2→3/4 — {stD['pieces']['s3_yeonjun']}")
    check(any(k.startswith("HYP_100_") for k in stD.get("awardedQuestions", {})), f"D: awardedQuestions HYP_100 키 기록 — {[k for k in stD.get('awardedQuestions', {}) if k.startswith('HYP_100_')]}")
    check(len(orc.claims) == 1 and orc.calls and orc.calls[0][0] == "GET", f"D: 모의 오라클 호출 /check 1 · /claim 1 — {[c[0] + ' ' + c[1].split('/')[-1][:20] for c in orc.calls]}")
    no_overflow(pd, "D 룰렛 결과")
    check(len(errsD) == 0, f"D: 룰렛 콘솔/페이지 오류 0 — {errsD[:2]}")
    shot(pd, "07_english_hyp_result_s3.png")
    ctxD.close(); ctxC.close()

    # ═══════════ E) 새 이미지 10장 크기 = manifest bytes ═══════════
    mf = os.environ.get("POCA_MANIFEST") or "/workspace/downloads/poca_s3_s4/manifest.json"
    if os.path.isfile(mf):
        man = json.load(open(mf, encoding="utf-8"))
        exp = {}
        for sea in man["new_seasons"]:
            for c in sea["cards"]:
                exp[c["file"].replace("_", "-")] = c["bytes"]
        got = {i["u"].split("/")[-1]: i["bytes"] for i in imgs}
        bad = [(f, exp[f], got.get(f)) for f in exp if got.get(f) != exp[f]]
        check(len(exp) == 10 and not bad, f"E: 새 이미지 10장 바이트 = manifest 일치 — 불일치 {bad}")
        for suf in ("study-lab", "english"):
            base = SL_BASE + "images/poca/" if suf == "study-lab" else EN_BASE + "assets/poca/"
            st_bad = []
            for f, bts in exp.items():
                try:
                    with urllib.request.urlopen(base + f, timeout=15) as r:
                        data = r.read()
                        if r.status != 200 or len(data) != bts: st_bad.append((f, r.status, len(data), bts))
                except Exception as ex:
                    st_bad.append((f, str(ex)))
            check(not st_bad, f"E: {suf} 라이브 새 이미지 10장 HTTP 200 · 크기 일치 — {st_bad[:2]}")

    b.close()

srv_sl and srv_sl.shutdown(); srv_en and srv_en.shutdown()
print("\nTOTAL: %d  PASS: %d  FAIL: %d" % (len(passed) + len(failed), len(passed), len(failed)))
if failed:
    print("FAILED:"); [print(" -", f) for f in failed]
    sys.exit(1)
