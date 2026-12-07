# Vocabulario por nivel (A1 a C2) lido de tools/vocab_k_*.txt.
# Formato:  "## NIVEL | Tema"  abre um deck;  "palavra|traducao|exemplo"  e um cartao.
# Regras: cada palavra aparece uma so vez em todo o curso (vale a do nivel mais baixo) e o exemplo precisa usar a palavra.
import glob, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']


def _uses(word, ex):
    w, e = word.lower(), ex.lower()
    if w in e: return True
    first = re.split(r"[\s-]+", w)[0]
    return len(first) >= 4 and first[:4] in e  # aceita flexoes (lose/lost, buy/bought nao: revisar a mao)


def build_vocab_k(existing):
    """existing: conjunto de palavras (minusculas) que ja estao em outros decks. Devolve (decks, relatorio)."""
    seen, decks, rep = set(existing), [], {'dup': [], 'sem_uso': [], 'ruins': [], 'por_nivel': {l: 0 for l in LEVELS}}
    parsed = []
    for f in sorted(glob.glob(os.path.join(HERE, 'vocab_k_*.txt'))):
        cur = None
        for n, line in enumerate(open(f, encoding='utf-8'), 1):
            line = line.rstrip('\n')
            if not line.strip(): continue
            if line.startswith('## '):
                lv, theme = [x.strip() for x in line[3:].split('|', 1)]
                if lv not in LEVELS: rep['ruins'].append(f'{os.path.basename(f)}:{n} nivel invalido'); cur = None; continue
                cur = (lv, theme, []); parsed.append(cur); continue
            parts = line.split('|')
            if cur is None or len(parts) != 3 or not all(p.strip() for p in parts):
                rep['ruins'].append(f'{os.path.basename(f)}:{n} linha mal formada: {line[:50]}'); continue
            w, pt, ex = [p.strip() for p in parts]
            if len(ex) > 90: rep['ruins'].append(f'{os.path.basename(f)}:{n} exemplo longo'); continue
            cur[2].append((w, pt, ex))
    parsed.sort(key=lambda d: LEVELS.index(d[0]))  # nivel mais baixo ganha em caso de palavra repetida
    kept = {l: [] for l in LEVELS}
    for lv, theme, cards in parsed:
        keep = []
        for w, pt, ex in cards:
            k = w.lower()
            if k in seen: rep['dup'].append(f'{lv} {w}'); continue
            if not _uses(w, ex): rep['sem_uso'].append(f'{lv} {w}: {ex}')
            seen.add(k); keep.append({'w': w, 'pt': pt, 'ex': ex})
        if keep: kept[lv].append((theme, keep))
    for lv in LEVELS:
        n = 0; pool = []
        def mk(title, cards):
            nonlocal n
            n += 1; rep['por_nivel'][lv] += len(cards)
            d = {'id': f's-vocab-{lv.lower()}-k{n:02d}', 'title': f'{lv} · {title}', 'cards': cards}
            if lv != 'A1': d['level'] = lv  # item sem level e A1
            decks.append(d)
        for theme, keep in kept[lv]:
            if len(keep) >= 7: mk(theme, keep)
            else: pool += keep  # temas que ficaram pequenos depois de descartar repetidas
        for i in range(0, len(pool), 10):
            ch = pool[i:i + 10]
            if len(ch) < 4 and decks and decks[-1]['id'].startswith(f's-vocab-{lv.lower()}-k') and len(decks[-1]['cards']) + len(ch) <= 14:
                decks[-1]['cards'] += ch; rep['por_nivel'][lv] += len(ch)
            else: mk(f'Mais palavras {i // 10 + 1}', ch)
    return decks, rep
