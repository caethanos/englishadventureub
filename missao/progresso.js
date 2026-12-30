/* Trilha da missão no site: usa o login que o aluno já tem e guarda o progresso na tabela mission_progress. */
(async () => {
  const KEY = 'trilha-missao-v1', $ = id => document.getElementById(id), box = $('conta');
  const say = (text, label, act) => {
    box.replaceChildren(text);
    if (!label) return;
    const b = document.createElement(typeof act === 'string' ? 'a' : 'button');
    b.textContent = label; b.className = 'b p'; b.style.marginLeft = '10px';
    if (typeof act === 'string') b.href = act; else b.onclick = act;
    box.append(b);
  };
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const keep = st => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sem armazenamento */ } };
  const show = (nome, st) => { $('trilha').hidden = false; missao(nome, st); };
  const C = window.APP_CONFIG;
  if (!window.supabase) return say('A página não carregou por completo.', 'Tentar de novo', () => location.reload());
  const db = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  say('Abrindo sua trilha…');
  const { data: { session } } = await db.auth.getSession();
  if (!session) return say('Entre com a sua conta para abrir a sua trilha.', 'Entrar', () => {
    try { localStorage.setItem('voltar-missao', Date.now()); } catch { /* volta manual */ }
    location.href = '/';
  });
  const uid = session.user.id;

  const role = await db.rpc('is_instructor');
  if (role.data === true) { show('Maria'); say('Você está como instrutor. O que fizer aqui não é gravado.'); return panel(); }

  /* Outro aluno usou este aparelho: guarda o que é dele à parte e não mistura. */
  let mine = local();
  if (mine?.uid && mine.uid !== uid) { try { localStorage.setItem(KEY + '-' + mine.uid, JSON.stringify(mine)); } catch { /* sem espaço */ } mine = null; }

  /* Junta o que está no aparelho com o que está no banco: nenhum dia feito nem texto se perde. */
  const join = (novo, velho) => {
    const all = (a = [], b = []) => [...new Set([...a, ...b])], r = { ...velho, ...novo, done: all(velho.done, novo.done), short: all(velho.short, novo.short) };
    for (const k of ['text', 'when', 'worst', 'ear', 'blocks']) r[k] = { ...velho[k], ...novo[k] };
    for (const k in velho.text) if (!r.text[k]) r.text[k] = velho.text[k];
    for (const k in velho.ear) if (velho.ear[k].length > (novo.ear?.[k]?.length || 0)) r.ear[k] = velho.ear[k];
    for (const k in velho.blocks) r.blocks[k] = all(velho.blocks[k], novo.blocks?.[k]);
    return r;
  };
  const read = () => db.from('mission_progress').select('state').eq('student_id', uid).maybeSingle();
  const [row, card] = await Promise.all([read(), db.from('personal_track_enrollments').select('student_label').eq('student_id', uid).eq('active', true).limit(1)]);
  const nome = (card.data?.[0]?.student_label || mine?.nome || 'Maria').replace(/^(irmã|irma|ir\.|sister)\s+/i, '').split(' ')[0];

  let ready = !row.error, busy = false, dirty = false, timer, now = null;
  const saved = row.data?.state;
  const st = saved ? (mine?.at > saved.at ? join(mine, saved) : saved) : mine || {};
  st.uid = uid; st.nome = nome;
  keep(st);

  async function send() {
    clearTimeout(timer);
    if (busy || !dirty) return;
    busy = true;
    if (!ready) {
      /* Nunca grava por cima sem antes saber o que já está no banco. */
      const r = await read();
      if (r.error) { busy = false; return fail(); }
      if (r.data) { const s = r.data.state; keep(s.at > now.at ? join(s, now) : join(now, s)); return location.reload(); }
      ready = true;
    }
    dirty = false;
    const r = await db.from('mission_progress').upsert({ student_id: uid, state: now }, { onConflict: 'student_id' });
    busy = false;
    if (r.error) { dirty = true; return fail(); }
    if (dirty) return send();
    say('Progresso salvo. Seu instrutor vê os dias feitos, os acertos e o que você escreve.');
  }
  const fail = () => say('Ainda não foi salvo na sua conta. Está guardado neste aparelho.', 'Salvar agora', send);
  window.aoSalvar = s => { now = structuredClone(s); dirty = true; clearTimeout(timer); timer = setTimeout(send, 1200); };
  addEventListener('online', send);
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(); });

  show(nome, st);
  if (row.error) { now = structuredClone(st); dirty = !!st.at; fail(); }
  else {
    say('Seu instrutor vê os dias feitos, os acertos e o que você escreve.');
    if (st.at && (!saved || st.at > saved.at)) { now = structuredClone(st); dirty = true; send(); }
  }

  async function panel() {
    const out = $('alunos'), add = (p, tag, text) => { const e = document.createElement(tag); e.textContent = text; p.append(e); return e; };
    out.hidden = false;
    const [rows, cards] = await Promise.all([db.from('mission_progress').select('student_id,state,updated_at').order('updated_at', { ascending: false }), db.from('personal_track_enrollments').select('student_id,student_label')]);
    add(out, 'h2', 'Progresso dos alunos');
    if (rows.error) return add(out, 'p', 'Não consegui ler o progresso. Recarregue a página.');
    if (!rows.data.length) return add(out, 'p', 'Nenhum aluno começou ainda.');
    for (const r of rows.data) {
      const s = r.state, d = document.createElement('details'), name = cards.data?.find(c => c.student_id === r.student_id)?.student_label || 'Aluno';
      out.append(d);
      add(d, 'summary', name + ' · ' + (s.done || []).length + ' de 20 dias · salvo em ' + new Date(r.updated_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
      add(d, 'p', 'Dias curtos: ' + (s.short || []).length);
      for (const w of [0, 1, 2, 3]) {
        const ear = s.ear?.[w] || [], text = s.text || {}, own = Object.keys(text).filter(k => k.startsWith('w' + w) && text[k]).sort();
        if (!ear.length && !own.length && !text['my' + w] && !text['note' + w]) continue;
        add(d, 'h4', 'Semana ' + (w + 1));
        if (ear.length) add(d, 'p', 'Ouvido, acertos em 10: ' + ear.join(', ') + (s.worst?.[w] ? '. Par mais difícil: ' + s.worst[w] : ''));
        if (own.length) { const u = add(d, 'ul', ''); own.forEach(k => add(u, 'li', text[k])); }
        if (text['my' + w]) add(d, 'p', 'Versão dela: ' + text['my' + w]);
        if (text['note' + w]) add(d, 'p', 'Depois da conversa: ' + text['note' + w]);
      }
    }
  }
})();
