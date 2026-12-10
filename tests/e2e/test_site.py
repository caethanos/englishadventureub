import os
import pytest
from conftest import enter_guest, solve_listening, make_page


def test_load_and_guest_entry_without_critical_errors(mobile, base_url):
    enter_guest(mobile, base_url)
    assert mobile.is_visible('.td-date')
    assert mobile.watch.errors == [], mobile.watch.errors


def test_login_gate_options(mobile, base_url):
    mobile.goto(base_url + '/')
    mobile.wait_for_selector('#btn-guest', state='visible')
    assert mobile.is_visible('#btn-google')
    assert mobile.is_visible('#gate-email-form')
    assert mobile.is_hidden('#btn-ms')  # Microsoft só liga após configurar o provedor
    mobile.fill('#gate-email', 'nao-e-um-email')
    mobile.click('#btn-email')
    assert 'e-mail válido' in mobile.inner_text('#gate-note')


def test_daily_flow_is_guided_and_gated(mobile, base_url):
    enter_guest(mobile, base_url)
    assert mobile.locator('.td-stp').count() == 7
    mobile.click('.td-nav .primary')            # Começar
    assert 'Escuta' in mobile.inner_text('.td-tag')
    assert mobile.is_disabled('#td-next')       # Próximo só depois de concluir
    assert mobile.is_visible('.td-act .quiz .sk-q')  # atividade já aparece, sem clicar em Ouvir
    solve_listening(mobile)
    assert mobile.is_enabled('#td-next')
    mobile.click('#td-next')
    assert 'Leitura' in mobile.inner_text('.td-tag')


def test_step_order_flashcards_penultimate(mobile, base_url):
    enter_guest(mobile, base_url)
    labels = mobile.eval_on_selector_all('.td-stp span', 'e => e.map(x => x.textContent)')
    assert labels[-2] == 'Cartões' and labels[-1] == 'Ligação'


def test_flashcards_session_completes(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.click('.td-stp:nth-child(6)')
    for _ in range(30):
        if mobile.is_enabled('#td-next'): break
        w = mobile.inner_text('.fc-w').strip()
        pt = mobile.evaluate("w => { for (const t of EAUB.data().tracks) for (const d of (t.items||[])) for (const c of (d.cards||[])) if (c.w === w) return c.pt }", w)
        mobile.locator('.fc .opt', has_text=pt).first.click()
        mobile.wait_for_timeout(150)
        btn = mobile.locator('.fc .actions .primary')
        if btn.count(): btn.first.click(); mobile.wait_for_timeout(150)
    assert mobile.is_enabled('#td-next')


def test_pedagogical_feedback_on_wrong_and_right(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.click('.td-nav .primary')
    correct = mobile.evaluate("""() => { const k = Object.keys(localStorage).find(x => x.startsWith('eaub_today_')); const id = JSON.parse(localStorage[k]).picks.listen; return EAUB.data().tracks.find(t => t.id === 'k-listen').items.find(i => i.id === id).qs[0].a }""")
    wrong = 0 if correct != 0 else 1
    mobile.locator('.td-act .quiz .opt').nth(wrong).click()
    mobile.wait_for_timeout(200)
    assert mobile.locator('.td-act .sk-fb, .td-act .opt.bad, .td-act .opt.no').count() > 0  # feedback visível ao errar


def test_portuguese_is_on_demand(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.click('.td-stp:nth-child(2)')        # Leitura
    btn = mobile.locator('.td-act .ptbtn').first
    assert btn.inner_text() == 'Mostrar em português'
    assert mobile.locator('.td-act .ptbox em').first.is_hidden()
    btn.click()
    assert mobile.locator('.td-act .ptbox em').first.is_visible()


def test_audio_playback_is_invoked(mobile, base_url):
    mobile.add_init_script("""window.__spoken = []; const S = window.speechSynthesis;
      if (S) { const o = S.speak.bind(S); S.speak = u => { window.__spoken.push(u.text); try { o(u) } catch (e) {} }; }
      const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__spoken.push('audio:' + (this.src || '').slice(-40)); return P.call(this).catch(() => {}) };""")
    enter_guest(mobile, base_url)
    mobile.click('.td-nav .primary')
    mobile.locator('.td-act button', has_text='Ouvir').first.click()
    mobile.wait_for_timeout(500)
    assert mobile.evaluate('window.__spoken.length') >= 1
    assert mobile.watch.errors == [], mobile.watch.errors


def test_progress_persists_after_reload(mobile, base_url):
    enter_guest(mobile, base_url)
    mobile.click('.td-nav .primary')
    solve_listening(mobile)
    assert mobile.is_enabled('#td-next')
    mobile.reload()
    mobile.wait_for_selector('#btn-guest', state='visible')
    mobile.click('#btn-guest')
    mobile.wait_for_function('window.EAUB && EAUB.data() && EAUB.data().tracks')
    mobile.click('#tutorial-today')
    mobile.wait_for_selector('.td-date')
    assert 'done' in mobile.locator('.td-stp').first.get_attribute('class')


@pytest.mark.parametrize('w,h', [(390, 800), (768, 900), (1280, 800)])
def test_responsive_no_horizontal_overflow(browser, base_url, w, h):
    ctx, page = make_page(browser, base_url, w, h)
    enter_guest(page, base_url)
    for step in (1, 2, 3, 4):
        page.click(f'.td-stp:nth-child({step})')
        page.wait_for_timeout(250)
        over = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        assert over <= 1, f'overflow {over}px no passo {step} em {w}px'
    assert page.is_visible('#td-next')
    ctx.close()


def test_recovers_after_network_loss(browser, base_url):
    ctx, page = make_page(browser, base_url)
    enter_guest(page, base_url)
    ctx.set_offline(True)
    page.click('.td-nav .primary')              # conteúdo é estático: o fluxo segue offline
    page.wait_for_selector('.td-act .quiz')
    ctx.set_offline(False)
    page.reload()
    page.wait_for_function('window.EAUB && EAUB.data() && EAUB.data().tracks')
    assert page.is_visible('#btn-guest') or page.is_visible('#tutorial-today')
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
    page.evaluate("JRN.recorder(document.querySelector('#home-root .td-card'), { target: 'Hello', onDone: r => window.__r = r })")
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


def test_tutorial_leads_to_today_and_drawer_closes(mobile, base_url):
    mobile.goto(base_url + '/')
    mobile.locator('#btn-guest').click()
    assert mobile.get_by_role('heading', name='Como usar a English Adventure').is_visible()
    assert mobile.locator('#track-drawer').get_attribute('inert') is not None
    mobile.locator('#menu-btn').click()
    assert mobile.locator('#menu-btn').get_attribute('aria-expanded') == 'true'
    mobile.get_by_role('button', name='Recolher menu').click()
    assert mobile.locator('#track-drawer').get_attribute('inert') is not None
    mobile.locator('#tutorial-today').click()
    assert mobile.locator('.td-date').is_visible()
