alter policy personal_enrollment_read on public.personal_track_enrollments
using (active and (
  (student_id = (select auth.uid()) and exists (
    select 1 from public.profiles p where p.id = student_id and p.premium = 'active'
  ))
  or (instructor_id = (select auth.uid()) and (select public.is_instructor()))
));

alter table public.personal_track_intakes
  add column claude_opt_in boolean not null default false;

alter table public.personal_track_ai_drafts
  add column provider text not null default 'gemini' check (provider in ('gemini', 'claude'));

grant update (claude_opt_in) on public.personal_track_intakes to authenticated;
create policy individual_intake_claude_consent on public.personal_track_intakes
for update to authenticated
using (exists (select 1 from public.personal_track_enrollments e
  where e.id = enrollment_id and e.active and e.student_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = e.student_id and p.premium = 'active')))
with check (exists (select 1 from public.personal_track_enrollments e
  where e.id = enrollment_id and e.active and e.student_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = e.student_id and p.premium = 'active')));

grant update on public.personal_track_ai_drafts to service_role;
create trigger validate_personal_ai_draft_update before update on public.personal_track_ai_drafts
for each row execute function personal_track_private.validate_plan();

create function personal_track_private.start_premium()
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  instructor uuid;
  track_id uuid;
  label text;
begin
  if actor is null or not exists (
    select 1 from auth.users u join public.profiles p on p.id = u.id
    where u.id = actor and u.email_confirmed_at is not null and p.premium = 'active'
  ) then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;

  select e.id into track_id from public.personal_track_enrollments e
    where e.student_id = actor and e.active;
  if track_id is not null then
    update public.personal_track_enrollments
      set plan_mode = 'individual'
      where id = track_id and plan_mode = 'catalog';
    return track_id;
  end if;

  select u.id into instructor
    from auth.users u
    where pg_catalog.lower(u.email) = 'freitascae@gmail.com' and u.email_confirmed_at is not null
      and exists (select 1 from public.instructors i where i.email = pg_catalog.lower(u.email));
  if instructor is null or instructor = actor then
    raise exception using errcode = 'P0001', message = 'instructor_assignment_unavailable';
  end if;

  select nullif(pg_catalog.left(pg_catalog.btrim(p.display_name), 80), '') into label
    from public.profiles p where p.id = actor;
  insert into public.personal_track_enrollments (student_id, instructor_id, student_label, plan_title, plan_mode)
    values (actor, instructor, coalesce(label, 'Aluno Premium'), 'Minha trilha de inglês', 'individual')
    on conflict (student_id) do nothing;

  select e.id into track_id from public.personal_track_enrollments e
    where e.student_id = actor and e.active;
  if track_id is null then
    raise exception using errcode = '42501', message = 'inactive_assignment';
  end if;
  return track_id;
end;
$$;
revoke all on function personal_track_private.start_premium() from public, anon, authenticated;
grant execute on function personal_track_private.start_premium() to authenticated;
create function public.personal_track_start_premium()
returns uuid language sql security invoker set search_path = ''
as $$ select personal_track_private.start_premium(); $$;
revoke all on function public.personal_track_start_premium() from public, anon, authenticated;
grant execute on function public.personal_track_start_premium() to authenticated;
