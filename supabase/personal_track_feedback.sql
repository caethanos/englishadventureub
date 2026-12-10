create function personal_track_private.can_review_submission(p_item text, p_student uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select case when p_item ~ '^trilha-(escrita|fala)-' then exists (
    select 1 from public.personal_track_enrollments e
    where e.id::text = substring(p_item from '^trilha-(?:escrita|fala)-([0-9a-f-]{36})-')
      and e.student_id = p_student and e.instructor_id = (select auth.uid()) and e.active
  ) else true end;
$$;
revoke all on function personal_track_private.can_review_submission(text,uuid) from public, anon, authenticated;

create or replace function public.teacher_submissions(p_user uuid default null)
returns table(id uuid, user_id uuid, student text, item_id text, draft text, improved text, audio_path text,
  audio_mime text, stt_score numeric, video_path text, video_mime text, status text, feedback text, updated_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  return query select s.id, s.user_id, coalesce(p.display_name, u.email::text), s.item_id, s.draft, s.improved,
    s.audio_path, s.audio_mime, s.stt_score, s.video_path, s.video_mime, s.status, s.feedback, s.updated_at
  from public.submissions s join public.profiles p on p.id = s.user_id join auth.users u on u.id = s.user_id
  where s.status <> 'draft' and (p_user is null or s.user_id = p_user)
    and personal_track_private.can_review_submission(s.item_id, s.user_id)
  order by (s.status = 'sent') desc, s.updated_at desc limit 200;
end;
$$;

create or replace function public.teacher_feedback(p_id uuid, p_text text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_instructor() then raise exception 'forbidden'; end if;
  update public.submissions s set feedback = pg_catalog.left(p_text, 2000), feedback_at = now(),
    status = 'reviewed', updated_at = now()
  where s.id = p_id and personal_track_private.can_review_submission(s.item_id, s.user_id);
  if not found then raise exception 'forbidden'; end if;
end;
$$;

create function personal_track_private.can_read_submission_media(p_path text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.submissions s
    where (s.audio_path = p_path or s.video_path = p_path)
      and s.item_id ~ '^trilha-(escrita|fala)-'
      and not personal_track_private.can_review_submission(s.item_id, s.user_id)
  );
$$;
revoke all on function personal_track_private.can_read_submission_media(text) from public, anon, authenticated;
grant execute on function personal_track_private.can_read_submission_media(text) to authenticated;

alter policy "envios: instrutor ouve e ve" on storage.objects
using (bucket_id = 'submissions' and (select public.is_instructor())
  and personal_track_private.can_read_submission_media(name));
