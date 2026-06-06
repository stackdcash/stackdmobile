import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { IconArrowDownRight, IconArrowUpRight } from '@tabler/icons-react';
import { formatCompact } from '../../lib/format';

interface StatRowProps {
  spentThisWeek: number;
  spentLastWeek: number;
  goalName: string | null;
  goalPercent: number | null;
}

function Cell({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 rounded-2xl border border-hairline bg-surface p-4">
      <p className="text-[13px] text-muted">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function StatRow({
  spentThisWeek,
  spentLastWeek,
  goalName,
  goalPercent,
}: StatRowProps) {
  const hasLast = spentLastWeek > 0;
  const deltaPercent = hasLast
    ? Math.round(((spentThisWeek - spentLastWeek) / spentLastWeek) * 100)
    : null;
  // Spending less than last week is the encouraging direction (green).
  const spendingLess = deltaPercent !== null && deltaPercent < 0;

  return (
    <div className="flex gap-3">
      <Cell label="Spent this week">
        <p className="text-xl font-bold text-white">
          {formatCompact(spentThisWeek)}
        </p>
        {deltaPercent !== null ? (
          <p
            className={`mt-0.5 flex items-center gap-0.5 text-[13px] ${
              spendingLess ? 'text-accent' : 'text-muted'
            }`}
          >
            {spendingLess ? (
              <IconArrowDownRight size={14} />
            ) : (
              <IconArrowUpRight size={14} />
            )}
            {Math.abs(deltaPercent)}% vs last week
          </p>
        ) : (
          <p className="mt-0.5 text-[13px] text-faint">First week — nice start</p>
        )}
      </Cell>

      <Cell label="Savings goal">
        {goalPercent !== null ? (
          <>
            <p className="text-xl font-bold text-white">{goalPercent}%</p>
            <p className="mt-0.5 truncate text-[13px] text-faint">
              {goalName}
            </p>
          </>
        ) : (
          <Link to="/goals" className="text-[15px] font-medium text-accent">
            Set a goal →
          </Link>
        )}
      </Cell>
    </div>
  );
}
