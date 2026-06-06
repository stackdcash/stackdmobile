import { useMemo } from 'react';
import { TopBar } from '../components/layout/TopBar';
import { PaycheckBreakdown } from '../components/trends/PaycheckBreakdown';
import { WeeklyBarChart } from '../components/trends/WeeklyBarChart';
import { CategoryBreakdown } from '../components/trends/CategoryBreakdown';
import { SpendingPersonality } from '../components/trends/SpendingPersonality';
import { useBudgetStore } from '../store/useBudgetStore';

export function Trends() {
  const allTransactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const budget = useBudgetStore((s) => s.budget);
  const fixedExpenses = useBudgetStore((s) => s.fixedExpenses);

  // Goal contributions are outflows, not spending — exclude from analytics.
  const transactions = useMemo(
    () => allTransactions.filter((t) => t.source !== 'goal'),
    [allTransactions],
  );

  return (
    <div className="mx-auto w-full max-w-5xl">
      <TopBar title="Trends" />
      <div className="space-y-5 px-5 pb-6 pt-1">
        <PaycheckBreakdown budget={budget} fixedExpenses={fixedExpenses} />
        {transactions.length === 0 && (
          <p className="rounded-2xl border border-hairline bg-surface p-4 text-[15px] text-faint">
            Log a few things and your trends will show up here.
          </p>
        )}
        <WeeklyBarChart transactions={transactions} categories={categories} />
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <CategoryBreakdown transactions={transactions} categories={categories} />
          <SpendingPersonality transactions={transactions} categories={categories} />
        </div>
      </div>
    </div>
  );
}
