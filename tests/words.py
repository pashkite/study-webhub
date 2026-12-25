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
    click("여러 장 추가")
    click("일영 사전")
    search = page.get_by_label("일본어·한자 검색")
    search.fill("リョコウ")
    page.get_by_text("旅行", exact=True).first.wait_for()
    page.get_by_text("travel; trip; journey", exact=False).first.wait_for()
    search.fill("CD player")
    page.get_by_text("ＣＤプレーヤー", exact=True).first.wait_for()
    page.get_by_role("link", name="CC BY-SA 4.0").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.get_by_text("영어 기초 어휘", exact=True).count() == 0
    context.set_offline(True)
    page.reload()
    click("여러 장 추가")
    click("일영 사전")
    search = page.get_by_label("일본어·한자 검색")
    search.fill("リョコウ")
    page.get_by_text("旅行", exact=True).first.wait_for()
    page.get_by_text("travel; trip; journey", exact=False).first.wait_for()
    search.fill("CD player")
    page.get_by_text("ＣＤプレーヤー", exact=True).first.wait_for()
    page.get_by_role("link", name="CC BY-SA 4.0").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not page.evaluate("""async () => (await Promise.all((await caches.keys()).map(async key =>
        (await (await caches.open(key)).keys()).map(r=>r.url)))).flat().some(url=>url.includes('lookup-'))""")
    assert not errors, errors
    browser.close()
