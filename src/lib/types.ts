// All shared TypeScript interfaces. These mirror the Supabase schema exactly
// (see supabase/migrations/001_schema.sql) plus a few derived/computed shapes.

export type Plan = 'free' | 'plus';

export type PayFrequency = 'weekly' | 'biweekly' | 'monthly' | 'irregular';

export type TransactionSource = 'manual' | 'plaid' | 'goal';

export type Mood = 'stressed' | 'neutral' | 'confident';

export interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  plan: Plan;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  onboarding_complete: boolean;
  created_at: string;
  // Server-readable reminder prefs (added in migration 004).
  reminder_enabled?: boolean;
  reminder_time?: string;
  weekly_digest?: boolean;
  timezone?: string | null;
  reminder_last_sent?: string | null;
}

export interface Budget {
  id: string;
  user_id: string;
  monthly_income: number;
  /** Amount set aside as savings each month, before daily spending. */
  monthly_savings: number;
  /** Total student-loan balance (added in migration 005). */
  student_loan_total?: number;
  /** Amount put toward loans each month (added in migration 006). */
  student_loan_monthly?: number;
  /** Deprecated — no longer used (kept for back-compat). */
  university_years?: number;
  pay_frequency: PayFrequency;
  next_pay_date: string; // ISO date (YYYY-MM-DD)
  created_at: string;
  updated_at: string;
}

export interface FixedExpense {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_day: number | null; // day of month 1-31
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string; // Tabler icon key, e.g. 'tools-kitchen-2'
  color: string; // hex
  weekly_limit: number | null;
  sort_order: number;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  note: string | null;
  merchant: string | null;
  logged_at: string; // ISO timestamp
  source: TransactionSource;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  emoji: string;
  target_date: string | null; // ISO date
  completed: boolean;
  created_at: string;
}

export interface CheckIn {
  id: string;
  user_id: string;
  checked_in_at: string; // ISO timestamp
  streak_count: number;
  mood: Mood | null;
}

// --- Derived / computed shapes ------------------------------------------------

export type SpendingPersonalityType =
  | 'The Planner'
  | 'The Impulse Buyer'
  | 'The Consistent Spender'
  | 'The Night Owl'
  | 'The Social Spender';

export interface CategorySpend {
  category: Category;
  spent: number;
  limit: number | null;
  percentUsed: number; // 0-100+ (can exceed 100 when over limit)
}

export interface SafeToSpend {
  /** Remaining dollars safe to spend for the rest of today (floored at 0). */
  amount: number;
  /** Baseline average daily allowance for the current pay period. */
  dailyAverage: number;
  /** How much of today's allowance is used, 0-100+. */
  percentUsed: number;
  /** True once today's spending has exceeded the daily allowance. */
  overToday: boolean;
  /** Total spent today. */
  spentToday: number;
  /** Weekday label of the next pay date, e.g. "Friday". */
  resetDay: string;
}

export interface BudgetAlert {
  level: 'warn' | 'danger';
  message: string;
}

export interface GoalProjection {
  /** Projected date the goal is reached at the current savings rate. */
  projectedCompletionDate: Date | null;
  /** Weekly amount required to hit an explicit target_date (null if none). */
  weeklyAmountNeeded: number | null;
  /** Whether the current pace meets the target date (true if no target date). */
  onTrack: boolean;
}

export interface QuickPick {
  merchant: string;
  amount: number;
  categoryId: string | null;
  count: number;
}
