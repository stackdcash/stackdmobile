import { ProgressBar } from '../shared/ProgressBar';
import { clamp, daysBetween, formatCompact } from '../../lib/format';
import type { Budget } from '../../lib/types';

const LOAN_COLOR = '#A855F7';
const DAYS_PER_MONTH = 30.4375;

interface StudentLoanCardProps {
  budget: Budget | null;
}

/**
 * Read-only "goal" for student loans: you chip away at the balance with a
 * monthly amount (which already comes off safe-to-spend), and progress is an
 * estimate of how much you've paid down at that pace.
 */
export function StudentLoanCard({ budget }: StudentLoanCardProps) {
  const total = budget?.student_loan_total ?? 0;
  const monthly = budget?.student_loan_monthly ?? 0;
  if (!budget || total <= 0) return null;

  const elapsedMonths = Math.max(
    0,
    daysBetween(new Date(budget.created_at), new Date()) / DAYS_PER_MONTH,
  );
  const paidSoFar = clamp(monthly * elapsedMonths, 0, total);
  const percent = total > 0 ? Math.round((paidSoFar / total) * 100) : 0;
  const monthsToGo = monthly > 0 ? Math.ceil((total - paidSoFar) / monthly) : null;

  return (
    <article className="rounded-3xl border border-hairline bg-surface p-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🎓</span>
        <div>
          <h3 className="text-lg font-semibold text-white">Student loans</h3>
          <p className="text-[13px] text-faint">
            {monthly > 0
              ? `${formatCompact(monthly)}/mo toward them`
              : 'Add a monthly amount in Settings'}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-[15px] font-medium text-white">
            ≈ {formatCompact(paidSoFar)}{' '}
            <span className="text-faint">/ {formatCompact(total)}</span>
          </span>
          <span className="text-[15px] font-bold" style={{ color: LOAN_COLOR }}>
            {percent}%
          </span>
        </div>
        <ProgressBar percent={percent} color={LOAN_COLOR} height={10} />
      </div>

      <p className="mt-3 text-[13px] text-faint">
        {paidSoFar >= total
          ? 'Paid off — nice work! 🎉'
          : monthsToGo !== null
            ? `At this pace, about ${monthsToGo} month${monthsToGo === 1 ? '' : 's'} to go.`
            : 'Set a monthly amount to start chipping away.'}
      </p>
    </article>
  );
}
