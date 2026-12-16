import os
import pytest
from conftest import enter_guest, make_page


def test_load_and_guest_entry_without_critical_errors(mobile, base_url):
    enter_guest(mobile, base_url)
    assert mobile.get_by_role('heading', name='Como usar a English Adventure').is_visible()
    assert mobile.watch.errors == [], mobile.watch.errors


@pytest.mark.parametrize('label, provider', [
    ('Google', 'google'),
    ('Outlook', 'azure'),
    ('iCloud', 'apple'),
])
def test_login_gate_redirects_to_selected_provider(mobile, base_url, label, provider):
    from urllib.parse import parse_qs, urlsplit

    authorize = '**/auth/v1/authorize?*'
    mobile.route(authorize, lambda route: route.fulfill(
        status=200, content_type='text/html', body='<h1>Provedor de teste</h1>'
    ))
    mobile.goto(base_url + '/')
    button = mobile.get_by_role('button', name=label, exact=True)
    button.wait_for(state='visible')
    assert mobile.locator('input[type=email]:visible').count() == 0
    with mobile.expect_request(authorize) as request:
        button.click()
    params = parse_qs(urlsplit(request.value.url).query)
    assert params['provider'] == [provider]
    assert params['redirect_to'] == [base_url + '/']
    if provider == 'azure':
        assert params['scopes'] == ['email']
    mobile.get_by_role('heading', name='Provedor de teste').wait_for()


@pytest.mark.parametrize('w,h', [(390, 800), (768, 900), (1280, 800)])
def test_responsive_no_horizontal_overflow(browser, base_url, w, h):
    ctx, page = make_page(browser, base_url, w, h)
    enter_guest(page, base_url)
    assert page.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 1
    page.get_by_role('button', name='Abrir Biblioteca').click()
    assert page.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 1
    ctx.close()


def test_recovers_after_network_loss(browser, base_url):
    ctx, page = make_page(browser, base_url)
    enter_guest(page, base_url)
    ctx.set_offline(True)
    page.get_by_role('button', name='Abrir Biblioteca').click()
    page.get_by_role('button', name='Voltar ao tutorial').wait_for()
    ctx.set_offline(False)
    page.reload()
    page.wait_for_function('window.EAUB && EAUB.data() && EAUB.data().tracks')
    assert page.is_visible('#btn-guest') or page.get_by_role('heading', name='Como usar a English Adventure').is_visible()
    assert [e for e in page.watch.errors if e.startswith('pageerror')] == []
    ctx.close()


def test_content_failure_does_not_blank_the_app(browser, base_url):
    ctx, page = make_page(browser, base_url)
    page.route('**/content/skills.json', lambda r: r.abort())
    page.goto(base_url + '/')
    page.wait_for_timeout(1500)
    assert page.locator('body').inner_text().strip() != ''   # a tela de entrada continua visível
    ctx.close()


def test_report_problem_opens_validates_and_sends(mobile, base_url):
    sent = []
    mobile.route('**/rest/v1/rpc/report_problem', lambda r: (sent.append(r.request.post_data), r.fulfill(status=204, body='')))
    enter_guest(mobile, base_url)
    mobile.click('#rp-fab')
    assert mobile.is_visible('.rp-bg textarea')
    mobile.click('.rp-bg .primary')                      # vazio: pede uma frase
    assert 'ao menos uma frase' in mobile.inner_text('.rp-bg [role=status]')
    mobile.fill('.rp-bg textarea', 'O áudio da escuta não toca no meu celular')
    mobile.click('.rp-bg .primary')
    mobile.wait_for_selector('text=Recebemos seu aviso')
    assert len(sent) == 1 and 'O áudio da escuta' in sent[0] and '"p_view"' in sent[0]
    assert 'email' not in sent[0].lower()                # nada de dados pessoais no envio
    mobile.wait_for_selector('.rp-bg', state='detached')


def test_recorder_without_microphone_offers_a_way_forward(browser, base_url):
    ctx, page = make_page(browser, base_url, permissions=[])
    page.add_init_script("navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'))")
    enter_guest(page, base_url)
    page.evaluate("JRN.recorder(document.querySelector('#home-root .tutorial-home'), { target: 'Hello', onDone: r => window.__r = r })")
    page.get_by_role('button', name='🎙️ Gravar', exact=True).click()
    page.wait_for_selector('text=continuar sem gravar')
    page.click('text=continuar sem gravar')
    assert page.evaluate('window.__r.noMic') is True
    ctx.close()


def test_recorder_scores_speech_with_fake_microphone(browser, base_url):
    """O gravador (usado também na Fala do teste de nível) grava com microfone falso e pontua com reconhecimento de voz simulado."""
    ctx, page = make_page(browser, base_url)
    page.add_init_script("""window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onresult && this.onresult({ results: [[{ transcript: window.__said || '' }]] }), 300) } stop() { this.onend && this.onend() } abort() {} };""")
    enter_guest(page, base_url)
    page.evaluate("""() => { const T = EAUB.data().place.A2; window.__said = T.speak[0]; const box = document.createElement('div'); box.id = 'spk'; box.style.cssText = 'position:fixed;top:60px;left:0;z-index:99;background:#222;padding:10px'; document.body.append(box); window.__res = null;
      const rec = (b, l, close) => { /* chama a mesma lógica de gravação usada no teste */ JRN.recorder(b, { target: l, label: '🎙️ Gravar', maxSec: 20, onDone: r => { window.__acc = r.acc; } }); }; rec(box, T.speak[0]); }""")
    page.click('#spk >> text=Gravar')
    page.wait_for_timeout(900)
    page.click('#spk >> text=Parar')
    for _ in range(40):
        acc = page.evaluate('window.__acc')
        if acc is not None: break
        page.wait_for_timeout(200)
    assert acc is not None and acc > 0.9
    ctx.close()


def test_security_headers_are_configured():
    from conftest import SITE_HEADERS
    csp = SITE_HEADERS.get('Content-Security-Policy', '')
    for need in ("default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"):
        assert need in csp, f'CSP sem {need}'
    assert "script-src 'self' https://cdn.jsdelivr.net" in csp and "'unsafe-inline'" not in csp.split('style-src')[0]   # nenhum script inline
    assert SITE_HEADERS.get('X-Content-Type-Options') == 'nosniff' and SITE_HEADERS.get('X-Frame-Options') == 'DENY'
    assert 'microphone=(self)' in SITE_HEADERS.get('Permissions-Policy', '')


@pytest.mark.skipif(not os.environ.get('EAUB_PROD_URL'), reason='sem URL de produção')
@pytest.mark.parametrize('path', ['/tests/e2e/conftest.py', '/tools/build-version.mjs', '/supabase/migrations/20261204000005_teacher_premium_contact.sql', '/docs/AUDIT_GUIDE.md', '/netlify.toml', '/.github/workflows/e2e.yml', '/README.md'])
def test_internal_files_are_not_public(browser, path):
    ctx = browser.new_context()
    r = ctx.request.get(os.environ['EAUB_PROD_URL'].rstrip('/') + path)
    assert r.status == 404, f'{path} respondeu {r.status}'
    ctx.close()


def test_tutorial_opens_library_without_today_and_drawer_closes(mobile, base_url):
    enter_guest(mobile, base_url)
    assert mobile.get_by_role('heading', name='Como usar a English Adventure').is_visible()
    assert mobile.locator('#track-drawer').get_attribute('inert') is not None
    mobile.locator('#menu-btn').click()
    assert mobile.locator('#menu-btn').get_attribute('aria-expanded') == 'true'
    mobile.get_by_role('button', name='Recolher menu').click()
    assert mobile.locator('#track-drawer').get_attribute('inert') is not None
    assert mobile.get_by_role('heading', name='Hoje', exact=True).count() == 0
    mobile.get_by_role('button', name='Abrir Biblioteca').click()
    assert mobile.get_by_role('button', name='Voltar ao tutorial').is_visible()
