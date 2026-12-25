"""Run against a local build preview on port 4180."""

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    context = browser.new_context(viewport={"width": 375, "height": 812})
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "http://localhost:4180/study/english/vocab"

    def click(label):
        page.get_by_text(label, exact=True).first.click()

    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    for offline in (False, True):
        if offline:
            context.set_offline(True)
            page.reload()
        click("여러 장 추가")
        click("단어 검색")
        search = page.get_by_label("영어 검색", exact=True)
        search.fill("apple")
        page.get_by_text("사과", exact=True).first.wait_for()
        assert not page.get_by_text("야구공", exact=True).count()
        page.get_by_text("/ˈæpəɫ/", exact=True).first.wait_for()
        search.fill("오렌지빛")
        page.get_by_text("1. 오렌지", exact=True).wait_for()
        page.get_by_text("2. 오렌지빛", exact=True).wait_for()
        click("일본어·한자")
        search = page.get_by_label("일본어·한자 검색")
        for query, expect in [
            ("リョコウ", "旅行"),
            ("CD player", "ＣＤプレーヤー"),
            ("気にしないで", "気にしないで"),
            ("나무", "나무 · 목"),
        ]:
            search.fill(query)
            page.get_by_text(expect, exact=True).first.wait_for()
        page.get_by_role("link", name="CC BY-SA 4.0").wait_for()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.get_by_text("영어 기초 어휘", exact=True).count() == 0
        assert page.evaluate(
            "async()=> (await (await fetch('/rights/kengdic.tsv')).text()).includes('58856')"
        )
        assert page.evaluate(
            "async()=> (await (await fetch('/rights/MPL-2.0.md')).text()).includes('Mozilla Public License')"
        )
    page.goto("http://localhost:4180/rights/index.html")
    page.get_by_text("사전 출처와 원본 파일", exact=True).first.wait_for()
    assert not page.evaluate("""async () => (await Promise.all((await caches.keys()).map(async key =>
        (await (await caches.open(key)).keys()).map(r=>r.url)))).flat().some(url=>url.includes('lookup-'))""")
    assert not errors, errors
    browser.close()
