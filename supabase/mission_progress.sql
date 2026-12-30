-- Progresso da trilha da missão. Cria uma tabela nova e não altera as existentes.
begin;

create table public.mission_progress (
  student_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 120000),
  updated_at timestamptz not null default now()
);
alter table public.mission_progress enable row level security;
revoke all on public.mission_progress from public, anon, authenticated;
grant select, insert, update on public.mission_progress to authenticated;

-- O aluno lê e grava só a própria linha.
create policy mission_own_read on public.mission_progress for select to authenticated
using (student_id = (select auth.uid()));
create policy mission_own_insert on public.mission_progress for insert to authenticated
with check (student_id = (select auth.uid()));
create policy mission_own_update on public.mission_progress for update to authenticated
using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- O instrutor só lê, e só dos alunos com ficha ativa dele.
create policy mission_instructor_read on public.mission_progress for select to authenticated
using ((select public.is_instructor()) and exists (
  select 1 from public.personal_track_enrollments e
  where e.student_id = mission_progress.student_id and e.active and e.instructor_id = (select auth.uid())));

-- A hora vem do banco, não do celular.
create function public.mission_progress_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger mission_progress_touch before insert or update on public.mission_progress
for each row execute function public.mission_progress_touch();

commit;

-- Para desfazer (apaga o progresso gravado):
-- drop table public.mission_progress; drop function public.mission_progress_touch();
