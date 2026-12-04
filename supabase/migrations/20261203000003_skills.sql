-- Trilhas de habilidade: progresso por atividade, cartões de repetição espaçada e gravações da trilha Fala.
create table public.skill_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 60),
  track_id text not null check (char_length(track_id) <= 60),
  done boolean not null default false,
  best_score numeric(4,3) not null default 0 check (best_score between 0 and 1),
  last_score numeric(4,3) not null default 0 check (last_score between 0 and 1),
  attempts integer not null default 0,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index skill_progress_track_idx on public.skill_progress(user_id, track_id);

create table public.srs_cards (
  user_id uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) <= 60),
  box smallint not null default 1 check (box between 1 and 5),
  due date not null default current_date,
  reps integer not null default 0,
  lapses integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, word)
);

alter table public.skill_progress enable row level security;
alter table public.srs_cards enable row level security;

create policy skill_progress_own on public.skill_progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy srs_cards_own on public.srs_cards for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- grava o resultado de uma atividade, mantendo a melhor nota e o "concluída" já conquistado
create or replace function public.save_skill_result(p_item text, p_track text, p_score numeric, p_pass boolean, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  insert into public.skill_progress(user_id, item_id, track_id, done, best_score, last_score, attempts, data)
  values ((select auth.uid()), p_item, p_track, p_pass, least(1, greatest(0, p_score)), least(1, greatest(0, p_score)), 1, coalesce(p_data, '{}'::jsonb))
  on conflict (user_id, item_id) do update set
    done = public.skill_progress.done or excluded.done,
    best_score = greatest(public.skill_progress.best_score, excluded.best_score),
    last_score = excluded.last_score,
    attempts = public.skill_progress.attempts + 1,
    data = excluded.data,
    updated_at = now();
end $$;
revoke execute on function public.save_skill_result(text, text, numeric, boolean, jsonb) from public, anon;
grant execute on function public.save_skill_result(text, text, numeric, boolean, jsonb) to authenticated;

-- gravações da trilha Fala não pertencem a uma frase das trilhas de nível
alter table public.recordings alter column sentence_id drop not null;
alter table public.recordings add column item_id text check (char_length(item_id) <= 60);
alter table public.recordings add constraint recordings_target_chk check (sentence_id is not null or item_id is not null);
