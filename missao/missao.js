window.missao=(nome,inicial,onSave=()=>{})=>{
const CAL='https://cal.com/lockinaprendaingles/small-talking';
const com=o=>typeof o==='string'?o.replaceAll('@@',()=>nome):Array.isArray(o)?o.map(com):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,com(v)])):o;
document.getElementById('nome').textContent=nome;
const W=com([
{t:'Quem eu sou',sound:'R e H',pairs:[['red','head'],['rat','hat'],['right','height']],
 how:['H: é o mesmo sopro do R de “rato”. Diga “rato” e use esse começo em happy e house.','R: a língua recua e não encosta no céu da boca. O importante é read não soar como “head”.'],
 say:['happy','house','read','a happy house'],
 text:['Hello, I’m Sister @@.','I’m from Brazil.','I’m happy to be here.','I live with the sisters.','Our house is near the church.','Every morning, we pray and read.'],
 rooms:['Portão: você acena e diz seu nome.','Jardim: uma bandeira do Brasil enorme.','Porta: um sorriso do tamanho da parede.','Sala: todas as irmãs num sofá só.','Janela: a igreja encosta na casa.','Capela: os livros rezam sozinhos.'],
 days:[
 {n:'Dizer meu nome',l:[0,2],tip:'I’m é I am. Em português dizemos “sou do Brasil”, sem o “eu”. Em inglês, o I nunca some: I’m from Brazil.',q:[['Que palavra ela diz antes do nome?','Sister','Mother','Teacher'],['Como ela diz de onde é?','I’m from Brazil.','I live in Brazil.','I love Brazil.']],x:[['I’m…','Eu sou…',['Sister','I’m Sister @@.','Hello, I’m Sister @@.'],'Diga seu nome e algo que você é.'],['I’m from…','Sou de…',['Brazil','from Brazil','I’m from Brazil.'],'Diga de onde você é e de onde é uma irmã da comunidade.'],['Nice to meet you.','Prazer em conhecer você.',['nice','nice to meet you','Hello, nice to meet you.'],'Cumprimente alguém que você acabou de conhecer.']]},
 {n:'Dizer onde moro',l:[2,4],tip:'“Sou” e “estou” são iguais em inglês: I’m a sister. I’m happy. Uma forma só para as duas ideias.',q:[['Como ela diz que está feliz?','I’m happy to be here.','I’m happy to see you.','I’m happy to help.'],['O que ela conta sobre as irmãs?','Mora com elas','Trabalha com elas','Viaja com elas']],x:[['I’m happy…','Estou feliz…',['happy','I’m happy','I’m happy to be here.'],'Diga como você está hoje.'],['I live with…','Moro com…',['live','I live with','I live with the sisters.'],'Diga com quem você mora.'],['our house','nossa casa',['house','our house','Our house is big.'],'Diga como é a casa de vocês.']]},
 {n:'Minha apresentação',l:[0,6],tip:'Para continuar uma conversa, diga uma frase e devolva a pergunta: I’m from Brazil. And you?',q:[['O que fica perto da igreja?','A casa','A escola','O mercado'],['Quais são as duas ações de toda manhã?','Rezar e ler','Rezar e comer','Rezar e cantar']],x:[['near the church','perto da igreja',['church','near the church','Our house is near the church.'],'Diga o que fica perto da sua casa.'],['We pray.','Nós rezamos.',['pray','we pray','We pray every morning.'],'Diga algo que vocês fazem todo dia.'],['And you?','E você?',['you','And you?','I’m from Brazil. And you?'],'Diga algo sobre você e devolva a pergunta.']]}],
 ask:['What is your name?','Where are you from?','Who do you live with?']},
{t:'Pedir ajuda no caminho',sound:'Consoante no fim',pairs:[['rock','rocky'],['luck','lucky'],['hand','handy']],
 how:['Feche a consoante e pare. Não solte um “i” no fim: help, e não “helpi”.','Coloque a mão perto da boca: em stop, o ar para de uma vez.'],
 say:['help','stop','I need help','stop here'],
 text:['Excuse me, I need help.','This is the address.','Is it far?','Can you stop here, please?','How much is it?','Thank you. God bless you.'],
 rooms:['Portão: você levanta a mão pedindo ajuda.','Jardim: um endereço escrito na grama.','Corredor: um corredor que não acaba.','Cozinha: uma placa de “pare” no fogão.','Mesa: uma torre de moedas.','Capela: uma bênção e um abraço.'],
 days:[
 {n:'Pedir ajuda',l:[0,2],tip:'I need + o que falta: I need help. I need water. Uma frase curta e clara resolve muita coisa.',q:[['Do que ela precisa?','De ajuda','De comida','De um telefone'],['O que ela mostra?','O endereço','O passaporte','O dinheiro']],x:[['Excuse me.','Com licença.',['me','excuse me','Excuse me, sir.'],'Chame a atenção de alguém na rua.'],['I need…','Eu preciso de…',['need','I need help','Excuse me, I need help.'],'Diga 2 coisas de que você precisa numa viagem.'],['This is…','Este é…',['this','this is','This is the address.'],'Mostre um objeto e diga o que é.']]},
 {n:'Conversar com o motorista',l:[2,4],tip:'Para perguntar, inverta: It is far vira Is it far? O tom da voz sobe no fim.',q:[['O que ela quer saber primeiro?','Se é longe','Se é seguro','Se é caro'],['O que ela pede?','Para parar aqui','Para ir mais rápido','Para esperar']],x:[['Is it far?','É longe?',['far','it is far','Is it far?'],'Pergunte se um lugar é longe.'],['Can you…?','Você pode…?',['can','can you help','Can you help me?'],'Peça algo simples a alguém.'],['stop here','parar aqui',['stop','stop here','Can you stop here, please?'],'Peça para o motorista parar.']]},
 {n:'Pagar e entender',l:[0,6],tip:'Não entendeu? Repita o que ouviu, como pergunta: Fifty? A pessoa confirma ou corrige.',q:[['O que ela pergunta no fim da corrida?','O preço','A hora','O nome da rua'],['Como ela se despede?','Agradece e abençoa','Pede desculpas','Pede ajuda']],x:[['How much is it?','Quanto custa?',['much','how much','How much is it?'],'Pergunte o preço de algo.'],['Could you say that again, please?','Pode repetir, por favor?',['again','say that again','Could you say that again, please?'],'Imagine que não ouviu bem. Peça para repetir.'],['More slowly, please.','Mais devagar, por favor.',['slowly','more slowly','More slowly, please.'],'Diga que seu inglês é novo e peça calma.']]}],
 ask:['Can I help you, Sister?','Where do you want to go?','It is two hundred shillings. Did you understand?']},
{t:'Meu dia na missão',sound:'I curto e I longo',pairs:[['ship','sheep'],['sit','seat'],['fill','feel']],
 how:['Longo, como em meet e eat: sorria e estique o som.','Curto, como em sister e visit: relaxe a boca. O som fica entre o “i” e o “ê”.'],
 say:['meet','eat','sister','visit people'],
 text:['We get up early and pray.','Then we eat together.','In the morning, I visit people.','I meet children and their families.','Last Sunday, I visited a sick woman.','We prayed together, and she was happy.'],
 rooms:['Quarto: um galo canta dentro do armário.','Refeitório: uma mesa que atravessa a parede.','Porta: uma fila de pessoas sorrindo.','Jardim: crianças pulam corda com as famílias.','Sala: um calendário no domingo e uma senhora deitada.','Capela: mãos juntas e um sorriso.'],
 days:[
 {n:'O começo do dia',l:[0,2],tip:'Then liga uma ação à outra, como “depois”: We pray. Then we eat.',q:[['O que elas fazem logo ao levantar?','Rezam','Comem','Saem'],['Como elas comem?','Juntas','Em silêncio','Lá fora']],x:[['We get up early.','Levantamos cedo.',['early','get up early','We get up early.'],'Diga a que horas vocês levantam.'],['then','depois',['then','then we eat','We pray. Then we eat.'],'Diga 2 coisas em ordem, com then.'],['together','juntas',['together','eat together','We eat together.'],'Diga algo que vocês fazem juntas.']]},
 {n:'Encontrar pessoas',l:[2,4],tip:'Visit é ir ver alguém. Meet é encontrar ou conhecer: I visit families. I meet new people.',q:[['O que ela faz de manhã?','Visita pessoas','Dá aulas','Cozinha'],['Quem ela encontra?','Crianças e famílias','Só idosos','Os motoristas']],x:[['in the morning','de manhã',['morning','in the morning','In the morning, I pray.'],'Diga o que você faz de manhã.'],['I visit…','Eu visito…',['visit','I visit people','In the morning, I visit people.'],'Diga quem você visita.'],['I meet…','Eu encontro…',['meet','I meet children','I meet children and their families.'],'Diga quem você quer conhecer no Quênia.']]},
 {n:'Contar uma visita',l:[0,6],tip:'Para contar o que já passou, visit vira visited. I’m vira I was: She was happy.',q:[['O que elas fizeram durante a visita?','Rezaram','Comeram','Cantaram'],['Quem estava doente?','Uma mulher','Uma criança','Uma irmã']],x:[['last Sunday','domingo passado',['Sunday','last Sunday','Last Sunday, I prayed.'],'Diga algo que fez no domingo passado.'],['I visited…','Eu visitei…',['visited','I visited a woman','Last Sunday, I visited a woman.'],'Diga quem você visitou.'],['She was happy.','Ela ficou feliz.',['happy','she was happy','We prayed, and she was happy.'],'Diga como uma pessoa estava.']]}],
 ask:['What do you do in the morning?','Who do you visit?','What did you do last Sunday?']},
{t:'Minha missão',sound:'Os três sons juntos',pairs:[['red','head'],['rock','rocky'],['ship','sheep'],['right','height'],['luck','lucky'],['sit','seat']],
 how:['Nada novo nesta semana. Perceba qual dos três sons ainda confunde você e conte ao instrutor.'],
 say:['a happy house','I need help','I visit people'],
 text:['Hello, I’m Sister @@, and I’m from Brazil.','I live with the sisters, near the church.','We get up early, pray and eat together.','In the morning, I visit people.','My English is new. Please speak slowly.','I’m happy to be here in Kenya.'],
 rooms:['Portão: você acena com a bandeira.','Sala: as irmãs e a igreja na janela.','Refeitório: o galo na mesa enorme.','Porta: a fila de pessoas sorrindo.','Corredor: uma tartaruga dá aula de inglês.','Capela: o sorriso gigante e o mapa do Quênia.'],
 days:[
 {n:'Juntar quem eu sou',l:[0,2],tip:'Sem palavras novas. And junta duas frases que você já sabe: I’m a sister, and I’m from Brazil.',q:[['Que palavra junta o nome e o país?','and','but','because'],['O que ela diz logo depois das irmãs?','Que mora perto da igreja','Que está feliz','Que visita pessoas']],x:[['Nome e origem','Juntar com and',['I’m Sister @@.','I’m from Brazil.','I’m Sister @@, and I’m from Brazil.'],'Junte 2 frases sobre você com and.'],['Casa e lugar','Juntar com near',['I live with the sisters.','near the church','I live with the sisters, near the church.'],'Diga com quem e onde você mora, numa frase só.']]},
 {n:'Juntar o meu dia',l:[2,4],tip:'Para listar ações, diga o we uma vez só: We get up, pray and eat.',q:[['Quantas ações ela conta antes das visitas?','Três','Duas','Quatro'],['Quando ela visita pessoas?','De manhã','À noite','No domingo']],x:[['Três ações','Listar o que vocês fazem',['We get up early.','We get up early and pray.','We get up early, pray and eat together.'],'Liste 3 coisas do seu dia.'],['Visita e motivo','Juntar com because',['I visit people.','because I’m happy to help','I visit people, because I’m happy to help.'],'Diga algo que você faz e por quê, com because.']]},
 {n:'Minha história completa',l:[0,6],tip:'Avisar que você está aprendendo não é fraqueza. Ajuda a outra pessoa a falar com calma.',q:[['O que ela pede?','Para falar devagar','Para falar mais alto','Para repetir'],['Por que ela pede isso?','O inglês dela é novo','Ela está cansada','Há muito barulho']],x:[['Pedir calma','Avisar e pedir',['My English is new.','Please speak slowly.','My English is new. Please speak slowly.'],'Diga isso com a sua voz, sem ler.'],['Fechar bem','Terminar com alegria',['I’m happy.','I’m happy to be here.','I’m happy to be here in Kenya.'],'Termine sua apresentação do seu jeito.']]}],
 ask:['Tell me about you, Sister.','What do you do every day?','Tell me about last Sunday.','What is easier for you now?']}]);
const PT=com([
['Olá, eu sou a Irmã @@.','Sou do Brasil.','Estou feliz por estar aqui.','Moro com as irmãs.','Nossa casa fica perto da igreja.','Toda manhã, rezamos e lemos.'],
['Com licença, preciso de ajuda.','Este é o endereço.','É longe?','Você pode parar aqui, por favor?','Quanto custa?','Obrigada. Deus abençoe você.'],
['Levantamos cedo e rezamos.','Depois, comemos juntas.','De manhã, visito pessoas.','Encontro crianças e suas famílias.','No domingo passado, visitei uma mulher doente.','Rezamos juntas, e ela ficou feliz.'],
['Olá, eu sou a Irmã @@ e sou do Brasil.','Moro com as irmãs, perto da igreja.','Levantamos cedo, rezamos e comemos juntas.','De manhã, visito pessoas.','Meu inglês é novo. Por favor, fale devagar.','Estou feliz por estar aqui no Quênia.']]);
const $=i=>document.getElementById(i),flat=k=>k.flat(9).filter(x=>x!=null);
const E=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a)x==='text'?e.textContent=a[x]:x.startsWith('on')?e[x]=a[x]:a[x]!==false&&e.setAttribute(x,a[x]);e.append(...flat(k));return e};
let st=window.MissionSync.clean(inicial);
const save=()=>onSave(st);
const next=()=>{for(let i=0;i<20;i++)if(!st.done.includes(i))return i;return 19};
let cur=next(),blk=0;
const firstOpen=i=>{const b=st.blocks[i]||[];const k=[0,1,2].find(x=>!b.includes(x));return k==null||st.done.includes(i)?0:k};
blk=firstOpen(cur);
const B=(text,onclick,c='')=>E('button',{type:'button',text,onclick,class:c});
const clean=l=>l.replace(/ \/.*/,'').replace(/…/g,'');
/* Só vozes humanas conhecidas; o Mac também oferece vozes de efeito, ruins para treinar o ouvido. */
const GOOD=/Samantha|Daniel|Karen|Moira|Tessa|Allison|Ava|Tom\b|Susan|Aaron|Nicky|Google|Microsoft|Natural|Asilia|Chilemba/i;
const voices=()=>{const s=new Set;return(window.speechSynthesis?.getVoices()||[]).filter(x=>/^en[-_](KE|US|GB|AU|IE|ZA)/i.test(x.lang)&&GOOD.test(x.name)&&!s.has(x.name)&&s.add(x.name)).slice(0,4)};
window.speechSynthesis?.getVoices();
let turn=0;
/* Voz do instrutor: se houver áudio gravado para a frase, ele toca; senão, fala a voz do aparelho. */
let voz={clips:{},pares:[]},tocando=null,vez=0;
fetch('/audio/voz/manifest.json').then(r=>r.ok?r.json():null).then(m=>{if(m?.clips)voz={clips:m.clips,pares:m.pares||[]}}).catch(()=>{});
const vkey=t=>{let h=0x811c9dc5;for(const c of t.toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim()){h^=c.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')};
function calar(){vez++;if(tocando){tocando.pause();tocando=null}window.speechSynthesis?.cancel()}
/* No treino do ouvido só valem gravações reais, e só quando todas as palavras têm uma: vozes misturadas entregariam a resposta. */
const reais=ws=>ws.every(x=>voz.pares.includes(vkey(x)));
function say(lines,rate,out,treino){
 calar();const my=vez,fala=[...lines];
 (function prox(){
  if(my!==vez||!fala.length)return;
  const l=fala[0],k=vkey(clean(l)),arq=(!treino||reais(treino))&&voz.clips[k];
  if(!arq){let n=1;while(n<fala.length&&(treino||!voz.clips[vkey(clean(fala[n]))]))n++;aparelho(fala.splice(0,n),rate,out,prox);return}
  fala.shift();const a=tocando=new Audio('/audio/voz/'+arq);a.playbackRate=Math.max(.6,rate);
  let fim=false;const falhou=()=>{if(fim||my!==vez)return;fim=true;delete voz.clips[k];fala.unshift(l);prox()};
  a.onended=()=>{if(fim||my!==vez)return;fim=true;setTimeout(prox,350)};a.onerror=falhou;a.play().catch(falhou);
 })();
}
function aparelho(lines,rate,out,depois){if(!window.speechSynthesis){out.textContent='Este navegador não tem voz. Abra no Chrome ou no Safari.';return}const v=voices(),pick=v.length?v[turn++%v.length]:null;let falou=0;for(const l of lines){const u=new SpeechSynthesisUtterance(clean(l));u.lang=pick?.lang||'en-US';if(pick)u.voice=pick;u.rate=rate;u.onerror=e=>{if(!/interrupted|canceled/.test(e.error))out.textContent='O áudio não tocou. Verifique o volume ou tente outro navegador.'};if(++falou===lines.length)u.onend=()=>depois?.();speechSynthesis.speak(u)}}
const name=i=>i%5===3?'Revisão':i%5===4?'Conversa':W[i/5|0].days[i%5].n;
function map(){
 $('map').replaceChildren(...W.map((w,a)=>E('div',{class:'wk'},E('span',{text:w.t}),[0,1,2,3,4].map(d=>{const i=a*5+d,ok=st.done.includes(i);return E('button',{type:'button',class:ok?'ok':'','aria-current':i===cur?'step':false,'aria-label':'Semana '+(a+1)+', dia '+(d+1)+', '+name(i)+(ok?', feito':''),text:(ok?'✓ ':'')+(d===4?'Fala':d+1),onclick:()=>{$('map-details').open=false;go(i)}})}))));
 const count=st.done.length, target=next(), wi=target/5|0;
 $('done').textContent=count+' de 20 dias concluídos';
 $('week-status').textContent=count===20?'Trilha concluída':'Semana '+(wi+1)+' de 4';
 $('progress-meter').value=count;
 $('resume-label').textContent=count===20?'Parabéns! Você concluiu a missão.':W[wi].t+' · '+name(target);
 $('resume').textContent=count===20?'Revisar último dia':'Continuar aprendendo';
 $('resume').onclick=()=>{$('map-details').open=false;go(target)};

}
function go(i){calar();cur=i;blk=firstOpen(i);draw();$('s').querySelector('h2').focus({preventScroll:true});$('s').scrollIntoView()}
/* Treino do ouvido: 10 palavras; menos pares quando a última rodada foi difícil. */
function ear(w,wi){
 const box=E('div'),log=st.ear[wi]||(st.ear[wi]=[]);
 function intro(){const last=log.at(-1);box.replaceChildren(E('p',{text:last==null?'Ouça uma palavra e toque na que você ouviu. São 10 palavras. Ainda não precisa repetir.':'Última rodada: '+last+' de 10.'}),B(last==null?'Começar':'Nova rodada',run,'p'))}
 function run(){
  const last=log.at(-1),pairs=last==null||last>=8?w.pairs:last>=6?w.pairs.slice(0,2):w.pairs.slice(0,1);
  let n=0,hit=0;const miss={};
  /* Cada lado aparece 5 vezes, em ordem sorteada. */
  const sides=[0,0,0,0,0,1,1,1,1,1];for(let i=9;i>0;i--){const j=Math.random()*(i+1)|0;[sides[i],sides[j]]=[sides[j],sides[i]]}
  (function step(){
   const pr=pairs[n%pairs.length],right=pr[sides[n]],out=E('p',{role:'status'});let open=true;
   const opts=pr.map(x=>B(x,()=>{if(!open){say([x],.8,out,w.pairs.flat());return}open=false;const ok=x===right;if(ok)hit++;else miss[pr.join(' / ')]=(miss[pr.join(' / ')]||0)+1;
     opts[pr.indexOf(right)].classList.add('yes');if(!ok)opts[pr.indexOf(x)].classList.add('no');
     out.textContent=(ok?'Isso! Era ':'Era ')+right+'. Toque nas duas para comparar.';n++;
     box.append(B(n<10?'Próxima palavra':'Ver resultado',()=>n<10?step():end(),'p'));}));
   opts.forEach(o=>o.lang='en');
   box.replaceChildren(E('p',{class:'m',text:'Palavra '+(n+1)+' de 10'}),E('div',{class:'r'},B('Ouvir de novo',()=>say([right],.8,out,w.pairs.flat()))),E('div',{class:'pair'},opts),out);
   say([right],.8,out,w.pairs.flat());
  })();
  function end(){log.push(hit);const worst=Object.entries(miss).sort((a,b)=>b[1]-a[1])[0]?.[0];st.worst[wi]=worst||'';save();
   box.replaceChildren(...flat([E('p',{role:'status'},E('strong',{text:hit+' de 10. '}),hit>=8?'Seu ouvido já separa bem esses sons.':hit>=6?'Está chegando. A próxima rodada terá menos pares.':'Esse som ainda é novo para o seu ouvido. A próxima rodada terá um par só.'),worst?E('p',{text:'Par mais difícil: '+worst+'. Conte ao seu instrutor.'}):null,B('Nova rodada',run)]));}
 }
 intro();
 return box;
}
function quiz(list,i){
 const msg=E('p',{role:'status'}),f=E('form',{},list.map(([q,...o],n)=>E('fieldset',{},E('legend',{text:q}),[0,1,2].map(k=>(k+n+i+1)%3).map(k=>E('label',{class:'o'},E('input',{type:'radio',name:'q'+n,id:'q'+n+k,value:k,required:''}),o[k])))),E('button',{class:'p',text:'Conferir'}));
 let tries=0;
 return {f,msg,on:cb=>{f.onsubmit=e=>{e.preventDefault();const d=new FormData(f),wrong=list.filter((_,n)=>d.get('q'+n)!=='0');tries++;
  if(!wrong.length){msg.textContent='Você entendeu! Agora ouça de novo, lendo cada frase.';cb()}
  else if(tries<2)msg.textContent='Quase. Ouça mais uma vez, prestando atenção nisto: “'+wrong[0][0]+'” Depois, tente de novo.';
  else{msg.textContent='Tudo bem, é assim que o ouvido aprende. '+wrong.map(x=>x[0]+' '+x[1]+'.').join(' ')+' Procure isso no texto abaixo.';cb()}}}};
}
const line=(wi,k,msg)=>{const en=W[wi].text[k],pt=E('p',{class:'m',hidden:'',text:PT[wi][k]});
 const see=B('Ver em português',()=>{pt.hidden=!pt.hidden;see.textContent=pt.hidden?'Ver em português':'Esconder português'}),play=B('Ouvir',()=>say([en],.75,msg));play.setAttribute('aria-label','Ouvir: '+en);
 return E('div',{class:'line'},E('p',{lang:'en',text:en}),pt,E('div',{class:'r'},play,see))};
const cards=list=>list.map(([en,pt])=>E('details',{class:'w'},E('summary',{text:pt}),E('p',{lang:'en',text:en})));
const area=(id,label,rows=4)=>{const t=E('textarea',{id,rows,maxlength:1500});t.value=st.text[id]||'';t.oninput=()=>{st.text[id]=t.value;save()};return [E('label',{for:id,text:label}),t]};
function book(wi){
 const inp=E('input',{type:'datetime-local',id:'when'+wi});inp.value=st.when[wi]||'';inp.onchange=()=>{st.when[wi]=inp.value;save()};
 return E('div',{class:'call'},E('strong',{text:'Conversa da semana '+(wi+1)}),E('p',{text:'Marque agora para o fim da semana. Ter dia e hora ajuda a manter o ritmo.'}),E('a',{class:'b p',href:CAL,target:'_blank',rel:'noopener',text:'Agendar com o instrutor'}),E('p'),E('label',{for:'when'+wi,text:'Anote aqui o dia e a hora marcados'}),inp);
}
/* Da palavra à fala: ouvir cada degrau, dizer sem olhar e criar uma frase própria. */
function word([en,pt,steps,own],id,msg){
 const row=E('div',{class:'r'},steps.map(x=>{const b=B(x,()=>say([x],.75,msg));b.lang='en';return b}));
 const hide=B('Agora sem olhar',()=>{row.hidden=!row.hidden;hide.textContent=row.hidden?'Mostrar de novo':'Agora sem olhar'});
 return E('div',{class:'word'},E('h4',{lang:W[cur/5|0].t==='Minha missão'?'pt':'en',text:en}),E('p',{class:'m',text:pt}),row,hide,E('p'),area(id,'Crie a sua: '+own,2));
}
function missionGalaxy() {
 window.EAGalaxy?.after($('s').querySelector('h2'), Array.from({length:20},(_,i)=>st.done.includes(i)), {
  current:cur,sequence:'missao',label:'Constelação da missão',unit:'dias concluídos'
 });
}
function draw(){
 const wi=cur/5|0,d=cur%5,w=W[wi],msg=E('p',{role:'status'}),day=w.days[d],out=[],ok=st.done.includes(cur);
 const listen=l=>E('div',{class:'r'},B('Ouvir o texto',()=>say(l,.9,msg)),B('Ouvir devagar',()=>say(l,.65,msg)));
 const voice=()=>[E('ul',{},w.how.map(x=>E('li',{text:x}))),E('div',{class:'r'},w.say.map(x=>{const b=B(x,()=>say([x],.75,msg));b.lang='en';return b})),E('p',{class:'m',text:'Toque, ouça e repita 2 vezes cada uma, sem pressa.'})];
 out.push(E('p',{class:'m',text:'Semana '+(wi+1)+' · dia '+(d+1)+' · '+(d===4?'conversa':'30 min em 3 blocos')}),E('h2',{tabindex:'-1',text:d===3?'Contar “'+w.t+'” sem ler':d===4?'Conversa: “'+w.t+'”':day.n}));
 if(d===4){
  out.push(E('p',{text:'Hoje não há conteúdo novo. Você já ouviu, entendeu e ensaiou este texto.'}),book(wi),E('h3',{text:'Antes da conversa · 7 min'}),listen(w.text),E('p',{text:'Conte o texto uma vez em voz alta. Depois, conte a sua versão.'}),st.text['my'+wi]?E('p',{text:'Sua versão: '+st.text['my'+wi]}):null,
  E('h3',{text:'Na conversa'}),E('ol',{},['Conte o texto da semana com as suas palavras.','Conte a sua versão.','Responda às perguntas do instrutor.','Faça uma pergunta para ele também.'].map(x=>E('li',{text:x}))),
  E('h4',{text:'Se travar, use'}),E('ul',{},['Could you say that again, please?','More slowly, please.'].map(x=>E('li',{lang:'en',text:x}))),
  wi===3?E('p',{text:'Grave de novo 30 segundos falando de você. Ouça ao lado do primeiro áudio e perceba o que mudou.'}):null,
  E('h3',{text:'Depois da conversa'}),area('note'+wi,'O que saiu bem? O que você quer treinar mais?',3),msg,
  E('div',{class:'r'},B(ok?'Desmarcar este dia':'Conversa feita',()=>{if(ok)st.done=st.done.filter(x=>x!==cur);else st.done.push(cur);save();go(ok||cur===19?cur:next())},'p')));
  $('s').replaceChildren(...flat(out));missionGalaxy();map();return;
 }
 const names=d===3?[['Lembrar',8],['Contar',10],['Sua versão',12]]:[['Ouvir',10],['Praticar',12],['Falar',8]],did=st.blocks[cur]||[];
 out.push(E('div',{class:'tabs'},names.map(([n,m],k)=>E('button',{type:'button',class:did.includes(k)||ok?'ok':'','aria-current':k===blk?'step':false,'aria-label':n+' · '+m+' min'+(did.includes(k)||ok?', concluído':''),onclick:()=>{calar();blk=k;draw();$('s').querySelector('h2').focus({preventScroll:true})}},E('span',{text:(did.includes(k)||ok?'✓ ':k+1+'. ')+n}),E('small',{text:m+' min'})))));
 if(blk===0&&d<3){
  if(cur===0)out.push(E('p',{},E('strong',{text:'Antes de tudo: '}),'grave no celular 30 segundos falando de você em inglês. Pode ser pouco e com pausas. Guarde para ouvir na última semana.'));
  const lines=w.text.slice(...day.l),read=E('div',{hidden:''},E('h4',{text:'Leia e ouça cada frase'}),lines.map((_,k)=>line(wi,day.l[0]+k,msg))),q=quiz(day.q,cur);q.on(()=>{read.hidden=false});
  out.push(E('div',{class:'tip'},E('p',{},E('strong',{text:'Em 1 minuto: '}),day.tip)),E('h3',{text:'Ouça e entenda'}),E('p',{text:'Feche os olhos e ouça 2 vezes. Basta pegar a ideia geral. O texto aparece depois das perguntas.'}),listen(lines),q.f,q.msg,read,E('h3',{text:'Treine o ouvido: '+w.sound}),ear(w,wi));
 }
 if(blk===1&&d<3){
  out.push(E('p',{text:'Uma por vez: toque em cada parte, ouça e repita. Depois, diga sem olhar e crie a sua.'}),day.x.map((x,b)=>word(x,'w'+wi+d+b,msg)));
 }
 if(blk===2&&d<3){
  const old=[...(d?w.days[d-1].x:[]),...(wi&&W[wi-1]?W[wi-1].days[d].x:[])].filter(x=>!/^(Nome|Casa e|Três|Visita e|Pedir|Fechar)/.test(x[0]));
  if(old.length)out.push(E('h3',{text:'Lembre'}),E('p',{text:'Diga em inglês antes de abrir.'}),cards(old));
  out.push(E('h3',{text:'Solte a voz: '+w.sound}),voice(),E('h3',{text:'Diga as frases de hoje'}),E('p',{text:'Sem ler, diga em voz alta: '+(day.x.length)+' frases, uma de cada palavra que você treinou. Se quiser, grave no celular.'}),E('details',{},E('summary',{text:'Ver as frases'}),day.x.map(x=>E('p',{lang:'en',text:x[2][2]}))));
  if(d===0)out.push(book(wi));
 }
 if(blk===0&&d===3){const all=wi===3?W.slice(0,3).flatMap(a=>a.days.map(b=>b.x[1])):w.days.flatMap(x=>x.x);out.push(E('p',{text:'Diga em inglês antes de abrir. As que faltarem, repita 2 vezes.'}),cards(all));}
 if(blk===1&&d===3)out.push(E('p',{text:'Ouça o texto. Depois, caminhe pela casa na imaginação e diga a frase de cada cena antes de abrir.'}),listen(w.text),w.rooms.map((r,k)=>E('details',{class:'w'},E('summary',{text:r}),line(wi,k,msg))),E('p'),E('p',{text:'Agora conte tudo de uma vez, olhando só as cenas. Pode errar e continuar.'}));
 if(blk===2&&d===3)out.push(E('p',{text:'Conte o texto com a sua vida. Mude só o que não combina com você.'}),E('details',{},E('summary',{text:'Ver o texto da semana'}),w.text.map(l=>E('p',{lang:'en',text:l}))),area('my'+wi,'Escreva a sua versão. Frases curtas bastam.',6),E('p'),E('p',{text:'Agora diga em voz alta 2 vezes: a primeira lendo, a segunda sem ler. É esta versão que você vai contar na conversa.'}));
 out.push(msg,E('div',{class:'r'},B(ok?'Desmarcar este dia':[0,1,2].every(k=>k===blk||did.includes(k))?'Concluir o dia':'Bloco feito',()=>{
  if(ok){st.done=st.done.filter(x=>x!==cur);delete st.blocks[cur];st.short=st.short.filter(x=>x!==cur);save();go(cur);return}
  const b=st.blocks[cur]=[...new Set([...did,blk])];
  if(b.length===3){st.done.push(cur);save();go(next());return}
  save();go(cur);
 },'p'),!ok&&did.includes(1)?B('Dia difícil: encerrar por aqui',()=>{st.done.push(cur);st.short.push(cur);save();go(next())}):null,ok||did.length>1?null:E('p',{class:'m',text:'Faça uma pausa antes do próximo bloco, se quiser.'})));
 $('s').replaceChildren(...flat(out));missionGalaxy();map();
}
$('guide').replaceChildren(...W.flatMap((w,i)=>[E('h4',{text:'Semana '+(i+1)+': '+w.t+' · '+w.sound}),E('p',{lang:'en',text:w.text.join(' ')}),E('ul',{},w.ask.map(q=>E('li',{lang:'en',text:q})))]));
draw();
};

