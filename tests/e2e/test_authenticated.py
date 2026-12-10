"""Só roda com um usuário de teste real (segredos EAUB_TEST_EMAIL / EAUB_TEST_PASSWORD). Login normal do Supabase, sem atalhos."""
import os, pytest
from conftest import make_page

EMAIL, PWD = os.environ.get('EAUB_TEST_EMAIL'), os.environ.get('EAUB_TEST_PASSWORD')
pytestmark = pytest.mark.skipif(not (EMAIL and PWD), reason='sem usuário de teste configurado')


def login(page, base_url):
    page.goto(base_url + '/')
    page.wait_for_function('() => Boolean(window.supabase && window.APP_CONFIG)')
    err = page.evaluate("""async ([e, p]) => { const c = supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY);
      const r = await c.auth.signInWithPassword({ email: e, password: p }); return r.error ? r.error.message : null }""", [EMAIL, PWD])
    assert err is None, 'falha no login do usuário de teste'
    page.reload()
    page.locator('#app:not([hidden]) #btn-out:not([hidden])').wait_for(state='visible')


def test_login_and_progress_persist_in_database(browser, base_url):
    ctx, page = make_page(browser, base_url)
    login(page, base_url)
    page.wait_for_selector('#v-home:not([hidden]), #v-onb:not([hidden])', state='attached')  # o app escolhe a tela inicial depois de carregar o perfil
    page.wait_for_timeout(1500)
    page.evaluate("EAUB.showView('home')")
    page.wait_for_selector('.td-date')
    ok = page.evaluate("""async () => { const r = await EAUB.rpc('log_activity', { p_kind: 'other', p_ref: 'e2e', p_score: 1, p_seconds: 1, p_data: { e2e: true } }); return !r.error }""")
    assert ok
    n = page.evaluate("""async () => { const r = await EAUB.from('activity_log').select('id').eq('item_ref', 'e2e'); return r.data.length }""")
    assert n >= 1
    assert [e for e in page.watch.errors if e.startswith('pageerror')] == []
    ctx.close()


def test_level_challenge_speaking_part_works(browser, base_url):
    """Percorre o Desafio de nível até a parte de Fala e grava (microfone falso, reconhecimento simulado)."""
    ctx, page = make_page(browser, base_url)
    page.add_init_script("""window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onresult && this.onresult({ results: [[{ transcript: window.__said || 'hello' }]] }), 300) } stop() { this.onend && this.onend() } abort() {} };""")
    login(page, base_url)
    page.wait_for_selector('#v-home:not([hidden]), #v-onb:not([hidden])', state='attached'); page.wait_for_timeout(1500)
    page.evaluate("EAUB.showView('place')")
    page.wait_for_selector('#place-root .seg button')
    page.locator('#place-root .seg button').first.click()
    for _ in range(40):                                  # Leitura, Escuta, Escrita: entrega cada parte
        if page.locator('#place-root h2', has_text='4 de 4').count(): break
        opt = page.locator('#place-root .opt')
        if opt.count(): opt.first.click()
        for name in ('Próxima', 'Entregar esta parte'):
            b = page.locator('#place-root button', has_text=name)
            if b.count(): b.first.click(); page.wait_for_timeout(150); break
        else: page.wait_for_timeout(150)
    assert page.locator('#place-root h2', has_text='4 de 4').count() == 1
    page.evaluate("window.__said = document.querySelector('#place-root .sk-en').textContent")
    page.click('#place-root >> text=Gravar')
    page.wait_for_timeout(900)
    page.click('#place-root >> text=Parar')
    page.wait_for_selector('#place-root >> text=Próxima frase', timeout=8000)
    assert [e for e in page.watch.errors if e.startswith('pageerror')] == []
    ctx.close()
