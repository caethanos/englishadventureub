/* Conta do aluno: contato, tour dos primeiros acessos e painel do professor. */
(function () {
  'use strict';
  const A = () => window.EAUB, el = (...a) => A().el(...a);
  const CAL = 'https://cal.com/lockinaprendaingles/small-talking';
  const pad = n => String(n).padStart(2, '0');
  const fdate = d => { if (!d) return '—'; const x = new Date(d); return isNaN(x) ? '—' : pad(x.getDate()) + '/' + pad(x.getMonth() + 1) + '/' + x.getFullYear(); };
  const pt = t => el('small', { class: 'pt', text: t });

  /* ---------- contato (e-mail, telefone, profissão) ---------- */
  function contactForm(root, onSaved) {
    const user = (A().P && A().uid && A().uid()) ? true : false;
    const box = el('div', { class: 'card contact' });
    if (!user) { box.append(el('b', { text: 'Entre com o Google para o instrutor poder falar com você.', en: 'Sign in with Google so your instructor can reach you.' })); root.append(box); return box; }
    const email = el('input', { type: 'email', id: 'ct-email', autocomplete: 'email', placeholder: 'name@email.com', required: '' });
    const phone = el('input', { type: 'tel', id: 'ct-phone', autocomplete: 'tel', placeholder: '+55 11 90000-0000', required: '' });
    const job = el('input', { type: 'text', id: 'ct-job', autocomplete: 'organization-title', placeholder: 'Ex.: nurse, student, engineer', required: '' });
    const mk = el('input', { type: 'checkbox', id: 'ct-mk' });
    const msg = el('p', { class: 'note', 'aria-live': 'polite' }), btn = el('button', { class: 'primary', type: 'button' }, 'Save my contact', pt('Salvar meu contato'));
    box.append(el('b', { text: '📇 Seu contato', en: '📇 Your contact details' }),
      el('p', { class: 'mini', text: 'Seu instrutor usa estes dados para falar com você sobre as aulas.', en: 'Your instructor uses these details to contact you about your lessons.' }),
      el('div', { class: 'ct-grid' },
        el('label', { for: 'ct-email' }, 'Email', pt('E-mail'), email), el('label', { for: 'ct-phone' }, 'Phone / WhatsApp', pt('Telefone / WhatsApp'), phone), el('label', { for: 'ct-job' }, 'Profession', pt('Profissão'), job)),
      el('label', { class: 'cando', for: 'ct-mk' }, mk, ' ', el('span', null, 'I agree to receive news, tips and offers by email.', pt('Aceito receber novidades, dicas e ofertas por e-mail. Posso sair da lista quando quiser.'))),
      el('p', { class: 'mini', text: 'Seus dados ficam guardados com segurança, só o instrutor acessa, e não são vendidos. A caixa acima é opcional e entra você na lista de e-mails.', en: 'Your data is stored securely, only your instructor can see it, and it is never sold. The box above is optional and adds you to the email list.' }), msg, el('div', { class: 'actions' }, btn));
    btn.onclick = async () => {
      const e = email.value.trim(), p = phone.value.trim(), j = job.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { msg.className = 'note warn'; msg.textContent = 'Digite um e-mail válido. / Enter a valid email.'; email.focus(); return; }
      if (p.replace(/\D/g, '').length < 8) { msg.className = 'note warn'; msg.textContent = 'Digite um telefone com DDD. / Enter a phone number.'; phone.focus(); return; }
      if (j.length < 2) { msg.className = 'note warn'; msg.textContent = 'Digite sua profissão. / Enter your profession.'; job.focus(); return; }
      btn.disabled = true; msg.className = 'note'; msg.textContent = 'Saving… / Salvando…';
      const { error } = await A().rpc('save_contact', { p_email: e, p_phone: p, p_profession: j, p_marketing: mk.checked });
      if (error) { btn.disabled = false; msg.className = 'note warn'; msg.textContent = 'Não foi possível salvar agora. Tente de novo. / Could not save. Try again.'; return; }
      A().markContact(); msg.textContent = 'Saved! / Salvo!'; if (onSaved) onSaved();
    };
    root.append(box); return box;
  }

  /* ---------- passo a passo dos 5 primeiros acessos ---------- */
  const TOUR = [
    ['Welcome! Start with your plan', 'Bem-vindo! Comece pelo seu plano', 'Answer the 3 questions and open the track marked ⭐. It was chosen for you.', 'Responda as 3 perguntas e abra a trilha marcada com ⭐. Ela foi escolhida para você.'],
    ['How to study a sentence', 'Como estudar uma frase', 'Press play, listen, type what you hear and press Check. You need 90% to finish a sentence. Tap a flag to hear another accent.', 'Toque em ouvir, escreva o que escutou e verifique. Precisa de 90% para concluir. Toque numa bandeira para ouvir outro sotaque.'],
    ['Skill tracks and flashcards', 'Trilhas de habilidade e flashcards', 'On Home, pick Vocabulary, Listening, Writing or Speaking. In flashcards, choose the meaning first, then see the answer.', 'Na tela inicial, escolha Vocabulário, Escuta, Escrita ou Fala. Nos flashcards, escolha o significado antes de ver a resposta.'],
    ['Roleplay, Talk to Me! and recordings', 'Roleplay, Fala Comigo! e gravações', 'In Roleplay you write, translate, listen, type and speak. “Talk to Me!” has 12 calls and is required to finish the course.', 'No Roleplay você escreve, traduz, ouve, digita e fala. “Fala Comigo!” tem 12 ligações e é obrigatória para concluir o curso.'],
    ['Level challenge and your instructor', 'Desafio de nível e seu instrutor', 'Finding it easy? Take the level challenge. Book your 15-minute chat with Lorekeeper to get feedback.', 'Está achando fácil? Aceite o desafio de nível. Agende sua conversa de 15 minutos com o Lorekeeper para receber feedback.']
  ];
  function tour(root) {
    const a = A().acct, n = a.visits;
    if (!n || n > 5) return;
    let off = false; try { off = localStorage.getItem('eaub-tour-' + n) === '1'; } catch (e) { /* ok */ }
    if (off) return;
    const T = TOUR[n - 1], dots = el('div', { class: 'tdots', 'aria-label': 'Access ' + n + ' of 5' }, TOUR.map((_, i) => el('i', { class: i < n ? 'on' : '' })));
    const card = el('div', { class: 'card tourcard', role: 'region', 'aria-label': 'Quick guide' },
      el('b', { text: '🧭 Quick guide · step ' + n + ' of 5' }), el('h3', { class: 'sk-h3', text: T[1], en: T[0] }), el('p', { text: T[3], en: T[2] }), dots,
      el('div', { class: 'actions' }, el('button', { class: 'ghost small', type: 'button', onclick: () => { try { localStorage.setItem('eaub-tour-' + n, '1'); } catch (e) { /* ok */ } card.remove(); } }, 'Got it', pt('Entendi')), n === 5 ? el('a', { class: 'bigbtn', href: CAL, target: '_blank', rel: 'noopener' }, 'Book a chat', pt('Agendar conversa')) : null));
    root.prepend(card);
  }

  /* ---------- painel do professor ---------- */
  const csv = (rows, cols) => '﻿' + [cols.map(c => c[1]).join(';')].concat(rows.map(r => cols.map(c => '"' + String(r[c[0]] == null ? '' : r[c[0]]).replace(/"/g, '""') + '"').join(';'))).join('\n');
  const download = (name, text) => { const u = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  function privateMedia(bucket, path, tag, label, ttl) {
    const host = el('span');
    const msg = el('span', { class: 'mini', 'aria-live': 'polite' });
    let player;
    const button = el('button', { class: 'ghost small', type: 'button', text: label, onclick: async () => {
      button.disabled = true;
      msg.textContent = 'Carregando…';
      try {
        const { data, error } = await A().storage().from(bucket).createSignedUrl(path, ttl);
        if (error || !data?.signedUrl) throw error || new Error('missing_url');
        player?.remove();
        player = el(tag, { controls: '', class: tag === 'video' ? 'cam' : '', playsinline: '' });
        player.addEventListener('error', () => {
          window.EAAudio.log('playback', { code: 'media_error' });
          msg.textContent = 'Não foi possível reproduzir. Atualize o link para tentar novamente.';
        });
        player.src = data.signedUrl;
        host.append(player);
        button.textContent = 'Atualizar link';
        msg.textContent = '';
      } catch (error) {
        window.EAAudio.log('sign', error);
        msg.textContent = 'Arquivo indisponível. Tente novamente.';
      } finally { button.disabled = false; }
    } });
    host.append(button, msg);
    return host;
  }
  async function subsBlock(host, rows, onSaved) {
    if (!rows.length) { host.append(el('p', { class: 'mini', text: 'Nenhum envio ainda.' })); return; }
    rows.forEach(s => {
      const c = el('div', { class: 'card subcard' });
      const ttl = s.item_id.startsWith('trilha-escrita-') ? 'Minha Trilha · Escrita' :
        s.item_id.startsWith('trilha-fala-') ? 'Minha Trilha · Fala' :
          window.SKUI ? window.SKUI.title(s.item_id) : s.item_id;
      c.append(el('b', { text: (s.student ? s.student + ' · ' : '') + ttl }), el('span', { class: 'chip2 ' + (s.status === 'reviewed' ? 'done' : 'next'), text: s.status === 'reviewed' ? 'Avaliado' : 'Para avaliar' }), (s.status === 'sent' && /^s-fix-/.test(s.item_id) ? (() => { const h = Math.round(48 - (Date.now() - new Date(s.updated_at).getTime()) / 36e5); return el('span', { class: 'chip2 ' + (h < 0 ? '' : 'next'), text: h < 0 ? ' atrasado ' + (-h) + ' h' : ' vence em ' + h + ' h' }); })() : ''), el('span', { class: 'mini', text: ' ' + fdate(s.updated_at) + (s.stt_score != null ? ' · pronúncia ' + Math.round(s.stt_score * 100) + '%' : '') }));
      if (s.draft) c.append(el('p', { class: 'mini', text: 'Texto do aluno' }), el('p', { class: 'sk-read', text: s.draft }));
      if (s.improved) c.append(el('p', { class: 'mini', text: 'Versão melhorada que ele falou' }), el('p', { class: 'sk-read', text: s.improved }));
      const media = el('div', { class: 'actions' });
      if (s.audio_path) media.append(privateMedia('submissions', s.audio_path, 'audio', '▶ Ouvir áudio', 900));
      if (s.video_path) media.append(privateMedia('submissions', s.video_path, 'video', '🎥 Ver vídeo', 900));
      c.append(media);
      const ta = el('textarea', { rows: 3, 'aria-label': 'Feedback', placeholder: 'Escreva o feedback para o aluno (pronúncia, vocabulário, o que treinar)…' }); ta.value = s.feedback || '';
      const msg = el('span', { class: 'mini' }), b = el('button', { class: 'primary small', type: 'button', onclick: async () => { b.disabled = true; const r = await A().rpc('teacher_feedback', { p_id: s.id, p_text: ta.value }); b.disabled = false; if (r.error) { msg.textContent = 'Erro ao salvar.'; return; } s.status = 'reviewed'; s.feedback = ta.value; msg.textContent = 'Feedback enviado ✓'; if (onSaved) onSaved(); } }, 'Enviar feedback');
      c.append(ta, el('div', { class: 'actions' }, b, msg)); host.append(c);
    });
  }
  async function teacher(root) {
    root.textContent = '';
    root.append(el('h1', { class: 'hello', text: '👩‍🏫 Painel do professor', en: '👩‍🏫 Teacher panel' }), el('p', { class: 'mini', text: 'Carregando alunos…' }));
    const { data, error } = await A().rpc('teacher_students');
    root.textContent = '';
    root.append(el('h1', { class: 'hello', text: '👩‍🏫 Painel do professor', en: '👩‍🏫 Teacher panel' }));
    if (error) { root.append(el('p', { class: 'note warn', text: 'Sem acesso ao painel. Seu e-mail precisa estar na lista de instrutores.', en: 'No access to the panel. Your email must be on the instructors list.' })); return; }
    const tracks = el('div');
    root.append(tracks);
    const refreshTracks = () => {
      tracks.replaceChildren();
      return window.PERSONAL_TRACK?.teacherList(tracks);
    };
    refreshTracks();
    const rows = data || [], now = Date.now(), wk = rows.filter(r => r.last_attempt && now - new Date(r.last_attempt).getTime() < 7 * 864e5).length, req = rows.filter(r => r.premium === 'requested').length, idle = rows.filter(r => !r.last_attempt || now - new Date(r.last_attempt).getTime() > 14 * 864e5).length;
    const stat = (n, en, p) => el('div', { class: 'tstat' }, el('b', { text: String(n) }), el('span', null, en, pt(p)));
    root.append(el('div', { class: 'tstats' }, stat(rows.length, 'Students', 'Alunos'), stat(wk, 'Active in 7 days', 'Ativos em 7 dias'), stat(idle, 'Inactive 14+ days', 'Parados há 14+ dias'), stat(req, 'Premium requests', 'Pedidos de premium')));
    const queue = el('div', { class: 'subs' });
    root.append(el('div', { class: 'subs' }, el('h2', { class: 'sk-h', text: '📬 Envios dos alunos' }), queue));
    const loadQueue = async () => {
      queue.replaceChildren(el('p', { class: 'mini', text: 'Carregando envios…' }));
      try {
        const { data, error } = await A().rpc('teacher_submissions', {});
        if (error) throw error;
        const submissions = data || [];
        const pending = submissions.filter(row => row.status === 'sent');
        const ordered = [...submissions].sort((a, b) =>
          Number(b.status === 'sent') - Number(a.status === 'sent') ||
          (a.status === 'sent' ? new Date(a.updated_at) - new Date(b.updated_at) : new Date(b.updated_at) - new Date(a.updated_at)));
        queue.replaceChildren(el('p', { class: 'mini', text: pending.length + ' para avaliar · ' + submissions.length + ' no total' }));
        subsBlock(queue, ordered.slice(0, 30), loadQueue);
      } catch (error) {
        window.EAAudio.log('teacher_list', error);
        queue.replaceChildren(el('p', { class: 'note warn', text: 'Não foi possível carregar os envios.' }),
          el('button', { class: 'ghost small', type: 'button', text: 'Tentar novamente', onclick: loadQueue }));
      }
    };
    loadQueue();

    // Problemas reportados pelos alunos e erros técnicos dos últimos 7 dias
    try {
      const br = await A().rpc('teacher_bug_reports'), es = await A().rpc('teacher_error_summary');
      const reps = br.data || [], errs = es.data || [], news = reps.filter(x => x.status === 'new').length;
      const box = el('div', { class: 'subs' }, el('h2', { class: 'sk-h', text: '⚠️ Problemas reportados (' + news + ' novos)' }));
      if (!reps.length) box.append(el('p', { class: 'mini', text: 'Nenhum relato até agora.' }));
      reps.slice(0, 20).forEach(r => {
        const st = el('select', { 'aria-label': 'Situação' }, [['new', 'Novo'], ['seen', 'Visto'], ['fixed', 'Resolvido']].map(([v, t]) => el('option', { value: v, text: t })));
        st.value = r.status; st.onchange = () => A().rpc('teacher_set_bug_status', { p_id: r.id, p_status: st.value });
        box.append(el('div', { class: 'srow' }, el('p', { text: r.message }), el('p', { class: 'mini', text: new Date(r.created_at).toLocaleString('pt-BR') + ' · ' + r.student + ' · tela ' + (r.view || '—') + (r.item_ref ? ' · ' + r.item_ref : '') + ' · ' + (r.browser || '') + ' · v' + (r.commit_sha || '?') }), st));
      });
      root.append(box);
      const eb = el('div', { class: 'subs' }, el('h2', { class: 'sk-h', text: '🛠 Erros técnicos (7 dias)' }));
      if (!errs.length) eb.append(el('p', { class: 'mini', text: 'Nenhum erro registrado nos últimos 7 dias.' }));
      errs.slice(0, 15).forEach(x => eb.append(el('p', { class: 'mini', text: x.n + '× ' + x.kind + ' · ' + (x.message || '') + ' · ' + (x.source || '') + ' · v' + (x.commit_sha || '?') + ' · último ' + new Date(x.last_at).toLocaleString('pt-BR') })));
      root.append(eb);
    } catch (e) { /* o painel segue sem essas seções */ }
    const q = el('input', { type: 'search', placeholder: 'Search name or email / Buscar nome ou e-mail', 'aria-label': 'Search' }), flt = el('select', { 'aria-label': 'Filter' }, [['all', 'All students / Todos'], ['requested', 'Premium requested / Pediram premium'], ['idle', 'Inactive / Parados'], ['alex', 'Alex calls pending / Alex pendente']].map(([v, t]) => el('option', { value: v, text: t })));
    const exp = el('button', { class: 'ghost small', type: 'button' }, '⬇ Students CSV', pt('Baixar alunos'));
    const mkt = el('button', { class: 'ghost small', type: 'button' }, '✉ Email list CSV', pt('Baixar lista de e-mails'));
    root.append(el('div', { class: 'actions' }, q, flt, exp, mkt));
    const list = el('div', { class: 'tlist' }), det = el('div', { class: 'tdetail', 'aria-live': 'polite' }); root.append(list, det);
    exp.onclick = () => download('alunos.csv', csv(rows, [['display_name', 'Nome'], ['email', 'Email login'], ['contact_email', 'Email contato'], ['phone', 'Telefone'], ['profession', 'Profissao'], ['level', 'Nivel'], ['premium', 'Premium'], ['visits', 'Acessos'], ['last_attempt', 'Ultima atividade'], ['sentences_done', 'Frases'], ['avg_accuracy', 'Precisao media'], ['skills_done', 'Atividades'], ['alex_done', 'Alex'], ['recordings', 'Gravacoes']]));
    mkt.onclick = async () => { const r = await A().rpc('teacher_marketing'); if (r.error) return; download('lista-emails.csv', csv(r.data || [], [['email', 'Email'], ['name', 'Nome'], ['phone', 'Telefone'], ['profession', 'Profissao'], ['consented_at', 'Consentimento em']])); };
    const PL = { none: ['Free', 'Gratuito'], requested: ['Requested', 'Pediu'], active: ['Premium', 'Ativo'] };
    function paint() {
      const t = q.value.trim().toLowerCase(), f = flt.value; list.textContent = '';
      rows.filter(r => (!t || ((r.display_name || '') + ' ' + (r.email || '')).toLowerCase().includes(t)) && (f === 'all' || (f === 'requested' && r.premium === 'requested') || (f === 'idle' && (!r.last_attempt || now - new Date(r.last_attempt).getTime() > 14 * 864e5)) || (f === 'alex' && Number(r.alex_done) < 12))).forEach(r => {
        list.append(el('button', { class: 'trow', type: 'button', onclick: () => open(r) },
          el('div', { class: 'tname' }, el('b', { text: r.display_name || r.email }), el('span', { class: 'mini', text: ' ' + (r.email || '') })),
          el('div', { class: 'tmeta' }, el('span', { class: 'chip2', text: r.level }), el('span', { class: 'chip2 ' + (r.premium === 'active' ? 'done' : r.premium === 'requested' ? 'next' : ''), text: PL[r.premium][0] }), el('span', { class: 'mini', text: 'Sentences ' + r.sentences_done + ' · Skills ' + r.skills_done + ' · Alex ' + r.alex_done + '/12 · Rec ' + r.recordings + ' · Acc ' + (r.avg_accuracy == null ? '—' : Math.round(r.avg_accuracy * 100) + '%') + ' · Last ' + fdate(r.last_attempt || r.last_visit) }))));
      });
      if (!list.children.length) list.append(el('p', { class: 'mini', text: 'Nenhum aluno encontrado.', en: 'No students found.' }));
    }
    q.oninput = paint; flt.onchange = paint; paint();
    async function open(r) {
      det.textContent = ''; det.append(el('p', { class: 'mini', text: 'Loading…' }));
      const { data: d, error: e } = await A().rpc('teacher_student_detail', { p_user: r.user_id });
      det.textContent = ''; if (e) { det.append(el('p', { class: 'note warn', text: 'Não foi possível abrir este aluno.' })); return; }
      const o = d.onboarding || {};
      const set = async (st, event) => {
        const button = event.currentTarget;
        button.disabled = true;
        const result = await A().rpc('teacher_set_premium', { p_user: r.user_id, p_status: st });
        if (result.error) {
          button.disabled = false;
          det.append(el('p', { class: 'note warn', role: 'status', text: 'Não foi possível atualizar o Premium. Tente novamente.' }));
          return;
        }
        r.premium = st;
        paint();
        await Promise.all([open(r), refreshTracks()]);
      };
      det.append(el('h2', { class: 'sk-h', text: r.display_name || r.email }),
        el('p', { class: 'mini', text: [r.contact_email || r.email, r.phone, r.profession].filter(Boolean).join(' · ') + (r.marketing ? ' · on email list' : '') }),
        el('p', { class: 'mini', text: 'Level ' + r.level + ' · ' + r.visits + ' visits · joined ' + fdate(r.created_at) + (o.months ? ' · goal ' + o.months + ' months' : '') + (o.minutes ? ' · ' + Math.round(o.minutes / 60) + ' h/week' : '') }),
        el('div', { class: 'actions' }, r.premium === 'active' ? el('button', { class: 'ghost small', type: 'button', onclick: event => set('none', event) }, 'Remove premium', pt('Remover premium')) : el('button', { class: 'primary small', type: 'button', onclick: event => set('active', event) }, 'Activate premium', pt('Ativar premium'))));
      if (o.ctx) det.append(el('p', { class: 'mini', text: 'Priorities: ' + Object.keys(o.ctx).filter(k => o.ctx[k] >= 2).join(', ') + '.' }));
      if (d.weak_words.length) det.append(el('p', { class: 'mini', text: 'Words to review: ' + d.weak_words.map(w => w.word + ' (' + w.misses + ')').join(', ') }));
      const sr = await A().rpc('teacher_submissions', { p_user: r.user_id });
      if (sr.error) {
        window.EAAudio.log('teacher_list', sr.error);
        det.append(el('p', { class: 'note warn', text: 'Não foi possível carregar os envios deste aluno.' }),
          el('button', { class: 'ghost small', type: 'button', text: 'Tentar novamente', onclick: () => open(r) }));
      } else if (sr.data?.length) {
        const sh = el('div');
        det.append(el('h3', { class: 'sk-h3', text: 'Envios da Fala Guiada' }), sh);
        subsBlock(sh, sr.data, loadQueue);
      }
      det.append(el('h3', { class: 'sk-h3', text: 'Recent sentence attempts' }), el('ul', { class: 'sk-list' }, d.attempts.slice(0, 10).map(a => el('li', { text: a.sentence_id + ' · ' + Math.round(a.accuracy * 100) + '% · ' + a.accent + ' · ' + fdate(a.created_at) }))));
      det.append(el('h3', { class: 'sk-h3', text: 'Skill activities' }), el('ul', { class: 'sk-list' }, d.skills.slice(0, 15).map(a => el('li', { text: a.item_id + ' · best ' + Math.round(a.best_score * 100) + '% · ' + (a.done ? 'done' : 'in progress') + ' · ' + a.attempts + ' tries' }))));
      if (d.recordings.length) {
        det.append(el('h3', { class: 'sk-h3', text: 'Recordings' }));
        d.recordings.forEach(rc => { const row = el('div', { class: 'trec' }, el('span', { class: 'mini', text: rc.target + ' · ' + (rc.stt_score == null ? 'no score' : Math.round(rc.stt_score * 100) + '%') + ' · ' + fdate(rc.created_at) + (rc.transcript ? ' · “' + rc.transcript.slice(0, 80) + '”' : '') }));
          row.append(privateMedia('recordings', rc.storage_path, 'audio', '▶ Ouvir', 300)); det.append(row); });
      }
      det.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
  window.ACC2 = { contactForm, tour, teacher };
})();
