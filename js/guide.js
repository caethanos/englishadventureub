/* English Adventure UB – Fala Guiada (escreva, melhore, fale, envie, vídeo) e Ouça-Entenda-Fale (textos graduais). */
(function () {
  'use strict';
  const A = () => window.EAUB, H = () => window.SKH, el = (...a) => A().el(...a);
  const pct = x => Math.round(x * 100) + '%';
  const NAME = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4, C2: 5 };
  let stream = null, active = [];
  const stopMedia = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } active.forEach(f => { try { f(); } catch (e) { /* ok */ } }); active = []; };
  const nw = s => (String(s).trim().match(/[A-Za-z'’]+/g) || []).length;
  const say = (t, r) => A().speak(t, r || A().P().prefs.speed);
  const VID = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  const mt = list => list.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  const ext = m => m.includes('mp4') ? (m.startsWith('video') ? 'mp4' : 'm4a') : 'webm';

  /* ---------- gravador de voz com nota (compartilhado) ---------- */
  function recorder(host, o) {
    const SR = A().SR, out = el('div', { class: 'sk-out', 'aria-live': 'polite' });
    const btn = el('button', { class: 'primary', type: 'button', text: o.label || '🎙️ Gravar' });
    host.append(el('div', { class: 'actions' }, btn), out);
    let mr = null, chunks = [], blob = null, sr = null, text = '', on = false, tm = null, done = false;
    const finishRec = () => {
      if (done || !blob) return; done = true;
      const U = A().norm(text).split(' ').filter(Boolean), T = A().norm(o.target).split(' ').filter(Boolean);
      out.textContent = '';
      if (!SR || !text) { out.append(el('p', { class: 'note', text: SR ? 'Não consegui entender o áudio. Tente de novo, falando mais perto do microfone.' : 'Este navegador não avalia a pronúncia sozinho. Você pode ouvir a gravação abaixo.' }), preview()); o.onDone({ blob, text: '', acc: null, manual: !SR }); return; }
      const r = A().align(T, U), strip = el('div', { class: 'strip' }); r.ops.forEach(p => strip.append(el('span', { class: 'w ' + p.k, text: p.k === 'extra' ? p.u : p.t })));
      out.append(el('p', { class: 'mini', text: 'Entendi: “' + text.slice(0, 220) + (text.length > 220 ? '…' : '') + '”' }), strip, preview());
      o.onDone({ blob, text, acc: r.acc });
    };
    const stopAll = () => { on = false; btn.textContent = o.label || '🎙️ Gravar'; clearTimeout(tm); if (sr) { try { sr.stop(); } catch (e) { /* ok */ } } if (mr && mr.state !== 'inactive') mr.stop(); else if (blob) finishRec(); };
    let capture = null, cancelled = false;
    const release = () => { capture?.getTracks().forEach(track => track.stop()); capture = null; };
    function failed(error, canSkip = false) {
      on = false;
      clearTimeout(tm);
      release();
      if (sr) { try { sr.abort(); } catch (e) { /* already stopped */ } }
      btn.disabled = false;
      btn.textContent = o.label || '🎙️ Gravar';
      o.onBusy?.(false);
      const message = canSkip ? 'Não consegui gravar. Verifique o microfone ou tente outro navegador.' :
        'Não consegui concluir a gravação. Tente novamente.';
      out.replaceChildren(el('p', { class: 'note warn', text: message }));
      if (canSkip) out.append(el('button', { class: 'ghost', type: 'button', text: 'Continuar sem gravar', onclick: () => {
        out.textContent = 'Você escolheu continuar sem gravação.';
        o.onDone({ blob: null, text: '', acc: null, manual: true, noMic: true });
      } }));
      window.EAAudio.log('capture', error, blob);
    }
    btn.onclick = async () => {
      if (on) { btn.disabled = true; stopAll(); return; }
      btn.disabled = true;
      o.onBusy?.(true);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      out.textContent = ''; blob = null; chunks = []; text = ''; done = false;
      try {
        capture = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) { release(); return; }
        mr = window.EAAudio.open(capture);
        let errored = false;
        mr.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
        mr.onerror = e => { errored = true; if (!cancelled) failed(e.error); };
        mr.onstop = () => {
          release();
          clearTimeout(tm);
          if (cancelled || errored) return;
          on = false;
          if (sr) { try { sr.stop(); } catch (e) { /* already stopped */ } }
          btn.disabled = true;
          try {
            blob = window.EAAudio.finish(chunks, mr);
            window.EAAudio.describe(blob, o.maxBytes || 40 * 1024 * 1024);
          } catch (error) {
            failed(error);
            out.firstChild.textContent = error.message;
            return;
          }
          setTimeout(() => {
            if (cancelled) return;
            btn.disabled = false;
            btn.textContent = o.label || '🎙️ Gravar';
            finishRec();
            o.onBusy?.(false);
          }, SR ? 350 : 0);
        };
        mr.start();
      } catch (error) {
        if (!cancelled) failed(error, true);
        return;
      }
      if (SR) { try { sr = new SR(); sr.lang = A().accent().lang; sr.continuous = true; sr.interimResults = false; sr.onresult = e => { text = [...e.results].map(r => r[0].transcript).join(' ').trim(); }; sr.onend = () => { if (on) { try { sr.start(); } catch (e) { /* optional */ } } }; sr.start(); } catch (e) { /* optional */ } }
      on = true; btn.disabled = false; btn.textContent = '⏹ Parar';
      tm = setTimeout(stopAll, (o.maxSec || 150) * 1000);
    };
    let previewUrl;
    function preview() {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(blob);
      return el('audio', { controls: '', src: previewUrl });
    }
    active.push(() => {
      cancelled = true; on = false; clearTimeout(tm);
      if (mr && mr.state !== 'inactive') mr.stop();
      release();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (sr) { try { sr.abort(); } catch (e) { /* already stopped */ } }
    });
  }

  function savePractice(host, itemId, recording, onSaved) {
    const status = el('p', { class: 'note', 'aria-live': 'polite' });
    const button = el('button', { class: 'primary small', type: 'button', text: 'Salvar gravação', onclick: async () => {
      button.disabled = true;
      status.textContent = 'Salvando…';
      let where;
      try {
        where = await A().skillRec(itemId, recording.blob, recording.acc, recording.text);
      } catch (error) {
        window.EAAudio.log('save_recording', error, recording.blob);
        status.textContent = 'Não foi possível salvar. Confira a conexão e tente novamente.';
        button.textContent = 'Tentar salvar novamente';
        button.disabled = false;
        return;
      }
      status.textContent = where === 'local' ? 'Gravação salva neste aparelho.' : 'Gravação salva. Veja em Gravações.';
      onSaved?.(where);
    } });
    host.append(button, status);
  }

  /* ---------- Ouça, entenda e fale ---------- */
  const NEED = { A1: 0.6, A2: 0.65, B1: 0.7, B2: 0.72, C1: 0.75, C2: 0.75 };
  function echo(area, it, t) {
    const prog = id => A().P().skill[id] || {};
    const said = t.items.filter(x => A().itemOpen(x) && prog(x.id).done).reduce((n, x) => n + (x.words || 0), 0);
    area.append(el('div', { class: 'growth' }, el('b', { text: '📈 ' + it.words + ' palavras neste texto' }), el('span', { class: 'mini', text: ' · você já falou ' + said + ' palavras nesta trilha' })), H().accBar(() => it.en));
    const box = el('div', { class: 'echo-box' }); area.append(box);
    let heard = 0;
    const view = el('p', { class: 'sk-read', hidden: '' }), showBtn = el('button', { class: 'ghost small', type: 'button', text: 'Mostrar o texto', onclick: () => { view.hidden = !view.hidden; showBtn.textContent = view.hidden ? 'Mostrar o texto' : 'Esconder o texto'; } });
    view.textContent = it.en;
    const qbox = el('div', { class: 'quiz' }), rbox = el('div');
    const listen = el('button', { class: 'primary', type: 'button', text: '👂 1. Ouvir', onclick: () => { heard++; say(it.en, 0.95); unlock(); } });
    const slow = el('button', { class: 'ghost', type: 'button', text: 'Ouvir devagar', onclick: () => { heard++; say(it.en, 0.7); unlock(); } });
    box.append(el('div', { class: 'actions' }, listen, slow, showBtn), view, H().ptLine ? H().ptLine(it.pt) : '', qbox, rbox);
    let unlocked = false;
    function unlock() { if (unlocked) return; unlocked = true; if (NAME[it.level] <= 1) { view.hidden = false; showBtn.textContent = 'Esconder o texto'; } questions(); }
    function questions() {
      let i = 0, ok = 0; qbox.textContent = '';
      (function ask() {
        qbox.textContent = '';
        if (i >= it.qs.length) {
          const pass = ok / it.qs.length >= 0.5;
          qbox.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: pass ? '✓ Você entendeu o texto (' + ok + ' de ' + it.qs.length + '). Agora fale.' : 'Entendeu ' + ok + ' de ' + it.qs.length + '. Ouça de novo, mostre o texto e responda outra vez.' }));
          if (!pass) { qbox.append(el('button', { class: 'ghost', type: 'button', text: 'Responder de novo', onclick: () => { view.hidden = false; questions(); } })); return; }
          view.hidden = false; showBtn.textContent = 'Esconder o texto'; speakPart(); return;
        }
        const q = it.qs[i]; qbox.append(el('p', { class: 'sk-q', text: '2. ' + q.q })); if (q.qpt) qbox.append(A().ptLine(q.qpt));
        const opts = el('div', { class: 'opts' }), ord = q.o.map((o, k) => k).sort(() => Math.random() - 0.5); ord.forEach(k => opts.append(el('button', { class: 'opt', type: 'button', 'data-k': k, text: q.o[k], onclick: e => { opts.querySelectorAll('button').forEach(b => { b.disabled = true; }); const right = k === q.a; if (right) ok++; e.target.classList.add(right ? 'right' : 'wrong'); opts.querySelector('[data-k="' + q.a + '"]').classList.add('right'); setTimeout(() => { i++; ask(); }, 900); } }))); qbox.append(opts);
      })();
    }
    if (H().embedded()) unlock(); // dentro de "Hoje": a atividade já aparece, sem precisar clicar em Ouvir
    function speakPart() {
      if (rbox.childElementCount) return;
      rbox.append(el('p', { class: 'sk-q', text: '3. Agora você: leia o texto em voz alta e grave.' }), el('p', { class: 'mini', text: 'Meta de pronúncia: ' + pct(NEED[it.level] || 0.7) + '. Fale no seu ritmo.' }));
      recorder(rbox, { target: it.en, maxSec: 180, maxBytes: 2 * 1024 * 1024, label: '🎙️ Gravar leitura', onDone: r => {
        const pass = r.manual || r.acc == null ? false : r.acc >= (NEED[it.level] || 0.7), msg = el('div');
        if (r.acc != null) msg.append(el('p', { class: 'sk-score ' + (pass ? 'ok' : 'bad'), text: 'Pronúncia ' + pct(r.acc) + (pass ? '. Atividade concluída.' : '. Ouça o modelo e tente de novo.') }));
        const row = el('div', { class: 'actions' });
        if (r.blob) savePractice(row, it.id, r);
        if (r.manual) row.append(el('button', { class: 'primary', type: 'button', text: 'Soou parecido com o modelo', onclick: () => { H().finish(0.8, true, { self: 1 }); row.append(H().nextBtn()); } }));
        if (pass) { H().finish(r.acc, true, {}); row.append(H().nextBtn()); }
        msg.append(row); rbox.querySelectorAll('.echo-res').forEach(n => n.remove()); msg.classList.add('echo-res'); rbox.append(msg);
      } });
    }
  }

  /* ---------- Fala Guiada ---------- */
  const GEN = [
    [/\bdont\b/gi, "don't", 'Contração: don’t'], [/\bcant\b/gi, "can't", 'Contração: can’t'], [/\bdoesnt\b/gi, "doesn't", 'Contração: doesn’t'], [/\bdidnt\b/gi, "didn't", 'Contração: didn’t'], [/\bisnt\b/gi, "isn't", 'Contração: isn’t'], [/\bwasnt\b/gi, "wasn't", 'Contração: wasn’t'], [/\bim\b/gi, "I'm", 'I’m = I am'], [/\bive\b/gi, "I've", 'I’ve = I have'], [/\bthats\b/gi, "that's", 'that’s = that is'],
    [/\ba ([aeiou][a-z]*)/gi, (m, w) => /^(u[sn]|eu|one)/i.test(w) ? m : 'an ' + w, 'Use “an” antes de som de vogal']
  ];
  const LIFT = [
    ['A2', /\bvery good\b/gi, 'great', 'Palavra mais forte'], ['A2', /\bvery bad\b/gi, 'terrible', 'Palavra mais forte'], ['A2', /\bvery big\b/gi, 'huge', 'Palavra mais forte'], ['A2', /\bvery small\b/gi, 'tiny', 'Palavra mais forte'], ['B1', /\bvery tired\b/gi, 'exhausted', 'Palavra mais precisa'], ['B1', /\bvery happy\b/gi, 'delighted', 'Palavra mais precisa'],
    ['B1', /\ba lot of\b/gi, 'plenty of', 'Mais variado'], ['B1', /\band then\b/gi, 'and after that', 'Conector mais claro'], ['B2', /\bi think\b/gi, 'In my view,', 'Opinião mais formal'], ['B2', /\bbut\b/gi, 'however,', 'Contraste mais formal'], ['B2', /\bso\b(?= [a-z])/gi, 'therefore', 'Consequência mais formal'],
    ['C1', /\bI believe\b/g, 'I would argue that', 'Posição mais ponderada'], ['C1', /\bimportant\b/gi, 'crucial', 'Mais forte'], ['C2', /\bmany people\b/gi, 'a great many people', 'Mais elaborado']
  ];
  function improve(text, it) {
    const ch = [], L = NAME[it.level] || 0; let s = text.replace(/\s+/g, ' ').trim();
    const apply = (re, to, why) => { s = s.replace(re, (...m) => { const r = typeof to === 'function' ? to(...m) : to; if (r !== m[0]) ch.push({ a: m[0], b: r, why }); return r; }); };
    s = s.replace(/\bi\b/g, (m, off) => { ch.push({ a: 'i', b: 'I', why: '“I” é sempre maiúsculo' }); return 'I'; });
    GEN.forEach(g => apply(g[0], g[1], g[2]));
    LIFT.forEach(g => { if (L >= NAME[g[0]]) apply(g[1], g[2], g[3]); });
    s = s.replace(/([.!?]\s+)([a-z])/g, (m, a, b) => { ch.push({ a: b, b: b.toUpperCase(), why: 'Frase começa com maiúscula' }); return a + b.toUpperCase(); });
    if (/^[a-z]/.test(s)) { ch.push({ a: s[0], b: s[0].toUpperCase(), why: 'Frase começa com maiúscula' }); s = s[0].toUpperCase() + s.slice(1); }
    if (!/[.!?]$/.test(s)) { ch.push({ a: '(fim)', b: '.', why: 'Termine a frase com ponto' }); s += '.'; }
    s = s.replace(/I'm|I've/g, m => m);
    const tips = [], sents = s.split(/(?<=[.!?])\s+/).length, conn = (it.conn || []).filter(c => new RegExp('\\b' + c.replace(/[^a-z ]/gi, '') + '\\b', 'i').test(s));
    if (sents >= 3 && !conn.length) tips.push('Use um conector para ligar as ideias, por exemplo: ' + (it.conn || []).slice(0, 3).join(', ') + '.');
    if (nw(s) < it.min) tips.push('Seu texto tem ' + nw(s) + ' palavras. A meta é ' + it.min + '. Acrescente um exemplo ou um motivo.');
    if ((it.words || []).filter(w => new RegExp('\\b' + w[0] + '\\b', 'i').test(s)).length < 2) tips.push('Tente usar pelo menos duas palavras da lista do sussurro.');
    const seenC = new Set(), uch = ch.filter(c => { const k = c.a + '>' + c.b; if (seenC.has(k)) return false; seenC.add(k); return true; });
    if (/\[[^\]]+\]/.test(s)) tips.unshift('Troque as palavras entre [colchetes] por inglês antes de gravar.');
    return { text: s, ch: uch.slice(0, 14), tips };
  }
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function guide(area, it) {
    stopMedia();
    if (!A().uid()) { area.append(el('p', { class: 'note warn', text: 'Entre com o Google para enviar seus textos, áudios e vídeos ao instrutor.' }), el('button', { class: 'primary', type: 'button', text: 'Entrar', onclick: () => window.NFX.loginModal('Fala Guiada') })); return; }
    const key = 'eaub-guide-' + A().uid() + '-' + it.id; let st = { step: 1, draft: '', improved: '' };
    try { const r = JSON.parse(localStorage.getItem(key) || 'null'); if (r) st = Object.assign(st, r); } catch (e) { /* ok */ }
    const save = () => { try { localStorage.setItem(key, JSON.stringify({ step: st.step, draft: st.draft, improved: st.improved })); } catch (e) { /* ok */ } };
    let sub = null, audio = null, video = null, pending = null, sending = false;
    if (st.step === 5) { st.step = 4; save(); }
    const stepsBar = el('div', { class: 'gsteps', role: 'list' }), body = el('div', { class: 'gbody' }), fbBox = el('div');
    area.append(el('p', { class: 'mini', text: it.task }), fbBox, stepsBar, body);
    const NAMES = ['Escreva', 'Melhore', 'Ouça', 'Fale', 'Envie', 'Vídeo'];
    const go = n => { if (sending) return; stopMedia(); st.step = n === 5 && !audio ? 4 : n; save(); paint(); };
    const paint = () => {
      stepsBar.textContent = ''; NAMES.forEach((n, i) => stepsBar.append(el('button', { type: 'button', role: 'listitem', class: 'gs' + (st.step === i + 1 ? ' cur' : '') + (st.step > i + 1 ? ' done' : ''), disabled: (i + 1 > 2 && !st.improved) ? '' : undefined, text: (i + 1) + '. ' + n, onclick: () => go(i + 1) })));
      body.textContent = ''; [null, s1, s2, s3, s4, s5, s6][st.step]();
    };
    (async () => { try { const r = await A().from('submissions').select('*').eq('item_id', it.id).maybeSingle(); if (r.data && !sending && !sub) { sub = r.data; if (!st.draft && sub.draft) st.draft = sub.draft; if (!st.improved && sub.improved) st.improved = sub.improved; fb(); if (st.step < 4) paint(); } } catch (e) { /* ok */ } })();
    function fb() {
      fbBox.textContent = ''; if (!sub) return;
      const lab = { draft: 'Rascunho salvo', sent: 'Enviado ao instrutor, aguardando avaliação', reviewed: 'O instrutor avaliou' }[sub.status];
      fbBox.append(el('div', { class: 'card lore' }, el('b', { text: '👤 ' + lab }), sub.feedback ? el('p', { class: 'sk-read', text: sub.feedback }) : el('span')));
    }

    /* 1 · escrever com sussurro */
    function s1() {
      const ta = el('textarea', { rows: 7, 'aria-label': 'Seu texto em inglês', placeholder: (it.starters && it.starters[0]) || 'Write here…' }); ta.value = st.draft;
      const count = el('p', { class: 'mini' }), wh = el('div', { class: 'whisper', 'aria-live': 'polite' }), lookup = el('div', { class: 'whisper pt' });
      let voice = false, stall = null;
      const insert = w => { const s = ta.selectionStart == null ? ta.value.length : ta.selectionStart, e = ta.selectionEnd == null ? s : ta.selectionEnd, b = ta.value.slice(0, s), sp = b && !/\s$/.test(b) ? ' ' : ''; ta.value = b + sp + w + ' ' + ta.value.slice(e); ta.focus(); const p = (b + sp + w + ' ').length; ta.setSelectionRange(p, p); upd(); };
      const chip = (en, pt, fn) => el('button', { type: 'button', class: 'wchip', title: pt || '', onclick: fn || (() => insert(en)) }, en, pt ? el('small', { text: pt }) : el('span'));
      function upd() {
        st.draft = ta.value; save(); const n = nw(ta.value), sents = (ta.value.match(/[.!?]/g) || []).length, low = strip(ta.value);
        count.textContent = n + ' de ' + it.min + ' palavras'; count.className = 'mini ' + (n >= it.min ? 'okc' : '');
        wh.textContent = ''; wh.append(el('b', { text: '🤫 Sussurro' }));
        const unused = (it.words || []).filter(w => !new RegExp('\\b' + w[0].replace(/[^a-z ]/gi, '') + '\\b', 'i').test(ta.value)).slice(0, 8);
        if (!n) { wh.append(el('span', { class: 'mini', text: ' Não sabe como começar? Toque em uma frase:' }), el('div', { class: 'wchips' }, (it.starters || []).map(s => chip(s, '', () => insert(s)))), el('span', { class: 'mini', text: 'Dica: se faltar uma palavra, escreva em português entre colchetes, como [casa].' })); }
        else if (n < it.min) { wh.append(el('span', { class: 'mini', text: sents >= 2 ? ' Que tal ligar as ideias? ' : ' Palavras que combinam com o seu texto: ' }), el('div', { class: 'wchips' }, (sents >= 2 ? (it.conn || []).slice(0, 3).map(c => chip(c, 'ligar ideias')) : []).concat(unused.map(w => chip(w[0], w[1]))))); }
        else wh.append(el('span', { class: 'mini okc', text: ' Seu texto está com o tamanho certo. Toque em “Melhorar meu texto”.' }));
        lookup.textContent = ''; const m = [...ta.value.matchAll(/\[([^\]]{2,30})\]/g)];
        m.forEach(x => { const q = strip(x[1]).trim(), hit = (it.words || []).filter(w => strip(w[1]).includes(q)).slice(0, 4); lookup.append(el('div', { class: 'mini' }, '“' + x[1] + '” em inglês: ', hit.length ? hit.map(w => chip(w[0], w[1], () => { ta.value = ta.value.replace(x[0], w[0]); upd(); })) : el('i', { text: 'não achei; pergunte ao instrutor ou tente outra palavra' }))); });
        go2.disabled = n < Math.ceil(it.min * 0.6);
        clearTimeout(stall); if (voice && unused[0] && n) stall = setTimeout(() => say(unused[0][0], 0.7), 5000);
      }
      const go2 = el('button', { class: 'primary', type: 'button', text: 'Melhorar meu texto →', onclick: () => { const r = improve(ta.value, it); st.imp = r; st.improved = r.text; st.draft = ta.value; go(2); } });
      const vt = el('label', { class: 'mini vt' }, el('input', { type: 'checkbox', onchange: e => { voice = e.target.checked; upd(); } }), ' Sussurrar em voz alta quando eu parar');
      ta.addEventListener('input', upd); body.append(ta, count, wh, lookup, vt, el('div', { class: 'actions' }, go2)); upd();
    }
    /* 2 · versão melhorada */
    function s2() {
      const r = st.imp || improve(st.draft, it); st.imp = r; if (!st.improved) st.improved = r.text;
      const mine = el('div', { class: 'gcol' }, el('b', { text: 'Seu texto' }), el('p', { class: 'sk-read', text: st.draft }));
      const ta = el('textarea', { rows: 8, 'aria-label': 'Versão melhorada' }); ta.value = st.improved; ta.oninput = () => { st.improved = ta.value; save(); };
      body.append(el('div', { class: 'gcols' }, mine, el('div', { class: 'gcol' }, el('b', { text: 'Versão melhorada (você pode editar)' }), ta)));
      body.append(el('h3', { class: 'sk-h3', text: 'O que mudou e por quê' }), r.ch.length ? el('ul', { class: 'sk-list' }, r.ch.map(c => el('li', {}, el('s', { text: c.a }), ' → ', el('b', { text: c.b }), ' · ' + c.why))) : el('p', { class: 'mini', text: 'Nenhum ajuste automático. Seu texto já está correto nas regras básicas.' }));
      if (r.tips.length) body.append(el('p', { class: 'mini', text: 'Para ficar ainda melhor' }), el('ul', { class: 'sk-list' }, r.tips.map(t => el('li', { text: t }))));
      body.append(el('p', { class: 'note', text: 'Estes ajustes são feitos por regras do site. Seu instrutor lê o texto e confirma.' }), el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: '← Voltar e escrever mais', onclick: () => { st.improved = ''; go(1); } }), el('button', { class: 'primary', type: 'button', text: 'Gostei, vou ouvir →', onclick: () => go(3) })));
    }
    /* 3 · ouvir */
    function s3() {
      body.append(H().accBar(() => st.improved), el('p', { class: 'sk-read', text: st.improved }), el('p', { class: 'mini', text: 'Ouça duas vezes. Na segunda, leia junto em voz baixa.' }), el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: '👂 Ouvir', onclick: () => say(st.improved) }), el('button', { class: 'ghost', type: 'button', text: 'Ouvir devagar', onclick: () => say(st.improved, 0.7) }), el('button', { class: 'primary', type: 'button', text: 'Já posso falar →', onclick: () => go(4) })));
    }
    /* 4 · falar e gravar */
    function s4() {
      body.append(el('p', { class: 'sk-read', text: st.improved }), el('p', { class: 'mini', text: 'Leia em voz alta, no seu ritmo. Se errar, grave de novo.' }));
      const nx = el('div');
      recorder(body, { target: st.improved, label: '🎙️ Gravar minha fala', maxSec: 180, onBusy: busy => { if (busy) { audio = null; pending = null; nx.textContent = ''; } }, onDone: r => { audio = r; nx.textContent = ''; if (r.acc != null) nx.append(el('p', { class: 'sk-score ' + (r.acc >= 0.6 ? 'ok' : 'bad'), text: 'Pronúncia ' + pct(r.acc) + '. Seu instrutor ouve o áudio e dá o feedback.' })); nx.append(el('div', { class: 'actions' }, el('button', { class: 'primary', type: 'button', text: 'Continuar →', onclick: () => go(5) }))); } });
      body.append(nx);
    }
    /* 5 · enviar */
    function s5() {
      const hasAudio = Boolean(audio?.blob);
      const msg = el('p', { class: 'note', 'aria-live': 'polite' });
      const sendBtn = el('button', { class: 'primary', type: 'button',
        text: hasAudio ? '📤 Enviar áudio ao instrutor' : 'Enviar somente texto', onclick: async () => {
          if (sending || !audio) return;
          sending = true;
          sendBtn.disabled = true;
          msg.textContent = 'Enviando…';
          try {
            if (!pending || pending.draft !== st.draft || pending.improved !== st.improved) {
              const send = window.EAAudio.submission(A(), it.id, audio, { draft: st.draft, improved: st.improved });
              pending = { draft: st.draft, improved: st.improved, send };
            }
            sub = await pending.send();
          } catch (error) {
            sendBtn.disabled = false;
            msg.textContent = 'Não foi possível confirmar o envio. Confira a sessão e a conexão e tente novamente.';
            return;
          } finally { sending = false; }
          fb();
          msg.textContent = hasAudio ? 'Áudio enviado ao instrutor.' : 'Texto enviado ao instrutor.';
          H().finish(1, true, { sent: 1 });
          body.append(el('div', { class: 'actions' }, (window.APP_CONFIG && window.APP_CONFIG.VIDEO === false) ? null : el('button', { class: 'primary', type: 'button', text: 'Gravar o vídeo final →', onclick: () => go(6) }), H().nextBtn()));
        } });
      body.append(el('p', { class: 'sk-read', text: st.improved }),
        el('p', { class: 'mini', text: nw(st.improved) + ' palavras · ' + (hasAudio ? 'áudio gravado' : 'envio somente de texto') }),
        el('div', { class: 'actions' }, el('button', { class: 'ghost', type: 'button', text: '← Gravar de novo', onclick: () => go(4) }), sendBtn), msg);
    }
    /* 6 · vídeo final */
    function s6() {
      body.append(el('p', { class: 'sk-q', text: 'Vídeo final: fale este texto olhando para a câmera.' }), el('p', { class: 'sk-read', text: st.improved }));
      const vEl = el('video', { class: 'cam', playsinline: '', muted: '' }), out = el('p', { class: 'note', 'aria-live': 'polite' }), rec = el('button', { class: 'primary', type: 'button', text: '🎥 Ligar câmera' }), sendV = el('button', { class: 'primary', type: 'button', text: '📤 Enviar vídeo', hidden: '' });
      body.append(vEl, el('div', { class: 'actions' }, rec, sendV), out);
      let mr = null, chunks = [], blob = null, on = false, tm = null;
      rec.onclick = async () => {
        if (on) { on = false; clearTimeout(tm); if (mr && mr.state !== 'inactive') mr.stop(); return; }
        try { if (!stream) { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: true }); vEl.srcObject = stream; vEl.muted = true; await vEl.play(); rec.textContent = '🔴 Começar a gravar'; return; } }
        catch (e) { out.textContent = 'Não consegui usar a câmera ou o microfone. Libere a permissão do navegador.'; return; }
        chunks = []; const m = mt(VID); mr = new MediaRecorder(stream, Object.assign(m ? { mimeType: m } : {}, { videoBitsPerSecond: 700000 }));
        mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = () => { blob = new Blob(chunks, { type: mr.mimeType || 'video/webm' }); video = blob; stopMedia(); vEl.srcObject = null; vEl.src = URL.createObjectURL(blob); vEl.muted = false; vEl.controls = true; rec.textContent = '🎥 Gravar de novo'; sendV.hidden = false; out.textContent = 'Assista antes de enviar. Tamanho: ' + (blob.size / 1048576).toFixed(1) + ' MB.'; };
        mr.start(); on = true; rec.textContent = '⏹ Parar'; out.textContent = 'Gravando… até 2 minutos.'; tm = setTimeout(() => rec.onclick(), 120000);
      };
      sendV.onclick = async () => {
        if (!blob) return; if (blob.size > 38e6) { out.textContent = 'O vídeo ficou grande demais. Grave um mais curto.'; return; }
        sendV.disabled = true; out.textContent = 'Enviando o vídeo…';
        try { const m = (blob.type || 'video/webm').split(';')[0], p = A().uid() + '/' + Date.now() + '-' + it.id + '-video.' + ext(m), up = await A().storage().from('submissions').upload(p, blob, { contentType: m }); if (up.error) throw up.error;
          const r = await A().rpc('save_submission', { p_item: it.id, p_draft: st.draft, p_improved: st.improved, p_audio: null, p_audio_mime: null, p_score: null, p_video: p, p_video_mime: m, p_send: true }); if (r.error) throw r.error; sub = r.data; fb(); out.textContent = '✓ Vídeo enviado! Seu instrutor vai avaliar.'; sendV.hidden = true; body.append(el('div', { class: 'actions' }, H().nextBtn()));
        } catch (e) { sendV.disabled = false; out.textContent = 'Não foi possível enviar: ' + (e.message || 'erro'); }
      };
    }
    fb(); paint();
  }


  /* ---------- Correção pontual (B2 a C2) ---------- */
  function fix(area, it) {
    const H = () => window.SKH, nwf = t => (t.match(/[A-Za-z']+/g) || []).length;
    const ta = el('textarea', { rows: 9, 'aria-label': 'Seu texto', placeholder: it.hint || 'Cole ou escreva aqui o texto que você quer que o instrutor corrija…' });
    const cnt = el('p', { class: 'mini' }), msg = el('p', { class: 'note', 'aria-live': 'polite' }), hist = el('div');
    let audio = null, pending = null, recording = false, sending = false; const need = it.min || 40;
    const upd = () => { cnt.textContent = nwf(ta.value) + ' palavras (mínimo ' + need + ')'; }; ta.oninput = upd; upd();
    const rec = el('div'); recorder(rec, { target: ta.value || it.task, label: '🎙️ Gravar a leitura (opcional)', maxSec: 150, onBusy: busy => {
      recording = busy;
      if (busy) { audio = null; pending = null; }
      send.disabled = recording || sending;
    }, onDone: r => { audio = r; } });
    const send = el('button', { class: 'primary', type: 'button', text: '📤 Enviar para correção (resposta em até 48 h)', onclick: async () => {
      if (!A().uid()) { window.NFX.loginModal(it.title); return; }
      if (nwf(ta.value) < need) { msg.textContent = 'Escreva pelo menos ' + need + ' palavras.'; return; }
      if (recording || sending) return;
      sending = true; send.disabled = true; ta.disabled = true; rec.querySelectorAll('button').forEach(button => { button.disabled = true; });
      msg.textContent = 'Enviando…';
      try {
        if (!pending || pending.draft !== ta.value) {
          const deliver = window.EAAudio.submission(A(), it.id, audio, { draft: ta.value, improved: null }, true);
          pending = { draft: ta.value, deliver };
        }
        await pending.deliver();
      } catch (error) {
        msg.textContent = 'Não foi possível confirmar o envio. Confira a sessão e a conexão e tente novamente.';
        return;
      } finally {
        sending = false; send.disabled = false; ta.disabled = false;
        rec.querySelectorAll('button').forEach(button => { button.disabled = false; });
      }
      msg.textContent = (audio?.blob ? 'Texto e áudio enviados.' : 'Texto enviado.') + ' Seu instrutor responde em até 48 horas.';
      ta.value = ''; audio = null; pending = null; rec.querySelector('audio')?.remove();
      upd(); H().finish(1, true, { sent: 1 }); load();
    } });
    async function load() {
      hist.textContent = ''; const r = await A().from('submissions').select('item_id,draft,status,feedback,updated_at').like('item_id', it.id + '-%').order('updated_at', { ascending: false }).limit(10);
      const rows = r.data || []; if (!rows.length) return;
      hist.append(el('h3', { class: 'sk-h3', text: 'Seus envios' }));
      rows.forEach(x => { const c = el('div', { class: 'card subcard' }, el('span', { class: 'chip2 ' + (x.status === 'reviewed' ? 'done' : 'next'), text: x.status === 'reviewed' ? 'Corrigido' : 'Aguardando' }), el('span', { class: 'mini', text: ' ' + new Date(x.updated_at).toLocaleDateString('pt-BR') }), el('p', { class: 'sk-read', text: (x.draft || '').slice(0, 400) })); if (x.feedback) c.append(el('p', { class: 'mini', text: 'Feedback do instrutor' }), el('p', { class: 'sk-read', text: x.feedback })); hist.append(c); });
    }
    area.append(el('p', { text: it.task }), el('p', { class: 'mini', text: it.pt }), ta, cnt, rec, el('div', { class: 'actions' }, send), msg, hist); load();
  }

  window.JRN = window.JRN || {}; window.JRN.kinds = Object.assign(window.JRN.kinds || {}, { guide, echo, fix });
  window.JRN.recorder = recorder; window.JRN.savePractice = savePractice; window.JRN.stopMedia = stopMedia;
  window.GUIDE = { stop: stopMedia };
})();
