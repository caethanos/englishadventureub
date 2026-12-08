/* English Adventure UB – "Hoje": sessão guiada de 30 minutos, uma etapa por vez.
   Reaproveita as atividades que já existem (cartões, escuta, leitura, escrita e fala) e acrescenta
   "Meu vocabulário" (escrever em português e ver em inglês), a conversa opcional por telefone e o Recall. */
(function () {
  'use strict';
  const A = () => window.EAUB, el = (...a) => A().el(...a);
  const STEPS = [
    { k: 'listen', n: 'Escuta', s: 'Escuta', m: 6, ic: '🎧', track: 'k-listen', sub: 'Ouça e responda' },
    { k: 'read', n: 'Leitura', s: 'Leitura', m: 4, ic: '📖', track: 'k-echo', sub: 'Ouça, entenda e leia em voz alta' },
    { k: 'write', n: 'Escrita', s: 'Escrita', m: 6, ic: '✍️', track: 'k-write', sub: 'Escreva e veja a correção' },
    { k: 'speak', n: 'Fala', s: 'Fala', m: 5, ic: '🗣️', track: 'k-speak', sub: 'Fale e veja sua pronúncia' },
    { k: 'words', n: 'Meu vocabulário', s: 'Frases', m: 5, ic: '🌎', sub: 'Escreva em português, veja em inglês' },
    { k: 'vocab', n: 'Flashcards', s: 'Cartões', m: 4, ic: '🃏', track: 'k-vocab', sub: 'Cartões com repetição espaçada' },
    { k: 'call', n: 'Conversa por telefone', s: 'Ligação', m: 15, ic: '📞', opt: true, sub: 'Opcional · até 15 minutos com um instrutor' }
  ];
  const REQ = STEPS.filter(s => !s.opt), LAST = STEPS.length + 1;
  const THEMES = {
    'Mercado': ['Eu quero comprar pão e leite.', 'Quanto custa o arroz?', 'Posso pagar com cartão?'],
    'Médico': ['Estou com dor de cabeça e febre.', 'Preciso marcar uma consulta.', 'Onde fica a farmácia?'],
    'Trabalho': ['Tenho uma reunião amanhã.', 'Qual é o prazo?', 'Preciso enviar um e-mail ao meu chefe.'],
    'Transporte': ['Onde fica a estação de metrô?', 'Quero uma passagem para Recife.', 'O ônibus está atrasado.'],
    'Restaurante': ['Pode trazer o cardápio, por favor?', 'Eu quero água e café.', 'A conta, por favor.']
  };
  const SLOTS = ['08:00', '08:15', '12:00', '12:15', '18:00', '18:15', '19:00', '19:15']; // horário de Brasília, de 15 em 15 min
  const TOPICS = ['Apresentar-se', 'Dia a dia', 'Trabalho', 'Viagem', 'Entrevista de emprego'];
  const dkey = d => (d || new Date()).toLocaleDateString('sv-SE');
  const TODAY = { from: false };
  let S = { step: 0, done: {}, picks: {}, saved: 0, book: null }, ROOT = null, OPTS = {}, WTXT = '', WCACHE = {}, WSEQ = 0, WTIMER = null, DAY = null, SLOT = null;

  /* ---------- estado do dia (só neste aparelho) ---------- */
  const sKey = () => 'eaub_today_' + (A().uid() || 'guest') + '_' + dkey();
  function load() {
    try { const j = JSON.parse(localStorage.getItem(sKey())); if (j && typeof j === 'object') S = Object.assign({ step: 0, done: {}, picks: {}, saved: 0, book: null }, j); else S = { step: 0, done: {}, picks: {}, saved: 0, book: null }; } catch (e) { S = { step: 0, done: {}, picks: {}, saved: 0, book: null }; }
  }
  function save() { try { localStorage.setItem(sKey(), JSON.stringify(S)); } catch (e) { /* sem armazenamento: segue sem lembrar */ } }

  /* ---------- escolha da atividade de cada etapa ---------- */
  const tracks = () => (A().data().tracks || []);
  const prog = id => A().P().skill[id] || {};
  // Tamanho do texto por etapa; o limite sobe conforme o aluno evolui na plataforma (ritmo 1 a 5), não a cada atividade.
  const W = s => (String(s || '').match(/\S+/g) || []).length;
  const SIZE = { listen: i => (i.lines || []).reduce((n, l) => n + W(l.en), 0), read: i => W(i.en), speak: i => W(i.en), write: i => i.min || 0 };
  const CAP = { listen: [26, 34, 45, 60, 1e9], read: [12, 29, 42, 55, 1e9], speak: [8, 12, 16, 20, 1e9], write: [10, 15, 30, 45, 1e9] };
  const rhythm = () => window.SKUI.stage();
  function pick(step) {
    const t = tracks().find(x => x.id === step.track); if (!t) return null;
    let it = S.picks[step.k] && t.items.find(i => i.id === S.picks[step.k]);
    if (!it) {
      const open = t.items.filter(A().itemOpen), undone = open.filter(i => !prog(i.id).done), sz = SIZE[step.k], cap = CAP[step.k] ? CAP[step.k][rhythm() - 1] : 1e9;
      it = (sz ? undone.find(i => sz(i) <= cap) || undone.slice().sort((a, b) => sz(a) - sz(b))[0] : undone[0]) || open[0];
      if (it) { S.picks[step.k] = it.id; save(); }
    }
    return it ? { t, it } : null;
  }
  function isDone(step) {
    if (S.done[step.k]) return true;
    return false;
  }

  const appTabs = document.querySelector('nav.tabs');
  if (appTabs && window.ResizeObserver) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--app-tab-height', appTabs.offsetHeight + 'px');
    }).observe(appTabs);
  }

  /* ---------- tela ---------- */
  function render(root, opts) {
    ROOT = root; OPTS = opts || {}; TODAY.from = false; load();
    root.classList.remove('nfx'); root.classList.add('today');
    ensureBack(); draw();
  }
  function go(i) { S.step = Math.max(0, Math.min(LAST, i)); save(); draw(); window.scrollTo(0, 0); }
  // início de cada etapa (uma vez por dia): mede quanto o aluno demora para começar
  const T0 = Date.now();
  function markStart() { try { const k = STEPS[S.step] && STEPS[S.step].k; S.started = S.started || {}; if (!k || S.started[k]) return; S.started[k] = 1; save(); window.RECALL && window.RECALL.log('today-' + k, 'start', null, null, { wait_s: Math.round((Date.now() - T0) / 1000) }); } catch (e) { /* segue */ } }
  // saída de uma etapa começada e não concluída (aba oculta ou fechada): "abandono" = saiu sem terminar, no máximo uma vez por etapa e por dia
  let T_STEP = Date.now();
  function markAbandon() {
    try {
      const st = STEPS[S.step], k = st && st.k; if (!k || S.done[k] || !S.started || !S.started[k]) return;
      S.abandoned = S.abandoned || {}; if (S.abandoned[k]) return; S.abandoned[k] = 1; save();
      window.RECALL && window.RECALL.log('today-' + k, 'abandon', null, null, { active_s: Math.round((Date.now() - T_STEP) / 1000) });
    } catch (e) { /* segue */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ROOT && document.body.contains(ROOT)) markAbandon(); });
  function draw() {
    markStart(); T_STEP = Date.now();
    const root = ROOT; root.textContent = ''; window.SKUI.unembed();
    const ds = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const recBtn = el('button', { class: 'td-pill', type: 'button', onclick: openRecall }, '🧠 Recall');
    recBtn.append(el('b', { text: '·' })); dueCount().then(n => { if (recBtn.lastChild) recBtn.lastChild.textContent = String(n); });
    root.append(el('div', { class: 'td-top' },
      el('div', null, el('div', { class: 'td-kick', text: 'Hoje · sessão de 30 min' }), el('h1', { class: 'td-date', text: ds.charAt(0).toUpperCase() + ds.slice(1) })),
      el('div', { class: 'td-pills' }, recBtn, el('button', { class: 'td-pill', type: 'button', onclick: () => OPTS.library && OPTS.library() }, '📚 Biblioteca'))));
    const bar = el('nav', { class: 'td-steps', 'aria-label': 'Etapas de hoje' });
    STEPS.forEach((s, i) => bar.append(el('button', { type: 'button', class: 'td-stp' + (S.step === i + 1 ? ' cur' : '') + (isDone(s) ? ' done' : '') + (s.opt ? ' opt' : ''), 'aria-label': s.n + ', ' + s.m + ' minutos' + (s.opt ? ', opcional' : ''), onclick: () => go(i + 1) }, el('i'), el('span', { text: s.s }))));
    const left = REQ.reduce((n, s) => n + (isDone(s) ? 0 : s.m), 0), cur = STEPS[S.step - 1];
    root.append(bar, el('div', { class: 'td-meta', text: S.step === 0 ? '6 etapas curtas, uma de cada vez, mais uma conversa opcional.' : S.step === LAST ? 'Sessão concluída.' : cur.opt ? 'Etapa opcional · até 15 min' : 'Etapa ' + S.step + ' de 6 · ' + cur.n + ' · faltam cerca de ' + left + ' min' }));
    root.append(S.step === 0 ? intro() : S.step === LAST ? finish() : cur.k === 'words' ? words() : cur.k === 'call' ? call() : activity(cur));
    const nav = el('div', { class: 'td-nav' });
    if (S.step > 0) nav.append(el('button', { class: 'ghost', type: 'button', onclick: () => go(S.step - 1) }, '← Voltar'));
    const nx = el('button', { id: 'td-next', class: 'primary', type: 'button', onclick: () => go(S.step >= LAST ? 0 : S.step + 1) }, S.step === 0 ? 'Começar →' : S.step === STEPS.length ? 'Concluir ✓' : S.step >= LAST ? 'Voltar ao início' : 'Próximo →');
    const gated = S.step >= 1 && S.step <= STEPS.length && !STEPS[S.step - 1].opt && !isDone(STEPS[S.step - 1]);
    if (gated) { nx.disabled = true; nx.title = 'Termine a atividade para continuar'; }
    nav.append(nx);
    root.append(nav);
  }
  function intro() {
    const c = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: 'Plano de hoje' }), el('h2', { text: 'Sua rotina de 30 minutos' }),
      el('p', { class: 'td-mut', text: 'Pratique uma etapa de cada vez. O que você errar ou guardar vai para o Recall.' }));
    const ul = el('ul', { class: 'td-list' });
    STEPS.forEach((s, i) => ul.append(el('li', null, el('span', { class: 'td-dot', text: isDone(s) ? '✓' : String(i + 1) }), el('div', null, el('b', { text: s.n }), el('small', { text: s.sub })), el('span', { class: 'td-min', text: s.opt ? 'opcional · até ' + s.m + ' min' : s.m + ' min' }))));
    c.append(el('details', { class: 'td-plan' }, el('summary', { text: 'Ver etapas e duração' }), ul,
      el('p', { class: 'td-mut', text: 'Ritmo ' + rhythm() + ' de 5. Os textos crescem aos poucos, conforme você evolui.' })));
    if (!A().uid()) c.append(el('p', { class: 'td-mut', text: 'Você está como visitante: o progresso fica só neste aparelho. Entre para guardar o progresso, usar o Recall e marcar a conversa por telefone.' }), el('button', { class: 'ghost small', type: 'button', onclick: () => A().openLogin() }, 'Entrar'));
    return c;
  }

  /* ---------- etapas que abrem uma atividade que já existe ---------- */
  function activity(step) {
    const p = pick(step);
    const c = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: step.ic + ' ' + step.n + ' · ' + step.m + ' min' }));
    if (!p) { c.append(el('h2', { text: 'Nenhuma atividade aberta aqui' }), el('p', { class: 'td-mut', text: 'Veja outras opções na Biblioteca.' })); return c; }
    const host = el('div', { class: 'td-act' }); c.append(host);
    const ok = () => { S.done[step.k] = 1; save(); const n = document.getElementById('td-next'); if (n) { n.disabled = false; n.title = ''; } const b = document.querySelector('.td-stp.cur'); if (b) b.classList.add('done'); };
    if (!window.SKUI.embed(host, p.t.id, p.it.id, ok, () => go(S.step + 1))) { host.append(el('p', { class: 'td-mut', text: 'Esta atividade não está disponível agora.' })); }
    return c;
  }
  // botão flutuante para voltar à sessão depois de abrir uma atividade
  function ensureBack() {
    if (document.getElementById('td-back')) return;
    const b = el('button', { id: 'td-back', class: 'td-back', type: 'button', onclick: () => A().showView('home') }, '← Voltar para Hoje'); b.hidden = true; document.body.append(b);
    const v = document.getElementById('v-skill'), upd = () => { b.hidden = !(TODAY.from && !v.hidden); };
    new MutationObserver(upd).observe(v, { attributes: true, attributeFilter: ['hidden'] }); upd();
  }

  /* ---------- Meu vocabulário: escreve em português, vê em inglês ---------- */
  const sentences = t => (t.match(/[^.!?\n]+[.!?]?/g) || []).map(x => x.trim()).filter(x => x.length > 1).slice(0, [1, 2, 3, 4, 6][rhythm() - 1]);
  function words() {
    const c = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: '🌎 Meu vocabulário · 5 min' }), el('h2', { text: 'Escreva em português, veja em inglês' }),
      el('p', { class: 'td-mut', text: 'Conte o que você precisa dizer no dia a dia. A tradução aparece enquanto você escreve. Guarde no Recall as frases que quiser lembrar.' }));
    if (!A().uid()) { c.append(el('p', { class: 'td-mut', text: 'Entre com sua conta para usar a tradução e o Recall.' }), el('button', { class: 'primary', type: 'button', onclick: () => A().openLogin() }, 'Entrar')); return c; }
    const ta = el('textarea', { placeholder: 'Ex.: Eu quero comprar pão e leite.', spellcheck: 'false', 'aria-label': 'Texto em português' }); ta.value = WTXT; ta.maxLength = 600;
    const out = el('div', { 'aria-live': 'polite' }), chips = el('div', { class: 'td-chips' });
    Object.keys(THEMES).forEach(t => chips.append(el('button', { class: 'td-chip', type: 'button', onclick: e => { ta.value = THEMES[t].join('\n'); chips.querySelectorAll('.td-chip').forEach(x => x.classList.toggle('on', x === e.currentTarget)); run(); } }, t)));
    c.append(chips, ta, el('h3', { text: 'Em inglês' }), out);
    async function run() {
      WTXT = ta.value; const seq = ++WSEQ, list = sentences(WTXT);
      if (!list.length) { out.textContent = ''; return; }
      out.textContent = ''; const rows = list.map(pt => { const r = el('div', { class: 'td-pair' }, el('div', { class: 'pt-s', text: pt }), el('div', { class: 'en-s', text: WCACHE[pt] || '…' })); out.append(r); return r; });
      for (let i = 0; i < list.length; i++) {
        const pt = list[i], r = rows[i];
        if (!WCACHE[pt]) {
          const res = await A().translate(pt, 'en'); if (seq !== WSEQ) return;
          if (res.error) { r.querySelector('.en-s').remove(); r.append(el('div', { class: 'td-err', text: res.error })); if (res.code === 'login') r.append(el('button', { class: 'ghost small', type: 'button', onclick: () => A().openLogin() }, 'Entrar')); continue; }
          WCACHE[pt] = res.translation;
        }
        r.querySelector('.en-s').textContent = WCACHE[pt];
        if (!S.done.words) { S.done.words = 1; save(); const n = document.getElementById('td-next'); if (n) n.disabled = false; }
        const en = WCACHE[pt], b = el('button', { class: 'ghost small', type: 'button' }, '+ Recall');
        b.onclick = async () => { b.disabled = true; const ok = await window.RECALL.add({ front: en, back: pt, source: 'translate', ref: 'today-words' }); if (ok) { b.textContent = '✓ No Recall'; S.saved++; save(); window.RECALL.log('today-words', 'frase', null, null, { n: S.saved }); } else { b.disabled = false; b.textContent = 'Tentar de novo'; } };
        r.append(el('div', { class: 'td-row', style: 'margin-top:0' }, el('button', { class: 'ghost small', type: 'button', onclick: () => A().speak(en, 0.85) }, '🔊 Ouvir'), b));
      }
    }
    ta.oninput = () => { clearTimeout(WTIMER); WTIMER = setTimeout(run, 900); };
    if (WTXT) run();
    return c;
  }

  /* ---------- conversa por telefone (opcional, até 15 min) ---------- */
  const nextDays = () => { const a = [], d = new Date(); while (a.length < 5) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) a.push(new Date(d)); } return a; };
  const isoOf = (d, t) => dkey(d) + 'T' + t + ':00-03:00';
  const dlabel = d => d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  const when = iso => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  function call() {
    const c = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: '📞 Conversa por telefone · opcional' }), el('h2', { text: 'Treine falando com um instrutor' }),
      el('p', { class: 'td-mut', text: 'Uma ligação de até 15 minutos para usar o inglês de verdade. Horários de 15 em 15 minutos, no horário de Brasília. O instrutor confirma o seu pedido.' }));
    if (!A().uid()) { c.append(el('p', { class: 'td-mut', text: 'Entre com sua conta para pedir uma conversa.' }), el('button', { class: 'primary', type: 'button', onclick: () => A().openLogin() }, 'Entrar')); return c; }
    const body = el('div'); c.append(body, el('div', { class: 'td-row' }, el('button', { class: 'ghost', type: 'button', onclick: () => go(LAST) }, 'Agora não')));
    (async () => {
      body.append(el('p', { class: 'td-mut', text: 'Carregando…' }));
      const cur = await A().from('call_bookings').select('id,slot_start,status,topic').in('status', ['requested', 'confirmed']).gt('slot_start', new Date().toISOString()).order('slot_start').limit(1);
      body.textContent = '';
      const b = cur.data && cur.data[0];
      if (b) {
        S.book = when(b.slot_start); save();
        body.append(el('div', { class: 'td-booked' }, el('b', { text: when(b.slot_start) }), el('div', { class: 'td-mut', text: (b.status === 'confirmed' ? 'Confirmada pelo instrutor' : 'Aguardando confirmação do instrutor') + (b.topic ? ' · ' + b.topic : '') })),
          el('div', { class: 'td-row' }, el('button', { class: 'ghost', type: 'button', onclick: async e => { e.target.disabled = true; await A().rpc('cancel_call', { p_id: b.id }); S.book = null; save(); call_redraw(); } }, 'Cancelar pedido')));
        return;
      }
      const days = nextDays(), taken = new Set();
      const tk = await A().rpc('call_slots_taken', { p_from: new Date().toISOString(), p_to: new Date(Date.now() + 14 * 864e5).toISOString() });
      (tk.data || []).forEach(x => taken.add(new Date(x.slot_start).getTime()));
      const dg = el('div', { class: 'td-grid td-days' }), sg = el('div', { class: 'td-grid td-slots' }), err = el('div', { class: 'td-err' });
      const paint = () => {
        dg.textContent = ''; sg.textContent = '';
        days.forEach((d, i) => dg.append(el('button', { type: 'button', class: 'td-pick' + (DAY === i ? ' on' : ''), onclick: () => { DAY = i; SLOT = null; paint(); } }, dlabel(d))));
        SLOTS.forEach(t => { const off = DAY == null || taken.has(new Date(isoOf(days[DAY], t)).getTime()); const b2 = el('button', { type: 'button', class: 'td-pick' + (SLOT === t ? ' on' : ''), onclick: () => { SLOT = t; paint(); } }, t); b2.disabled = off; sg.append(b2); });
      };
      paint();
      const ph = el('input', { type: 'tel', placeholder: '(81) 99999-0000', autocomplete: 'tel', 'aria-label': 'Seu telefone com DDD' }), tp = el('select', { 'aria-label': 'Assunto' }, TOPICS.map(t => el('option', { text: t })));
      const bk = el('button', { class: 'primary', type: 'button' }, 'Solicitar horário');
      bk.onclick = async () => {
        err.textContent = '';
        if (DAY == null || !SLOT) { err.textContent = 'Escolha um dia e um horário.'; return; }
        if (ph.value.replace(/\D/g, '').length < 8) { err.textContent = 'Digite um telefone válido, com DDD.'; return; }
        bk.disabled = true;
        const r = await A().rpc('book_call', { p_slot: isoOf(days[DAY], SLOT), p_phone: ph.value.trim(), p_topic: tp.value });
        if (r.error) { bk.disabled = false; const m = r.error.message || ''; err.textContent = /already booked/.test(m) ? 'Você já tem uma conversa pedida.' : /duplicate|unique/.test(m) ? 'Esse horário acabou de ser ocupado. Escolha outro.' : /too soon/.test(m) ? 'Escolha um horário com pelo menos 2 horas de antecedência.' : 'Não foi possível pedir agora. Tente de novo.'; return; }
        window.RECALL.log('today-call', 'pedido', null, null, {}); DAY = null; SLOT = null; call_redraw();
      };
      body.append(el('label', { class: 'td-f', text: 'Dia' }), dg, el('label', { class: 'td-f', text: 'Horário (Brasília)' }), sg, el('p', { class: 'td-mut', text: 'Horários riscados já estão ocupados.' }),
        el('label', { class: 'td-f', text: 'Seu telefone (com DDD)' }), ph, el('label', { class: 'td-f', text: 'Assunto' }), tp, err, el('div', { class: 'td-row' }, bk));
    })();
    return c;
  }
  const call_redraw = () => draw();

  /* ---------- fim da sessão ---------- */
  function finish() {
    const n = REQ.filter(isDone).length, all = n === REQ.length;
    const c = el('div', { class: 'td-card', style: 'text-align:center' }, el('div', { style: 'font-size:3rem', text: all ? '🏆' : '👏' }), el('h2', { text: all ? 'Sessão de hoje concluída' : 'Você fez ' + n + ' de 6 etapas' }),
      el('p', { class: 'td-mut', text: all ? '30 minutos por dia valem mais do que 3 horas de uma vez por mês. O que importa é voltar amanhã.' : 'Sem problema. Toque numa etapa lá em cima para completar o que faltou.' }));
    const r = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: 'Recall' }), el('p', { text: 'Tudo o que você guardou e errou volta aqui, em intervalos crescentes.' }), el('div', { class: 'td-row' }, el('button', { class: 'ghost', type: 'button', onclick: openRecall }, '🧠 Abrir o Recall')));
    const k = el('div', { class: 'td-card' }, el('span', { class: 'td-tag', text: 'Conversa por telefone' }), el('p', { text: S.book ? 'Pedido: ' + S.book + ' (até 15 min)' : 'Você não marcou uma conversa. Ela é opcional e dá para pedir quando quiser.' }));
    return el('div', null, c, k, r);
  }

  /* ---------- Recall ---------- */
  async function dueCount() { try { const d = await window.RECALL.due(100); return d ? d.length : 0; } catch (e) { return 0; } }
  async function openRecall() {
    const bg = el('div', { class: 'td-sheet-bg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Recall' }), sh = el('div', { class: 'td-sheet' });
    const close = () => { bg.remove(); draw(); }; bg.append(sh); bg.onclick = e => { if (e.target === bg) close(); }; document.body.append(bg);
    sh.append(el('h2', { text: '🧠 Recall' }), el('p', { class: 'td-mut', text: 'Tudo o que você guardou e errou volta aqui, em intervalos crescentes (1, 2, 4, 8 e 16 dias).' }));
    if (!A().uid()) { sh.append(el('p', { class: 'td-mut', text: 'Entre com sua conta para usar o Recall.' }), el('button', { class: 'primary', type: 'button', onclick: () => { close(); A().openLogin(); } }, 'Entrar'), el('button', { class: 'ghost', type: 'button', onclick: close }, 'Fechar')); return; }
    const box = el('div'); sh.append(box, el('div', { class: 'td-row' }, el('button', { class: 'ghost', type: 'button', onclick: close }, 'Fechar')));
    box.append(el('p', { class: 'td-mut', text: 'Carregando…' }));
    const list = (await window.RECALL.due(30)) || []; let i = 0, flip = false;
    (function paint() {
      box.textContent = '';
      if (i >= list.length) { box.append(el('div', { class: 'td-rcard' }, el('div', { class: 'w', text: list.length ? 'Tudo revisado por hoje 🎉' : 'Nada para hoje' }), el('p', { class: 'td-mut', text: list.length ? 'Volte amanhã.' : 'Quando você guardar ou errar palavras, elas aparecem aqui.' }))); return; }
      const c = list[i];
      box.append(el('div', { class: 'td-mut', text: 'Cartão ' + (i + 1) + ' de ' + list.length + ' · caixa ' + c.box }),
        el('div', { class: 'td-rcard', onclick: () => { flip = !flip; paint(); } }, el('div', { class: 'w', text: flip ? c.back : c.front }), el('p', { class: 'td-mut', text: flip ? (c.example || '') : 'Toque para ver o significado' })));
      const row = el('div', { class: 'td-row' }, el('button', { class: 'ghost', type: 'button', onclick: () => A().speak(c.front, 0.8) }, '🔊 Ouvir'));
      if (!flip) row.append(el('button', { class: 'primary', type: 'button', onclick: () => { flip = true; paint(); } }, 'Ver resposta'));
      else { const g = ok => async () => { await window.RECALL.review(c.id, ok); i++; flip = false; paint(); }; row.append(el('button', { class: 'ghost', type: 'button', onclick: g(false) }, 'Esqueci'), el('button', { class: 'primary', type: 'button', onclick: g(true) }, 'Lembrei')); }
      box.append(row);
    })();
  }

  window.TODAY = Object.assign(TODAY, { render, openRecall });
})();
