create table public.suit_pilot_intakes (
 enrollment_id uuid primary key references public.personal_track_enrollments(id)
   check (enrollment_id = 'c6a99bd4-a7ab-46dd-864f-5c7ada7aaa32'),
 goal text not null check (length(btrim(goal)) between 5 and 500),
 situation text not null check (length(btrim(situation)) between 5 and 1000),
 level text not null check (level in ('A0','A1','A2','B1','B2','C1','C2')),
 study_days smallint not null check (study_days between 1 and 7),
 session_minutes smallint not null default 30 check (session_minutes = 30),
 ai_opt_in boolean not null check (ai_opt_in)
);
create table public.suit_pilot_drafts (
 enrollment_id uuid primary key references public.suit_pilot_intakes(enrollment_id),
 sessions jsonb not null check (jsonb_typeof(sessions)='array' and jsonb_array_length(sessions)=4)
);
alter table public.suit_pilot_intakes enable row level security;
alter table public.suit_pilot_drafts enable row level security;
revoke all on public.suit_pilot_intakes,public.suit_pilot_drafts from public,anon,authenticated;
grant select,insert on public.suit_pilot_intakes to authenticated;
grant select on public.suit_pilot_drafts to authenticated;
grant select,insert on public.suit_pilot_drafts to service_role;

create policy suit_intake_read on public.suit_pilot_intakes for select to authenticated using (
 exists(select 1 from public.personal_track_enrollments e where e.id=suit_pilot_intakes.enrollment_id
 and (e.student_id=(select auth.uid()) or (e.instructor_id=(select auth.uid()) and (select public.is_instructor()))))
);
create policy suit_intake_submit on public.suit_pilot_intakes for insert to authenticated with check (
 exists(select 1 from public.personal_track_enrollments e where e.id=suit_pilot_intakes.enrollment_id
 and e.student_id=(select auth.uid()))
);
create policy suit_draft_review on public.suit_pilot_drafts for select to authenticated using (
 exists(select 1 from public.personal_track_enrollments e where e.id=suit_pilot_drafts.enrollment_id
 and e.instructor_id=(select auth.uid()) and (select public.is_instructor()))
);
