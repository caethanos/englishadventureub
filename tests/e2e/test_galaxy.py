"""A identidade visual lê os resultados existentes, sem introduzir novas regras."""
import pytest
from conftest import make_page, enter_guest


@pytest.mark.parametrize('width,theme', [(320, 'light'), (1280, 'dark')])
def test_sentence_constellation_follows_real_result(browser, base_url, width, theme):
    ctx, page = make_page(browser, base_url, width, 850, reduced_motion='reduce')
    page.add_init_script(f"localStorage.setItem('eaub-theme','{theme}')")
    enter_guest(page, base_url)
    target = page.evaluate("""() => {
      const track=EAUB.content().tracks.find(t=>t.level==='A1' && t.sentences.length>1);
      EAUB.openSentenceTrack(track.id); return {en:track.sentences[0].en,total:track.sentences.length};
    }""")
    constellation = page.locator('#v-study .activity-galaxy')
    assert constellation.is_visible()
    assert constellation.locator('.galaxy-label').inner_text()=='Progresso da trilha'
    assert constellation.locator('.galaxy-count').inner_text() == f"0 de {target['total']} frases concluídas"
    assert constellation.locator('.is-current').count() == 1
    page.locator('#inp').fill('zzzz test')
    page.locator('#check').click()
    assert page.locator('#result.fail').is_visible()
    assert constellation.locator('.galaxy-star.done').count() == 0
    page.locator('#inp').fill(target['en'])
    page.locator('#check').click()
    assert page.locator('#result.pass').is_visible()
    assert constellation.locator('.galaxy-count').inner_text() == f"1 de {target['total']} frases concluídas"
    assert page.locator('#v-study .step.done').count() == 1
    assert page.evaluate('document.documentElement.scrollWidth - innerWidth') <= 1
    assert page.watch.errors == [], page.watch.errors
    ctx.close()


def test_skill_constellation_preserves_completion_after_failed_attempt(mobile, base_url):
    enter_guest(mobile, base_url)
    target = mobile.evaluate("""() => {
      const track=EAUB.data().tracks.find(t=>t.kind==='listen' && t.items.some(EAUB.itemOpen));
      const item=track.items.find(EAUB.itemOpen);SKUI.open(track.id,item.id);
      return {id:item.id,track:track.id,total:track.items.filter(EAUB.itemOpen).length};
    }""")
    c = mobile.locator('#sk-root .activity-galaxy')
    assert c.is_visible()
    assert c.locator('.galaxy-count').inner_text() == f"0 de {target['total']} atividades concluídas"
    mobile.evaluate("async t => EAUB.skillSave(t.id,t.track,1,true,{})", target)
    assert c.locator('.galaxy-count').inner_text() == f"1 de {target['total']} atividades concluídas"
    mobile.evaluate("async t => EAUB.skillSave(t.id,t.track,0,false,{})", target)
    assert c.locator('.galaxy-count').inner_text() == f"1 de {target['total']} atividades concluídas"
    assert mobile.locator('#sk-root .activity-galaxy').count() == 1
    assert mobile.watch.errors == [], mobile.watch.errors


@pytest.mark.parametrize('width,theme,accent', [(320,'light','#155b83'),(1280,'dark','#8eddf4')])
def test_entire_site_uses_the_galaxy_identity(browser,base_url,width,theme,accent):
    ctx,page=make_page(browser,base_url,width,850,reduced_motion='reduce')
    page.add_init_script(f"localStorage.setItem('eaub-theme','{theme}')")
    # Use the existing guest fixture; login is otherwise unchanged.
    enter_guest(page,base_url)
    home=page.locator('#home-root .universe-card')
    assert home.is_visible()
    assert home.locator('.universe-title').inner_text()=='My progress'
    assert home.locator('.universe-subtitle').inner_text()=='Meu progresso'
    assert home.locator('.universe-legend li').count()==6
    assert home.locator('.universe-viz').is_visible()
    assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()")==accent
    assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    target=page.evaluate("""() => {
      const t=EAUB.data().tracks.find(t=>t.kind==='listen');
      const items=t.items.filter(EAUB.itemOpen);
      return {track:t.id,item:items[0].id,total:items.length};
    }""")
    page.evaluate("async t=>EAUB.skillSave(t.item,t.track,1,true,{})",target)
    page.evaluate("EAUB.showView('home')")
    expect=round(100/target['total'])
    text=home.locator('.universe-legend li').filter(has_text='Escuta').locator('.universe-value').inner_text()
    assert abs(int(text.rstrip('%'))-expect)<=1
    page.get_by_role('button',name='Abrir Biblioteca').click()
    assert page.locator('#home-root .universe-card').is_visible()
    assert page.locator('.library .tile').count()>0
    assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    page.evaluate("EAUB.showView('prog')")
    assert page.locator('#radar-slot .universe-card').is_visible()
    page.get_by_text('Ver radar de habilidades',exact=True).click()
    assert page.locator('#radar-slot .radar').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    assert page.watch.errors==[],page.watch.errors
    ctx.close()


def test_login_portal_is_decorative_and_preserves_form(mobile,base_url):
    mobile.goto(base_url+'/')
    mobile.locator('#gate').wait_for()
    assert mobile.locator('.galaxy-portal').is_visible()
    mobile.wait_for_function("document.querySelector('.galaxy-portal').width > 0")
    assert mobile.locator('.galaxy-portal').get_attribute('aria-hidden')=='true'
    mobile.locator('#password-email').fill('aluno@example.com')
    assert mobile.locator('#password-email').input_value()=='aluno@example.com'
    assert mobile.get_by_role('button',name='Entrar com Google').is_visible()
    assert mobile.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    assert mobile.watch.errors==[],mobile.watch.errors
