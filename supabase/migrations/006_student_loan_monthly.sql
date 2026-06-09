-- Student loans, revised model: instead of deriving a payment from years in
-- university, the user picks how much to put toward their loans each month.
-- (university_years from 005 is now unused but left in place.)

alter table budgets
  add column if not exists student_loan_monthly numeric not null default 0;
