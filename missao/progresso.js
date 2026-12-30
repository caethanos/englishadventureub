/* Trilha da missão: sessão real, cache por aluno e sincronização otimista. */
(async () => {
  const $ = id => document.getElementById(id), S = window.MissionSync;
  const root=document.documentElement;
  let theme, zoom, storage;
  try { storage=localStorage; theme=storage.getItem('eaub-theme'); zoom=Number(storage.getItem('eaub-zoom')); } catch { /* armazenamento restrito */ }
  root.dataset.theme=theme==='light'||theme==='dark'?theme:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
  if (zoom>=.95 && zoom<=1.6) root.style.fontSize=(16*zoom)+'px';
  const say=(text,label,act)=>{
    const gate=!$('account-gate').hidden, box=$(gate?'gate-message':'conta'), action=$(gate?'gate-action':'account-action');
    if (box.textContent!==text) box.textContent=text;
    action.replaceChildren();
    if (!label) return;
    const b=document.createElement(typeof act==='string'?'a':'button');
    b.textContent=label; b.className='b '+(gate?'p':''); b.type='button';
    if (typeof act==='string') b.href=act; else b.onclick=act;
    action.append(b);
  };
  const enter=()=>{$('account-gate').hidden=true;$('sync-line').hidden=false};
  const show=(nome,state,onSave)=>{$('trilha').hidden=false;missao(nome,state,onSave)};
  const retry=()=>location.reload();
  const C=window.APP_CONFIG;
  if (!window.supabase || !C || !S) return say('A página não carregou por completo.','Tentar de novo',retry);
  const db=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
  let session;
  try {
    const result=await db.auth.getSession();
    if (result.error) throw result.error;
    session=result.data.session;
  } catch { return say('Não foi possível verificar sua conta.','Tentar de novo',retry); }
  if (!session) return say('Entre com sua conta para continuar de onde parou.','Entrar','/?voltar=missao');
  const uid=session.user.id;
  let stopped=false,timer;
  db.auth.onAuthStateChange?.((event,next)=>{
    if (event==='SIGNED_OUT' || (next?.user?.id && next.user.id!==uid)) {
      stopped=true; clearTimeout(timer); $('trilha').hidden=true; $('alunos').hidden=true;
      location.reload();
    }
  });

  const cache=S.load(storage,uid);
  let role;
  try { role=await db.rpc('is_instructor'); } catch { role={error:true}; }
  if (stopped) return;
  if (role.data===true && !role.error) {
    enter(); say('Modo instrutor · a demonstração não salva respostas.');
    $('teacher-guide').hidden=false;
    await panel();
    const preview=document.createElement('button'); preview.className='b'; preview.type='button';
    preview.textContent='Visualizar a trilha como aluno';
    preview.onclick=()=>{show('Maria',S.blank());preview.hidden=true;$('trilha').scrollIntoView()};
    $('alunos').append(preview);
    return;
  }
  // Em caso de indisponibilidade, só abrir offline uma conta que já tem cache próprio.
  if (role.error && !cache) return say('Não foi possível abrir sua trilha agora.','Tentar de novo',retry);

  const read=()=>db.from('mission_progress').select('state,updated_at').eq('student_id',uid).maybeSingle();
  const attempt=async fn=>{try{return await fn()}catch(error){return{error}}};
  const [row,card]=await Promise.all([attempt(read),attempt(()=>db.from('personal_track_enrollments').select('student_label').eq('student_id',uid).eq('active',true).limit(1))]);
  if (stopped) return;
  const name=String(card.data?.[0]?.student_label || session.user.user_metadata?.full_name || session.user.user_metadata?.name || cache?.name || cache?.legacy?.nome || '').replace(/^(irmã|irma|ir\.|sister)\s+/i,'').trim().split(' ')[0];
  const remote=row.data?.state || {};
  let base=S.clean(cache?.base), current=S.clean(cache?.state || cache?.legacy), flight=cache?.flight || null;
  let legacy=cache?.legacy || null, legacyKey=cache?.legacyKey || null;
  const acknowledged=(state,id)=>Array.isArray(state?._syncOps)&&state._syncOps.includes(id);
  if (!row.error) {
    if (flight && acknowledged(remote,flight.id)) { base=S.clean(flight.view || flight.sent); legacy=null; }
    if (legacy) {
      current=S.merge(legacy,current,S.legacyMerge(legacy,remote));
      base=S.clean(remote); legacy=null;
    } else {
      current=S.merge(base,current,remote); base=S.clean(remote);
    }
    flight=null;
  }
  let busy=false, localOK=false;
  const persist=()=>{localOK=S.keep(storage,uid,{base,state:current,flight,legacy,legacyKey,name});return localOK};
  const dirty=()=>!!legacy || !!flight || !S.eq(base,current);
  const fail=()=>dirty()?say(localOK?'Guardado neste aparelho · aguardando sincronização.':'Ainda não salvo. Mantenha esta página aberta.','Salvar agora',send):say('Não foi possível consultar o progresso da conta.','Tentar de novo',retry);
  const saved=()=>say('Progresso salvo na conta.');
  const opId=()=>crypto.randomUUID();

  // Ler antes de escrever e só atualizar a versão lida. Se outro aparelho
  // editou a linha nesse intervalo, reler e combinar as mudanças novamente.
  async function send(){
    clearTimeout(timer);
    if (busy||stopped||!dirty()) return;
    busy=true;
    say('Salvando progresso…');
    try {
      for(let n=0;n<3&&!stopped;n++){
        const r=await read();
        if(r.error) throw r.error;
        if(stopped) return;
        const other=r.data?.state||{};
        if(!flight){
          const view=S.copy(current);
          flight=legacy
            ?{id:opId(),sent:S.merge(legacy,view,S.legacyMerge(legacy,other)),base:S.clean(other),view}
            :{id:opId(),sent:view,base:S.copy(base)};
        }
        persist();
        if(acknowledged(other,flight.id)){
          base=S.clean(flight.view || flight.sent);flight=null;legacy=null;persist();
          if(!dirty()){saved();return;}
          continue;
        }
        const state=S.merge(flight.base,flight.sent,other);
        state.at=Date.now();
        state._syncOps=[...(Array.isArray(other._syncOps)?other._syncOps:[]).slice(-39),flight.id];
        const q=db.from('mission_progress');
        const result=r.data
          ?await q.update({state}).eq('student_id',uid).eq('updated_at',r.data.updated_at).select('updated_at').maybeSingle()
          :await q.insert({student_id:uid,state}).select('updated_at').maybeSingle();
        if(result.error && result.error.code!=='23505') throw result.error;
        if(!result.data) continue; // concorrência: não sobrescrever
        base=S.clean(flight.view || flight.sent);flight=null;legacy=null;persist();
        if(!dirty()){saved();return;}
      }
      if(!stopped){persist();fail();}
    } catch { if(!stopped){persist();fail();} }
    finally { busy=false; }
  }
  function change(state){
    if(stopped)return;
    current=S.clean(state);persist();
    if(!busy)say(localOK?'Guardado neste aparelho · sincronizando…':'Salvando progresso…');
    clearTimeout(timer);timer=setTimeout(send,700);
  }
  addEventListener('online',send);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});
  persist();enter();show(name||'estudante',current,change);
  if(row.error)fail();
  else if(dirty())send();
  else saved();
  const note=document.createElement('p');note.className='m';note.textContent='Seu instrutor pode acompanhar os dias feitos, os acertos e suas respostas.';
  $('trilha').querySelector('footer').prepend(note);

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
