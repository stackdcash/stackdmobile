import { useCallback, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { TransactionInput } from '../store/useBudgetStore';
import { useAuthStore } from '../store/useAuthStore';
import type { Category, QuickPick, Transaction } from '../lib/types';

function computeQuickPicks(transactions: Transaction[]): QuickPick[] {
  const map = new Map<string, QuickPick>();
  for (const t of transactions) {
    if (!t.merchant) continue;
    const key = `${t.merchant.toLowerCase()}|${t.amount}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, {
        merchant: t.merchant,
        amount: t.amount,
        categoryId: t.category_id,
        count: 1,
      });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 3);
}

export function useTransactions() {
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const add = useBudgetStore((s) => s.addTransaction);
  const deleteTransaction = useBudgetStore((s) => s.deleteTransaction);
  const user = useAuthStore((s) => s.user);

  // Saving to a goal is logged as a 'goal' outflow (it reduces safe-to-spend),
  // but it isn't spending — keep it out of the recents list and quick picks.
  const spending = useMemo(
    () => transactions.filter((t) => t.source !== 'goal'),
    [transactions],
  );
  const recent = useMemo(() => spending.slice(0, 5), [spending]);
  const quickPicks = useMemo(() => computeQuickPicks(spending), [spending]);
  const categoryById = useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories],
  );

  const addTransaction = useCallback(
    (input: TransactionInput) => {
      if (!user) return Promise.resolve(null);
      return add(user.id, input);
    },
    [user, add],
  );

  return {
    transactions,
    recent,
    quickPicks,
    categoryById,
    addTransaction,
    deleteTransaction,
  };
}
