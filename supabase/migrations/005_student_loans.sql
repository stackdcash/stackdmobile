-- Student loans: total owed + years in university, used to derive a monthly
-- set-aside. Safe to run on an existing database.

alter table budgets
  add column if not exists student_loan_total numeric not null default 0,
  add column if not exists university_years numeric not null default 0;
