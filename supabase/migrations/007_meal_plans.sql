-- Campus meal plan: a depleting allotment of meal swipes (and optional dining
-- dollars) that has to last a fixed window. One row per user, like budgets.
--   - reset 'weekly':   a per-week swipe allowance that refills every week
--                       (unused swipes don't roll over). week_anchor tracks the
--                       Monday the current swipes_remaining applies to.
--   - reset 'semester': a block of swipes for the whole term, flexible day to
--                       day, expiring at period_end.
-- Dining dollars are a separate $ balance for the term (optional; 0 = none).
-- Safe to run on an existing database.

create table if not exists meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  reset text not null default 'weekly',          -- 'weekly' | 'semester'
  swipes_total numeric not null default 0,        -- allotment per period (week or term)
  swipes_remaining numeric not null default 0,    -- remaining for the active period
  week_anchor date,                               -- Monday the weekly remaining applies to
  dining_total numeric not null default 0,        -- dining dollars allotment (term)
  dining_remaining numeric not null default 0,    -- current dining dollars balance
  period_end date,                                -- term end (semester + dining pace)
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_meal_plans_user on meal_plans (user_id);

-- Keep updated_at fresh (reuses the function defined in 001_schema.sql).
drop trigger if exists meal_plans_set_updated_at on meal_plans;
create trigger meal_plans_set_updated_at
  before update on meal_plans
  for each row execute function set_updated_at();

-- Row Level Security: a user can only read/write their own meal plan.
alter table meal_plans enable row level security;

drop policy if exists "own meal_plans" on meal_plans;
create policy "own meal_plans" on meal_plans
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
