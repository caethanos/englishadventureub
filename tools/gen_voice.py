#!/usr/bin/env python3
"""Gera os áudios da plataforma com a sua voz (ElevenLabs).

Na pasta do projeto, no seu computador:
  python3 tools/gen_voice.py --contar           só conta textos e caracteres (não gasta nada)
  python3 tools/gen_voice.py --amostra          gera 15 áudios para você avaliar a voz
  python3 tools/gen_voice.py --missao           gera só a trilha da missão
  python3 tools/gen_voice.py                    gera tudo o que falta
  python3 tools/gen_voice.py --refazer "texto"  gera de novo um áudio que saiu ruim

O programa pede a chave e o ID da voz. A chave não aparece na tela e não é gravada em nenhum arquivo.
Se preferir, use as variáveis ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID e ELEVENLABS_VOICE_ID_2
(a segunda é opcional: voz do outro personagem nos diálogos).
Pode parar com Ctrl+C e rodar de novo: ele continua de onde parou.
Gravações suas de verdade: ponha em minha-voz/ com a palavra no nome (ship.mp3, sheep.m4a).
"""
import argparse, getpass, html, json, os, re, shutil, sys, time, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'voz')
MANIFEST = os.path.join(OUT, 'manifest.json')
OWN = os.path.join(ROOT, 'minha-voz')
MODEL = os.environ.get('ELEVENLABS_MODEL', 'eleven_v4')
API = os.environ.get('ELEVENLABS_API', 'https://api.elevenlabs.io')


def norm(t):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]+", " ", t.lower())).strip()


def vkey(t):  # mesma função do navegador (FNV-1a de 32 bits sobre o texto normalizado)
    h = 0x811c9dc5
    for c in norm(t):
        h = ((h ^ ord(c)) * 0x01000193) & 0xffffffff
    return f"{h:08x}"


def load(*p):
    with open(os.path.join(ROOT, *p), encoding='utf-8') as f:
        return json.load(f)


def collect(only_mission=False):
    """Devolve {chave: (texto, voz)}, com voz 1 (sua) ou 2 (outro personagem)."""
    out, second = {}, {}

    def add(t, box=out):
        t = re.sub(r'\s+', ' ', t).strip()
        if norm(t):
            box.setdefault(vkey(t), t)

    for t in load('tools', 'textos_missao.json')['textos']:
        add(t)
    if not only_mission:
        def sentences(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k == 'en' and isinstance(v, str): add(v)
                    else: sentences(v)
            elif isinstance(o, list):
                for v in o: sentences(v)

        sentences(load('content', 'tracks.json'))
        sk = load('content', 'skills.json')
        for track in sk['tracks']:
            for it in track['items']:
                for c in it.get('cards', []): add(c['w']); add(c['ex'])
                if it.get('model'): add(it['model'])
                for w in (it.get('words') or []) if track['kind'] == 'guide' else []: add(w[0])
                for s in it.get('secs', []):
                    for q in s['items']:
                        if q.get('audio'): add(q['audio'])
                if isinstance(it.get('en'), str): add(it['en'])
                for x in it.get('items', []):
                    if isinstance(x.get('en'), str): add(x['en'])
                lines, first = it.get('lines', []), None
                for l in lines:
                    who = l.get('who', l.get('w'))
                    first = who if first is None else first
                    add(l['en'], out if who == first else second)

        def place(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k in ('audio', 'say') and isinstance(v, str): add(v)
                    elif k == 'speak' and isinstance(v, list):
                        for t in v: add(t) if isinstance(t, str) else place(t)
                    else: place(v)
            elif isinstance(o, list):
                for v in o: place(v)
        place(sk['place'])
    res = {k: (t, 1) for k, t in out.items()}
    for k, t in second.items(): res.setdefault(k, (t, 2))
    return res


def read_manifest():
    man = {'accents': ['en-US'], 'clips': {}}
    if os.path.exists(MANIFEST):
        with open(MANIFEST, encoding='utf-8') as f: man.update(json.load(f))
    man['clips'] = {k: v for k, v in man['clips'].items() if os.path.exists(os.path.join(OUT, v))}
    return man


def write_file(path, data):  # grava inteiro ou não grava: um corte no meio não deixa áudio quebrado
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f: f.write(data)
    os.replace(tmp, path)


def save_manifest(man):
    man['clips'] = dict(sorted(man['clips'].items()))
    write_file(MANIFEST, json.dumps(man, indent=0).encode())


def use_own(man):
    """Gravações reais valem mais que a voz gerada e são as únicas usadas no treino do ouvido."""
    own = set(man.get('pares', []))
    for f in sorted(os.listdir(OWN)) if os.path.isdir(OWN) else []:
        name, ext = os.path.splitext(f)
        if ext.lower() not in ('.mp3', '.m4a'): continue
        k = vkey(name); dest = k + '-real' + ext.lower()
        shutil.copyfile(os.path.join(OWN, f), os.path.join(OUT, dest))
        man['clips'][k] = dest; own.add(k)
    man['pares'] = sorted(k for k in own if k in man['clips'])


class Stop(Exception):
    pass


def tts(text, voice, key):
    body = json.dumps({'text': text, 'model_id': MODEL, 'language_code': 'en'}).encode()
    if 'multilingual_v2' in MODEL: body = json.dumps({'text': text, 'model_id': MODEL}).encode()
    req = urllib.request.Request(f'{API}/v1/text-to-speech/{voice}?output_format=mp3_44100_64', data=body,
                                 headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=90) as r: data = r.read()
            if len(data) < 200: raise OSError('áudio vazio')
            return data
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]
            if 'quota' in msg: raise Stop('Os créditos acabaram. O que já foi gerado está salvo. Compre mais ou espere a renovação e rode de novo.')
            if e.code in (401, 403): raise Stop('O ElevenLabs recusou a chave. Confira se ela está certa e se tem permissão de Text to Speech.\n' + msg)
            if e.code == 404: raise Stop('Voz não encontrada. Confira o ID da voz.\n' + msg)
            if e.code != 429 and e.code < 500: raise Stop(f'O ElevenLabs recusou o pedido ({e.code}).\n' + msg)
            err = f'erro {e.code}'
        except OSError as e: err = str(e)
        if attempt < 4: time.sleep(float(os.environ.get('ESPERA', 2)) * 2 ** attempt)
    raise Stop('Sem resposta do ElevenLabs depois de 5 tentativas (' + err + '). O que já foi gerado está salvo. Rode de novo mais tarde.')


def listen_page(texts, man):
    rows = ''.join(f'<p><audio controls preload="none" src="audio/voz/{html.escape(man["clips"][k])}"></audio> {html.escape(t)}</p>\n'
                   for k, (t, _) in texts.items() if k in man['clips'])
    page = ('<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>Conferir a voz</title>'
            '<style>body{font:16px sans-serif;max-width:760px;margin:24px auto;padding:0 16px}audio{height:32px;vertical-align:middle}</style>'
            '<h1>Conferir a voz</h1><p>Saiu ruim? Copie o texto e rode: python3 tools/gen_voice.py --refazer "texto"</p>\n' + rows + '</html>')
    write_file(os.path.join(ROOT, 'conferir-voz.html'), page.encode())


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument('--contar', '--dry-run', action='store_true'); ap.add_argument('--amostra', action='store_true')
    ap.add_argument('--missao', action='store_true'); ap.add_argument('--refazer', metavar='TEXTO'); ap.add_argument('--sim', action='store_true', help='não pede confirmação')
    a = ap.parse_args()
    texts = collect(a.missao); man = read_manifest()
    if a.amostra:
        ks = list(collect(True)); extra = [k for k in texts if k not in set(ks)]
        pick = sorted(ks, key=lambda k: -len(texts[k][0]))[:6] + extra[::max(1, len(extra) // 9)][:9]
        texts = {k: texts[k] for k in pick}
    if a.refazer:
        k = vkey(a.refazer)
        if k not in texts: sys.exit('Esse texto não existe na plataforma. Copie igual ao que aparece em conferir-voz.html.')
        texts = {k: texts[k]}
    if a.contar:
        todo = [t for k, (t, _) in texts.items() if k not in man['clips']]
        print(f'{len(texts)} textos, {sum(len(t) for t, _ in texts.values())} caracteres no total.')
        print(f'Falta gerar: {len(todo)} textos, {sum(map(len, todo))} caracteres.')
        return
    os.makedirs(OUT, exist_ok=True); use_own(man)
    todo = [(k, t, v) for k, (t, v) in texts.items() if a.refazer or k not in man['clips']]
    if not todo:
        save_manifest(man); listen_page(collect(a.missao), man); print('Nada a gerar: está tudo pronto.'); return
    print(f'Vou gerar {len(todo)} áudios e gastar cerca de {sum(len(t) for _, t, _ in todo)} créditos, com o modelo {MODEL}.')
    if not a.sim and input('Digite SIM para continuar: ').strip().lower() != 'sim': sys.exit('Cancelado. Nada foi gasto.')
    key = os.environ.get('ELEVENLABS_API_KEY') or getpass.getpass('Cole a chave da API (ela não aparece na tela): ').strip()
    voice = os.environ.get('ELEVENLABS_VOICE_ID') or input('ID da sua voz: ').strip()
    if not key or not re.fullmatch(r'[A-Za-z0-9]+', voice): sys.exit('Faltou a chave ou o ID da voz.')
    second = os.environ.get('ELEVENLABS_VOICE_ID_2') or voice
    n = 0
    try:
        for n, (k, t, v) in enumerate(todo, 1):
            fn = k + '.mp3'
            write_file(os.path.join(OUT, fn), tts(t, voice if v == 1 else second, key)); man['clips'][k] = fn
            if n % 20 == 0 or n == len(todo): save_manifest(man); print(f'{n} de {len(todo)}', flush=True)
        print('Pronto. Abra conferir-voz.html para ouvir.')
    except KeyboardInterrupt: print('\nParado. O que já foi gerado está salvo.')
    except Stop as e: print('\n' + str(e)); sys.exitcode = 1
    finally:
        save_manifest(man); listen_page(collect(a.missao), man)
    if getattr(sys, 'exitcode', 0): sys.exit(1)


if __name__ == '__main__':
    main()
