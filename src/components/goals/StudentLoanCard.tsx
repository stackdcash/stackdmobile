import { ProgressBar } from '../shared/ProgressBar';
import { studentLoanMonthly } from '../../lib/calculations';
import { clamp, daysBetween, formatCompact } from '../../lib/format';
import type { Budget } from '../../lib/types';

const LOAN_COLOR = '#A855F7';
const DAYS_PER_MONTH = 30.4375;

interface StudentLoanCardProps {
  budget: Budget | null;
}

/**
 * Read-only "goal" for student loans: progress is how far you are through your
 * set-aside timeline (the monthly amount accrued over your years in school).
 * There's no "add money" — the monthly set-aside already comes off safe-to-spend.
 */
export function StudentLoanCard({ budget }: StudentLoanCardProps) {
  const total = budget?.student_loan_total ?? 0;
  const years = budget?.university_years ?? 0;
  if (!budget || total <= 0 || years <= 0) return null;

  const monthly = studentLoanMonthly(total, years);
  const totalMonths = years * 12;
  const elapsedMonths = clamp(
    daysBetween(new Date(budget.created_at), new Date()) / DAYS_PER_MONTH,
    0,
    totalMonths,
  );
  const percent = Math.round((elapsedMonths / totalMonths) * 100);
  const setAside = clamp(total * (elapsedMonths / totalMonths), 0, total);
  const monthsLeft = Math.max(0, Math.ceil(totalMonths - elapsedMonths));

  return (
    <article className="rounded-3xl border border-hairline bg-surface p-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🎓</span>
        <div>
          <h3 className="text-lg font-semibold text-white">Student loans</h3>
          <p className="text-[13px] text-faint">
            {formatCompact(monthly)}/mo set aside
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-[15px] font-medium text-white">
            ≈ {formatCompact(setAside)}{' '}
            <span className="text-faint">/ {formatCompact(total)}</span>
          </span>
          <span className="text-[15px] font-bold" style={{ color: LOAN_COLOR }}>
            {percent}%
          </span>
        </div>
        <ProgressBar percent={percent} color={LOAN_COLOR} height={10} />
      </div>

      <p className="mt-3 text-[13px] text-faint">
        {monthsLeft > 0
          ? `On track to cover it by graduation — about ${monthsLeft} month${monthsLeft === 1 ? '' : 's'} to go.`
          : "You're set to have it covered by graduation 🎉"}
      </p>
    </article>
  );
}
