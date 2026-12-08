-- PROPOSTA (NÃO APLICADA). Aguardando aprovação do dono. Aplicar em UMA migração e rodar supabase/tests/isolation.sql logo depois.
-- Comprovação de necessidade: tabelas usadas direto pelo navegador = grep "from('...')" em js/*.js; funções invoker (submit_attempt, save_skill_result) escrevem como o aluno.

-- 1) Privilégios de tabela mínimos (hoje anon e authenticated têm ALL em todas as tabelas; só a RLS protege)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.level_goals, public.tracks, public.sentences, public.sentence_words to anon, authenticated;
grant select on public.attempts, public.call_bookings, public.profiles, public.recordings, public.sentence_progress, public.skill_progress,
                public.srs_cards, public.submissions, public.word_stats, public.activity_log, public.recall_cards to authenticated;
grant select on public.my_level_progress, public.my_overall_progress, public.my_track_progress to authenticated;
grant insert, update on public.profiles, public.sentence_progress, public.word_stats, public.skill_progress, public.srs_cards to authenticated;
grant insert on public.attempts, public.recordings to authenticated;
grant delete on public.recordings, public.recall_cards to authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
revoke execute on function public.profiles_guard(), public.profiles_lock_is_test() from public, anon, authenticated;

-- 2) is_instructor: e-mail CONFIRMADO em auth.users (não o claim do JWT)
create or replace function public.is_instructor() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.instructors i join auth.users u on lower(u.email) = lower(i.email)
                 where u.id = (select auth.uid()) and u.email_confirmed_at is not null);
$$;

-- 3) Limites de frequência e tamanho
create or replace function public.log_activity(p_kind text, p_ref text default null, p_score numeric default null, p_seconds integer default null, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if (select count(*) from public.activity_log where user_id = uid and created_at > now() - interval '1 day') >= 2000 then return; end if;
  insert into public.activity_log (user_id, kind, item_ref, score, seconds, data)
  values (uid, p_kind, left(p_ref,80), p_score, least(greatest(p_seconds, 0), 86400), case when p_data is null or length(p_data::text) > 4000 then '{}'::jsonb else p_data end);
end $$;

create or replace function public.save_skill_result(p_item text, p_track text, p_score numeric, p_pass boolean, p_data jsonb default '{}'::jsonb)
returns void language plpgsql set search_path = public as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  if length(coalesce(p_item,'')) not between 1 and 80 or length(coalesce(p_track,'')) not between 1 and 40 or length(coalesce(p_data::text,'')) > 4000 then raise exception 'invalid input'; end if;
  insert into public.skill_progress(user_id, item_id, track_id, done, best_score, last_score, attempts, data)
  values ((select auth.uid()), p_item, p_track, p_pass, least(1, greatest(0, p_score)), least(1, greatest(0, p_score)), 1, coalesce(p_data, '{}'::jsonb))
  on conflict (user_id, item_id) do update set
    done = public.skill_progress.done or excluded.done, best_score = greatest(public.skill_progress.best_score, excluded.best_score),
    last_score = excluded.last_score, attempts = public.skill_progress.attempts + 1, data = excluded.data, updated_at = now();
end $$;

create or replace function public.book_call(p_slot timestamp with time zone, p_phone text, p_topic text default null)
returns public.call_bookings language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.call_bookings;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if extract(minute from p_slot)::int % 15 <> 0 or extract(second from p_slot) <> 0 then raise exception 'invalid slot'; end if;
  if p_slot < now() + interval '2 hours' then raise exception 'slot too soon'; end if;
  if p_slot > now() + interval '30 days' then raise exception 'slot too far'; end if;
  if char_length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) < 8 then raise exception 'invalid phone'; end if;
  if exists (select 1 from public.call_bookings where user_id = uid and status in ('requested','confirmed') and slot_start > now()) then raise exception 'already booked'; end if;
  if (select count(*) from public.call_bookings where user_id = uid and created_at > now() - interval '1 day') >= 10 then raise exception 'too many requests'; end if;
  insert into public.call_bookings (user_id, slot_start, phone, topic) values (uid, p_slot, left(btrim(p_phone),40), left(p_topic,200)) returning * into r;
  return r;
end $$;

alter table public.skill_progress add constraint skill_progress_data_size check (pg_column_size(data) < 8000) not valid;
alter table public.activity_log   add constraint activity_log_data_size   check (pg_column_size(data) < 8000) not valid;
alter table public.profiles       add constraint profiles_onboarding_size check (onboarding is null or pg_column_size(onboarding) < 20000) not valid;
-- depois: alter table ... validate constraint ... (se algum dado existente violar, ajustar antes)
