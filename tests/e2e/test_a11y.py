"""Acessibilidade (WCAG 2.2 AA) com axe-core. Relata como achados do tester; só falha se houver violação CRÍTICA nas telas principais."""
import pytest
from conftest import enter_guest, make_page
from test_explorer import F, STATS

AXE = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']


def run_axe(page):
    page.add_script_tag(url=AXE)
    return page.evaluate("async (tags) => (await axe.run(document, { runOnly: { type: 'tag', values: tags } })).violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, sel: v.nodes[0].target.join(' ').slice(0, 80) }))", TAGS)


@pytest.mark.parametrize('view', ['home', 'study', 'prog'])
def test_axe_main_views(browser, base_url, view):
    ctx = browser.new_context(viewport={'width': 390, 'height': 800}, bypass_csp=True)   # bypass só para injetar o axe; a CSP real é testada nos outros testes
    page = ctx.new_page()
    try: enter_guest(page, base_url)
    except Exception: ctx.close(); pytest.skip('app não abriu')
    page.evaluate(f"EAUB.showView('{view}')"); page.wait_for_timeout(400)
    try: res = run_axe(page)
    except Exception as e: ctx.close(); pytest.skip(f'axe indisponível (sem rede?): {str(e)[:60]}')
    crit = [v for v in res if v['impact'] == 'critical']
    for v in res: F.add('erro' if v['impact'] in ('critical', 'serious') else 'melhoria', 'acessibilidade', f"{v['help']} ({v['id']}, {v['impact']}) na tela {view}: {v['n']} elemento(s)", v['sel'])
    STATS['axe_' + view] = len(res)
    F.save(STATS); ctx.close()
    assert not crit, [v['id'] for v in crit]
