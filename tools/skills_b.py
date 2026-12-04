from skills_a import Q

CERT = [
 {"id": "s-cert-01", "title": "TOEFL iBT", "pts": [
   "Aceito por mais de 13 mil instituições no mundo, usado sobretudo para estudar fora.",
   "Desde 21 de janeiro de 2026 a nota vai de 1 a 6, em passos de 0,5, e é alinhada ao CEFR (nota 5 em uma habilidade equivale a C1).",
   "Durante a transição, o relatório traz também uma nota equivalente na antiga escala 0 a 120.",
   "Quatro seções: Reading, Listening, Speaking e Writing. Reading e Listening são adaptativas."],
  "qs": [Q("Qual é a escala de notas do TOEFL iBT feita em 2026?", ["0 a 120", "1 a 6", "10 a 160"], 1, "A nova escala vai de 1 a 6, em passos de 0,5."),
         Q("Nota 5 em uma habilidade equivale a qual nível do CEFR?", ["A2", "B1", "C1"], 2, "Nota 5 = C1 naquela habilidade.")]},
 {"id": "s-cert-02", "title": "IELTS", "pts": [
   "Duas versões: Academic (estudar na universidade ou registro profissional) e General Training (migração, trabalho, cursos abaixo do nível superior).",
   "Duração total de 2h45: Listening 30 min, Reading 60 min, Writing 60 min e Speaking de 11 a 14 min.",
   "Cada seção recebe uma banda de 1 a 9, em inteiros ou meias bandas. A nota geral é a média.",
   "Speaking é uma conversa com um examinador, em três partes."],
  "qs": [Q("Qual versão do IELTS serve para migrar para um país de língua inglesa?", ["Academic", "General Training"], 1, "General Training é indicada para migração e trabalho."),
         Q("Qual a escala do IELTS?", ["Bandas de 1 a 9", "0 a 120", "10 a 990"], 0, "Bandas de 1 a 9, com meias bandas.")]},
 {"id": "s-cert-03", "title": "Cambridge English", "pts": [
   "É uma escada de exames, cada um ligado a um nível do CEFR: A2 Key, B1 Preliminary, B2 First, C1 Advanced e C2 Proficiency.",
   "Para quem está no A1 hoje, o primeiro alvo realista é o A2 Key, que mostra que você se comunica em situações simples.",
   "Testa as quatro habilidades: leitura, escrita, escuta e fala.",
   "Para jovens existem Pre A1 Starters, A1 Movers e A2 Flyers."],
  "qs": [Q("Qual exame Cambridge é o primeiro alvo de quem está no A1?", ["C1 Advanced", "A2 Key", "B2 First"], 1, "A2 Key é o primeiro da escada para adultos."),
         Q("O exame B2 First corresponde a qual nível?", ["A2", "B1", "B2"], 2, "First = B2.")]},
 {"id": "s-cert-04", "title": "Duolingo English Test", "pts": [
   "Teste feito online, em casa, com câmera, com cerca de 1 hora.",
   "Nota de 10 a 160, em passos de 5, e adaptativo: as perguntas mudam conforme seu desempenho.",
   "Além da nota geral, mostra quatro subnotas: Literacy, Comprehension, Conversation e Production.",
   "Resultado costuma sair em cerca de 2 dias. Confira se a sua instituição aceita."],
  "qs": [Q("Qual a escala do Duolingo English Test?", ["1 a 6", "10 a 160", "0 a 990"], 1, "De 10 a 160, de 5 em 5."),
         Q("Onde se faz o teste?", ["Só em centros presenciais", "Online, de casa", "Só por telefone"], 1, "É online, com câmera.")]},
 {"id": "s-cert-05", "title": "TOEIC", "pts": [
   "Foco em inglês de trabalho: e-mails, reuniões, avisos e conversas de escritório.",
   "O Listening & Reading tem 200 questões de múltipla escolha, 100 de cada seção, em cerca de 2 horas (45 min de escuta e 75 min de leitura).",
   "Nota total de 10 a 990; cada seção vai de 5 a 495. Não existe aprovado ou reprovado.",
   "Muito pedido por empresas e por algumas universidades como requisito de formatura."],
  "qs": [Q("Quantas questões tem o TOEIC Listening & Reading?", ["100", "200", "40"], 1, "São 100 de escuta e 100 de leitura."),
         Q("O TOEIC tem foco em qual contexto?", ["Trabalho", "Turismo", "Literatura"], 0, "É inglês de ambiente profissional.")]},
 {"id": "s-cert-06", "title": "Qual exame escolher?", "pts": [
   "Vai estudar fora de um país de língua inglesa: veja primeiro o que a instituição aceita (TOEFL, IELTS ou Duolingo).",
   "Quer provar inglês para o emprego: TOEIC ou Cambridge Business.",
   "Quer um certificado sem prazo e em etapas: Cambridge, do A2 Key ao C2 Proficiency.",
   "Sempre confirme formato, preço e notas mínimas no site oficial do exame, pois mudam com o tempo."],
  "qs": [Q("Qual a primeira coisa a fazer antes de escolher o exame?", ["Tirar a nota mais alta possível", "Ver qual exame a instituição ou empresa aceita", "Escolher o mais barato"], 1, "Quem pede o certificado decide qual exame vale.")]},
]

NEURO = [
 {"id": "s-neuro-01", "title": "Repetição espaçada", "txt": [
   "Rever uma palavra no momento em que você está quase esquecendo fortalece a memória mais do que rever cinco vezes seguidas.",
   "Por isso os cartões do app voltam em intervalos crescentes: no mesmo dia, depois de 1 dia, 2, 4 e 8 dias.",
   "Regra prática: poucos minutos todos os dias vencem uma maratona semanal."],
  "qs": [Q("Qual a melhor hora de rever uma palavra?", ["Logo depois de aprender, cinco vezes seguidas", "Quando você está quase esquecendo", "Só antes da prova"], 1, "A revisão no limite do esquecimento é a mais eficiente."),
         Q("O que rende mais?", ["Poucos minutos por dia", "Seis horas num só dia"], 0, "Prática distribuída ganha da maratona.")]},
 {"id": "s-neuro-02", "title": "Recuperar é aprender", "txt": [
   "Tentar lembrar a resposta antes de ver o texto ensina mais do que reler. Esforço de recuperação fixa a memória.",
   "É por isso que o modo desafio esconde a frase: você precisa buscar na memória o que ouviu.",
   "Errar na tentativa faz parte: o erro seguido da correção grava melhor."],
  "qs": [Q("Por que esconder a frase ajuda?", ["Deixa mais difícil sem motivo", "Obriga a buscar na memória, o que fixa melhor", "Poupa tempo"], 1, "O esforço de lembrar fortalece a memória."),
         Q("Errar na tentativa é...", ["Perda de tempo", "Parte do aprendizado", "Sinal de que deve parar"], 1, "Erro mais correção grava melhor.")]},
 {"id": "s-neuro-03", "title": "Sono e consolidação", "txt": [
   "Durante o sono o cérebro organiza o que foi estudado no dia. Estudar um pouco antes de dormir e rever de manhã ajuda.",
   "Dormir mal prejudica atenção e memória no dia seguinte.",
   "Sessões curtas e regulares com sono em dia superam noites viradas."],
  "qs": [Q("Quando ocorre boa parte da consolidação da memória?", ["Durante o sono", "Só durante a aula", "Durante o café"], 0, "O sono ajuda a organizar o que foi aprendido."),
         Q("Qual plano é melhor?", ["Estudar um pouco e dormir bem", "Virar a noite antes da prova"], 0, "Regularidade e sono vencem a noite em claro.")]},
 {"id": "s-neuro-04", "title": "Aprenda em blocos de frases", "txt": [
   "O cérebro guarda melhor blocos prontos (“I would like…”, “Can you help me?”) do que palavras soltas.",
   "Por isso as trilhas usam frases completas: você aprende vocabulário, gramática e ritmo juntos.",
   "Repita o bloco em voz alta e troque uma palavra: “I would like a coffee” vira “I would like a ticket”."],
  "qs": [Q("O que o cérebro guarda melhor?", ["Palavras soltas", "Blocos de frases prontas"], 1, "Blocos juntam vocabulário, gramática e ritmo."),
         Q("Como treinar um bloco?", ["Trocando uma palavra e repetindo em voz alta", "Só lendo em silêncio"], 0, "Variar o bloco fixa o padrão.")]},
 {"id": "s-neuro-05", "title": "Ouvir, falar e escrever juntos", "txt": [
   "Usar mais de um canal (ouvir, ver o texto, falar, digitar) cria várias pistas de memória para a mesma frase.",
   "Shadowing: ouça a frase e repita logo em seguida, imitando ritmo e entonação, até soar parecido.",
   "Ouvir vários sotaques treina o ouvido para o inglês real, que não é falado de um jeito só."],
  "qs": [Q("O que é shadowing?", ["Traduzir palavra por palavra", "Repetir logo depois de ouvir, imitando o ritmo", "Estudar à sombra"], 1, "Imitar ritmo e entonação logo após ouvir."),
         Q("Por que ouvir vários sotaques?", ["Para treinar o ouvido para o inglês real", "Para confundir"], 0, "Treina o ouvido para a variedade do inglês.")]},
 {"id": "s-neuro-06", "title": "Sessões curtas e foco", "txt": [
   "A atenção cai com o tempo. Sessões de 15 a 25 minutos, com pausas, costumam render mais do que uma hora seguida.",
   "Deixe o celular longe, escolha um horário fixo e use um gatilho (depois do café, por exemplo) para criar o hábito.",
   "Comemore pequenas metas: terminar uma trilha pequena motiva mais do que mirar só no fim."],
  "qs": [Q("Qual tamanho de sessão costuma render?", ["Curtas, com pausas", "Quatro horas sem parar"], 0, "Atenção cai; sessões curtas e regulares rendem."),
         Q("O que ajuda a criar o hábito?", ["Horário fixo e um gatilho", "Estudar quando lembrar"], 0, "Rotina com gatilho torna o hábito automático.")]},
]

def L(en): return {"en": en}

EXAMS = [
 {"id": "s-exam-01", "title": "Simulado A1 nº 1", "minutes": 10, "secs": [
   {"name": "Listening", "items": [
     {"audio": "Hello, my name is Tom. I am twenty years old. I live in London.", "q": "How old is Tom?", "o": ["Twelve", "Twenty", "Thirty"], "a": 1},
     {"audio": "The shop opens at nine and closes at six.", "q": "When does the shop close?", "o": ["At nine", "At six", "At seven"], "a": 1},
     {"audio": "I want a coffee with milk, please.", "q": "What does the person want?", "o": ["Tea", "Water", "Coffee with milk"], "a": 2},
     {"audio": "Turn right at the bank, then go straight.", "q": "Where do you turn right?", "o": ["At the bank", "At the park", "At the school"], "a": 0}]},
   {"name": "Reading", "items": [
     {"text": "Anna is a nurse. She works at a hospital. She starts work at eight and finishes at four.", "q": "Where does Anna work?", "o": ["At a school", "At a hospital", "At a bank"], "a": 1},
     {"text": "Anna is a nurse. She works at a hospital. She starts work at eight and finishes at four.", "q": "When does she finish work?", "o": ["At eight", "At four", "At six"], "a": 1},
     {"text": "Sam has a dog. The dog is small and brown. It likes to play in the park.", "q": "What color is the dog?", "o": ["Black", "White", "Brown"], "a": 2},
     {"text": "Sam has a dog. The dog is small and brown. It likes to play in the park.", "q": "Where does the dog play?", "o": ["In the park", "In the kitchen", "In the car"], "a": 0}]},
   {"name": "Grammar and vocabulary", "items": [
     {"q": "She ___ a teacher.", "o": ["am", "is", "are"], "a": 1},
     {"q": "I ___ two brothers.", "o": ["has", "have", "is"], "a": 1},
     {"q": "We go to school ___ bus.", "o": ["by", "at", "on"], "a": 0},
     {"q": "Choose the opposite of “big”.", "o": ["small", "tall", "fast"], "a": 0}]}]},
 {"id": "s-exam-02", "title": "Simulado A1 nº 2", "minutes": 10, "secs": [
   {"name": "Listening", "items": [
     {"audio": "My birthday is in May. I am going to have a party on Saturday.", "q": "When is the party?", "o": ["On Sunday", "On Saturday", "On Friday"], "a": 1},
     {"audio": "Please take one pill after lunch and one before bed.", "q": "When should you take the pills?", "o": ["After lunch and before bed", "Only in the morning", "Never"], "a": 0},
     {"audio": "It is cold and rainy today. Take an umbrella.", "q": "What is the weather like?", "o": ["Hot and sunny", "Cold and rainy", "Windy and warm"], "a": 1},
     {"audio": "The train to Leeds leaves from platform four at ten fifteen.", "q": "Which platform?", "o": ["Fourteen", "Forty", "Four"], "a": 2}]},
   {"name": "Reading", "items": [
     {"text": "Hotel Sol has fifty rooms. Breakfast is from seven to ten. There is a small pool in the garden.", "q": "When is breakfast?", "o": ["Seven to ten", "Ten to twelve", "Six to eight"], "a": 0},
     {"text": "Hotel Sol has fifty rooms. Breakfast is from seven to ten. There is a small pool in the garden.", "q": "Where is the pool?", "o": ["In the kitchen", "In the garden", "On the roof"], "a": 1},
     {"text": "Hi Lea! Let us go to the cinema on Friday. The movie starts at eight. See you! Bruno", "q": "Who wrote the message?", "o": ["Lea", "Bruno", "A teacher"], "a": 1},
     {"text": "Hi Lea! Let us go to the cinema on Friday. The movie starts at eight. See you! Bruno", "q": "What is the plan?", "o": ["Go to the cinema", "Cook dinner", "Study"], "a": 0}]},
   {"name": "Grammar and vocabulary", "items": [
     {"q": "Where ___ you from?", "o": ["is", "are", "am"], "a": 1},
     {"q": "He ___ coffee every morning.", "o": ["drink", "drinks", "drinking"], "a": 1},
     {"q": "There ___ a book on the table.", "o": ["is", "are", "have"], "a": 0},
     {"q": "Choose the correct word: “I ___ like fish.”", "o": ["don't", "doesn't", "isn't"], "a": 0}]}]},
 {"id": "s-exam-03", "title": "Simulado A1 nº 3", "minutes": 12, "secs": [
   {"name": "Listening", "items": [
     {"audio": "Excuse me, how much is this shirt? It is twenty dollars.", "q": "How much is the shirt?", "o": ["Twelve dollars", "Twenty dollars", "Two dollars"], "a": 1},
     {"audio": "I get up at seven, have breakfast, and go to work by bus.", "q": "How does the person go to work?", "o": ["By bus", "By car", "On foot"], "a": 0},
     {"audio": "My sister is a doctor. My brother is a driver.", "q": "What is the brother's job?", "o": ["Doctor", "Driver", "Teacher"], "a": 1},
     {"audio": "I have a room for two nights. My name is Peter Smith.", "q": "How many nights?", "o": ["One", "Two", "Three"], "a": 1}]},
   {"name": "Reading", "items": [
     {"text": "Rita lives in a small apartment. It has a kitchen, a bedroom and a bathroom. She likes the big window.", "q": "How many rooms are named?", "o": ["Two", "Three", "Five"], "a": 1},
     {"text": "Rita lives in a small apartment. It has a kitchen, a bedroom and a bathroom. She likes the big window.", "q": "What does Rita like?", "o": ["The big window", "The kitchen floor", "The garden"], "a": 0},
     {"text": "The bank opens at nine. It closes at five. It is closed on Sunday.", "q": "When is the bank closed?", "o": ["On Saturday", "On Sunday", "On Monday"], "a": 1},
     {"text": "The bank opens at nine. It closes at five. It is closed on Sunday.", "q": "When does the bank open?", "o": ["At nine", "At five", "At ten"], "a": 0}]},
   {"name": "Grammar and vocabulary", "items": [
     {"q": "My mother is ___ nurse.", "o": ["a", "an", "the two"], "a": 0},
     {"q": "They ___ playing soccer now.", "o": ["is", "are", "am"], "a": 1},
     {"q": "I would like ___ water, please.", "o": ["some", "any", "many"], "a": 0},
     {"q": "Choose the word for the day after Monday.", "o": ["Sunday", "Tuesday", "Friday"], "a": 1}]}]},
]
