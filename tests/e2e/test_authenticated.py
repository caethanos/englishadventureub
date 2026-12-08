"""Só roda com um usuário de teste real (segredos EAUB_TEST_EMAIL / EAUB_TEST_PASSWORD). Login normal do Supabase, sem atalhos."""
import os, pytest
from conftest import make_page

EMAIL, PWD = os.environ.get('EAUB_TEST_EMAIL'), os.environ.get('EAUB_TEST_PASSWORD')
pytestmark = pytest.mark.skipif(not (EMAIL and PWD), reason='sem usuário de teste configurado')


def login(page, base_url):
    page.goto(base_url + '/')
    page.wait_for_function('window.supabase && window.APP_CONFIG')
    err = page.evaluate("""async ([e, p]) => { const c = supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY);
      const r = await c.auth.signInWithPassword({ email: e, password: p }); return r.error ? r.error.message : null }""", [EMAIL, PWD])
    assert err is None, 'falha no login do usuário de teste'
    page.reload()
    page.wait_for_function('window.EAUB && EAUB.uid && EAUB.uid()')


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
