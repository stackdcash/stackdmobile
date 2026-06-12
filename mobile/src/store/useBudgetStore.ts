import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { clamp, dayKey, startOfWeek } from '../lib/format';
import type {
  Budget,
  Category,
  FixedExpense,
  Goal,
  MealPlan,
  MealPlanReset,
  PayFrequency,
  Transaction,
} from '../lib/types';

export interface BudgetInput {
  monthly_income: number;
  monthly_savings: number;
  student_loan_total: number;
  student_loan_monthly: number;
  pay_frequency: PayFrequency;
  next_pay_date: string;
}

export interface TransactionInput {
  category_id: string | null;
  amount: number;
  note?: string | null;
  merchant?: string | null;
}

export interface CategoryInput {
  name: string;
  icon: string;
  color: string;
  weekly_limit: number | null;
}

export interface GoalInput {
  name: string;
  emoji: string;
  target_amount: number;
  current_amount?: number;
  target_date?: string | null;
}

export interface MealPlanInput {
  reset: MealPlanReset;
  swipes_total: number;
  /** Defaults to swipes_total when omitted (a fresh period). */
  swipes_remaining?: number;
  dining_total: number;
  /** Defaults to dining_total when omitted. */
  dining_remaining?: number;
  period_end: string | null;
}

interface BudgetState {
  budget: Budget | null;
  fixedExpenses: FixedExpense[];
  categories: Category[];
  transactions: Transaction[];
  goals: Goal[];
  mealPlan: MealPlan | null;
  loaded: boolean;
  loading: boolean;

  loadAll: (userId: string) => Promise<void>;
  clear: () => void;

  saveBudget: (userId: string, input: BudgetInput) => Promise<void>;

  addFixedExpense: (
    userId: string,
    input: { name: string; amount: number; due_day?: number | null },
  ) => Promise<void>;
  updateFixedExpense: (
    id: string,
    patch: Partial<Pick<FixedExpense, 'name' | 'amount' | 'due_day'>>,
  ) => Promise<void>;
  deleteFixedExpense: (id: string) => Promise<void>;

  addCategory: (userId: string, input: CategoryInput) => Promise<Category | null>;
  updateCategory: (id: string, patch: Partial<CategoryInput>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategories: (orderedIds: string[]) => Promise<void>;

  addTransaction: (
    userId: string,
    input: TransactionInput,
  ) => Promise<Transaction | null>;
  updateTransaction: (
    id: string,
    patch: Partial<Pick<Transaction, 'amount' | 'category_id' | 'note' | 'merchant'>>,
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  addGoal: (userId: string, input: GoalInput) => Promise<Goal | null>;
  addToGoal: (id: string, amount: number) => Promise<Goal | null>;
  deleteGoal: (id: string) => Promise<void>;

  saveMealPlan: (userId: string, input: MealPlanInput) => Promise<void>;
  /** Add `delta` swipes (negative to use one); clamped to [0, swipes_total]. */
  adjustSwipes: (delta: number) => Promise<void>;
  /** Add `delta` dining dollars (negative to spend); clamped to [0, dining_total]. */
  adjustDining: (delta: number) => Promise<void>;
  deleteMealPlan: (id: string) => Promise<void>;

  resetAllData: (userId: string) => Promise<void>;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budget: null,
  fixedExpenses: [],
  categories: [],
  transactions: [],
  goals: [],
  mealPlan: null,
  loaded: false,
  loading: false,

  loadAll: async (userId) => {
    set({ loading: true });
    const [budgetRes, fixedRes, catRes, txRes, goalRes, mealRes] =
      await Promise.all([
        supabase.from('budgets').select('*').eq('user_id', userId).maybeSingle(),
        supabase
          .from('fixed_expenses')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: true }),
        supabase
          .from('categories')
          .select('*')
          .eq('user_id', userId)
          .order('sort_order', { ascending: true }),
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', userId)
          .order('logged_at', { ascending: false }),
        supabase
          .from('goals')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: true }),
        supabase
          .from('meal_plans')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
      ]);

    // Weekly plans don't roll over: if we've crossed into a new Mon–Sun week
    // since the stored anchor, refill swipes and persist the new anchor.
    let mealPlan = (mealRes.data as MealPlan | null) ?? null;
    if (mealPlan && mealPlan.reset === 'weekly') {
      const currentAnchor = dayKey(startOfWeek(new Date()));
      if (mealPlan.week_anchor !== currentAnchor) {
        mealPlan = {
          ...mealPlan,
          swipes_remaining: mealPlan.swipes_total,
          week_anchor: currentAnchor,
        };
        await supabase
          .from('meal_plans')
          .update({
            swipes_remaining: mealPlan.swipes_total,
            week_anchor: currentAnchor,
          })
          .eq('id', mealPlan.id);
      }
    }

    set({
      budget: (budgetRes.data as Budget | null) ?? null,
      fixedExpenses: (fixedRes.data as FixedExpense[] | null) ?? [],
      categories: (catRes.data as Category[] | null) ?? [],
      transactions: (txRes.data as Transaction[] | null) ?? [],
      goals: (goalRes.data as Goal[] | null) ?? [],
      mealPlan,
      loaded: true,
      loading: false,
    });
  },

  clear: () =>
    set({
      budget: null,
      fixedExpenses: [],
      categories: [],
      transactions: [],
      goals: [],
      mealPlan: null,
      loaded: false,
    }),

  saveBudget: async (userId, input) => {
    const existing = get().budget;
    if (existing) {
      const { data, error } = await supabase
        .from('budgets')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw error;
      set({ budget: data as Budget });
    } else {
      const { data, error } = await supabase
        .from('budgets')
        .insert({ user_id: userId, ...input })
        .select('*')
        .single();
      if (error) throw error;
      set({ budget: data as Budget });
    }
  },

  addFixedExpense: async (userId, input) => {
    const { data, error } = await supabase
      .from('fixed_expenses')
      .insert({
        user_id: userId,
        name: input.name,
        amount: input.amount,
        due_day: input.due_day ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    set({ fixedExpenses: [...get().fixedExpenses, data as FixedExpense] });
  },

  updateFixedExpense: async (id, patch) => {
    const { data, error } = await supabase
      .from('fixed_expenses')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    set({
      fixedExpenses: get().fixedExpenses.map((f) =>
        f.id === id ? (data as FixedExpense) : f,
      ),
    });
  },

  deleteFixedExpense: async (id) => {
    const { error } = await supabase.from('fixed_expenses').delete().eq('id', id);
    if (error) throw error;
    set({ fixedExpenses: get().fixedExpenses.filter((f) => f.id !== id) });
  },

  addCategory: async (userId, input) => {
    const sortOrder = get().categories.length;
    const { data, error } = await supabase
      .from('categories')
      .insert({ user_id: userId, ...input, sort_order: sortOrder })
      .select('*')
      .single();
    if (error) throw error;
    const category = data as Category;
    set({ categories: [...get().categories, category] });
    return category;
  },

  updateCategory: async (id, patch) => {
    const { data, error } = await supabase
      .from('categories')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    set({
      categories: get().categories.map((c) =>
        c.id === id ? (data as Category) : c,
      ),
    });
  },

  deleteCategory: async (id) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
    set({ categories: get().categories.filter((c) => c.id !== id) });
  },

  reorderCategories: async (orderedIds) => {
    // Reorder locally first for snappy UX, then persist sort_order.
    const byId = new Map(get().categories.map((c) => [c.id, c]));
    const reordered = orderedIds
      .map((id, index) => {
        const c = byId.get(id);
        return c ? { ...c, sort_order: index } : null;
      })
      .filter((c): c is Category => c !== null);
    set({ categories: reordered });

    await Promise.all(
      reordered.map((c) =>
        supabase.from('categories').update({ sort_order: c.sort_order }).eq('id', c.id),
      ),
    );
  },

  addTransaction: async (userId, input) => {
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        category_id: input.category_id,
        amount: input.amount,
        note: input.note ?? null,
        merchant: input.merchant ?? null,
        source: 'manual',
      })
      .select('*')
      .single();
    if (error) throw error;
    const tx = data as Transaction;
    set({ transactions: [tx, ...get().transactions] });
    return tx;
  },

  updateTransaction: async (id, patch) => {
    const { data, error } = await supabase
      .from('transactions')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    set({
      transactions: get().transactions.map((t) =>
        t.id === id ? (data as Transaction) : t,
      ),
    });
  },

  deleteTransaction: async (id) => {
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (error) throw error;
    set({ transactions: get().transactions.filter((t) => t.id !== id) });
  },

  addGoal: async (userId, input) => {
    const { data, error } = await supabase
      .from('goals')
      .insert({
        user_id: userId,
        name: input.name,
        emoji: input.emoji,
        target_amount: input.target_amount,
        current_amount: input.current_amount ?? 0,
        target_date: input.target_date ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    const goal = data as Goal;
    set({ goals: [...get().goals, goal] });
    return goal;
  },

  addToGoal: async (id, amount) => {
    const goal = get().goals.find((g) => g.id === id);
    if (!goal) return null;
    const nextAmount = goal.current_amount + amount;
    const completed = nextAmount >= goal.target_amount;
    const { data, error } = await supabase
      .from('goals')
      .update({ current_amount: nextAmount, completed })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    const updated = data as Goal;

    // Record the contribution as a dated outflow (source 'goal') so it reduces
    // safe-to-spend for the current pay period and ages out automatically after
    // payday — money set aside isn't money you can spend. The 'goal' source
    // keeps it out of spending analytics (Trends, "spent this week", etc.).
    const { data: txData, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: goal.user_id,
        category_id: null,
        amount,
        merchant: goal.name,
        note: `Saved to ${goal.name}`,
        source: 'goal',
      })
      .select('*')
      .single();
    if (txError) throw txError;

    set({
      goals: get().goals.map((g) => (g.id === id ? updated : g)),
      transactions: [txData as Transaction, ...get().transactions],
    });
    return updated;
  },

  deleteGoal: async (id) => {
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) throw error;
    set({ goals: get().goals.filter((g) => g.id !== id) });
  },

  saveMealPlan: async (userId, input) => {
    const existing = get().mealPlan;
    const row = {
      reset: input.reset,
      swipes_total: input.swipes_total,
      swipes_remaining: input.swipes_remaining ?? input.swipes_total,
      // Weekly plans anchor to the current week so the lazy refill knows when a
      // new week has started; semester plans have no weekly anchor.
      week_anchor:
        input.reset === 'weekly' ? dayKey(startOfWeek(new Date())) : null,
      dining_total: input.dining_total,
      dining_remaining: input.dining_remaining ?? input.dining_total,
      period_end: input.period_end,
    };
    if (existing) {
      const { data, error } = await supabase
        .from('meal_plans')
        .update(row)
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw error;
      set({ mealPlan: data as MealPlan });
    } else {
      const { data, error } = await supabase
        .from('meal_plans')
        .insert({ user_id: userId, ...row })
        .select('*')
        .single();
      if (error) throw error;
      set({ mealPlan: data as MealPlan });
    }
  },

  adjustSwipes: async (delta) => {
    const plan = get().mealPlan;
    if (!plan) return;
    const next = clamp(plan.swipes_remaining + delta, 0, plan.swipes_total);
    if (next === plan.swipes_remaining) return;
    set({ mealPlan: { ...plan, swipes_remaining: next } }); // optimistic
    const { error } = await supabase
      .from('meal_plans')
      .update({ swipes_remaining: next })
      .eq('id', plan.id);
    if (error) throw error;
  },

  adjustDining: async (delta) => {
    const plan = get().mealPlan;
    if (!plan) return;
    const next = clamp(plan.dining_remaining + delta, 0, plan.dining_total);
    if (next === plan.dining_remaining) return;
    set({ mealPlan: { ...plan, dining_remaining: next } }); // optimistic
    const { error } = await supabase
      .from('meal_plans')
      .update({ dining_remaining: next })
      .eq('id', plan.id);
    if (error) throw error;
  },

  deleteMealPlan: async (id) => {
    const { error } = await supabase.from('meal_plans').delete().eq('id', id);
    if (error) throw error;
    set({ mealPlan: null });
  },

  resetAllData: async (userId) => {
    for (const table of [
      'transactions',
      'check_ins',
      'goals',
      'categories',
      'fixed_expenses',
      'meal_plans',
      'budgets',
    ]) {
      await supabase.from(table).delete().eq('user_id', userId);
    }
    get().clear();
    set({ loaded: true });
  },
}));
