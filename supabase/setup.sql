-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Creates the table for replies. Visitors can add a reply, but nobody can
-- read, change or delete replies through the website. Only you can see
-- them, in the Supabase dashboard.

create table if not exists public.new_year_responses (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text check (char_length(name) <= 80),
  feeling    text not null check (char_length(feeling) between 1 and 60),
  message    text not null check (char_length(message) between 1 and 3000),
  wish       text check (char_length(wish) <= 300)
);

alter table public.new_year_responses enable row level security;

-- Start from nothing, then allow exactly one thing: adding a reply.
revoke all on public.new_year_responses from anon, authenticated;
grant usage on schema public to anon;
grant insert (name, feeling, message, wish) on public.new_year_responses to anon;

drop policy if exists "Visitors can leave a reply" on public.new_year_responses;
create policy "Visitors can leave a reply"
  on public.new_year_responses
  for insert
  to anon
  with check (true);
