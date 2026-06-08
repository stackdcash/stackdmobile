import { useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { usePrefsStore } from '../store/usePrefsStore';
import {
  dailyAllowanceToday,
  effectiveNextPayDate,
  fixedPerPeriod,
  incomePerPeriod,
  periodLengthDays,
  periodStartDate,
  safeToSpendToday,
  studentLoanMonthly,
} from '../lib/calculations';
import { startOfDay, weekdayName } from '../lib/format';
import type { SafeToSpend } from '../lib/types';

/** Parse a 'YYYY-MM-DD' date string as a local date (not UTC). */
function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/**
 * Computes the headline "safe to spend today" figure plus the supporting
 * numbers the home card needs. Returns null until a budget exists.
 */
export function useSafeToSpend(): SafeToSpend | null {
  const budget = useBudgetStore((s) => s.budget);
  const fixedExpenses = useBudgetStore((s) => s.fixedExpenses);
  const transactions = useBudgetStore((s) => s.transactions);
  const rolloverEnabled = usePrefsStore((s) => s.rolloverEnabled);

  return useMemo(() => {
    if (!budget) return null;

    const now = new Date();
    const today = startOfDay(now);
    // Resolve the upcoming payday so a past/stale stored date still works.
    const nextPay = effectiveNextPayDate(
      parseLocalDate(budget.next_pay_date),
      budget.pay_frequency,
      now,
    );
    const periodStart = periodStartDate(nextPay, budget.pay_frequency);

    const startToday = today.getTime();

    // Spend earlier in this period (rolls into today's allowance) vs. today's
    // spend (subtracted 1:1 from the headline).
    const spentBeforeToday = transactions
      .filter((t) => {
        const d = new Date(t.logged_at);
        return d >= periodStart && startOfDay(d).getTime() < startToday;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    const spentToday = transactions
      .filter((t) => startOfDay(new Date(t.logged_at)).getTime() === startToday)
      .reduce((sum, t) => sum + t.amount, 0);

    // Monthly savings + student-loan set-aside come off the top, like bills.
    const monthlySavings = budget.monthly_savings ?? 0;
    const monthlyLoan = studentLoanMonthly(
      budget.student_loan_total ?? 0,
      budget.university_years ?? 0,
    );

    const input = {
      monthlyIncome: budget.monthly_income,
      payFrequency: budget.pay_frequency,
      fixedExpenses: [
        ...fixedExpenses,
        { amount: monthlySavings },
        { amount: monthlyLoan },
      ],
      spentBeforeToday,
      spentToday,
      nextPayDate: nextPay,
      today: now,
      rollover: rolloverEnabled,
    };

    // Today's allowance (with rollover) and what's still safe after today's spend.
    const allowanceToday = dailyAllowanceToday(input);
    const amount = safeToSpendToday(input);

    // Stable "$X/day avg" baseline shown in the subtitle.
    const totalFixed =
      fixedExpenses.reduce((sum, e) => sum + e.amount, 0) +
      monthlySavings +
      monthlyLoan;
    const dailyAverage = Math.max(
      0,
      (incomePerPeriod(budget.monthly_income, budget.pay_frequency) -
        fixedPerPeriod(totalFixed, budget.pay_frequency)) /
        periodLengthDays(budget.pay_frequency),
    );

    // Progress + over-limit track TODAY'S allowance, so the bar reaches 100%
    // exactly as the headline hits $0.
    const percentUsed =
      allowanceToday > 0
        ? (spentToday / allowanceToday) * 100
        : spentToday > 0
          ? 100
          : 0;

    return {
      amount,
      dailyAverage,
      percentUsed,
      overToday: allowanceToday > 0 && spentToday > allowanceToday,
      spentToday,
      resetDay: weekdayName(nextPay),
    };
  }, [budget, fixedExpenses, transactions, rolloverEnabled]);
}
