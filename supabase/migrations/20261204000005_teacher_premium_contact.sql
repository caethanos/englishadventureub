-- Níveis B2, C1 e C2
insert into public.level_goals (level, word_goal) values ('B2', 4000), ('C1', 6000), ('C2', 8000) on conflict (level) do nothing;

-- Contato, premium e visitas
alter table public.profiles
  add column contact_email text check (char_length(contact_email) <= 200),
  add column phone text check (char_length(phone) <= 40),
  add column profession text check (char_length(profession) <= 120),
  add column contact_done boolean not null default false,
  add column premium text not null default 'none' check (premium in ('none','requested','active')),
  add column premium_requested_at timestamptz,
  add column visits integer not null default 0,
  add column last_visit date;

-- Instrutores (acesso ao painel). Quem está nesta lista enxerga os dados dos alunos.
create table public.instructors (email text primary key check (email = lower(email)));
alter table public.instructors enable row level security;  -- sem políticas: só via funções
insert into public.instructors (email) values ('freitascae@gmail.com');

create or replace function public.is_instructor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.instructors where email = lower(coalesce((select auth.jwt() ->> 'email'), '')));
$$;
revoke execute on function public.is_instructor() from public, anon;
grant execute on function public.is_instructor() to authenticated;

-- O aluno não pode se dar premium nem mexer nas visitas pelo cliente
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.premium := 'none'; new.premium_requested_at := null; new.visits := 0; new.last_visit := null;
    else
      new.premium := old.premium; new.premium_requested_at := old.premium_requested_at; new.visits := old.visits; new.last_visit := old.last_visit;
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard_trg before insert or update on public.profiles for each row execute function public.profiles_guard();

-- Lista de marketing (somente com consentimento do aluno)
create table public.marketing_list (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(email) <= 200),
  name text, phone text, profession text,
  consented_at timestamptz not null default now(),
  source text not null default 'cadastro'
);
alter table public.marketing_list enable row level security;

create or replace function public.save_contact(p_email text, p_phone text, p_profession text, p_marketing boolean)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := (select auth.uid()); nm text;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(p_email) > 200 then raise exception 'invalid email'; end if;
  if char_length(coalesce(p_phone, '')) < 8 or char_length(p_phone) > 40 then raise exception 'invalid phone'; end if;
  if char_length(coalesce(p_profession, '')) < 2 or char_length(p_profession) > 120 then raise exception 'invalid profession'; end if;
  update public.profiles set contact_email = lower(trim(p_email)), phone = trim(p_phone), profession = trim(p_profession), contact_done = true, updated_at = now() where id = uid returning display_name into nm;
  if p_marketing then
    insert into public.marketing_list(user_id, email, name, phone, profession) values (uid, lower(trim(p_email)), nm, trim(p_phone), trim(p_profession))
    on conflict (user_id) do update set email = excluded.email, name = excluded.name, phone = excluded.phone, profession = excluded.profession;
  else
    delete from public.marketing_list where user_id = uid;
  end if;
end $$;

create or replace function public.register_visit() returns integer
language plpgsql security definer set search_path = public as $$
declare uid uuid := (select auth.uid()); n integer;
begin
  if uid is null then return 0; end if;
  update public.profiles set visits = visits + 1, last_visit = current_date where id = uid and last_visit is distinct from current_date returning visits into n;
  if n is null then select visits into n from public.profiles where id = uid; end if;
  return coalesce(n, 0);
end $$;

create or replace function public.request_premium() returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  update public.profiles set premium = 'requested', premium_requested_at = now() where id = (select auth.uid()) and premium = 'none';
end $$;

-- Painel do professor
create or replace function public.teacher_students()
returns table (user_id uuid, display_name text, email text, contact_email text, phone text, profession text, level text, premium text, visits integer, last_visit date, created_at timestamptz,
  sentences_done bigint, attempts_total bigint, avg_accuracy numeric, last_attempt timestamptz, skills_done bigint, alex_done bigint, recordings bigint, marketing boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query
  select p.id, p.display_name, u.email::text, p.contact_email, p.phone, p.profession,
    coalesce(p.placed_level, p.onboarding ->> 'level', 'A1'), p.premium, p.visits, p.last_visit, p.created_at,
    (select count(*) from public.sentence_progress sp where sp.user_id = p.id and sp.completed),
    (select count(*) from public.attempts a where a.user_id = p.id),
    (select round(avg(a.accuracy), 3) from public.attempts a where a.user_id = p.id),
    (select max(a.created_at) from public.attempts a where a.user_id = p.id),
    (select count(*) from public.skill_progress k where k.user_id = p.id and k.done),
    (select count(*) from public.skill_progress k where k.user_id = p.id and k.done and k.item_id like 's-alex-%'),
    (select count(*) from public.recordings r where r.user_id = p.id),
    exists (select 1 from public.marketing_list m where m.user_id = p.id)
  from public.profiles p join auth.users u on u.id = p.id
  order by coalesce((select max(a.created_at) from public.attempts a where a.user_id = p.id), p.created_at) desc;
end $$;

create or replace function public.teacher_student_detail(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'onboarding', (select onboarding from public.profiles where id = p_user),
    'attempts', coalesce((select jsonb_agg(x) from (select sentence_id, accuracy, accent, hints, created_at from public.attempts where user_id = p_user order by created_at desc limit 25) x), '[]'::jsonb),
    'skills', coalesce((select jsonb_agg(x) from (select item_id, track_id, done, best_score, attempts, updated_at from public.skill_progress where user_id = p_user order by updated_at desc limit 60) x), '[]'::jsonb),
    'recordings', coalesce((select jsonb_agg(x) from (select id, coalesce(sentence_id, item_id) as target, storage_path, stt_score, transcript, created_at from public.recordings where user_id = p_user order by created_at desc limit 20) x), '[]'::jsonb),
    'weak_words', coalesce((select jsonb_agg(x) from (select word, misses from public.word_stats where user_id = p_user order by misses desc limit 12) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;

create or replace function public.teacher_set_premium(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  if p_status not in ('none','requested','active') then raise exception 'invalid status'; end if;
  update public.profiles set premium = p_status where id = p_user;
end $$;

create or replace function public.teacher_marketing() returns table (email text, name text, phone text, profession text, consented_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select m.email, m.name, m.phone, m.profession, m.consented_at from public.marketing_list m order by m.consented_at desc;
end $$;

revoke execute on function public.save_contact(text,text,text,boolean), public.register_visit(), public.request_premium(), public.teacher_students(), public.teacher_student_detail(uuid), public.teacher_set_premium(uuid,text), public.teacher_marketing() from public, anon;
grant execute on function public.save_contact(text,text,text,boolean), public.register_visit(), public.request_premium(), public.teacher_students(), public.teacher_student_detail(uuid), public.teacher_set_premium(uuid,text), public.teacher_marketing() to authenticated;

-- Instrutores ouvem as gravações dos alunos
create policy "instrutor ouve gravacoes" on storage.objects for select to authenticated
  using (bucket_id = 'recordings' and public.is_instructor());
