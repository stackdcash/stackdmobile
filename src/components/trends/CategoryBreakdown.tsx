import { useMemo } from 'react';
import { CategoryIcon } from '../../lib/icons';
import { ProgressBar } from '../shared/ProgressBar';
import { Sparkline } from '../shared/Sparkline';
import { weeklySpendByCategory } from '../../lib/calculations';
import { addDays, formatCompact, startOfWeek } from '../../lib/format';
import type { Category, Transaction } from '../../lib/types';

interface CategoryBreakdownProps {
  transactions: Transaction[];
  categories: Category[];
}

/** Spend within [weekStart, weekStart+7) for a single category. */
function weekSpend(
  transactions: Transaction[],
  categoryId: string,
  weekStart: Date,
): number {
  const start = weekStart.getTime();
  const end = addDays(weekStart, 7).getTime();
  return transactions
    .filter((t) => {
      if (t.category_id !== categoryId) return false;
      const d = new Date(t.logged_at).getTime();
      return d >= start && d < end;
    })
    .reduce((sum, t) => sum + t.amount, 0);
}

export function CategoryBreakdown({
  transactions,
  categories,
}: CategoryBreakdownProps) {
  const thisWeekStart = startOfWeek(new Date());

  const items = useMemo(
    () => weeklySpendByCategory(transactions, categories, thisWeekStart),
    [transactions, categories, thisWeekStart],
  );

  // Oldest → newest week starts for the 4-week sparkline.
  const weekStarts = useMemo(
    () => [3, 2, 1, 0].map((k) => addDays(thisWeekStart, -7 * k)),
    [thisWeekStart],
  );

  if (items.length === 0) return null;

  return (
    <section className="rounded-3xl border border-hairline bg-surface p-4">
      <h2 className="mb-4 text-base font-semibold text-white">By category</h2>
      <ul className="space-y-4">
        {items.map(({ category, spent, limit, percentUsed }) => {
          const series = weekStarts.map((ws) =>
            weekSpend(transactions, category.id, ws),
          );
          const trendingUp = series[3] > series[0];
          return (
            <li key={category.id} className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: `${category.color}22`,
                  color: category.color,
                }}
              >
                <CategoryIcon name={category.icon} size={18} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[15px] font-medium text-white">
                    {category.name}
                  </span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {formatCompact(spent)}
                    {limit ? ` of ${formatCompact(limit)}` : ''}
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar
                    percent={limit ? percentUsed : 0}
                    color={category.color}
                    useThreshold={Boolean(limit)}
                    height={6}
                  />
                </div>
              </div>

              <div className="shrink-0">
                <Sparkline
                  data={series}
                  color={trendingUp ? 'var(--color-warn)' : 'var(--color-accent)'}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
