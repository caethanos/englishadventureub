-- Aplicada em produção via MCP (bug_reports). "Reportar problema" do aluno + painel do professor.
create table if not exists public.bug_reports (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), user_id uuid, session_id text,
  message text not null check (length(message) between 5 and 1000), view text, item_ref text, commit_sha text, browser text,
  status text not null default 'new' check (status in ('new','seen','fixed')), is_test boolean not null default false);
create index if not exists bug_reports_created_idx on public.bug_reports (created_at desc);
alter table public.bug_reports enable row level security;  -- sem policies: só via funções

create or replace function public.report_problem(p_msg text, p_view text, p_item text, p_commit text, p_browser text, p_sid text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t boolean := false;
begin
  if p_msg is null or length(trim(p_msg)) < 5 then raise exception 'mensagem curta'; end if;
  if p_sid is null or length(p_sid) > 64 then raise exception 'sessão inválida'; end if;
  if (select count(*) from bug_reports where (user_id = uid and uid is not null or session_id = p_sid) and created_at > now() - interval '1 hour') >= 5 then raise exception 'limite'; end if;
  if (select count(*) from bug_reports where created_at > now() - interval '1 day') >= 500 then raise exception 'limite'; end if;
  if uid is not null then select coalesce(is_test,false) into t from profiles where id = uid; end if;
  insert into bug_reports(user_id, session_id, message, view, item_ref, commit_sha, browser, is_test)
  values (uid, p_sid, left(trim(p_msg), 1000), left(p_view, 40), left(p_item, 80), left(p_commit, 40), left(p_browser, 120), t);
end $$;
revoke all on function public.report_problem(text,text,text,text,text,text) from public;
grant execute on function public.report_problem(text,text,text,text,text,text) to anon, authenticated;

create or replace function public.teacher_bug_reports() returns table (id bigint, created_at timestamptz, student text, message text, view text, item_ref text, commit_sha text, browser text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select b.id, b.created_at, coalesce(p.display_name, 'visitante'), b.message, b.view, b.item_ref, b.commit_sha, b.browser, b.status
    from bug_reports b left join profiles p on p.id = b.user_id order by (b.status = 'new') desc, b.created_at desc limit 100;
end $$;
create or replace function public.teacher_set_bug_status(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  if p_status not in ('new','seen','fixed') then raise exception 'invalid'; end if;
  update bug_reports set status = p_status where id = p_id;
end $$;
create or replace function public.teacher_error_summary() returns table (kind text, message text, source text, commit_sha text, n bigint, last_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select e.kind, e.message, e.source, e.commit_sha, count(*), max(e.created_at) from client_events e
    where e.created_at > now() - interval '7 days' and e.kind <> 'perf' group by 1,2,3,4 order by max(e.created_at) desc limit 50;
end $$;
revoke all on function public.teacher_bug_reports(), public.teacher_set_bug_status(bigint,text), public.teacher_error_summary() from public, anon;
grant execute on function public.teacher_bug_reports(), public.teacher_set_bug_status(bigint,text), public.teacher_error_summary() to authenticated;
