# Hardening da English Adventure UB: diagnóstico, plano e critérios de aprovação
Data: 2026-12-08. Referências: OWASP Top 10 (A01 acesso, A02 criptografia, A04 design inseguro, A05 configuração, A06 componentes, A08 integridade, A09 logs), ASVS (V1, V4, V8, V14) e WSTG (CONF, ATHZ, INPV).
Legenda de estado: **FEITO** (no repositório, validado) · **PROPOSTO** (precisa da sua aprovação; não aplicado) · **AÇÃO DO DONO** (painéis que só você acessa).
Nenhum teste ativo foi feito em produção, nenhum dado de aluno foi lido e nenhum ataque de carga foi executado.

## P0 Segurança

| # | Achado | Sev. | Evidência | Correção | Estado | Critério de aprovação |
|---|---|---|---|---|---|---|
| S1 | `anon` e `authenticated` têm ALL em todas as 17+ tabelas; só a RLS protege (defesa em profundidade ausente) | Média | consulta a `has_table_privilege` em `pg_class`: anon_ins/anon_upd/auth_del = true em todas | `docs/proposals/security_hardening.sql` §1: privilégios mínimos, justificados por grep das chamadas `from('tabela')` no navegador e pelas 2 funções invoker | PROPOSTO | `isolation.sql` 100% ok + testes e2e autenticados passando + advisor sem novos alertas |
| S2 | `is_instructor()` confia no claim `email` do JWT | Média | corpo da função: `auth.jwt() ->> 'email'` | usar e-mail confirmado de `auth.users` (§2) | PROPOSTO | `isolation.sql`: admin reconhecido; aluno não |
| S3 | `log_activity` sem teto diário e sem limite de tamanho do JSON; `save_skill_result` e `book_call` idem | Média | corpos das funções | tetos e limites (§3) + CHECK de tamanho nos JSONs gravados direto | PROPOSTO | inserir 2001 atividades no mesmo dia: a 2001ª é ignorada; JSON > 4 KB vira `{}` |
| S4 | `log_client_event` e `report_problem` (únicas funções chamáveis sem login) | Baixa | advisor 0028 (esperado) | JÁ têm limite por sessão (20/min e 5/h), teto global diário (20 mil e 500) e truncamento de campos; execução anônima é necessária (erros e relatos de visitantes) | FEITO | `isolation.sql`: 25 chamadas → 20 linhas; 8 relatos → 5 |
| S5 | 25 funções `SECURITY DEFINER` chamáveis por `authenticated` | Info | advisor 0029 | Todas têm `search_path` fixo; as 11 `teacher_*` chamam `is_instructor()` antes de qualquer leitura; as demais usam `auth.uid()` como dono. Revogar seria quebrar o app. Mover as `teacher_*` para schema não exposto é estrutural | Aceito; mover = PROPOSTO | script de auditoria confirma 100% com `search_path` e checagem |
| S6 | Funções de gatilho com EXECUTE para public | Baixa | `profiles_guard`, `profiles_lock_is_test` | revogar (§1) | PROPOSTO | advisor limpo |
| S7 | Proteção contra senhas vazadas desligada | Baixa (o login é por link/Google/Microsoft; só a conta de teste usa senha) | advisor `auth_leaked_password_protection` | **AÇÃO DO DONO**: Supabase > Authentication > Providers/Password > "Prevent use of leaked passwords" (exige plano Pro) | AÇÃO DO DONO | advisor sem o alerta |
| S8 | Credenciais no código, histórico e build | — | `tools/scan-secrets.py`: 69 arquivos + todo o histórico, 0 achados. A única chave no navegador é `sb_publishable_…` (pública por desenho) | scanner roda a cada push (job `checks`) e a Netlify bloqueia o build se achar padrões | FEITO | scanner sai com 0 |
| S9 | Notas e acertos são enviados pelo navegador (`submit_attempt`, `save_skill_result`) | Info (integridade) | o aluno pode forjar a própria nota; não afeta outros alunos | declarar como limitação: nota própria ≠ prova de aprendizado; certificação exigiria correção no servidor | Aceito | — |

**Isolamento entre alunos e administrador:** o roteiro `supabase/tests/isolation.sql` usa 2 alunos e 1 administrador fictícios, roda numa transação e termina em ROLLBACK. **Não foi executado**, porque a regra pede ambiente isolado e o único banco é o de produção. Para executá-lo: criar uma branch do Supabase (`create_branch`, tem custo) ou aprovar a execução em produção, que não deixa resíduos.

## P1 Infraestrutura

| # | Achado | Sev. | Evidência | Correção | Estado | Critério |
|---|---|---|---|---|---|---|
| I1 | `publish = "."` publica arquivos internos | Média | `GET /tests/e2e/conftest.py` na produção devolveu o código | redirecionamentos 404 forçados para `/tests`, `/tools`, `/supabase`, `/docs`, `/prototypes`, `/.github`, `/netlify.toml`, `/README.md` + `404.html` (FEITO). Definitivo: publicar só uma pasta `dist/` (PROPOSTO, ver abaixo) | FEITO (mitigação) | teste `test_internal_files_are_not_public` (rodada noturna contra produção) = 7 × 404 |
| I2 | Headers | Baixa | CSP existia | acrescentados `object-src 'none'`, `form-action 'self'`, `upgrade-insecure-requests`, HSTS, `X-Frame-Options`, COOP, Permissions-Policy ampliada. Testes agora rodam com a CSP real e falham em qualquer violação | FEITO | `test_security_headers_are_configured` + nenhuma violação CSP nos 20+ testes |
| I3 | `style-src 'unsafe-inline'` | Baixa | CSP | exige remover estilos inline do JS (trabalho de front-end) | PROPOSTO | CSP sem `unsafe-inline` e testes verdes |
| I4 | supabase-js carregado de CDN com `@2` (versão móvel) e sem SRI | Média (cadeia de suprimentos) | `index.html` | fixar versão exata + `integrity=` + `crossorigin`; ou servir o arquivo do próprio site. Não apliquei: sem acesso à CDN aqui, um hash errado derrubaria o login de todos | PROPOSTO | login funciona em staging com o SRI |
| I5 | GitHub Actions com escrita ampla e ações por tag | Média | workflow antigo: `contents: write` no job que roda testes | permissões padrão `contents: read`; só o job `publish` (sem código do repo) escreve; ações fixadas por SHA; `persist-credentials: false` | FEITO | workflow só tem escrita no job `publish` |
| I6 | Dependências sem versão fixa | Baixa | — | `tests/requirements.txt` com versões exatas; `pip-audit` no CI (não bloqueante). Não há `package.json` (zero dependências npm) | FEITO | `pip-audit` sem vulnerabilidades altas |
| I7 | Netlify publica a cada push, independente do CI | Alta (P3) | — | build da Netlify agora roda `tools/predeploy-check.mjs`; falha crítica = build falha = versão anterior continua no ar. Para bloquear também por testes e2e: proteger a branch `main` com PR + checks obrigatórios (AÇÃO DO DONO, Settings > Branches) | FEITO (parcial) | build vermelho na Netlify quando há JSON inválido, JS com erro de sintaxe, id duplicado, referência quebrada ou credencial |
| I8 | Backups e recuperação | A confirmar | — | **AÇÃO DO DONO**: confirmar no Supabase (Database > Backups) o plano. No plano Free não há backup diário nem PITR; recomendado Pro (backup diário) antes de abrir para alunos pagantes. Testar a restauração uma vez | AÇÃO DO DONO | restauração testada em projeto novo |
| I9 | CORS, rate limit, DDoS | Info | `version.json` com `Access-Control-Allow-Origin: *` (intencional, sem dado sensível). A API do Supabase é a pública deles, com limites próprios | a Netlify tem proteção de rede básica; limites de abuso no banco já existem (S3, S4). WAF/rate limit dedicado exige plano pago | Aceito | — |

## P2 Qualidade (automação)
Já no repositório: JSON/JS/HTML/IDs/links/lang (porta `predeploy-check`), console e erros 404 (e2e), CSP (e2e), acessibilidade WCAG 2.2 AA com axe-core (`test_a11y.py`, relata achados; falha em violação crítica), responsividade 390/768/1280 px, persistência após recarregar, áudio, recuperação offline, performance de carga (`perf` em `client_events`, medições reais de alunos). Não adotei de propósito: ESLint, Stylelint, HTML-validate e Lighthouse CI (exigiriam `package.json`, configuração e dezenas de correções antes de ficarem verdes); ZAP passivo só contra um ambiente de staging (PROPOSTO). OSV-Scanner: sem lockfile, `pip-audit` cobre o que existe.

## P3 Regressões
Porta da Netlify (bloqueia publicação) + job `checks` + relatório por SHA em `reports/<sha>/` no GitHub Pages. `latest.json` aponta o último commit de `main`.

## Plano proposto (aguardando sua aprovação)
1. Criar branch do Supabase, aplicar `security_hardening.sql`, rodar `isolation.sql` e os testes e2e autenticados; se tudo passar, aplicar em produção.
2. Pasta de publicação dedicada `dist/` (copiar `index.html`, `404.html`, `css`, `js`, `content`, `audio`, `version.json`), com `publish = "dist"`; validar em um deploy de teste.
3. Fixar versão do supabase-js com SRI (ou servir do próprio site).
4. Remover `unsafe-inline` de estilos.
5. Proteger `main` (PR + checks obrigatórios) e ativar proteção de senhas vazadas e backups (ações suas).
