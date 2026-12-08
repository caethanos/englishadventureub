#!/usr/bin/env python3
"""Procura credenciais no código atual e em TODO o histórico git. Sai com 1 se achar algo que não seja a chave pública (anon/publishable).
Uso: python3 tools/scan-secrets.py [--no-history]"""
import base64, json, re, subprocess, sys
PAT = {
    'chave privada': r'-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----',
    'GitHub token': r'\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}',
    'Supabase secret': r'\bsb_secret_[A-Za-z0-9_-]{16,}',
    'chave sk_ (Stripe/OpenAI/ElevenLabs)': r'\bsk[_-](?:live|test|proj|ant)?[_-]?[A-Za-z0-9]{24,}',
    'AWS': r'\bAKIA[0-9A-Z]{16}\b',
    'Netlify token': r'\bnfp_[A-Za-z0-9]{20,}',
    'senha em texto': r'(?i)(?:password|passwd|senha)\s*[:=]\s*[\'"][^\'"\s]{6,}[\'"]',
}
JWT = re.compile(r'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}')
def jwt_role(t):
    try:
        p = t.split('.')[1]; p += '=' * (-len(p) % 4); return json.loads(base64.urlsafe_b64decode(p)).get('role')
    except Exception: return '?'
def scan(text, where, out):
    for name, rx in PAT.items():
        for m in re.finditer(rx, text):
            out.add((name, where, m.group(0)[:8] + '…'))
    for m in JWT.finditer(text):
        r = jwt_role(m.group(0))
        if r != 'anon': out.add((f'JWT com role={r}', where, m.group(0)[:10] + '…'))
found = set(); n = 0
files = subprocess.run(['git', 'ls-files'], capture_output=True, text=True).stdout.split()
for f in files:
    if f.startswith(('tests/', 'tools/scan-secrets.py')) or f.endswith(('.png', '.jpg', '.mp3', '.ico')): continue
    try: scan(open(f, encoding='utf-8', errors='ignore').read(), f, found); n += 1
    except OSError: pass
if '--no-history' not in sys.argv:
    h = subprocess.run(['git', 'log', '-p', '--all', '--no-color', '-U0', '--', '.', ':!tests', ':!tools/scan-secrets.py'], capture_output=True, text=True, errors='ignore').stdout
    scan(h, 'histórico git', found)
print(f'{n} arquivos + histórico verificados.')
for a in sorted(found): print('ACHADO:', *a)
sys.exit(1 if found else 0)
