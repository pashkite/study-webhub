"""Run against a local Vite preview with Supabase disabled."""
from io import BytesIO
from openpyxl import Workbook
from playwright.sync_api import sync_playwright

base = "http://localhost:4180"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
    context = browser.new_context()
    page = context.new_page()
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept("edited") if dialog.type=="prompt" else dialog.accept())
    def go(path):
        page.goto(base + path)
        page.locator("main").wait_for()
    def click(label):
        page.get_by_text(label, exact=True).first.click()
    def upload(name, buf):
        click("CSV · XLSX 가져오기")
        page.locator('.panel input[type=file]').set_input_files(
            {"name":name, "mimeType":"application/octet-stream", "buffer":buf})
        click("1개 추가")
    def state():
        return page.evaluate('''() => new Promise((resolve,reject)=>{
 const db=indexedDB.open("study-webhub")
 db.onsuccess=()=>{
 const request=db.result.transaction("states").objectStore("states").get("study-webhub:v1:state")
 request.onsuccess=()=>resolve(request.result.cache.data)
 request.onerror=()=>reject(request.error)
 }
 })''')
    go("/")
    page.get_by_text("오늘의 학습").wait_for()
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    go("/study/english/vocab")
    upload("words.csv","앞면,뜻\n猫,고양이".encode())
    assert state()["flashcards"][0]["front"] == "猫"
    go("/review")
    page.keyboard.press("Space")
    page.keyboard.press("1")
    assert state()["economy"]["coins"]==20
    click("직전 변경 취소")
    assert state()["economy"]["coins"]==0 and state()["flashcards"][0]["reviewCount"]==0
    click("다시 실행")
    assert state()["flashcards"][0]["dueAt"]
    go("/study/japanese/kanji-quiz")
    book = Workbook()
    book.active.append(["문제","해설","번호","보기1","보기2"])
    book.active.append(["고양이","해설",1,"猫","犬"])
    buf = BytesIO()
    book.save(buf)
    upload("quiz.xlsx",buf.getvalue())
    page.locator("summary").filter(has_text="모의시험").click()
    click("시험 시작")
    page.locator("section.panel").get_by_text("犬",exact=True).click()
    page.reload()
    click("제출")
    assert not state()["progress"]["answers"][0]["correct"]
    page.locator("input[name=wrong]").wait_for()
    page.locator('input[name=wrong]').check()
    click("시험 시작")
    page.locator("section.panel").get_by_text("猫",exact=True).click()
    click("제출")
    assert state()["progress"]["results"][-1]["score"]==100
    print("imports, review undo, resumed exam and retest passed")
    for width,height in [(375,812),(768,1024),(1024,768),(1440,900)]:
        page.set_viewport_size({"width":width,"height":height})
        for path in ["/","/stats","/room","/settings","/study/japanese/kanji-quiz"]:
            go(path)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width,path)
    print("responsive widths passed")
    context.set_offline(True)
    go("/")
    page.get_by_text("오늘의 학습").wait_for()
    go("/room")
    click("방 관리 · 퀘스트 · 반려동물")
    click("모두 보관")
    assert state()["room"]["placed"]==[]
    context.set_offline(False)
    go("/room")
    assert state()["room"]["placed"]==[]
    print("offline navigation and reconnect passed")
    go("/")
    click("과목 추가")
    page.get_by_placeholder("예: 중국어, CS 면접, 한국사").fill("Math")
    page.get_by_role("dialog").get_by_text("과목 추가",exact=True).click()
    assert state()["subjects"][-1]["name"]=="Math"
    go("/study/math/vocab")
    click("이름 수정")
    assert state()["subjects"][-1]["name"]=="edited"
    click("과목 삭제")
    page.get_by_role("dialog").get_by_text("과목 삭제",exact=True).click()
    assert len(state()["subjects"])==2
    go("/study/english/vocab")
    click("전체 카드 (1)")
    click("수정")
    assert state()["flashcards"][0]["front"]=="edited"
    page.get_by_label("edited 삭제").click()
    click("삭제")
    assert not state()["flashcards"]
    click("직전 변경 취소")
    assert state()["flashcards"]
    go("/settings")
    with page.expect_download() as download:
        click("파일로 저장")
    import json
    backup=json.loads(download.value.path().read_bytes())
    backup["data"]["economy"]["coins"]=500
    page.get_by_label("백업 파일 선택").set_input_files({"name":"test.json","mimeType":"application/json","buffer":json.dumps(backup).encode()})
    click("백업으로 바꾸기")
    assert state()["economy"]["coins"]==500
    page.get_by_text("자동 백업 복구").first.wait_for()
    page.get_by_text("자동 백업 복구").first.click()
    page.get_by_text("자동 백업 복구").nth(1).wait_for()
    assert state()["economy"]["coins"]==80
    page.get_by_text("자동 백업 복구").first.click()
    page.get_by_text("자동 백업 복구").nth(2).wait_for()
    assert state()["economy"]["coins"]==500
    go("/room")
    click("상점")
    page.get_by_text("배치 미리보기",exact=True).first.click()
    click("미리보기 닫기")
    assert not state()["room"]["placed"]
    page.get_by_label("원목 의자 150 C에 구매").click()
    assert state()["economy"]["coins"]==350 and state()["room"]["placed"]
    click("보관하기")
    assert not state()["room"]["placed"]
    other=context.new_page()
    other.goto(base+"/room")
    click("원목 의자")
    other.locator("[data-furniture=chair]").first.wait_for(timeout=3000)
    other.close()
    print("subject/card CRUD, restore, furniture and tab propagation passed")
    page.evaluate("() => {IDBDatabase.prototype.transaction=()=>{throw new DOMException('full','QuotaExceededError')}}")
    click("방 관리 · 퀘스트 · 반려동물")
    page.locator('.panel input[type=checkbox]').check()
    page.get_by_text("즉시 백업").wait_for()
    assert not errors,errors
    browser.close()
