#!/usr/bin/env python3
"""해설(answer-plz) → 종합 학습실(study-lab) 문항 바로가기 QA (360×800)

검증 범위:
  A) geom 딥링크 ?q=G-04 — 문항 도형 탭 자동 전환 · G-04 카드 강조(.is-target) · 화면 안으로 스크롤
     · '해설에서 넘어왔어요' 안내 + 해설로 돌아가는 링크 · 다른 카드 강조 0 · 가로 넘침 0
  B) geom 딥링크 변형 — ?q=g04(소문자) · ?code=G-60 · #G-07 · 잘못된 ?q=G-99(무시) ·
     ?filter=wrong&q=G-04(틀린 문제만 필터로 숨겨져 있으면 전체로 풀어 보여 줌)
  C) answer-plz 문항 해설의 [종합 학습실에서 보기] 버튼 — G-04(geom/?q=G-04) · SC101(?code=SC101) ·
     KR101(?code=KR101) · KR104(기존 AI 서술형 첨삭 링크 유지) · LT-15(링크 없음) · target=_blank
  D) 기존 보호 구조 무손상 — 1단계 힌트 먼저(최종 답·다음 단계는 처음엔 DOM에 없음) · 가로 넘침 0 · 콘솔 오류 0
  E) 정적 정합성 — wb1 60문항 전부 geom ?q=G-xx · SC 30문항 전부 ?code=SCxxx · KR 16문항 전부 ?code=KRxxx,
     그리고 그 코드가 study-lab 데이터(geom 60문항 · 과학 30문항 · 국어 32문항)에 실제로 존재

실행(로컬): QA_OUT=/workspace/downloads/answer-study-link-qa python3 qa/qa_answer_geom_360.py
실행(라이브, 읽기 전용): LIVE=1 QA_OUT=/workspace/downloads/answer-study-link-qa python3 qa/qa_answer_geom_360.py
"""
import functools
import http.server
import json
import os
import re
import sys
import threading

from playwright.sync_api import sync_playwright

WORKSPACE = os.environ.get("QA_WORKSPACE") or "/workspace"
OUT = os.environ.get("QA_OUT") or os.path.join(WORKSPACE, "downloads", "answer-study-link-qa")
os.makedirs(OUT, exist_ok=True)
LIVE = os.environ.get("LIVE") == "1" or bool(os.environ.get("LIVE_URL"))
TAG = "live" if LIVE else "local"
W, H = 360, 800
PORT = int(os.environ.get("QA_PORT") or 8821)
_DEF_EXE = "/workspace/tmp/chrome-headless-shell-linux64/chrome-headless-shell"
EXE = os.environ.get("CHROME_PATH") or (_DEF_EXE if os.path.exists(_DEF_EXE) else None)
DEPS = os.environ.get("CHROME_DEPS") or "/workspace/tmp/chromedeps/root/usr/lib/x86_64-linux-gnu"
ANSWER_REPO = os.environ.get("QA_ANSWER_REPO") or os.path.join(WORKSPACE, "answer-plz")
STUDY_REPO = os.environ.get("QA_STUDY_REPO") or os.path.join(WORKSPACE, "repos", "study-lab")
OMR_REPO = os.environ.get("QA_OMR_REPO") or os.path.join(WORKSPACE, "repos", "omr")
QA_ROOT = os.environ.get("QA_REPOS_ROOT") or os.path.join(WORKSPACE, "work", "qa-root-answer")

LIVE_BASE = "https://junhojay0102.github.io/"
if LIVE:
    ANSWER_URL = os.environ.get("LIVE_URL_ANSWER") or LIVE_BASE + "answer-plz/"
    SL_URL = os.environ.get("LIVE_URL_STUDYLAB") or LIVE_BASE + "study-lab/"
else:
    BASE = "http://127.0.0.1:%d" % PORT
    ANSWER_URL = BASE + "/answer-plz/"
    SL_URL = BASE + "/study-lab/"
GEOM_URL = SL_URL.rstrip("/") + "/geom/"

passed, failed = [], []


def check(ok, label):
    (passed if ok else failed).append(label)
    print(("PASS  " if ok else "FAIL  ") + label, flush=True)


def shot(page, name, full_page=False):
    path = os.path.join(OUT, TAG + "-" + name)
    page.screenshot(path=path, full_page=full_page)
    print("SHOT", path, flush=True)
    return path


def no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    check(sw <= W, "%s: 가로 넘침 없음 (scrollWidth=%s <= %s)" % (label, sw, W))


def new_page(ctx, errs):
    page = ctx.new_page()
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    return page


def open_ctx(b):
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR", color_scheme="light")
    if not LIVE:
        # 원격 API(api.github.com)는 격리 — 실제 운영 데이터를 건드리지 않는다(읽기 전용 스텁)
        def stub(route):
            u = route.request.url
            if "/omr/contents/data/marks.json" in u:
                doc = json.load(open(os.path.join(OMR_REPO, "data", "marks.json"), encoding="utf-8"))
                import base64
                body = {"sha": "c" * 40, "encoding": "base64",
                        "content": base64.b64encode(json.dumps(doc, ensure_ascii=False).encode()).decode()}
                route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*",
                                                   "content-type": "application/json"},
                              body=json.dumps(body))
            elif "/study-lab/contents/" in u:
                import base64
                pdoc = json.load(open(os.path.join(STUDY_REPO, "data", "progress.json"), encoding="utf-8"))
                body = {"sha": "f" * 40, "encoding": "base64",
                        "content": base64.b64encode(json.dumps(pdoc, ensure_ascii=False).encode()).decode()}
                route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*",
                                                   "content-type": "application/json"},
                              body=json.dumps(body))
            else:
                route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*"},
                              content_type="application/json", body="{}")
        ctx.route("https://api.github.com/**", stub)
    return ctx


def target_info(page):
    return page.evaluate("""() => {
      const t = document.querySelector('#figsView .figitem.is-target');
      const note = t ? t.querySelector('.from-answer') : null;
      const a = note ? note.querySelector('a') : null;
      const figsVisible = !document.getElementById('figsView').hidden;
      const conceptVisible = !document.getElementById('conceptView').hidden;
      const chipOn = (document.querySelector('#figChips .chip.on') || {}).dataset ? document.querySelector('#figChips .chip.on').dataset.filter : null;
      const modeOn = (document.querySelector('#modeNav button.on') || {}).dataset ? document.querySelector('#modeNav button.on').dataset.mode : null;
      let top = null, inView = false;
      if (t) { const r = t.getBoundingClientRect(); top = Math.round(r.top); inView = r.top < window.innerHeight && r.bottom > 0; }
      return {
        target: t ? t.dataset.code : null,
        targets: Array.from(document.querySelectorAll('#figsView .figitem.is-target')).map(e => e.dataset.code),
        noteText: note ? note.innerText.replace(/\\s+/g, ' ').trim() : null,
        backHref: a ? a.getAttribute('href') : null,
        figsVisible, conceptVisible, chipOn, modeOn, top, inView,
        visible: Array.from(document.querySelectorAll('#figsView .figitem')).filter(e => !e.hidden && e.offsetParent !== null).length
      };
    }""")


def scenario_geom_links(b):
    """A·B) geom 딥링크 ?q=G-04 와 변형들."""
    errs = []
    ctx = open_ctx(b)
    try:
        p = new_page(ctx, errs)
        p.goto(GEOM_URL + "?q=G-04", wait_until="load", timeout=45000)
        p.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        p.wait_for_timeout(900)   # pullOmr 대기
        inf = target_info(p)
        check(inf["figsVisible"] and not inf["conceptVisible"], "?q=G-04 → 문항 도형 탭 자동 전환")
        check(inf["target"] == "G-04" and inf["targets"] == ["G-04"], "G-04 카드 하나만 .is-target 강조 — %s" % inf["targets"])
        check(inf["chipOn"] == "all" and inf["modeOn"] == "figs", "필터 전체 · 모드 문항 도형 (%s / %s)" % (inf["chipOn"], inf["modeOn"]))
        check(inf["visible"] >= 60, "G-04 가 보이고 전체 60문항 노출 (%s)" % inf["visible"])
        check(inf["inView"] or (inf["top"] is not None and inf["top"] < 400),
              "G-04 카드가 화면 안으로 스크롤됨 (top=%s, inView=%s)" % (inf["top"], inf["inView"]))
        check(inf["noteText"] and "해설에서 넘어왔어요 · G-04" in inf["noteText"],
              "G-04 카드에 '해설에서 넘어왔어요 · G-04' 안내 — '%s'" % inf["noteText"])
        check(inf["backHref"] == "https://junhojay0102.github.io/answer-plz/?q=G-04",
              "해설 보기 링크 = answer-plz/?q=G-04 — %s" % inf["backHref"])
        no_overflow(p, "geom ?q=G-04")
        shot(p, "geom-g04.png", full_page=False)
        check(len(errs) == 0, "geom ?q=G-04 콘솔·페이지 오류 0 (%s)" % errs[:2])

        # 변형: 소문자 g04 · ?code=G-60 · #G-07 · 잘못된 G-99 · filter=wrong 우선해도 G-04 보여 줌
        for qs, code in [("?q=g04", "G-04"), ("?code=G-60", "G-60"), ("#G-07", "G-07")]:
            pp = new_page(ctx, errs)
            pp.goto(GEOM_URL + qs, wait_until="load", timeout=45000)
            pp.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
            pp.wait_for_timeout(500)
            i2 = target_info(pp)
            check(i2["target"] == code and i2["figsVisible"], "geom %s → %s 강조·문항 도형 탭" % (qs, code))
            if qs == "#G-07":
                no_overflow(pp, "geom #G-07")
                shot(pp, "geom-g07-hash.png", full_page=False)
            pp.close()

        p3 = new_page(ctx, errs)
        p3.goto(GEOM_URL + "?q=G-99", wait_until="load", timeout=45000)
        p3.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        p3.wait_for_timeout(500)
        i3 = target_info(p3)
        check(i3["target"] is None and i3["targets"] == [] and i3["conceptVisible"],
              "없는 코드 ?q=G-99 → 무시하고 기본 화면(개념 사전), 강조 0")
        p3.close()

        # wrong 필터로 숨겨져 있는 G-02 를 ?filter=wrong&q=G-02 로 열면 전체 필터로 풀어 보여 줌
        p4 = new_page(ctx, errs)
        p4.goto(GEOM_URL + "?filter=wrong&q=G-02", wait_until="load", timeout=45000)
        p4.wait_for_selector("#figsView .figitem", state="attached", timeout=20000)
        p4.wait_for_timeout(900)
        i4 = target_info(p4)
        vis_codes = p4.evaluate("() => Array.from(document.querySelectorAll('#figsView .figitem')).filter(e => !e.hidden && e.offsetParent !== null).map(e => e.dataset.code)")
        check(i4["target"] == "G-02" and i4["chipOn"] == "all" and "G-02" in vis_codes,
              "?filter=wrong&q=G-02 → G-02 가 틀린 문제가 아니어도 전체 필터로 풀어 강조 (%s문항, chip=%s)" % (len(vis_codes), i4["chipOn"]))
        p4.close()

        # 강조된 카드의 개념 링크(c107) 기존 동작 유지
        p.locator('.figitem[data-code="G-04"] .concept-link').click()
        p.wait_for_timeout(500)
        check(p.locator("#conceptView").is_visible() and p.locator("#c107").evaluate("e => e.classList.contains('hit')"),
              "G-04 카드의 개념 c107 링크 기존대로 개념 카드 열림")
    finally:
        ctx.close()


def scenario_answer_links(b):
    """C·D) answer-plz 해설의 종합 학습실 연결 버튼."""
    errs = []
    ctx = open_ctx(b)
    try:
        p = new_page(ctx, errs)
        p.goto(ANSWER_URL + "?q=G-04", wait_until="load", timeout=45000)
        p.wait_for_selector("#btnStudy", timeout=20000)
        p.wait_for_timeout(300)
        btn = p.locator("#btnStudy")
        check(btn.get_attribute("href") == "https://junhojay0102.github.io/study-lab/geom/?q=G-04",
              "G-04 해설의 [종합 학습실에서 보기] href = study-lab/geom/?q=G-04 — %s" % btn.get_attribute("href"))
        check(btn.inner_text().strip() == "📐 종합 학습실에서 도형 G-04 보기", "G-04 버튼 문구 '%s'" % btn.inner_text().strip())
        check(btn.get_attribute("target") == "_blank" and "noopener" in (btn.get_attribute("rel") or ""), "새 창 대상 _blank + noopener")
        note = p.locator(".cta-card p").first.inner_text()
        check("문항 도형" in note and "개념 카드" in note, "G-04 안내 문구 '%s'" % note[:60])
        # 보호 구조: 처음엔 1단계 힌트만 열려 있고 2·3단계·최종 답은 닫혀 있다
        ans_hidden = p.locator('.stage-card[data-stage="ans"] .stage-body').is_hidden()
        body_text = p.locator("body").inner_text()
        check(p.locator('.stage-card[data-stage="s1"] .stage-body').is_visible()
              and p.locator('.stage-card[data-stage="s2"] .stage-body').is_hidden()
              and p.locator('.stage-card[data-stage="s3"] .stage-body').is_hidden(),
              "처음엔 1단계 힌트만 열림 · 2·3단계는 닫힘")
        check(ans_hidden and "122°" not in body_text, "최종 답(122°)은 처음엔 화면·DOM에 없다 (1단계 먼저)")
        p.locator('.stage-card[data-stage="s2"] .stage-head').click()
        p.wait_for_timeout(300)
        check(p.locator('.stage-card[data-stage="s2"] .stage-body').is_visible(), "2단계 힌트 펼침")
        check(p.locator('.stage-card[data-stage="ans"] .stage-body').is_hidden(), "2단계만 펼친 뒤에도 최종 답은 그대로 닫힘")
        no_overflow(p, "answer-plz G-04")
        shot(p, "answer-g04-top.png", full_page=False)
        p.locator("#btnStudy").scroll_into_view_if_needed()
        p.wait_for_timeout(250)
        shot(p, "answer-g04-studybtn.png", full_page=False)

        for qs, href, label_part in [
            ("?code=SC101", "https://junhojay0102.github.io/study-lab/?code=SC101", "🧪 종합 학습실에서 SC101 문제 보기"),
            ("?code=KR101", "https://junhojay0102.github.io/study-lab/?code=KR101", "📖 종합 학습실에서 KR101 문제 보기"),
            ("?code=KR104", "https://junhojay0102.github.io/study-lab/?code=KR104", "📝 study-lab에서 AI 서술형 첨삭받기"),
        ]:
            pp = new_page(ctx, errs)
            pp.goto(ANSWER_URL + qs, wait_until="load", timeout=45000)
            pp.wait_for_selector("#btnStudy", timeout=20000)
            pp.wait_for_timeout(200)
            b2 = pp.locator("#btnStudy")
            check(b2.get_attribute("href") == href and b2.inner_text().strip() == label_part,
                  "%s → href %s · '%s'" % (qs, b2.get_attribute("href"), b2.inner_text().strip()))
            if qs == "?code=SC101":
                no_overflow(pp, "answer-plz SC101")
                pp.locator("#btnStudy").scroll_into_view_if_needed()
                pp.wait_for_timeout(200)
                shot(pp, "answer-sc101-studybtn.png", full_page=False)
            if qs == "?code=KR104":
                check("채점 기준별" in pp.locator(".cta-card p").first.inner_text(),
                      "KR104 서술형 안내 문구 유지('%s')" % pp.locator(".cta-card p").first.inner_text()[:40])
            pp.close()

        pl = new_page(ctx, errs)
        pl.goto(ANSWER_URL + "?q=Z-99", wait_until="load", timeout=45000)
        pl.wait_for_selector("#btnGoList", timeout=20000)
        pl.wait_for_timeout(200)
        check(pl.locator("#btnStudy").count() == 0, "없는 문항 코드(Z-99) 화면에는 종합 학습실 버튼 없음")
        pl.close()
        check(len(errs) == 0, "answer-plz 콘솔·페이지 오류 0 (%s)" % errs[:2])
    finally:
        ctx.close()


def scenario_static_parity():
    """E) 해설 JSON 의 모든 studyUrl · 코드가 study-lab 실제 데이터와 1:1 인지."""
    geom_html = open(os.path.join(STUDY_REPO, "geom", "index.html"), encoding="utf-8").read()
    geom_codes = set(re.findall(r'<span class="code">(G-\d{2})</span>', geom_html))
    sci = json.load(open(os.path.join(STUDY_REPO, "study-science.json"), encoding="utf-8"))
    kor = json.load(open(os.path.join(STUDY_REPO, "study-korean.json"), encoding="utf-8"))
    sci_codes = {q["code"] for q in sci["questions"]}
    kor_codes = {q["code"] for q in kor["questions"]}
    old_sci = {"SC1%02d" % i for i in range(1, 31)}
    old_kor = {"KR1%02d" % i for i in range(1, 17)} | {"KR2%02d" % i for i in range(1, 17)}
    check(len(geom_codes) == 60 and len(sci_codes) == 110 and len(kor_codes) == 96 and old_sci <= sci_codes and old_kor <= kor_codes,
          "study-lab 코드: geom 60 · 과학 110(기존 30 포함) · 국어 96(기존 32 포함) (%s/%s/%s)" % (len(geom_codes), len(sci_codes), len(kor_codes)))

    wb1 = json.load(open(os.path.join(ANSWER_REPO, "wb1_solutions.json"), encoding="utf-8"))["items"]
    sc = json.load(open(os.path.join(ANSWER_REPO, "sc_solutions.json"), encoding="utf-8"))["items"]
    kr = json.load(open(os.path.join(ANSWER_REPO, "kr_solutions.json"), encoding="utf-8"))["items"]
    bad = []
    for it in wb1:
        if it.get("studyUrl") != "https://junhojay0102.github.io/study-lab/geom/?q=" + it["code"] or it["code"] not in geom_codes:
            bad.append(it["code"])
    check(not bad and all(it["code"] in geom_codes for it in wb1) and len(wb1) == 60,
          "wb1 60문항 전부 geom/?q=G-xx → geom 60문항과 1:1 (불일치 %s)" % bad[:5])
    bad = [it["code"] for it in sc
           if it.get("studyUrl") != "https://junhojay0102.github.io/study-lab/?code=" + it["code"] or it["code"] not in sci_codes]
    check(not bad, "SC 30문항 전부 study-lab/?code=SCxxx → 과학 30문항과 1:1 (불일치 %s)" % bad[:5])
    bad = [it["code"] for it in kr
           if it.get("studyUrl") != "https://junhojay0102.github.io/study-lab/?code=" + it["code"] or it["code"] not in kor_codes]
    check(not bad, "KR 16문항 전부 study-lab/?code=KRxxx → 국어 32문항과 1:1 (불일치 %s)" % bad[:5])
    check(all(it.get("studyLabel") and it.get("studyNote") for it in wb1 + sc + kr),
          "모든 연결 문항에 버튼 문구·안내 문구 있음")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def prepare_qa_root():
    if LIVE:
        return
    os.makedirs(QA_ROOT, exist_ok=True)
    for name, target in (("answer-plz", ANSWER_REPO), ("study-lab", STUDY_REPO), ("omr", OMR_REPO)):
        link = os.path.join(QA_ROOT, name)
        if os.path.islink(link) or os.path.exists(link):
            try:
                os.remove(link)
            except IsADirectoryError:
                pass
        os.symlink(os.path.abspath(target), link)


srv = None
if not LIVE:
    prepare_qa_root()
    Handler = functools.partial(QuietHandler, directory=QA_ROOT)

    class Q(http.server.ThreadingHTTPServer):
        allow_reuse_address = True

    srv = Q(("127.0.0.1", PORT), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()


def main():
    env = dict(os.environ)
    if os.path.isdir(DEPS):
        env["LD_LIBRARY_PATH"] = DEPS + ":" + env.get("LD_LIBRARY_PATH", "")
    with sync_playwright() as p:
        if EXE:
            b = p.chromium.launch(executable_path=EXE, args=["--no-sandbox"], env=env)
        else:
            b = p.chromium.launch(args=["--no-sandbox"], env=env)
        try:
            for fn in (scenario_geom_links, scenario_answer_links):
                try:
                    fn(b)
                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    check(False, "[%s] 예외: %s: %s" % (fn.__name__, type(e).__name__, e))
            try:
                scenario_static_parity()
            except Exception as e:
                import traceback
                traceback.print_exc()
                check(False, "[scenario_static_parity] 예외: %s: %s" % (type(e).__name__, e))
        finally:
            b.close()
    summary = {"mode": TAG, "passed": len(passed), "failed": len(failed), "failures": failed, "checks": passed}
    with open(os.path.join(OUT, TAG + "-summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print("\n=== %s RESULT: %d passed, %d failed ===" % (TAG.upper(), len(passed), len(failed)))
    if failed:
        for f in failed:
            print("  FAILED:", f)
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    finally:
        if srv is not None:
            srv.shutdown()
