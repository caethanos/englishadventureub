"""Converte o junit.xml em relatório consultável (JSON + HTML) ligado ao commit testado. Uso: report.py <junit.xml> <saida> <sha> <branch>"""
import html, json, sys, datetime, pathlib
import xml.etree.ElementTree as ET

junit, out, sha, branch = sys.argv[1:5]
root = ET.parse(junit).getroot()
cases = []
for tc in root.iter('testcase'):
    st, msg = 'passed', ''
    for k in ('failure', 'error', 'skipped'):
        el = tc.find(k)
        if el is not None:
            st = 'skipped' if k == 'skipped' else 'failed'; msg = (el.get('message') or '')[:400]; break
    cases.append({'name': f"{tc.get('classname', '').split('.')[-1]}::{tc.get('name')}", 'status': st, 'seconds': round(float(tc.get('time') or 0), 2), 'message': msg})
n = {s: sum(1 for c in cases if c['status'] == s) for s in ('passed', 'failed', 'skipped')}
rep = {'commit': sha, 'branch': branch, 'generated_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'totals': n, 'ok': n['failed'] == 0, 'tests': cases}
fp = pathlib.Path(junit).parent / 'findings.json'
fd = json.loads(fp.read_text()) if fp.exists() else {'findings': [], 'stats': {}}
rep['findings_summary'] = {k: sum(1 for f in fd['findings'] if f['sev'] == k) for k in ('erro', 'confuso', 'melhoria', 'info')}
d = pathlib.Path(out); d.mkdir(parents=True, exist_ok=True)
(d / 'findings.json').write_text(json.dumps(fd, ensure_ascii=False, indent=2))
frows = ''.join(f"<tr><td>{html.escape(f['sev'])}</td><td>{html.escape(f['area'])}</td><td>{html.escape(f['title'])}</td><td>{html.escape(f['detail'])}</td></tr>" for f in fd['findings'])
(d / 'report.json').write_text(json.dumps(rep, ensure_ascii=False, indent=2))
rows = ''.join(f"<tr class='{c['status']}'><td>{html.escape(c['name'])}</td><td>{c['status']}</td><td>{c['seconds']}s</td><td>{html.escape(c['message'])}</td></tr>" for c in cases)
(d / 'index.html').write_text(f"""<!doctype html><meta charset=utf-8><title>Testes {sha[:7]}</title><style>body{{font:15px system-ui;margin:2rem}}td,th{{padding:4px 10px;border-bottom:1px solid #ddd;text-align:left}}.failed{{background:#fde8e8}}.skipped{{color:#777}}</style>
<h1>{'✅' if rep['ok'] else '❌'} Commit {sha[:7]} ({html.escape(branch)})</h1><p>{rep['generated_at_utc']} · {n['passed']} ok · {n['failed']} falhas · {n['skipped']} ignorados</p>
<table><tr><th>Teste</th><th>Resultado</th><th>Tempo</th><th>Mensagem</th></tr>{rows}</table>
<h2>Achados do tester ({len(fd['findings'])})</h2><p>{html.escape(json.dumps(fd['stats'], ensure_ascii=False))}</p>
<table><tr><th>Tipo</th><th>Área</th><th>Achado</th><th>Detalhe</th></tr>{frows}</table>""")
print(json.dumps(rep['totals']), 'ok' if rep['ok'] else 'FALHOU')
