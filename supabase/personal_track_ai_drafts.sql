alter table public.personal_track_intakes
  add column study_days smallint check (study_days between 1 and 7),
  add column session_minutes smallint check (session_minutes between 10 and 90),
  add column ai_opt_in boolean not null default false;

create table public.personal_track_ai_drafts (
  enrollment_id uuid primary key references public.personal_track_intakes(enrollment_id) on delete cascade,
  sessions jsonb not null check (jsonb_typeof(sessions) = 'array' and jsonb_array_length(sessions) = 4 and octet_length(sessions::text) <= 35000),
  created_at timestamptz not null default now()
);
alter table public.personal_track_ai_drafts enable row level security;
revoke all on public.personal_track_ai_drafts from public, anon, authenticated;
grant select on public.personal_track_ai_drafts to authenticated;
grant select, insert on public.personal_track_ai_drafts to service_role;
create policy personal_ai_draft_instructor_read on public.personal_track_ai_drafts for select to authenticated
using (exists (select 1 from public.personal_track_enrollments e
  where e.id = personal_track_ai_drafts.enrollment_id and e.active and e.plan_mode = 'individual'
    and e.instructor_id = (select auth.uid()) and (select public.is_instructor())));
create trigger validate_personal_ai_draft before insert on public.personal_track_ai_drafts
for each row execute function personal_track_private.validate_plan();
