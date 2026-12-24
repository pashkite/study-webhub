"""Exercise an upgrade using two distinct cache versions of the local dist."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    version = b'first'

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != '/sw.js':
            return super().do_GET()
        sw = Path('dist/sw.js').read_bytes().replace(b'app-', b'app-' + self.version + b'-', 1)
        self.send_response(200)
        self.send_header('Content-Type', 'application/javascript')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(sw)


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory='dist')) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx = browser.new_context()
    page = ctx.new_page()
    page.set_default_timeout(6000)
    url = 'http://127.0.0.1:' + str(server.server_port)
    page.goto(url)
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    page.get_by_text('목표 설정 · 시험 추가').click()
    page.locator('input[name=target]').fill('42')
    page.get_by_text('목표 저장').click()
    Handler.version = b'second'
    page.evaluate('async()=>await (await navigator.serviceWorker.ready).update()')
    page.get_by_text('새 버전이 있습니다.', exact=False).wait_for()
    assert page.evaluate('async()=>!!(await navigator.serviceWorker.ready).waiting')
    page.close()
    page = ctx.new_page()
    page.wait_for_timeout(500)
    page.goto(url)
    page.get_by_text('0 / 42 문제',exact=False).first.wait_for(timeout=4000)
    keys = page.evaluate('caches.keys()')
    assert any('app-second-' in k for k in keys) and not any('app-first-' in k for k in keys)
    print('waiting, activation, cleanup and goal persistence passed')
    browser.close()
    server.shutdown()
