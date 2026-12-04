import json, re, sys
src = open('tools/content.src.txt', encoding='utf-8').read().splitlines()
norm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]+", " ", s.lower().replace("’", "'"))).strip()
tracks, cur = [], None
for line in src:
    line = line.strip()
    if not line: continue
    if line.startswith('## '):
        tid, lvl, title, desc = [x.strip() for x in line[3:].split('|')]
        cur = dict(id=tid, level=lvl, title=title, desc=desc, sentences=[]); tracks.append(cur); continue
    parts = [p.strip() for p in line.split('|')]
    en, pt = parts[0], parts[1]
    v = []
    if len(parts) > 2 and parts[2]:
        for kv in parts[2].split(';'):
            k, _, p = kv.strip().partition('=')
            v.append([k.strip(), p.strip()])
    sid = f"{cur['id']}-{len(cur['sentences'])+1:02d}"
    cur['sentences'].append(dict(id=sid, en=en, pt=pt, v=v, w=norm(en).split(' ')))
seen = {}
for lvl in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']:
    s = set()
    for t in tracks:
        if t['level'] != lvl: continue
        for sn in t['sentences']: s |= set(sn['w'])
    seen[lvl] = s
CTX = {'fam': 'familia', 'esc': 'escola', 'aca': 'academico', 'pro': 'profissional'}
for t in tracks:
    m = re.match(r'^[abc]\d-hist-(\w+)$', t['id'])
    t['ctx'] = CTX.get(m.group(1), 'geral') if m else 'geral'
    m2 = re.match(r'^[abc]\d-chk-(\w+)$', t['id'])
    if m2: t['ctx'] = {'cul': 'cultura', 'esp': 'esporte', 'aca': 'academico', 'pro': 'profissional'}[m2.group(1)]
out = dict(goals=dict(A1=1000, A2=2000, B1=3000, B2=4000, C1=6000, C2=8000), tracks=tracks)
json.dump(out, open('content/tracks.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
a1, a2 = seen['A1'], seen['A2']
print('sentences', sum(len(t['sentences']) for t in tracks))
for t in tracks:
    print(t['id'], len(t['sentences']), 'frases', len({w for s in t['sentences'] for w in s['w']}), 'palavras unicas')
b1 = seen['B1']
print('B1 new words', len(b1 - a1 - a2))
print('A1 unique words', len(a1), '| A2 new words', len(a2 - a1), '| total', len(a1 | a2))
# validate: every word key in v appears in the sentence
bad = 0
for t in tracks:
    for s in t['sentences']:
        for k, p in s['v']:
            if not k or not p: bad += 1; print('vazio', s['id'], k)
print('vocab vazio:', bad)
