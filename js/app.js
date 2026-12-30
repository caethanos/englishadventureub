/* English Adventure UB – aplicação (sem etapa de build). */
(function () {
  'use strict';
  const { norm, align } = window.EA;

  /* ---------- utilitários ---------- */
  const $ = id => document.getElementById(id);
  // Enunciado bilíngue: inglês em destaque, português pequeno e em itálico.
  function bi(e, en, pt) { e.textContent = ''; e.append(document.createTextNode(en)); if (pt) { e.append(' '); e.append(Object.assign(document.createElement('small'), { className: 'pt', textContent: pt })); } }
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k === 'en') continue;
      else if (k.startsWith('on')) e[k] = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (attrs && attrs.en) bi(e, attrs.en, attrs.text);
    kids.flat().forEach(x => { if (x != null) e.append(x.nodeType ? x : document.createTextNode(x)); });
    return e;
  }
  const pad = n => String(n).padStart(2, '0');
  const dkey = d => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const pct = x => Math.round(x * 100) + '%';
  const say = t => { const l = $('live'); l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); };

  const PASS = 0.9, HARD = { B2: 0.93, C1: 0.95, C2: 0.97 };
  // B2 em diante: o texto fica escondido (ditado) e a nota exigida é maior
  const hideNow = () => !!(item && HARD[item.track.level]) || !!P.prefs.hide;
  const passFor = () => (item && HARD[item.track.level]) || PASS;
  const ACC = [
    { k: 'US', lang: 'en-US', name: 'Americano', en: 'American', f: '🇺🇸' }, { k: 'UK', lang: 'en-GB', name: 'Britânico', en: 'British', f: '🇬🇧' },
    { k: 'AU', lang: 'en-AU', name: 'Australiano', en: 'Australian', f: '🇦🇺' }, { k: 'ZA', lang: 'en-ZA', name: 'Sul-africano', en: 'South African', f: '🇿🇦' },
    { k: 'IN', lang: 'en-IN', name: 'Indiano', en: 'Indian', f: '🇮🇳' }
  ];
  const SPEEDS = [{ r: 0.6, n: 'Lenta' }, { r: 0.85, n: 'Normal' }, { r: 1.05, n: 'Rápida' }];
  const LEVEL_NAMES = { A1: 'A1 · Inglês de sobrevivência', A2: 'A2 · Consolidação', B1: 'B1 · Independência', B2: 'B2 · Avançado', C1: 'C1 · Proficiência operacional', C2: 'C2 · Maestria' };

  /* ---------- conteúdo ---------- */
  let DATA = null, BYID = {}, TRACK_OF = {}, ALL = [];
  function indexContent() {
    ALL = [];
    DATA.tracks.forEach(t => t.sentences.forEach((s, i) => { s.i = i; s.track = t; BYID[s.id] = s; TRACK_OF[s.id] = t; ALL.push(s); }));
  }

  /* ---------- estado do aluno ---------- */
  const CFG = window.APP_CONFIG || {};
  const sb = (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase)
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  let mode = 'gate', user = null, SKD = { tracks: [] };
  const blankP = () => ({ prog: {}, attempts: [], missed: {}, recs: [], skill: {}, srs: {}, prefs: { accent: 'US', speed: 0.85, cur: null, hide: false } });
  let P = blankP();
  const GUEST_KEY = 'eaub-guest-v1';

  function loadGuest() {
    P = blankP();
    try { const r = localStorage.getItem(GUEST_KEY); if (r) { const o = JSON.parse(r); P = Object.assign(blankP(), o, { prefs: Object.assign(blankP().prefs, o.prefs || {}) }); } } catch (e) { /* sem storage */ }
  }
  function saveGuest() { try { localStorage.setItem(GUEST_KEY, JSON.stringify(P)); } catch (e) { /* sem storage */ } }

  function setSync(kind, text) {
    const s = $('sync'); s.className = 'sync ' + kind; s.querySelector('span').textContent = text;
  }

  /* IndexedDB: áudios do modo visitante */
  function idb() { return new Promise((res, rej) => { try { const r = indexedDB.open('eaub-audio', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
  async function idbPut(k, b) { try { const d = await idb(); return await new Promise((res, rej) => { const t = d.transaction('a', 'readwrite'); t.objectStore('a').put(b, k); t.oncomplete = () => res(true); t.onerror = () => rej(); }); } catch (e) { return false; } }
  async function idbGet(k) { try { const d = await idb(); return await new Promise(res => { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }
  async function idbDel(k) { try { const d = await idb(); await new Promise(res => { const t = d.transaction('a', 'readwrite'); t.objectStore('a').delete(k); t.oncomplete = res; t.onerror = res; }); } catch (e) { /* ok */ } }

  /* ---------- progresso: trilha atual, nível e trilha geral ---------- */
  const isDone = sid => !!(P.prog[sid] && P.prog[sid].done);
  function trackStat(t) {
    let done = 0; const learned = new Set(), all = new Set();
    t.sentences.forEach(s => { s.w.forEach(w => all.add(w)); if (isDone(s.id)) { done++; s.w.forEach(w => learned.add(w)); } });
    return { done, total: t.sentences.length, learned: learned.size, words: all.size };
  }
  /* ---------- acesso por nível ---------- */
  const LV_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], CORE = ['A1', 'A2', 'B1'];
  const ACCT = { premium: 'none', contactDone: false, visits: 0, instructor: false };
  // 'open' | 'locked' (mostra o CTA) | 'hidden' (visitante não vê B2, C1, C2)
  function levelAccess(l) {
    const i = LV_ORDER.indexOf(l); if (i <= 2) return 'open';
    if (mode !== 'user') return 'hidden';
    if (ACCT.premium === 'active') return 'open';
    const pl = P.prefs.placed; return pl && LV_ORDER.indexOf(pl) >= i ? 'open' : 'locked';
  }
  const openTrack = t => levelAccess(t.level) === 'open';
  const itemOpen = it => !it.level || levelAccess(it.level) === 'open';
  function levelStat(level) {
    const learned = new Set(); let done = 0, total = 0;
    DATA.tracks.filter(t => t.level === level).forEach(t => t.sentences.forEach(s => { total++; if (isDone(s.id)) { done++; s.w.forEach(w => learned.add(w)); } }));
    return { learned: learned.size, goal: DATA.goals[level], done, total };
  }
  function overall() {
    const learned = new Set(); let done = 0;
    let cs = 0, ct = 0, tot = 0;
    ALL.forEach(s => { if (CORE.includes(s.track.level)) { ct++; if (isDone(s.id)) cs++; } if (!openTrack(s.track)) return; tot++; if (isDone(s.id)) { done++; s.w.forEach(w => learned.add(w)); } });
    let kd = 0, kt = 0;
    SKD.tracks.forEach(t => t.items.filter(itemOpen).forEach(i => { kt++; if (P.skill[i.id] && P.skill[i.id].done) kd++; }));
    return { done: done + kd, total: tot + kt, sd: done, st: tot, cs, ct, kd, kt, words: learned.size };
  }
  function firstOpen(track) { return track.sentences.find(s => !isDone(s.id)) || track.sentences[0]; }
  function firstOpenAny() { for (const t of window.JRN.order(DATA.tracks.filter(openTrack))) { const s = t.sentences.find(x => !isDone(x.id)); if (s) return s; } return null; }
  function nextTrackId(curTrack) {
    const i = DATA.tracks.indexOf(curTrack);
    for (let k = 1; k < DATA.tracks.length; k++) {
      const t = DATA.tracks[(i + k) % DATA.tracks.length];
      if (openTrack(t) && trackStat(t).done < t.sentences.length) return t.id;
    }
    return null;
  }

  /* ---------- áudio por sotaque ---------- */
  const synth = window.speechSynthesis;
  let speakToken = 0;
  const accentObj = () => ACC.find(a => a.k === P.prefs.accent) || ACC[0];
  function voiceFor(lang) {
    if (!synth) return null;
    const L = lang.toLowerCase();
    return synth.getVoices().find(v => v.lang.replace('_', '-').toLowerCase() === L) || null;
  }
  function updateVoiceNote() {
    const a = accentObj(), v = voiceFor(a.lang), n = $('voice');
    if (!synth) { n.className = 'voice warn'; n.textContent = 'Este navegador não tem síntese de voz. Use Chrome, Edge ou Safari.'; return; }
    if (v) { n.className = 'voice'; n.textContent = 'Voz: ' + v.name + ' (' + v.lang + ')'; }
    else { n.className = 'voice warn'; n.textContent = 'Seu aparelho não tem voz ' + a.name.toLowerCase() + ' (' + a.lang + '). Vai tocar na voz padrão em inglês; instale a voz nas configurações do sistema para ouvir o sotaque real.'; }
  }
  // Aviso global: o aparelho não tem NENHUMA voz em inglês (ou nenhuma síntese de voz). Sem isso o aluno só ouve silêncio e acha que o site quebrou.
  let voiceBannerShown = false, emptyVoiceTicks = 0;
  function checkEnglishVoice() {
    if (voiceBannerShown || !$('app') || $('app').hidden) return;
    const hasClips = Object.keys(VOICE.map || {}).length > 0;
    const vs = synth ? synth.getVoices() : [];
    if (hasClips || (synth && vs.some(v => /^en/i.test(v.lang.replace('_', '-'))))) return; // com voz em inglês: ok
    if (synth && !vs.length && ++emptyVoiceTicks < 4) return; // a lista de vozes pode demorar a carregar: espera uns 12 s
    voiceBannerShown = true;
    const b = document.createElement('div'); b.className = 'voice warn'; b.setAttribute('role', 'alert'); b.id = 'no-voice';
    b.textContent = synth ? 'Seu aparelho não tem voz em inglês instalada, então os áudios podem ficar mudos. No Android: Configurações > Idioma > Saída de texto para voz > instalar inglês. No iPhone: Ajustes > Acessibilidade > Conteúdo Falado > Vozes. Ou abra no Chrome ou Edge no computador. ' : 'Este navegador não tem síntese de voz, então os áudios não vão tocar. Use Chrome, Edge ou Safari. ';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'ghost small'; x.textContent = 'Entendi'; x.onclick = () => b.remove(); b.append(x);
    $('app').insertBefore(b, $('app').children[1] || null);
    if (window.OBS) window.OBS.log('audio_error', synth ? 'sem voz em inglês no aparelho' : 'sem síntese de voz', 'voices');
  }
  setInterval(checkEnglishVoice, 4000);
  const live = [];
  /* Voz própria: se existir um mp3 gravado para o texto (audio/voz/manifest.json), ele toca no lugar da voz do aparelho. */
  const VOICE = { map: null, lang: ['en-US'], el: null };
  const vkey = t => { let h = 0x811c9dc5; for (const c of String(t).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  fetch('audio/voz/manifest.json').then(r => (r.ok ? r.json() : null)).then(m => { if (m && m.clips) { VOICE.map = m.clips; if (m.accents) VOICE.lang = m.accents; } }).catch(() => { /* sem voz própria: segue com a voz do aparelho */ });
  function stopSpeech() { speakToken++; if (VOICE.el) { try { VOICE.el.pause(); } catch (e) { /* ok */ } VOICE.el = null; } try { if (synth) synth.cancel(); } catch (e) { /* ok */ } const st = $('stage'); if (st) st.classList.remove('speaking'); }
  function playClip(file, text, rate, hooks, my) {
    const a = new Audio('audio/voz/' + file), stage = $('stage'); a.playbackRate = Math.max(0.6, Math.min(1.25, rate || 1)); VOICE.el = a;
    const fin = () => { if (my !== speakToken) return; stage.classList.remove('speaking'); VOICE.el = null; if (hooks.end) hooks.end(); };
    a.onplay = () => stage.classList.add('speaking'); a.onended = fin;
    // se o arquivo falhar, cai para a voz do aparelho
    a.onerror = () => { if (my !== speakToken) return; VOICE.el = null; VOICE.map = Object.assign({}, VOICE.map); delete VOICE.map[vkey(text)]; speak(text, accentObj(), rate, hooks); };
    a.play().catch(() => a.onerror());
  }
  function speak(text, acc, rate, hooks) {
    hooks = hooks || {};
    stopSpeech(); const my = speakToken;
    const clip = VOICE.map && VOICE.lang.indexOf(acc.lang) >= 0 && VOICE.map[vkey(text)];
    if (clip) { playClip(clip, text, rate, hooks, my); return; }
    if (!synth) { updateVoiceNote(); return; }
    // Textos longos são tocados em blocos (o Chrome corta falas longas); frases curtas seguem em um bloco só.
    let chunks = [text];
    if (text.length > 170) { chunks = []; let cur = ''; (text.match(/[^.!?\n]+[.!?]*\s*/g) || [text]).forEach(sn => { if (cur && (cur + sn).length > 170) { chunks.push(cur); cur = ''; } cur += sn; }); if (cur) chunks.push(cur); }
    const stage = $('stage'), done = () => { if (my === speakToken) { stage.classList.remove('speaking'); live.length = 0; if (hooks.end) hooks.end(); } };
    let idx = 0, off = 0;
    const run = () => {
      if (my !== speakToken) return;
      if (idx >= chunks.length) { done(); return; }
      const part = chunks[idx], u = new SpeechSynthesisUtterance(part), base = off;
      u.lang = acc.lang; const v = voiceFor(acc.lang); if (v) u.voice = v; u.rate = rate;
      u.onstart = () => stage.classList.add('speaking');
      u.onboundary = e => { if (hooks.word && typeof e.charIndex === 'number') hooks.word(base + e.charIndex); };
      const nxt = () => { if (my !== speakToken) return; off += part.length; idx++; run(); };
      u.onend = nxt; u.onerror = e => { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; nxt(); };
      live.push(u); synth.speak(u);
    };
    // cancel() seguido de speak() no mesmo instante falha em alguns navegadores: espera um instante e libera uma fala pausada.
    setTimeout(() => { if (my !== speakToken) return; try { synth.resume(); } catch (e) { /* ok */ } run(); }, 80);
  }

  /* ---------- tela de estudo ---------- */
  let item = null, checked = false, hint = { i: -1, n: 0 }, hintsUsed = 0, starts = [], userActed = false;

  function loadSentence(id, autoplay) {
    item = BYID[id] || ALL[0];
    P.prefs.cur = item.id;
    checked = false; hint = { i: -1, n: 0 }; hintsUsed = 0;
    const t = item.track;
    $('tr-title').textContent = t.title; $('tr-lvl').textContent = t.level; $('tr-desc').textContent = t.desc;
    $('pos').textContent = 'Frase ' + (item.i + 1) + ' de ' + t.sentences.length;
    $('inp').value = ''; $('inp').disabled = false;
    $('result').hidden = true; $('next').hidden = true; $('check').disabled = false;
    starts = []; const re = /\S+/g; let m; while ((m = re.exec(item.en))) starts.push(m.index);
    renderSentence(); renderSteps(); renderStrip(); applyHide(); clearPreview(); $('pron').hidden = true; $('wordinfo').textContent = 'Toque em uma palavra para ouvir e ver o significado.';
    renderSide();
    if (autoplay && userActed) setTimeout(playCurrent, 350);
  }

  // Português sob demanda: botão "Mostrar em português" em todos os níveis (texto em itálico).
  function ptInto(node, text) {
    node.textContent = ''; if (!text) return;
    const em = el('em', { class: 'ptl', text, hidden: true }), b = el('button', { class: 'ghost small ptbtn', type: 'button', text: 'Mostrar em português', 'aria-expanded': 'false' });
    b.onclick = () => { em.hidden = !em.hidden; b.textContent = em.hidden ? 'Mostrar em português' : 'Esconder português'; b.setAttribute('aria-expanded', String(!em.hidden)); };
    node.append(b, el('div', { class: 'ptbox' }, em));
  }
  const ptLine = (text, level) => { const d = el('div', { class: 'ptline' }); ptInto(d, text, level); return d; };
  function renderSentence() {
    const s = $('sentence'); s.textContent = '';
    item.en.split(/\s+/).forEach((tok, i) => {
      s.append(el('button', { class: 'w', type: 'button', 'data-i': String(i), text: tok, onclick: () => wordClick(tok) }), ' ');
    });
    ptInto($('trans'), item.pt, item.track.level);
    const v = $('vocab'); v.textContent = '';
    item.v.forEach(([e, p]) => v.append(el('span', null, el('b', { text: e }), ' – ' + p)));
  }
  function wordClick(tok) {
    userActed = true;
    const w = norm(tok);
    speak(w, accentObj(), Math.min(P.prefs.speed, 0.85));
    const hit = item.v.find(([k]) => { const nk = norm(k); return nk === w || nk.split(' ').includes(w); });
    $('wordinfo').textContent = hit ? hit[0] + ' = ' + hit[1] : w + ': sem tradução cadastrada nesta frase.';
  }
  function renderSteps() {
    const s = $('steps'); s.textContent = '';
    item.track.sentences.forEach(x => {
      s.append(el('button', {
        class: 'step' + (isDone(x.id) ? ' done' : '') + (x.id === item.id ? ' cur' : ''), type: 'button',
        'aria-label': 'Frase ' + (x.i + 1) + (isDone(x.id) ? ' concluída' : ''), 'aria-current': x.id === item.id ? 'step' : 'false',
        text: String(x.i + 1), onclick: () => { userActed = true; loadSentence(x.id, true); persistPrefs(); }
      }));
    });
    window.EAGalaxy?.after(s, item.track.sentences.map(x => isDone(x.id)), {
      current: item.track.sentences.findIndex(x => x.id === item.id),
      sequence: item.track.id, label: 'Constelação da trilha', unit: 'frases concluídas'
    });
  }
  function applyHide() {
    const hide = hideNow();
    $('hide').checked = hide; $('hide').disabled = !!(item && HARD[item.track.level]);
    $('textblock').hidden = hide && !checked;
    $('hiddennote').hidden = !(hide && !checked); if (item && HARD[item.track.level]) $('hiddennote').textContent = 'Dictation mode: the text is hidden and you need ' + Math.round(HARD[item.track.level] * 100) + '%. Listen and type what you hear. / Modo ditado: o texto fica escondido e você precisa de ' + Math.round(HARD[item.track.level] * 100) + '%.';
    $('strip').hidden = !(hide || checked);
  }
  function renderStrip(ops) {
    const s = $('strip'); s.textContent = '';
    if (ops) {
      ops.forEach(o => {
        const t = el('span', { class: 'tile ' + o.k });
        if (o.k === 'ok' || o.k === 'missing') t.textContent = o.t;
        else if (o.k === 'extra') t.textContent = o.u;
        else t.append(o.u, el('small', { text: o.t }));
        s.append(t);
      });
      return;
    }
    const U = norm($('inp').value).split(' ').filter(Boolean), T = norm(item.en).split(' ');
    T.forEach((w, i) => {
      const t = el('span', { class: 'tile' }); t.style.minWidth = (w.length * 0.55 + 1) + 'em';
      if (U[i] != null) t.textContent = U[i];
      else if (hint.i === i) { t.classList.add('ph'); t.textContent = w.slice(0, hint.n) + '…'; }
      else t.append(' ');
      s.append(t);
    });
    U.slice(T.length).forEach(u => s.append(el('span', { class: 'tile extra', text: u })));
  }
  function wordIndexAt(ci) { let w = 0; for (let i = 0; i < starts.length; i++) if (starts[i] <= ci) w = i; return w; }
  function markSpeaking(i) {
    document.querySelectorAll('#sentence .w').forEach((b, k) => b.classList.toggle('on', k === i));
    if (!checked && hideNow()) [...$('strip').children].forEach((t, k) => t.classList.toggle('speaking', k === i));
  }
  function playCurrent() {
    speak(item.en, accentObj(), P.prefs.speed, { word: ci => markSpeaking(wordIndexAt(ci)), end: () => markSpeaking(-1) });
  }
  function verify() {
    if (checked) { if (!$('next').hidden) goNext(); return; }
    const U = norm($('inp').value).split(' ').filter(Boolean);
    if (!U.length) { say('Digite a frase antes de verificar.'); $('inp').focus(); return; }
    const T = norm(item.en).split(' '), r = align(T, U), pass = r.acc >= passFor(), hidden = hideNow();
    const missed = r.ops.filter(o => o.k === 'wrong' || o.k === 'missing').map(o => o.t);
    recordAttempt(item.id, r.acc, hintsUsed, hidden, $('inp').value, missed);
    // revela o texto e as palavras coloridas
    const wasHidden = hidden; checked = true; $('textblock').hidden = false; $('hiddennote').hidden = true; $('strip').hidden = false;
    renderStrip(r.ops);
    const res = $('result'); res.hidden = false; res.className = 'result ' + (pass ? 'pass' : 'fail'); res.textContent = '';
    res.append(el('div', { class: 'big', text: pct(r.acc) }));
    const wrong = r.ops.filter(o => o.k === 'wrong' || o.k === 'missing' || o.k === 'extra').length;
    res.append(el('p', { text: pass ? (r.acc === 1 ? 'Perfeito! Todas as palavras estão certas.' : 'Muito bem! Quase tudo certo; confira as palavras em azul.') : 'Ainda não. ' + wrong + ' palavra(s) para ajustar. Ouça de novo, corrija e verifique outra vez.' }));
    if (pass && wasHidden) res.append(el('p', { class: 'pt', text: 'Você acertou sem olhar o texto.' }));
    if (pass) { $('next').hidden = false; $('next').textContent = nextSentence() ? 'Próxima frase' : 'Recomeçar'; $('next').focus(); }
    else { checked = false; $('inp').focus(); }
    say('Precisão ' + pct(r.acc));
    renderSide(); renderSteps();
  }
  function nextSentence() { const i = ALL.indexOf(item); return ALL[i + 1] || null; }
  function goNext() {
    // dentro da trilha; ao terminar, vai para a próxima trilha com frases pendentes
    const t = item.track, nxt = t.sentences[item.i + 1];
    if (nxt) loadSentence(nxt.id, true);
    else { const id = nextTrackId(t); loadSentence(id ? firstOpen(DATA.tracks.find(x => x.id === id)).id : ALL[0].id, true); }
    persistPrefs(); $('inp').focus();
  }
  function giveHint() {
    if (checked) return;
    const T = norm(item.en).split(' '), U = norm($('inp').value).split(' ').filter(Boolean);
    let i = 0; while (i < T.length && U[i] === T[i]) i++;
    if (i >= T.length) { say('A frase já está completa. Clique em Verificar.'); return; }
    hint = hint.i === i ? { i, n: Math.min(hint.n + 1, T[i].length) } : { i, n: 1 };
    hintsUsed++;
    if (hideNow()) { $('strip').hidden = false; renderStrip(); }
    say('Dica: a palavra ' + (i + 1) + ' começa com ' + T[i].slice(0, hint.n));
    if (!hideNow()) $('wordinfo').textContent = 'Dica: a palavra ' + (i + 1) + ' começa com “' + T[i].slice(0, hint.n) + '”.';
  }

  /* ---------- gravar tentativa (local + banco) ---------- */
  let pending = [];
  function pendingKey() { return 'eaub-pending-' + (user ? user.id : 'x'); }
  function loadPending() { try { pending = JSON.parse(localStorage.getItem(pendingKey()) || '[]'); } catch (e) { pending = []; } }
  function savePending() { try { localStorage.setItem(pendingKey(), JSON.stringify(pending)); } catch (e) { /* ok */ } }
  async function flushPending() {
    if (mode !== 'user' || !pending.length) return;
    while (pending.length) {
      const { error } = await sb.rpc('submit_attempt', pending[0]);
      if (error) { setSync('err', 'Sem conexão com o banco; tentando de novo depois'); return; }
      pending.shift(); savePending();
    }
    setSync('db', 'Conectado: ' + displayName());
  }
  function recordAttempt(sid, acc, hints, hidden, typed, missed) {
    const pr = P.prog[sid] = P.prog[sid] || { att: 0, best: 0, last: 0, done: false, blind: false };
    pr.att++; pr.best = Math.max(pr.best, acc); pr.last = acc;
    if (acc >= passFor()) { pr.done = true; if (hidden) pr.blind = true; }
    P.attempts.unshift({ t: Date.now(), sid, acc, accent: accentObj().k, hints, hidden });
    if (P.attempts.length > 400) P.attempts.length = 400;
    missed.forEach(w => { P.missed[w] = (P.missed[w] || 0) + 1; });
    if (mode === 'user') {
      pending.push({ p_sentence_id: sid, p_accuracy: Math.round(acc * 1000) / 1000, p_accent: accentObj().k, p_hints: hints, p_hidden: hidden, p_typed: String(typed).slice(0, 500), p_missed: missed.slice(0, 30) });
      savePending(); flushPending();
    } else saveGuest();
  }
  let prefTimer = null;
  function persistPrefs() {
    if (mode !== 'user') { saveGuest(); return; }
    clearTimeout(prefTimer);
    prefTimer = setTimeout(async () => {
      const t = item && item.track;
      const { error } = await sb.from('profiles').update({ accent: P.prefs.accent, speed: P.prefs.speed, current_track: t ? t.id : null, onboarding: P.prefs.onb || null, placed_level: P.prefs.placed || null, updated_at: new Date().toISOString() }).eq('id', user.id);
      if (error) setSync('err', 'Não consegui salvar suas preferências');
    }, 600);
  }

  /* ---------- gravação de voz ---------- */
  const rec = { mr: null, timer: null, blob: null, url: null, sentenceId: null };
  const pendingRecordings = new WeakMap();
  async function saveCloudRecording(blob, fields) {
    let save = pendingRecordings.get(blob);
    if (!save) {
      save = window.EAAudio.recording(window.EAUB, blob, fields);
      pendingRecordings.set(blob, save);
    }
    const row = await save();
    if (!P.recs.some(record => record.id === row.id)) P.recs.unshift(recFromRow(row));
  }
  function clearPreview() {
    if (rec.url) URL.revokeObjectURL(rec.url);
    rec.blob = null; rec.url = null; rec.sentenceId = null; $('preview').hidden = true; $('rec-note').textContent = ''; $('rec-note').className = 'note';
  }
  function showPreview(blob, sentenceId) {
    if (rec.url) URL.revokeObjectURL(rec.url);
    rec.blob = blob; rec.sentenceId = sentenceId; rec.url = URL.createObjectURL(blob); $('prev-audio').src = rec.url; $('preview').hidden = false;
    $('rec-note').className = 'note'; $('rec-note').textContent = 'Gravação pronta (' + Math.round(blob.size / 1024) + ' KB). Ouça e decida se quer salvar.';
  }
  async function toggleRec() {
    if (rec.mr && rec.mr.state === 'recording') { $('rec').disabled = true; rec.mr.stop(); return; }
    $('rec').disabled = true;
    clearPreview();
    let stream;
    const sentenceId = item.id;
    const chunks = [];
    function reset() {
      clearTimeout(rec.timer);
      stream?.getTracks().forEach(track => track.stop());
      $('rec').disabled = false;
      $('rec').classList.remove('on');
      $('rec-lab').textContent = 'Gravar minha voz';
      $('rec-ico').textContent = '●';
    }
    function failed(error, message) {
      reset();
      $('rec-note').className = 'note warn';
      $('rec-note').textContent = message;
      window.EAAudio.log('capture', error);
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = window.EAAudio.open(stream);
      rec.mr = recorder;
      let errored = false;
      recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
      recorder.onerror = e => {
        errored = true;
        failed(e.error, 'A gravação foi interrompida. Tente novamente.');
      };
      recorder.onstop = () => {
        if (errored) return;
        reset();
        try {
          const blob = window.EAAudio.finish(chunks, recorder);
          window.EAAudio.describe(blob, 2 * 1024 * 1024);
          if (item.id === sentenceId) showPreview(blob, sentenceId);
        } catch (error) { failed(error, error.message); }
      };
      recorder.start();
      $('rec').disabled = false;
      $('rec').classList.add('on'); $('rec-lab').textContent = 'Parar gravação'; $('rec-ico').textContent = '■';
      $('rec-note').textContent = 'Gravando… fale a frase (máximo 20 s).';
      rec.timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 20000);
    } catch (error) {
      failed(error, 'Não consegui gravar. Verifique a permissão do microfone e tente novamente.');
    }
  }
  async function saveRec() {
    if (!rec.blob) return;
    const blob = rec.blob, sid = rec.sentenceId;
    $('rec-save').disabled = true;
    const sttOk = stt.sid === sid && stt.score != null;
    try {
      if (mode === 'user') {
        await saveCloudRecording(blob, {
          sentence_id: sid,
          stt_score: sttOk ? Math.round(stt.score * 1000) / 1000 : null,
          transcript: sttOk ? stt.text.slice(0, 500) : null,
        });
        $('rec-note').className = 'note'; $('rec-note').textContent = 'Gravação salva no seu banco de dados. Veja na aba Gravações.';
      } else {
        const { type: mime } = window.EAAudio.describe(blob, 2 * 1024 * 1024);
        const id = 'g' + Date.now().toString(36);
        if (!(await idbPut(id, blob))) throw new Error('storage');
        P.recs.unshift({ id, sid, ts: Date.now(), size: blob.size, mime, local: true, score: sttOk ? stt.score : null });
        saveGuest();
        $('rec-note').className = 'note warn'; $('rec-note').textContent = 'Salva só neste aparelho. Entre com o Google para guardar no banco.';
      }
      const note = $('rec-note').textContent, style = $('rec-note').className;
      clearPreview(); $('rec-note').textContent = note; $('rec-note').className = style;
      renderRecs(); renderProgress();
    } catch (e) {
      window.EAAudio.log('save_recording', e, blob);
      $('rec-note').className = 'note warn'; $('rec-note').textContent = 'Não foi possível salvar a gravação: ' + (e && e.message ? e.message : 'erro desconhecido') + '.';
    }
    $('rec-save').disabled = false;
  }

  /* ---------- reconhecimento de voz (pronúncia) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const stt = { r: null, on: false, text: '', score: null, sid: null };
  function showPron(final) {
    $('pron').hidden = false;
    const U = norm(stt.text).split(' ').filter(Boolean), r = align(norm(item.en).split(' '), U), s = $('pron-strip');
    s.textContent = '';
    if (!U.length) { $('pron-note').textContent = final ? 'Não ouvi nada. Fale perto do microfone e tente de novo.' : 'Ouvindo…'; return; }
    r.ops.forEach(o => { const t = el('span', { class: 'tile ' + o.k }); if (o.k === 'ok' || o.k === 'missing') t.textContent = o.t; else if (o.k === 'extra') t.textContent = o.u; else t.append(o.u, el('small', { text: o.t })); s.append(t); });
    if (final) { stt.score = r.acc; stt.sid = item.id; $('pron-note').textContent = 'Pronúncia entendida: ' + pct(r.acc) + '. Palavras tracejadas não foram reconhecidas. Salve a gravação para guardar essa nota.'; }
    else $('pron-note').textContent = 'Ouvindo…';
  }
  function toggleStt() {
    if (!SR) return;
    if (stt.on) { stt.r.stop(); return; }
    const r = new SR(); r.lang = accentObj().lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    stt.text = ''; stt.score = null;
    r.onstart = () => { stt.on = true; $('dict').textContent = 'Parar'; };
    r.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' '; stt.text = t.trim(); showPron(false); };
    r.onerror = e => { $('pron').hidden = false; $('pron-note').textContent = e.error === 'not-allowed' ? 'Permissão de microfone negada.' : 'O reconhecimento de voz falhou (' + e.error + ').'; };
    r.onend = () => { stt.on = false; $('dict').textContent = 'Falar e avaliar'; if (stt.text) showPron(true); };
    stt.r = r; try { r.start(); } catch (e) { /* já iniciado */ }
  }

  /* ---------- barra lateral: trilhas ---------- */
  function lockedCta(level) {
    const st = ACCT.premium;
    return el('div', { class: 'lockcta' },
      el('b', { text: 'Está achando fácil?', en: 'Finding it easy?' }), el('p', { class: 'mini', text: 'Aceite o desafio: se passar nas 4 habilidades, o nível ' + level + ' abre.', en: 'Take the challenge: pass all 4 skills and ' + level + ' opens.' }),
      el('button', { class: 'primary small', type: 'button', onclick: () => showView('place') }, 'Take the challenge', el('small', { class: 'pt', text: 'Aceitar o desafio' })),
      el('p', { class: 'mini', text: 'Ou libere toda a plataforma agora com o acesso premium.', en: 'Or unlock the whole platform with premium access.' }),
      st === 'requested' ? el('p', { class: 'note', role: 'status', text: 'Pedido enviado. Seu instrutor vai entrar em contato para liberar.', en: 'Request sent. Your instructor will contact you to unlock it.' })
        : el('button', { class: 'ghost small', type: 'button', onclick: async e => { e.target.disabled = true; const { error } = await sb.rpc('request_premium'); if (!error) { ACCT.premium = 'requested'; } renderSide();
          const open = [...document.querySelectorAll('#track-drawer details.locked')].find(d => d.dataset.level === level);
          if (!open) return;
          open.open = true;
          if (error) open.querySelector('.lockcta').append(el('p', { class: 'note warn', role: 'status', text: 'Não foi possível enviar o pedido agora. Tente de novo.' }));
          else open.querySelector('.note')?.scrollIntoView({ block: 'nearest' }); } }, '⭐ Activate premium access', el('small', { class: 'pt', text: 'Ativar acesso premium' })));
  }
  function renderSide() {
    const g = $('general'); g.textContent = '';
    const o = overall(), p = o.total ? o.done / o.total : 0;
    g.append(el('h2', { text: 'Trilha geral' }),
      el('div', { class: 'pct' }, pct(p), el('small', { text: o.sd + '/' + o.st + ' frases · ' + o.kd + '/' + o.kt + ' atividades' })));
    const m = el('div', { class: 'meter' }, el('b')); m.firstChild.style.width = (p * 100) + '%'; g.append(m);
    g.append(el('div', { class: 'mini', text: o.words + ' palavras aprendidas no total' }));
    Object.keys(DATA.goals).filter(l => levelAccess(l) === 'open').forEach(l => {
      const s = levelStat(l), mm = el('div', { class: 'meter' }, el('b')); mm.firstChild.style.width = Math.min(100, s.learned / s.goal * 100) + '%';
      g.append(el('div', { class: 'mini', style: 'margin-top:10px', text: l + ': ' + s.learned + ' de ' + s.goal + ' palavras' }), mm);
    });

    const L = $('tracklist'); L.textContent = '';
    const curT = item ? item.track : null, nxt = curT ? nextTrackId(curT) : null;
    const LV = Object.keys(DATA.goals), e0 = Math.max(0, LV.indexOf(window.JRN.effLevel()));
    const openKey = curT ? curT.level : window.JRN.effLevel();
    let hiddenAny = false;
    LV.slice(e0).concat(LV.slice(0, e0)).forEach(level => {
      const acc = levelAccess(level);
      if (acc === 'hidden') { hiddenAny = true; return; }
      const ls = levelStat(level), det = el('details', { class: 'lvl-dd' + (acc === 'locked' ? ' locked' : ''), 'data-level': level });
      if (level === openKey && acc === 'open') det.open = true;
      det.append(el('summary', null, el('span', { class: 'lvl-name', text: LEVEL_NAMES[level] || level }), acc === 'locked' ? el('span', { class: 'chip2 prem', text: 'Premium' }) : el('span', { class: 'mini', text: ls.done + '/' + ls.total })));
      if (acc === 'locked') { det.append(lockedCta(level)); L.append(det); return; }
      window.JRN.order(DATA.tracks.filter(t => t.level === level)).forEach(t => {
        const st = trackStat(t), done = st.done === st.total, isCur = curT && t.id === curT.id;
        const chip = isCur ? ['cur', 'Atual'] : done ? ['done', 'Concluída'] : t.id === nxt ? ['next', 'Próxima'] : ['', 'A fazer'];
        const meter = el('div', { class: 'meter' + (done ? ' ok' : '') }, el('b')); meter.firstChild.style.width = (st.done / st.total * 100) + '%';
        det.append(el('button', {
          class: 'track' + (isCur ? ' cur' : '') + (done ? ' done' : ''), type: 'button', 'aria-current': isCur ? 'true' : 'false',
          onclick: () => { userActed = true; showView('study'); loadSentence(firstOpen(t).id, true); persistPrefs(); }
        },
          el('div', { class: 'row1' }, el('span', { class: 'name', text: (window.JRN.isPriority(t) ? '⭐ ' : '') + t.title }), el('span', { class: 'chip2 ' + chip[0], text: chip[1] })),
          meter,
          el('div', { class: 'mini', text: st.done + '/' + st.total + ' frases · ' + st.learned + ' palavras' })));
      });
      L.append(det);
    });
    if (hiddenAny) L.append(el('div', { class: 'card lockcta' }, el('b', { text: 'Níveis B2, C1 e C2', en: 'Levels B2, C1 and C2' }), el('p', { class: 'mini', text: 'Entre com sua conta para ver os níveis B2, C1 e C2.', en: 'Sign in to see levels B2, C1 and C2.' }), el('button', { class: 'primary small', type: 'button', onclick: openLogin }, 'Sign in', el('small', { class: 'pt', text: 'Entrar' }))));
    if (window.SKUI) window.SKUI.side(L);
  }

  /* ---------- evolução ---------- */
  function streak() {
    const days = new Set(P.attempts.map(a => dkey(new Date(a.t))));
    let n = 0; const d = new Date(); if (!days.has(dkey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderProgress() {
    const o = overall(), A = P.attempts;
    const avg = A.length ? A.reduce((s, a) => s + a.acc, 0) / A.length : null;
    const blind = Object.values(P.prog).filter(x => x.blind).length;
    const st = $('stats'); st.textContent = '';
    [[streak() + ' dia(s)', 'Sequência de estudo'], [o.done + ' de ' + o.total, 'Frases e atividades concluídas (trilha geral)'], [o.words + '', 'Palavras aprendidas'],
      [avg == null ? '–' : pct(avg), 'Precisão média na digitação'], [blind + '', 'Frases acertadas sem ver o texto'], [P.recs.length + '', 'Gravações guardadas']]
      .forEach(([b, s]) => st.append(el('div', { class: 'stat' }, el('b', { text: b }), el('span', { text: s }))));

    const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push({ k: dkey(d), l: pad(d.getDate()) + '/' + pad(d.getMonth() + 1) }); }
    const counts = {}; A.forEach(a => { const k = dkey(new Date(a.t)); counts[k] = (counts[k] || 0) + 1; });
    const mx = Math.max(3, ...days.map(d => counts[d.k] || 0));
    let svg = '<svg viewBox="0 0 420 170" width="100%" role="img" aria-label="Tentativas por dia nos últimos 14 dias">';
    days.forEach((d, i) => {
      const n = counts[d.k] || 0, h = n / mx * 120, x = 8 + i * 29;
      svg += '<rect x="' + x + '" y="' + (130 - h) + '" width="20" height="' + Math.max(h, n ? 3 : 1) + '" rx="3" fill="var(--accent)" opacity="' + (n ? 1 : 0.25) + '"/>';
      if (n) svg += '<text x="' + (x + 10) + '" y="' + (124 - h) + '" text-anchor="middle">' + n + '</text>';
      if (i % 2 === 1 || i === 13) svg += '<text x="' + (x + 10) + '" y="150" text-anchor="middle">' + d.l + '</text>';
    });
    $('chart-days').innerHTML = svg + '</svg>';

    const lg = A.slice(0, 30).reverse();
    if (lg.length < 2) $('chart-acc').innerHTML = '<p class="empty">Faça pelo menos 2 tentativas para ver a curva.</p>';
    else {
      let p = '', dots = '';
      lg.forEach((l, i) => { const x = 24 + i * (380 / (lg.length - 1)), y = 130 - l.acc * 120; p += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' '; dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3" fill="var(--ok)"/>'; });
      $('chart-acc').innerHTML = '<svg viewBox="0 0 420 170" width="100%" role="img" aria-label="Curva de precisão">'
        + '<line x1="24" x2="404" y1="22" y2="22" stroke="var(--line)" stroke-dasharray="3 4"/><text x="0" y="26">100%</text>'
        + '<line x1="24" x2="404" y1="130" y2="130" stroke="var(--line)"/><text x="6" y="134">0</text>'
        + '<path d="' + p + '" fill="none" stroke="var(--ok)" stroke-width="2.5"/>' + dots + '<text x="24" y="156">mais antiga</text><text x="404" y="156" text-anchor="end">mais recente</text></svg>';
    }

    const ba = $('by-accent'); ba.textContent = '';
    ACC.forEach(a => {
      const xs = A.filter(x => x.accent === a.k), v = xs.length ? xs.reduce((s, x) => s + x.acc, 0) / xs.length : null;
      const row = el('div', { class: 'hrow' }, el('span', { text: a.f + ' ' + a.name }), el('div', { class: 'hbar' }, el('b')), el('span', { class: 'pt', text: v == null ? 'sem dados' : pct(v) + ' · ' + xs.length }));
      row.querySelector('b').style.width = v == null ? '0' : (v * 100) + '%'; ba.append(row);
    });
    const bl = $('by-level'); bl.textContent = '';
    Object.keys(DATA.goals).forEach(l => {
      const s = levelStat(l), row = el('div', { class: 'hrow' }, el('span', { text: 'Nível ' + l }), el('div', { class: 'hbar' }, el('b')), el('span', { class: 'pt', text: s.learned + ' / ' + s.goal }));
      row.querySelector('b').style.width = Math.min(100, s.learned / s.goal * 100) + '%'; row.querySelector('b').style.background = 'var(--ok)'; bl.append(row);
    });
    const ms = $('missed'); ms.textContent = '';
    const mw = Object.entries(P.missed).sort((a, b) => b[1] - a[1]).slice(0, 16);
    if (!mw.length) ms.append(el('span', { class: 'empty', text: 'Nenhum erro registrado ainda.' }));
    mw.forEach(([w, n]) => ms.append(el('button', { class: 'chip', type: 'button', onclick: () => speak(w, accentObj(), P.prefs.speed) }, w, el('small', { text: '×' + n }))));
    const rc = $('recent'); rc.textContent = '';
    if (!A.length) rc.append(el('li', { class: 'empty', text: 'Nada por aqui ainda. Vá em Estudar e faça a primeira frase.' }));
    A.slice(0, 8).forEach(l => {
      const s = BYID[l.sid]; if (!s) return; const d = new Date(l.t), t = s.en.length > 38 ? s.en.slice(0, 38) + '…' : s.en;
      rc.append(el('li', null, el('span', { text: t }), el('span', { class: 'pt', text: pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' · ' + pct(l.acc) })));
    });
  }

  /* ---------- gravações ---------- */
  const recFromRow = r => ({ id: r.id, sid: r.sentence_id, item: r.item_id, ts: new Date(r.created_at).getTime(), size: r.size_bytes, mime: r.mime, path: r.storage_path, score: r.stt_score == null ? null : Number(r.stt_score) });
  function renderRecs() {
    const L = $('reclist'); L.textContent = '';
    if (!P.recs.length) { L.append(el('p', { class: 'empty', text: 'Nenhuma gravação ainda. Na aba Estudar, use “Gravar minha voz” e salve.' })); return; }
    P.recs.forEach(r => {
      const s = BYID[r.sid] || (r.item ? { en: 'Fala: ' + window.SKUI.title(r.item) } : null); if (!s) return; const d = new Date(r.ts), holder = el('div');
      const box = el('div', { class: 'recitem' },
        el('div', { class: 'h' }, el('b', { text: s.en }), el('span', null,
          r.score != null ? el('span', { class: 'badge ok', text: 'pronúncia ' + pct(r.score) }) : null, ' ',
          el('span', { class: 'badge', text: r.local ? 'só neste aparelho' : 'no banco' }))),
        el('div', { class: 'pt', text: pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' · ' + Math.round(r.size / 1024) + ' KB' }), holder);
      const actions = el('div', { class: 'actions' });
      actions.append(el('button', {
        class: 'ghost', type: 'button', text: 'Ouvir', onclick: async ev => {
          const b = ev.target; b.disabled = true; let src = null;
          try {
            if (r.local) { const blob = await idbGet(r.id); if (blob) src = URL.createObjectURL(blob); }
            else { const { data, error } = await sb.storage.from('recordings').createSignedUrl(r.path, 3600); if (!error) src = data.signedUrl; }
          } catch (e) { /* trata abaixo */ }
          b.disabled = false; holder.textContent = '';
          if (!src) { holder.append(el('p', { class: 'note warn', text: 'Áudio não encontrado.' })); return; }
          const a = el('audio', { controls: '' }); a.src = src; holder.append(a); a.play().catch(() => { });
        }
      }));
      const del = el('button', { class: 'ghost', type: 'button', text: 'Apagar' }); let armed = false;
      del.onclick = async () => {
        if (!armed) { armed = true; del.textContent = 'Confirmar: apagar para sempre'; setTimeout(() => { armed = false; del.textContent = 'Apagar'; }, 4000); return; }
        del.disabled = true;
        if (r.local) { await idbDel(r.id); P.recs = P.recs.filter(x => x.id !== r.id); saveGuest(); }
        else {
          const a = await sb.storage.from('recordings').remove([r.path]);
          const b = await sb.from('recordings').delete().eq('id', r.id);
          if (a.error || b.error) { del.disabled = false; holder.textContent = ''; holder.append(el('p', { class: 'note warn', text: 'Não foi possível apagar agora.' })); return; }
          P.recs = P.recs.filter(x => x.id !== r.id);
        }
        renderRecs(); renderProgress();
      };
      actions.append(del); box.append(actions); L.append(box);
    });
  }

  /* ---------- controles ---------- */
  function renderControls() {
    const a = $('accents'); a.textContent = '';
    ACC.forEach(x => a.append(el('button', { type: 'button', 'aria-pressed': String(x.k === P.prefs.accent), onclick: () => { P.prefs.accent = x.k; userActed = true; persistPrefs(); renderControls(); playCurrent(); } }, x.f + ' ' + x.en, el('small', { class: 'pt', text: x.name }))));
    const s = $('speeds'); s.textContent = '';
    SPEEDS.forEach(x => s.append(el('button', { type: 'button', 'aria-pressed': String(Math.abs(x.r - P.prefs.speed) < 0.01), text: x.n, onclick: () => { P.prefs.speed = x.r; userActed = true; persistPrefs(); renderControls(); playCurrent(); } })));
    updateVoiceNote();
  }
  function renderHome(screen = 'tutorial') {
    const root = $('home-root');
    window.SKUI?.unembed();
    if (screen === 'library') {
      root.classList.add('nfx'); window.NFX.home(root);
      root.prepend(el('button', { class: 'ghost small td-lib-back', type: 'button', text: '← Voltar ao tutorial',
        onclick: () => renderHome() }));
    } else if (screen === 'review') {
      root.classList.remove('nfx');
      const page = el('div');
      root.replaceChildren(el('button', { class: 'ghost small td-lib-back', type: 'button', text: '← Voltar ao início',
        onclick: () => renderHome() }), page);
      window.REVIEW.render(page);
    } else {
      root.classList.remove('nfx');
      const shortcuts = [
        ['Biblioteca','Encontre exercícios de escuta, leitura, escrita e fala por habilidade e nível.', () => renderHome('library')],
        ['Revisão','Reveja as palavras que você errou, no dia certo.', () => renderHome('review')],
        ['Progresso','Veja o que concluiu e acompanhe sua evolução.', () => showView('prog')],
        ['Gravações','Ouça novamente os áudios que você salvou.', () => showView('recs')],
      ];
      const mission = el('div', { class: 'mission-slot' });
      window.PERSONAL_TRACK.missionCard(mission);
      const universe = window.NFX.universe?.();
      root.replaceChildren(mission, ...(universe ? [universe] : []), el('section', { class: 'card tutorial-home' },
        el('h1', { text: 'Como usar a English Adventure' }),
        el('div', { class: 'tutorial-links' }, shortcuts.map(([title, description, open], index) =>
          el('div', { class: 'tutorial-item' }, el('h2', { text: title }), el('p', { text: description }),
            el('button', { class: index === 0 ? 'primary' : 'ghost',
              type: 'button', text: 'Abrir ' + title, onclick: open })))),
        el('p', { class: 'mini', text: 'Use Trilhas para abrir ou recolher o menu lateral. A trilha personalizada publicada pelo instrutor fica na aba Minha Trilha.' })));
      window.REVIEW.count(root.querySelectorAll('.tutorial-item p')[1]);
    }
    window.scrollTo(0, 0);
  }
  function showView(v) {
    if (v === 'onb' && P.prefs.onb) v = 'home'; // o questionário inicial só aparece para quem ainda não respondeu
    if (v === 'place' && mode !== 'user') { window.NFX.loginModal('Challenge'); return; }
    closeDrawer();
    document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === v)));
    ['home', 'study', 'prog', 'recs', 'skill', 'onb', 'place', 'teach', 'personal'].forEach(x => { $('v-' + x).hidden = (x !== v); });
    if (v !== 'skill') { window.SKUI && window.SKUI.stop(); window.JRN && window.JRN.stop(); } if (v === 'home') renderHome();
    if (v === 'onb') { skipOnb(); window.JRN.onboard($('onb-root'), () => { renderSide(); showView('home'); }); }
    if (v === 'personal') window.PERSONAL_TRACK.render($('personal-root'));
    if (v === 'teach' && ACCT.instructor) window.ACC2.teacher($('teach-root'));
    if (v === 'place') window.JRN.placement($('place-root'));
    if (v === 'prog') window.NFX.radarInto($('radar-slot')); if (v === 'prog') renderProgress(); if (v === 'recs') renderRecs();
  }

  /* ---------- login e carregamento ---------- */
  const displayName = () => (user && user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || (user && user.email) || 'aluno';
  // Uma tela por vez: entrar, primeiro acesso ou recuperar a senha.
  const GATE = { login: ['Entrar', 'password-email'], signup: ['Primeiro acesso', 'signup-email'], recovery: ['Esqueci a senha', 'gate-email'] };
  function gateView(view) {
    const active = Object.keys(GATE).find(name => !$('gate-' + name).hidden);
    const typed = active ? $(GATE[active][1]).value.trim() : '';
    for (const button of document.querySelectorAll('[data-reveal-for]')) {
      const field = $(button.dataset.revealFor);
      field.value = ''; field.type = 'password';
      button.textContent = 'Mostrar'; button.setAttribute('aria-label', 'Mostrar senha');
    }
    for (const name in GATE) $('gate-' + name).hidden = name !== view;
    $('gate-title').textContent = GATE[view][0];
    $('gate-inbox').hidden = true;
    $('gate-note').textContent = '';
    $(GATE[view][1]).value = typed;
  }
  function showGate(note) {
    mode = 'gate'; $('app').hidden = true; $('gate').hidden = false;
    for (const id of ['password-login-form', 'password-signup-form', 'gate-email-form', 'password-settings-form']) $(id).reset();
    $('password-settings').close();
    gateView('login');
    const google = !!(CFG.AUTH && CFG.AUTH.google);
    $('btn-google').hidden = $('gate-or').hidden = !google;
    $('gate-note').textContent = note || (sb ? '' : 'O acesso está indisponível no momento. Tente novamente mais tarde.');
  }
  async function signInGoogle() {
    if (!sb) { showGate(); return; }
    const button = $('btn-google'), note = $('gate-note');
    button.disabled = true; note.textContent = 'Abrindo o Google…';
    try {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: {
        redirectTo: location.origin + location.pathname + location.search, queryParams: { prompt: 'select_account' },
      } });
      if (error) note.textContent = 'Não foi possível abrir o Google. Tente novamente.';
    } catch {
      note.textContent = 'Não foi possível conectar. Tente novamente.';
    } finally {
      button.disabled = false;
    }
  }
  // Link vencido ou login cancelado: o Supabase devolve o motivo no endereço.
  function returnError() {
    const q = new URLSearchParams(location.hash.slice(1)), s = new URLSearchParams(location.search);
    if (!q.has('error') && !s.has('error')) return '';
    const code = q.get('error_code') || s.get('error_code');
    for (const k of ['error', 'error_code', 'error_description', 'sb']) s.delete(k);
    history.replaceState(null, '', location.pathname + (s.size ? '?' + s : ''));
    return code === 'otp_expired' ? 'Este link venceu ou já foi usado. Peça um novo em “Esqueci a senha”.' : 'O login não foi concluído. Tente novamente.';
  }
  function showInbox(email) {
    const domain = email.split('@')[1];
    const providers = {
      'gmail.com': ['Abrir Gmail', 'https://mail.google.com/'],
      'outlook.com': ['Abrir Outlook', 'https://outlook.live.com/mail/'],
      'hotmail.com': ['Abrir Outlook', 'https://outlook.live.com/mail/'],
      'live.com': ['Abrir Outlook', 'https://outlook.live.com/mail/'],
      'yahoo.com': ['Abrir Yahoo Mail', 'https://mail.yahoo.com/'],
      'icloud.com': ['Abrir iCloud Mail', 'https://www.icloud.com/mail/'],
      'me.com': ['Abrir iCloud Mail', 'https://www.icloud.com/mail/'],
      'mac.com': ['Abrir iCloud Mail', 'https://www.icloud.com/mail/'],
    };
    const inbox = $('gate-mail-link');
    const provider = Object.hasOwn(providers, domain) ? providers[domain] : null;
    inbox.hidden = !provider;
    if (provider) [inbox.textContent, inbox.href] = provider;
    else inbox.removeAttribute('href');
    $('gate-inbox').hidden = false;
  }
  async function signInEmail(ev) {
    if (ev) ev.preventDefault();
    const note = $('gate-note'), email = $('gate-email').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { note.textContent = 'Digite um e-mail válido.'; return; }
    if (!sb) { showGate('O acesso por e-mail está indisponível no momento. Tente novamente mais tarde.'); return; }
    const btn = $('btn-email'); btn.disabled = true; note.textContent = 'Enviando…';
    $('gate-inbox').hidden = true;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname + location.search, shouldCreateUser: false } });
    btn.disabled = false;
    if (!error) { note.textContent = 'Enviamos um link de acesso para ' + email + '.'; showInbox(email); return; }
    note.textContent = error.status === 429 ? 'Muitos pedidos de link em pouco tempo. Espere alguns minutos e tente de novo.' : /disabled|not allowed/i.test(error.message || '') ? 'O login por e-mail não está ativado neste site.' : 'Não foi possível enviar o link: ' + error.message;
  }
  async function signInPassword(ev) {
    ev.preventDefault();
    const note = $('gate-note');
    const submit = ev.submitter;
    if (!sb) { showGate(); return; }
    submit.disabled = true;
    note.textContent = 'Entrando…';
    $('gate-inbox').hidden = true;
    try {
      const { error } = await sb.auth.signInWithPassword({
        email: $('password-email').value.trim(),
        password: $('login-password').value,
      });
      if (error) {
        note.textContent = error.status === 429
          ? 'Muitas tentativas. Aguarde alguns minutos.'
          : 'Não foi possível entrar. Confira o e-mail e a senha. Se você usa Gmail, tente “Entrar com Google”.';
      } else {
        $('password-login-form').reset();
      }
    } catch {
      note.textContent = 'Não foi possível conectar. Tente novamente.';
    } finally {
      submit.disabled = false;
    }
  }

  async function signUpPassword(ev) {
    ev.preventDefault();
    if (!sb) { showGate(); return; }
    const form = ev.currentTarget;
    const button = ev.submitter;
    const email = $('signup-email').value.trim();
    const note = $('gate-note');
    button.disabled = true;
    $('gate-inbox').hidden = true;
    note.textContent = 'Criando conta…';
    try {
      const { data, error } = await sb.auth.signUp({
        email,
        password: $('signup-password').value,
        options: { emailRedirectTo: location.origin + location.pathname + location.search },
      });
      if (error) {
        note.textContent = error.code === 'weak_password'
          ? 'Escolha uma senha mais forte.'
          : error.status === 429
            ? 'Muitas tentativas. Aguarde alguns minutos.'
            : 'Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere sua senha.';
        return;
      }
      form.reset();
      if (!data.session) {
        note.textContent = 'Confira se recebeu o e-mail de confirmação do cadastro. Depois de confirmar, use a senha para entrar. Se já tiver conta, use a opção de entrar ou recuperar a senha.';
        showInbox(email);
      }
    } catch {
      note.textContent = 'Não foi possível conectar. Tente novamente.';
    } finally {
      button.disabled = false;
    }
  }

  async function savePassword(ev) {
    ev.preventDefault();
    if (!sb || !user) return;
    const password = $('new-password').value;
    const note = $('password-settings-note');
    if (password !== $('confirm-password').value) {
      note.textContent = 'As senhas precisam ser iguais.';
      return;
    }
    const submit = ev.submitter;
    submit.disabled = true;
    note.textContent = 'Salvando…';
    try {
      const { error } = await sb.auth.updateUser({ password });
      if (error) {
        note.textContent = error.code === 'reauthentication_needed'
          ? 'Entre novamente pelo link de acesso e volte a esta tela para salvar a senha.'
          : error.code === 'weak_password'
            ? 'Escolha uma senha mais forte.'
            : 'Não foi possível salvar a senha. Tente novamente.';
      } else {
        $('password-settings-form').reset();
        note.textContent = 'Senha salva. Você já pode entrar com seu e-mail e senha.';
      }
    } catch {
      note.textContent = 'Não foi possível conectar. Tente novamente.';
    } finally {
      submit.disabled = false;
    }
  }
  const openLogin = () => showGate();
  async function signOut() { if (sb) await sb.auth.signOut(); user = null; showGate(); }

  function nextTrackToDo() {
    for (const t of window.JRN.order(DATA.tracks.filter(openTrack))) if (trackStat(t).done < t.sentences.length) return t;
    return null;
  }
  function openSentenceTrack(id) { const t = DATA.tracks.find(x => x.id === id); if (!t || !openTrack(t)) return; userActed = true; showView('study'); loadSentence(firstOpen(t).id, true); persistPrefs(); }
  function closeDrawer(restoreFocus = false) {
    const side = $('track-drawer');
    if (!side || side.inert) return;
    if (restoreFocus || side.contains(document.activeElement)) $('menu-btn').focus();
    side.classList.remove('open');
    side.inert = true;
    $('menu-btn').setAttribute('aria-expanded', 'false');
    $('drawer-bg').hidden = true;
  }
  function toggleDrawer() {
    const side = $('track-drawer');
    if (!side.inert) { closeDrawer(true); return; }
    side.inert = false;
    side.classList.add('open');
    $('drawer-bg').hidden = false;
    $('menu-btn').setAttribute('aria-expanded', 'true');
    renderSide();
    $('close-tracks').focus();
  }
  function enterApp() {
    $('gate').hidden = true; $('app').hidden = false;
    $('open-password-settings').hidden = mode !== 'user';
    $('btn-out').hidden = mode !== 'user'; $('btn-in').hidden = mode === 'user'; $('tab-teach').hidden = !ACCT.instructor;
    const av = $('avatar'), url = user && user.user_metadata && user.user_metadata.avatar_url;
    if (url && /^https:\/\//.test(url)) { av.src = url; av.hidden = false; } else av.hidden = true;
    const cur = P.prefs.cur && BYID[P.prefs.cur] ? P.prefs.cur : ALL[0].id;
    renderControls(); loadSentence(cur, false); renderSide(); showView('home');
    window.PERSONAL_TRACK.onEnter().catch(() => {});
  }
  function enterGuest() {
    mode = 'guest'; user = null; Object.assign(ACCT, { premium: 'none', contactDone: false, visits: 0, instructor: false }); loadGuest(); setSync('local', 'Visitante · só neste aparelho'); enterApp();
  }
  async function enterUser(u) {
    if (window.takeMissionReturn?.()) { location.replace('/missao/'); return; }
    user = u; mode = 'user'; setSync('local', 'Carregando seus dados…');
    P = blankP();
    try {
      const uid = u.id;
      const [pr, sp, at, ws, rc, kp, sc] = await Promise.all([
        sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
        sb.from('sentence_progress').select('sentence_id,attempts,best_accuracy,last_accuracy,completed,blind_completed'),
        sb.from('attempts').select('sentence_id,accuracy,accent,hints,text_hidden,created_at').order('created_at', { ascending: false }).limit(400),
        sb.from('word_stats').select('word,misses'),
        sb.from('recordings').select('*').order('created_at', { ascending: false }),
        sb.from('skill_progress').select('item_id,done,best_score,last_score,attempts'),
        sb.from('srs_cards').select('word,box,due,reps,lapses')
      ]);
      const bad = [pr, sp, at, ws, rc, kp, sc].find(x => x.error);
      if (bad) throw bad.error;
      let prof = pr.data;
      if (!prof) {
        const ins = await sb.from('profiles').upsert({ id: uid, display_name: displayName(), avatar_url: (u.user_metadata && u.user_metadata.avatar_url) || null, current_track: DATA.tracks[0].id }).select().single();
        if (!ins.error) prof = ins.data;
      }
      sp.data.forEach(r => { P.prog[r.sentence_id] = { att: r.attempts, best: Number(r.best_accuracy), last: Number(r.last_accuracy), done: r.completed, blind: r.blind_completed }; });
      at.data.forEach(r => P.attempts.push({ t: new Date(r.created_at).getTime(), sid: r.sentence_id, acc: Number(r.accuracy), accent: r.accent, hints: r.hints, hidden: r.text_hidden }));
      ws.data.forEach(r => { P.missed[r.word] = r.misses; });
      P.recs = rc.data.map(recFromRow);
      kp.data.forEach(r => { P.skill[r.item_id] = { done: r.done, best: Number(r.best_score), last: Number(r.last_score), att: r.attempts }; });
      sc.data.forEach(r => { P.srs[r.word] = { box: r.box, due: r.due, reps: r.reps, lapses: r.lapses }; });
      if (prof) { P.prefs.accent = prof.accent; P.prefs.speed = Number(prof.speed); P.prefs.onb = prof.onboarding || null; P.prefs.placed = prof.placed_level || null; }
      const tr = prof && DATA.tracks.find(t => t.id === prof.current_track);
      P.prefs.cur = firstOpen(tr || DATA.tracks[0]).id;
      try { P.prefs.hide = localStorage.getItem('eaub-hide') === '1'; } catch (e) { /* ok */ }
      Object.assign(ACCT, { premium: (prof && prof.premium) || 'none', contactDone: !!(prof && prof.contact_done), visits: 0, instructor: false });
      try { const v = await sb.rpc('register_visit'); if (!v.error) ACCT.visits = Number(v.data) || 0; const i = await sb.rpc('is_instructor'); ACCT.instructor = !i.error && i.data === true; } catch (e) { /* ok */ }
      loadPending(); setSync('db', 'Conectado: ' + displayName());
      enterApp(); flushPending();
    } catch (e) {
      setSync('err', 'Não consegui ler o banco: ' + (e && e.message ? e.message : 'erro'));
      enterApp();
    }
  }

  /* ---------- inicialização ---------- */
  function bind() {
    $('play').onclick = () => { userActed = true; playCurrent(); };
    $('check').onclick = verify; $('hint').onclick = giveHint; $('skip').onclick = goNext; $('next').onclick = goNext;
    $('hide').onchange = e => { P.prefs.hide = e.target.checked; try { localStorage.setItem('eaub-hide', e.target.checked ? '1' : '0'); } catch (x) { /* ok */ } persistPrefs(); applyHide(); renderStrip(); };
    $('inp').addEventListener('input', () => { if (!checked) { hint.i = -1; if (hideNow()) renderStrip(); } });
    $('inp').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); playCurrent(); }
      else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); verify(); }
    });
    $('rec').onclick = toggleRec; $('rec-save').onclick = saveRec; $('rec-drop').onclick = clearPreview;
    if (SR) { $('dict').hidden = false; $('dict').onclick = toggleStt; }
    $('btn-google').onclick = signInGoogle;
    document.querySelectorAll('[data-reveal-for]').forEach(button => {
      button.onclick = () => {
        const field = $(button.dataset.revealFor), show = field.type === 'password';
        field.type = show ? 'text' : 'password';
        button.textContent = show ? 'Ocultar' : 'Mostrar';
        button.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
      };
    });
    document.querySelectorAll('[data-gate]').forEach(b => { b.onclick = () => { gateView(b.dataset.gate); $('gate-title').focus(); }; });
    $('password-login-form').onsubmit = signInPassword;
    $('password-signup-form').onsubmit = signUpPassword;
    $('password-settings-form').onsubmit = savePassword;
    $('open-password-settings').onclick = () => {
      $('password-settings-note').textContent = '';
      $('password-settings').showModal();
    };
    $('password-settings').onclose = () => $('password-settings-form').reset();
    $('gate-email-form').onsubmit = signInEmail; $('btn-in').onclick = openLogin; $('btn-out').onclick = signOut;
    const guestButton = $('btn-guest');
    if (guestButton) guestButton.onclick = enterGuest;
    const root = document.documentElement; let zoom = 1.12, th = 'dark';
    try { zoom = Number(localStorage.getItem('eaub-zoom')) || 1.12; th = localStorage.getItem('eaub-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch (e) { /* ok */ }
    const applyLook = () => { root.style.setProperty('--zoom', zoom); root.dataset.theme = th; try { localStorage.setItem('eaub-zoom', zoom); localStorage.setItem('eaub-theme', th); } catch (e) { /* ok */ } };
    applyLook();
    $('fs-plus').onclick = () => { zoom = Math.min(1.6, +(zoom + 0.12).toFixed(2)); applyLook(); };
    $('fs-minus').onclick = () => { zoom = Math.max(0.95, +(zoom - 0.12).toFixed(2)); applyLook(); };
    $('theme').onclick = () => { th = th === 'dark' ? 'light' : 'dark'; applyLook(); };
    document.querySelectorAll('nav.tabs button').forEach(b => { b.onclick = () => showView(b.dataset.v); });
    $('menu-btn').onclick = toggleDrawer; $('close-tracks').onclick = $('drawer-bg').onclick = () => closeDrawer(true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(true); });
    document.addEventListener('pointerdown', () => { userActed = true; }, { once: true });
    document.addEventListener('keydown', () => { userActed = true; }, { once: true });
    if (synth) synth.onvoiceschanged = updateVoiceNote;
    window.addEventListener('online', flushPending);
  }

  async function boot() {
    const failed = returnError();
    try {
      const r = await fetch('content/tracks.json'); DATA = await r.json(); indexContent();
      try { SKD = await (await fetch('content/skills.json')).json(); } catch (e) { SKD = { tracks: [] }; }
    } catch (e) { document.body.textContent = 'Não foi possível carregar o conteúdo das trilhas. Recarregue a página.'; return; }
    bind();
    if (!sb) { showGate(); return; }
    const { data } = await sb.auth.getSession();
    sb.auth.onAuthStateChange((ev, sess) => {
      // adiado para fora do callback: o cliente do Supabase não aceita chamadas síncronas aqui
      setTimeout(() => {
        if (ev === 'SIGNED_IN' && sess && sess.user && (!user || user.id !== sess.user.id)) enterUser(sess.user);
        if (ev === 'SIGNED_OUT') { user = null; showGate(); }
      }, 0);
    });
    if (data.session) enterUser(data.session.user); else showGate(failed);
  }

  /* ---------- ponte para as trilhas de habilidade (js/skills.js) ---------- */
  async function skillSave(itemId, trackId, score, pass, data) {
    const old = P.skill[itemId] || { att: 0, best: 0, done: false };
    P.skill[itemId] = { done: old.done || pass, best: Math.max(old.best, score), last: score, att: old.att + 1 };
    try { window.SKUI?.refreshGalaxy?.(itemId); } catch (e) { /* somente apresentação */ }
    if (mode === 'user') {
      const { error } = await sb.rpc('save_skill_result', { p_item: itemId, p_track: trackId, p_score: Math.round(score * 1000) / 1000, p_pass: !!pass, p_data: data || {} });
      if (error) setSync('err', 'Não consegui salvar a atividade no banco'); else setSync('db', 'Conectado: ' + displayName());
      try { if (!error && window.RECALL) window.RECALL.log(trackId, itemId, score, null, { pass: !!pass }); } catch (e) { /* o registro nunca atrapalha a atividade */ }
    } else saveGuest();
    renderSide();
  }
  async function srsSave(word, card) {
    P.srs[word] = card;
    if (mode === 'user') {
      const { error } = await sb.from('srs_cards').upsert({ user_id: user.id, word, box: card.box, due: card.due, reps: card.reps, lapses: card.lapses, updated_at: new Date().toISOString() });
      if (error) setSync('err', 'Não consegui salvar o cartão no banco');
    } else saveGuest();
  }
  async function skillRec(itemId, blob, score, text) {
    if (mode === 'user') {
      await saveCloudRecording(blob, {
        item_id: itemId, stt_score: score == null ? null : Math.round(score * 1000) / 1000,
        transcript: text ? text.slice(0, 500) : null,
      });
      return 'banco';
    }
    const { type: mime } = window.EAAudio.describe(blob, 2 * 1024 * 1024);
    const id = 'g' + Date.now().toString(36);
    if (!(await idbPut(id, blob))) throw new Error('storage');
    P.recs.unshift({ id, item: itemId, ts: Date.now(), size: blob.size, mime, local: true, score }); saveGuest(); return 'local';
  }
  const onbKey = () => 'eaub-onb-' + (user ? user.id : 'guest');
  function onbSeen() { try { return localStorage.getItem(onbKey()) === '1' || (mode === 'user' && ACCT.contactDone && !!P.prefs.placed); } catch (e) { return false; } }
  function skipOnb() { try { localStorage.setItem(onbKey(), '1'); } catch (e) { /* ok */ } }
  function saveOnb(o) { skipOnb(); P.prefs.onb = o; if (mode === 'user') { persistPrefs(); } else saveGuest(); renderSide(); }
  function setPlaced(L) { P.prefs.placed = L; const o = P.prefs.onb; if (o) { o.level = L; o.plan = window.JRN.replan(o); } if (mode === 'user') persistPrefs(); else saveGuest(); renderSide(); }
  /* tradução: Edge Function `translate` (a chave do modelo fica só nos Secrets do Supabase) */
  const MAX_TR = 2000;
  async function translateRemote(text, targetLang) {
    if (!sb) return { error: 'O site ainda não está conectado ao banco.' };
    if (mode !== 'user') return { error: 'Entre com sua conta para usar a tradução.', code: 'login' };
    const t = String(text || '').trim();
    if (!t) return { error: 'Escreva um texto para traduzir.' };
    if (t.length > MAX_TR) return { error: 'O texto tem ' + t.length + ' caracteres. O limite é ' + MAX_TR + ' por tradução. Divida em partes menores.', code: 'long' };
    try {
      const { data, error } = await sb.functions.invoke('translate', { body: { text: t, targetLang: targetLang || 'en' } });
      if (error) {
        const st = error.context && error.context.status;
        if (st === 401 || st === 403) return { error: 'Sua sessão expirou. Entre de novo e tente outra vez.', code: 'login' };
        if (st === 429) return { error: 'Muitas traduções em pouco tempo. Espere um minuto e tente de novo.' };
        if (st === 413) return { error: 'O texto é grande demais. Divida em partes menores.', code: 'long' };
        if (error.name === 'FunctionsFetchError') return { error: 'Sem conexão com o serviço de tradução. Verifique sua internet e tente de novo.', code: 'net' };
        let msg = ''; try { const j = await error.context.json(); msg = j && j.error ? String(j.error).slice(0, 160) : ''; } catch (x) { /* ok */ }
        return { error: 'Não foi possível traduzir agora.' + (msg ? ' Motivo: ' + msg : ' Tente de novo em instantes.') };
      }
      if (data && data.error) return { error: String(data.error).slice(0, 200) };
      if (!data || typeof data.translation !== 'string' || !data.translation.trim()) return { error: 'O serviço de tradução respondeu vazio. Isso costuma ser problema na chave ou na cota do Gemini, no painel do Supabase.' };
      return { translation: data.translation.trim() };
    } catch (e) { return { error: 'Sem conexão com o serviço de tradução. Verifique sua internet e tente de novo.', code: 'net' }; }
  }
  window.EAUB = {
    itemOpen,
    skipOnb,
    stopSpeech,
    translate: translateRemote, MAX_TR, acct: ACCT, levelAccess, ptLine, signIn: openLogin, signInEmail, openLogin, rpc: (n, a) => sb.rpc(n, a), from: t => sb.from(t), storage: () => sb.storage, markContact: () => { ACCT.contactDone = true; }, renderSide, LV_ORDER, uid: () => (user ? user.id : null),
    content: () => DATA, overall, saveOnb, setPlaced, speakLang: (t, lang, rate, hooks) => speak(t, { lang }, rate || P.prefs.speed, hooks),
    el, $, norm, align, lev: window.EA.lev, ACC, speak: (t, rate, hooks) => speak(t, accentObj(), rate || P.prefs.speed, hooks), accent: accentObj,
    data: () => SKD, P: () => P, mode: () => mode, SR, skillSave, srsSave, skillRec, showView, renderSide, openSentenceTrack, nextTrackToDo, displayName, nextSentence: () => { const t = firstOpenAny(); if (t) { userActed = true; showView('study'); loadSentence(t.id, true); } return !!t; }, levelDone: () => overall().sd + '/' + overall().st, setAccent: k => { P.prefs.accent = k; persistPrefs(); },
    invoke: (name, body) => sb.functions.invoke(name, { body }),
    allWords: () => { const m = new Set(); ALL.forEach(s => s.w.forEach(w => m.add(w))); return m; }
  };
  document.querySelectorAll('[data-en]').forEach(n => bi(n, n.dataset.en, n.textContent.trim().replace(/^[^\p{L}]+/u, '')));
  boot();
})();
