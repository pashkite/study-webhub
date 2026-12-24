"""Exercise real IndexedDB writes and two stale pages on a throwaway origin."""
from playwright.sync_api import sync_playwright
from time import perf_counter

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx = browser.new_context()
    ctx.add_init_script('delete window.BroadcastChannel')
    page = ctx.new_page()
    page.set_default_timeout(10000)
    base='http://localhost:4180'
    page.goto(base)
    page.locator('main').wait_for()
    page.evaluate("""localStorage.setItem('study-webhub:v1:state',JSON.stringify({
      subjects:[{id:'english',name:'영어',color:'#000000',blocks:[{id:'vocab',title:'카드',type:'flashcard'}]}],
      economy:{coins:123}
    }))""")
    page.goto(base+'/study/english/vocab')
    page.get_by_text('CSV · XLSX 가져오기').click()
    stale=ctx.new_page()
    stale.goto(base)
    stale.get_by_text('목표 설정 · 시험 추가').click()
    stale.locator('input[name=target]').fill('10')
    rows='앞면,뜻\n'+''.join(f'단어{i},'+('내용'*60)+'\n' for i in range(20000))
    page.locator('.panel input[type=file]').set_input_files({'name':'large.csv','mimeType':'text/csv','buffer':rows.encode()})
    button=page.get_by_text('20000개 추가')
    button.wait_for()
    start=perf_counter()
    button.click()
    page.wait_for_function("""()=>new Promise(resolve=>{
    const open=indexedDB.open('study-webhub')
    open.onsuccess=()=>{
    const req=open.result.transaction('states').objectStore('states').get('study-webhub:v1:state')
    req.onsuccess=()=>resolve(req.result?.cache.data.flashcards.length===20000)
    }
    })""")
    print('20k click through persisted read (ms)',round((perf_counter()-start)*1000))
    stale.get_by_text('목표 저장').click()
    stale.get_by_text('즉시 백업').wait_for()
    page.reload()
    page.get_by_text('전체 카드 (20000)').wait_for()
    page.get_by_text('123 C',exact=True).first.wait_for(state='attached')
    print('legacy migration, large reload and stale writer protection passed')
    browser.close()
