-- Adds a recurring monthly savings amount to budgets ("pay yourself first").
-- Safe to run on an existing database.

alter table budgets
  add column if not exists monthly_savings numeric not null default 0;
