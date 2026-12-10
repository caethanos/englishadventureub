/* Private, invitation-only learning pilot. */
(function () {
'use strict';
const lessons = {
  ride:{title:'Confirmar o destino da corrida',goal:'Mostrar o endereço e pedir confirmação.',phrases:[['Are you my driver?','Você é meu motorista?'],['Is this the right address?','Este é o endereço certo?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hi. Are you my driver?','Yes. Can you show me the address?','Sure. Is this the right address?','Yes, it is.'],listen:'O motorista pede para ver o endereço ou pede o nome da passageira?',answer:'Pede para ver o endereço.',write:'Escreva duas falas para confirmar o endereço de uma corrida fictícia.',speak:'Faça o papel da passageira. Cumprimente e confirme o endereço.',twist:'Diga que existem duas ruas com nomes parecidos. Peça que ela confirme o endereço.'},
  house:{title:'Apresentar-me na comunidade',goal:'Apresentar-se e confirmar o horário de uma atividade da casa.',phrases:[['Hello. I’m Sister Ana.','Olá. Sou a irmã Ana.'],['It’s my first day here.','É meu primeiro dia aqui.'],['What time do we meet?','A que horas nos encontramos?']],dialogue:['Hello. I’m Sister Ana. It’s my first day here.','Welcome, Sister Ana.','Thank you. What time do we meet?','We meet at seven.'],listen:'Elas se encontram às sete ou às oito?',answer:'Às sete.',write:'Escreva uma apresentação de duas frases e uma pergunta sobre o horário.',speak:'Apresente-se e pergunte o horário sem consultar o caderno.',twist:'Troque o horário para oito horas e peça que ela confirme.'},
  ward:{title:'Apresentar-me no plantão',goal:'Dizer que é enfermeira, pedir uma direção e saber pedir repetição.',phrases:[['Hello. I’m a nurse.','Olá. Sou enfermeira.'],['Where is the ward?','Onde fica a enfermaria?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hello. I’m Ana. I’m a nurse.','Hi, Ana. Welcome.','Thank you. Where is the ward?','It’s over there, on the left.','Could you say that again, please?','On the left.'],listen:'A enfermaria fica à esquerda ou à direita?',answer:'À esquerda.',write:'Escreva duas frases para se apresentar à equipe e pedir uma direção.',speak:'Primeira rodada: apresente-se à equipe e pergunte onde fica a enfermaria. Segunda rodada: apresente-se a um paciente fictício e peça repetição.',twist:'Mude a direção para a direita. Depois faça o papel de um paciente que dá o nome rapidamente.'},
  review:{title:'Revisar e simular',goal:'Usar as frases da semana sem depender do roteiro.',phrases:[['Is this the right address?','Este é o endereço certo?'],['What time do we meet?','A que horas nos encontramos?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hello. It’s my first day here.','Welcome. We meet at eight.','Could you say that again, please?','At eight.'],listen:'Que horário foi informado?',answer:'Oito horas.',write:'Anote uma frase que você já lembra e uma que ainda precisa revisar. Digite a segunda e use outro exemplo.',speak:'Fale por até 30 segundos. Apresente-se, faça uma pergunta e peça que repitam.',twist:'Escolha um dos cenários da semana e troque um detalhe sem mostrar o roteiro.'},
  time:{title:'Confirmar um horário',goal:'Confirmar um horário quando duas opções parecem parecidas.',phrases:[['Sorry, did you say two or three?','Desculpe, você disse duas ou três?'],['So, at three?','Então, às três?'],['Thank you. I’ll be there.','Obrigada. Estarei lá.']],dialogue:['Can you come back at three?','Sorry, did you say two or three?','Three.','Thank you. I’ll be there.'],listen:'Qual foi o horário confirmado?',answer:'Três horas.',write:'Escreva uma pergunta para distinguir dois horários e uma frase confirmando um deles.',speak:'Pratique confirmar duas ou três horas. Depois use cinco ou seis.',twist:'Diga primeiro um horário e depois corrija. Observe se ela confirma o novo horário.'},
  shop:{title:'Confirmar o preço de uma compra',goal:'Perguntar o preço e confirmar o valor antes de comprar.',phrases:[['How much is this?','Quanto custa isto?'],['Did you say fifty?','Você disse cinquenta?'],['Thank you.','Obrigada.']],dialogue:['Hello. How much is this?','Fifty.','Did you say fifty?','Yes, fifty.'],listen:'Que valor foi confirmado?',answer:'Cinquenta.',write:'Escreva uma pergunta sobre o preço e uma para confirmar o valor.',speak:'Faça o papel da cliente. Pergunte o preço e peça confirmação.',twist:'Troque cinquenta por quinze.'},
  help:{title:'Pedir ajuda ou repetição',goal:'Pedir esclarecimento quando você não entender uma fala.',phrases:[['Can you help me, please?','Você pode me ajudar, por favor?'],['Could you say that again, please?','Poderia repetir, por favor?'],['More slowly, please.','Mais devagar, por favor.']],dialogue:['Hi. Can you help me, please?','Sure. What do you need?','Could you say that again, please?','Of course.'],listen:'A pessoa aceitou ajudar?',answer:'Sim.',write:'Escolha duas formas de pedir ajuda e anote quando usaria cada uma.',speak:'Peça ajuda e, se não entender a resposta simulada, peça que repitam mais devagar.',twist:'Faça a primeira pergunta em ritmo normal e repita mais devagar quando solicitado.'}
};
const steps = [['Recall',4],['Vocabulário',6],['Escuta',6],['Escrita',6],['Fala',8]];
const fallbackSessions = ['ride','house','ward','review'];
const sessionsFor = row => row.session_keys || fallbackSessions;
const topics={time:'Confirmar um horário',shop:'Confirmar o preço',ride:'Confirmar um endereço ou destino',ward:'Pedir uma direção no plantão',house:'Apresentar-me na comunidade',help:'Pedir ajuda ou repetição'};
const rules={time:/hor[aá]rio|(?:^|\s)[àa]s (?:duas|tr[eê]s|sete|oito|\d+)/i,shop:/pre[cç]o|quanto custa|comprar|valor/i,ride:/corrida|motorista|endere[cç]o|destino/i,ward:/enfermaria|setor|plant[aã]o/i,house:/comunidade|convento|morad|apresent/i,help:/repeti|de novo|devagar/i};
const A = () => window.EAUB;
const el = (...args) => A().el(...args);
const key = 'eaub-personal-track-link';
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
let requested = new URLSearchParams(location.search).get('trilha');
if (!idPattern.test(requested || '')) requested = null;
if (requested) {
  try { localStorage.setItem(key, requested); } catch (error) { /* original URL remains usable */ }
}
const link = id => new URL('/?trilha=' + encodeURIComponent(id), location.origin).href;
const button = (label, onclick, primary = false) => el('button', {
  type: 'button', class: primary ? 'primary' : 'ghost', text: label, onclick,
});
const enrollments = () => A().from('personal_track_enrollments')
  .select('id,student_id,instructor_id,student_label,plan_title,session_keys').order('created_at', { ascending: true });

async function onEnter() {
  const tab = document.getElementById('tab-personal');
  const owner = A().uid();
  tab.hidden = true;
  if (!owner) return;
  let pending = requested;
  try { pending ||= localStorage.getItem(key); localStorage.removeItem(key); } catch (error) { /* URL may be enough */ }
  if (idPattern.test(pending || '')) {
    requested = pending;
    A().showView('personal');
  }
  const check = await enrollments().limit(1);
  if (owner === A().uid() && !check.error) tab.hidden = !check.data?.length;
}

function share(row) {
  const output = el('p', { class: 'mini', 'aria-live': 'polite' });
  const url = link(row.id);
  const whatsapp = new URL('https://wa.me/');
  whatsapp.searchParams.set('text', 'Aqui está o link do seu progresso na English Adventure. Entre com a conta que recebeu o convite: ' + url);
  return el('div', { class: 'pt-share' }, el('a', { href: url, text: 'Link individual do progresso' }),
    ...(row.instructor_id === A().uid() ? [el('a', { href: whatsapp.href, target: '_blank', rel: 'noopener', text: 'Compartilhar no WhatsApp' })] : []),
    button('Copiar link', async () => {
      try { await navigator.clipboard.writeText(url); output.textContent = 'Link copiado. Envie à aluna pelo canal combinado.'; }
      catch (error) { output.textContent = 'Use a opção de copiar endereço do link no navegador.'; }
    }), output);
}

function showList(host, rows) {
  if (!rows.length) { host.append(el('p', { text: 'Nenhuma trilha está disponível para esta conta.' })); return; }
  rows.forEach(row => host.append(el('div', { class: 'card pt-record' },
    el('h3', { text: row.student_id === A().uid() ? 'Meu progresso' : row.student_label }),
    el('p', { class: 'mini', text: row.plan_title }),
    el('a', { href: link(row.id), text: 'Abrir ficha' }), share(row))));
}

function inviteForm(onInvite) {
  const status = el('p', { class: 'mini', 'aria-live': 'polite' });
  const name = el('input', { id: 'pt-invite-name', required: '', maxlength: 80 });
  const email = el('input', { id: 'pt-invite-email', type: 'email', required: '', maxlength: 254 });
  const title = el('input', { id: 'pt-invite-title', required: '', maxlength: 80 });
  const fields = fallbackSessions.map((session, index) => {
    const id = 'pt-invite-session-' + index;
    const field = el('select', { id }, Object.entries(lessons).map(([key, lesson]) =>
      el('option', { value: key, text: lesson.title })));
    field.value = session;
    return field;
  });
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Liberar trilha e gerar link' });
  const result = el('div');
  const form = el('form', { class: 'pt-invite-form', onsubmit: async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const selected = fields.map(field => field.value);
    if (new Set(selected).size !== selected.length) {
      status.textContent = 'Escolha quatro sessões diferentes.';
      return;
    }
    submit.disabled = true;
    result.replaceChildren();
    status.textContent = 'Verificando a conta…';
    try {
      const response = await A().rpc('personal_track_invite', {
        p_email: email.value.trim(), p_label: name.value.trim(), p_title: title.value.trim(), p_sessions: selected,
      });
      if (response.error) throw response.error;
      if (!idPattern.test(response.data || '')) throw new Error('unexpected response');
      status.textContent = 'Acesso disponível. Se a trilha já existia, o plano anterior foi preservado.';
      result.append(share({ id: response.data, instructor_id: A().uid() }));
      form.reset();
      fields.forEach((field, index) => { field.value = fallbackSessions[index]; });
      onInvite();
    } catch (error) {
      const messages = {
        student_not_eligible: 'Use o e-mail de uma conta com login confirmado e Premium ativo.',
        existing_assignment: 'A conta já tem uma trilha atribuída ou desativada. A atribuição anterior foi preservada.',
        invalid_invitation: 'Confira o e-mail, o nome, o título e as quatro sessões.',
        instructor_required: 'Esta operação exige uma conta de instrutor.',
      };
      status.textContent = Object.hasOwn(messages, error?.message) ? messages[error.message] : 'Não foi possível liberar a trilha agora. Tente novamente.';
    } finally { submit.disabled = false; }
  } },
    el('label', { for: 'pt-invite-email', text: 'E-mail de acesso do aluno' }), email,
    el('label', { for: 'pt-invite-name', text: 'Nome na ficha' }), name,
    el('label', { for: 'pt-invite-title', text: 'Título da trilha' }), title,
    fields.map((field, index) => el('div', null, el('label', { for: field.id, text: 'Sessão ' + (index + 1) }), field)),
    submit, status, result);
  return el('details', { class: 'card pt-record' }, el('summary', { text: 'Liberar trilha para aluno Premium' }), form);
}

function teacherList(host) {
  const list = el('div');
  const block = el('section', { class: 'subs pt-invite' }, el('h2', { text: 'Trilhas personalizadas' }));
  host.append(block);
  const load = async () => {
    try {
      const response = await enrollments().eq('instructor_id', A().uid());
      if (response.error) throw response.error;
      list.replaceChildren();
      showList(list, response.data);
    } catch (error) {
      list.replaceChildren(el('p', { text: 'Não foi possível carregar suas fichas.' }), button('Tentar novamente', load));
    }
  };
  block.append(inviteForm(load), list);
  return load();
}

async function render(root) {
  root.replaceChildren(el('h1', { class: 'hello', text: 'Minha Trilha' }));
  const view = el('div', { class: 'pt-view' });
  root.append(view);
  if (!A().uid()) {
    view.append(el('p', { text: 'Entre com a conta que recebeu o convite.' }), button('Entrar', A().openLogin, true));
    return;
  }
  view.append(el('p', { text: 'Carregando…' }));
  try {
    const query = enrollments();
    const response = await (requested ? query.eq('id', requested) : query);
    if (response.error) throw response.error;
    if (!requested && response.data.length === 1 && response.data[0].student_id === A().uid()) requested = response.data[0].id;
    const row = requested && response.data.find(item => item.id === requested);
    if (!row) {
      view.replaceChildren();
      if (requested) {
        view.append(el('p', { text: 'Este link não está disponível para a conta conectada.' }),
          button('Ver minhas trilhas', () => {
            requested = null;
            const clean = new URL(location.href);
            clean.searchParams.delete('trilha');
            history.replaceState(null, '', clean.href);
            render(root);
          }));
      } else showList(view, response.data);
      return;
    }
    const progress = await A().from('personal_track_progress').select('session_key,writing,completed,practice,updated_at')
      .eq('enrollment_id', row.id);
    if (progress.error) throw progress.error;
    const records = new Map(progress.data.map(item => [item.session_key, item]));
    view.replaceChildren();
    if (row.student_id === A().uid()) student(view, row, records);
    else instructor(view, row, records);
  } catch (error) {
    view.replaceChildren(el('p', { class: 'note warn', text: 'Não foi possível carregar a trilha.' }),
      button('Tentar novamente', () => render(root)));
  }
}

function summary(host, records, row) {
  const completed = sessionsFor(row).filter(id => records.get(id)?.completed).length;
  host.append(el('p', { class: 'note', text: completed + ' de 4 sessões da semana concluídas · 30 min por sessão' }));
}

function instructor(host, row, records) {
  host.append(el('h2', { text: row.student_label }), el('p', { text: row.plan_title }), share(row));
  summary(host, records, row);
  const keys = [...new Set([...sessionsFor(row), ...records.keys()])];
  keys.forEach(id => {
    const data = lessons[id], saved = records.get(id);
    const box = el('details', { class: 'card pt-record' }, el('summary', { text: data.title + ' · ' +
      (saved?.completed ? 'Concluída' : saved ? 'Em andamento' : 'Ainda não iniciada') }),
      el('p', { text: 'Objetivo: ' + data.goal }),
      el('p', { text: 'Expressões: ' + data.phrases.map(([phrase]) => phrase).join(' · ') }),
      el('p', { text: 'Simulação: ' + data.twist }));
    if (saved?.writing) box.append(el('h3', { text: 'Escrita salva pela aluna' }), el('p', { class: 'pt-writing', text: saved.writing }));
    if (saved?.practice?.line) box.append(el('p', { text: 'Variação praticada: ' + saved.practice.line }));
    host.append(box);
  });
  host.append(el('a', { href: 'https://cal.com/lockinaprendaingles/small-talking', text: 'Ver agenda no Cal.com' }));
}

function student(host, row, records) {
  const first = sessionsFor(row);
  let current = first.find(id => !records.get(id)?.completed) || first[0];
  let step = 0, busy = false, recording = false;
  const navigation = el('div'), body = el('div', { class: 'card' });
  const notice = el('p', { class: 'note', 'aria-live': 'polite' });
  host.append(el('h2', { text: row.plan_title }), navigation, body, notice, share(row));
  async function save(id, change) {
    const result = await A().from('personal_track_progress').upsert({
      enrollment_id: row.id, session_key: id, ...change,
    }, { onConflict: 'enrollment_id,session_key', defaultToNull: false }).select('session_key,writing,completed,practice,updated_at').single();
    if (result.error) throw result.error;
    records.set(id, result.data);
  }
  function select(id, index) {
    if (busy || recording) return;
    window.JRN?.stopMedia();
    A().stopSpeech();
    notice.textContent = '';
    current = id; step = index; draw();
  }
  function draw() {
    const id = current, data = lessons[id], progress = records.get(id);
    navigation.replaceChildren();
    summary(navigation, records, row);
    const keys = [...new Set([...first, ...records.keys(), id])];
    navigation.append(el('div', { class: 'actions' }, keys.map((key, i) =>
      el('button', { type: 'button', class: key === id ? 'primary small' : 'ghost small',
        'aria-pressed': String(key === id), text: i < 4 ? 'Dia ' + (i + 1) : lessons[key].title,
        onclick: () => select(key, 0) }))));
    const controls = el('div', { class: 'actions' }, steps.map(([name, time], index) =>
      el('button', { type: 'button', class: step === index ? 'primary small' : 'ghost small',
        'aria-pressed': String(step === index), text: name + ' · ' + time + ' min', onclick: () => select(id, index) })));
    const exercise = el('div', { class: 'pt-exercise' }, el('h3', { text: steps[step][0] }));
    body.replaceChildren(el('h2', { text: data.title }), el('p', { text: data.goal }), controls, exercise);
    if (step === 0) exercise.append(el('p', { text: 'Tente lembrar uma expressão da sessão anterior. No primeiro dia, tente dizer uma saudação que já conhece.' }));
    if (step === 1) exercise.append(el('ul', null, data.phrases.map(([en, pt]) => el('li', null,
      el('strong', { text: en, lang: 'en' }), ' — ', pt))),
      button('Ouvir expressões', () => A().speak(data.phrases.map(([en]) => en).join('. '), 0.85)));
    if (step === 2) exercise.append(el('p', { text: data.listen }),
      button('Ouvir diálogo', () => A().speak(data.dialogue.join(' '), 0.8)),
      el('details', null, el('summary', { text: 'Ver transcrição e resposta' }),
        data.dialogue.map(line => el('p', { text: line, lang: 'en' })), el('p', { text: data.answer })));
    if (step === 3) {
      const input = el('textarea', { id: 'pt-writing', rows: 4, maxlength: 1000 });
      input.value = progress?.writing || '';
      const saveButton = button('Salvar escrita', async () => {
        if (busy) return;
        busy = true; input.disabled = true; saveButton.disabled = true;
        try { await save(id, { writing: input.value }); notice.textContent = 'Escrita salva na plataforma.'; }
        catch (error) { notice.textContent = 'A escrita não foi salva. Tente novamente.'; }
        finally { busy = false; input.disabled = false; saveButton.disabled = false; }
      }, true);
      exercise.append(el('p', { text: data.write }), el('label', { for: 'pt-writing', text: 'Sua resposta' }), input, saveButton);
    }
    if (step === 4) {
      exercise.append(el('p', { text: data.speak }));
      window.JRN.recorder(exercise, { target: data.phrases[0][0], maxSec: 30,
        onBusy: value => { recording = value; }, onDone: () => {} });
      const variety = el('div', { class: 'pt-exercise' });
      function showPractice(practice) {
        if (!practice?.line) return;
        variety.replaceChildren(el('p', { text: practice.line, lang: 'en' }), el('p', { text: practice.translation }),
          el('p', { text: practice.exercise }), button('Ouvir a fala', () => A().speak(practice.line, 0.85)));
      }
      showPractice(progress?.practice);
      const newPractice = button('Pedir variação à mentora', async () => {
        if (busy || recording) return;
        busy = true; newPractice.disabled = true; notice.textContent = 'Preparando a variação…';
        try {
          const result = await A().invoke('mentor-pilot', { enrollment: row.id, topic: id });
          if (result.error || !result.data?.practice) throw result.error || new Error('practice');
          await save(id, { practice: result.data.practice });
          showPractice(result.data.practice);
          notice.textContent = 'Variação salva na sua trilha.';
        } catch (error) { notice.textContent = 'A mentora está temporariamente indisponível. Continue com o exercício preparado acima.'; }
        finally { busy = false; newPractice.disabled = false; }
      });
      exercise.append(variety, el('div', { class: 'actions' }, newPractice, button('Marcar sessão concluída', async () => {
        if (busy || recording) return;
        busy = true;
        try { await save(id, { completed: true }); draw(); notice.textContent = 'Sessão concluída. Seu instrutor já pode acompanhar.'; }
        catch (error) { notice.textContent = 'Não foi possível registrar a conclusão. Tente novamente.'; }
        finally { busy = false; }
      }, true)));
    }
  }
  draw();
  const story = el('textarea', { id: 'pt-story', rows: 2, maxlength: 500, placeholder: 'Ex.: Não entendi se era para voltar às duas ou às três.' });
  const topic = el('select', { id: 'pt-topic' }, el('option', { value: '', text: 'Escolha o objetivo' }),
    Object.entries(topics).map(([value, label]) => el('option', { value, text: label })));
  const clarification = el('div', { hidden: '' }, el('label', { for: 'pt-topic', text: 'Qual objetivo você quer praticar?' }), topic);
  host.append(el('details', { class: 'card pt-record' }, el('summary', { text: 'Passei por uma situação nova' }),
    el('label', { for: 'pt-story', text: 'O que você queria entender ou dizer?' }), story,
    el('p', { class: 'mini', text: 'Descreva sem nomes, endereços ou informações de pacientes. O relato é analisado neste aparelho.' }),
    clarification, button('Preparar prática', () => {
      if (!story.value.trim() || busy || recording) return;
      const matches = Object.keys(rules).filter(key => rules[key].test(story.value));
      const goal = topic.value || (matches.length === 1 ? matches[0] : null);
      if (!goal) { clarification.hidden = false; topic.focus(); return; }
      clarification.hidden = true; story.value = ''; topic.value = '';
      select(goal, 0);
      notice.textContent = 'Treino sugerido: ' + lessons[goal].title + '.';
    }, true)));
}
window.PERSONAL_TRACK = { onEnter, render, teacherList };
})();
