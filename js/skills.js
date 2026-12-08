/* English Adventure UB – trilhas de habilidade (vocabulário, escuta, escrita, fala, etc.). */
(function () {
  'use strict';
  const A = () => window.EAUB, $ = id => document.getElementById(id);
  const el = (...a) => A().el(...a);
  const pct = x => Math.round(x * 100) + '%';
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => dstr(new Date());
  const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dstr(d); };
  const INTERVAL = { 1: 0, 2: 1, 3: 2, 4: 4, 5: 8 };
  const ICON = { roleplay: '🎭', alex: '📞', vocab: '🔤', listen: '👂', write: '✍️', speak: '🗣️', cert: '🎓', gringo: '😎', neuro: '🧠', exam: '⏱️', hang: '🍕', guide: '🤫', echo: '🪜', fix: '🧑‍🏫' };
  const SIMPLE = { roleplay: 'Escreva, traduza, ouça e fale', alex: 'Resolva problemas por telefone (obrigatória)', vocab: 'Aprenda palavras com cartões', listen: 'Ouça e responda', write: 'Escreva frases e veja a correção', speak: 'Fale e veja sua pronúncia', cert: 'Conheça os exames internacionais', gringo: 'Entenda como os gringos falam de verdade', neuro: 'Estude do jeito que o cérebro gosta', exam: 'Faça uma prova com tempo', hang: 'Converse com amigos', guide: 'Crie seu texto, fale e envie ao instrutor', echo: 'Ouça, entenda e fale, degrau por degrau', fix: 'Envie um texto seu e receba a correção do instrutor' };
  const KIND_LABEL = { roleplay: 'sessões', alex: 'ligações', vocab: 'cartões', listen: 'exercícios', write: 'textos', speak: 'frases', cert: 'exames', gringo: 'lições', neuro: 'lições', exam: 'simulados', hang: 'conversas', guide: 'roteiros', echo: 'textos', fix: 'pedidos' };
  const PASS = { listen: 0.66, cert: 0.5, neuro: 0.5, gringo: 0.8, exam: 0.6, speak: 0.8, hang: 0.75 };
  let cur = null, timers = [], recStream = null, EMB = null;
  // Ritmo: a quantidade cresce com a evolução do aluno na plataforma (1 a 5), não a cada atividade.
  const evolution = () => { const P = A().P(); const n = o => Object.values(o || {}).filter(x => x && x.done).length; return n(P.skill) + n(P.prog); };
  const rhythmStage = () => { const n = evolution(); return n < 8 ? 1 : n < 20 ? 2 : n < 45 ? 3 : n < 90 ? 4 : 5; };

  const tracks = () => A().data().tracks;
  const trackById = id => tracks().find(t => t.id === id);
  const prog = id => A().P().skill[id] || { done: false, best: 0, att: 0 };
  const stat = t => { const o = t.items.filter(A().itemOpen); return { done: o.filter(i => prog(i.id).done).length, total: o.length }; };
  const title = id => { for (const t of tracks()) for (const i of t.items) if (i.id === id) return i.title || i.sit || i.id; const m = /^(s-fix-[a-z0-9]+)-/.exec(id); if (m) for (const t of tracks()) for (const i of t.items) if (i.id === m[1]) return i.title; return id; };

  function stop() {
    timers.forEach(clearInterval); timers = [];
    try { A().stopSpeech(); } catch (e) { /* ok */ }
    if (window.GUIDE) window.GUIDE.stop(); if (window.NEURO) window.NEURO.stop();
    if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; }
  }

  /* ---------- barra lateral ---------- */
  function side(L) {
    if (!tracks().length) return;
    const all = tracks().reduce((n, t) => { const s = stat(t); n.d += s.done; n.t += s.total; return n; }, { d: 0, t: 0 });
    L.append(el('div', { class: 'lvlhead' }, el('h3', { text: 'Habilidades', en: 'Skills' }), el('span', { class: 'mini', text: all.d + '/' + all.t + ' atividades' })));
    tracks().forEach(t => {
      const s = stat(t); if (!s.total) return; const done = s.done === s.total, isCur = cur && cur.track.id === t.id && !$('v-skill').hidden;
      const m = el('div', { class: 'meter' + (done ? ' ok' : '') }, el('b')); m.firstChild.style.width = (s.done / s.total * 100) + '%';
      L.append(el('button', { class: 'track' + (isCur ? ' cur' : '') + (done ? ' done' : ''), type: 'button', 'aria-current': isCur ? 'true' : 'false', onclick: () => open(t.id) },
        el('div', { class: 'row1' }, el('span', { class: 'name', text: ICON[t.kind] + ' ' + t.title }), el('span', { class: 'chip2 ' + (done ? 'done' : isCur ? 'cur' : ''), text: done ? 'Concluída' : isCur ? 'Atual' : t.required ? 'Obrigatória' : 'A fazer' })),
        m, el('div', { class: 'mini', text: s.done + '/' + s.total + ' ' + KIND_LABEL[t.kind] })));
    });
  }

  /* ---------- casca da tela ---------- */
  function open(trackId, itemId) {
    stop();
    const t = trackById(trackId); if (!t) return;
    if (!A().uid() && ['roleplay', 'alex', 'guide', 'fix'].includes(t.kind)) { window.NFX.loginModal(t.title); return; }
    const okItems = t.items.filter(A().itemOpen);
    let it = (itemId && t.items.find(i => i.id === itemId)) || okItems.find(i => !prog(i.id).done) || okItems[0];
    if (!A().itemOpen(it)) { if (!A().uid()) window.NFX.loginModal('Level ' + it.level); else window.NFX.levelModal(it.level); return; }
    cur = { track: t, item: it };
    A().showView('skill'); render(); A().renderSide();
  }
  function render() {
    if (EMB) { embedRender(); return; }
    stop();
    const t = cur.track, it = cur.item, root = $('sk-root'); root.textContent = '';
    root.append(el('div', { class: 'ctx' }, el('div', null, el('div', { class: 't' }, t.title, el('span', { class: 'lvl', text: it.level || 'A1' })), el('div', { class: 'p', text: t.desc })),
      el('div', { class: 'p', text: (t.items.indexOf(it) + 1) + ' de ' + t.items.length })));
    if (t.items.length > 1) { const sel = el('select', { class: 'act-sel', 'aria-label': 'Choose activity / Escolher atividade' }, t.items.map(x => el('option', { value: x.id, text: (A().itemOpen(x) ? '' : '🔒 ') + (prog(x.id).done ? '✓ ' : '') + (x.title || x.sit || x.id) }))); sel.value = it.id; sel.onchange = () => open(t.id, sel.value); root.append(sel); }
    if (window.NEURO) window.NEURO.intro(root, t);
    if (t.soon) root.append(el('p', { class: 'note', text: t.soon }));
    const steps = el('div', { class: 'steps', role: 'group', 'aria-label': 'Atividades' });
    if (t.items.length <= 40) t.items.forEach((x, i) => steps.append(el('button', { type: 'button', class: 'step' + (x === it ? ' cur' : '') + (prog(x.id).done ? ' done' : ''), text: String(i + 1), title: x.title || x.sit || '', onclick: () => open(t.id, x.id) })));
    else root.append(el('div', { class: 'mini', text: prog(it.id).done ? 'Baralho concluído' : 'Baralho em andamento', en: prog(it.id).done ? 'Deck complete' : 'Deck in progress' }));
    if (t.items.length <= 40) steps.querySelectorAll('.step').forEach((b, i) => { if (!A().itemOpen(t.items[i])) b.disabled = true; });
    root.append(steps);
    const area = el('div', { class: 'sk-area' }); root.append(area);
    const h = it.title || it.sit; if (h) area.append(el('h2', { class: 'sk-h', text: h }));
    Object.assign({ vocab, listen, write, speak, cert, neuro, gringo, exam, hang }, window.JRN ? window.JRN.kinds : {})[t.kind](area, it, t);
  }
  const goNext = () => { if (EMB) { EMB.next(); return; } const t = cur.track, i = t.items.indexOf(cur.item); const ok = t.items.filter(A().itemOpen), nx = t.items.slice(i + 1).find(x => A().itemOpen(x) && !prog(x.id).done) || ok.find(x => !prog(x.id).done) || ok[(ok.indexOf(cur.item) + 1) % ok.length]; open(t.id, nx.id); };
  const nextBtn = () => EMB ? el('span', { hidden: '' }) : el('button', { class: 'primary', type: 'button', text: 'Próxima atividade', onclick: goNext });
  const finish = (score, pass, data) => { if (pass && EMB) EMB.onDone(true); if (pass) { const a = EMB ? EMB.area : document.querySelector('#sk-root .sk-area'); if (a && !a.querySelector('.praise')) a.prepend(el('div', { class: 'praise', role: 'status', text: '⭐ Muito bem! Atividade concluída.' })); } return A().skillSave(cur.item.id, cur.track.id, score, pass, data); };
  // Bandeira + nome do sotaque. Ao tocar, o sotaque é escolhido e o texto é pronunciado nele.
  const accBar = getText => {
    const b = el('div', { class: 'seg flags', role: 'group', 'aria-label': 'Accent / Sotaque' });
    const sample = () => { const i = cur && cur.item; return (getText && getText()) || (i && (i.en || i.model || (i.lines && i.lines[0] && i.lines[0].en) || (i.qs && i.qs[0] && i.qs[0].audio))) || 'Hello! Nice to meet you.'; };
    const paint = () => { b.textContent = ''; A().ACC.forEach(x => b.append(el('button', { type: 'button', 'aria-pressed': String(x.k === A().accent().k), onclick: () => { A().setAccent(x.k); paint(); A().speakLang(sample(), x.lang, A().P().prefs.speed); } }, x.f + ' ' + x.en, el('small', { class: 'pt', text: x.name })))); };
    paint(); return b;
  };
  const say = (t, rate, end) => A().speak(t, rate, end ? { end } : null);

  /* ---------- quiz genérico ---------- */
  function quiz(area, qs, need, onDone, label) {
    const box = el('div', { class: 'quiz' }); area.append(box);
    let i = 0, ok = 0;
    (function ask() {
      box.textContent = '';
      if (i >= qs.length) {
        const sc = ok / qs.length, pass = sc >= need;
        box.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: (label || 'Você acertou') + ' ' + ok + ' de ' + qs.length + ' (' + pct(sc) + ').' + (pass ? ' Atividade concluída.' : ' Para concluir, acerte pelo menos ' + pct(need) + '. Tente de novo.') }));
        const row = el('div', { class: 'actions' });
        if (!pass) row.append(el('button', { class: 'ghost', type: 'button', text: 'Tentar de novo', onclick: render }));
        row.append(nextBtn()); box.append(row);
        onDone(sc, pass); return;
      }
      const q = qs[i];
      box.append(el('p', { class: 'sk-q', text: (i + 1) + '. ' + q.q }));
      if (q.qpt) box.append(A().ptLine(q.qpt));
      const opts = el('div', { class: 'opts' }), fb = el('div', { class: 'sk-fb', 'aria-live': 'polite' });
      q.o.forEach((o, k) => opts.append(el('button', {
        type: 'button', class: 'opt', text: o, onclick: () => {
          if (opts.dataset.done) return; opts.dataset.done = '1';
          const right = k === q.a; if (right) ok++;
          [...opts.children].forEach((b, j) => { b.disabled = true; if (j === q.a) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
          fb.textContent = (right ? 'Correto. ' : 'Resposta certa: ' + q.o[q.a] + '. ') + (q.why || '');
          fb.append(' '); fb.append(el('button', { class: 'ghost small', type: 'button', text: i + 1 < qs.length ? 'Continuar' : 'Ver resultado', onclick: () => { i++; ask(); } }));
        }
      })));
      box.append(opts, fb);
    })();
  }

  /* ---------- Vocabulário: cartões com repetição espaçada ---------- */
  function vocab(area, deck) {
    const cards = deck.cards, S = () => A().P().srs;
    const boxOf = w => (S()[w] ? S()[w].box : 0);
    const isDue = w => !S()[w] || S()[w].due <= today();
    const mastered = () => cards.filter(c => boxOf(c.w) >= 3).length;
    let queue = cards.filter(c => isDue(c.w)).map(c => c.w), asked = 0;
    if (EMB) queue = queue.slice(0, [3, 4, 5, 6, 8][rhythmStage() - 1]);
    if (!EMB) area.append(el('p', { class: 'mini', text: 'Cada cartão volta em intervalos crescentes. O baralho conclui quando todos chegam à caixa 3 (acertos em dias diferentes). Agora: ' + mastered() + ' de ' + cards.length + ' cartões na caixa 3 ou mais.', en: 'Each card returns at growing intervals. The deck is done when every card reaches box 3 (correct on different days). Now: ' + mastered() + ' of ' + cards.length + ' cards in box 3 or higher.' }), accBar());
    const stage = el('div', { class: 'fc' }); area.append(stage);
    const fin = () => { const sc = mastered() / cards.length; finish(sc, mastered() === cards.length, {}); };
    const optsOf = {};
    const optionsFor = c => optsOf[c.w] || (optsOf[c.w] = (() => { const pool = [...new Set(cards.filter(x => x.w !== c.w && x.pt !== c.pt).map(x => x.pt))].sort(() => Math.random() - 0.5).slice(0, 3); return pool.concat([c.pt]).sort(() => Math.random() - 0.5); })());
    (function show(revealed, pick) {
      stage.textContent = '';
      if (!queue.length) {
        if (EMB) EMB.onDone(true);
        const done = mastered() === cards.length;
        stage.append(el('p', { class: 'sk-score ' + (done ? 'ok' : ''), text: asked ? 'Sessão concluída. ' + mastered() + ' de ' + cards.length + ' cartões na caixa 3 ou mais.' : 'Nenhum cartão para revisar agora. Volte amanhã para a próxima revisão.' }));
        const row = el('div', { class: 'actions' });
        row.append(el('button', { class: 'ghost', type: 'button', text: 'Revisar tudo mesmo assim', onclick: () => { queue = cards.map(c => c.w); show(false); } }), nextBtn());
        stage.append(row); return;
      }
      const c = cards.find(x => x.w === queue[0]);
      stage.append(el('div', { class: 'fc-w', text: c.w }), el('button', { class: 'ghost small', type: 'button', text: 'Ouvir', onclick: () => say(c.w, 0.8) }));
      if (!revealed) {
        stage.append(el('p', { class: 'enun', text: 'Qual é o significado? Escolha uma opção para ver a resposta.', en: 'What does it mean? Pick one to see the answer.' }));
        const box = el('div', { class: 'opts', role: 'group', 'aria-label': 'Meanings' });
        optionsFor(c).forEach(o => box.append(el('button', { class: 'opt', type: 'button', text: o, onclick: () => { say(c.w, 0.8); show(true, { chosen: o, ok: o === c.pt }); } })));
        box.append(el('button', { class: 'opt dunno', type: 'button', onclick: () => { say(c.w, 0.8); show(true, { chosen: null, ok: false }); } }, 'I don’t know', el('small', { class: 'pt', text: 'Não sei' })));
        stage.append(box); return;
      }
      stage.append(el('p', { class: 'sk-score ' + (pick && pick.ok ? 'ok' : 'bad'), role: 'status', text: pick && pick.ok ? 'Certo! Você escolheu o significado correto.' : (pick && pick.chosen ? 'Quase. Você escolheu “' + pick.chosen + '”.' : 'Sem problema, veja a resposta.'), en: pick && pick.ok ? 'Correct!' : (pick && pick.chosen ? 'Not quite. You chose “' + pick.chosen + '”.' : 'No problem, here is the answer.') }));
      stage.append(el('div', { class: 'fc-pt', text: c.pt }), el('p', { class: 'fc-ex', text: c.ex }), el('button', { class: 'ghost small', type: 'button', text: 'Ouvir a frase', onclick: () => say(c.ex, A().P().prefs.speed) }));
      const grade = right => {
        const old = S()[c.w] || { box: 1, reps: 0, lapses: 0 }, box = right ? Math.min(5, old.box + (S()[c.w] ? 1 : 1)) : 1;
        if (!right && window.RECALL) window.RECALL.add({ front: c.w, back: c.pt, example: c.ex, level: deck.level, source: 'vocab', ref: deck.id });
        A().srsSave(c.w, { box: right ? Math.max(2, box) : 1, due: right ? addDays(INTERVAL[Math.max(2, box)]) : today(), reps: old.reps + 1, lapses: old.lapses + (right ? 0 : 1) });
        queue.shift(); if (!right) queue.push(c.w); asked++;
        if (!queue.length) fin();
        show(false);
      };
      stage.append(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', onclick: () => grade(!!(pick && pick.ok)) }, 'Next card', el('small', { class: 'pt', text: 'Próximo cartão' }))));
      stage.append(el('p', { class: 'mini', text: 'Faltam ' + queue.length + ' nesta sessão.', en: queue.length + ' left in this session.' }));
    })(false);
  }

  /* ---------- Escuta ---------- */
  function listen(area, it) {
    area.append(accBar());
    const row = el('div', { class: 'actions' }), tx = el('div', { class: 'sk-tx', hidden: true });
    it.lines.forEach(l => tx.append(el('p', null, it.lines.length > 1 ? el('b', { text: l.w + ': ' }) : null, l.en)));
    const play = (rate) => { let i = 0; (function nxt() { if (i < it.lines.length) say(it.lines[i++].en, rate, nxt); })(); };
    row.append(el('button', { class: 'primary', type: 'button', text: 'Ouvir', onclick: () => play(A().P().prefs.speed) }),
      el('button', { class: 'ghost', type: 'button', text: 'Ouvir devagar', onclick: () => play(0.6) }),
      el('button', { class: 'ghost', type: 'button', text: 'Mostrar o texto', onclick: e => { tx.hidden = !tx.hidden; e.target.textContent = tx.hidden ? 'Mostrar o texto' : 'Esconder o texto'; } }));
    area.append(el('p', { class: 'mini', text: 'Ouça quantas vezes quiser, depois responda. Teste outro sotaque para treinar o ouvido.', en: 'Listen as many times as you like, then answer. Try another accent to train your ear.' }), row, tx);
    if (it.lines.every(l => l.pt)) area.append(A().ptLine(it.lines.map(l => (it.lines.length > 1 ? l.w + ': ' : '') + l.pt).join('\n')));
    quiz(area, it.qs, PASS.listen, (sc, p) => finish(sc, p, {}));
  }

  /* ---------- Escrita guiada ---------- */
  function write(area, it) {
    const known = A().allWords(); const list = [...known];
    const MIN = EMB ? Math.max(5, Math.ceil(it.min * [0.5, 0.6, 0.75, 0.9, 1][rhythmStage() - 1])) : it.min;
    area.append(el('p', { class: 'sk-task', text: it.task }), A().ptLine(it.pt, it.level));
    const ta = el('textarea', { id: 'sk-ta', 'aria-label': 'Seu texto em inglês', placeholder: 'Escreva aqui em inglês…' }), out = el('div', { class: 'sk-out', 'aria-live': 'polite' });
    const btn = el('button', { class: 'primary', type: 'button', text: 'Corrigir meu texto' });
    area.append(ta, el('div', { class: 'actions' }, btn), out);
    btn.onclick = () => {
      const txt = ta.value.trim(); out.textContent = '';
      if (!txt) { out.append(el('p', { class: 'note warn', text: 'Escreva algo primeiro.' })); return; }
      const words = A().norm(txt).split(' ').filter(Boolean), low = txt.toLowerCase();
      const checks = [{ ok: words.length >= MIN, label: 'Pelo menos ' + MIN + ' palavras (você escreveu ' + words.length + ')' }];
      it.must.forEach(m => checks.push({ ok: new RegExp(m.re, 'i').test(low), label: m.label }));
      const ul = el('ul', { class: 'sk-list' }); checks.forEach(c => ul.append(el('li', { class: c.ok ? 'okc' : 'badc', text: (c.ok ? 'Ok: ' : 'Falta: ') + c.label })));
      out.append(ul);
      const tips = [];
      if (!/^[A-Z]/.test(txt)) tips.push('Comece o texto com letra maiúscula.');
      if (!/[.!?]$/.test(txt)) tips.push('Termine com ponto final, exclamação ou interrogação.');
      if (/\bi\b/.test(txt)) tips.push('O pronome “I” é sempre maiúsculo.');
      const unk = it.level ? [] : [...new Set(words.filter(w => !known.has(w) && !/^\d+$/.test(w)))];
      if (it.level && words.length > 20 && new Set(words).size / words.length < 0.55) tips.push('Você repete muitas palavras. Varie o vocabulário com sinônimos.');
      unk.slice(0, 6).forEach(w => {
        let best = null, bd = 3; list.forEach(k => { const d = A().lev(w, k); if (d < bd) { bd = d; best = k; } });
        tips.push(best ? '“' + w + '” não está no seu vocabulário. Você quis dizer “' + best + '”?' : '“' + w + '” não está no seu vocabulário; confira a grafia.');
      });
      if (tips.length) out.append(el('p', { class: 'mini', text: 'Dicas' }), el('ul', { class: 'sk-list' }, tips.map(t => el('li', { text: t }))));
      const n = checks.filter(c => c.ok).length, sc = n / checks.length, pass = n === checks.length;
      out.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: pass ? 'Texto completo. Atividade concluída.' : 'Quase lá: complete os itens que faltam e corrija de novo.' }));
      out.append(el('details', null, el('summary', { text: it.level ? 'Ver um exemplo resumido (o seu precisa ter ' + MIN + '+ palavras)' : 'Ver um texto de exemplo' }), el('p', { class: 'sk-model', text: it.model }), el('button', { class: 'ghost small', type: 'button', text: 'Ouvir o exemplo', onclick: () => say(it.model, A().P().prefs.speed) })));
      if (pass) out.append(nextBtn());
      finish(sc, pass, { w: words.length });
    };
  }

  /* ---------- Fala: grave, compare e receba nota ---------- */
  function speak(area, it) {
    area.append(accBar(), el('p', { class: 'sk-en', text: it.en }), A().ptLine(it.pt, it.level), el('p', { class: 'note', text: 'Dica: ' + it.tip, en: 'Tip: ' + it.tip }));
    const out = el('div', { class: 'sk-out', 'aria-live': 'polite' }), SR = A().SR;
    const listen = el('button', { class: 'ghost', type: 'button', text: 'Ouvir o modelo', onclick: () => say(it.en, A().P().prefs.speed) });
    const rec = el('button', { class: 'primary', type: 'button', text: 'Gravar e avaliar' });
    area.append(el('div', { class: 'actions' }, listen, rec), out);
    let mr = null, chunks = [], blob = null, sr = null, text = '', on = false;
    const evalScore = () => {
      const U = A().norm(text).split(' ').filter(Boolean), r = A().align(A().norm(it.en).split(' '), U), pass = r.acc >= ({ B2: 0.85, C1: 0.88, C2: 0.9 }[it.level] || PASS.speak);
      out.textContent = '';
      const strip = el('div', { class: 'strip' }); r.ops.forEach(o => strip.append(el('span', { class: 'w ' + o.k, text: o.k === 'extra' ? o.u : o.t }))); 
      out.append(el('p', { class: 'mini', text: 'Entendi: “' + text + '”' }), strip, el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: 'Pronúncia ' + pct(r.acc) + (pass ? '. Atividade concluída.' : '. Precisa de ' + pct(({ B2: 0.85, C1: 0.88, C2: 0.9 }[it.level] || PASS.speak)) + '. Ouça o modelo e tente de novo.') }));
      finish(r.acc, pass, {});
      const sendIt = (acc, t) => el('button', { class: 'primary', type: 'button', text: 'Enviar', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Enviando…'; try { if (blob) await A().skillRec(it.id, blob, acc, t); } catch (x) { /* segue mesmo assim */ } goNext(); } });
      if (blob) { const au = el('audio', { controls: '', src: URL.createObjectURL(blob) }); out.append(au); }
      out.append(el('div', { class: 'actions' }, sendIt(r.acc, text)));
    };
    rec.onclick = async () => {
      if (on) { on = false; rec.textContent = 'Gravar e avaliar'; if (mr && mr.state !== 'inactive') mr.stop(); if (sr) sr.stop(); return; }
      out.textContent = ''; blob = null; chunks = []; text = '';
      try { recStream = await navigator.mediaDevices.getUserMedia({ audio: true }); mr = new MediaRecorder(recStream); mr.ondataavailable = e => chunks.push(e.data); mr.onstop = () => { blob = new Blob(chunks, { type: mr.mimeType }); if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; } if (!SR) manual(); }; mr.start(); }
      catch (e) { mr = null; if (!SR) { out.append(el('p', { class: 'note warn', text: 'Não consegui usar o microfone. Libere a permissão do navegador e tente de novo.' })); return; } }
      if (SR) { sr = new SR(); sr.lang = A().accent().lang; sr.interimResults = false; sr.maxAlternatives = 1; sr.onresult = e => { text = [...e.results].map(r => r[0].transcript).join(' ').trim(); }; sr.onerror = e => { out.append(el('p', { class: 'note warn', text: 'Reconhecimento de voz: ' + e.error })); }; sr.onend = () => { on = false; rec.textContent = 'Gravar e avaliar'; if (mr && mr.state !== 'inactive') mr.stop(); if (text) setTimeout(evalScore, 150); }; try { sr.start(); } catch (e) { /* ok */ } }
      on = true; rec.textContent = 'Parar';
    };
    function manual() {
      out.textContent = '';
      out.append(el('p', { class: 'note', text: 'Este navegador não avalia a pronúncia sozinho. Ouça sua gravação e compare com o modelo.', en: 'This browser cannot score pronunciation. Listen to your recording and compare it with the model.' }));
      if (blob) out.append(el('audio', { controls: '', src: URL.createObjectURL(blob) }));
      out.append(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Enviar', onclick: e => { e.target.disabled = true; finish(0.8, true, { self: 1 }); (async () => { try { if (blob) await A().skillRec(it.id, blob, 0.8, ''); } catch (x) { /* ok */ } goNext(); })(); } }), el('button', { class: 'ghost', type: 'button', text: 'Quero tentar de novo', onclick: render })));
    }
  }

  /* ---------- Certificados e Neurociência: leitura + quiz ---------- */
  function cert(area, it) {
    area.append(el('ul', { class: 'sk-list pts' }, it.pts.map(p => el('li', { text: p }))), el('p', { class: 'mini', text: 'Formatos e notas mudam com o tempo. Confirme sempre no site oficial do exame.', en: 'Formats and scores change over time. Always confirm on the official exam website.' }));
    quiz(area, it.qs, PASS.cert, (sc, p) => finish(sc, p, {}));
  }
  function neuro(area, it) {
    area.append(el('div', { class: 'sk-read' }, it.txt.map(p => el('p', { text: p }))));
    quiz(area, it.qs, PASS.neuro, (sc, p) => finish(sc, p, {}));
  }

  /* ---------- Entendendo Gringos ---------- */
  function gringo(area, it) {
    area.append(accBar());
    const pool = []; tracks().find(t => t.kind === 'gringo').items.forEach(d => d.items.forEach(x => pool.push(x.pt)));
    it.items.forEach(x => area.append(el('div', { class: 'gr' },
      el('div', { class: 'gr-en' }, el('b', { text: x.en }), ' ', el('button', { class: 'ghost small', type: 'button', text: 'Ouvir', onclick: () => say(x.en, 0.85) })),
      el('div', { class: 'mini', text: 'Forma completa: ' + x.alt }), el('div', { class: 'gr-pt', text: x.pt }), el('p', { class: 'note', text: x.note }))));
    const qs = it.items.map((x, n) => {
      const wrong = pool.filter(p => p !== x.pt).sort((a, b) => ((a.length * 7 + n) % 5) - ((b.length * 7 + n) % 5)).slice(0, 2);
      const opts = [x.pt, ...wrong].sort((a, b) => (a < b ? -1 : 1)); return { q: 'O que significa “' + x.en + '”?', o: opts, a: opts.indexOf(x.pt), why: x.note };
    });
    area.append(el('h3', { class: 'sk-h3', text: 'Teste rápido', en: 'Quick test' })); quiz(area, qs, PASS.gringo, (sc, p) => finish(sc, p, {}));
  }

  /* ---------- Simulados com tempo ---------- */
  function exam(area, it) {
    const total = it.secs.reduce((n, s) => n + s.items.length, 0), best = prog(it.id);
    area.append(el('p', { text: it.secs.length + ' seções, ' + total + ' questões, ' + it.minutes + ' minutos. A nota final precisa de ' + pct(PASS.exam) + ' para concluir.', en: it.secs.length + ' sections, ' + total + ' questions, ' + it.minutes + ' minutes. You need ' + pct(PASS.exam) + ' overall to finish.' }),
      best.att ? el('p', { class: 'mini', text: 'Sua melhor nota: ' + pct(best.best) + ' em ' + best.att + ' tentativa(s).' }) : null, accBar());
    const stage = el('div', { class: 'ex' }); area.append(stage);
    area.querySelector('.seg').after(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Começar o simulado', onclick: begin })));
    function begin() {
      stop(); area.querySelectorAll('.actions').forEach(a => a.remove());
      const flat = []; it.secs.forEach(s => s.items.forEach(q => flat.push(Object.assign({ sec: s.name }, q))));
      const ans = new Array(flat.length).fill(-1); let i = 0, left = it.minutes * 60, plays = {};
      const clock = el('div', { class: 'clock', role: 'timer' }); stage.before(clock);
      const tick = () => { clock.textContent = 'Tempo: ' + pad(Math.floor(left / 60)) + ':' + pad(left % 60); if (left-- <= 0) { stop(); submit(); } };
      tick(); timers.push(setInterval(tick, 1000));
      function paint() {
        stage.textContent = ''; const q = flat[i];
        stage.append(el('p', { class: 'mini', text: q.sec + ' · questão ' + (i + 1) + ' de ' + flat.length }));
        if (q.audio) stage.append(el('button', { class: 'ghost', type: 'button', text: 'Ouvir (' + (2 - (plays[i] || 0)) + ' restantes)', onclick: e => { if ((plays[i] || 0) >= 2) return; plays[i] = (plays[i] || 0) + 1; say(q.audio, 0.85); e.target.textContent = 'Ouvir (' + (2 - plays[i]) + ' restantes)'; } }));
        if (q.text) stage.append(el('p', { class: 'sk-read', text: q.text }));
        stage.append(el('p', { class: 'sk-q', text: q.q }));
        const o = el('div', { class: 'opts' }); q.o.forEach((x, k) => o.append(el('button', { type: 'button', class: 'opt' + (ans[i] === k ? ' sel' : ''), text: x, onclick: () => { ans[i] = k; paint(); } }))); stage.append(o);
        stage.append(el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: 'Anterior', disabled: i ? undefined : '', onclick: () => { if (i) { i--; paint(); } } }),
          i + 1 < flat.length ? el('button', { class: 'primary', type: 'button', text: 'Próxima', onclick: () => { i++; paint(); } }) : el('button', { class: 'primary', type: 'button', text: 'Entregar', onclick: () => { stop(); submit(); } })));
      }
      function submit() {
        clock.remove(); stage.textContent = '';
        const by = {}; let ok = 0;
        flat.forEach((q, k) => { by[q.sec] = by[q.sec] || [0, 0]; by[q.sec][1]++; if (ans[k] === q.a) { ok++; by[q.sec][0]++; } });
        const sc = ok / flat.length, pass = sc >= PASS.exam;
        stage.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: 'Nota ' + pct(sc) + ' (' + ok + ' de ' + flat.length + '). ' + (pass ? 'Simulado concluído.' : 'Ainda não chegou em ' + pct(PASS.exam) + '. Reveja as trilhas e tente de novo.') }));
        Object.keys(by).forEach(k => stage.append(el('p', { class: 'mini', text: k + ': ' + by[k][0] + ' de ' + by[k][1] })));
        const rev = el('details', null, el('summary', { text: 'Ver gabarito' }));
        flat.forEach((q, k) => rev.append(el('p', { class: ans[k] === q.a ? 'okc' : 'badc', text: (k + 1) + '. ' + q.q + ' → ' + q.o[q.a] + (ans[k] === q.a ? '' : ' (você marcou: ' + (ans[k] < 0 ? 'em branco' : q.o[ans[k]]) + ')') })));
        stage.append(rev, el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: 'Refazer', onclick: render }), nextBtn()));
        finish(sc, pass, { by });
      }
      paint();
    }
  }

  /* ---------- Resenha com a Galera ---------- */
  function hang(area, it) {
    area.append(el('p', { class: 'mini', text: it.scene }), accBar());
    const modes = el('div', { class: 'seg', role: 'group', 'aria-label': 'Modo' }), body = el('div'); let m = 'ouvir', showPt = true;
    const paint = () => { modes.textContent = ''; [['ouvir', 'Ouvir e ler'], ['papel', 'Participar da conversa']].forEach(([k, n]) => modes.append(el('button', { type: 'button', 'aria-pressed': String(m === k), text: n, onclick: () => { stop(); m = k; paint(); } }))); body.textContent = ''; (m === 'ouvir' ? listenMode : roleMode)(); };
    function listenMode() {
      const chat = el('div', { class: 'chat' }); it.lines.forEach(l => chat.append(el('div', { class: 'bub b' + (it.lines.findIndex(x => x.who === l.who) === 0 ? 'a' : 'b') }, el('b', { text: l.who }), el('div', { text: l.en }), el('div', { class: 'mini pt', text: l.pt, hidden: !showPt }), el('button', { class: 'ghost small', type: 'button', text: 'Ouvir', onclick: () => say(l.en, A().P().prefs.speed) }))));
      body.append(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Ouvir a conversa toda', onclick: () => { let i = 0; (function nxt() { if (i < it.lines.length) say(it.lines[i++].en, A().P().prefs.speed, nxt); })(); } }),
        el('button', { class: 'ghost', type: 'button', text: 'Mostrar/esconder tradução', onclick: () => { showPt = !showPt; chat.querySelectorAll('.pt').forEach(x => { x.hidden = !showPt; }); } })), chat);
    }
    function roleMode() {
      const who = [...new Set(it.lines.map(l => l.who))]; let me = null;
      body.append(el('p', { class: 'mini', text: 'Escolha seu papel. O outro personagem fala por voz; nas suas falas você vê a tradução e digita em inglês.', en: 'Choose your role. The other character speaks aloud; on your lines you see the translation and type in English.' }));
      const pick = el('div', { class: 'seg' }); who.forEach(w => pick.append(el('button', { type: 'button', text: w, onclick: () => { me = w; run(); } }))); body.append(pick);
      const chat = el('div', { class: 'chat' }); body.append(chat);
      function run() {
        pick.remove(); let i = 0; const scores = [];
        (function step() {
          while (i < it.lines.length && it.lines[i].who !== me) { const l = it.lines[i++]; chat.append(el('div', { class: 'bub ba' }, el('b', { text: l.who }), el('div', { text: l.en }), el('div', { class: 'mini', text: l.pt }))); say(l.en, A().P().prefs.speed); }
          if (i >= it.lines.length) {
            const sc = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0, pass = sc >= PASS.hang;
            chat.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: 'Sua média nas falas: ' + pct(sc) + (pass ? '. Conversa concluída.' : '. Precisa de ' + pct(PASS.hang) + '. Tente de novo.') }), el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: 'Refazer', onclick: render }), nextBtn()));
            finish(sc, pass, {}); return;
          }
          const l = it.lines[i], inp = el('input', { type: 'text', class: 'sk-inp', 'aria-label': 'Sua fala em inglês', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
          const bub = el('div', { class: 'bub bb' }, el('b', { text: me + ' (você)' }), el('div', { class: 'mini', text: 'Diga em inglês: ' + l.pt }), inp);
          const go = el('button', { class: 'primary small', type: 'button', text: 'Responder' }), hear = el('button', { class: 'ghost small', type: 'button', text: 'Dica em áudio', onclick: () => say(l.en, 0.75) });
          bub.append(el('div', { class: 'actions' }, go, hear)); chat.append(bub); inp.focus();
          const submit = () => { if (go.disabled) return; const r = A().align(A().norm(l.en).split(' '), A().norm(inp.value).split(' ').filter(Boolean)); scores.push(r.acc); go.disabled = true; hear.disabled = true; inp.disabled = true; bub.append(el('div', { class: 'mini ' + (r.acc >= PASS.hang ? 'okc' : 'badc'), text: (r.acc >= PASS.hang ? 'Boa: ' : 'O certo era: ') + l.en + ' (' + pct(r.acc) + ')' })); i++; setTimeout(step, 400); };
          go.onclick = submit; inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
        })();
      }
    }
    area.append(modes, body); paint();
  }

  function home(root, name) {
    root.textContent = '';
    const A_ = A(), hour = new Date().getHours(), greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
    root.append(el('div', null, el('h1', { class: 'hello', text: greet + (name && name !== 'aluno' ? ', ' + name : '') + '! 👋' }), el('p', { class: 'hello-sub', text: 'O que vamos aprender hoje?' })));
    const nextT = tracks().find(t => stat(t).done < stat(t).total);
    root.append(el('button', { class: 'bigbtn', type: 'button', onclick: () => { if (!A_.nextSentence()) open(nextT.id); } }, el('span', { class: 'ic', text: '▶️' }), el('span', null, el('b', { text: 'Continuar de onde parei' }), el('small', { text: 'Frases do inglês do dia a dia, uma de cada vez' }))));
    root.append(el('h2', { class: 'sk-h', text: 'Escolha uma atividade', en: 'Choose an activity' }));
    const g = el('div', { class: 'tiles' });
    tracks().forEach(t => { const s = stat(t), done = s.done === s.total, n = Math.min(5, Math.round(s.done / s.total * 5));
      g.append(el('button', { class: 'tile' + (done ? ' done' : ''), type: 'button', onclick: () => open(t.id) }, el('span', { class: 'ic', text: ICON[t.kind] }), el('b', { text: t.title }), el('span', { class: 'd', text: SIMPLE[t.kind] }),
        el('span', { class: 'stars', 'aria-label': s.done + ' de ' + s.total + ' feitos', text: '★'.repeat(n) + '☆'.repeat(5 - n) + '  ' + s.done + '/' + s.total }))); });
    root.append(g);
  }
  /* ---------- atividade dentro da tela "Hoje" ---------- */
  const KINDS = () => Object.assign({ vocab, listen, write, speak, cert, neuro, gringo, exam, hang }, window.JRN ? window.JRN.kinds : {});
  function embedRender() {
    stop(); const E = EMB, a = E.area; a.textContent = ''; a.classList.add('sk-area');
    const it = cur.item, h = it.title || it.sit; if (h) a.append(el('h2', { class: 'sk-h', text: h }));
    KINDS()[cur.track.kind](a, it, cur.track);
  }
  function embed(area, trackId, itemId, onDone, next) {
    const t = trackById(trackId); if (!t) return false;
    const it = t.items.find(x => x.id === itemId); if (!it || !A().itemOpen(it)) return false;
    cur = { track: t, item: it }; EMB = { area, onDone, next }; embedRender(); return true;
  }
  function unembed() { if (EMB) { EMB = null; stop(); } }
  window.SKH = { say, accBar, quiz, finish, nextBtn, render, goNext, embedded: () => !!EMB, ptLine: (t, l) => A().ptLine(t, l), el };
  window.SKUI = { side, open, stop, title, home, ICON, KIND: KIND_LABEL, embed, unembed, stage: rhythmStage, evolution };
})();
