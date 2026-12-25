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
    assert page.get_by_text("사전 검색", exact=True).count()==0
    assert page.get_by_text("영어 기초 어휘", exact=True).count()==0
    context.set_offline(True)
    page.reload()
    click("여러 장 추가")
    assert page.get_by_text("사전 검색", exact=True).count()==0
    assert not page.evaluate("""async () => (await Promise.all((await caches.keys()).map(async key =>
        (await (await caches.open(key)).keys()).map(r=>r.url)))).flat().some(url=>url.includes('lookup-'))""")
    assert not errors,errors
    browser.close()
