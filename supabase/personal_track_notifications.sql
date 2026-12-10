create table public.personal_track_notifications (
 id uuid primary key default gen_random_uuid(),
 enrollment_id uuid not null references public.personal_track_enrollments(id),
 body text not null default '' check (char_length(body) <= 2000),
 media_kind text check(media_kind in ('audio','video')),
 media_path text unique,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 check (length(btrim(body)) > 0 or media_path is not null),
 check ((media_kind is null) = (media_path is null))
);
alter table public.personal_track_notifications enable row level security;
revoke all on public.personal_track_notifications from public, anon, authenticated;
grant select on public.personal_track_notifications to authenticated;
grant insert (enrollment_id,body,media_kind,media_path) on public.personal_track_notifications to authenticated;
grant update (read_at) on public.personal_track_notifications to authenticated;

create policy track_notification_read on public.personal_track_notifications for select to authenticated
using (exists (select 1 from public.personal_track_enrollments e where e.id=personal_track_notifications.enrollment_id
 and (e.student_id=(select auth.uid()) or (e.instructor_id=(select auth.uid()) and (select public.is_instructor())))));
create policy track_notification_post on public.personal_track_notifications for insert to authenticated
with check (
  exists (select 1 from public.personal_track_enrollments e
    where e.id=enrollment_id and e.instructor_id=(select auth.uid()) and (select public.is_instructor()))
  and (media_path is null or (storage.foldername(media_path))[1]=enrollment_id::text)
);
create policy track_notification_ack on public.personal_track_notifications for update to authenticated
using (exists (select 1 from public.personal_track_enrollments e
  where e.id=enrollment_id and e.student_id=(select auth.uid())))
with check (read_at is not null and exists (select 1 from public.personal_track_enrollments e
  where e.id=enrollment_id and e.student_id=(select auth.uid())));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('personal-track-feedback','personal-track-feedback',false,20971520,
 array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/aac','video/mp4','video/webm','video/quicktime']);
create policy track_feedback_upload on storage.objects for insert to authenticated
with check (bucket_id='personal-track-feedback' and exists (
 select 1 from public.personal_track_enrollments e where e.id::text=(storage.foldername(name))[1]
 and e.instructor_id=(select auth.uid()) and (select public.is_instructor())
));
create policy track_feedback_media_read on storage.objects for select to authenticated
using (bucket_id='personal-track-feedback' and exists (
 select 1 from public.personal_track_notifications n
 join public.personal_track_enrollments e on e.id=n.enrollment_id
 where n.media_path=objects.name
 and (e.student_id=(select auth.uid()) or (e.instructor_id=(select auth.uid()) and (select public.is_instructor())))
));
