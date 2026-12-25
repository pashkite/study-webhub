"""Run against a local build preview on port 4180."""

from time import perf_counter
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
        assert not page.get_by_text("준비된 자료", exact=True).count()
        page.get_by_text("붙여 넣기", exact=True).first.wait_for()
        start = perf_counter()
        click("단어 검색")
        search = page.get_by_label("영어 검색", exact=True)
        search.fill("experience")
        link = page.get_by_role("link", name="원문 · ko-experience-en-noun-gVI3OfWt")
        link.wait_for()
        assert link.get_attribute("href") == "https://ko.wiktionary.org/wiki/experience"
        print(
            "영어 검색 열기 및 첫 결과 ms",
            offline,
            round((perf_counter() - start) * 1000),
        )
        search.fill("insurance")
        page.get_by_text("보험", exact=True).first.wait_for()
        page.get_by_role("link", name="원문 · 59682:1").wait_for()
        search.fill("economist")
        page.get_by_text("경제학자", exact=True).first.wait_for()
        page.get_by_role("link", name="원문 · 30616:1").wait_for()
        search.fill("apple")
        page.get_by_text("사과", exact=True).first.wait_for()
        assert not page.get_by_text("야구공", exact=True).count()
        page.get_by_text("/ˈæpəɫ/", exact=True).first.wait_for()
        search.fill("오렌지빛")
        page.get_by_text("1. 오렌지", exact=True).wait_for()
        page.get_by_text("2. 오렌지빛", exact=True).wait_for()
        start = perf_counter()
        click("일본어·한자")
        search = page.get_by_label("일본어·한자 검색")
        search.fill("空港")
        page.get_by_text("공항", exact=True).first.wait_for()
        assert (
            page.get_by_role("link", name="원문 · 空港#1")
            .get_attribute("href")
            .startswith("https://ko.wiktionary.org/wiki/")
        )
        print(
            "일본어 전환 및 첫 결과 ms", offline, round((perf_counter() - start) * 1000)
        )
        start = perf_counter()
        for query, expect in [
            ("リョコウ", "旅行"),
            ("CD player", "ＣＤプレーヤー"),
            ("気にしないで", "気にしないで"),
            ("나무", "나무 · 목"),
        ]:
            search.fill(query)
            page.get_by_text(expect, exact=True).first.wait_for()
        print("반복 검색 평균 ms", offline, round((perf_counter() - start) * 250))
        page.get_by_role("link", name="CC BY-SA 4.0").wait_for()
        assert page.evaluate(
            "async()=> (await (await fetch('/rights/wiktionary-upstream.md')).text()).includes('2026-12-19')"
        )
        search.fill("洗濯機")
        page.get_by_text("세탁기", exact=True).first.wait_for()
        page.get_by_role("link", name="원문 · 77632:1").wait_for()
        search.fill("世")
        page.get_by_text("세상 · 세", exact=True).first.wait_for()
        search.fill("鉛筆")
        page.get_by_text("연필", exact=True).first.wait_for()
        page.get_by_role("link", name="원문 · 67785:1").wait_for()
        search.fill("図書館")
        page.get_by_text("도서관", exact=True).first.wait_for()
        assert (
            page.get_by_role("link", name="원문 · 40295:1")
            .get_attribute("href")
            .endswith("ParaWordNo=40295")
        )
        search.fill("丘")
        page.get_by_text("언덕 · 구", exact=True).first.wait_for()
        assert page.evaluate(
            "async()=> (await (await fetch('/rights/CC-BY-SA-4.0.md')).text()).includes('Attribution-ShareAlike')"
        )
        if offline:
            page.get_by_role("dialog").get_by_role(
                "button", name="영어", exact=True
            ).click()
            eng = page.get_by_label("영어 검색", exact=True)
            eng.fill("experience")
            page.get_by_text("카드로 담기", exact=True).first.click()
            click("1장 추가")
            page.reload()
            click("전체 카드 (1)")
            page.get_by_text("experience", exact=True).first.wait_for()
            page.get_by_text(
                "ko-experience-en-noun-gVI3OfWt", exact=False
            ).first.wait_for()
            click("여러 장 추가")
            click("단어 검색")
            eng.fill("experience")
            page.get_by_text("카드로 담기", exact=True).first.click()
            page.get_by_text("모두 이미 있는 카드입니다.", exact=True).wait_for()
            assert page.get_by_role("button", name="추가", exact=True).is_disabled()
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
