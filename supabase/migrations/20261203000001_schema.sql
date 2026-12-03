-- English Adventure UB: estrutura do banco de dados
-- Catálogo (trilhas, frases, palavras) é público para leitura.
-- Dados de cada aluno só podem ser lidos e escritos pelo próprio aluno (RLS).

-- ---------- CATÁLOGO ----------
create table public.level_goals (
  level text primary key,
  word_goal integer not null check (word_goal > 0)
);

create table public.tracks (
  id text primary key,
  level text not null references public.level_goals(level),
  title text not null,
  description text,
  sort integer not null
);

create table public.sentences (
  id text primary key,
  track_id text not null references public.tracks(id) on delete cascade,
  position integer not null,
  en text not null,
  pt text not null,
  word_count integer not null,
  unique (track_id, position)
);
create index sentences_track_idx on public.sentences(track_id);

create table public.sentence_words (
  sentence_id text not null references public.sentences(id) on delete cascade,
  word text not null,
  primary key (sentence_id, word)
);
create index sentence_words_word_idx on public.sentence_words(word);

alter table public.level_goals enable row level security;
alter table public.tracks enable row level security;
alter table public.sentences enable row level security;
alter table public.sentence_words enable row level security;

create policy "catalogo publico" on public.level_goals for select to anon, authenticated using (true);
create policy "catalogo publico" on public.tracks for select to anon, authenticated using (true);
create policy "catalogo publico" on public.sentences for select to anon, authenticated using (true);
create policy "catalogo publico" on public.sentence_words for select to anon, authenticated using (true);

-- ---------- ALUNO ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  current_track text references public.tracks(id) on delete set null,
  accent text not null default 'US' check (accent in ('US','UK','AU','ZA','IN')),
  speed numeric(3,2) not null default 0.85 check (speed between 0.4 and 1.5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sentence_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  sentence_id text not null references public.sentences(id) on delete cascade,
  attempts integer not null default 0,
  best_accuracy numeric(4,3) not null default 0 check (best_accuracy between 0 and 1),
  last_accuracy numeric(4,3) not null default 0 check (last_accuracy between 0 and 1),
  completed boolean not null default false,
  blind_completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, sentence_id)
);

create table public.attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  sentence_id text not null references public.sentences(id) on delete cascade,
  accuracy numeric(4,3) not null check (accuracy between 0 and 1),
  accent text not null check (accent in ('US','UK','AU','ZA','IN')),
  hints integer not null default 0 check (hints >= 0),
  text_hidden boolean not null default false,
  typed text check (char_length(typed) <= 500),
  created_at timestamptz not null default now()
);
create index attempts_user_time_idx on public.attempts(user_id, created_at desc);
create index attempts_sentence_idx on public.attempts(sentence_id);

create table public.word_stats (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) <= 40),
  misses integer not null default 0 check (misses >= 0),
  primary key (user_id, word)
);

create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sentence_id text not null references public.sentences(id) on delete cascade,
  storage_path text not null,
  mime text not null,
  size_bytes integer not null check (size_bytes > 0),
  stt_score numeric(4,3) check (stt_score between 0 and 1),
  transcript text check (char_length(transcript) <= 500),
  created_at timestamptz not null default now()
);
create index recordings_user_time_idx on public.recordings(user_id, created_at desc);
create index recordings_sentence_idx on public.recordings(sentence_id);

-- profiles referencia tracks: indice para o FK
create index profiles_current_track_idx on public.profiles(current_track);

alter table public.profiles enable row level security;
alter table public.sentence_progress enable row level security;
alter table public.attempts enable row level security;
alter table public.word_stats enable row level security;
alter table public.recordings enable row level security;

create policy "perfil: ler o proprio" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: criar o proprio" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "perfil: atualizar o proprio" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "progresso: ler o proprio" on public.sentence_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "progresso: criar o proprio" on public.sentence_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "progresso: atualizar o proprio" on public.sentence_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "tentativas: ler as proprias" on public.attempts for select to authenticated using ((select auth.uid()) = user_id);
create policy "tentativas: criar as proprias" on public.attempts for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "palavras: ler as proprias" on public.word_stats for select to authenticated using ((select auth.uid()) = user_id);
create policy "palavras: criar as proprias" on public.word_stats for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "palavras: atualizar as proprias" on public.word_stats for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "gravacoes: ler as proprias" on public.recordings for select to authenticated using ((select auth.uid()) = user_id);
create policy "gravacoes: criar as proprias" on public.recordings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "gravacoes: apagar as proprias" on public.recordings for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- PERFIL AUTOMÁTICO NO PRIMEIRO LOGIN COM GOOGLE ----------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url, current_track)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    'a1-greetings'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- REGISTRAR UMA TENTATIVA (atômico, respeita RLS) ----------
create function public.submit_attempt(
  p_sentence_id text,
  p_accuracy numeric,
  p_accent text,
  p_hints integer,
  p_hidden boolean,
  p_typed text,
  p_missed text[]
)
returns public.sentence_progress
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  passed boolean := p_accuracy >= 0.9;
  result public.sentence_progress;
  w text;
begin
  if uid is null then
    raise exception 'login necessario' using errcode = '28000';
  end if;
  if p_accuracy < 0 or p_accuracy > 1 then
    raise exception 'precisao invalida' using errcode = '22023';
  end if;

  insert into public.attempts (user_id, sentence_id, accuracy, accent, hints, text_hidden, typed)
  values (uid, p_sentence_id, round(p_accuracy, 3), p_accent, greatest(coalesce(p_hints, 0), 0),
          coalesce(p_hidden, false), left(p_typed, 500));

  insert into public.sentence_progress as sp
    (user_id, sentence_id, attempts, best_accuracy, last_accuracy, completed, blind_completed, completed_at, updated_at)
  values
    (uid, p_sentence_id, 1, round(p_accuracy, 3), round(p_accuracy, 3), passed,
     passed and coalesce(p_hidden, false), case when passed then now() end, now())
  on conflict (user_id, sentence_id) do update set
    attempts = sp.attempts + 1,
    best_accuracy = greatest(sp.best_accuracy, excluded.best_accuracy),
    last_accuracy = excluded.last_accuracy,
    completed = sp.completed or excluded.completed,
    blind_completed = sp.blind_completed or excluded.blind_completed,
    completed_at = coalesce(sp.completed_at, excluded.completed_at),
    updated_at = now()
  returning * into result;

  if p_missed is not null then
    foreach w in array p_missed[1:30] loop
      insert into public.word_stats as ws (user_id, word, misses)
      values (uid, lower(left(w, 40)), 1)
      on conflict (user_id, word) do update set misses = ws.misses + 1;
    end loop;
  end if;

  return result;
end;
$$;
revoke execute on function public.submit_attempt(text, numeric, text, integer, boolean, text, text[]) from public, anon;
grant execute on function public.submit_attempt(text, numeric, text, integer, boolean, text, text[]) to authenticated;

-- ---------- MÉTRICAS: TRILHA ATUAL, NÍVEL E TRILHA GERAL ----------
create view public.my_track_progress with (security_invoker = true) as
select
  t.id as track_id,
  t.level,
  t.sort,
  count(s.id)::int as total_sentences,
  (count(sp.sentence_id) filter (where sp.completed))::int as completed_sentences,
  (count(sp.sentence_id) filter (where sp.blind_completed))::int as blind_completed_sentences,
  coalesce(sum(sp.attempts), 0)::int as attempts,
  (select count(distinct sw.word)::int
     from public.sentence_words sw
     join public.sentences s2 on s2.id = sw.sentence_id
     join public.sentence_progress sp2 on sp2.sentence_id = s2.id
    where s2.track_id = t.id and sp2.completed and sp2.user_id = (select auth.uid())) as words_learned,
  (select count(distinct sw.word)::int
     from public.sentence_words sw
     join public.sentences s3 on s3.id = sw.sentence_id
    where s3.track_id = t.id) as words_total
from public.tracks t
join public.sentences s on s.track_id = t.id
left join public.sentence_progress sp
  on sp.sentence_id = s.id and sp.user_id = (select auth.uid())
group by t.id, t.level, t.sort;

create view public.my_level_progress with (security_invoker = true) as
select
  g.level,
  g.word_goal,
  (select count(*)::int from public.sentences s join public.tracks t on t.id = s.track_id where t.level = g.level) as total_sentences,
  (select count(*)::int from public.sentence_progress sp
     join public.sentences s on s.id = sp.sentence_id
     join public.tracks t on t.id = s.track_id
    where t.level = g.level and sp.completed and sp.user_id = (select auth.uid())) as completed_sentences,
  (select count(distinct sw.word)::int from public.sentence_progress sp
     join public.sentence_words sw on sw.sentence_id = sp.sentence_id
     join public.sentences s on s.id = sp.sentence_id
     join public.tracks t on t.id = s.track_id
    where t.level = g.level and sp.completed and sp.user_id = (select auth.uid())) as words_learned
from public.level_goals g;

create view public.my_overall_progress with (security_invoker = true) as
select
  (select count(*)::int from public.sentences) as total_sentences,
  (select count(*)::int from public.sentence_progress sp where sp.completed and sp.user_id = (select auth.uid())) as completed_sentences,
  (select count(distinct sw.word)::int from public.sentence_progress sp
     join public.sentence_words sw on sw.sentence_id = sp.sentence_id
    where sp.completed and sp.user_id = (select auth.uid())) as words_learned;

grant select on public.my_track_progress, public.my_level_progress, public.my_overall_progress to authenticated;

-- ---------- ARMAZENAMENTO DE ÁUDIO (privado, uma pasta por aluno) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 2097152,
        array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/x-m4a','audio/aac'])
on conflict (id) do nothing;

create policy "audio: enviar na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: ler da propria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: apagar da propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
