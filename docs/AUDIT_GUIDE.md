# Guia de auditoria – English Adventure UB

## 1. Arquitetura
Site estático (HTML/CSS/JS, sem build) hospedado na Netlify; dados e login no Supabase (projeto `dgbuyqvuutyiqeugawix`). Conteúdo pedagógico em `content/*.json`. O repositório é `caethanos/englishadventureub`, branch `main`.

## 2. Estrutura de arquivos
- `index.html`: carrega os scripts, nesta ordem: config, obs, engine, skills, journey, neuro, guide, account, today, home, recall, app.
- `js/today.js`: tela "Hoje" (7 passos guiados). `js/skills.js`: atividades (escuta, leitura, escrita, fala, cartões). `js/recall.js`: gravação de atividades e cartões de revisão. `js/obs.js`: captura de erros. `js/app.js`: login, navegação, tradução sob demanda.
- `tools/build-version.mjs`: gera `version.json` no deploy. `tests/e2e/`: testes Playwright. `tests/report.py`: relatório. `.github/workflows/e2e.yml`: CI.
- `supabase/migrations/`: histórico do banco.

## 3. O que o auditor lê (somente leitura, sem acesso ao banco)
| Fonte | Conteúdo |
|---|---|
| `<site>/version.json` | commit, branch, deploy_id, hora do build (UTC). Sem cache. |
| `https://caethanos.github.io/englishadventureub/reports/latest.json` | resultado dos testes do último commit em `main` |
| `.../reports/<sha>/report.json` e `index.html` | resultado por commit |
| Aba Actions do GitHub | execução e relatório baixável |

Para saber se o deploy corresponde ao teste: compare `commit` do `version.json` com `commit` do `report.json`.
Métricas do banco: o dono exporta as views `audit_*` (seção 5) em CSV agregado quando quiser; não há acesso direto.

## 4. Banco (resumo)
RLS ativo em todas as tabelas. Tabelas: `profiles` (inclui `is_test`), `attempts`, `sentence_progress`, `skill_progress`, `srs_cards`, `recall_cards`, `activity_log`, `call_bookings`, `client_events`, além do conteúdo (`tracks`, `sentences`…). Escritas passam por funções `SECURITY DEFINER` que validam o usuário (`log_activity`, `recall_*`, `book_call`, `log_client_event`…). Esses avisos do advisor são por desenho.

## 5. Métricas (definições)
Todas excluem contas com `profiles.is_test = true`.
- `audit_daily`: alunos ativos/dia, atividades concluídas, inícios (`kind='start'`), abandonos, segundos médios de atividade.
- `audit_retention`: por coorte do primeiro dia de atividade, quantos voltaram em D+1, D+7 e D+30.
- `audit_independence`: tentativas feitas sem dica e com texto oculto (independentes) vs. com ajuda; acurácia média.
- `audit_review`: cartões, cartões na caixa 3 ou mais, lapsos, revisões.
- **XP e pontos não são evidência de aprendizado.** Aprendizado se lê por independência, retenção e revisão ao longo do tempo.

## 6. Erros técnicos
Tabela `client_events` (tipos: js_error, promise_rejection, api_error, audio_error, auth_error, persist_error, perf). Cada linha tem o commit do deploy (`commit_sha`). Sem e-mail, nome ou texto digitado. Limite de 20 eventos/min por sessão e 20 mil/dia. Apagados após 90 dias (job `purge-client-events`, 03:17 UTC). Navegadores automatizados (testes) não registram.

## 6b. Problemas reportados pelo aluno
Botão "⚠️ Reportar problema" (canto da tela). Grava em `bug_reports`: texto livre (5–1000 caracteres), tela, título da atividade, versão do site e navegador. Sem e-mail e sem gravações. Limite de 5 por hora por aluno/sessão. O professor lê e marca como Novo/Visto/Resolvido no Painel, junto com o resumo de erros técnicos dos últimos 7 dias (`teacher_error_summary`).

## 7. Testes
`cd tests/e2e && python -m pytest` (precisa de `pip install pytest playwright` e `playwright install chromium`). Cobrem: carregamento sem erro crítico, login, fluxo diário e bloqueio do "Próximo", ordem dos passos, cartões, feedback, português sob demanda, áudio, persistência após recarregar, responsividade (390/768/1280 px), recuperação sem rede. `test_explorer.py` (o "tester") audita todo o conteúdo e percorre atividades, gerando `findings.json` em cada relatório; a rodada noturna (06:17 UTC) percorre todas as atividades. `test_authenticated.py` roda só com os segredos `EAUB_TEST_EMAIL` e `EAUB_TEST_PASSWORD` e usa o login normal.

## 8. Conta de teste
Usuário real do Supabase com e-mail e senha, marcado `is_test = true` (só o dono altera; o trigger impede o próprio aluno de mudar). Dados isolados e fora das métricas. Sem atalho de login.

## 9. Limitações conhecidas
- Poucos dados reais (8 perfis na criação deste guia): as métricas ainda não têm significado estatístico.
- Retenção usa `activity_log`; atividades antigas anteriores ao registro não entram.
- `abandon` é emitido quando o aluno oculta ou fecha a aba numa etapa já começada e não concluída (no máximo uma vez por etapa e dia). Trocar de aba conta como abandono; é uma aproximação, não prova de desistência.
- Erros fora do navegador (Netlify, Supabase) dependem dos painéis dessas plataformas.
- Pagamentos ainda não existem; renovação e cancelamento não são medidos.
- Proteção contra senhas vazadas do Supabase está desligada (ajuste no painel do dono).
