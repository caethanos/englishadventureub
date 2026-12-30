/* Revisar palavras: mostra os cartões que o aluno errou no Vocabulário, no dia certo de rever.
   O aluno lembra a palavra em inglês antes de ver a resposta. O banco calcula a próxima data. */
(function () {
  'use strict';
  const A = () => window.EAUB, el = (...a) => A().el(...a), LIMIT = 10;
  const btn = (text, onclick, primary) => el('button', { type: 'button', class: primary ? 'primary' : 'ghost', text, onclick });

  async function due() {
    const { data, error } = await A().rpc('recall_due', { p_limit: 100 });
    if (error) throw error;
    return data || [];
  }

  async function render(root) {
    const box = el('section', { class: 'card review', 'aria-live': 'polite' }), show = (...k) => box.replaceChildren(...k.flat().filter(Boolean));
    root.replaceChildren(el('h1', { text: 'Revisar palavras' }), box);
    if (!A().uid()) { show(el('p', { text: 'Entre com sua conta para guardar e rever as palavras que você errou.' }), btn('Entrar', A().openLogin, true)); return; }
    show(el('p', { text: 'Buscando suas palavras…' }));
    let cards;
    try { cards = await due(); } catch { show(el('p', { class: 'note warn', text: 'Não consegui buscar suas palavras.' }), btn('Tentar novamente', () => render(root), true)); return; }
    if (!cards.length) {
      show(el('p', { text: 'Nenhuma palavra para rever hoje.' }),
        el('p', { class: 'mini', text: 'Quando você erra uma palavra no Vocabulário, ela vem para cá e volta no dia certo de rever.' }));
      return;
    }
    const list = cards.slice(0, LIMIT), total = list.length, again = [];
    let i = 0, right = 0;
    const remembered = new Set();
    function galaxy() {
      window.EAGalaxy?.after(box.firstElementChild, list.slice(0, total).map(c => remembered.has(c.id)), {
        current: i < list.length ? list.slice(0, total).findIndex(c => c.id === list[i].id) : -1,
        label: 'Constelação da revisão', unit: 'palavras lembradas'
      });
    }

    function next() {
      i++;
      if (i < list.length) ask(); else if (again.length) { list.push(...again.splice(0)); ask(); } else end();
    }
    function ask() {
      const c = list[i], extra = i >= total;
      const head = btn('Mostrar resposta', () => answer(c, extra), true);
      show(el('p', { class: 'mini', text: extra ? 'Mais uma vez, para fixar' : 'Palavra ' + (i + 1) + ' de ' + total }),
        el('p', { class: 'review-pt', text: c.back }),
        el('p', { text: 'Como se diz em inglês? Tente falar em voz alta antes de ver.' }),
        el('div', { class: 'actions' }, head));
      galaxy();
      head.focus({ preventScroll: true });
    }
    function answer(c, extra) {
      const hear = () => A().speak(c.front, 0.8), msg = el('p', { class: 'mini', role: 'status' });
      const rate = ok => async () => {
        if (extra) { next(); return; }
        actions.querySelectorAll('button').forEach(b => { b.disabled = true; });
        msg.textContent = 'Salvando…';
        try {
          const { error } = await A().rpc('recall_review', { p_id: c.id, p_ok: ok });
          if (error) throw error;
          if (ok) { right++; remembered.add(c.id); } else again.push(c);
          next();
        } catch {
          msg.textContent = 'Não consegui salvar. Confira a internet e toque de novo.';
          actions.querySelectorAll('button').forEach(b => { b.disabled = false; });
        }
      };
      const first = extra ? btn('Continuar', rate(true), true) : btn('Lembrei', rate(true), true);
      const actions = el('div', { class: 'actions' }, first, extra ? null : btn('Ainda não', rate(false)));
      show(el('p', { class: 'mini', text: c.back }),
        el('p', { class: 'review-en', lang: 'en', text: c.front }),
        c.example ? el('p', { lang: 'en', text: c.example }) : null,
        el('div', { class: 'actions' }, btn('Ouvir a palavra', hear), c.example ? btn('Ouvir a frase', () => A().speak(c.example, 0.8)) : null),
        el('p', { text: 'Repita em voz alta. Você tinha lembrado?' }), actions, msg);
      galaxy();
      first.focus({ preventScroll: true });
      hear();
    }
    function end() {
      const left = cards.length - total;
      show(el('h2', { text: 'Revisão feita' }),
        el('p', { text: 'Você lembrou ' + right + ' de ' + total + (total === 1 ? ' palavra.' : ' palavras.') }),
        el('p', { class: 'mini', text: 'As que você lembrou voltam daqui a alguns dias. As outras voltam amanhã.' }),
        left > 0 ? el('div', { class: 'actions' }, btn(left === 1 ? 'Rever mais 1' : 'Rever mais ' + Math.min(left, LIMIT), () => render(root), true)) : null);
      galaxy();
    }
    ask();
  }

  /* Na página inicial, diz quantas palavras há para hoje. */
  async function count(slot) {
    if (!A().uid()) return;
    try {
      const n = (await due()).length;
      slot.textContent = n ? (n === 1 ? '1 palavra para rever hoje.' : n + ' palavras para rever hoje.') : 'Nenhuma palavra para hoje.';
    } catch { /* o texto padrão continua */ }
  }
  window.REVIEW = { render, count };
})();
