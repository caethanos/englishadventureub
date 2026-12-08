"""Infra dos testes de ponta a ponta (Playwright + pytest). Serve o commit testado e coleta erros críticos."""
import functools, http.server, os, pathlib, threading, urllib.parse
import pytest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = os.environ.get('EAUB_BASE_URL')  # opcional: testar um site publicado em vez do commit local


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


@pytest.fixture(scope='session')
def base_url():
    if BASE: yield BASE.rstrip('/'); return
    h = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f'http://127.0.0.1:{srv.server_address[1]}'
    srv.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])  # microfone falso para testar gravação
        yield b
        b.close()


class Watch:
    """Erros críticos = exceções JS não tratadas + respostas 4xx/5xx do próprio site."""
    def __init__(self, page, origin):
        self.errors = []
        page.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)[:200]))
        def on_resp(r):
            if r.status >= 400 and r.url.startswith(origin):
                self.errors.append(f'http {r.status}: {r.url[len(origin):][:120]}')
        page.on('response', on_resp)


def make_page(browser, base_url, width=390, height=800, **kw):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, **kw)
    page = ctx.new_page()
    page.watch = Watch(page, base_url)
    return ctx, page


@pytest.fixture
def mobile(browser, base_url):
    ctx, page = make_page(browser, base_url)
    yield page
    ctx.close()


@pytest.fixture
def desktop(browser, base_url):
    ctx, page = make_page(browser, base_url, 1280, 800)
    yield page
    ctx.close()


def enter_guest(page, base_url):
    page.goto(base_url + '/')
    page.wait_for_selector('#btn-guest', state='visible')
    page.click('#btn-guest')
    page.wait_for_function('window.EAUB && EAUB.data() && EAUB.data().tracks')
    page.evaluate("EAUB.showView('home')")
    page.wait_for_selector('.td-date')


def solve_listening(page):
    """Responde corretamente ao quiz da Escuta do dia, lendo o gabarito do conteúdo."""
    ans = page.evaluate("""() => {
      const k = Object.keys(localStorage).find(x => x.startsWith('eaub_today_'));
      const id = JSON.parse(localStorage[k]).picks.listen;
      return EAUB.data().tracks.find(t => t.id === 'k-listen').items.find(i => i.id === id).qs.map(q => q.a);
    }""")
    for a in ans:
        page.locator('.td-act .quiz .opt').nth(a).click()
        page.wait_for_timeout(120)
        nxt = page.locator('.td-act .sk-fb button')
        if nxt.count(): nxt.first.click(); page.wait_for_timeout(120)
