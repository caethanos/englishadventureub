"""A trilha é exercitada com dois papéis fictícios, sem tocar no banco real."""
import json
import re
import pytest
from conftest import make_page

MOCK = """
(() => {
  const opts = OPTIONS;
  const D = { state: opts.state || {}, updated_at: 'version-1', writes: 0, conflict: false, fail: false };
  window.testMission = D;
  const session = opts.user ? { user: {id: opts.user, user_metadata: {name:'Aluna Teste'}} } : null;
  const client = {
    auth:{getSession:async()=>({data:{session}}),onAuthStateChange(){}},
    rpc:async()=>({data:!!opts.instructor}),
    from(table){
      let action='read', payload, filters={};
      const q={
        select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},limit(){return q},
        update(v){action='update';payload=v;return q},insert(v){action='insert';payload=v;return q},
        async maybeSingle(){
          if(table!=='mission_progress')return {data:null};
          if(action==='read')return {data:{state:structuredClone(D.state),updated_at:D.updated_at}};
          if(action==='update' && filters.updated_at!==D.updated_at)return {data:null};
          if(D.conflict){
            D.conflict=false;D.state.done=[...new Set([...(D.state.done||[]),6])];
            D.updated_at+='-other';return {data:null};
          }
          D.writes++;D.state=structuredClone(payload.state);D.updated_at+='-next';
          if(D.fail){D.fail=false;return {error:{message:'offline'}};}
          return {data:{updated_at:D.updated_at}};
        },
        then(resolve){resolve({data:table==='personal_track_enrollments'&&!opts.instructor?[{student_label:'Irmã Ana'}]:[]})}
      };return q;
    }
  };
  window.supabase={createClient:()=>client};
})();
"""

def mock_mission(page, base_url, options):
    # Não substituir a biblioteca real na produção: apenas esta resposta do servidor de teste.
    page.add_init_script(MOCK.replace('OPTIONS', json.dumps(options)))
    def html(route):
        response = route.fetch()
        body = re.sub(r'<script src="https://cdn.jsdelivr.net/npm/@supabase/[^>]*></script>', '', response.text())
        route.fulfill(response=response, body=body)
    page.route(base_url + '/missao/', html)


def test_public_mission_matches_theme_and_returns_after_login(mobile, base_url):
    mock_mission(mobile, base_url, {})
    mobile.add_init_script("localStorage.setItem('eaub-theme','light')")
    mobile.goto(base_url+'/missao/')
    assert mobile.get_by_role('link',name='Entrar').get_attribute('href')=='/?voltar=missao'
    assert mobile.locator('html').get_attribute('data-theme')=='light'
    assert mobile.locator('#trilha').is_hidden()


@pytest.mark.parametrize('width', [320, 390, 1280])
def test_mission_resume_and_collapsed_map(browser, base_url, width):
    ctx,page=make_page(browser,base_url,width,840)
    mock_mission(page,base_url,{'user':'student-a','state':{'done':[0], 'blocks':{'1':[0]}}})
    page.goto(base_url+'/missao/')
    page.get_by_role('button',name='Continuar aprendendo').wait_for()
    assert page.locator('#map-details').get_attribute('open') is None
    assert page.locator('#progress-meter').evaluate('(p)=>p.value')==1
    assert page.locator('#s .galaxy-count').inner_text()=='1 de 20 dias concluídos'
    assert page.locator('#s .galaxy-star.done').count()==1
    assert page.locator('#s .galaxy-star.is-current').count()==1
    assert page.get_by_role('heading',name='Dizer onde moro').is_visible()
    assert page.get_by_role('button',name='Praticar · 12 min').get_attribute('aria-current')=='step'
    page.get_by_text('Ver trilha completa',exact=True).click()
    assert page.locator('#map button').count()==20
    assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    page.get_by_role('button',name='Continuar aprendendo').click()
    assert page.locator('#map-details').get_attribute('open') is None
    assert page.watch.errors==[],page.watch.errors
    ctx.close()


def test_mission_conflict_preserves_other_device_and_ack_recovers(mobile,base_url):
    mock_mission(mobile,base_url,{'user':'student-a','state':{'done':[0], 'blocks':{'1':[0]}}})
    mobile.goto(base_url+'/missao/')
    mobile.get_by_role('button',name='Praticar · 12 min').wait_for()
    mobile.evaluate('testMission.conflict=true; testMission.fail=true')
    mobile.locator('textarea').first.fill('I live with the sisters.')
    mobile.get_by_role('button',name='Salvar agora').wait_for()
    assert mobile.evaluate('testMission.state.done.includes(6)')
    mobile.get_by_role('button',name='Salvar agora').click()
    mobile.get_by_text('Progresso salvo na conta.').wait_for()
    assert mobile.evaluate('testMission.writes')==1
    assert mobile.evaluate("Object.values(testMission.state.text).includes('I live with the sisters.')")
    assert mobile.evaluate("JSON.parse(localStorage.getItem('trilha-missao-v2-student-a')).uid")=='student-a'


def test_instructor_preview_does_not_read_or_write_student_cache(mobile,base_url):
    mock_mission(mobile,base_url,{'user':'teacher','instructor':True})
    mobile.add_init_script("localStorage.setItem('trilha-missao-v1',JSON.stringify({uid:'student-a',done:[0],text:{w000:'resposta privada'}}))")
    mobile.goto(base_url+'/missao/')
    mobile.get_by_role('button',name='Visualizar a trilha como aluno').click()
    assert mobile.locator('#progress-meter').evaluate('(p)=>p.value')==0
    mobile.get_by_role('button',name='Praticar · 12 min').click()
    assert mobile.locator('textarea').first.input_value()==''
    mobile.locator('textarea').first.fill('exemplo do instrutor')
    assert mobile.evaluate("JSON.parse(localStorage.getItem('trilha-missao-v1')).text.w000")=='resposta privada'
    assert mobile.evaluate('testMission.writes')==0
    assert mobile.evaluate("localStorage.getItem('trilha-missao-v2-teacher')") is None
