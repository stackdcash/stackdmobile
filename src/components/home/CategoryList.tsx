import { Link } from 'react-router-dom';
import { CategoryIcon } from '../../lib/icons';
import { ProgressBar } from '../shared/ProgressBar';
import { formatCompact } from '../../lib/format';
import type { CategorySpend } from '../../lib/types';

interface CategoryListProps {
  items: CategorySpend[];
  /** Header text — "This week" on Home, hidden when used inline. */
  heading?: string;
  seeAllTo?: string;
}

export function CategoryList({
  items,
  heading = 'This week',
  seeAllTo = '/trends',
}: CategoryListProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">{heading}</h2>
        <Link to={seeAllTo} className="text-[13px] font-medium text-accent">
          see all
        </Link>
      </div>

      <ul className="space-y-3">
        {items.map(({ category, spent, limit, percentUsed }) => (
          <li key={category.id} className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: `${category.color}22`, color: category.color }}
            >
              <CategoryIcon name={category.icon} size={20} />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[15px] font-medium text-white">
                  {category.name}
                </span>
                <span className="shrink-0 text-[13px] text-muted">
                  {formatCompact(spent)}
                  {limit ? ` / ${formatCompact(limit)}` : ''}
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
          </li>
        ))}
      </ul>
    </section>
  );
}
