import json, sys
sys.path.insert(0, 'tools')
from skills_a import LISTEN, WRITE, SPEAK, GRINGO, HANG
from skills_b import CERT, NEURO, EXAMS
from skills_c import ALEX
from skills_d import PLACE, ROLE
from skills_e import PLACE_HI
PLACE.update(PLACE_HI)
from skills_f import EXTRA
for L, x in EXTRA.items():
    PLACE[L]['read'] += x['read']; PLACE[L]['listen'] += x['listen'] + x['video']; PLACE[L]['speak'] += x['speak']
from skills_g import WRITE_HI, SPEAK_HI
from skills_h import GUIDE, ECHO
from skills_i import LISTEN_I, WRITE_I, SPEAK_I, ROLE_I, VOCAB_I
LISTEN = LISTEN + LISTEN_I; ROLE = ROLE + ROLE_I
WRITE = WRITE + WRITE_HI + WRITE_I; SPEAK = SPEAK + SPEAK_HI + SPEAK_I
tr = json.load(open('content/tracks.json', encoding='utf-8'))
words = {}
for t in tr['tracks']:
    if t['level'] != 'A1': continue
    for s in t['sentences']:
        for k, p in s['v']:
            words.setdefault(k.lower(), (p, s['en']))
ws = list(words.items())
decks = []
for i in range(0, len(ws), 10):
    ch = ws[i:i+10]
    decks.append({"id": f"s-vocab-{i//10+1:02d}", "title": f"Cartões {i+1} a {i+len(ch)}",
                  "cards": [{"w": k, "pt": p, "ex": e} for k, (p, e) in ch]})
decks = decks + VOCAB_I
gr = []
for i in range(0, len(GRINGO), 5):
    ch = GRINGO[i:i+5]
    gr.append({"id": f"s-gringo-{i//5+1:02d}", "title": f"Fala real {i//5+1}", "items": ch})
tracks = [
 {"id": "k-vocab", "kind": "vocab", "title": "Vocabulário", "desc": "Cartões com repetição espaçada, do A1 ao C2.", "items": decks},
 {"id": "k-listen", "kind": "listen", "title": "Escuta", "desc": "Ouça em vários sotaques e responda às perguntas.", "items": LISTEN},
 {"id": "k-write", "kind": "write", "title": "Escrita", "desc": "Escreva textos curtos guiados e veja a correção.", "items": WRITE},
 {"id": "k-speak", "kind": "speak", "title": "Fala", "desc": "Grave, compare com o modelo e receba a nota de pronúncia.", "items": SPEAK},
 {"id": "k-guide", "kind": "guide", "title": "Fala Guiada", "desc": "Crie seu texto com ajuda do sussurro, melhore, grave a fala e envie ao instrutor, com vídeo final.", "items": GUIDE},
 {"id": "k-echo", "kind": "echo", "title": "Ouça, Entenda e Fale", "desc": "Textos que crescem a cada degrau: ouça, entenda e grave sua leitura.", "items": ECHO},
 {"id": "k-cert", "kind": "cert", "title": "Certificados Internacionais", "desc": "TOEFL, IELTS, Cambridge, Duolingo e TOEIC explicados.", "items": CERT},
 {"id": "k-gringo", "kind": "gringo", "title": "Entendendo Gringos", "desc": "Gírias, contrações da fala e sotaques que não aparecem nos livros.", "items": gr},
 {"id": "k-neuro", "kind": "neuro", "title": "Neurociência do Aprendizado", "desc": "Como estudar para lembrar por mais tempo.", "items": NEURO},
 {"id": "k-exam", "kind": "exam", "title": "Simulados de Exames", "desc": "Provas com tempo e nota, no estilo dos exames oficiais.", "items": EXAMS},
 {"id": "k-role", "kind": "roleplay", "title": "Roleplay", "desc": "Escreva em português, veja em inglês, ouça nos sotaques, digite e fale.", "items": ROLE},
 {"id": "k-alex", "kind": "alex", "title": "Fala Comigo!", "desc": "12 ligações para resolver problemas de compra. Obrigatória para concluir o curso.", "required": True, "items": ALEX},
 {"id": "k-hang", "kind": "hang", "title": "Resenha com a Galera", "desc": "Conversas de amigos: ouça, escolha um papel e responda.", "items": HANG, "soon": "Em breve: sala para conversar com outros alunos."},
]
for t in tracks:
    for it in t['items']:
        it['track'] = t['id']
json.dump({"level": "A1", "place": PLACE, "tracks": tracks}, open('content/skills.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for t in tracks: print(t['id'], len(t['items']))
