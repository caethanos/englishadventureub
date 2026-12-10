create function personal_track_private.provision_premium(p_student uuid, p_actor uuid)
returns void language sql security definer set search_path = ''
as $$
  insert into public.personal_track_enrollments
    (student_id, instructor_id, student_label, plan_title, plan_mode)
  select p.id, teacher.id,
    coalesce(nullif(pg_catalog.left(pg_catalog.btrim(p.display_name), 80), ''), 'Aluno Premium'),
    'Minha trilha de inglês', 'individual'
  from public.profiles p
  join auth.users student on student.id = p.id
  cross join lateral (
    select u.id from auth.users u
    join public.instructors i on i.email = pg_catalog.lower(u.email)
    where u.id <> p_student and u.email_confirmed_at is not null
      and (u.id = p_actor or pg_catalog.lower(u.email) = 'freitascae@gmail.com')
    order by (u.id = p_actor) desc nulls last
    limit 1
  ) teacher
  where p.id = p_student and p.premium = 'active'
    and not exists (select 1 from public.instructors i where i.email = pg_catalog.lower(student.email))
  on conflict (student_id) do nothing;
$$;
revoke all on function personal_track_private.provision_premium(uuid, uuid) from public, anon, authenticated;

create function personal_track_private.provision_on_premium()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.premium = 'active' then
    perform personal_track_private.provision_premium(new.id, auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function personal_track_private.provision_on_premium() from public, anon, authenticated;

create trigger provision_personal_track_on_premium
after insert or update of premium on public.profiles
for each row execute function personal_track_private.provision_on_premium();

select personal_track_private.provision_premium(p.id, null)
from public.profiles p where p.premium = 'active';
