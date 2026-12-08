-- Aplicada em produção via MCP (audit_observability). Fases 2–4 da auditoria contínua.
alter table public.profiles add column if not exists is_test boolean not null default false;
create or replace function public.profiles_lock_is_test() returns trigger language plpgsql set search_path = public as $$
begin
  if new.is_test is distinct from old.is_test and current_user not in ('postgres','service_role','supabase_admin') then new.is_test := old.is_test; end if;
  return new;
end $$;
drop trigger if exists trg_profiles_lock_is_test on public.profiles;
create trigger trg_profiles_lock_is_test before update on public.profiles for each row execute function public.profiles_lock_is_test();

create table if not exists public.client_events (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), user_id uuid,
  kind text not null check (kind in ('js_error','promise_rejection','api_error','audio_error','auth_error','persist_error','perf')),
  message text, source text, commit_sha text, session_id text, data jsonb);
create index if not exists client_events_created_idx on public.client_events (created_at);
create index if not exists client_events_session_idx on public.client_events (session_id, created_at);
alter table public.client_events enable row level security;

create or replace function public.log_client_event(p_kind text, p_msg text, p_src text, p_commit text, p_sid text, p_data jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if p_kind not in ('js_error','promise_rejection','api_error','audio_error','auth_error','persist_error','perf') then return; end if;
  if p_sid is null or length(p_sid) > 64 then return; end if;
  if (select count(*) from client_events where session_id = p_sid and created_at > now() - interval '1 minute') >= 20 then return; end if;
  if (select count(*) from client_events where created_at > now() - interval '1 day') >= 20000 then return; end if;
  insert into client_events(user_id, kind, message, source, commit_sha, session_id, data)
  values (uid, p_kind, left(p_msg, 300), left(p_src, 200), left(p_commit, 40), p_sid, case when p_data is not null and length(p_data::text) <= 2000 then p_data end);
end $$;
revoke all on function public.log_client_event(text,text,text,text,text,jsonb) from public;
grant execute on function public.log_client_event(text,text,text,text,text,jsonb) to anon, authenticated;

create or replace function public.purge_client_events() returns integer language plpgsql security definer set search_path = public as $$
declare n int; begin delete from client_events where created_at < now() - interval '90 days'; get diagnostics n = row_count; return n; end $$;
revoke all on function public.purge_client_events() from public, anon, authenticated;
do $$ begin
  begin create extension if not exists pg_cron; perform cron.schedule('purge-client-events', '17 3 * * *', 'select public.purge_client_events()');
  exception when others then raise notice 'pg_cron indisponível: %', sqlerrm; end;
end $$;

do $$ declare c text; begin
  select conname into c from pg_constraint where conrelid='public.activity_log'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%kind%';
  if c is not null then execute format('alter table public.activity_log drop constraint %I', c); end if;
  alter table public.activity_log add constraint activity_log_kind_check
    check (kind in ('vocab','listen','read','write','speak','translate','call','guide','exam','other','start','abandon'));
end $$;

create or replace view public.audit_daily with (security_invoker = true) as
select (a.created_at at time zone 'America/Sao_Paulo')::date as dia, count(distinct a.user_id) as alunos_ativos,
  count(*) filter (where a.kind not in ('start','abandon')) as atividades_concluidas,
  count(*) filter (where a.kind = 'start') as inicios, count(*) filter (where a.kind = 'abandon') as abandonos,
  round(avg(a.seconds) filter (where a.seconds > 0)) as seg_medio_ativo
from public.activity_log a join public.profiles p on p.id = a.user_id where not p.is_test group by 1;

create or replace view public.audit_retention with (security_invoker = true) as
with first_day as (select a.user_id, min((a.created_at at time zone 'America/Sao_Paulo')::date) d0 from public.activity_log a join public.profiles p on p.id = a.user_id where not p.is_test group by 1),
days as (select distinct a.user_id, (a.created_at at time zone 'America/Sao_Paulo')::date d from public.activity_log a)
select f.d0 as coorte, count(*) as alunos,
  count(*) filter (where exists (select 1 from days x where x.user_id=f.user_id and x.d = f.d0+1)) as voltou_d1,
  count(*) filter (where exists (select 1 from days x where x.user_id=f.user_id and x.d between f.d0+7 and f.d0+8)) as voltou_d7,
  count(*) filter (where exists (select 1 from days x where x.user_id=f.user_id and x.d between f.d0+30 and f.d0+31)) as voltou_d30
from first_day f group by 1;

create or replace view public.audit_independence with (security_invoker = true) as
select (t.created_at at time zone 'America/Sao_Paulo')::date as dia, count(*) as tentativas,
  count(*) filter (where coalesce(t.hints,0)=0 and coalesce(t.text_hidden,false)) as independentes,
  count(*) filter (where coalesce(t.hints,0)>0 or not coalesce(t.text_hidden,false)) as com_ajuda,
  round(avg(t.accuracy)::numeric,3) as acuracia_media
from public.attempts t join public.profiles p on p.id = t.user_id where not p.is_test group by 1;

create or replace view public.audit_review with (security_invoker = true) as
select (select count(*) from public.srs_cards s join public.profiles p on p.id=s.user_id where not p.is_test) as cartoes,
  (select count(*) from public.srs_cards s join public.profiles p on p.id=s.user_id where not p.is_test and s.box>=3) as cartoes_caixa3_mais,
  (select coalesce(sum(s.lapses),0) from public.srs_cards s join public.profiles p on p.id=s.user_id where not p.is_test) as lapsos,
  (select coalesce(sum(s.reps),0) from public.srs_cards s join public.profiles p on p.id=s.user_id where not p.is_test) as revisoes;

revoke all on public.audit_daily, public.audit_retention, public.audit_independence, public.audit_review from public, anon, authenticated;
grant select on public.audit_daily, public.audit_retention, public.audit_independence, public.audit_review to service_role;
