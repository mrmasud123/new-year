-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Records which parts of the surprise were visited. Like the replies,
-- visitors can only add rows; nobody can read them through the website.

create table if not exists public.visit_logs (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visit_id   uuid not null, -- a new random id each time the page is opened
  part       text not null check (part in (
    'site_opened',
    'surprise_opened',
    'message_seen',
    'video_started',
    'video_finished',
    'photo_seen',
    'form_seen',
    'reply_sent',
    'letter_read',
    'gift_seen',
    'gift_opened'
  )),
  unique (visit_id, part)
);

alter table public.visit_logs enable row level security;

-- Start from nothing, then allow exactly one thing: adding a log entry.
revoke all on public.visit_logs from anon, authenticated;
grant usage on schema public to anon;
grant insert (visit_id, part) on public.visit_logs to anon;

drop policy if exists "Visitors can log a visit" on public.visit_logs;
create policy "Visitors can log a visit"
  on public.visit_logs
  for insert
  to anon
  with check (true);

-- One row per visit, with true or false for every part. Times are Bangladesh time.
create or replace view public.visit_summary
with (security_invoker = true) as
select
  visit_id,
  min(created_at) at time zone 'Asia/Dhaka' as first_seen,
  max(created_at) at time zone 'Asia/Dhaka' as last_seen,
  bool_or(part = 'site_opened') as site_opened,
  bool_or(part = 'surprise_opened') as surprise_opened,
  bool_or(part = 'message_seen') as message_seen,
  bool_or(part = 'video_started') as video_started,
  bool_or(part = 'video_finished') as video_finished,
  bool_or(part = 'photo_seen') as photo_seen,
  bool_or(part = 'form_seen') as form_seen,
  bool_or(part = 'reply_sent') as reply_sent,
  bool_or(part = 'letter_read') as letter_read,
  bool_or(part = 'gift_seen') as gift_seen,
  bool_or(part = 'gift_opened') as gift_opened
from public.visit_logs
group by visit_id
order by first_seen desc;

revoke all on public.visit_summary from anon, authenticated;

-- Let the website see the new table straight away.
notify pgrst, 'reload schema';
