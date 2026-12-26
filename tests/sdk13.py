"""Run only via tests/local_supabase.sh legacy ui. Static build and gateway on loopback."""

import http.server, threading, json, secrets, subprocess, sys, re

from playwright.sync_api import sync_playwright, expect

net, dist = sys.argv[1:]
assert re.fullmatch("study-fixture-[a-f0-9]{12}", net)
bridge = """import json,http.client,sys
service,method,path,headers,body=json.load(sys.stdin)
c=http.client.HTTPConnection('auth:9999' if service=='auth' else 'api:3000',timeout=6)
try:
 c.request(method,path,body.encode(),headers)
 r=c.getresponse()
 print(json.dumps([r.status,r.getheader('Content-Type'),r.read().decode()]))
except OSError:
 print(json.dumps([503,'application/json','{"message":"fixture backend unavailable"}']))
"""


def relay(service, method, path, headers, body):
    data = json.dumps([service, method, path, headers, body])
    return json.loads(
        subprocess.check_output(
            ["docker", "exec", "-i", net + "-bridge", "python", "-c", bridge],
            input=data,
            text=True,
            timeout=10,
        )
    )


events = []


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=dist)

    def log_message(self, *args):
        pass

    def handle_api(self):
        service = self.path.split("/")[1]
        prefix = "/" + service + "/v1"
        if service not in ["auth", "rest"] or not self.path.startswith(prefix + "/"):
            return self.send_error(404)
        headers = {
            k: v
            for k, v in self.headers.items()
            if k.lower()
            in (
                "authorization",
                "prefer",
                "accept",
                "content-type",
                "accept-profile",
                "content-profile",
                "x-client-info",
                "x-supabase-api-version",
            )
        }
        body = self.rfile.read(int(self.headers.get("Content-length", 0))).decode()
        path = self.path[len(prefix) :]
        status, kind, content = relay(service, self.command, path, headers, body)
        events.append((self.command, path.split("?")[0], status))
        self.send_response(status)
        self.send_header("Content-Type", kind or "application/json")
        self.end_headers()
        try:
            self.wfile.write(content.encode())
        except (BrokenPipeError, ConnectionResetError):
            pass  # navigation cancelled

    do_PATCH = do_POST = do_DELETE = handle_api

    def do_GET(self):
        if self.path.startswith(("/rest/", "/auth/")):
            return self.handle_api()
        if self.path == "/settings":
            self.path = "/index.html"
        super().do_GET()


server = http.server.ThreadingHTTPServer(("127.0.0.1", 4193), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = "http://127.0.0.1:4193/settings"


def account():
    cred = dict(
        email=secrets.token_hex(8) + "@example.org", password=secrets.token_hex(12)
    )
    status, _, _ = relay(
        "auth",
        "POST",
        "/signup",
        {"Content-Type": "application/json"},
        json.dumps(cred),
    )
    assert status in (200, 201), status
    return cred


def label(p, t):
    return p.get_by_text(t, exact=True).first


def click(p, t):
    label(p, t).click()


def settled(p):
    label(p, "동기화됨").wait_for()


def name(p):
    return p.locator("input[type=text]").first


def login(p, cred):
    p.goto(base)
    click(p, "로그인 / 회원가입")
    p.locator("input[type=email]").fill(cred["email"])
    p.locator("input[type=password]").fill(cred["password"])
    click(p, "이메일로 로그인")
    label(p, "로그인된 계정").wait_for()
    settled(p)


def save(p, value):
    name(p).fill(value)
    click(p, "저장")
    label(p, "동기화 중").wait_for()


def run(browser):
    a, b = account(), account()
    context = browser.new_context()
    p = context.new_page()
    p.set_default_timeout(8000)
    p.goto(base)
    label(p, "로그인 / 회원가입").wait_for()
    name(p).fill("guest")
    click(p, "저장")
    p.reload()
    expect(name(p)).to_have_value("guest")
    login(p, a)
    expect(name(p)).not_to_have_value("guest")
    save(p, "alpha")
    settled(p)
    p.reload()
    settled(p)
    expect(name(p)).to_have_value("alpha")
    click(p, "로그아웃")
    label(p, "로그인 / 회원가입").wait_for()
    expect(name(p)).to_have_value("guest")
    login(p, b)
    expect(name(p)).not_to_have_value("alpha")
    save(p, "beta")
    settled(p)
    click(p, "로그아웃")
    label(p, "로그인 / 회원가입").wait_for()
    login(p, a)
    expect(name(p)).to_have_value("alpha")
    print("login, reload, A/B/A passed", flush=True)
    tab = context.new_page()
    tab.goto(base)
    settled(tab)
    save(p, "tabs")
    settled(p)
    expect(name(tab)).to_have_value("tabs")
    tab.close()
    print("two tabs passed", flush=True)
    # Interrupt only the newly created, disposable fixture API.
    api = net + "-api"
    subprocess.run(
        ["docker", "stop", "-t", "1", api], check=True, stdout=subprocess.DEVNULL
    )
    try:
        save(p, "pending")
        label(p, "동기화 오류").wait_for(timeout=20000)
        expect(name(p)).to_have_value("pending")
        assert ("PATCH", "/user_study_states", 503) in events
        p.reload()
        label(p, "로그인된 계정").wait_for()
        expect(name(p)).to_have_value("pending")
    finally:
        subprocess.run(["docker", "start", api], check=True, stdout=subprocess.DEVNULL)
    label(p, "동기화됨").wait_for(timeout=25000)
    print("API stopped, pending edit retained across reload, retry passed", flush=True)
    context.set_offline(True)
    save(p, "offline")
    label(p, "동기화 오류").wait_for(timeout=16000)
    context.set_offline(False)
    settled(p)
    other = browser.new_context().new_page()
    login(other, a)
    expect(name(other)).to_have_value("offline")
    print("offline reconnect passed", flush=True)
    save(other, "remote")
    settled(other)
    save(p, "local")
    p.get_by_text("학습 데이터가 서로 다릅니다", exact=False).first.wait_for()
    click(p, "클라우드에서 불러오기")
    click(p, "불러오기")
    expect(name(p)).to_have_value("remote")
    p.on("dialog", lambda d: d.accept())
    context.set_offline(True)
    p.get_by_text("자동 백업 복구", exact=False).first.click()
    expect(name(p)).to_have_value("local")
    print("stale write blocked, pull and offline recovery passed", flush=True)
    assert ("PATCH", "/user_study_states", 200) in events


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    try:
        run(browser)
    finally:
        print(events[-14:], flush=True)
        browser.close()
        server.shutdown()
