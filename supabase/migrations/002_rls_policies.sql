-- Row Level Security: every user can only read and write their own rows.

alter table users enable row level security;
alter table budgets enable row level security;
alter table fixed_expenses enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table check_ins enable row level security;

-- users: the row is the user themselves (id = auth.uid()).
drop policy if exists "users own profile" on users;
create policy "users own profile" on users
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- budgets
drop policy if exists "own budgets" on budgets;
create policy "own budgets" on budgets
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- fixed_expenses
drop policy if exists "own fixed_expenses" on fixed_expenses;
create policy "own fixed_expenses" on fixed_expenses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- categories
drop policy if exists "own categories" on categories;
create policy "own categories" on categories
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- transactions
drop policy if exists "own transactions" on transactions;
create policy "own transactions" on transactions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- goals
drop policy if exists "own goals" on goals;
create policy "own goals" on goals
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- check_ins
drop policy if exists "own check_ins" on check_ins;
create policy "own check_ins" on check_ins
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
