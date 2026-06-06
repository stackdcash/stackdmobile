import { Link } from 'react-router-dom';
import { CategoryIcon } from '../../lib/icons';
import { formatCurrency, relativeTime } from '../../lib/format';
import type { Category, Transaction } from '../../lib/types';

interface RecentTransactionsProps {
  transactions: Transaction[];
  categoryById: Map<string, Category>;
  allTransactionsTo?: string;
}

export function RecentTransactions({
  transactions,
  categoryById,
  allTransactionsTo = '/trends',
}: RecentTransactionsProps) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">Recent</h2>
        <Link
          to={allTransactionsTo}
          className="text-[13px] font-medium text-accent"
        >
          all transactions
        </Link>
      </div>

      {transactions.length === 0 ? (
        <p className="rounded-2xl border border-hairline bg-surface p-4 text-[15px] text-faint">
          Nothing logged yet. Tap the + to add your first one.
        </p>
      ) : (
        <ul className="space-y-2">
          {transactions.map((t) => {
            const category = t.category_id
              ? categoryById.get(t.category_id)
              : undefined;
            const title =
              t.merchant || t.note || category?.name || 'Transaction';
            return (
              <li
                key={t.id}
                className="flex items-center gap-3 rounded-2xl border border-hairline bg-surface px-3 py-2.5"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: category ? `${category.color}22` : '#ffffff14',
                    color: category?.color ?? '#a1a1aa',
                  }}
                >
                  <CategoryIcon name={category?.icon ?? 'dots'} size={18} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium text-white">
                    {title}
                  </p>
                  <p className="text-[13px] text-faint">
                    {relativeTime(t.logged_at)}
                  </p>
                </div>

                <span className="shrink-0 text-[15px] font-semibold text-white">
                  −{formatCurrency(t.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
