/* Tela inicial estilo vitrine: destaque do que fazer agora, radar de progresso e fileiras rolantes. */
(function () {
  'use strict';
  const A = () => window.EAUB, el = (...a) => A().el(...a);
  const pt = t => el('small', { class: 'pt', text: t });
  const HUE = { roleplay: 330, alex: 8, vocab: 200, listen: 170, write: 45, speak: 275, cert: 220, gringo: 120, neuro: 300, exam: 20, hang: 350, cul: 285, esp: 150, aca: 215, pro: 30, fam: 340, esc: 55, geral: 195 };
  const LOCKED_SKILLS = ['roleplay', 'alex', 'guide', 'fix'];
  const isGuest = () => !A().uid();
  const sk = () => A().data().tracks, st = () => A().content().tracks;

  const sentStat = t => { const P = A().P(); const done = t.sentences.filter(s => P.prog[s.id] && P.prog[s.id].done).length; return { done, total: t.sentences.length }; };
  const skillStat = t => { const P = A().P(), o = t.items.filter(A().itemOpen); return { done: o.filter(i => P.skill[i.id] && P.skill[i.id].done).length, total: o.length }; };
  const frac = x => (x.total ? x.done / x.total : 0);

  /* ---------- modal simples ---------- */
  function modal(title, body, actions) {
    const bg = el('div', { class: 'modal-bg', role: 'dialog', 'aria-modal': 'true' }), box = el('div', { class: 'modal' });
    const close = () => bg.remove();
    box.append(el('h2', { class: 'sk-h' }, ...title), ...body, el('div', { class: 'actions' }, ...actions(close), el('button', { class: 'ghost small', type: 'button', onclick: close }, 'Close', pt('Fechar'))));
    bg.append(box); bg.onclick = e => { if (e.target === bg) close(); }; document.body.append(bg);
    const f = box.querySelector('button'); if (f) f.focus(); return close;
  }
  function loginModal(what) {
    modal([what, pt('Entre para liberar')], [el('p', { text: 'Entre com sua conta para liberar esta atividade e guardar seu progresso. Use o Google ou seu e-mail e senha.', en: 'Sign in to unlock this activity and save your progress. Use Google or your email and password.' })],
      close => [el('button', { class: 'primary', type: 'button', onclick: () => { close(); A().openLogin(); } }, 'Sign in', pt('Entrar'))]);
  }
  function levelModal(level) {
    modal(['Level ' + level, pt('Nível ' + level)], [el('p', { text: 'Está achando fácil? Aceite o desafio de nível ou libere tudo com o acesso premium.', en: 'Want to skip ahead? Take the placement test or unlock everything with premium access.' })],
      close => [el('button', { class: 'primary', type: 'button', onclick: () => { close(); A().showView('place'); } }, 'Take the challenge', pt('Aceitar o desafio')),
        A().acct.premium === 'requested' ? el('p', { class: 'note', text: 'Pedido de premium enviado. Seu instrutor vai entrar em contato.', en: 'Premium request sent. Your instructor will contact you.' })
          : el('button', { class: 'ghost', type: 'button', onclick: async e => { const btn = e.currentTarget; btn.disabled = true; const { error } = await A().rpc('request_premium'); if (error) { btn.closest('.modal').append(el('p', { class: 'note warn', role: 'status', text: 'Não foi possível enviar o pedido agora. Tente de novo.' })); btn.disabled = false; return; }
            A().acct.premium = 'requested'; A().renderSide(); close(); levelModal(level); } }, '⭐ Activate premium access', pt('Ativar acesso premium'))]);
  }

  /* ---------- cartão ---------- */
  function card(o) {
    const hue = HUE[o.hue] != null ? HUE[o.hue] : 200;
    const b = el('button', { class: 'poster' + (o.locked ? ' locked' : '') + (o.required ? ' req' : ''), type: 'button', style: '--h:' + hue, onclick: o.onclick, 'aria-label': (o.locked ? 'Locked: ' : '') + o.title },
      el('span', { class: 'p-ic', 'aria-hidden': 'true', text: o.locked ? '🔒' : o.icon }),
      o.chip ? el('span', { class: 'p-chip', text: o.chip }) : null,
      el('span', { class: 'p-t', text: o.title }),
      el('span', { class: 'p-s', text: o.sub || '' }));
    if (o.frac != null && !o.locked) { const m = el('span', { class: 'p-bar' }, el('i')); m.firstChild.style.width = Math.round(o.frac * 100) + '%'; b.append(m); }
    return b;
  }
  function tile(o) {
    const hue = HUE[o.hue] != null ? HUE[o.hue] : 200;
    const b = el('button', { class: 'tile' + (o.locked ? ' locked' : '') + (o.star ? ' star' : '') + (o.done ? ' done' : ''), type: 'button', style: '--h:' + hue, onclick: o.onclick, title: o.title, 'aria-label': (o.locked ? 'Locked: ' : '') + o.title + (o.sub ? ', ' + o.sub : '') },
      el('span', { class: 't-ic', 'aria-hidden': 'true', text: o.locked ? '🔒' : (o.done ? '✅' : o.icon) }),
      el('span', { class: 't-tx' }, el('span', { class: 't-t', text: o.title }), el('span', { class: 't-s', text: (o.star ? '⭐ ' : '') + (o.sub || '') })));
    if (o.frac != null && !o.locked) { const m = el('span', { class: 't-bar' }, el('i')); m.firstChild.style.width = Math.round(o.frac * 100) + '%'; b.append(m); }
    return b;
  }
  function levelGroup(level, locked, tiles) {
    return el('details', { class: 'library-level', name: 'library-level' },
      el('summary', null, el('strong', { text: 'Nível ' + level }),
        el('span', { class: 'library-count', text: tiles.length + (tiles.length === 1 ? ' trilha' : ' trilhas') }),
        locked ? el('span', { class: 'library-access', text: '🔒 Premium' }) : null),
      el('div', { class: 'tiles' }, tiles));
  }
  function row(en, ptt, cards, id) {
    const r = el('section', { class: 'nrow', 'aria-label': en });
    const track = el('div', { class: 'nscroll' }, cards);
    const go = d => track.scrollBy({ left: d * track.clientWidth * 0.8, behavior: 'smooth' });
    r.append(el('div', { class: 'nrow-h' }, el('h2', null, en, pt(ptt)), el('div', { class: 'narrows' }, el('button', { type: 'button', 'aria-label': 'Previous', onclick: () => go(-1) }, '‹'), el('button', { type: 'button', 'aria-label': 'Next', onclick: () => go(1) }, '›'))), track);
    if (id) r.id = id; return r;
  }

  /* ---------- radar ---------- */
  function radarData() {
    const by = k => sk().find(t => t.kind === k), f = k => (by(k) ? frac(skillStat(by(k))) : 0), o = A().overall();
    return [['Vocabulary', 'Vocabulário', f('vocab')], ['Listening', 'Escuta', f('listen')], ['Typing', 'Digitação', o.st ? o.sd / o.st : 0], ['Writing', 'Escrita', f('write')], ['Speaking', 'Fala', f('speak')], ['Real calls', 'Ligações', f('alex')]];
  }
  function radar(size) {
    const D = radarData(), n = D.length, c = size / 2, R = size * 0.34, ns = 'http://www.w3.org/2000/svg';
    const mk = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const svg = mk('svg', { viewBox: '0 0 ' + size + ' ' + size, role: 'img', 'aria-label': 'Progress radar: ' + D.map(d => d[0] + ' ' + Math.round(d[2] * 100) + '%').join(', '), class: 'radar' });
    const pt2 = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
    [0.25, 0.5, 0.75, 1].forEach(g => svg.append(mk('polygon', { points: D.map((_, i) => pt2(i, R * g).join(',')).join(' '), class: 'rd-grid' })));
    D.forEach((_, i) => { const [x, y] = pt2(i, R); svg.append(mk('line', { x1: c, y1: c, x2: x, y2: y, class: 'rd-grid' })); });
    svg.append(mk('polygon', { points: D.map((d, i) => pt2(i, R * Math.max(0.03, d[2])).join(',')).join(' '), class: 'rd-area' }));
    D.forEach((d, i) => { const [x, y] = pt2(i, R * Math.max(0.03, d[2])); svg.append(mk('circle', { cx: x, cy: y, r: 4, class: 'rd-dot' })); const [lx, ly] = pt2(i, R + 26); const t = mk('text', { x: lx, y: ly, class: 'rd-lab', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }); t.textContent = d[0]; svg.append(t); });
    return svg;
  }
  function radarCard(compact) {
    const D = radarData();
    return el('div', { class: 'card radarcard' + (compact ? ' compact' : '') }, el('h2', { class: 'sk-h' }, 'My progress', pt('Meu progresso')), radar(compact ? 230 : 300),
      el('ul', { class: 'rd-leg' }, D.map(d => el('li', null, el('b', { text: Math.round(d[2] * 100) + '%' }), ' ' + d[0], pt(d[1])))));
  }
  function universe() {
    try { return window.EAGalaxy?.overview(radarData().map(d => ({ label:d[1], progress:d[2] }))) || null; }
    catch (error) { return null; }
  }
  function radarInto(slot) {
    if (!slot) return;
    const galaxy = universe();
    slot.replaceChildren(...(galaxy ? [galaxy, el('details', { class:'library-level universe-chart-details' },
      el('summary', { text:'Ver radar de habilidades' }), radarCard())] : [radarCard()]));
  }

  /* ---------- o que fazer agora ---------- */
  function todo() {
    const list = [], P = A().P(), g = isGuest(), c = window.JRN.course();
    if (!P.prefs.onb) list.push({ icon: '🧭', title: 'Monte seu plano', sub: 'Responda 3 perguntas', chip: 'Primeiros passos', hue: 'geral', required: true, onclick: () => A().showView('onb') });
    if (!g && !A().acct.contactDone && P.prefs.onb) list.push({ icon: '📇', title: 'Salve seu contato', sub: 'Salve seu contato para o instrutor', chip: 'Obrigatório', hue: 'pro', required: true, onclick: () => {
      const contact = document.querySelector('.contact');
      if (!contact) return;
      const plan = contact.closest('details.library-plan');
      if (plan) plan.open = true;
      contact.scrollIntoView({ block: 'start' });
    } });
    const next = A().nextTrackToDo && A().nextTrackToDo();
    if (next) { const s = sentStat(next); list.push({ icon: '📖', title: next.title, sub: next.level + ' · ' + s.done + '/' + s.total, chip: window.JRN.isPriority(next) ? 'Prioridade' : 'Próxima atividade', hue: next.ctx, frac: frac(s), required: true, onclick: () => A().openSentenceTrack(next.id) }); }
    const alex = sk().find(t => t.kind === 'alex');
    if (alex && c.ad < c.at) { const s = skillStat(alex); list.push({ icon: '📞', title: 'Fala Comigo!', sub: s.done + '/' + s.total + ' ligações obrigatórias', chip: 'Obrigatório', hue: 'alex', frac: frac(s), locked: g, required: true, onclick: () => g ? loginModal('Fala Comigo!') : window.SKUI.open(alex.id) }); }
    return list;
  }

  function home(root) {
    root.textContent = ''; root.classList.add('nfx');
    const g = isGuest(), first = todo()[0];
    const hero = el('section', { class: 'hero' });
    if (first) {
      hero.append(el('div', { class: 'hero-tag', text: first.chip }),
        el('h1', { class: 'hero-t', text: first.title }), el('p', { class: 'hero-s', text: first.sub }),
        el('div', { class: 'actions' }, el('button', { class: 'primary big', type: 'button',
          text: first.frac ? 'Continuar' : 'Começar', onclick: first.onclick })));
    } else {
      hero.append(el('h1', { class: 'hero-t', text: 'Você está em dia' }),
        el('p', { class: 'hero-s', text: 'Escolha uma trilha ou faça o teste de nivelamento.' }));
    }
    root.append(hero);
    const galaxy = universe(); if (galaxy) root.append(galaxy);
    const extra = el('div', { class: 'nfx-extra' }); window.JRN.homeExtra(extra);

    /* mapa: todas as trilhas numa tela */
    const ICON_CTX = { cultura: '🎭', esporte: '⚽', academico: '🎓', profissional: '💼', familia: '🏠', escola: '🏫' };
    const HUE_CTX = { cultura: 'cul', esporte: 'esp', academico: 'aca', profissional: 'pro', familia: 'fam', escola: 'esc' };
    const map = el('section', { class: 'library', 'aria-label': 'Biblioteca de atividades' });
    const skills = sk().filter(t => skillStat(t).total > 0).map(t => { const s = skillStat(t), lock = isGuest() && LOCKED_SKILLS.includes(t.kind); return tile({ icon: window.SKUI.ICON[t.kind], title: t.title, sub: s.done + '/' + s.total, hue: t.kind, frac: frac(s), locked: lock, star: !!t.required, onclick: () => lock ? loginModal(t.title) : window.SKUI.open(t.id) }); });
    skills.push(tile({ icon: '🚀', title: 'Desafio de nível', sub: 'Teste de nivelamento', hue: 'exam', locked: g, onclick: () => g ? loginModal('Challenge') : A().showView('place') }));
    const ai = window.SKUI.aiTrack;
    skills.push(tile({ title: ai.title, sub: 'Disponível em uma campanha futura', hue: 'neuro', locked: true,
      onclick: () => window.SKUI.open(ai.id) }));
    map.append(el('h2', { class: 'library-heading', text: 'Habilidades' }), el('div', { class: 'tiles' }, skills));
    const levels = el('section', { class: 'library-levels', 'aria-labelledby': 'library-levels-title' },
      el('h2', { id: 'library-levels-title', class: 'library-heading', text: 'Trilhas por nível' }));
    A().LV_ORDER.forEach(L => {
      const acc = A().levelAccess(L), tracks = st().filter(t => t.level === L);
      if (!tracks.length) return;
      const prio = new Set(window.JRN.order(tracks.filter(t => acc === 'open')).slice(0, 10).map(t => t.id));
      const cs = tracks.map(t => { const s = sentStat(t), lock = acc !== 'open'; return tile({ icon: ICON_CTX[t.ctx] || '📖', title: t.title.replace(/^História: |^Chunks: /, ''), sub: s.done + '/' + s.total, hue: HUE_CTX[t.ctx] || 'geral', frac: frac(s), locked: lock, star: prio.has(t.id) && window.JRN.isPriority(t), done: s.total && s.done === s.total, onclick: () => lock ? (isGuest() ? loginModal('Level ' + L) : levelModal(L)) : A().openSentenceTrack(t.id) }); });
      levels.append(levelGroup(L, acc !== 'open', cs));
    });
    map.append(levels);
    root.append(map, el('details', { class: 'library-level library-plan' },
      el('summary', { text: 'Plano de estudos e orientações' }), extra), el('details', { class: 'library-level library-progress' },
      el('summary', { text: 'Ver meu progresso' }), radarCard()));
  }
  window.NFX = { home, radarInto, universe, modal, loginModal, levelModal };
})();
