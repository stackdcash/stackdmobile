-- Web Push: device subscriptions + server-readable reminder preferences.
-- Safe to run on an existing database.

-- Reminder prefs need to live in the DB (not just localStorage) so the
-- scheduled function can decide who to notify and when.
alter table users
  add column if not exists reminder_enabled boolean not null default false,
  add column if not exists reminder_time text not null default '20:00',
  add column if not exists weekly_digest boolean not null default false,
  add column if not exists timezone text,
  add column if not exists reminder_last_sent date;

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

create index if not exists idx_push_subs_user on push_subscriptions (user_id);

alter table push_subscriptions enable row level security;

drop policy if exists "own push subscriptions" on push_subscriptions;
create policy "own push subscriptions" on push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
