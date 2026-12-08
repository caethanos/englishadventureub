"""Coletor de achados do tester: problemas e confusões encontrados, sem derrubar a suíte."""
import json, pathlib
OUT = pathlib.Path(__file__).resolve().parents[1] / '.report' / 'findings.json'


class Findings:
    def __init__(self): self.items, self.seen = [], set()

    def add(self, sev, area, title, detail=''):
        k = (sev, area, title, detail[:80])
        if k in self.seen: return
        self.seen.add(k); self.items.append({'sev': sev, 'area': area, 'title': title, 'detail': detail[:400]})

    def save(self, extra=None):
        OUT.parent.mkdir(parents=True, exist_ok=True)
        order = {'erro': 0, 'confuso': 1, 'melhoria': 2, 'info': 3}
        self.items.sort(key=lambda x: (order.get(x['sev'], 9), x['area']))
        OUT.write_text(json.dumps({'findings': self.items, 'stats': extra or {}}, ensure_ascii=False, indent=2))
