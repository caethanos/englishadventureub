/* Private, invitation-only learning pilot. */
(function () {
'use strict';
const catalog = {
  ride:{title:'Confirmar o destino da corrida',goal:'Mostrar o endereço e pedir confirmação.',phrases:[['Are you my driver?','Você é meu motorista?'],['Is this the right address?','Este é o endereço certo?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hi. Are you my driver?','Yes. Can you show me the address?','Sure. Is this the right address?','Yes, it is.'],listen:'O motorista pede para ver o endereço ou pede o nome da passageira?',answer:'Pede para ver o endereço.',write:'Escreva duas falas para confirmar o endereço de uma corrida fictícia.',speak:'Faça o papel da passageira. Cumprimente e confirme o endereço.',twist:'Diga que existem duas ruas com nomes parecidos. Peça que ela confirme o endereço.'},
  house:{title:'Apresentar-me na comunidade',goal:'Apresentar-se e confirmar o horário de uma atividade da casa.',phrases:[['Hello. I’m Sister Ana.','Olá. Sou a irmã Ana.'],['It’s my first day here.','É meu primeiro dia aqui.'],['What time do we meet?','A que horas nos encontramos?']],dialogue:['Hello. I’m Sister Ana. It’s my first day here.','Welcome, Sister Ana.','Thank you. What time do we meet?','We meet at seven.'],listen:'Elas se encontram às sete ou às oito?',answer:'Às sete.',write:'Escreva uma apresentação de duas frases e uma pergunta sobre o horário.',speak:'Apresente-se e pergunte o horário sem consultar o caderno.',twist:'Troque o horário para oito horas e peça que ela confirme.'},
  ward:{title:'Apresentar-me no plantão',goal:'Dizer que é enfermeira, pedir uma direção e saber pedir repetição.',phrases:[['Hello. I’m a nurse.','Olá. Sou enfermeira.'],['Where is the ward?','Onde fica a enfermaria?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hello. I’m Ana. I’m a nurse.','Hi, Ana. Welcome.','Thank you. Where is the ward?','It’s over there, on the left.','Could you say that again, please?','On the left.'],listen:'A enfermaria fica à esquerda ou à direita?',answer:'À esquerda.',write:'Escreva duas frases para se apresentar à equipe e pedir uma direção.',speak:'Primeira rodada: apresente-se à equipe e pergunte onde fica a enfermaria. Segunda rodada: apresente-se a um paciente fictício e peça repetição.',twist:'Mude a direção para a direita. Depois faça o papel de um paciente que dá o nome rapidamente.'},
  review:{title:'Revisar e simular',goal:'Usar as frases da semana sem depender do roteiro.',phrases:[['Is this the right address?','Este é o endereço certo?'],['What time do we meet?','A que horas nos encontramos?'],['Could you say that again, please?','Poderia repetir, por favor?']],dialogue:['Hello. It’s my first day here.','Welcome. We meet at eight.','Could you say that again, please?','At eight.'],listen:'Que horário foi informado?',answer:'Oito horas.',write:'Anote uma frase que você já lembra e uma que ainda precisa revisar. Digite a segunda e use outro exemplo.',speak:'Fale por até 30 segundos. Apresente-se, faça uma pergunta e peça que repitam.',twist:'Escolha um dos cenários da semana e troque um detalhe sem mostrar o roteiro.'},
  time:{title:'Confirmar um horário',goal:'Confirmar um horário quando duas opções parecem parecidas.',phrases:[['Sorry, did you say two or three?','Desculpe, você disse duas ou três?'],['So, at three?','Então, às três?'],['Thank you. I’ll be there.','Obrigada. Estarei lá.']],dialogue:['Can you come back at three?','Sorry, did you say two or three?','Three.','Thank you. I’ll be there.'],listen:'Qual foi o horário confirmado?',answer:'Três horas.',write:'Escreva uma pergunta para distinguir dois horários e uma frase confirmando um deles.',speak:'Pratique confirmar duas ou três horas. Depois use cinco ou seis.',twist:'Diga primeiro um horário e depois corrija. Observe se ela confirma o novo horário.'},
  shop:{title:'Confirmar o preço de uma compra',goal:'Perguntar o preço e confirmar o valor antes de comprar.',phrases:[['How much is this?','Quanto custa isto?'],['Did you say fifty?','Você disse cinquenta?'],['Thank you.','Obrigada.']],dialogue:['Hello. How much is this?','Fifty.','Did you say fifty?','Yes, fifty.'],listen:'Que valor foi confirmado?',answer:'Cinquenta.',write:'Escreva uma pergunta sobre o preço e uma para confirmar o valor.',speak:'Faça o papel da cliente. Pergunte o preço e peça confirmação.',twist:'Troque cinquenta por quinze.'},
  help:{title:'Pedir ajuda ou repetição',goal:'Pedir esclarecimento quando você não entender uma fala.',phrases:[['Can you help me, please?','Você pode me ajudar, por favor?'],['Could you say that again, please?','Poderia repetir, por favor?'],['More slowly, please.','Mais devagar, por favor.']],dialogue:['Hi. Can you help me, please?','Sure. What do you need?','Could you say that again, please?','Of course.'],listen:'A pessoa aceitou ajudar?',answer:'Sim.',write:'Escolha duas formas de pedir ajuda e anote quando usaria cada uma.',speak:'Peça ajuda e, se não entender a resposta simulada, peça que repitam mais devagar.',twist:'Faça a primeira pergunta em ritmo normal e repita mais devagar quando solicitado.'}
};
const steps = [['Recall',4],['Vocabulário',6],['Escuta',6],['Escrita',6],['Fala',8]];
const individualKeys = ['individual-1','individual-2','individual-3','individual-4'];
const fallbackSessions = ['ride','house','ward','review'];
const sessionsFor = row => row.plan_mode === 'individual' ? individualKeys : row.session_keys || fallbackSessions;
const topics={time:'Confirmar um horário',shop:'Confirmar o preço',ride:'Confirmar um endereço ou destino',ward:'Pedir uma direção no plantão',house:'Apresentar-me na comunidade',help:'Pedir ajuda ou repetição'};
const rules={time:/hor[aá]rio|(?:^|\s)[àa]s (?:duas|tr[eê]s|sete|oito|\d+)/i,shop:/pre[cç]o|quanto custa|comprar|valor/i,ride:/corrida|motorista|endere[cç]o|destino/i,ward:/enfermaria|setor|plant[aã]o/i,house:/comunidade|convento|morad|apresent/i,help:/repeti|de novo|devagar/i};
const A = () => window.EAUB;
const premium = () => A().acct.premium === 'active';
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
  .select('id,student_id,instructor_id,student_label,plan_title,session_keys,plan_mode').order('created_at', { ascending: true });

/* A trilha da missão tem página própria: quem a recebeu precisa achá-la na tela inicial e em Minha Trilha. */
let mission = false;
function missionCard(host) {
  host.replaceChildren(...(mission ? [el('section', { class: 'card mission-card' },
    el('h2', { text: 'Sua trilha da missão' }), el('p', { text: '30 minutos por dia, em 3 blocos curtos.' }),
    el('a', { class: 'bigbtn', href: '/missao/', text: 'Abrir minha trilha' }))] : []));
}

async function onEnter() {
  mission = false;
  const tab = document.getElementById('tab-personal');
  const owner = A().uid();
  tab.hidden = true;
  document.getElementById('pt-login-feedback')?.remove();
  if (!owner) return;
  if (!A().acct.instructor) feedbackLoginNotice(owner);
  let pending = requested;
  try { pending ||= localStorage.getItem(key); localStorage.removeItem(key); } catch (error) { /* URL may be enough */ }
  if (idPattern.test(pending || '')) {
    requested = pending;
    A().showView('personal');
  }
  const check = await enrollments();
  if (owner !== A().uid() || check.error) return;
  tab.hidden = !premium() && !check.data?.length;
  mission = !!check.data?.some(row => row.id === missionEnrollment && row.student_id === owner);
  document.querySelectorAll('.mission-slot').forEach(missionCard);
}

function startTrack(refresh, label = 'Iniciar minha trilha') {
  const status = el('p', { class: 'mini', 'aria-live': 'polite' });
  const start = button(label, async () => {
    start.disabled = true;
    try {
      const result = await A().rpc('personal_track_start_premium');
      if (result.error) throw result.error;
      requested = result.data;
      await refresh();
    } catch {
      status.textContent = 'Não foi possível iniciar sua trilha. Tente novamente ou fale com seu instrutor.';
    } finally { start.disabled = false; }
  }, true);
  return el('div', { class: 'actions' }, start, status);
}

function share(row) {
  const output = el('p', { class: 'mini', 'aria-live': 'polite' });
  const url = link(row.id);
  const whatsapp = new URL('https://wa.me/');
  whatsapp.searchParams.set('text', 'Aqui está o link do seu progresso na English Adventure. Entre com sua conta Premium: ' + url);
  return el('div', { class: 'pt-share' }, el('a', { href: url, text: 'Link individual do progresso' }),
    ...(row.instructor_id === A().uid() ? [el('a', { href: whatsapp.href, target: '_blank', rel: 'noopener', text: 'Compartilhar no WhatsApp' })] : []),
    button('Copiar link', async () => {
      try { await navigator.clipboard.writeText(url); output.textContent = 'Link copiado.'; }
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
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Liberar trilha e gerar link' });
  const result = el('div');
  const form = el('form', { class: 'pt-invite-form', onsubmit: async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    result.replaceChildren();
    status.textContent = 'Verificando a conta…';
    try {
      const response = await A().rpc('personal_track_invite', {
        p_email: email.value.trim(), p_label: name.value.trim(), p_title: title.value.trim(), p_sessions: fallbackSessions,
      });
      if (response.error) throw response.error;
      if (!idPattern.test(response.data || '')) throw new Error('unexpected response');
      status.textContent = 'Link disponível. Para uma nova trilha, envie à aluna para responder à entrevista. Convites existentes foram preservados.';
      result.append(share({ id: response.data, instructor_id: A().uid() }));
      form.reset();
      onInvite();
    } catch (error) {
      const messages = {
        student_not_eligible: 'Use o e-mail de uma conta com login confirmado e Premium ativo.',
        existing_assignment: 'A conta já tem uma trilha atribuída ou desativada. A atribuição anterior foi preservada.',
        invalid_invitation: 'Confira o e-mail, o nome e o título.',
        instructor_required: 'Esta operação exige uma conta de instrutor.',
      };
      status.textContent = Object.hasOwn(messages, error?.message) ? messages[error.message] : 'Não foi possível liberar a trilha agora. Tente novamente.';
    } finally { submit.disabled = false; }
  } },
    el('label', { for: 'pt-invite-email', text: 'E-mail de acesso do aluno' }), email,
    el('label', { for: 'pt-invite-name', text: 'Nome na ficha' }), name,
    el('label', { for: 'pt-invite-title', text: 'Título da trilha' }), title,
    submit, status, result);
  return el('details', { class: 'card pt-record' }, el('summary', { text: 'Liberar trilha para aluno Premium' }), form);
}

function teacherList(host) {
  const list = el('div');
  const block = el('section', { class: 'subs pt-invite' }, el('h2', { text: 'Trilhas personalizadas' }),
    el('p', null, el('a', { href: '/missao/', text: 'Trilha da missão: ver o progresso' })));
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
  block.append(el('details', { class: 'card pt-record' }, el('summary', { text: 'Como começar com um novo aluno' }),
    el('ol', null, [
      'Ative o Premium no perfil do aluno. O link da trilha aparece na lista abaixo.',
      'Envie o link e peça ao aluno que preencha a entrevista.',
      'Abra a ficha, prepare o rascunho com Gemini após o consentimento ou escreva o plano no editor.',
      'Revise as atividades e publique. Use a própria ficha para devolver feedback.'
    ].map(text => el('li', { text })))), inviteForm(load), list);
  return load();
}

const missionEnrollment = '4de98f8f-3f09-4be6-9510-f2fcff58aa6d';
const suitPilotEnrollment = 'c6a99bd4-a7ab-46dd-864f-5c7ada7aaa32';
const suitAreas = {
  'Trabalho': ['Começar uma função', 'Atender pessoas', 'Trabalhar em equipe', 'Participar de reuniões'],
  'Estudos': ['Entender uma aula', 'Fazer um curso', 'Conversar com colegas', 'Apresentar um trabalho'],
  'Viagem ou mudança': ['Chegar ao destino', 'Encontrar moradia', 'Usar transporte', 'Resolver um imprevisto'],
  'Vida cotidiana': ['Fazer compras', 'Marcar um horário', 'Pedir informações', 'Usar serviços'],
  'Família e comunidade': ['Contar minha história', 'Conhecer pessoas', 'Participar de um grupo', 'Receber visitas'],
  'Lazer e interesses': ['Conversar sobre um hobby', 'Ir a um evento', 'Praticar um esporte', 'Falar sobre cultura'],
  'Ainda estou descobrindo': ['Me apresentar', 'Fazer perguntas simples', 'Pedir ajuda', 'Contar como é meu dia'],
};

async function suitInterview(host, row, refresh) {
  const section = el('details', { class: 'card pt-record', open: '' }, el('summary', { text: 'Suit · entrevista de teste' }));
  const page = el('div');
  section.append(page);
  host.prepend(section);
  const owner = row.student_id === A().uid();
  const intake = await A().from('suit_pilot_intakes').select('goal,situation,level,study_days').eq('enrollment_id', row.id).maybeSingle();
  if (intake.error) { page.append(el('p', { text: 'Não foi possível abrir a entrevista. Tente novamente.' }), button('Recarregar', refresh)); return; }
  const status = el('p', { class: 'note', 'aria-live': 'polite' });
  const generate = button('Gerar rascunho Suit com Gemini', async () => {
    generate.disabled = true;
    status.textContent = 'O Gemini está preparando suas conversas de 30 minutos…';
    try {
      const result = await A().invoke('mentor-suit', { enrollment: row.id });
      if (result.error || !result.data?.ready) throw result.error || new Error('draft');
      status.textContent = 'Rascunho pronto para revisão do instrutor.';
      if (!owner) await refresh();
    } catch { status.textContent = 'A entrevista está salva. Tente gerar o rascunho novamente em instantes.'; }
    finally { generate.disabled = false; }
  }, true);
  if (intake.data) {
    page.append(el('p', { text: intake.data.goal }), el('p', { text: intake.data.situation }));
    if (!owner) {
      const draft = await A().from('suit_pilot_drafts').select('sessions').eq('enrollment_id', row.id).maybeSingle();
      if (draft.error) { page.append(el('p', { text: 'Não foi possível consultar o rascunho.' }), button('Recarregar', refresh)); return; }
      if (draft.data) {
        page.append(el('h3', { text: 'Rascunho Suit · revisão do instrutor' }));
        for (const session of draft.data.sessions) page.append(el('details', { class: 'pt-record' },
          el('summary', { text: session.title + ' · 30 min' }),
          el('p', { text: session.goal }), el('p', { text: session.theory }),
          el('ul', null, session.phrases.map(([en, pt]) => el('li', { text: en + ' — ' + pt }))),
          ...session.dialogue.map(line => el('p', { lang: 'en', text: line })),
          el('p', { text: 'Escuta — ' + session.listen }), el('p', { text: 'Resposta — ' + session.answer }),
          el('p', { text: 'Escrita — ' + session.write }), el('p', { text: 'Fala — ' + session.speak }),
          el('p', { text: 'Simulação — ' + session.twist })));
        return;
      }
    }
    page.append(el('p', { text: 'Entrevista recebida. A trilha atual continua disponível enquanto o instrutor revisa a Suit.' }), generate, status);
    return;
  }
  if (!owner) { page.append(el('p', { text: 'Aguardando o aluno responder à entrevista Suit.' })); return; }

  const values = {};
  let step = 0;
  const screens = [
    ['area','Onde o inglês faria diferença na sua vida?', () => Object.keys(suitAreas), () => 'Vamos começar por um âmbito e escolher uma situação que faça sentido para você.'],
    ['routine','O que já faz parte da sua vida ou dos seus planos?', () => suitAreas[values.area], () => 'Vamos aproveitar sua experiência em ' + values.area.toLowerCase() + ' para construir conversas úteis.'],
    ['goal','Qual conversa quer conseguir ter primeiro?', () => ['Me apresentar','Pedir ajuda','Entender instruções','Explicar algo','Confirmar um horário','Resolver um imprevisto'], () => 'Essa escolha ajuda a definir o que você precisa conseguir fazer ao fim da primeira conversa.'],
    ['person','Com quem você quer conversar?', () => ['Colega','Cliente','Paciente','Professor','Amigo','Alguém que acabei de conhecer'], () => 'A pessoa que está do outro lado da conversa ajuda a escolher as expressões e o tom.'],
    ['level','O que você já consegue fazer em inglês?', () => ['Estou começando do zero','Reconheço palavras e frases','Entendo um pouco e travo para responder','Já converso sobre assuntos familiares'], () => 'Seu ponto de partida orienta a velocidade, as frases e o apoio de cada sessão.'],
    ['deadline','Quando você quer usar esse inglês?', () => ['Já preciso','Nos próximos meses','Tenho uma data marcada','Sem prazo'], () => 'Vamos distribuir o conteúdo para começar pelo que tem mais utilidade agora.'],
    ['days','Quantos dias por semana cabem na sua rotina?', () => ['2','3','4','5'], () => 'Cada sessão terá 30 minutos e uma conversa completa do início ao fim.'],
  ];
  function draw() {
    const screen = screens[step];
    page.replaceChildren();
    if (screen) {
      const [key, question, options, hint] = screen;
      const advance = value => {
        if (values[key] !== value) for (const [later] of screens.slice(step + 1)) delete values[later];
        values[key] = value;
        step++;
        draw();
      };
      page.append(el('h3', { text: question }), el('p', { text: hint() }),
        el('div', { class: 'actions' }, options().map(value => button(key === 'days' ? value + ' dias' : value, () => advance(value), values[key] === value))));
      if (step > 0) page.append(button('Voltar', () => { step--; draw(); }));
      return;
    }
    const consent = el('input', { type: 'checkbox', id: 'suit-consent' });
    const goal = values.goal + ' com ' + values.person.toLowerCase();
    const situation = [values.area, values.routine, 'Prazo: ' + values.deadline].join(' · ');
    const currentLevel = ['A0','A1','A2','B1'][screens[4][2]().indexOf(values.level)];
    const submit = button('Está certo, preparar minha trilha', async () => {
      if (!consent.checked) { status.textContent = 'Marque a autorização para enviar suas escolhas ao Gemini.'; return; }
      submit.disabled = true;
      const result = await A().from('suit_pilot_intakes').insert({ enrollment_id: row.id, goal, situation,
        level: currentLevel, study_days: Number(values.days), session_minutes: 30, ai_opt_in: true });
      if (result.error && result.error.code !== '23505') {
        status.textContent = 'Não foi possível salvar. Suas escolhas continuam nesta tela.';
        submit.disabled = false;
        return;
      }
      page.replaceChildren(el('p', { text: 'Entrevista salva. O instrutor vai revisar o rascunho.' }), generate, status);
      generate.click();
    }, true);
    page.append(el('h3', { text: 'Confira se entendi você' }), el('p', { text: 'Quer praticar ' + goal.toLowerCase() + '. ' + situation }),
      el('p', { text: values.level + ' · ' + values.days + ' dias por semana · 30 minutos por sessão' }),
      el('label', { for: 'suit-consent' }, consent, ' Autorizo o envio das minhas escolhas ao Gemini para preparar o rascunho. Na faixa gratuita, o Google pode usar as respostas para melhorar seus produtos.'),
      button('Mudar uma resposta', () => { step = 0; draw(); }), submit, status);
  }
  draw();
}

async function render(root) {
  root.replaceChildren(el('h1', { class: 'hello', text: 'Minha Trilha' }));
  const view = el('div', { class: 'pt-view' }), slot = el('div', { class: 'mission-slot' });
  missionCard(slot);
  root.append(slot, view);
  if (!A().uid()) {
    view.append(el('p', { text: 'Entre com a conta vinculada a este link.' }), button('Entrar', A().openLogin, true));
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
      } else if (!response.data.length && premium()) view.append(el('p', { text: 'Sua ficha ainda não está disponível. Fale com seu instrutor.' }));
      else showList(view, response.data);
      return;
    }
    let material, pendingPlan = false;
    if (row.plan_mode === 'individual') {
      const plan = await A().from('personal_track_individual_plans').select('sessions').eq('enrollment_id', row.id).maybeSingle();
      if (plan.error) throw plan.error;
      pendingPlan = !plan.data;
      if (plan.data) material = Object.fromEntries(individualKeys.map((id, index) => [id, plan.data.sessions[index]]));
    }
    const progress = await A().from('personal_track_progress').select('session_key,writing,completed,practice,updated_at')
      .eq('enrollment_id', row.id);
    if (progress.error) throw progress.error;
    const records = new Map(progress.data.map(item => [item.session_key, item]));
    view.replaceChildren();
    if (pendingPlan) {
      await preparing(view, row, () => render(root));
      const legacy = row.session_keys.some(id => records.has(id));
      if (legacy) {
        const history = el('details', { class: 'card' }, el('summary', { text: 'Progresso no roteiro anterior' }));
        view.append(history);
        const previous = { ...row, plan_mode: 'catalog' };
        if (row.student_id === A().uid()) student(history, previous, records);
        else instructor(history, previous, records);
      }
      return;
    }
    if (row.student_id === A().uid()) {
      if (row.plan_mode === 'catalog' && premium()) view.append(startTrack(() => render(root), 'Preparar minha trilha individual'));
      student(view, row, records, material);
    }
    else instructor(view, row, records, material);
    if (row.id === suitPilotEnrollment) suitInterview(view, row, () => render(root)).catch(() => {});
  } catch (error) {
    view.replaceChildren(el('p', { class: 'note warn', text: 'Não foi possível carregar a trilha.' }),
      button('Tentar novamente', () => render(root)));
  }
}

const intakeFields = [
  ['goal', 'Qual resultado você mais quer alcançar em inglês?', 500, 8],
  ['situation', 'Conte uma situação real. Com quem você precisa falar e o que quer conseguir dizer?', 1000, 8],
  ['availability', 'Em quais dias você consegue estudar e por quanto tempo?', 250, 3],
];
const levels = ['unsure','A0','A1','A2','B1','B2','C1','C2'];

async function preparing(host, row, refresh) {
  const result = await A().from('personal_track_intakes').select('goal,situation,availability,level,study_days,session_minutes,ai_opt_in')
    .eq('enrollment_id', row.id).maybeSingle();
  if (result.error) throw result.error;
  const owner = row.student_id === A().uid();
  host.append(el('h2', { text: row.plan_title }));
  if (!owner) host.append(el('p', { text: row.student_label }));
  host.append(share(row));
  if (owner) studentNotifications(host, row);
  else feedbackComposer(host, row);
  if (owner && !result.data) {
    host.append(el('ol', { class: 'note' }, [
      'Conte seu objetivo, uma situação real e quanto tempo você tem para estudar.',
      'Envie a entrevista e aguarde a revisão do instrutor.',
      'Volte a Minha Trilha para começar assim que o plano for publicado.'
    ].map(text => el('li', { text }))));
    const status = el('p', { class: 'note', 'aria-live': 'polite' });
    const fields = intakeFields.map(([key, label, max, min]) => {
      const input = el('textarea', { id: 'intake-' + key, rows: 2, required: '', minlength: min, maxlength: max });
      return { key, input, group: el('div', null, el('label', { for: input.id, text: label }), input) };
    });
    const level = el('select', { id: 'intake-level' }, levels.map(value => el('option', {
      value, text: value === 'unsure' ? 'Não sei meu nível' : value === 'A0' ? 'Começando do zero' : value,
    })));
    const days = el('input', { id: 'intake-days', type: 'number', min: 1, max: 7, required: '' });
    const minutes = el('input', { id: 'intake-minutes', type: 'number', min: 10, max: 90, required: '' });
    const consent = el('input', { id: 'intake-ai', type: 'checkbox' });
    const submit = el('button', { type: 'submit', class: 'primary', text: 'Enviar entrevista' });
    host.append(el('form', { class: 'card pt-invite-form', onsubmit: async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      status.textContent = 'Salvando entrevista…';
      try {
        const payload = Object.fromEntries(fields.map(({ key, input }) => [key, input.value.trim()]));
        const saved = await A().from('personal_track_intakes').insert({
          ...payload, level: level.value, study_days: Number(days.value), session_minutes: Number(minutes.value),
          ai_opt_in: consent.checked, enrollment_id: row.id,
        });
        if (saved.error && saved.error.code !== '23505') throw saved.error;
        if (!saved.error && consent.checked) {
          status.textContent = 'Entrevista recebida. Preparando o rascunho…';
          try { await A().invoke('mentor-plan', { enrollment: row.id }); } catch (error) { /* retry is available in the waiting view */ }
        }
        await refresh();
      } catch (error) { status.textContent = 'Não foi possível salvar agora. Suas respostas continuam nesta tela.'; }
      finally { submit.disabled = false; }
    } }, el('h3', { text: 'Monte sua trilha' }),
    el('p', { text: 'Seu instrutor usará essas respostas para preparar suas primeiras sessões. Evite nomes de terceiros e dados sensíveis.' }),
    fields.map(field => field.group), el('label', { for: level.id, text: 'Qual é seu nível atual?' }), level,
    el('label', { for: days.id, text: 'Dias de estudo por semana' }), days,
    el('label', { for: minutes.id, text: 'Minutos por sessão' }), minutes,
    el('label', { class: 'pt-consent' }, consent, ' Autorizo o uso do Gemini para elaborar meu rascunho. Escrevi somente situações de estudo, sem informações identificáveis.'),
    el('p', { class: 'mini', text: 'O Gemini recebe o objetivo, a situação, o nível e o tempo de estudo. Na faixa gratuita, o Google pode usar o conteúdo para melhorar seus produtos. Se preferir, envie sem marcar e seu instrutor prepara manualmente.' }),
    submit, status));
  } else if (owner) {
    host.append(el('p', { class: 'note', text: 'Entrevista recebida. Seu instrutor vai revisar a trilha antes de publicar. Volte a este mesmo link para acompanhar.' }));
    if (result.data.ai_opt_in) host.append(draftRequest(row, null));
  } else if (!result.data) {
    host.append(el('p', { class: 'note', text: 'Aguardando o aluno preencher a entrevista.' }));
  } else {
    const briefing = el('section', { class: 'card' }, el('h3', { text: 'Entrevista recebida' }));
    for (const [key, label] of intakeFields) briefing.append(el('strong', { text: label }), el('p', { class: 'pt-writing', text: result.data[key] }));
    briefing.append(el('p', { text: 'Nível informado: ' + (result.data.level === 'unsure' ? 'a confirmar' : result.data.level) }));
    if (result.data.study_days && result.data.session_minutes) briefing.append(el('p', {
      text: result.data.study_days + ' dias por semana · ' + result.data.session_minutes + ' min por sessão',
    }));
    const draft = await A().from('personal_track_ai_drafts').select('sessions').eq('enrollment_id', row.id).maybeSingle();
    host.append(briefing);
    if (draft.error) host.append(el('p', { class: 'note warn', text: 'Não consegui verificar o rascunho. Você pode recarregar a ficha ou preencher o plano manualmente.' }));
    if (!draft.data && result.data.ai_opt_in) host.append(draftRequest(row, refresh));
    host.append(planEditor(row, refresh, draft.data?.sessions, result.data.session_minutes));
  }
}

function draftRequest(row, refresh) {
  const status = el('p', { class: 'mini', 'aria-live': 'polite' });
  const request = button('Preparar rascunho com Gemini', async () => {
    if (request.disabled) return;
    request.disabled = true;
    status.textContent = 'Preparando o rascunho…';
    try {
      const result = await A().invoke('mentor-plan', { enrollment: row.id });
      if (result.error || result.data?.ready !== true) throw result.error || new Error('draft');
      status.textContent = 'Rascunho disponível para revisão do instrutor.';
      if (refresh) await refresh();
    } catch (error) {
      request.disabled = false;
      status.textContent = 'A mentora não conseguiu terminar agora. Tente novamente mais tarde ou aguarde seu instrutor.';
    }
  });
  return el('div', { class: 'actions' }, request, status);
}

function planEditor(row, refresh, draft, preferredMinutes) {
  const status = el('p', { class: 'note', 'aria-live': 'polite' });
  const fields = [
    ['title','Título da sessão'], ['minutes','Duração em minutos'], ['goal','Objetivo na conversa'],
    ['phrases','Expressões · uma por linha, inglês | português'],
    ['dialogue','Diálogo em inglês · uma fala por linha'],
    ['listen','Pergunta para a escuta'], ['answer','Resposta da escuta'],
    ['theory','Teoria · quando usar e como formar a expressão'], ['write','Tarefa de escrita'], ['speak','Tarefa de fala'], ['twist','Variação para simular com o instrutor'],
  ];
  const pages = individualKeys.map((_key, index) => {
    const controls = {};
    const details = el('details', { class: 'pt-plan-day', ...(index === 0 ? { open: '' } : {}) },
      el('summary', { text: 'Sessão ' + (index + 1) }));
    for (const [key, label] of fields) {
      const id = 'pt-plan-' + index + '-' + key;
      const control = key === 'minutes'
        ? el('input', { id, type: 'number', min: 10, max: 90, value: preferredMinutes || 30 })
        : el('textarea', { id, rows: ['phrases','dialogue'].includes(key) ? 3 : 1, maxlength: ['phrases','dialogue'].includes(key) ? 2000 : 500 });
      const value = draft?.[index]?.[key];
      if (value != null) control.value = key === 'phrases' ? value.map(pair => pair.join(' | ')).join('\n')
        : key === 'dialogue' ? value.join('\n') : value;
      controls[key] = control;
      details.append(el('label', { for: id, text: label }), control);
    }
    return { controls, details };
  });
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Publicar trilha para este aluno' });
  const lines = value => value.split('\n').map(line => line.trim()).filter(Boolean);
  return el('form', { class: 'card pt-invite-form', onsubmit: async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const sessions = [];
    for (const { controls, details } of pages) {
      const session = Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, control.value.trim()]));
      session.minutes = Number(session.minutes);
      session.phrases = lines(session.phrases).map(line => line.split('|').map(part => part.trim()));
      session.dialogue = lines(session.dialogue);
      const valid = fields.filter(([key]) => !['minutes','phrases','dialogue','theory'].includes(key))
        .every(([key]) => session[key].length > 0 && session[key].length <= 500) &&
        Number.isInteger(session.minutes) && session.minutes >= 10 && session.minutes <= 90 &&
        session.phrases.length >= 2 && session.phrases.length <= 5 &&
        session.phrases.every(pair => pair.length === 2 && pair.every(part => part.length > 0 && part.length <= 180)) &&
        session.dialogue.length >= 2 && session.dialogue.length <= 8 && session.dialogue.every(line => line.length <= 250);
      if (!valid) {
        details.open = true; controls.title.focus();
        status.textContent = 'Complete a sessão ' + (sessions.length + 1) + ' com 2 a 5 expressões e 2 a 8 falas no diálogo.';
        return;
      }
      sessions.push(session);
    }
    submit.disabled = true;
    status.textContent = 'Publicando no link individual…';
    try {
      const result = await A().from('personal_track_individual_plans').insert({ enrollment_id: row.id, sessions });
      if (result.error) throw result.error;
      await refresh();
    } catch (error) { status.textContent = 'A trilha não foi publicada. Confira se esta ficha já tem um plano e tente novamente.'; }
    finally { submit.disabled = false; }
  } }, el('h3', { text: 'Preparar as primeiras sessões' }),
    el('p', { text: draft ? 'Rascunho do Gemini. Revise o nível, o tempo e as situações antes de publicar para o aluno.' : 'Preencha as quatro sessões com atividades que atendam às situações da entrevista.' }),
    pages.map(page => page.details), submit, status);
}

function summary(host, records, row) {
  const completed = sessionsFor(row).filter(id => records.get(id)?.completed).length;
  host.append(el('p', { class: 'note', text: completed + ' de 4 sessões concluídas' + (row.plan_mode === 'individual' ? '' : ' · 30 min por sessão') }));
}

function instructor(host, row, records, material) {
  const lessons = material ? { ...catalog, ...material } : catalog;
  host.append(el('h2', { text: row.student_label }), el('p', { text: row.plan_title }), share(row));
  feedbackComposer(host, row);
  summary(host, records, row);
  const keys = [...new Set([...sessionsFor(row), ...records.keys()])].filter(key => lessons[key]);
  keys.forEach(id => {
    const data = lessons[id], saved = records.get(id);
    const box = el('details', { class: 'card pt-record' }, el('summary', { text: data.title + ' · ' +
      (saved?.completed ? 'Concluída' : saved ? 'Em andamento' : 'Ainda não iniciada') }),
      el('p', { text: 'Objetivo: ' + data.goal }),
      el('p', { text: 'Expressões: ' + data.phrases.map(([phrase]) => phrase).join(' · ') }),
      el('p', { text: 'Simulação: ' + data.twist }));
    if (saved?.writing) box.append(el('h3', { text: 'Escrita salva pelo aluno' }), el('p', { class: 'pt-writing', text: saved.writing }));
    if (saved?.practice?.line) box.append(el('p', { text: 'Variação praticada: ' + saved.practice.line }));
    host.append(box);
  });
  host.append(el('a', { href: 'https://cal.com/lockinaprendaingles/small-talking', text: 'Ver agenda no Cal.com' }));
}

function listenButton(label, text, rate, status, volume = 1) {
  return button(label, () => {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      status.textContent = 'Este navegador não tem voz disponível. Confira a transcrição ou tente em outro navegador.';
      return;
    }
    A().stopSpeech();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = A().accent().lang;
    speech.rate = rate;
    speech.volume = volume;
    speech.onstart = () => { status.textContent = 'Reproduzindo…'; };
    speech.onend = () => { status.textContent = ''; };
    speech.onerror = event => {
      if (!['interrupted','canceled'].includes(event.error)) {
        status.textContent = 'Não foi possível tocar a voz em inglês. Confira a transcrição ou tente em outro navegador.';
      }
    };
    status.textContent = 'Preparando a voz…';
    window.speechSynthesis.resume();
    window.speechSynthesis.speak(speech);
  });
}

function submissionPanel(exercise, item, label, getInput, lock) {
  const feedback = el('div', { class: 'pt-feedback' });
  const status = el('p', { class: 'mini', 'aria-live': 'polite' });
  let pending;
  const read = async () => {
    const response = await A().from('submissions').select('status,feedback')
      .like('item_id', item + '-%').order('updated_at', { ascending: false }).limit(1).maybeSingle();
    if (response.error) {
      feedback.replaceChildren(el('p', { class: 'mini', text: 'Não foi possível consultar o feedback.' }));
      return;
    }
    const latest = response.data;
    feedback.replaceChildren();
    if (latest?.feedback) feedback.append(el('h4', { text: 'Feedback do instrutor' }), el('p', { text: latest.feedback }));
    else if (latest) feedback.append(el('p', { class: 'mini', text: 'Envio recebido. Aguardando feedback do instrutor.' }));
  };
  const send = button(label, async () => {
    if (send.disabled) return;
    const input = getInput();
    if (!input) {
      status.textContent = 'Prepare sua resposta primeiro.';
      return;
    }
    if (pending?.draft !== input.draft || pending?.audio !== input.audio) {
      pending = { ...input, send: window.EAAudio.submission(A(), item, input.audio, { draft: input.draft, improved: null }, true) };
    }
    send.disabled = true; lock(true);
    status.textContent = 'Enviando ao instrutor…';
    try {
      await pending.send();
      status.textContent = 'Envio confirmado.';
      await read();
    } catch (error) {
      status.textContent = 'Não foi possível confirmar o envio. Tente novamente.';
    } finally { send.disabled = false; lock(false); }
  }, true);
  exercise.append(send, status, feedback);
  read();
  return send;
}

const feedbackBucket = 'personal-track-feedback';
function feedbackComposer(host, row) {
  const detail = el('details', { class: 'card pt-record' }, el('summary', { text: 'Postar feedback ao aluno' }));
  const note = el('textarea', { id: 'pt-feedback-text', maxlength: 2000, rows: 3 });
  const file = el('input', { id: 'pt-feedback-video', type: 'file', accept: 'video/mp4,video/webm,video/quicktime' });
  const recorder = el('div');
  const status = el('p', { 'aria-live': 'polite', class: 'mini' });
  let audio, recording = false, pending;
  window.JRN.recorder(recorder, { target: '', label: 'Gravar áudio de feedback', maxSec: 120,
    maxBytes: 20971520, onBusy: value => { recording = value; if (value) audio = null; },
    onDone: result => { audio = result.blob; if (audio) file.value = ''; } });
  file.onchange = () => { if (file.files.length) audio = null; };
  const submit = button('Publicar feedback', async () => {
    if (recording || submit.disabled) return;
    const video = file.files[0];
    const blob = video || audio;
    const body = note.value.trim();
    if (!body && !blob) { status.textContent = 'Escreva, grave um áudio ou selecione um vídeo.'; return; }
    const type = blob?.type.split(';')[0];
    const extensions = {'audio/webm':'webm','audio/mp4':'m4a','audio/ogg':'ogg','audio/mpeg':'mp3','audio/wav':'wav','audio/aac':'aac',
      'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
    if (blob && (!extensions[type] || blob.size > 20971520)) { status.textContent = 'O formato não é aceito ou excede 20 MB.'; return; }
    if (blob && pending?.blob !== blob) pending = { blob, path: row.id + '/' + crypto.randomUUID() + '.' + extensions[type] };
    submit.disabled = true; recorder.inert = true; file.disabled = true; note.disabled = true;
    status.textContent = 'Publicando…';
    try {
      if (blob && !pending.uploaded) {
        const upload = await A().storage().from(feedbackBucket).upload(pending.path, blob, { contentType: type });
        if (upload.error && String(upload.error.statusCode) !== '409') throw upload.error;
        pending.uploaded = true;
      }
      const result = await A().from('personal_track_notifications').insert({
        enrollment_id: row.id, body, media_kind: blob ? (video ? 'video' : 'audio') : null, media_path: blob ? pending.path : null
      });
      if (result.error) throw result.error;
      note.value = ''; file.value = ''; audio = null; pending = null;
      status.textContent = 'Feedback publicado. O aluno verá o aviso ao entrar.';
    } catch { status.textContent = 'Não foi possível confirmar a publicação. Tente novamente.'; }
    finally { submit.disabled = false; recorder.inert = false; file.disabled = false; note.disabled = false; }
  }, true);
  detail.append(el('label', { for: 'pt-feedback-text', text: 'Comentário escrito' }), note, recorder,
    el('label', { for: 'pt-feedback-video', text: 'Anexar vídeo de até 20 MB' }), file, submit, status);
  host.append(detail);
}
async function studentNotifications(host, row) {
  const open = location.hash === '#pt-notifications';
  const messages = el('div', { id: 'pt-notification-list', ...(open ? {} : { hidden: '' }) });
  const toggle = button('Notificações', () => {
    messages.hidden = !messages.hidden;
    toggle.setAttribute('aria-expanded', String(!messages.hidden));
  }, true);
  toggle.setAttribute('aria-controls', messages.id);
  toggle.setAttribute('aria-expanded', String(open));
  host.append(el('section', { class: 'card pt-record', id: 'pt-notifications' }, toggle, messages));
  const response = await A().from('personal_track_notifications').select('id,body,media_kind,media_path,read_at,created_at')
    .eq('enrollment_id', row.id).order('created_at', { ascending: false });
  if (response.error) { messages.append(el('p', { text: 'Não foi possível carregar as notificações.' })); return; }
  const unread = response.data.filter(item => !item.read_at).length;
  const updateLabel = count => { toggle.textContent = count ? 'Notificações (' + count + (count === 1 ? ' nova)' : ' novas)') : 'Notificações'; };
  let remainingUnread = unread;
  updateLabel(remainingUnread);
  if (!response.data.length) messages.append(el('p', { text: 'Nenhum feedback publicado.' }));
  for (const item of response.data) {
    const card = el('div', { class: 'card' }, el('p', { class: 'mini', text: new Date(item.created_at).toLocaleString('pt-BR') }),
      item.body ? el('p', { text: item.body }) : null);
    if (item.media_path) card.append(button(item.media_kind === 'audio' ? 'Abrir áudio' : 'Abrir vídeo', async event => {
      const control = event.currentTarget;
      control.disabled = true;
      const result = await A().storage().from(feedbackBucket).createSignedUrl(item.media_path, 600);
      if (result.error) { control.textContent = 'Falha ao abrir. Tentar novamente'; control.disabled = false; return; }
      control.replaceWith(el(item.media_kind, { controls: '', preload: 'metadata', src: result.data.signedUrl }));
    }));
    if (!item.read_at) card.append(button('Marcar como lido', async event => {
      const control = event.currentTarget;
      control.disabled = true;
      const update = await A().from('personal_track_notifications').update({ read_at: new Date().toISOString() }).eq('id', item.id).select('id').single();
      if (update.error) { control.disabled = false; control.textContent = 'Tentar marcar como lido'; return; }
      control.replaceWith(el('span', { class: 'mini', text: 'Lido' }));
      updateLabel(--remainingUnread);
      feedbackLoginNotice(A().uid());
    }));
    messages.append(card);
  }
}
async function feedbackLoginNotice(owner) {
  document.getElementById('pt-login-feedback')?.remove();
  const result = await A().from('personal_track_notifications').select('enrollment_id').is('read_at', null).limit(1).maybeSingle();
  if (result.error || A().uid() !== owner || !result.data) return;
  const bar = el('aside', { id: 'pt-login-feedback', class: 'note', 'aria-live': 'polite' },
    button('Notificações · novo feedback', () => {
      location.assign(link(result.data.enrollment_id) + '#pt-notifications');
      if (requested === result.data.enrollment_id && !document.getElementById('v-personal').hidden) {
        const section = document.getElementById('pt-notifications');
        const toggle = section?.querySelector('[aria-controls="pt-notification-list"]');
        if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
        section?.scrollIntoView({ block: 'start' });
      }
    }, true));
  document.getElementById('app')?.prepend(bar);
}

function a1Pilot(host, row) {
  const storage = 'eaub-a1-review-v1-' + row.id + '-' + A().uid();
  const day = 86400000;
  const cards = [
    ['help', 'Você pode me ajudar?', 'Can you help me?', 'Na loja, peça ajuda para encontrar algo.'],
    ['bag', 'Você pode me ajudar com esta bolsa?', 'Can you help me with this bag?', 'Reaproveite “Can you help me?” para falar de um objeto.'],
    ['check', 'Você pode verificar isto?', 'Can you check this?', 'Troque “help me” por “check this” para pedir uma verificação.'],
    ['brake', 'Você pode verificar o freio?', 'Can you check the brake?', 'Use o mesmo pedido para apontar uma peça na oficina.'],
    ['today', 'Você pode verificar o freio hoje?', 'Can you check the brake today?', 'Acrescente “today” ao pedido.'],
  ];
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(storage) || '{}') || {}; } catch {}
  const now = Date.now();
  const status = el('p', { class: 'mini', 'aria-live': 'polite' });
  const practice = el('div');
  const cardBox = el('div');
  const panel = el('details', { class: 'card pt-record' }, el('summary', { text: 'Piloto A1 · Flashcards e ditado' }),
    el('p', { text: 'Recupere palavras conhecidas e use-as em novos pedidos, da loja à oficina.' }), cardBox, practice, status);
  host.append(panel);
  const due = cards.filter(([id]) => progress[id]?.due <= now);
  const fresh = cards.filter(([id]) => !progress[id]);
  const queue = [...due.slice(0, 3), ...fresh.slice(0, 2)];
  if (queue.length < 5) queue.push(...due.slice(3, 3 + 5 - queue.length));
  function drawCard() {
    const next = queue.shift();
    cardBox.replaceChildren(el('h3', { text: 'Flashcards e revisão' }));
    if (!next) {
      cardBox.append(el('p', { text: 'Revisão do dia concluída. Você pode continuar no ditado.' }));
      return;
    }
    const [id, prompt, answer, context] = next;
    const details = el('details', null, el('summary', { text: 'Mostrar resposta' }), el('p', { lang: 'en', text: answer }),
      listenButton('Ouvir expressão', answer, 0.85, status));
    for (const [label, rating] of [['Ainda não lembro',0],['Lembro com ajuda',1],['Já domino',2]]) {
      details.append(button(label, () => {
        const streak = rating === 2 ? (progress[id]?.streak || 0) + 1 : 0;
        const interval = rating === 0 ? 0.25 : rating === 1 ? 1 : [3,7,14,30][Math.min(streak - 1,3)];
        progress[id] = { streak, due: Date.now() + interval * day };
        try { localStorage.setItem(storage, JSON.stringify(progress)); }
        catch { status.textContent = 'Não foi possível guardar a revisão neste navegador.'; }
        drawCard();
      }));
    }
    cardBox.append(el('p', { text: context }), el('strong', { text: prompt }), details);
  }
  drawCard();
  const target = 'Can you help me with this bag?';
  const input = el('textarea', { id: 'pt-a1-dictation', maxlength: 250, rows: 2 });
  const result = el('p', { 'aria-live': 'polite' });
  const tokens = value => value.toLowerCase().match(/[a-z]+/g) || [];
  practice.append(el('h3', { text: 'Ditado com sussurro' }),
    el('p', { text: 'Ouça o pedido, escreva o que entendeu e use a pista se travar.' }),
    listenButton('Ouvir frase', target, 0.82, status),
    listenButton('Sussurrar pista', 'with this bag', 0.72, status, 0.28),
    el('label', { for: 'pt-a1-dictation', text: 'Digite a frase em inglês' }), input,
    button('Conferir ditado', () => {
      const words = tokens(input.value);
      if (!words.length) { result.textContent = 'Digite uma tentativa primeiro.'; return; }
      const expected = tokens(target);
      result.textContent = words.join(' ') === expected.join(' ') ? 'Você acertou. Agora tente usar o pedido com outro objeto.' :
        'Compare com a frase: ' + target + ' Ouça de novo e tente reescrever.';
    }, true), result);
}

function student(host, row, records, material) {
  const lessons = material ? { ...catalog, ...material } : catalog;
  const first = sessionsFor(row);
  let current = first.find(id => !records.get(id)?.completed) || first[0];
  const pilot = Boolean(material) && row.id === missionEnrollment;
  const key = 'ea-suit-resume:' + A().uid() + ':' + row.id;
  let resume = {};
  if (pilot) {
    try { resume = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* storage unavailable */ }
  }
  function remember(change) {
    if (!pilot) return false;
    resume = { ...resume, ...change };
    try { localStorage.setItem(key, JSON.stringify(resume)); return true; } catch { return false; }
  }
  if (first.includes(resume.session) && !records.get(resume.session)?.completed) current = resume.session;
  let step = resume.session === current && [0, 2, 3, 4].includes(resume.step) ? resume.step : 0;
  let opened = !pilot, busy = false, recording = false;
  const order = pilot ? [0, 2, 3, 4] : [0, 1, 2, 3, 4];
  const name = index => pilot && index === 0 ? 'Leitura' : steps[index][0];
  const navigation = el('div'), body = el('div', { class: 'card' });
  const notice = el('p', { class: 'note', 'aria-live': 'polite' });
  host.append(el('h2', { text: row.plan_title }), navigation, body, notice, share(row));
  studentNotifications(host, row);
  if (location.hash === '#pt-notifications') {
    const messages = host.querySelector('#pt-notifications');
    messages.scrollIntoView({ block: 'start' });
  }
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
    current = id; step = index; opened = true;
    remember({ session: id, step });
    draw();
    if (pilot) body.querySelector('h3')?.focus();
  }
  function draw() {
    const id = current, data = lessons[id], progress = records.get(id);
    navigation.replaceChildren();
    summary(navigation, records, row);
    const keys = [...new Set([...first, ...records.keys(), id])].filter(key => lessons[key]);
    const list = el('div', { class: 'actions' }, keys.map((key, i) =>
      el('button', { type: 'button', class: key === id ? 'primary small' : 'ghost small',
        'aria-pressed': String(key === id), text: i < 4 ? 'Sessão ' + (i + 1) : lessons[key].title,
        onclick: () => select(key, 0) })));
    navigation.append(pilot ? el('details', null, el('summary', { text: 'Ver minha trilha' }), list) : list);
    if (!opened) {
      body.replaceChildren(el('h2', { text: data.title }), el('p', { text: data.goal }),
        el('p', { text: (data.minutes || 30) + ' min' }),
        button(resume.session === id ? 'Continuar de onde parei' : 'Começar sessão', () => select(id, step), true));
      return;
    }
    let remaining = data.minutes || 30;
    const times = steps.map(([_name, weight], index) => {
      const minutes = index === steps.length - 1 ? remaining : Math.max(1, Math.round(weight * (data.minutes || 30) / 30));
      remaining -= minutes;
      return minutes;
    });
    const controls = el('div', { class: 'actions' }, steps.map(([name], index) =>
      el('button', { type: 'button', class: step === index ? 'primary small' : 'ghost small',
        'aria-pressed': String(step === index), text: (index + 1) + '. ' + name + ' · ' + times[index] + ' min', onclick: () => select(id, index) })));
    const stage = order.indexOf(step);
    const exercise = el('div', { class: 'pt-exercise' }, el('h3', { tabindex: '-1',
      text: pilot ? 'Etapa ' + (stage + 1) + ' de 4 · ' + name(step) : name(step) }));
    body.replaceChildren(el('h2', { text: data.title }), el('p', { text: data.goal }), pilot ? '' : controls, exercise,
      el('div', { class: 'actions' },
        stage > 0 ? button('Etapa anterior', () => select(id, order[stage - 1])) : null,
        stage < order.length - 1 ? button('Próxima etapa: ' + name(order[stage + 1]), () => select(id, order[stage + 1]), true) : null));
    window.EAGalaxy?.after(body.firstElementChild, keys.map(key => !!records.get(key)?.completed), {
      current: keys.indexOf(id), sequence: row.id, label: 'Constelação da sua trilha', unit: 'sessões concluídas'
    });
    if (pilot && step === 0) {
      const earlier = lessons[first[first.indexOf(id) - 1]];
      if (earlier?.phrases?.length) exercise.append(el('p', { text: 'Antes de ler, tente lembrar como dizer: ' + earlier.phrases[0][1] }));
      exercise.append(el('h4', { text: 'Leia a conversa completa' }), ...data.dialogue.map(line => el('p', { text: line, lang: 'en' })));
    }
    if (!pilot && step === 0) exercise.append(el('p', { text: 'Tente lembrar uma expressão da sessão anterior. No primeiro dia, tente dizer uma saudação que já conhece.' }));
    if (step === 1 || (pilot && step === 0)) exercise.append(el('details', { open: '' }, el('summary', { text: 'Teoria e exemplos' }),
      el('p', { text: data.theory || 'Treine a expressão como um bloco. Numa situação parecida, preserve o começo da frase e mude a informação que você precisa comunicar.' }),
      el('p', null, el('strong', { text: 'Exemplo: ' }), el('span', { lang: 'en', text: data.phrases[0][0] }), ' — ', data.phrases[0][1]),
      el('p', { class: 'mini', text: 'Observe a expressão em inglês e o sentido em português. Depois, troque um detalhe para criar uma frase sua.' })));
    if (step === 1 || (pilot && step === 0)) exercise.append(el('ul', null, data.phrases.map(([en, pt]) => el('li', null,
      el('strong', { text: en, lang: 'en' }), ' — ', pt))),
      listenButton('Ouvir expressões', data.phrases.map(([en]) => en).join('. '), 0.85, notice));
    if (step === 2) exercise.append(el('p', { text: data.listen }),
      el('div', { class: 'actions' },
        listenButton('Ouvir diálogo', data.dialogue.join(' '), 1, notice),
        listenButton('Ouvir devagar', data.dialogue.join(' '), 0.7, notice)),
      el('details', null, el('summary', { text: 'Ver transcrição e resposta' }),
        data.dialogue.map(line => el('p', { text: line, lang: 'en' })), el('p', { text: data.answer })));
    if (step === 3) {
      const input = el('textarea', { id: 'pt-writing', rows: 4, maxlength: 1000 });
      input.value = (pilot ? resume.drafts?.[id] : null) ?? progress?.writing ?? '';
      const draftStatus = el('p', { class: 'mini', 'aria-live': 'polite' });
      if (pilot) input.addEventListener('input', () => {
        const stored = remember({ drafts: { ...resume.drafts, [id]: input.value } });
        draftStatus.textContent = stored ? 'Rascunho salvo neste aparelho.' : 'O aparelho não guardou o rascunho. Use Salvar escrita.';
      });
      const saveButton = button('Salvar escrita', async () => {
        if (busy) return;
        busy = true; input.disabled = true; saveButton.disabled = true;
        try { await save(id, { writing: input.value }); notice.textContent = 'Escrita salva na plataforma.'; }
        catch (error) { notice.textContent = 'A escrita não foi salva. Tente novamente.'; }
        finally { busy = false; input.disabled = false; saveButton.disabled = false; }
      }, true);
      exercise.append(el('p', { text: data.write }), el('label', { for: 'pt-writing', text: 'Sua resposta' }), input, saveButton, pilot ? draftStatus : '');
      submissionPanel(exercise, 'trilha-escrita-' + row.id + '-' + id, 'Enviar escrita para correção',
        () => !busy && input.value.trim() ? { draft: input.value.trim() } : null,
        locked => { busy = locked; input.disabled = locked; saveButton.disabled = locked; });
    }
    if (step === 4) {
      exercise.append(el('p', { text: data.speak }));
      const capture = el('div');
      exercise.append(capture);
      let audio;
      const sendAudio = submissionPanel(exercise, 'trilha-fala-' + row.id + '-' + id, 'Enviar áudio ao instrutor',
        () => !busy && !recording && audio?.blob ? { audio, draft: audio.text || data.speak } : null,
        locked => { busy = locked; capture.inert = locked; });
      sendAudio.hidden = true;
      window.JRN.recorder(capture, { label: 'Gravar resposta', target: data.phrases[0][0], maxSec: 120,
        onBusy: value => {
          recording = value;
          if (value) { audio = null; sendAudio.hidden = true; }
        }, onDone: result => {
          audio = { ...result, acc: null };
          sendAudio.hidden = !result.blob;
        } });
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
      if (pilot) exercise.append(el('p', { class: 'mini', text: 'Confira a confirmação de envio antes de concluir.' }));
      exercise.append(variety, el('div', { class: 'actions' }, material ? null : newPractice, button('Marcar sessão concluída', async () => {
        if (busy || recording) return;
        busy = true;
        try {
          await save(id, { completed: true });
          const next = pilot && first.find(option => !records.get(option)?.completed);
          if (next) {
            current = next; step = 0; opened = false;
            remember({ session: null, step });
          }
          draw();
          notice.textContent = 'Sessão concluída. Seu instrutor já pode acompanhar.';
        }
        catch (error) { notice.textContent = 'Não foi possível registrar a conclusão. Tente novamente.'; }
        finally { busy = false; }
      }, true)));
    }
  }
  draw();
  if (material && row.id === 'c6a99bd4-a7ab-46dd-864f-5c7ada7aaa32' && row.student_id === A().uid()) a1Pilot(host, row);
  if (material) return;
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
window.PERSONAL_TRACK = { onEnter, render, teacherList, missionCard };
})();
