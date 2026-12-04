/* English Adventure UB – jornada: questionário, plano, Roleplay, Falando com Alex e nivelamento. */
(function () {
  'use strict';
  const A = () => window.EAUB, H = () => window.SKH;
  const el = (...a) => A().el(...a);
  const pct = x => Math.round(x * 100) + '%';
  const pad = n => String(n).padStart(2, '0');
  const CAL = 'https://cal.com/lockinaprendaingles/small-talking';
  const CTX = [{ k: 'familia', n: 'Família e casa', ic: '🏠' }, { k: 'escola', n: 'Escola', ic: '🎒' }, { k: 'academico', n: 'Vida acadêmica', ic: '🎓' }, { k: 'profissional', n: 'Trabalho', ic: '💼' }];
  const LEVELS = ['A1', 'A2', 'B1'];
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  const calLink = txt => el('a', { class: 'ghost calbtn', href: CAL, target: '_blank', rel: 'noopener', text: txt || '📅 Agendar conversa de 15 minutos com o Lorekeeper' });
  let timers = [], recStream = null;
  const stopAll = () => { timers.forEach(clearInterval); timers = []; try { speechSynthesis.cancel(); } catch (e) { /* ok */ } if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; } };

  /* ---------- plano personalizado ---------- */
  const onb = () => A().P().prefs.onb || null;
  const effLevel = () => (A().P().prefs.placed) || (onb() && onb().level) || 'A1';
  function buildPlan(ctxScore, level) {
    const tr = A().content().tracks, plan = [];
    LEVELS.slice(LEVELS.indexOf(level)).forEach(L => {
      const story = tr.filter(t => t.level === L && t.id.includes('-hist-')).sort((a, b) => (ctxScore[b.ctx] || 0) - (ctxScore[a.ctx] || 0));
      const rest = tr.filter(t => t.level === L && !t.id.includes('-hist-'));
      story.filter(t => (ctxScore[t.ctx] || 0) > 0).forEach(t => plan.push(t.id)); rest.forEach(t => plan.push(t.id)); story.filter(t => !(ctxScore[t.ctx] || 0)).forEach(t => plan.push(t.id));
    });
    LEVELS.slice(0, LEVELS.indexOf(level)).forEach(L => tr.filter(t => t.level === L).forEach(t => plan.push(t.id)));
    return plan;
  }
  function order(tracks) {
    const o = onb(); if (!o || !o.plan) return tracks;
    const idx = id => { const i = o.plan.indexOf(id); return i < 0 ? 999 : i; };
    return tracks.slice().sort((a, b) => idx(a.id) - idx(b.id));
  }
  const isPriority = t => { const o = onb(); return !!(o && t.ctx && t.ctx !== 'geral' && (o.ctx[t.ctx] || 0) >= 2); };

  /* ---------- questionário inicial ---------- */
  const CANDO = [
    ['A1', 'Consigo me apresentar e dizer de onde sou em inglês.'], ['A1', 'Consigo pedir comida e perguntar um preço.'],
    ['A2', 'Consigo contar o que fiz no fim de semana passado.'], ['A2', 'Consigo fazer uma ligação simples (marcar horário, pedir informação).'],
    ['B1', 'Consigo explicar minha opinião e dar motivos.'], ['B1', 'Consigo resolver um problema com um atendente (compra, entrega, reembolso).']
  ];
  function onboard(root, done) {
    stopAll(); root.textContent = '';
    const ans = { ctx: { familia: 1, escola: 1, academico: 1, profissional: 1 }, cando: {}, minutes: 120, months: 6 };
    const seg = (opts, cur, on) => { const b = el('div', { class: 'seg' }); const paint = () => { b.textContent = ''; opts.forEach(([v, n]) => b.append(el('button', { type: 'button', 'aria-pressed': String(cur() === v), text: n, onclick: () => { on(v); paint(); } }))); }; paint(); return b; };
    root.append(el('h1', { class: 'hello', text: 'Vamos montar o seu plano 🧭' }), el('p', { class: 'hello-sub', text: 'São 3 perguntas rápidas. Não existe resposta errada.' }));
    root.append(el('h2', { class: 'sk-h', text: '1. Onde você mais precisa do inglês?' }), el('p', { class: 'mini', text: 'Marque o quanto cada lugar é importante para você.' }));
    CTX.forEach(c => root.append(el('div', { class: 'qrow' }, el('b', { text: c.ic + ' ' + c.n }), seg([[0, 'Nada'], [1, 'Pouco'], [2, 'Importante'], [3, 'Muito']], () => ans.ctx[c.k], v => { ans.ctx[c.k] = v; }))));
    root.append(el('h2', { class: 'sk-h', text: '2. O que você já consegue fazer?' }), el('p', { class: 'mini', text: 'Marque só o que você faz com segurança hoje.' }));
    CANDO.forEach(([L, t], i) => { const cb = el('input', { type: 'checkbox', id: 'cd' + i }); cb.onchange = () => { ans.cando[i] = cb.checked; }; root.append(el('label', { class: 'cando', for: 'cd' + i }, cb, ' ' + t)); });
    root.append(el('h2', { class: 'sk-h', text: '3. Quanto tempo você tem?' }), el('div', { class: 'qrow' }, el('b', { text: 'Por semana' }), seg([[60, '1 hora'], [120, '2 horas'], [240, '4 horas'], [360, '6 horas ou mais']], () => ans.minutes, v => { ans.minutes = v; })),
      el('div', { class: 'qrow' }, el('b', { text: 'Quero chegar lá em' }), seg([[3, '3 meses'], [6, '6 meses'], [12, '1 ano']], () => ans.months, v => { ans.months = v; })));
    const out = el('div', { class: 'plan', 'aria-live': 'polite' });
    root.append(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Montar meu plano', onclick: () => result() })), out);
    function result() {
      const yes = L => CANDO.filter(([l], i) => l === L && ans.cando[i]).length;
      const level = yes('A1') < 2 ? 'A1' : yes('A2') < 2 ? 'A2' : 'B1';
      const ranked = CTX.slice().sort((a, b) => ans.ctx[b.k] - ans.ctx[a.k]);
      const plan = buildPlan(ans.ctx, level), perWeek = ans.minutes <= 60 ? 3 : ans.minutes <= 120 ? 5 : ans.minutes <= 240 ? 8 : 12, every = ans.minutes >= 120 ? 'toda semana' : 'a cada 2 semanas';
      out.textContent = '';
      out.append(el('h2', { class: 'sk-h', text: 'Seu plano' }),
        el('p', null, el('b', { text: 'Você começa no nível ' + level + '. ' }), 'As histórias dos lugares mais importantes para você vêm primeiro.'),
        el('ol', { class: 'sk-list' }, ranked.filter(c => ans.ctx[c.k] > 0).map((c, i) => el('li', { text: (i + 1) + 'º ' + c.ic + ' ' + c.n + ' (' + ['', 'prioridade baixa', 'prioridade média', 'prioridade alta'][ans.ctx[c.k]] + ')' }))),
        el('p', { text: 'Ritmo sugerido: ' + perWeek + ' atividades por semana (cerca de ' + Math.round(ans.minutes / perWeek) + ' minutos cada) e uma conversa de 15 minutos com o instrutor Lorekeeper ' + every + '. Meta: ' + ans.months + ' meses.' }),
        el('p', { class: 'mini', text: 'Para concluir o curso, todas as 12 ligações da trilha “Falando com Alex” são obrigatórias.' }),
        el('div', { class: 'actions' }, calLink(), el('button', { class: 'primary', type: 'button', text: 'Começar meu plano', onclick: () => { A().saveOnb({ ctx: ans.ctx, level, minutes: ans.minutes, months: ans.months, plan, at: Date.now() }); done(); } })));
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ---------- cartão do plano na tela inicial ---------- */
  function homeExtra(root) {
    const o = onb(), P = A().P(), c = course();
    const box = el('div', { class: 'card plancard' });
    if (!o) box.append(el('b', { text: '🧭 Monte seu plano de estudos' }), el('p', { class: 'mini', text: 'Responda 3 perguntas e a plataforma escolhe a sequência certa para você.' }), el('button', { class: 'primary', type: 'button', text: 'Responder agora', onclick: () => A().showView('onb') }));
    else box.append(el('b', { text: '🧭 Seu plano · nível ' + effLevel() }), el('p', { class: 'mini', text: 'Prioridade: ' + CTX.filter(x => (o.ctx[x.k] || 0) >= 2).map(x => x.ic + ' ' + x.n).join(', ') + '.' }), el('div', { class: 'actions' }, calLink('📅 Agendar aula de 15 min'), el('button', { class: 'ghost', type: 'button', text: 'Refazer o questionário', onclick: () => A().showView('onb') }), el('button', { class: 'ghost', type: 'button', text: '🚀 Teste de nivelamento', onclick: () => A().showView('place') })));
    root.append(box);
    const need = el('div', { class: 'card ' + (c.done ? 'ok' : '') }, el('b', { text: c.done ? '🎓 Curso concluído! Parabéns!' : '🎯 Para concluir o curso' }),
      el('p', { class: 'mini', text: c.done ? 'Você terminou as frases e as 12 ligações com o Alex.' : 'Frases de nível: ' + c.sd + '/' + c.st + '. Ligações com o Alex: ' + c.ad + '/' + c.at + ' (obrigatório).' }));
    root.append(need);
  }
  function course() {
    const o = A().overall(), sk = A().data().tracks.find(t => t.kind === 'alex'), P = A().P();
    const ad = sk.items.filter(i => P.skill[i.id] && P.skill[i.id].done).length;
    return { sd: o.sd, st: o.st, ad, at: sk.items.length, done: o.sd === o.st && ad === sk.items.length };
  }

  /* ---------- reconhecimento de voz e gravação ---------- */
  function hear(lang, onText, onEnd, continuous) {
    const R = SR(); if (!R) { onEnd && onEnd('no-sr'); return null; }
    const r = new R(); r.lang = lang; r.interimResults = false; r.continuous = !!continuous; r.maxAlternatives = 1; let text = '';
    r.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(' ').trim(); };
    r.onerror = e => { onEnd && onEnd(e.error); onEnd = null; };
    r.onend = () => { if (onEnd) { onText(text); onEnd = null; } };
    try { r.start(); } catch (e) { /* ok */ } return r;
  }
  async function recStart() {
    try { recStream = await navigator.mediaDevices.getUserMedia({ audio: true }); const ch = [], mr = new MediaRecorder(recStream); mr.ondataavailable = e => ch.push(e.data); mr.start();
      return { stop: () => new Promise(res => { mr.onstop = () => { if (recStream) { recStream.getTracks().forEach(t => t.stop()); recStream = null; } res(new Blob(ch, { type: mr.mimeType })); }; if (mr.state !== 'inactive') mr.stop(); else res(null); }) };
    } catch (e) { return null; }
  }
  const strip = r => { const s = el('div', { class: 'strip' }); r.ops.forEach(o => s.append(el('span', { class: 'w ' + o.k, text: o.k === 'extra' ? o.u : o.t }))); return s; };
  const score = (target, said) => A().align(A().norm(target).split(' ').filter(Boolean), A().norm(said).split(' ').filter(Boolean));

  /* ---------- Roleplay ---------- */
  const wc = t => (t.trim().match(/\S+/g) || []).length;
  const paras = t => t.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  // Traduz parágrafo a parágrafo (limite de 2.000 caracteres por pedido). Ordem: Edge Function, depois tradutor do navegador.
  async function translate(txt) {
    const ps = paras(txt), out = [];
    for (const p of ps) {
      const r = await A().translate(p, 'en');
      if (r.translation) { out.push(r.translation); continue; }
      if (r.code === 'login' || r.code === 'long') return { error: r.error, code: r.code };
      const local = await browserTranslate(p);
      if (local) { out.push(local); continue; }
      return { error: r.error, code: r.code };
    }
    return { text: out.join('\n\n') };
  }
  async function browserTranslate(p) {
    const lim = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    try {
      if (typeof self.Translator === 'undefined') return null;
      const av = await lim(self.Translator.availability({ sourceLanguage: 'pt', targetLanguage: 'en' }), 3000); if (av !== 'available') return null;
      const tr = await lim(self.Translator.create({ sourceLanguage: 'pt', targetLanguage: 'en' }), 5000);
      return await lim(tr.translate(p), 15000);
    } catch (e) { return null; }
  }
  function roleplay(area, it) {
    const KEY = 'eaub-rp-' + it.id; let st = { step: 1, pt: '', en: '', heard: {}, typed: {}, said: {} };
    try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ok */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ok */ } };
    const NAMES = ['1 Escrever', '2 Traduzir', '3 Ouvir', '4 Digitar', '5 Falar', '6 Lacunas'];
    const nav = el('div', { class: 'seg rp-nav', role: 'group', 'aria-label': 'Etapas' }), body = el('div', { class: 'rp-body' });
    area.append(el('p', { class: 'note', text: 'Sugestão de tema: ' + it.suggest }), nav, body);
    const go = n => { st.step = Math.max(st.step, n); stopAll(); save(); show(n); };
    function show(n) {
      nav.textContent = ''; NAMES.forEach((x, i) => nav.append(el('button', { type: 'button', 'aria-pressed': String(i + 1 === n), disabled: i + 1 > st.step ? '' : undefined, text: (i + 1 > st.step ? '🔒 ' : '') + x, onclick: () => show(i + 1) })));
      body.textContent = ''; [s1, s2, s3, s4, s5, s6][n - 1]();
    }
    function s1() {
      body.append(el('p', { text: 'Escreva em português sobre um assunto seu: no mínimo 3 parágrafos (separe com uma linha em branco) e 150 caracteres.' }));
      const ta = el('textarea', { rows: 10, 'aria-label': 'Seu texto em português', placeholder: 'Escreva aqui…' }); ta.value = st.pt;
      const info = el('p', { class: 'mini', 'aria-live': 'polite' }), btn = el('button', { class: 'primary', type: 'button', text: 'Continuar para a tradução' });
      const upd = () => { st.pt = ta.value; const w = ta.value.trim().length, p = paras(ta.value).length; info.textContent = w + ' caracteres (mínimo 150) · ' + p + ' parágrafos (mínimo 3)'; info.className = 'mini ' + (w >= 150 && p >= 3 ? 'okc' : ''); btn.disabled = !(w >= 150 && p >= 3); save(); };
      ta.oninput = upd; btn.onclick = () => go(2); body.append(ta, info, el('div', { class: 'actions' }, btn)); upd();
    }
    function s2() {
      body.append(el('p', { text: 'À esquerda, seu texto em português. À direita, a tradução em inglês.' }));
      const pt = el('textarea', { rows: 12, id: 'tr-pt', 'aria-label': 'Texto em português', placeholder: 'Escreva ou cole aqui o texto em português…', maxlength: String(A().MAX_TR * 5) }), en = el('textarea', { rows: 12, id: 'tr-en', 'aria-label': 'Tradução em inglês', placeholder: 'A tradução aparece aqui.' });
      pt.value = st.pt; en.value = st.en;
      const cnt = el('div', { class: 'mini', 'aria-live': 'polite' }), note = el('p', { class: 'note', 'aria-live': 'polite' }), info = el('div', { class: 'expl' });
      const go2 = el('button', { class: 'primary', type: 'button', text: '🌐 Traduzir' }), ok = el('button', { class: 'primary', type: 'button', text: 'Usar a tradução e ouvir' });
      body.append(el('div', { class: 'tr2' }, el('div', null, el('label', { for: 'tr-pt', class: 'trlab', text: '🇧🇷 Português' }), pt, cnt), el('div', null, el('label', { for: 'tr-en', class: 'trlab', text: '🇺🇸 English' }), en)), note, el('div', { class: 'actions' }, go2, ok), info);
      const longest = () => Math.max(0, ...paras(pt.value).map(x => x.length));
      const upd = () => { const n = pt.value.length, L = longest(); cnt.textContent = n + ' caracteres' + (L > A().MAX_TR ? ' · um parágrafo passa de ' + A().MAX_TR + ' caracteres, divida em partes menores' : ''); cnt.className = 'mini ' + (L > A().MAX_TR ? 'badc' : ''); go2.disabled = !pt.value.trim() || L > A().MAX_TR; ok.disabled = wc(en.value) < 3; };
      const explain = () => { const e = A().norm(en.value).split(' ').filter(Boolean), keys = [...new Set(e.filter(w => w.length > 5))].slice(0, 6); info.textContent = ''; if (!e.length) return;
        info.append(el('p', { text: 'Standard English: this text has ' + paras(en.value).length + ' paragraphs and about ' + e.length + ' words. Key words: ' + keys.join(', ') + '.' }), el('p', { class: 'ital', text: 'Português: este texto tem ' + paras(en.value).length + ' parágrafos e cerca de ' + e.length + ' palavras. Palavras-chave: ' + keys.join(', ') + '.' })); };
      pt.oninput = () => { st.pt = pt.value; save(); upd(); };
      en.oninput = () => { st.en = en.value; save(); upd(); explain(); };
      const run = async () => {
        note.className = 'note'; note.textContent = '⏳ Traduzindo… aguarde alguns segundos.'; go2.disabled = true; pt.disabled = true;
        const r = await translate(pt.value); pt.disabled = false;
        if (r.text) { st.en = r.text; en.value = r.text; save(); note.textContent = 'Tradução pronta. Você pode ajustar o inglês antes de continuar.'; }
        else { note.className = 'note warn'; note.textContent = r.error + (r.code === 'login' || r.code === 'long' ? '' : ' Você também pode escrever ou colar a tradução no campo da direita.'); }
        upd(); explain();
      };
      go2.onclick = run; ok.onclick = () => { st.en = en.value; go(3); };
      upd(); explain(); if (!st.en && pt.value.trim() && !go2.disabled) run();
      body.append(el('p', { class: 'mini', text: 'Sotaques: o texto é o mesmo e o áudio muda na próxima etapa (americano, britânico, australiano, sul-africano e indiano).' }));
    }
    function s3() {
      body.append(el('p', { text: 'Ouça cada parágrafo. Para liberar a próxima etapa, ouça todos em pelo menos 2 sotaques diferentes.' }), H().accBar());
      const list = paras(st.en), status = el('p', { class: 'mini', 'aria-live': 'polite' }), next = el('button', { class: 'primary', type: 'button', text: 'Continuar para digitar' });
      const chk = () => { const okAll = list.every((_, i) => Object.keys(st.heard[i] || {}).length >= 2); next.disabled = !okAll; status.textContent = okAll ? 'Tudo ouvido. Pode continuar.' : 'Ainda faltam parágrafos para ouvir em 2 sotaques.'; };
      list.forEach((p, i) => body.append(el('div', { class: 'para' }, el('p', { text: p }), el('div', { class: 'seg' }, A().ACC.map(a => el('button', { type: 'button', text: a.f + ' ' + a.name, onclick: () => { A().speakLang(p, a.lang, A().P().prefs.speed); st.heard[i] = Object.assign(st.heard[i] || {}, { [a.k]: 1 }); save(); chk(); } }))))));
      next.onclick = () => go(4); body.append(status, el('div', { class: 'actions' }, next)); chk();
    }
    function s4() {
      body.append(el('p', { text: 'Agora digite o texto em inglês, parágrafo por parágrafo. Ouça e escreva o que vê. Precisa de 90% em cada um.' }));
      const list = paras(st.en), next = el('button', { class: 'primary', type: 'button', text: 'Continuar para falar' }); next.disabled = !list.every((_, i) => (st.typed[i] || 0) >= 0.9);
      list.forEach((p, i) => { const ta = el('textarea', { rows: 4, 'aria-label': 'Parágrafo ' + (i + 1), placeholder: 'Parágrafo ' + (i + 1) }), out = el('div');
        body.append(el('div', { class: 'para' }, el('div', { class: 'actions' }, el('button', { class: 'ghost small', type: 'button', text: '🔊 Ouvir parágrafo ' + (i + 1), onclick: () => H().say(p, A().P().prefs.speed) }), el('button', { class: 'ghost small', type: 'button', text: 'Verificar', onclick: () => { const r = score(p, ta.value); out.textContent = ''; out.append(strip(r), el('p', { class: 'mini ' + (r.acc >= 0.9 ? 'okc' : 'badc'), text: pct(r.acc) + (r.acc >= 0.9 ? ' · muito bom' : ' · tente corrigir as palavras marcadas') })); st.typed[i] = Math.max(st.typed[i] || 0, r.acc); save(); next.disabled = !list.every((_, k) => (st.typed[k] || 0) >= 0.9); } })), ta, out)); });
      next.onclick = () => go(5); body.append(el('div', { class: 'actions' }, next));
    }
    function s5() {
      body.append(el('p', { text: 'Leia cada parágrafo em voz alta e grave. Você recebe a nota na hora. Chegue a 60% (ou tente 3 vezes).' }));
      const list = paras(st.en), next = el('button', { class: 'primary', type: 'button', text: 'Continuar para as lacunas' }), att = {};
      const okAll = () => list.every((_, i) => (st.said[i] || 0) >= 0.6 || (att[i] || 0) >= 3); next.disabled = !okAll();
      if (!SR()) body.append(el('p', { class: 'note warn', text: 'Este navegador não avalia a pronúncia. Use o Chrome ou o Edge para receber a nota.' }));
      list.forEach((p, i) => { const b = el('button', { class: 'primary small', type: 'button', text: '🎙️ Gravar parágrafo ' + (i + 1) }), out = el('div', { 'aria-live': 'polite' }); let on = false, rec = null, sr = null, text = '';
        b.onclick = async () => { if (on) { on = false; b.textContent = '🎙️ Gravar parágrafo ' + (i + 1); if (sr) sr.stop(); return; }
          out.textContent = ''; text = ''; rec = await recStart(); on = true; b.textContent = '⏹️ Parar';
          sr = hear(A().accent().lang, t => { text = t; }, async err => { on = false; b.textContent = '🎙️ Gravar parágrafo ' + (i + 1); const blob = rec ? await rec.stop() : null; if (err && err !== undefined) { out.append(el('p', { class: 'note warn', text: 'Não consegui avaliar (' + err + ').' })); } if (text) { const r = score(p, text); att[i] = (att[i] || 0) + 1; st.said[i] = Math.max(st.said[i] || 0, r.acc); save(); out.append(strip(r), el('p', { class: 'mini ' + (r.acc >= 0.6 ? 'okc' : 'badc'), text: 'Pronúncia ' + pct(r.acc) })); if (blob) { out.append(el('audio', { controls: '', src: URL.createObjectURL(blob) })); try { await A().skillRec(it.id, blob, r.acc, text); } catch (e) { /* ok */ } } next.disabled = !okAll(); } }, true); };
        body.append(el('div', { class: 'para' }, el('p', { text: p }), b, out)); });
      next.onclick = () => go(6); body.append(el('div', { class: 'actions' }, next));
    }
    function s6() {
      const known = A().allWords(), words = st.en.split(/(\s+)/); let k = 0; const blanks = [];
      const cloze = el('div', { class: 'cloze' });
      words.forEach(w => { const clean = A().norm(w); if (clean && clean.length >= 4 && known.has(clean) && !/[0-9]/.test(clean) && (++k % 4 === 0) && blanks.length < 14) { const inp = el('input', { type: 'text', class: 'gap', 'aria-label': 'Palavra escondida ' + (blanks.length + 1), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', size: Math.max(4, clean.length + 1) }); blanks.push({ clean, inp }); cloze.append(inp, w.replace(/[A-Za-z0-9']+/, '')); } else cloze.append(document.createTextNode(w)); });
      body.append(el('p', { text: 'Preencha as palavras escondidas com o que você aprendeu.' }), cloze);
      const out = el('div', { 'aria-live': 'polite' }); let clozeScore = null;
      const chk = el('button', { class: 'primary', type: 'button', text: 'Corrigir lacunas', onclick: () => { let ok = 0; blanks.forEach(b => { const right = A().norm(b.inp.value) === b.clean; b.inp.className = 'gap ' + (right ? 'okg' : 'badg'); if (right) ok++; else b.inp.title = 'Resposta: ' + b.clean; }); clozeScore = blanks.length ? ok / blanks.length : 1; out.textContent = ''; out.append(el('p', { class: 'sk-score ' + (clozeScore >= 0.7 ? 'ok' : 'bad'), text: 'Você acertou ' + ok + ' de ' + blanks.length + ' (' + pct(clozeScore) + '). As erradas mostram a resposta ao passar o mouse; veja: ' + blanks.filter(b => A().norm(b.inp.value) !== b.clean).map(b => b.clean).join(', ') })); } });
      body.append(el('div', { class: 'actions' }, chk), out, el('h3', { class: 'sk-h3', text: 'Agora leia o texto completo' }), el('p', { class: 'mini', text: 'Leia em voz alta e veja sua pronúncia na hora.' }));
      const pout = el('div', { 'aria-live': 'polite' }), rb = el('button', { class: 'primary', type: 'button', text: '🎙️ Ler o texto completo' }); let on = false, rec = null, sr = null, text = '';
      rb.onclick = async () => { if (on) { on = false; rb.textContent = '🎙️ Ler o texto completo'; if (sr) sr.stop(); return; } pout.textContent = ''; text = ''; rec = await recStart(); on = true; rb.textContent = '⏹️ Parar';
        sr = hear(A().accent().lang, t => { text = t; }, async err => { on = false; rb.textContent = '🎙️ Ler o texto completo'; const blob = rec ? await rec.stop() : null; if (!text) { pout.append(el('p', { class: 'note warn', text: 'Não consegui ouvir sua voz' + (err ? ' (' + err + ')' : '') + '. Tente de novo.' })); return; }
          const r = score(st.en.replace(/\n+/g, ' '), text), pass = (clozeScore == null ? 0 : clozeScore) >= 0.7 && r.acc >= 0.6;
          pout.append(strip(r), el('p', { class: 'sk-score ' + (r.acc >= 0.6 ? 'ok' : 'bad'), text: 'Pronúncia: ' + pct(r.acc) + '. Feedback na hora, sem esperar.' }));
          if (blob) { pout.append(el('audio', { controls: '', src: URL.createObjectURL(blob) })); try { await A().skillRec(it.id, blob, r.acc, text); } catch (e) { /* ok */ } }
          pout.append(el('div', { class: 'card lore' }, el('b', { text: '👤 Seu instrutor Lorekeeper vai dar o feedback completo' }), el('p', { text: 'Na conversa agendada de 15 minutos, o Lorekeeper revê seu texto e sua pronúncia com você.' }), calLink()));
          H().finish(((clozeScore || 0) + r.acc) / 2, pass, {}); if (!pass) pout.append(el('p', { class: 'note warn', text: 'Para concluir: acerte 70% das lacunas e chegue a 60% na leitura. Corrija as lacunas e tente de novo.' })); else pout.append(H().nextBtn()); }, true); };
      body.append(rb, pout);
    }
    show(Math.min(st.step, 6));
  }

  /* ---------- Falando com Alex ---------- */
  function alex(area, it) {
    const lang = it.lang, P = A().P();
    area.append(el('div', { class: 'phonebar' }, el('b', { text: '📞 ' + it.shop }), el('span', { class: 'mini', text: ' · ' + it.city + ' · você fala com ' + (it.client || 'o cliente') + ' e com Alex' })), el('p', { class: 'note', text: it.note }), el('p', { class: 'mini', text: 'Esta trilha é obrigatória para concluir o curso.' }));
    const pick = el('div', { class: 'seg', role: 'group', 'aria-label': 'Seu papel' }); area.append(el('p', { text: 'Escolha seu papel na ligação:' }), pick);
    [['C', '🙋 Eu sou o cliente (' + it.client + ')'], ['A', '🎧 Eu sou o Alex, o atendente']].forEach(([k, n]) => pick.append(el('button', { type: 'button', text: n, onclick: () => run(k) })));
    const chat = el('div', { class: 'chat phone' }); area.append(chat);
    function run(me) {
      pick.remove(); stopAll(); chat.textContent = ''; let i = 0; const sc = [];
      (function step() {
        while (i < it.lines.length && it.lines[i].who !== me) { const l = it.lines[i++]; chat.append(el('div', { class: 'bub ba' }, el('b', { text: l.who === 'A' ? 'Alex' : it.client }), el('div', { text: l.en }), el('div', { class: 'mini', text: l.pt }))); A().speakLang(l.en, lang, A().P().prefs.speed); }
        if (i >= it.lines.length) {
          const avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0, pass = avg >= 0.75;
          chat.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: 'Média nas suas falas: ' + pct(avg) + (pass ? '. Ligação concluída.' : '. Precisa de 75%. Tente de novo.') }), el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: 'Refazer a ligação', onclick: H().render }), pass ? H().nextBtn() : null));
          H().finish(avg, pass, { role: me }); return;
        }
        const l = it.lines[i], inp = el('input', { type: 'text', class: 'sk-inp', 'aria-label': 'Sua fala em inglês', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
        const bub = el('div', { class: 'bub bb' }, el('b', { text: (me === 'A' ? 'Alex' : it.client) + ' (você)' }), el('div', { class: 'mini', text: 'Diga em inglês: ' + l.pt }), inp), hint = el('div', { class: 'mini', hidden: true, text: 'Dica: ' + l.en });
        const go = el('button', { class: 'primary small', type: 'button', text: 'Responder' }), mic = el('button', { class: 'ghost small', type: 'button', text: '🎙️ Falar' }), hb = el('button', { class: 'ghost small', type: 'button', text: '💡 Dica', onclick: () => { hint.hidden = false; } });
        bub.append(hint, el('div', { class: 'actions' }, go, SR() ? mic : null, hb)); chat.append(bub); inp.focus();
        let finished = false; const fin = said => { if (finished) return; finished = true; const r = score(l.en, said); sc.push(r.acc); [go, mic, hb, inp].forEach(x => { x.disabled = true; }); bub.append(strip(r), el('div', { class: 'mini ' + (r.acc >= 0.75 ? 'okc' : 'badc'), text: (r.acc >= 0.75 ? 'Boa! ' : 'O certo era: ' + l.en + ' ') + '(' + pct(r.acc) + ')' })); i++; setTimeout(step, 500); };
        go.onclick = () => fin(inp.value); inp.addEventListener('keydown', e => { if (e.key === 'Enter') fin(inp.value); });
        mic.onclick = () => { mic.textContent = '… ouvindo'; hear(lang, t => { inp.value = t; fin(t); }, err => { mic.textContent = '🎙️ Falar'; if (err) bub.append(el('p', { class: 'note warn', text: 'Não consegui ouvir (' + err + '). Digite ou tente de novo.' })); }, false); };
      })();
    }
  }

  /* ---------- nivelamento (4 habilidades, 32 minutos) ---------- */
  function placement(root) {
    stopAll(); root.textContent = ''; const D = A().data().place, cur = effLevel(), targets = LEVELS.filter(L => LEVELS.indexOf(L) > LEVELS.indexOf(cur) && D[L]);
    root.append(el('h1', { class: 'hello', text: '🚀 Teste de nivelamento' }));
    if (!targets.length) { root.append(el('p', { class: 'hello-sub', text: 'Você já está no nível mais alto disponível (' + cur + ').' })); return; }
    root.append(el('p', { class: 'hello-sub', text: 'Seu nível hoje: ' + cur + '. Passe nas 4 habilidades para subir de nível.' }),
      el('ul', { class: 'sk-list' }, ['Leitura (8 min)', 'Escuta (8 min)', 'Escrita (8 min)', 'Fala (8 min)'].map(x => el('li', { text: x })), el('li', { text: 'Duração total: 32 minutos. Para passar, tire 70% ou mais em cada habilidade.' })), el('p', { class: 'mini', text: 'Faça em um lugar silencioso. A parte de fala precisa do microfone e do Chrome ou Edge.' }));
    const pick = el('div', { class: 'seg' }); root.append(el('p', { text: 'Quero fazer o teste para o nível:' }), pick);
    targets.forEach(L => pick.append(el('button', { type: 'button', text: L, onclick: () => run(L) })));
    const stage = el('div', { class: 'ex' }); root.append(stage);
    function run(L) {
      pick.parentNode && [...root.children].forEach(c => { if (c !== stage && c.tagName !== 'H1') c.remove(); });
      const T = D[L], res = {}; const secs = [['Leitura', mcq(T.read, 'read')], ['Escuta', mcq(T.listen, 'listen')], ['Escrita', writing(T.write)], ['Fala', speaking(T.speak)]]; let n = 0;
      (function next() {
        stopAll(); stage.textContent = '';
        if (n >= secs.length) return fin();
        const [name, fn] = secs[n]; let left = 8 * 60;
        const clock = el('div', { class: 'clock', role: 'timer' }), box = el('div'); stage.append(el('h2', { class: 'sk-h', text: (n + 1) + ' de 4 · ' + name }), clock, box);
        let closed = false; const close = sc => { if (closed) return; closed = true; stopAll(); res[name] = sc; n++; next(); };
        const tick = () => { clock.textContent = 'Tempo: ' + pad(Math.floor(left / 60)) + ':' + pad(left % 60); if (left-- <= 0) close(fn.partial ? fn.partial() : 0); };
        tick(); timers.push(setInterval(tick, 1000)); fn(box, close);
      })();
      function fin() {
        const pass = Object.values(res).every(v => v >= 0.7); stage.textContent = '';
        stage.append(el('h2', { class: 'sk-h', text: pass ? '🎉 Você passou! Novo nível: ' + L : 'Ainda não foi desta vez' }), ...Object.keys(res).map(k => el('p', { class: res[k] >= 0.7 ? 'okc' : 'badc', text: k + ': ' + pct(res[k]) + (res[k] >= 0.7 ? ' ✔' : ' (precisa de 70%)') })));
        if (pass) { A().setPlaced(L); stage.append(el('p', { text: 'Seu plano agora começa no nível ' + L + '. As trilhas dos níveis anteriores continuam disponíveis para revisão.' })); }
        else stage.append(el('p', { text: 'Continue estudando as trilhas e tente de novo quando quiser. Seu nível não muda.' }));
        stage.append(el('div', { class: 'actions' }, calLink('📅 Conversar com o Lorekeeper'), el('button', { class: 'primary', type: 'button', text: 'Ir para o início', onclick: () => A().showView('home') })));
      }
    }
    function mcq(items, kind) {
      const f = (box, close) => { const ans = new Array(items.length).fill(-1), plays = {}; let i = 0; if (kind === 'listen') box.append(H().accBar());
        const q = el('div'); box.append(q); const grade = () => items.reduce((a, it, k) => a + (ans[k] === it.a ? 1 : 0), 0) / items.length; f.partial = grade;
        (function paint() { q.textContent = ''; const it = items[i]; q.append(el('p', { class: 'mini', text: 'Questão ' + (i + 1) + ' de ' + items.length }));
          if (it.audio) q.append(el('button', { class: 'ghost', type: 'button', text: '🔊 Ouvir (' + (2 - (plays[i] || 0)) + ' restantes)', onclick: e => { if ((plays[i] || 0) >= 2) return; plays[i] = (plays[i] || 0) + 1; H().say(it.audio, 0.9); e.target.textContent = '🔊 Ouvir (' + (2 - plays[i]) + ' restantes)'; } }));
          if (it.text) q.append(el('p', { class: 'sk-read', text: it.text })); q.append(el('p', { class: 'sk-q', text: it.q }));
          const o = el('div', { class: 'opts' }); it.o.forEach((x, k) => o.append(el('button', { type: 'button', class: 'opt' + (ans[i] === k ? ' sel' : ''), text: x, onclick: () => { ans[i] = k; paint(); } }))); q.append(o);
          q.append(el('div', { class: 'actions' }, i ? el('button', { class: 'ghost', type: 'button', text: 'Anterior', onclick: () => { i--; paint(); } }) : null, i + 1 < items.length ? el('button', { class: 'primary', type: 'button', text: 'Próxima', onclick: () => { i++; paint(); } }) : el('button', { class: 'primary', type: 'button', text: 'Entregar esta parte', onclick: () => close(grade()) }))); })();
      }; return f;
    }
    function writing(W) {
      const f = (box, close) => { box.append(el('p', { class: 'sk-task', text: W.task }), el('p', { class: 'mini', text: W.pt }));
        const ta = el('textarea', { rows: 9, 'aria-label': 'Seu texto' }), info = el('p', { class: 'mini', 'aria-live': 'polite' }); ta.oninput = () => { info.textContent = wc(ta.value) + ' palavras (mínimo ' + W.min + ')'; };
        const calc = () => { const low = ta.value.toLowerCase(), checks = [wc(ta.value) >= W.min, ...W.must.map(m => new RegExp(m.re, 'i').test(low))]; return checks.filter(Boolean).length / checks.length; }; f.partial = calc;
        box.append(ta, info, el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Entregar esta parte', onclick: () => close(calc()) }))); ta.oninput(); }; return f;
    }
    function speaking(list) {
      return (box, close) => { const sc = []; let i = 0; if (!SR()) { box.append(el('p', { class: 'note warn', text: 'Este navegador não avalia a fala. Abra no Chrome ou no Edge para concluir o teste.' }), el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: 'Pular (conta 0%)', onclick: () => close(0) }))); return; }
        (function paint() { box.textContent = ''; if (i >= list.length) { close(sc.reduce((a, b) => a + b, 0) / list.length); return; }
          const t = list[i], out = el('div', { 'aria-live': 'polite' }); box.append(el('p', { class: 'mini', text: 'Frase ' + (i + 1) + ' de ' + list.length }), el('p', { class: 'sk-en', text: t }), el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: '🔊 Ouvir o modelo', onclick: () => H().say(t, 0.85) }), el('button', { class: 'primary', type: 'button', text: '🎙️ Falar', onclick: e => { e.target.textContent = '… ouvindo'; hear(A().accent().lang, said => { const r = score(t, said); sc.push(r.acc); out.textContent = ''; out.append(strip(r), el('p', { class: 'mini', text: pct(r.acc) })); setTimeout(() => { i++; paint(); }, 1200); }, err => { e.target.textContent = '🎙️ Falar'; if (err) out.append(el('p', { class: 'note warn', text: 'Não consegui ouvir (' + err + '). Tente de novo.' })); }, false); } })), out); })(); };
    }
  }

  window.JRN = { replan: o => buildPlan(o.ctx, o.level), onboard, order, isPriority, homeExtra, course, placement, stop: stopAll, kinds: { roleplay, alex }, effLevel };
})();
