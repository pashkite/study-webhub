"""Run against a local build preview with a disposable browser profile."""

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    ctx = browser.new_context(viewport={"width": 375, "height": 812})
    p = ctx.new_page()
    p.set_default_timeout(5500)

    def click(label):
        p.get_by_text(label, exact=True).first.click()

    def state():
        return p.evaluate("""() => new Promise((resolve,reject)=>{
   const db=indexedDB.open("study-webhub")
   db.onsuccess=()=>{
    const r=db.result.transaction("states").objectStore("states").get("study-webhub:v1:state")
    r.onsuccess=()=>resolve(r.result.cache.data.flashcards)
    r.onerror=()=>reject(r.error)
   }
  })""")

    base = "http://localhost:4180/study/"
    p.goto(base + "english/vocab")
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    ctx.set_offline(True)
    for subject, labels in [
        ("english", [("영어 명사 1", 39), ("영어 명사 2", 47)]),
        (
            "japanese",
            [("일본어 명사 " + str(n + 1), k) for n, k in enumerate([36, 36, 51, 51])]
            + [("한자 훈과 음", 47)],
        ),
    ]:
        p.goto(base + subject + "/vocab")
        for title, count in labels:
            click("여러 장 추가")
            click(title)
            click(str(count) + "장 추가")
            p.get_by_role("dialog").wait_for(state="hidden")
        p.reload()
        click("여러 장 추가")
        click(labels[0][0])
        p.get_by_text("모두 이미 있는 카드입니다.", exact=True).wait_for()
        click("취소")
        click("전체 카드 (" + str(sum(x[1] for x in labels)) + ")")
        p.get_by_role("link", name="원문", exact=True).first.wait_for()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    cards = state()
    assert len(cards) == len({r["id"] for r in cards}) == 307
    assert all(
        "카드로 편집" in r["attribution"] and not r.get("example") for r in cards
    )
    p.reload()
    p.get_by_text("여러 장 추가", exact=True).wait_for()
    assert state() == cards
    print("307 offline cards, links, deduplication, IDs and schedules persisted")
    browser.close()
