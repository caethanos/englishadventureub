# English Adventure UB

Site de inglês com trilhas A1 e A2: áudio em 5 sotaques, texto completo da frase, ditado (digitação), gravação de voz e acompanhamento de evolução por trilha e na trilha geral.

- Site estático (sem build), hospedado no Netlify a partir deste repositório.
- Login com Google e dados de cada aluno no Supabase (RLS: cada aluno só vê os próprios dados).
- Conteúdo: `content/tracks.json`, gerado por `python3 tools/build_content.py` a partir de `tools/content.src.txt`.

## Estrutura

```
index.html            página única
css/style.css
js/config.js          URL e chave pública do Supabase
js/engine.js          correção palavra a palavra
js/app.js             interface, login, progresso, gravação
content/tracks.json   trilhas e frases (gerado)
tools/                fonte do conteúdo e gerador
supabase/migrations/  estrutura do banco e catálogo
netlify.toml
```

## Como ligar tudo

1. **Supabase** (projeto `englishadventureub`, ref `dgbuyqvuutyiqeugawix`): as migrações de `supabase/migrations/` já foram aplicadas e `js/config.js` já aponta para ele. Em outro projeto, aplique os `.sql` em ordem e atualize `js/config.js` com a URL e a chave publishable (Settings > API).
2. **Login Google**:
   - No Google Cloud Console, criar um *OAuth Client ID* do tipo Web. Em *Authorized redirect URIs* colocar `https://<ref-do-projeto>.supabase.co/auth/v1/callback`.
   - No Supabase: Authentication > Providers > Google, ativar e colar Client ID e Client Secret.
   - No Supabase: Authentication > URL Configuration, definir *Site URL* como a URL do Netlify e incluí-la em *Redirect URLs*.
3. **Netlify**: Add new site > Import from Git > escolher este repositório. Publish directory: `.` (sem comando de build). Cada push na `main` publica o site.

## Metas de palavras

- A1: 1000 palavras (o conteúdo atual cobre 1003 palavras únicas).
- A2: 2000 palavras acumuladas (o conteúdo atual tem a base; novas trilhas entram editando `tools/content.src.txt`).

## Regras de progresso

- Uma frase é concluída com 90% ou mais de precisão na digitação.
- O progresso da trilha atual conta frases concluídas na trilha; a trilha geral soma todas as trilhas.
- “Palavras aprendidas” são as palavras únicas das frases concluídas.

## Trilhas de habilidade (A1)
Conteúdo em `tools/skills_a.py` e `tools/skills_b.py`; gere `content/skills.json` com `python3 tools/build_skills.py` (depois de `build_content.py`).
Vocabulário (cartões com repetição espaçada), Escuta, Escrita, Fala, Certificados Internacionais, Entendendo Gringos, Neurociência do Aprendizado, Simulados de Exames e Resenha com a Galera (diálogos; sala entre alunos fica para a fase 2).
Cada atividade concluída entra na trilha geral. Banco: migração `20261203000003_skills.sql` (já aplicada no projeto).
