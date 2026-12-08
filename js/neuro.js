/* English Adventure UB – vídeo curto de neurociência no início de cada trilha.
   Resume ideias de Barbara Oakley (aprender a aprender), Willem Levelt (como a fala é produzida)
   e Stephen Krashen (insumo compreensível e filtro afetivo), sempre ligadas ao uso na vida real. */
(function () {
  'use strict';
  const A = () => window.EAUB, el = (...a) => A().el(...a);
  const S = (e, h, t) => ({ e, h, t });
  const INTRO = {
    vocab: ['Palavras que aparecem quando você precisa', [
      S('🛒', 210, 'Na vida real, você precisa da palavra certa na hora de pedir, perguntar ou comprar. Não dez segundos depois.'),
      S('🧠', 260, 'Barbara Oakley mostra que lembrar vem de buscar a palavra na memória, não de reler a lista. Errar e tentar de novo fortalece o caminho.'),
      S('📅', 30, 'Por isso os cartões voltam em um, dois, quatro e oito dias. É a repetição espaçada: a palavra volta quando você ia esquecer.'),
      S('🧩', 170, 'Estude em blocos de dez palavras. Cada bloco pequeno o cérebro guarda inteiro. Oakley chama isso de chunking.'),
      S('😴', 230, 'Dormir fixa o que você viu. Cinco a dez minutos por dia vencem uma maratona no domingo.')]],
    listen: ['Entender quem fala de verdade', [
      S('☎️', 210, 'Na vida real ninguém fala devagar nem escolhe o sotaque. Você precisa entender mesmo assim.'),
      S('👂', 140, 'Stephen Krashen defende o insumo compreensível: ouvir algo um pouco acima do seu nível, com sentido, é o que faz a língua entrar.'),
      S('😌', 330, 'Ansiedade bloqueia. Krashen chama de filtro afetivo. Por isso aqui você pode ouvir de novo quantas vezes quiser, sem nota pública.'),
      S('🔁', 30, 'Ouça, tente responder, ouça de novo. Buscar a resposta na memória ensina mais do que apenas ouvir.'),
      S('🌍', 170, 'Com o tempo você reconhece sotaques e ritmos diferentes, e deixa de depender de legendas.')]],
    write: ['Escrever com clareza e confiança', [
      S('📧', 210, 'Na vida real você escreve e-mails, mensagens e relatórios. Um texto claro abre portas de trabalho e estudo.'),
      S('🧠', 260, 'Oakley explica dois modos do cérebro: o focado, que escreve, e o difuso, que organiza ideias quando você descansa. Use os dois.'),
      S('✍️', 40, 'Escreva um rascunho sem medo, pare, volte depois e corrija. O cérebro melhora o texto quando você se afasta dele.'),
      S('🧩', 170, 'Aprenda frases prontas, os chunks. Eles liberam sua atenção para as ideias, em vez de gramática palavra por palavra.'),
      S('📈', 140, 'Cada texto novo sobe um degrau pequeno. Você sente o avanço, e isso mantém a motivação.')]],
    speak: ['Falar no tempo da conversa', [
      S('🗣️', 210, 'Na vida real a conversa não espera. Você precisa pensar, montar a frase e falar em poucos segundos.'),
      S('⚙️', 280, 'Willem Levelt descreve a fala em três etapas: decidir o que dizer, achar palavras e gramática, e mover a boca. Tudo isso muito rápido.'),
      S('🎙️', 30, 'A prática repetida torna cada etapa automática. Por isso você grava, ouve e tenta de novo, em voz alta.'),
      S('😌', 330, 'Krashen lembra que o medo de errar fecha a porta. Errar aqui é parte do treino e ninguém está julgando.'),
      S('📈', 140, 'A pronúncia melhora em passos pequenos. Compare com o modelo, ajuste uma coisa por vez e comemore o avanço.')]],
    guide: ['Criar o seu próprio texto e falar', [
      S('💼', 210, 'Na vida real ninguém lê um roteiro pronto. Você precisa dizer o que pensa, com suas palavras.'),
      S('⚙️', 280, 'Levelt mostra que falar começa com uma ideia, não com palavras. Por isso você primeiro escreve a sua ideia, mesmo simples.'),
      S('🤫', 330, 'A IA sussurra palavras e frases quando você trava. Krashen chama de ajuda um pouco acima do nível, sem pressão.'),
      S('🔁', 30, 'Você compara o seu texto com a versão melhorada, fala em voz alta e grava. Depois grava um vídeo para o instrutor avaliar.'),
      S('🏆', 140, 'Esse caminho, escrever, melhorar, falar e receber feedback, é o que faz você conversar sem decorar.')]],
    echo: ['Ouvir, entender e falar, degrau por degrau', [
      S('📺', 210, 'Na vida real você entende primeiro, depois responde. Aqui o caminho é o mesmo: ouvir, entender, falar.'),
      S('👂', 140, 'Krashen defende ouvir algo um pouco acima do seu nível. Cada texto é só um degrau mais difícil que o anterior.'),
      S('🪜', 170, 'Oakley recomenda pedaços pequenos que crescem. Por isso os textos começam com duas frases e chegam a um parágrafo.'),
      S('🎙️', 30, 'Depois de entender, você repete o texto em voz alta e grava. Falar o que acabou de ouvir treina boca e memória juntas.'),
      S('📈', 260, 'Você vê o número de palavras que já falou crescer. Sentir o progresso mantém você estudando.')]],
    cert: ['Provas sem surpresa', [
      S('🎓', 210, 'Na vida real uma prova abre vagas de trabalho, bolsa e viagem. Conhecer o formato tira o susto.'),
      S('🧠', 260, 'Oakley alerta para a ilusão de saber: reler dá sensação de domínio. Testar a si mesmo mostra o que você realmente sabe.'),
      S('⏱️', 30, 'Treinar com o tempo contado deixa a prova familiar. Sob pressão, o cérebro usa o que já ficou automático.'),
      S('📅', 140, 'Estude em dias espaçados, não na véspera. A memória de longo prazo se forma entre as sessões.'),
      S('✅', 170, 'Confirme sempre no site oficial do exame. Formatos e notas mudam.')]],
    gringo: ['Entender como falam de verdade', [
      S('😎', 210, 'Na vida real os gringos usam gírias, contrações e falam rápido. O livro nem sempre mostra isso.'),
      S('👂', 140, 'Krashen mostra que a língua se adquire com insumo real e com sentido. Por isso as lições usam falas naturais.'),
      S('🧩', 170, 'Frases como gonna e wanna são chunks. O cérebro aprende o conjunto, não palavra por palavra.'),
      S('🔁', 30, 'Ouça a versão rápida, depois a lenta, e repita. Oakley chama de prática deliberada.'),
      S('😌', 330, 'Sem pressa e sem medo: aqui você pode errar a gíria até acertar.')]],
    neuro: ['Estudar do jeito que o cérebro gosta', [
      S('🧠', 260, 'Na vida real você tem pouco tempo. Estudar do jeito certo vale mais do que estudar mais horas.'),
      S('🎯', 30, 'Barbara Oakley ensina: alterne foco e descanso, divida em blocos pequenos e teste a si mesmo.'),
      S('📅', 140, 'A repetição espaçada combate o esquecimento. Cada revisão no momento certo dura mais.'),
      S('👂', 210, 'Krashen acrescenta: ouvir e ler algo compreensível, um pouco acima do seu nível, é o que faz a língua crescer.'),
      S('⚙️', 280, 'Levelt completa: falar é uma habilidade, e habilidades se treinam com prática repetida.')]],
    exam: ['Treinar sob tempo e pressão', [
      S('⏱️', 210, 'Na vida real as provas e entrevistas têm hora para acabar. Treinar com relógio prepara a cabeça.'),
      S('🧠', 260, 'Oakley mostra que testar a si mesmo ensina mais do que reler. O simulado é um teste de memória e de calma.'),
      S('😌', 330, 'Pressão demais bloqueia. Krashen chama de filtro afetivo. Respire, leia a pergunta e responda o que sabe primeiro.'),
      S('🔍', 30, 'Depois da prova, veja o gabarito. Entender o erro é onde mais se aprende.'),
      S('📈', 140, 'Repita o simulado depois de alguns dias. A diferença de nota mostra seu avanço real.')]],
    roleplay: ['Ensaiar situações reais', [
      S('🎭', 210, 'Na vida real as situações se repetem: pedir informação, comprar, ligar. Ensaiar antes tira o medo.'),
      S('⚙️', 280, 'Levelt explica que a fala usa frases e palavras prontas. Quanto mais você ensaia, mais rápido elas saem.'),
      S('🧩', 170, 'Você escreve, traduz, ouve, digita e fala. Cada passo usa um caminho diferente da memória.'),
      S('😌', 330, 'Krashen lembra: ambiente sem julgamento reduz a ansiedade. Treinar aqui é o ensaio, a conversa real vem depois.'),
      S('🏆', 140, 'Quando a cena real chegar, as frases já estarão prontas.')]],
    alex: ['Conversar de verdade por telefone', [
      S('📞', 210, 'Na vida real, ao telefone você não vê o rosto nem tem tempo para pensar. É o teste mais exigente da fala.'),
      S('⚙️', 280, 'Levelt mostra que a fala acontece em milissegundos. Por isso você treina as 12 ligações até ficarem automáticas.'),
      S('🧠', 260, 'Oakley recomenda prática deliberada: repetir a mesma situação, melhorando um detalhe por vez.'),
      S('😌', 330, 'Krashen avisa que a ansiedade atrapalha. Se errar, respire e tente de novo. É treino.'),
      S('🏆', 140, 'Quando você resolve um problema por telefone em inglês, está pronto para a vida real.')]],
    hang: ['Papo entre amigos', [
      S('🍕', 210, 'Na vida real a conversa com amigos é rápida, cheia de gírias e piadas. É onde você mais cresce.'),
      S('👂', 140, 'Krashen defende ouvir conversa real, compreensível e interessante. Assunto de que você gosta fica na memória.'),
      S('🧩', 170, 'Oakley lembra dos chunks: pedaços de frase que o cérebro usa inteiros, como you know what I mean.'),
      S('🗣️', 280, 'Levelt mostra que a prática torna a fala mais rápida. Responda em voz alta, mesmo que a resposta seja simples.'),
      S('😌', 330, 'Sem nota e sem medo. A ideia é entrar na conversa.')]]
  };
  let timer = null, tok = 0;
  const stop = () => { tok++; clearTimeout(timer); try { A().stopSpeech(); } catch (e) { /* ok */ } };
  const seenKey = k => 'eaub-neuro-' + k;
  const seen = k => { try { return localStorage.getItem(seenKey(k)) === '1'; } catch (e) { return false; } };
  const mark = k => { try { localStorage.setItem(seenKey(k), '1'); } catch (e) { /* ok */ } };

  function player(host, kind, onClose) {
    const [name, scenes] = INTRO[kind];
    const box = el('div', { class: 'vid neurovid', role: 'region', 'aria-label': 'Vídeo: ' + name });
    const top = el('div', { class: 'vid-top', text: '🎬 ' + name }), sc = el('div', { class: 'vid-sc', 'aria-hidden': 'true' }), cap = el('div', { class: 'vid-cap', 'aria-live': 'polite' });
    const bar = el('div', { class: 'vid-bar' }, el('i')), ctl = el('div', { class: 'actions vid-ctl' });
    const pp = el('button', { class: 'ghost small', type: 'button', text: '⏸ Pausar' }), sk = el('button', { class: 'ghost small', type: 'button', text: 'Fechar', onclick: () => { stop(); mark(kind); onClose(); } });
    ctl.append(pp, sk); box.append(top, sc, cap, bar, ctl); host.append(box);
    let i = 0, paused = false, myTok = ++tok;
    const go = () => {
      if (myTok !== tok) return;
      if (i >= scenes.length) { mark(kind); cap.textContent = 'Pronto! Agora é com você.'; sc.textContent = '✅'; bar.firstChild.style.width = '100%'; pp.textContent = '↻ Ver de novo'; pp.onclick = () => { i = 0; paused = false; pp.textContent = '⏸ Pausar'; pp.onclick = toggle; go(); }; return; }
      const s = scenes[i]; box.style.setProperty('--h', s.h); sc.textContent = s.e; cap.textContent = s.t; bar.firstChild.style.width = Math.round(i / scenes.length * 100) + '%';
      let moved = false; const next = () => { if (moved || myTok !== tok) return; moved = true; clearTimeout(timer); i++; if (!paused) timer = setTimeout(go, 500); else pendingNext = true; };
      pendingNext = false; clearTimeout(timer);
      timer = setTimeout(next, Math.max(5000, s.t.length * 95));
      try { A().speakLang(s.t, 'pt-BR', 0.95, { end: next }); } catch (e) { /* o temporizador segue */ }
    };
    let pendingNext = false;
    const toggle = () => { paused = !paused; pp.textContent = paused ? '▶ Continuar' : '⏸ Pausar'; if (paused) { try { A().stopSpeech(); } catch (e) { /* ok */ } } else { if (pendingNext) { pendingNext = false; go(); } else { i = Math.max(0, i); go(); } } };
    pp.onclick = toggle; go();
  }

  function intro(root, t) {
    const k = t.kind; if (!INTRO[k] || (window.APP_CONFIG && window.APP_CONFIG.VIDEO === false)) return;
    const host = el('div', { class: 'neuro-intro' }); root.append(host);
    const label = INTRO[k][0];
    const idle = () => { host.textContent = ''; host.append(el('div', { class: 'neuro-card' }, el('div', null, el('b', { text: '🧠 ' + (seen(k) ? 'Rever o vídeo desta trilha' : 'Antes de começar: por que isto funciona') }), el('div', { class: 'mini', text: label + ' · cerca de 1 minuto · Oakley, Levelt e Krashen' })), el('button', { class: seen(k) ? 'ghost small' : 'primary small', type: 'button', text: '▶ Assistir', onclick: () => { host.textContent = ''; player(host, k, idle); } }))); };
    idle();
  }
  window.NEURO = { intro, stop, INTRO };
})();
