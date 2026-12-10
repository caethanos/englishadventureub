create table public.personal_track_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  instructor_id uuid not null references auth.users(id) on delete cascade,
  student_label text not null check (char_length(student_label) between 1 and 80),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (student_id),
  check (student_id <> instructor_id)
);

create table public.personal_track_progress (
  enrollment_id uuid not null references public.personal_track_enrollments(id) on delete cascade,
  session_key text not null check (session_key in ('ride','house','ward','review','time','shop','help')),
  writing text not null default '' check (char_length(writing) <= 1000),
  completed boolean not null default false,
  practice jsonb check (practice is null or (jsonb_typeof(practice) = 'object' and octet_length(practice::text) <= 6000)),
  updated_at timestamptz not null default now(),
  primary key (enrollment_id, session_key)
);

create table public.personal_track_usage (
  enrollment_id uuid not null references public.personal_track_enrollments(id) on delete cascade,
  day date not null,
  calls smallint not null check (calls between 1 and 5),
  primary key (enrollment_id, day)
);

alter table public.personal_track_enrollments enable row level security;
alter table public.personal_track_progress enable row level security;
alter table public.personal_track_usage enable row level security;
revoke all on public.personal_track_enrollments, public.personal_track_progress, public.personal_track_usage from public, anon, authenticated;
grant select on public.personal_track_enrollments, public.personal_track_progress to authenticated;
grant insert, update on public.personal_track_progress to authenticated;

create policy personal_enrollment_read on public.personal_track_enrollments for select to authenticated
using (active and (student_id = (select auth.uid()) or (instructor_id = (select auth.uid()) and (select public.is_instructor()))));

create policy personal_progress_read on public.personal_track_progress for select to authenticated
using (exists (
  select 1 from public.personal_track_enrollments e
  where e.id = personal_track_progress.enrollment_id and e.active
    and (e.student_id = (select auth.uid())
      or (e.instructor_id = (select auth.uid()) and (select public.is_instructor())))
));

create policy personal_progress_insert on public.personal_track_progress for insert to authenticated
with check (exists (select 1 from public.personal_track_enrollments e where e.id = personal_track_progress.enrollment_id and e.active and e.student_id = (select auth.uid())));

create policy personal_progress_update on public.personal_track_progress for update to authenticated
using (exists (select 1 from public.personal_track_enrollments e where e.id = personal_track_progress.enrollment_id and e.active and e.student_id = (select auth.uid())))
with check (exists (select 1 from public.personal_track_enrollments e where e.id = personal_track_progress.enrollment_id and e.active and e.student_id = (select auth.uid())));

create function public.personal_track_take_call(p_enrollment uuid, p_student uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.personal_track_enrollments e where e.id = p_enrollment and e.active and e.student_id = p_student) then
    return false;
  end if;
  insert into public.personal_track_usage as meter (enrollment_id, day, calls)
  values (p_enrollment, (now() at time zone 'UTC')::date, 1)
  on conflict (enrollment_id, day) do update set calls = meter.calls + 1
    where meter.calls < 5;
  return found;
end;
$$;
revoke all on function public.personal_track_take_call(uuid, uuid) from public, anon, authenticated;
grant execute on function public.personal_track_take_call(uuid, uuid) to service_role;
grant select on public.personal_track_enrollments to service_role;
grant select, insert, update on public.personal_track_usage to service_role;

create function public.personal_track_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger personal_track_progress_updated before insert or update on public.personal_track_progress
for each row execute function public.personal_track_touch();
