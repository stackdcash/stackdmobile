-- Stackd schema
-- Run with `supabase db reset` (local) or `supabase db push` (remote).

create table if not exists users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  first_name text,
  plan text not null default 'free',            -- 'free' | 'plus'
  stripe_customer_id text,
  stripe_subscription_id text,
  onboarding_complete boolean default false,
  created_at timestamptz default now()
);

create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  monthly_income numeric not null,
  monthly_savings numeric not null default 0,   -- set aside off the top each month
  pay_frequency text not null,                  -- 'weekly' | 'biweekly' | 'monthly' | 'irregular'
  next_pay_date date not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  name text not null,
  amount numeric not null,
  due_day integer,                              -- day of month (1-31)
  created_at timestamptz default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  name text not null,
  icon text not null,                           -- Tabler icon name e.g. 'tools-kitchen-2'
  color text not null,                          -- hex color
  weekly_limit numeric,
  sort_order integer default 0,
  created_at timestamptz default now()
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  amount numeric not null,
  note text,
  merchant text,
  logged_at timestamptz default now(),
  source text default 'manual'                  -- 'manual' | 'plaid'
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  name text not null,
  target_amount numeric not null,
  current_amount numeric not null default 0,
  emoji text default '🎯',
  target_date date,
  completed boolean default false,
  created_at timestamptz default now()
);

create table if not exists check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  checked_in_at timestamptz default now(),
  streak_count integer not null default 1,
  mood text                                     -- 'stressed' | 'neutral' | 'confident'
);

-- Indexes for the common access patterns.
create index if not exists idx_budgets_user on budgets (user_id);
create index if not exists idx_fixed_user on fixed_expenses (user_id);
create index if not exists idx_categories_user_sort on categories (user_id, sort_order);
create index if not exists idx_transactions_user_logged on transactions (user_id, logged_at desc);
create index if not exists idx_goals_user on goals (user_id);
create index if not exists idx_check_ins_user_date on check_ins (user_id, checked_in_at desc);

-- Keep budgets.updated_at fresh on update.
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists budgets_set_updated_at on budgets;
create trigger budgets_set_updated_at
  before update on budgets
  for each row execute function set_updated_at();
