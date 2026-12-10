alter table public.personal_track_enrollments
  add column plan_title text not null default 'Inglês para viver e trabalhar no Quênia'
    check (char_length(btrim(plan_title)) between 1 and 80),
  add column session_keys text[] not null default array['ride','house','ward','review']
    check (array_ndims(session_keys) = 1 and cardinality(session_keys) = 4
      and array_position(session_keys, null) is null
      and session_keys <@ array['ride','house','ward','review','time','shop','help']);

create schema if not exists personal_track_private;
revoke all on schema personal_track_private from public, anon, authenticated;
grant usage on schema personal_track_private to authenticated;

-- Instructor-only operation. Runs with a fixed search path because Auth email and
-- Premium status must be read server-side. It never transfers an existing assignment.
create function personal_track_private.invite(p_email text, p_label text, p_title text, p_sessions text[])
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  target uuid;
  invitation uuid;
begin
  if actor is null or public.is_instructor() is not true then
    raise exception using errcode = '42501', message = 'instructor_required';
  end if;
  if p_email is null or pg_catalog.char_length(pg_catalog.btrim(p_email)) not between 5 and 254
      or p_label is null or pg_catalog.char_length(pg_catalog.btrim(p_label)) not between 1 and 80
      or p_title is null or pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 1 and 80
      or p_sessions is null or pg_catalog.array_ndims(p_sessions) is distinct from 1
      or pg_catalog.cardinality(p_sessions) <> 4
      or not (p_sessions <@ array['ride','house','ward','review','time','shop','help'])
      or (select count(distinct item) from pg_catalog.unnest(p_sessions) as item) <> 4 then
    raise exception using errcode = '22023', message = 'invalid_invitation';
  end if;

  select u.id into target
  from auth.users u
  join public.profiles p on p.id = u.id
  where pg_catalog.lower(u.email::text) = pg_catalog.lower(pg_catalog.btrim(p_email))
    and u.email_confirmed_at is not null and u.id <> actor and p.premium::text = 'active';

  if target is null then
    raise exception using errcode = 'P0001', message = 'student_not_eligible';
  end if;

  insert into public.personal_track_enrollments
    (student_id, instructor_id, student_label, plan_title, session_keys)
  values (target, actor, pg_catalog.btrim(p_label), pg_catalog.btrim(p_title), p_sessions)
  on conflict (student_id) do nothing
  returning id into invitation;

  if invitation is null then
    select e.id into invitation from public.personal_track_enrollments e
    where e.student_id = target and e.instructor_id = actor and e.active;
  end if;
  if invitation is null then
    raise exception using errcode = 'P0001', message = 'existing_assignment';
  end if;
  return invitation;
end;
$$;
revoke all on function personal_track_private.invite(text,text,text,text[]) from public, anon, authenticated;
grant execute on function personal_track_private.invite(text,text,text,text[]) to authenticated;

create function public.personal_track_invite(p_email text, p_label text, p_title text, p_sessions text[])
returns uuid language sql security invoker set search_path = ''
as $$
  select personal_track_private.invite(p_email, p_label, p_title, p_sessions);
$$;
revoke all on function public.personal_track_invite(text,text,text,text[]) from public, anon, authenticated;
grant execute on function public.personal_track_invite(text,text,text,text[]) to authenticated;
