# Testes de nivelamento (4 habilidades, 4 seções de 8 min = 32 min) e sessões de Roleplay.
def Rq(text, q, o, a): return {"text": text, "q": q, "o": o, "a": a}
def Lq(audio, q, o, a): return {"audio": audio, "q": q, "o": o, "a": a}

PLACE = {
 "A2": {
  "read": [
   Rq("Last Saturday Maria went to the market with her mother. They bought fruit, bread and some cheese. It rained, so they took a taxi home.", "Why did they take a taxi?", ["It was late", "It rained", "The bags were light"], 1),
   Rq("Last Saturday Maria went to the market with her mother. They bought fruit, bread and some cheese. It rained, so they took a taxi home.", "What did they NOT buy?", ["Cheese", "Bread", "Meat"], 2),
   Rq("Dear Tom, I cannot come to your party on Friday because I have to work. Can we meet on Sunday instead? Best, Ben", "What does Ben want?", ["To cancel the job", "To meet on Sunday", "To go to the party"], 1),
   Rq("Dear Tom, I cannot come to your party on Friday because I have to work. Can we meet on Sunday instead? Best, Ben", "Why can't Ben come on Friday?", ["He is ill", "He has to work", "He is travelling"], 1),
   Rq("The museum is open from Tuesday to Sunday, from 10 a.m. to 6 p.m. Tickets cost eight pounds. Children under twelve are free.", "How much is a ticket for a nine-year-old?", ["Eight pounds", "Free", "Four pounds"], 1),
   Rq("The museum is open from Tuesday to Sunday, from 10 a.m. to 6 p.m. Tickets cost eight pounds. Children under twelve are free.", "When is the museum closed?", ["On Monday", "On Sunday", "At night only"], 0)],
  "listen": [
   Lq("I was at the doctor yesterday because my back hurt. He said I should rest and not carry heavy bags.", "Why did he go to the doctor?", ["His head hurt", "His back hurt", "His leg hurt"], 1),
   Lq("I was at the doctor yesterday because my back hurt. He said I should rest and not carry heavy bags.", "What should he not do?", ["Carry heavy bags", "Drink water", "Sleep"], 0),
   Lq("The next bus to the airport leaves at a quarter past four from stop number six.", "What time does the bus leave?", ["4:15", "4:50", "6:15"], 0),
   Lq("The next bus to the airport leaves at a quarter past four from stop number six.", "Which stop?", ["Sixteen", "Six", "Four"], 1),
   Lq("Excuse me, I bought these shoes yesterday, but they are too small. Can I change them for a bigger size?", "What does the person want?", ["A refund in cash", "A bigger size", "A different colour"], 1),
   Lq("Excuse me, I bought these shoes yesterday, but they are too small. Can I change them for a bigger size?", "When did the person buy the shoes?", ["Yesterday", "Last week", "Today"], 0)],
  "write": {"task": "Write about last weekend: where you went, who you were with and what you did. Use past tense.", "pt": "Escreva sobre o último fim de semana: aonde foi, com quem estava e o que fez. Use o passado.", "min": 40,
            "must": [{"label": "Verbo no passado (went, was, ate, played, visited…)", "re": "\\b(went|was|were|ate|played|visited|saw|met|had|did|watched|cooked|stayed|\\w+ed)\\b"},
                     {"label": "Com quem (with my…)", "re": "\\bwith (my|a|the)\\b"},
                     {"label": "Um conector (and, but, then, because)", "re": "\\b(and|but|then|because|after)\\b"}]},
  "speak": ["Yesterday I went to the supermarket and bought some bread.", "Could you please tell me where the station is?", "I would like to change this shirt for a bigger size.", "Last summer we visited my grandparents in the country."]},
 "B1": {
  "read": [
   Rq("Remote work has become common in many companies. Employees save time because they do not travel, but some feel lonely and find it difficult to separate work from home life.", "What is a disadvantage mentioned?", ["Employees lose time", "Some feel lonely", "Companies earn less"], 1),
   Rq("Remote work has become common in many companies. Employees save time because they do not travel, but some feel lonely and find it difficult to separate work from home life.", "What is an advantage?", ["They save travel time", "They work fewer hours", "They earn more"], 0),
   Rq("Although the new library was expensive to build, residents say it has improved the neighbourhood. Attendance at evening classes has doubled since it opened.", "What happened after the library opened?", ["Evening class attendance doubled", "Classes were cancelled", "Prices went down"], 0),
   Rq("Although the new library was expensive to build, residents say it has improved the neighbourhood. Attendance at evening classes has doubled since it opened.", "What is true about the library?", ["It was cheap", "It was costly but useful", "It is closed"], 1),
   Rq("I would have called you earlier, but my phone ran out of battery and I could not find a charger anywhere.", "Why didn't the speaker call earlier?", ["He forgot", "His phone had no battery", "He was angry"], 1),
   Rq("I would have called you earlier, but my phone ran out of battery and I could not find a charger anywhere.", "What does 'ran out of' mean?", ["Had no more", "Was running fast", "Was broken"], 0)],
  "listen": [
   Lq("If the weather had been better, we would have gone hiking, but it rained all day, so we stayed in and watched films.", "What did they do?", ["Went hiking", "Watched films", "Went shopping"], 1),
   Lq("If the weather had been better, we would have gone hiking, but it rained all day, so we stayed in and watched films.", "Why didn't they go hiking?", ["It rained", "They were tired", "They had no time"], 0),
   Lq("I am calling about the job advertised on your website. I have three years of experience in customer service and I would like to know if the position is still open.", "Why is the person calling?", ["To complain", "To ask about a job", "To sell something"], 1),
   Lq("I am calling about the job advertised on your website. I have three years of experience in customer service and I would like to know if the position is still open.", "How much experience does the caller have?", ["Three years", "Thirteen years", "Three months"], 0),
   Lq("Our flight was delayed for four hours, so the airline offered us a meal and a voucher for our next trip.", "What did the airline give them?", ["A meal and a voucher", "A free hotel", "Money"], 0),
   Lq("Our flight was delayed for four hours, so the airline offered us a meal and a voucher for our next trip.", "How long was the delay?", ["Four hours", "Fourteen hours", "Two hours"], 0)],
  "write": {"task": "Write about a problem you had with a product or service and how it was solved. Say what happened, how you felt and what you would do differently.", "pt": "Escreva sobre um problema que você teve com um produto ou serviço e como foi resolvido. Diga o que aconteceu, como se sentiu e o que faria diferente.", "min": 70,
            "must": [{"label": "Contar o que aconteceu (passado)", "re": "\\b(was|were|had|bought|ordered|called|arrived|\\w+ed)\\b"},
                     {"label": "Expressar sentimento (felt, was angry/worried…)", "re": "\\b(felt|angry|worried|upset|happy|relieved|annoyed|frustrated)\\b"},
                     {"label": "Condicional ou desejo (would, if I)", "re": "\\b(would|if i)\\b"},
                     {"label": "Conector (however, although, because, so)", "re": "\\b(however|although|because|so|but|while)\\b"}]},
  "speak": ["If I had known about the delay, I would have left earlier.", "I am calling to ask about the job you advertised online.", "Although the product was expensive, it solved my problem.", "Could you explain how I can return this order and get a refund?"]},
}

ROLE = [
 {"id": "s-role-01", "title": "Sessão 1: Minha família", "suggest": "Fale da sua família, onde moram e o que fazem juntos."},
 {"id": "s-role-02", "title": "Sessão 2: Minha escola ou faculdade", "suggest": "Conte sobre o lugar onde você estuda e uma situação difícil."},
 {"id": "s-role-03", "title": "Sessão 3: Meu trabalho", "suggest": "Conte o que você faz no trabalho e um problema que resolveu."},
 {"id": "s-role-04", "title": "Sessão 4: Um problema numa compra", "suggest": "Descreva uma compra que deu errado e como pediu ajuda."},
 {"id": "s-role-05", "title": "Sessão 5: Um sonho ou viagem", "suggest": "Fale de um lugar que quer conhecer e por quê."},
]
