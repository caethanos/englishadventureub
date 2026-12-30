import os
import pytest
from conftest import enter_guest, make_page


def test_load_and_guest_entry_without_critical_errors(mobile, base_url):
    enter_guest(mobile, base_url)
    assert mobile.get_by_role('heading', name='Como usar a English Adventure').is_visible()
    assert mobile.watch.errors == [], mobile.watch.errors


def test_login_gate_shows_one_simple_screen(mobile, base_url):
    mobile.goto(base_url + '/')
    mobile.locator('#btn-google').wait_for(state='visible')
    assert mobile.locator('#password-login-form').is_visible()
    assert mobile.locator('#gate-signup').is_hidden()
    assert mobile.locator('#gate-recovery').is_hidden()
    for removed in ('#btn-ms', '#btn-guest'):
        assert mobile.locator(removed).count() == 0


def test_google_button_opens_google_login(mobile, base_url):
    mobile.route('**/auth/v1/authorize*', lambda route: route.fulfill(body='ok'))
    mobile.goto(base_url + '/')
    with mobile.expect_request('**/auth/v1/authorize*') as request:
        mobile.click('#btn-google')
    assert 'provider=google' in request.value.url


def test_expired_link_explains_what_to_do(mobile, base_url):
    mobile.goto(base_url + '/#error=access_denied&error_code=otp_expired&error_description=expired')
    mobile.get_by_text('Este link venceu ou já foi usado', exact=False).wait_for()


@pytest.mark.parametrize('email, inbox_url', [
    ('aluno@example.com', None),
    ('voce@gmail.com', 'https://mail.google.com/'),
    ('voce@outlook.com', 'https://outlook.live.com/mail/'),
    ('voce@icloud.com', 'https://www.icloud.com/mail/'),
])
def test_recovery_sends_link(mobile, base_url, email, inbox_url):
    mobile.route('**/auth/v1/otp*', lambda route: route.fulfill(json={}))
    mobile.goto(base_url + '/')
    mobile.get_by_role('button', name='Esqueci a senha').click()
    mobile.fill('#gate-email', 'nao-e-um-email')
    mobile.click('#btn-email')
    assert 'e-mail válido' in mobile.inner_text('#gate-note')
    mobile.fill('#gate-email', email)
    with mobile.expect_request('**/auth/v1/otp*') as request:
        mobile.click('#btn-email')
    assert request.value.post_data_json['email'] == email
    mobile.locator('#gate-inbox').wait_for(state='visible')
    assert 'Spam' in mobile.inner_text('#gate-inbox')
    inbox_link = mobile.locator('#gate-mail-link')
    if inbox_url:
        assert inbox_link.get_attribute('href') == inbox_url
    else:
        assert inbox_link.is_hidden()


def test_signup_accepts_password_before_confirming_email(mobile, base_url):
    signup = '**/auth/v1/signup*'
    mobile.route(signup, lambda route: route.fulfill(
        status=200, json={'id': 'signup-test', 'email': 'aluno@example.com'}
    ))
    mobile.goto(base_url + '/')
    mobile.get_by_role('button', name='Primeiro acesso').click()
    mobile.fill('#signup-email', 'aluno@example.com')
    mobile.fill('#signup-password', 'example-password')
    with mobile.expect_request(lambda req: '/auth/v1/signup' in req.url and req.method == 'POST') as request:
        mobile.locator('#password-signup-form').get_by_role('button', name='Criar conta').click()
    payload = request.value.post_data_json
    assert payload['email'] == 'aluno@example.com'
    assert payload['password'] == 'example-password'
    mobile.get_by_text('Confira se recebeu o e-mail de confirmação', exact=False).wait_for()


def test_password_login_posts_credentials_without_requesting_a_link(mobile, base_url):
    token = '**/auth/v1/token?grant_type=password'
    mobile.route(token, lambda route: route.fulfill(
        status=400, json={'code': 'invalid_credentials', 'message': 'Invalid login credentials'}
    ))
    mobile.goto(base_url + '/')
    mobile.fill('#password-email', 'aluno@example.com')
    mobile.fill('#login-password', 'example-password')
    with mobile.expect_request(token) as request:
        mobile.locator('#password-login-form').get_by_role('button', name='Entrar').click()
    assert request.value.post_data_json['email'] == 'aluno@example.com'
    assert request.value.post_data_json['password'] == 'example-password'
    mobile.get_by_text('Não foi possível entrar.', exact=False).wait_for()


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


def test_login_visibility_and_email_follow_the_current_view(mobile, base_url):
    mobile.goto(base_url + '/')
    mobile.fill('#password-email', 'antigo@example.com')
    mobile.fill('#login-password', 'example-password')
    mobile.get_by_role('button', name='Mostrar senha').click()
    assert mobile.locator('#login-password').get_attribute('type') == 'text'
    mobile.get_by_role('button', name='Ocultar senha').click()
    assert mobile.locator('#login-password').get_attribute('type') == 'password'
    mobile.get_by_role('button', name='Esqueci a senha').click()
    assert mobile.locator('#gate-email').input_value() == 'antigo@example.com'
    mobile.fill('#gate-email', 'novo@example.com')
    mobile.get_by_role('button', name='Voltar para Entrar').click()
    assert mobile.locator('#password-email').input_value() == 'novo@example.com'
    assert mobile.locator('#login-password').input_value() == ''
    assert mobile.get_by_role('button', name='Preciso de ajuda').is_visible()


def test_exam_does_not_show_null(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.evaluate("SKUI.open(EAUB.data().tracks.find(t => t.kind === 'exam').id)")
    mobile.get_by_role('button', name='Começar o simulado').wait_for()
    assert 'null' not in mobile.inner_text('#sk-root')


def test_review_opens_and_returns_home(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.get_by_role('button', name='Abrir Revisão').click()
    mobile.get_by_role('heading', name='Revisar palavras').wait_for()
    mobile.get_by_role('button', name='Voltar ao início').click()
    mobile.get_by_role('heading', name='Como usar a English Adventure').wait_for()
