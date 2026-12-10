alter table public.personal_track_enrollments
  add column plan_mode text not null default 'catalog' check (plan_mode in ('catalog','individual'));

-- Existing assignments retain their format. New invitations enter the individual workflow.
alter table public.personal_track_enrollments alter column plan_mode set default 'individual';

create table public.personal_track_intakes (
  enrollment_id uuid primary key references public.personal_track_enrollments(id) on delete cascade,
  goal text not null check (char_length(btrim(goal)) between 8 and 500),
  situation text not null check (char_length(btrim(situation)) between 8 and 1000),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1','C2','unsure')),
  availability text not null check (char_length(btrim(availability)) between 3 and 250),
  submitted_at timestamptz not null default now()
);
create table public.personal_track_individual_plans (
  enrollment_id uuid primary key references public.personal_track_enrollments(id) on delete cascade,
  sessions jsonb not null check (jsonb_typeof(sessions) = 'array' and jsonb_array_length(sessions) = 4 and octet_length(sessions::text) <= 35000),
  published_at timestamptz not null default now()
);
alter table public.personal_track_intakes enable row level security;
alter table public.personal_track_individual_plans enable row level security;
revoke all on public.personal_track_intakes, public.personal_track_individual_plans from public, anon, authenticated;
grant select on public.personal_track_intakes, public.personal_track_individual_plans to authenticated;
grant insert on public.personal_track_intakes to authenticated;
grant insert on public.personal_track_individual_plans to authenticated;

create policy individual_intake_read on public.personal_track_intakes for select to authenticated
using (exists (select 1 from public.personal_track_enrollments e
  where e.id = personal_track_intakes.enrollment_id and e.active
    and (e.student_id = (select auth.uid()) or (e.instructor_id = (select auth.uid()) and (select public.is_instructor())))));
create policy individual_intake_submit on public.personal_track_intakes for insert to authenticated
with check (exists (select 1 from public.personal_track_enrollments e
  where e.id = personal_track_intakes.enrollment_id and e.active and e.plan_mode='individual' and e.student_id = (select auth.uid())));
create policy individual_plan_read on public.personal_track_individual_plans for select to authenticated
using (exists (select 1 from public.personal_track_enrollments e
  where e.id = personal_track_individual_plans.enrollment_id and e.active
    and (e.student_id = (select auth.uid()) or (e.instructor_id = (select auth.uid()) and (select public.is_instructor())))));
create policy individual_plan_publish on public.personal_track_individual_plans for insert to authenticated
with check (
  exists (select 1 from public.personal_track_enrollments e
    where e.id = personal_track_individual_plans.enrollment_id and e.active and e.plan_mode='individual'
      and e.instructor_id = (select auth.uid()) and (select public.is_instructor()))
  and exists (select 1 from public.personal_track_intakes i where i.enrollment_id = personal_track_individual_plans.enrollment_id)
);

-- New slot keys keep previous catalog progress isolated from a bespoke plan.
alter table public.personal_track_progress drop constraint personal_track_progress_session_key_check;
alter table public.personal_track_progress add constraint personal_track_progress_session_key_check
check (session_key in ('ride','house','ward','review','time','shop','help','individual-1','individual-2','individual-3','individual-4'));
create policy individual_progress_insert_guard on public.personal_track_progress as restrictive for insert to authenticated
with check (session_key not like 'individual-%' or exists (
  select 1 from public.personal_track_individual_plans plan where plan.enrollment_id = personal_track_progress.enrollment_id
));
create policy individual_progress_update_guard on public.personal_track_progress as restrictive for update to authenticated
using (true)
with check (session_key not like 'individual-%' or exists (
  select 1 from public.personal_track_individual_plans plan where plan.enrollment_id = personal_track_progress.enrollment_id
));

-- Validate structured content independently of the browser.
create function personal_track_private.validate_plan() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare session jsonb; entry jsonb; field text; value text;
begin
  if jsonb_typeof(new.sessions) is distinct from 'array' or jsonb_array_length(new.sessions) <> 4 then
    raise exception 'four_sessions_required';
  end if;
  for session in select item from jsonb_array_elements(new.sessions) as item loop
    foreach field in array array['title','goal','listen','answer','write','speak','twist'] loop
      value := session->>field;
      if jsonb_typeof(session->field) is distinct from 'string' or char_length(btrim(value)) not between 1 and 500 then
        raise exception 'missing_session_field';
      end if;
    end loop;
    if jsonb_typeof(session->'minutes') is distinct from 'number' or session->>'minutes' !~ '^[0-9]{2}$'
       or (session->>'minutes')::integer not between 10 and 90 then
      raise exception 'invalid_duration';
    end if;
    if jsonb_typeof(session->'dialogue') is distinct from 'array' or jsonb_array_length(session->'dialogue') not between 2 and 8
       or jsonb_typeof(session->'phrases') is distinct from 'array' or jsonb_array_length(session->'phrases') not between 2 and 5 then
      raise exception 'invalid_material';
    end if;
    for entry in select item from jsonb_array_elements(session->'dialogue') as item loop
      if jsonb_typeof(entry) is distinct from 'string' or char_length(btrim(entry #>> '{}')) not between 1 and 250 then
        raise exception 'invalid_dialogue';
      end if;
    end loop;
    for entry in select item from jsonb_array_elements(session->'phrases') as item loop
      if jsonb_typeof(entry) is distinct from 'array' or jsonb_array_length(entry) <> 2
         or jsonb_typeof(entry->0) is distinct from 'string' or jsonb_typeof(entry->1) is distinct from 'string'
         or char_length(btrim(entry->>0)) not between 1 and 180 or char_length(btrim(entry->>1)) not between 1 and 180 then
        raise exception 'invalid_expression';
      end if;
    end loop;
  end loop;
  return new;
end;
$$;
create trigger validate_individual_plan before insert on public.personal_track_individual_plans
for each row execute function personal_track_private.validate_plan();
