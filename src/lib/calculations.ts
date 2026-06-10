// Core calculation logic. Every function here is pure (no side effects) and
// fully unit-testable — UI/state/IO live elsewhere.

import type {
  BudgetAlert,
  Category,
  CategorySpend,
  CheckIn,
  GoalProjection,
  MealPlan,
  MealPlanStatus,
  PayFrequency,
  SpendingPersonalityType,
  Transaction,
} from './types';
import {
  addDays,
  clamp,
  dayKey,
  daysBetween,
  formatCompact,
  formatShortDate,
  startOfDay,
  startOfWeek,
} from './format';

const PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  monthly: 12,
  irregular: 12,
};

const PERIOD_DAYS: Record<PayFrequency, number> = {
  weekly: 7,
  biweekly: 14,
  monthly: 30,
  irregular: 30,
};

/** Income that lands in a single pay period, derived from monthly income. */
export function incomePerPeriod(
  monthlyIncome: number,
  frequency: PayFrequency,
): number {
  return (monthlyIncome * 12) / PERIODS_PER_YEAR[frequency];
}

/** Monthly fixed expenses pro-rated to one pay period. */
export function fixedPerPeriod(
  totalMonthlyFixed: number,
  frequency: PayFrequency,
): number {
  return (totalMonthlyFixed * 12) / PERIODS_PER_YEAR[frequency];
}

export function periodLengthDays(frequency: PayFrequency): number {
  return PERIOD_DAYS[frequency];
}

/** Start date of the current pay period (one period length before next pay). */
export function periodStartDate(
  nextPayDate: Date,
  frequency: PayFrequency,
): Date {
  return addDays(startOfDay(nextPayDate), -PERIOD_DAYS[frequency]);
}

/**
 * The upcoming payday for the period that contains `today`. A stored
 * next_pay_date is fixed, so once it passes the budget would otherwise break;
 * this rolls it forward (or back, if it was set more than one period out) by
 * whole periods so it's always > today and its period [pay − periodDays, pay)
 * contains today. Keeps safe-to-spend correct indefinitely without the user
 * having to update their pay date.
 */
export function effectiveNextPayDate(
  nextPayDate: Date,
  frequency: PayFrequency,
  today: Date = new Date(),
): Date {
  const period = PERIOD_DAYS[frequency];
  const start = startOfDay(today);
  let pay = startOfDay(nextPayDate);

  // Roll forward past any payday that is today or earlier.
  let guard = 0;
  while (pay.getTime() <= start.getTime() && guard < 1000) {
    pay = addDays(pay, period);
    guard += 1;
  }
  // Roll back if the stored date is more than one period in the future, so the
  // period actually contains today.
  guard = 0;
  while (daysBetween(start, pay) > period && guard < 1000) {
    pay = addDays(pay, -period);
    guard += 1;
  }
  return pay;
}

export interface SafeToSpendInput {
  monthlyIncome: number;
  payFrequency: PayFrequency;
  /** Monthly fixed expenses (each `amount` is a monthly figure). */
  fixedExpenses: { amount: number }[];
  /** Spent on earlier days of this pay period (NOT including today). */
  spentBeforeToday: number;
  /** Spent so far today. */
  spentToday: number;
  nextPayDate: Date;
  today?: Date;
  /** Carry unspent money forward to later days (default true). */
  rollover?: boolean;
}

/**
 * Today's spending allowance (before today's own spending). Ignores today's
 * spend so the headline can drop 1:1 with it (see safeToSpendToday). Floored
 * at 0. Two modes:
 *
 *   - rollover on (default): you accrue the base daily amount each day of the
 *     pay period, so money you don't spend on earlier days carries forward to
 *     today; overspending earlier eats into it.
 *   - rollover off: a flat base daily amount, reset every day (no carry-over).
 */
export function dailyAllowanceToday(input: SafeToSpendInput): number {
  const today = startOfDay(input.today ?? new Date());
  const totalFixed = input.fixedExpenses.reduce((sum, e) => sum + e.amount, 0);

  const periodIncome = incomePerPeriod(input.monthlyIncome, input.payFrequency);
  const periodFixed = fixedPerPeriod(totalFixed, input.payFrequency);
  const periodDays = periodLengthDays(input.payFrequency);
  const base = Math.max(0, (periodIncome - periodFixed) / periodDays);

  // No carry-over: a fresh flat allowance each day.
  if (input.rollover === false) return base;

  // Carry-over: accrue `base` per elapsed day of the period, minus what's
  // already been spent earlier this period.
  const nextPay = effectiveNextPayDate(
    input.nextPayDate,
    input.payFrequency,
    today,
  );
  const periodStart = periodStartDate(nextPay, input.payFrequency);
  const daysElapsed = Math.min(
    periodDays,
    Math.max(1, daysBetween(periodStart, today) + 1),
  );
  return Math.max(0, base * daysElapsed - input.spentBeforeToday);
}

/**
 * Dollars still safe to spend today: today's allowance minus what's already
 * been spent today. Drops 1:1 with each purchase logged today and floors at 0.
 */
export function safeToSpendToday(input: SafeToSpendInput): number {
  return Math.max(0, dailyAllowanceToday(input) - input.spentToday);
}

/**
 * Spending grouped by category for the week starting `weekStart` (Mon 00:00).
 * Sorted by percentUsed descending.
 */
export function weeklySpendByCategory(
  transactions: Transaction[],
  categories: Category[],
  weekStart: Date,
): CategorySpend[] {
  const start = startOfDay(weekStart);
  const end = addDays(start, 7);

  const inWeek = transactions.filter((t) => {
    const d = new Date(t.logged_at);
    return d >= start && d < end;
  });

  return categories
    .map((category) => {
      const spent = inWeek
        .filter((t) => t.category_id === category.id)
        .reduce((sum, t) => sum + t.amount, 0);
      const limit = category.weekly_limit;
      const percentUsed = limit && limit > 0 ? (spent / limit) * 100 : 0;
      return { category, spent, limit, percentUsed };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);
}

/**
 * Consecutive days with a check-in. A streak survives a missed day until
 * midnight of the FOLLOWING day (grace period): if the most recent check-in is
 * today OR yesterday, the streak is still alive.
 */
export function currentStreak(
  checkIns: CheckIn[],
  now: Date = new Date(),
): number {
  if (checkIns.length === 0) return 0;

  const days = new Set(checkIns.map((c) => dayKey(new Date(c.checked_in_at))));
  const today = startOfDay(now);
  const yesterday = addDays(today, -1);

  let anchor: Date;
  if (days.has(dayKey(today))) anchor = today;
  else if (days.has(dayKey(yesterday))) anchor = yesterday;
  else return 0;

  let count = 0;
  let cursor = anchor;
  while (days.has(dayKey(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/** Whether the user has already checked in on the calendar day of `now`. */
export function hasCheckedInToday(
  checkIns: CheckIn[],
  now: Date = new Date(),
): boolean {
  const key = dayKey(startOfDay(now));
  return checkIns.some((c) => dayKey(new Date(c.checked_in_at)) === key);
}

const SOCIAL_CATEGORY = /food|drink|fun|coffee|bar|din(e|ing)|social|night|restaurant|going out/i;

/**
 * Assign a spending personality from the last 30 days of transactions by
 * analyzing time-of-day, category mix, frequency, and amount variance.
 */
export function spendingPersonality(
  transactions: Transaction[],
  categories: Category[] = [],
  now: Date = new Date(),
): SpendingPersonalityType {
  const since = addDays(startOfDay(now), -30);
  const recent = transactions.filter((t) => new Date(t.logged_at) >= since);
  const n = recent.length;
  if (n < 4) return 'The Consistent Spender';

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  let nightCount = 0;
  let socialCount = 0;
  const dayKeys = new Set<string>();
  let total = 0;
  for (const t of recent) {
    const d = new Date(t.logged_at);
    const hour = d.getHours();
    if (hour >= 21 || hour < 4) nightCount += 1;
    const name = t.category_id ? categoryName.get(t.category_id) ?? '' : '';
    if (SOCIAL_CATEGORY.test(name)) socialCount += 1;
    dayKeys.add(dayKey(d));
    total += t.amount;
  }

  const nightRatio = nightCount / n;
  const socialRatio = socialCount / n;
  const activeDays = Math.max(1, dayKeys.size);
  const perActiveDay = n / activeDays;
  const mean = total / n;

  // Coefficient of variation of amounts (volatility of spend size).
  const variance =
    recent.reduce((sum, t) => sum + (t.amount - mean) ** 2, 0) / n;
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

  if (nightRatio >= 0.4) return 'The Night Owl';
  if (socialRatio >= 0.5) return 'The Social Spender';
  if (perActiveDay >= 2 && mean < 25) return 'The Impulse Buyer';
  if (cv >= 1.1) return 'The Impulse Buyer';
  if (n <= 12 && mean >= 30) return 'The Planner';
  return 'The Consistent Spender';
}

/**
 * Projected completion date for a goal and the weekly amount needed to hit an
 * explicit target date.
 */
export function goalProjection(
  targetAmount: number,
  currentAmount: number,
  avgWeeklySavings: number,
  targetDate?: string | null,
  now: Date = new Date(),
): GoalProjection {
  const remaining = Math.max(0, targetAmount - currentAmount);

  let projectedCompletionDate: Date | null = null;
  if (remaining <= 0) {
    projectedCompletionDate = startOfDay(now);
  } else if (avgWeeklySavings > 0) {
    const weeks = remaining / avgWeeklySavings;
    projectedCompletionDate = addDays(startOfDay(now), Math.ceil(weeks * 7));
  }

  let weeklyAmountNeeded: number | null = null;
  let onTrack = true;
  if (targetDate) {
    const target = startOfDay(new Date(targetDate));
    const days = Math.max(1, daysBetween(startOfDay(now), target));
    const weeks = Math.max(1 / 7, days / 7);
    weeklyAmountNeeded = remaining / weeks;
    onTrack = remaining <= 0 ? true : avgWeeklySavings >= weeklyAmountNeeded;
  }

  return { projectedCompletionDate, weeklyAmountNeeded, onTrack };
}

/** A single fixed expense at/above this share of income is flagged as large. */
const LARGE_EXPENSE_SHARE = 0.35;
/** Below this share left for everyday spending, we flag a tight budget. */
const TIGHT_LEFTOVER_SHARE = 0.15;

/**
 * Budget-health alerts for the monthly paycheck allocation:
 *   - danger when bills (or bills + savings) exceed income,
 *   - warning when any single bill is a large slice of the paycheck,
 *   - warning when little is left for everyday spending.
 */
export function budgetAlerts(
  monthlyIncome: number,
  fixedExpenses: { name: string; amount: number }[],
  monthlySavings: number,
  monthlyLoan = 0,
): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];
  if (monthlyIncome <= 0) return alerts;

  const billsTotal = fixedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const savings = Math.max(0, monthlySavings);
  const loan = Math.max(0, monthlyLoan);
  const committed = billsTotal + savings + loan;
  const pct = (value: number) => Math.round((value / monthlyIncome) * 100);

  // Expenses exceed the paycheck — the headline danger.
  if (billsTotal > monthlyIncome) {
    alerts.push({
      level: 'danger',
      message: `Your bills (${formatCompact(billsTotal)}) are more than your ${formatCompact(monthlyIncome)} monthly income — about ${formatCompact(billsTotal - monthlyIncome)} short every month.`,
    });
  } else if (committed > monthlyIncome) {
    const parts = loan > 0 ? 'bills, savings and loans' : 'bills and savings';
    alerts.push({
      level: 'danger',
      message: `Your ${parts} (${formatCompact(committed)}) add up to more than your ${formatCompact(monthlyIncome)} income — there's nothing left for everyday spending.`,
    });
  }

  // Any single expense that's a large chunk of the paycheck.
  for (const expense of fixedExpenses) {
    if (expense.amount / monthlyIncome >= LARGE_EXPENSE_SHARE) {
      alerts.push({
        level: 'warn',
        message: `${expense.name} is ${pct(expense.amount)}% of your paycheck — that's a large chunk to commit.`,
      });
    }
  }

  // Tight everyday budget (only relevant when not already over).
  if (committed <= monthlyIncome) {
    const leftover = monthlyIncome - committed;
    if (leftover / monthlyIncome < TIGHT_LEFTOVER_SHARE) {
      alerts.push({
        level: 'warn',
        message: `Only ${formatCompact(leftover)} (${pct(leftover)}%) of your paycheck is left for everyday spending after bills and savings.`,
      });
    }
  }

  return alerts;
}

/** Parse a 'YYYY-MM-DD' string as a LOCAL date (avoids a UTC off-by-one day). */
function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/**
 * Derive a meal plan's "safe to use today" view, mirroring the dollar
 * safe-to-spend (see safeToSpendToday): the figure is the daily allowance
 * accrued so far this period minus everything used in the period — so it drops
 * 1:1 with each swipe / dining purchase and tops back up each new day. It is
 * deliberately NOT remaining ÷ days-left (that's a flat average that barely
 * moves per use). Periods:
 *   - weekly swipes:   the current Mon–Sun week (resets Sunday night).
 *   - semester swipes: the whole term (plan creation → period_end).
 *   - dining dollars:  always the whole term.
 * "Safe today" and the "/day avg" are null when there's no horizon to pace
 * against (a semester plan with no end date).
 */
export function mealPlanStatus(
  plan: MealPlan,
  now: Date = new Date(),
): MealPlanStatus {
  const today = startOfDay(now);

  // Term window (creation → period_end), shared by semester swipes and dining.
  let termDays: number | null = null;
  let termElapsed = 1;
  if (plan.period_end) {
    const termStart = startOfDay(new Date(plan.created_at));
    const termEnd = startOfDay(parseLocalDate(plan.period_end));
    const len = daysBetween(termStart, termEnd);
    if (len > 0) {
      termDays = len;
      termElapsed = clamp(daysBetween(termStart, today) + 1, 1, len);
    }
  }

  // The swipe period depends on the plan type.
  let swipesPeriodDays: number | null;
  let swipesElapsed: number;
  let resetLabel: string;
  if (plan.reset === 'weekly') {
    swipesPeriodDays = 7;
    swipesElapsed = clamp(daysBetween(startOfWeek(today), today) + 1, 1, 7);
    resetLabel = 'Resets Sunday';
  } else {
    swipesPeriodDays = termDays;
    swipesElapsed = termElapsed;
    resetLabel = plan.period_end
      ? `Ends ${formatShortDate(plan.period_end)}`
      : 'No end date set';
  }

  const swipesBase =
    swipesPeriodDays ? plan.swipes_total / swipesPeriodDays : null;
  const swipesUsed = plan.swipes_total - plan.swipes_remaining;
  const safeSwipesToday =
    swipesBase === null
      ? null
      : Math.max(0, swipesBase * swipesElapsed - swipesUsed);
  const swipesPercentUsed =
    plan.swipes_total > 0
      ? clamp((swipesUsed / plan.swipes_total) * 100, 0, 100)
      : 0;

  // Dining dollars always pace across the whole term (no weekly reset).
  const diningBase =
    termDays && plan.dining_total > 0 ? plan.dining_total / termDays : null;
  const diningUsed = plan.dining_total - plan.dining_remaining;
  const safeDiningToday =
    diningBase === null
      ? null
      : Math.max(0, diningBase * termElapsed - diningUsed);
  const diningPercentUsed =
    plan.dining_total > 0
      ? clamp((diningUsed / plan.dining_total) * 100, 0, 100)
      : 0;

  return {
    hasSwipes: plan.swipes_total > 0,
    swipesRemaining: plan.swipes_remaining,
    swipesTotal: plan.swipes_total,
    safeSwipesToday,
    swipesPerDay: swipesBase,
    swipesPercentUsed,
    resetLabel,
    hasDining: plan.dining_total > 0,
    diningRemaining: plan.dining_remaining,
    diningTotal: plan.dining_total,
    safeDiningToday,
    diningPerDay: diningBase,
    diningPercentUsed,
  };
}
