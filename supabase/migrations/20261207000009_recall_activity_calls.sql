-- Recall (relembrando): memoria pessoal de cada aluno, registro de tudo que ele faz e agendamento de conversa por telefone.
-- Convive com srs_cards (cartoes do vocabulario fixo); recall_cards guarda o que o aluno viu, escreveu, errou e traduziu.

create table public.recall_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  front text not null check (char_length(front) between 1 and 200),
  back text not null check (char_length(back) between 1 and 300),
  front_key text generated always as (lower(btrim(front))) stored,
  example text check (char_length(example) <= 300),
  ipa text check (char_length(ipa) <= 100),
  level text check (level in ('A1','A2','B1','B2','C1','C2')),
  source text not null check (source in ('vocab','listen','read','write','speak','translate','guide','call','manual')),
  source_ref text check (char_length(source_ref) <= 80),
  box smallint not null default 1 check (box between 1 and 5),
  due date not null default current_date,
  reps integer not null default 0,
  lapses integer not null default 0,
  last_seen timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, front_key)
);
create index recall_cards_due_idx on public.recall_cards (user_id, due);
alter table public.recall_cards enable row level security;
create policy "recall: ler os proprios" on public.recall_cards for select to authenticated using ((select auth.uid()) = user_id);
create policy "recall: apagar os proprios" on public.recall_cards for delete to authenticated using ((select auth.uid()) = user_id);

create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('vocab','listen','read','write','speak','translate','call','guide','exam','other')),
  item_ref text check (char_length(item_ref) <= 80),
  score numeric(4,3) check (score between 0 and 1),
  seconds integer check (seconds between 0 and 7200),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000),
  created_at timestamptz not null default now()
);
create index activity_log_user_idx on public.activity_log (user_id, created_at desc);
alter table public.activity_log enable row level security;
create policy "atividade: ler as proprias" on public.activity_log for select to authenticated using ((select auth.uid()) = user_id);

create table public.call_bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_start timestamptz not null,
  minutes smallint not null default 15 check (minutes between 5 and 15),
  phone text not null check (char_length(phone) between 8 and 40),
  topic text check (char_length(topic) <= 200),
  status text not null default 'requested' check (status in ('requested','confirmed','done','cancelled')),
  instructor_note text check (char_length(instructor_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index call_bookings_slot_uq on public.call_bookings (slot_start) where status in ('requested','confirmed');
create index call_bookings_user_idx on public.call_bookings (user_id, slot_start desc);
alter table public.call_bookings enable row level security;
create policy "ligacao: ler as proprias" on public.call_bookings for select to authenticated using ((select auth.uid()) = user_id);

-- Recall ----------------------------------------------------------------
create or replace function public.recall_add(p_front text, p_back text, p_example text default null, p_ipa text default null, p_level text default null, p_source text default 'manual', p_ref text default null)
returns public.recall_cards language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.recall_cards;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if (select count(*) from public.recall_cards where user_id = uid) >= 5000 then raise exception 'recall limit'; end if;
  insert into public.recall_cards as c (user_id, front, back, example, ipa, level, source, source_ref)
  values (uid, left(btrim(p_front),200), left(btrim(p_back),300), left(p_example,300), left(p_ipa,100), p_level, p_source, left(p_ref,80))
  on conflict (user_id, front_key) do update set
    example = coalesce(c.example, excluded.example), ipa = coalesce(c.ipa, excluded.ipa), level = coalesce(c.level, excluded.level)
  returning * into r;
  return r;
end $$;

create or replace function public.recall_due(p_limit integer default 20)
returns setof public.recall_cards language sql stable security definer set search_path = public as $$
  select * from public.recall_cards where user_id = auth.uid() and due <= current_date
  order by due, box limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

-- acertou: sobe uma caixa (revisa em 2, 4, 8, 16 dias); errou: volta para a caixa 1 e revisa amanha
create or replace function public.recall_review(p_id uuid, p_ok boolean)
returns public.recall_cards language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.recall_cards; nb smallint;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into r from public.recall_cards where id = p_id and user_id = uid for update;
  if not found then raise exception 'not found'; end if;
  if p_ok then
    nb := least(r.box + 1, 5);
    update public.recall_cards set box = nb, reps = reps + 1, last_seen = now(), due = current_date + (array[1,2,4,8,16])[nb]
      where id = p_id returning * into r;
  else
    update public.recall_cards set box = 1, lapses = lapses + 1, last_seen = now(), due = current_date + 1
      where id = p_id returning * into r;
  end if;
  return r;
end $$;

create or replace function public.log_activity(p_kind text, p_ref text default null, p_score numeric default null, p_seconds integer default null, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into public.activity_log (user_id, kind, item_ref, score, seconds, data)
  values (uid, p_kind, left(p_ref,80), p_score, p_seconds, coalesce(p_data, '{}'::jsonb));
end $$;

-- Conversa por telefone (ate 15 min) --------------------------------------
create or replace function public.book_call(p_slot timestamptz, p_phone text, p_topic text default null)
returns public.call_bookings language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.call_bookings;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if extract(minute from p_slot)::int % 15 <> 0 or extract(second from p_slot) <> 0 then raise exception 'invalid slot'; end if;
  if p_slot < now() + interval '2 hours' then raise exception 'slot too soon'; end if;
  if p_slot > now() + interval '30 days' then raise exception 'slot too far'; end if;
  if char_length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) < 8 then raise exception 'invalid phone'; end if;
  if exists (select 1 from public.call_bookings where user_id = uid and status in ('requested','confirmed') and slot_start > now()) then raise exception 'already booked'; end if;
  insert into public.call_bookings (user_id, slot_start, phone, topic)
  values (uid, p_slot, left(btrim(p_phone),40), left(p_topic,200)) returning * into r;
  return r;
end $$;

create or replace function public.cancel_call(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  update public.call_bookings set status = 'cancelled', updated_at = now()
   where id = p_id and user_id = uid and status in ('requested','confirmed');
end $$;

-- horarios ja ocupados (sem dados pessoais), para o aluno nao escolher um horario tomado
create or replace function public.call_slots_taken(p_from timestamptz, p_to timestamptz)
returns table (slot_start timestamptz) language sql stable security definer set search_path = public as $$
  select b.slot_start from public.call_bookings b
   where b.status in ('requested','confirmed') and b.slot_start >= p_from and b.slot_start < least(p_to, p_from + interval '35 days');
$$;

create or replace function public.teacher_calls()
returns table (id uuid, user_id uuid, student text, phone text, topic text, slot_start timestamptz, minutes smallint, status text, instructor_note text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select b.id, b.user_id, coalesce(p.display_name, u.email::text), b.phone, b.topic, b.slot_start, b.minutes, b.status, b.instructor_note, b.created_at
    from public.call_bookings b join public.profiles p on p.id = b.user_id join auth.users u on u.id = b.user_id
    where b.status in ('requested','confirmed') and b.slot_start > now() - interval '1 day'
    order by b.slot_start limit 200;
end $$;

create or replace function public.teacher_call_set(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  if p_status not in ('confirmed','done','cancelled') then raise exception 'invalid status'; end if;
  update public.call_bookings set status = p_status, instructor_note = left(p_note,500), updated_at = now() where id = p_id;
end $$;

revoke execute on function
  public.recall_add(text,text,text,text,text,text,text), public.recall_due(integer), public.recall_review(uuid,boolean),
  public.log_activity(text,text,numeric,integer,jsonb), public.book_call(timestamptz,text,text), public.cancel_call(uuid),
  public.call_slots_taken(timestamptz,timestamptz), public.teacher_calls(), public.teacher_call_set(uuid,text,text)
  from public, anon;
grant execute on function
  public.recall_add(text,text,text,text,text,text,text), public.recall_due(integer), public.recall_review(uuid,boolean),
  public.log_activity(text,text,numeric,integer,jsonb), public.book_call(timestamptz,text,text), public.cancel_call(uuid),
  public.call_slots_taken(timestamptz,timestamptz), public.teacher_calls(), public.teacher_call_set(uuid,text,text)
  to authenticated;
