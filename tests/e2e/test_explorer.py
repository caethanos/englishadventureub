"""Tester: audita todo o conteúdo e percorre todas as atividades da plataforma, anotando erros, confusões e melhorias.
Roda como visitante (A1–B1 abertos) e, com EAUB_TEST_EMAIL/EAUB_TEST_PASSWORD, como aluno premium (A1–C2 e atividades que exigem login)."""
import json, os, pathlib, re
import pytest
from conftest import ROOT, make_page, enter_guest
from findings import Findings

F = Findings()
MISS_PT = {}
STATS = {}
SK = json.loads((ROOT / 'content/skills.json').read_text(encoding='utf-8'))
TR = json.loads((ROOT / 'content/tracks.json').read_text(encoding='utf-8'))
EMAIL, PWD = os.environ.get('EAUB_TEST_EMAIL'), os.environ.get('EAUB_TEST_PASSWORD')
LV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']


def qlist(it):
    return it.get('qs') or []


def test_static_content_audit():
    ids, nq, nitems = {}, 0, 0
    for t in SK['tracks']:
        for it in t['items']:
            nitems += 1
            i = it.get('id'); ref = f"{t['id']}/{i}"
            if not i: F.add('erro', 'conteúdo', 'Atividade sem id', t['id']); continue
            if i in ids: F.add('erro', 'conteúdo', 'ID repetido', f'{ref} e {ids[i]}')
            ids[i] = ref
            if not (it.get('title') or it.get('sit')): F.add('erro', 'conteúdo', 'Atividade sem título', ref)
            lvl = it.get('level') or ''
            for qi, q in enumerate(qlist(it)):
                nq += 1
                o = q.get('o') or []
                if len(o) < 2: F.add('erro', 'conteúdo', 'Pergunta com menos de 2 opções', f'{ref} q{qi+1}')
                if not isinstance(q.get('a'), int) or not (0 <= q['a'] < len(o)): F.add('erro', 'conteúdo', 'Gabarito fora das opções', f'{ref} q{qi+1}')
                if len(set(x.strip().lower() for x in o)) != len(o): F.add('erro', 'conteúdo', 'Opções repetidas na pergunta', f'{ref} q{qi+1}: {o}')
                if lvl in ('A1', 'A2', 'B1') and not q.get('qpt'): F.add('melhoria', 'conteúdo', 'Pergunta sem tradução (qpt) em nível básico', f'{ref} q{qi+1}')
                if not (q.get('q') or '').strip(): F.add('erro', 'conteúdo', 'Pergunta vazia', f'{ref} q{qi+1}')
            if t['kind'] in ('listen', 'hang', 'alex') and not it.get('lines'): F.add('erro', 'conteúdo', 'Diálogo sem falas', ref)
            for ln in it.get('lines') or []:
                if not (ln.get('en') or '').strip(): F.add('erro', 'conteúdo', 'Fala vazia', ref)
                elif not ln.get('pt'): MISS_PT.setdefault(t['title'], []).append(ref)
            if t['kind'] == 'write':
                if not it.get('model'): F.add('melhoria', 'conteúdo', 'Escrita sem texto-modelo para comparar', ref)
                if not it.get('min') or it['min'] < 1: F.add('confuso', 'conteúdo', 'Escrita sem mínimo de palavras definido', ref)
            if t['kind'] == 'vocab':
                for c in it.get('cards') or []:
                    if not c.get('w') or not c.get('pt'): F.add('erro', 'conteúdo', 'Cartão de vocabulário incompleto', f"{ref}: {c}")
                if len(it.get('cards') or []) < 3: F.add('confuso', 'conteúdo', 'Baralho com menos de 3 cartões', ref)
            if t['kind'] == 'exam':
                for s in it.get('secs') or []:
                    for q in s.get('items') or []:
                        nq += 1
                        if not (0 <= q.get('a', -1) < len(q.get('o') or [])): F.add('erro', 'conteúdo', 'Simulado: gabarito fora das opções', f"{ref} {s['name']}")
    for tt, refs in MISS_PT.items():
        F.add('melhoria', 'conteúdo', f'“{tt}”: falas sem tradução para o botão “Mostrar em português” em {len(set(refs))} atividades ({len(refs)} falas)', 'ex.: ' + ', '.join(sorted(set(refs))[:3]))
    # frases
    sid = set(); ns = 0
    for t in TR['tracks']:
        for s in t['sentences']:
            ns += 1
            if s['id'] in sid: F.add('erro', 'conteúdo', 'Frase com ID repetido', s['id'])
            sid.add(s['id'])
            if not s.get('en', '').strip() or not s.get('pt', '').strip(): F.add('erro', 'conteúdo', 'Frase sem inglês ou português', s['id'])
            if not s.get('w'): F.add('confuso', 'conteúdo', 'Frase sem lista de palavras', s['id'])
    # arquivos e links do index
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    for ref in re.findall(r'(?:src|href)="([^"#]+)"', html):
        if ref.startswith(('http', 'mailto', 'data:', 'tel:')): continue
        if not (ROOT / ref.split('?')[0]).exists(): F.add('erro', 'links', 'Arquivo referenciado no index não existe', ref)
    for p in ROOT.glob('js/*.js'):
        for u in re.findall(r"https?://[^\s'\"`)]+", p.read_text(encoding='utf-8')):
            if u.startswith('http://') and 'w3.org' not in u: F.add('confuso', 'links', 'Link sem https', f'{p.name}: {u[:80]}')
    man = json.loads((ROOT / 'audio/voz/manifest.json').read_text())
    if not man.get('clips'):
        F.add('melhoria', 'áudio', 'Nenhum áudio gravado publicado: todo o som depende da voz do navegador/aparelho', 'audio/voz/manifest.json sem clips. Qualidade e sotaque variam por aparelho; alguns celulares não têm voz em inglês instalada.')
    STATS.update(atividades=nitems, perguntas=nq, frases=ns)


def sweep(page, base_url, logged):
    seen_err = len(page.watch.errors)
    opened = skipped = 0
    for t in SK['tracks']:
        gated = t['kind'] in ('roleplay', 'alex', 'guide', 'fix')
        if gated and not logged:
            F.add('info', 'jornada', f"“{t['title']}” exige login (visitante vê um aviso)", 'esperado; verificado só com o aluno de teste')
            skipped += 1; continue
        n = len(t['items']); idx = list(range(n)) if os.environ.get('EAUB_FULL') else sorted(set([0, n // 2, n - 1] + ([1, 2] if n > 3 else [])))  # EAUB_FULL=1: todas as atividades (rodada noturna)
        for k in idx:
            it = t['items'][k]; ref = f"{t['id']}/{it['id']}"
            lvl = it.get('level') or 'A1'
            if lvl in ('B2', 'C1', 'C2') and not logged: skipped += 1; continue
            try:
                page.evaluate('([a, b]) => SKUI.open(a, b)', [t['id'], it['id']])
                page.wait_for_timeout(250)
                if logged and lvl in ('B2', 'C1', 'C2') and (not page.locator('#v-skill').is_visible() or page.locator('.modal, [role=dialog]').count()):
                    F.add('erro', 'acesso', f'Conta premium bloqueada em {lvl}', ref); page.keyboard.press('Escape'); continue
                area = page.locator('#sk-root .sk-area')
                if not area.count() or not area.inner_text().strip():
                    F.add('erro', 'jornada', 'Atividade abriu vazia', ref); continue
                txt = area.inner_text()
                if re.search(r'undefined|\bNaN\b|\[object', txt): F.add('erro', 'jornada', 'Texto quebrado na tela (undefined/NaN)', f'{ref}: {txt[:80]}')
                over = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
                if over > 1: F.add('erro', 'responsivo', f'Rolagem horizontal de {over}px no celular', ref)
                btns = page.locator('#sk-root .sk-area button:visible').count()
                if btns == 0 and t['kind'] != 'neuro': F.add('confuso', 'jornada', 'Atividade sem nenhum botão visível: o aluno não sabe o que fazer', ref)
                # clica em todos os "Ouvir" para detectar falha de áudio
                for b in page.locator('#sk-root .sk-area button', has_text=re.compile('Ouvir|Escutar|▶|🔊')).all()[:3]:
                    try: b.click(timeout=1500)
                    except Exception as e: F.add('erro', 'áudio', 'Botão de áudio não responde', f'{ref}: {str(e)[:80]}')
                # resolve o quiz com o gabarito
                qs = qlist(it)
                if qs and page.locator('#sk-root .quiz .opt').count():
                    for q in (qs[:1] if t['kind'] == 'echo' else qs):  # em “Ouça, Entenda e Fale” concluir exige gravar a voz
                        o = page.locator('#sk-root .quiz .opt')
                        want = q['o'][q['a']].strip()
                        hit = o.filter(has_text=re.compile('^\\s*' + re.escape(want) + '\\s*$'))  # as opções podem vir embaralhadas
                        if not hit.count(): F.add('erro', 'jornada', 'A resposta correta não aparece entre as opções da tela', f'{ref}: {want[:40]}'); break
                        hit.first.click(); page.wait_for_timeout(450)
                        nx = page.locator('#sk-root .quiz .sk-fb button')
                        if nx.count(): nx.first.click(); page.wait_for_timeout(100)
                    if t['kind'] != 'echo' and not page.locator('#sk-root .praise, #sk-root .sk-score.ok').count():
                        F.add('erro', 'jornada', 'Todas as respostas corretas e a atividade não concluiu', ref)
                    if t['kind'] != 'echo' and not page.locator('#sk-root button', has_text=re.compile('Próxima|próxima')).count():
                        F.add('confuso', 'jornada', 'Ao concluir não aparece botão para a próxima atividade', ref)
                opened += 1
            except Exception as e:
                F.add('erro', 'jornada', 'Falha ao percorrer atividade', f'{ref}: {str(e)[:120]}')
    for e in page.watch.errors[seen_err:]: F.add('erro', 'console', 'Erro técnico durante a varredura', e)
    return opened, skipped


def tabs_and_links(page):
    for v in ['home', 'study', 'prog', 'recs', 'place', 'onb']:
        try:
            page.evaluate(f"EAUB.showView('{v}')"); page.wait_for_timeout(300)
            vis = page.locator(f'#v-{v}').is_visible()
            if v == 'onb' and not vis: continue  # some vezes redireciona para home após o questionário
            if not vis and v == 'place' and page.locator('.modal, [role=dialog]').count(): F.add('info', 'jornada', 'Desafio pede login ao visitante (esperado)', ''); page.keyboard.press('Escape'); continue
            if not vis: F.add('erro', 'jornada', f'Tela “{v}” não abre', '')
            elif not page.locator(f'#v-{v}').inner_text().strip(): F.add('erro', 'jornada', f'Tela “{v}” abre vazia', '')
            over = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            if over > 1: F.add('erro', 'responsivo', f'Rolagem horizontal de {over}px na tela {v}', '')
        except Exception as e: F.add('erro', 'jornada', f'Falha ao abrir tela {v}', str(e)[:100])
    links = page.evaluate("[...document.querySelectorAll('a[href]')].map(a => [a.href, a.textContent.trim().slice(0,30), a.target, a.rel])")
    for href, txt, tgt, rel in links:
        if href.startswith('http') and tgt == '_blank' and 'noopener' not in rel: F.add('melhoria', 'links', 'Link externo sem rel=noopener', f'{txt}: {href[:70]}')
        if href.endswith('#') or href.startswith('javascript:'): F.add('confuso', 'links', 'Link que não leva a lugar nenhum', f'{txt}')
    STATS['links_na_tela'] = len(links)


def test_guest_sweep(browser, base_url):
    ctx, page = make_page(browser, base_url)
    enter_guest(page, base_url)
    o, s = sweep(page, base_url, False)
    tabs_and_links(page)
    STATS.update(visitante_abertas=o, visitante_puladas=s)
    # tamanho mínimo de toque e legibilidade no celular
    small = page.evaluate("[...document.querySelectorAll('button:not([hidden])')].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 32 || b.getBoundingClientRect().width < 32)).length")
    if small > 8: F.add('melhoria', 'acessibilidade', f'{small} botões com menos de 32px na tela inicial (difíceis de tocar no celular)', '')
    ctx.close(); F.save(STATS)


@pytest.mark.skipif(not (EMAIL and PWD), reason='sem usuário de teste')
def test_premium_sweep(browser, base_url):
    ctx, page = make_page(browser, base_url)
    page.goto(base_url + '/')
    page.wait_for_function('window.supabase && window.APP_CONFIG')
    err = page.evaluate("""async ([e, p]) => { const c = supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY);
      const r = await c.auth.signInWithPassword({ email: e, password: p }); return r.error ? r.error.message : null }""", [EMAIL, PWD])
    assert err is None
    page.reload(); page.wait_for_function('window.EAUB && EAUB.uid && EAUB.uid()')
    page.wait_for_selector('#v-home:not([hidden]), #v-onb:not([hidden])', state='attached'); page.wait_for_timeout(1500)
    page.evaluate("EAUB.showView('home')")
    o, s = sweep(page, base_url, True)
    tabs_and_links(page)
    STATS.update(premium_abertas=o, premium_puladas=s)
    ctx.close(); F.save(STATS)
