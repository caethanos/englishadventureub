# Continuidade: English Adventure UB (colar no início do próximo chat)
Atualizado em 2026-12-08 03:50 (Brasília). Dono fala português do Brasil e prefere respostas curtas.

## O projeto
Plataforma de inglês A1–C2. Site estático (HTML/CSS/JS) na Netlify (`englishadventureub.netlify.app`, publica a branch `main` a cada push). Dados e login no Supabase (projeto `dgbuyqvuutyiqeugawix`). Repositório `caethanos/englishadventureub`. Relatórios de teste por commit: `https://caethanos.github.io/englishadventureub/reports/latest.json`.

## Estado
- **Rotina "Hoje":** 7 etapas guiadas (escuta, leitura, escrita, fala, vocabulário, cartões, ligação opcional); português sob demanda ("Mostrar em português") em todos os níveis; sem vídeos por ora; textos crescem com o ritmo do aluno (1–5).
- **Teste de nível = "Desafio":** a parte de Fala usa o gravador compartilhado (gravar/parar, próxima frase); sem microfone há "continuar sem gravar".
- **Reportar problema:** botão no canto; grava em `bug_reports`; professor vê no Painel.
- **Auditoria contínua:** `/version.json` (commit publicado), testes Playwright (`tests/e2e`, 26+ testes), tester que varre todo o conteúdo (`findings.json` em cada relatório), rodada completa toda noite 06:17 UTC, erros do navegador em `client_events` (90 dias), métricas pedagógicas nas views `audit_*` (sem contas de teste).
- **Hardening feito:** headers e CSP reforçados, arquivos internos respondem 404, porta de qualidade na build da Netlify (`tools/predeploy-check.mjs`), workflow com permissões mínimas e ações fixadas por SHA, scanner de credenciais (0 achados em código e histórico).
- Conta de teste: `kelocotp@hotmail.com` (premium, `is_test`). Segredos do GitHub `EAUB_TEST_EMAIL` e `EAUB_TEST_PASSWORD` já criados. Nunca peça nem escreva senhas.

## Pendente, na ordem sugerida
1. **Aprovar o plano de segurança** em `docs/SECURITY_PLAN.md`. Rascunho do SQL em `docs/proposals/security_hardening.sql` (NÃO aplicado: o classificador do modo automático bloqueou a aplicação em produção sem aprovação) e roteiro `supabase/tests/isolation.sql` (NÃO executado: exige ambiente isolado; sugerido criar uma branch do Supabase).
2. Pasta de publicação dedicada `dist/` (hoje `publish="."` e a mitigação é 404 por redirecionamento).
3. Fixar supabase-js com SRI (hoje `@2` móvel, via CDN).
4. Contraste (axe, serious): `.td-tag` na tela Hoje e um `.pt` em botão; o segundo já foi corrigido (opacidade removida), validar no próximo relatório.
5. Ações do dono: proteção de senhas vazadas (Supabase), backups (plano), proteger a branch `main` (PR + checks), provedor Microsoft (falta configurar no Supabase/Azure), enviar o Pages para `gh-pages` já está ok.
6. Áudio: nenhum áudio gravado publicado (todo som é a voz do aparelho). ElevenLabs em espera até o dono escolher plano, chave e voz.
7. Pagamento Pix/cartão via BTG Pactual Empresas: só o checklist existe (Claude Doc: https://claude.ai/artifact/Az8KHQbh7LUD1XuPvaN6qK).
8. Fila de ligações do instrutor (interface), vocabulário A2–C2 (mais palavras), aviso ativo de erros novos (e-mail/notificação).

## Regras que o dono impôs
Preservar o que funciona; não aumentar a carga cognitiva do aluno; respeitar LGPD/RLS; nunca expor credenciais; não inventar métricas; **não fazer alterações estruturais sem apresentar diagnóstico e plano antes**; testes ativos só em ambiente isolado; sem dados de alunos reais em testes; XP/pontos não são prova de aprendizado.

## Como retomar
`git clone` do repositório; `tests/e2e`: `pip install -r tests/requirements.txt && playwright install chromium && python -m pytest`. Leia `docs/AUDIT_GUIDE.md` (arquitetura, métricas, logs) e `docs/SECURITY_PLAN.md` (achados, severidade, critérios). Limitações atuais: poucos dados reais (8 perfis), notas do aluno vêm do navegador (não são prova), reconhecimento de voz depende de Chrome/Edge (não funciona no iPhone/Safari).
