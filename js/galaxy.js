/* Universo vivo: uma representação visual somente-leitura dos resultados existentes. */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const MAX_STARS = 24;

  // Cada estrela é uma atividade; trilhas longas são agrupadas sem arredondar o progresso.
  // A posição do grupo não depende de acertos, tentativas ou da atividade selecionada.
  function model(entries, current = -1) {
    const total = entries.length, count = Math.min(total, MAX_STARS);
    const done = entries.filter(Boolean).length;
    const stars = Array.from({ length: count }, (_, i) => {
      const start = Math.floor(i * total / count), end = Math.floor((i + 1) * total / count);
      const completed = entries.slice(start, end).filter(Boolean).length;
      return {
        start, end, completed, size: end - start,
        active: current >= start && current < end,
        state: completed === end - start ? 'done' : completed ? 'partial' : 'pending',
        x: count === 1 ? 160 : 15 + 290 * i / (count - 1),
        y: 26 + Math.sin(i * 1.41 + .4) * 10 + Math.cos(i * .5) * 4,
      };
    });
    return { total, done, stars };
  }

  function svg(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag); el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function paint(host, entries, options = {}) {
    const data = model(entries, options.current);
    host.hidden = data.total === 0;
    if (!data.total) return;
    const label = options.label || 'Constelação de aprendizagem';
    const countText = data.done + ' de ' + data.total + ' ' + (options.unit || 'concluídas');
    const map = svg('svg', { viewBox: '0 0 320 54', class: 'galaxy-map', 'aria-hidden': 'true', focusable: 'false' });
    const stars = data.stars;
    // Poeira estelar decorativa: não representa itens, pontos ou acertos.
    const dust = svg('g', { class: 'galaxy-dust' });
    for (let i = 0; i < 26; i++) dust.append(svg('circle', {
      cx: 7 + ((i * 113 + 19) % 306), cy: 4 + ((i * 31 + 7) % 46), r: i % 7 === 0 ? .8 : .45,
    }));
    map.append(dust);
    for (let i = 1; i < stars.length; i++) {
      const a = stars[i - 1], b = stars[i];
      // A linha representa a sequência da trilha, não uma dependência pedagógica ou domínio.
      const cls = a.state === 'done' && b.state === 'done' ? 'galaxy-link is-lit' : 'galaxy-link';
      map.append(svg('path', { d: 'M ' + a.x + ' ' + a.y + ' Q ' + ((a.x + b.x) / 2) + ' ' + ((a.y + b.y) / 2 - 5) + ' ' + b.x + ' ' + b.y, class: cls }));
    }
    stars.forEach(s => {
      const g = svg('g', { class: 'galaxy-star ' + s.state + (s.active ? ' is-current' : '') });
      if (s.active) g.append(svg('circle', { cx: s.x, cy: s.y, r: 6.3, class: 'galaxy-ring' }));
      g.append(svg('circle', { cx: s.x, cy: s.y, r: stars.length > 16 ? 2.7 : 3.6, class: 'galaxy-point' }));
      map.append(g);
    });
    const summary = node('div', 'galaxy-summary');
    summary.append(node('span', 'galaxy-label', label), node('span', 'galaxy-count', countText));
    const old = host.dataset.completed;
    const sameSequence = host.dataset.sequence === String(options.sequence || '');
    host.dataset.completed = String(data.done);
    host.dataset.sequence = String(options.sequence || '');
    host.setAttribute('aria-label', label + '. ' + countText + (data.total > MAX_STARS ? '. As estrelas agrupam itens.' : '. Cada estrela representa um item da sequência.'));
    host.replaceChildren(summary, map);
    host.classList.toggle('galaxy-reveal', sameSequence && old != null && data.done > Number(old));
  }

  // A camada visual é opcional e não interfere com a atividade ou com o salvamento.
  function after(anchor, entries, options) {
    if (!anchor || !anchor.parentNode) return;
    try {
      let host = anchor.nextElementSibling;
      if (!host || !host.classList.contains('activity-galaxy')) {
        host = node('div', 'activity-galaxy');
        host.setAttribute('role', 'group');
        anchor.after(host);
      }
      paint(host, entries, options);
    } catch (error) { /* Se o recurso visual falhar, a atividade permanece disponível. */ }
  }

  const api = { model, after };
  global.EAGalaxy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
