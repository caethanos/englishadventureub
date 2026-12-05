#!/usr/bin/env python3
"""Gera os mp3 da sua voz masculina (ElevenLabs) para todos os textos em ingles da plataforma.

Uso (no seu computador, na pasta do projeto):
  export ELEVENLABS_API_KEY=...        # sua chave. NUNCA coloque no codigo nem no GitHub.
  export ELEVENLABS_VOICE_ID=...       # o ID da voz que voce criou
  python3 tools/gen_voice.py --dry-run # so conta textos e caracteres (nao gasta nada)
  python3 tools/gen_voice.py           # gera so o que falta e atualiza audio/voz/manifest.json
Depois: git add audio && git commit && git push.
"""
import json, os, re, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'audio', 'voz')
KEYS = {'en', 'w', 'ex', 'audio', 'say', 'text', 'a', 'line'}   # campos que a plataforma le em voz alta

def vkey(t):  # mesma funcao do navegador (FNV-1a 32 bits sobre o texto normalizado)
    t = re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]+", " ", t.lower())).strip()
    h = 0x811c9dc5
    for c in t: h = ((h ^ ord(c)) * 0x01000193) & 0xffffffff
    return f"{h:08x}"

def walk(o, out):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in KEYS and isinstance(v, str) and re.search(r"[A-Za-z]{3}", v) and v.isascii(): out.add(v.strip())
            else: walk(v, out)
    elif isinstance(o, list):
        for v in o: walk(v, out)
    elif isinstance(o, str): pass

def collect():
    s = set()
    for f in ('content/tracks.json', 'content/skills.json'):
        walk(json.load(open(os.path.join(ROOT, f), encoding='utf-8')), s)
    # videos do nivelamento e falas de ligacoes usam 'say'/'en'; frases de fala usam strings soltas:
    sk = json.load(open(os.path.join(ROOT, 'content/skills.json'), encoding='utf-8'))
    for L, v in sk['place'].items():
        for t in v.get('speak', []): s.add(t)
    return sorted(s)

def main():
    texts = collect(); dry = '--dry-run' in sys.argv
    print(len(texts), 'textos,', sum(len(t) for t in texts), 'caracteres')
    if dry: return
    key, voice = os.environ.get('ELEVENLABS_API_KEY'), os.environ.get('ELEVENLABS_VOICE_ID')
    if not key or not voice: sys.exit('Defina ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID.')
    os.makedirs(OUT, exist_ok=True); mp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mp)) if os.path.exists(mp) else {'accents': ['en-US'], 'clips': {}}
    for i, t in enumerate(texts, 1):
        k = vkey(t); fn = k + '.mp3'
        if os.path.exists(os.path.join(OUT, fn)): man['clips'][k] = fn; continue
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64',
            data=json.dumps({'text': t, 'model_id': 'eleven_multilingual_v2'}).encode(), headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try: audio = urllib.request.urlopen(req, timeout=60).read()
        except Exception as e: print('falhou', i, e); continue
        open(os.path.join(OUT, fn), 'wb').write(audio); man['clips'][k] = fn
        if i % 20 == 0: json.dump(man, open(mp, 'w'), indent=0); print(i, '/', len(texts))
    json.dump(man, open(mp, 'w'), indent=0); print('ok:', len(man['clips']), 'clipes')

main()
