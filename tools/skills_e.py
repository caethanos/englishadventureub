# Testes de nivelamento B2, C1 e C2: mais exigentes em leitura, escuta, escrita longa e fala.
from skills_d import Rq, Lq
W = lambda must: must
PLACE_HI = {
 "B2": {
  "read": [
   Rq("Although automation has eliminated many routine jobs, economists argue that it has also created new roles that demand creativity and interpersonal skills, which machines struggle to replicate.", "What do economists argue?", ["Automation only destroys jobs", "Automation also creates new kinds of jobs", "Machines replicate creativity easily"], 1),
   Rq("Although automation has eliminated many routine jobs, economists argue that it has also created new roles that demand creativity and interpersonal skills, which machines struggle to replicate.", "What does 'struggle to replicate' imply?", ["Machines find it hard to copy", "Machines refuse to copy", "Machines copy it perfectly"], 0),
   Rq("The council has postponed the vote on the new bridge until further studies assess its environmental impact. Supporters claim the delay is unnecessary, whereas opponents insist it is essential.", "Why was the vote postponed?", ["Lack of money", "To study the environmental impact", "The bridge was cancelled"], 1),
   Rq("The council has postponed the vote on the new bridge until further studies assess its environmental impact. Supporters claim the delay is unnecessary, whereas opponents insist it is essential.", "What does 'whereas' introduce?", ["A contrast", "A reason", "A result"], 0),
   Rq("Had the company invested in training earlier, it might have avoided the wave of resignations that followed the restructuring.", "What is implied?", ["The company trained staff early", "The company did not train staff early enough", "No one resigned"], 1)],
  "listen": [
   Lq("I'd have taken the job if the salary had been higher, but they weren't willing to negotiate, so I turned them down.", "Why did the speaker refuse the job?", ["The salary was too low and not negotiable", "The hours were long", "The office was far"], 0),
   Lq("The keynote speaker touched on three issues: rising costs, staff shortages and the pressure to digitise services.", "How many issues were mentioned?", ["Two", "Three", "Four"], 1),
   Lq("Frankly, I'm not convinced the new policy will make any difference, given how little consultation there was beforehand.", "What is the speaker's attitude?", ["Sceptical", "Enthusiastic", "Indifferent"], 0),
   Lq("We'll have to postpone the launch unless the supplier delivers the components by Thursday at the latest.", "What condition is mentioned?", ["Components must arrive by Thursday", "The launch is cancelled", "The supplier changed"], 0)],
  "write": {"task": "Write an opinion text: Should companies allow employees to work from home permanently? Give your opinion, two arguments, one counter-argument and a conclusion.", "pt": "Escreva um texto de opinião: as empresas devem permitir trabalho remoto permanente? Dê sua opinião, dois argumentos, um contra-argumento e uma conclusão.", "min": 90,
            "must": [{"label": "Opinião clara (I believe / In my view)", "re": "\\b(i believe|in my view|in my opinion|i think|i would argue)\\b"},
                     {"label": "Contra-argumento (however, although, while)", "re": "\\b(however|although|while|whereas|nevertheless|on the other hand)\\b"},
                     {"label": "Conclusão (overall, in conclusion)", "re": "\\b(overall|in conclusion|to sum up|all in all|ultimately)\\b"},
                     {"label": "Exemplo (for example, such as)", "re": "\\b(for example|for instance|such as)\\b"}]},
  "speak": ["Had I known the meeting was cancelled, I wouldn't have rushed here.", "On the one hand it saves time, but on the other it can feel isolating.", "I'd like to raise a concern about the timeline we agreed.", "Despite the setbacks, we managed to deliver on schedule."]},
 "C1": {
  "read": [
   Rq("The report cautions against interpreting the correlation as causation: while students who read more tend to score higher, the data cannot rule out that confident students simply read more.", "What does the report caution against?", ["Assuming reading causes higher scores", "Reading less", "Ignoring the data entirely"], 0),
   Rq("The report cautions against interpreting the correlation as causation: while students who read more tend to score higher, the data cannot rule out that confident students simply read more.", "What alternative explanation is offered?", ["Confident students read more", "Teachers favour readers", "Tests are easier"], 0),
   Rq("Far from being a spontaneous uprising, the protests were meticulously orchestrated by a coalition of unions that had been preparing for months.", "What is claimed about the protests?", ["They were carefully planned", "They were spontaneous", "They were small"], 0),
   Rq("Far from being a spontaneous uprising, the protests were meticulously orchestrated by a coalition of unions that had been preparing for months.", "'Far from being' signals that...", ["The opposite is true", "It is partly true", "It is unknown"], 0),
   Rq("Whilst the minister's pledge was warmly received, seasoned observers noted that similar commitments have, more often than not, quietly lapsed once the headlines faded.", "What do seasoned observers suggest?", ["Such pledges often fade away", "The pledge will be honoured", "The minister will resign"], 0)],
  "listen": [
   Lq("It's by no means a foregone conclusion; the outcome hinges on whether the two parties can bridge their differences before the deadline.", "What does the outcome depend on?", ["Whether the parties reconcile before the deadline", "The weather", "The judge's decision"], 0),
   Lq("I take your point, but I'd stop short of calling the policy a failure; it has, to be fair, delivered some modest gains.", "What is the speaker's position?", ["Partly agrees but avoids calling it a failure", "Fully agrees it failed", "Fully disagrees"], 0),
   Lq("The firm was on the brink of collapse until a last-minute investor stepped in and turned things around.", "What saved the firm?", ["A new investor", "A merger", "A loan from the government"], 0),
   Lq("Not only did she exceed expectations, but she also mentored three junior colleagues along the way.", "What else did she do?", ["Mentored colleagues", "Changed jobs", "Missed targets"], 0)],
  "write": {"task": "Write a short essay: To what extent should governments regulate artificial intelligence? Present a nuanced argument, acknowledge the opposing view, and use precise vocabulary.", "pt": "Escreva um ensaio curto: até que ponto os governos devem regular a inteligência artificial? Apresente um argumento com nuances, reconheça a visão oposta e use vocabulário preciso.", "min": 120,
            "must": [{"label": "Posição com nuance (to a large extent, arguably)", "re": "\\b(to a large extent|to some extent|arguably|largely|partly|to a degree)\\b"},
                     {"label": "Reconhecer a visão oposta (admittedly, critics)", "re": "\\b(admittedly|critics|opponents|it could be argued|granted|that said)\\b"},
                     {"label": "Conectores avançados (moreover, nevertheless)", "re": "\\b(moreover|furthermore|nevertheless|nonetheless|consequently|hence)\\b"},
                     {"label": "Conclusão", "re": "\\b(in conclusion|ultimately|to conclude|on balance|all things considered)\\b"}]},
  "speak": ["It's by no means a foregone conclusion that regulation will stifle innovation.", "I take your point, but I'd stop short of calling it a failure.", "Not only did she exceed expectations, but she also mentored her colleagues.", "The outcome hinges on whether both sides can bridge their differences."]},
 "C2": {
  "read": [
   Rq("The author's irony is so understated that it is easily mistaken for sincerity; only on a second reading does the sly condescension towards the narrator's own class become apparent.", "Why might a reader miss the irony?", ["It is very subtle", "It is very loud", "It is absent"], 0),
   Rq("The author's irony is so understated that it is easily mistaken for sincerity; only on a second reading does the sly condescension towards the narrator's own class become apparent.", "When does the condescension become apparent?", ["On a second reading", "In the first line", "Never"], 0),
   Rq("To dismiss the findings as mere artefacts of the methodology would be to overlook the fact that they have been replicated across three independent laboratories.", "Why is dismissing the findings unwise?", ["They were replicated independently", "They were never tested", "They are old"], 0),
   Rq("To dismiss the findings as mere artefacts of the methodology would be to overlook the fact that they have been replicated across three independent laboratories.", "'Mere artefacts' suggests the findings are...", ["An accident of the method", "Extremely important", "Widely cited"], 0),
   Rq("That the treaty survived at all was something of a minor miracle, given that neither signatory had any appetite for the concessions it demanded.", "What is the writer's view of the treaty's survival?", ["Surprising", "Inevitable", "Regrettable"], 0)],
  "listen": [
   Lq("One would be hard pressed to find a more compelling case for reform, which makes the government's reluctance all the more baffling.", "What is baffling to the speaker?", ["The government's reluctance", "The case for reform", "The public's reaction"], 0),
   Lq("Be that as it may, the committee is under no illusion that the process will be anything but protracted.", "What does the committee expect?", ["A lengthy process", "A quick result", "Immediate failure"], 0),
   Lq("She waxed lyrical about the restoration, though her enthusiasm seemed to wane once the costs came to light.", "What happened to her enthusiasm?", ["It faded when she saw the costs", "It grew", "It stayed the same"], 0),
   Lq("The merger, ostensibly a union of equals, was in practice a takeover by a larger and more aggressive rival.", "What does 'ostensibly' suggest?", ["Appearing to be, but not really", "Definitely", "Reluctantly"], 0)],
  "write": {"task": "Write a critical commentary: Is the pursuit of economic growth compatible with environmental sustainability? Construct a sophisticated argument, anticipate counterarguments, and vary sentence structure and register.", "pt": "Escreva um comentário crítico: a busca por crescimento econômico é compatível com a sustentabilidade ambiental? Construa um argumento sofisticado, antecipe contra-argumentos e varie estrutura e registro.", "min": 150,
            "must": [{"label": "Tese clara e ponderada", "re": "\\b(i would contend|it is my contention|this essay argues|i would argue|it seems to me|the case for)\\b"},
                     {"label": "Antecipar objeções", "re": "\\b(it might be objected|critics|sceptics|skeptics|one might argue|it could be argued|admittedly)\\b"},
                     {"label": "Vocabulário abstrato (paradigm, trade-off…)", "re": "\\b(paradigm|trade-off|tradeoff|inherent|unsustainable|decoupl\\w+|externalit\\w+|resilien\\w+)\\b"},
                     {"label": "Conclusão elaborada", "re": "\\b(in sum|all things considered|on balance|ultimately|to conclude|in conclusion)\\b"}]},
  "speak": ["Be that as it may, the committee is under no illusion that it will be easy.", "To dismiss the findings as mere artefacts would be to overlook the evidence.", "One would be hard pressed to find a more compelling case for reform.", "The merger, ostensibly a union of equals, was in practice a takeover."]},
}
