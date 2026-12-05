-- Fala guiada: envios do aluno (texto, audio, video) e feedback do instrutor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('submissions', 'submissions', false, 41943040,
        array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/x-m4a','audio/aac','video/webm','video/mp4','video/quicktime'])
on conflict (id) do nothing;

create policy "envios: enviar na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "envios: ler da propria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "envios: apagar da propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "envios: instrutor ouve e ve" on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and public.is_instructor());

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  draft text check (char_length(draft) <= 4000),
  improved text check (char_length(improved) <= 4000),
  audio_path text, audio_mime text, stt_score numeric(4,3) check (stt_score between 0 and 1),
  video_path text, video_mime text,
  status text not null default 'draft' check (status in ('draft','sent','reviewed')),
  feedback text check (char_length(feedback) <= 2000),
  feedback_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_id)
);
create index submissions_status_idx on public.submissions(status, updated_at desc);
alter table public.submissions enable row level security;
create policy "envios: ler os proprios" on public.submissions for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.save_submission(p_item text, p_draft text, p_improved text, p_audio text, p_audio_mime text, p_score numeric, p_video text, p_video_mime text, p_send boolean)
returns public.submissions language plpgsql security definer set search_path = public as $$
declare r public.submissions; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_audio is not null and (storage.foldername(p_audio))[1] <> uid::text then raise exception 'invalid path'; end if;
  if p_video is not null and (storage.foldername(p_video))[1] <> uid::text then raise exception 'invalid path'; end if;
  insert into public.submissions as s (user_id, item_id, draft, improved, audio_path, audio_mime, stt_score, video_path, video_mime, status)
  values (uid, p_item, left(p_draft,4000), left(p_improved,4000), p_audio, p_audio_mime, p_score, p_video, p_video_mime, case when p_send then 'sent' else 'draft' end)
  on conflict (user_id, item_id) do update set
    draft = coalesce(excluded.draft, s.draft), improved = coalesce(excluded.improved, s.improved),
    audio_path = coalesce(excluded.audio_path, s.audio_path), audio_mime = coalesce(excluded.audio_mime, s.audio_mime),
    stt_score = coalesce(excluded.stt_score, s.stt_score),
    video_path = coalesce(excluded.video_path, s.video_path), video_mime = coalesce(excluded.video_mime, s.video_mime),
    status = case when p_send then 'sent' else s.status end, updated_at = now()
  returning * into r;
  return r;
end $$;

create or replace function public.teacher_submissions(p_user uuid default null)
returns table (id uuid, user_id uuid, student text, item_id text, draft text, improved text, audio_path text, audio_mime text, stt_score numeric, video_path text, video_mime text, status text, feedback text, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select s.id, s.user_id, coalesce(p.display_name, u.email::text), s.item_id, s.draft, s.improved, s.audio_path, s.audio_mime, s.stt_score, s.video_path, s.video_mime, s.status, s.feedback, s.updated_at
    from public.submissions s join public.profiles p on p.id = s.user_id join auth.users u on u.id = s.user_id
    where s.status <> 'draft' and (p_user is null or s.user_id = p_user) order by (s.status = 'sent') desc, s.updated_at desc limit 200;
end $$;

create or replace function public.teacher_feedback(p_id uuid, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  update public.submissions set feedback = left(p_text,2000), feedback_at = now(), status = 'reviewed', updated_at = now() where id = p_id;
end $$;

revoke execute on function public.save_submission(text,text,text,text,text,numeric,text,text,boolean), public.teacher_submissions(uuid), public.teacher_feedback(uuid,text) from public, anon;
grant execute on function public.save_submission(text,text,text,text,text,numeric,text,text,boolean), public.teacher_submissions(uuid), public.teacher_feedback(uuid,text) to authenticated;
