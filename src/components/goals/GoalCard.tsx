import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { BottomSheet } from '../shared/BottomSheet';
import { ProgressBar } from '../shared/ProgressBar';
import { Badge } from '../shared/Badge';
import { formatCompact, formatCurrency, formatShortDate } from '../../lib/format';
import type { Goal, GoalProjection } from '../../lib/types';

interface GoalCardProps {
  goal: Goal;
  projection: GoalProjection;
  /** Dollars still safe to spend today (null if no budget set yet). */
  safeRemaining: number | null;
  onAddMoney: (goalId: string, amount: number) => Promise<void> | void;
}

export function GoalCard({
  goal,
  projection,
  safeRemaining,
  onAddMoney,
}: GoalCardProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const percent = Math.min(
    100,
    Math.round((goal.current_amount / goal.target_amount) * 100),
  );

  // Saving to a goal lowers safe-to-spend, so warn if it goes past today's.
  const value = Number.parseFloat(amount) || 0;
  const overBy = safeRemaining !== null ? Math.max(0, value - safeRemaining) : 0;
  const exceeds = safeRemaining !== null && value > safeRemaining + 0.005;

  const confirm = async () => {
    const value = Number.parseFloat(amount);
    if (!Number.isFinite(value) || value <= 0) return;
    setSubmitting(true);
    try {
      await onAddMoney(goal.id, value);
      setAmount('');
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="rounded-3xl border border-hairline bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{goal.emoji}</span>
          <div>
            <h3 className="text-lg font-semibold text-white">{goal.name}</h3>
            {goal.target_date && (
              <p className="text-[13px] text-faint">
                by {formatShortDate(goal.target_date)}
              </p>
            )}
          </div>
        </div>
        {goal.completed && <Badge tone="accent">Complete 🎉</Badge>}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-[15px] font-medium text-white">
            {formatCompact(goal.current_amount)}{' '}
            <span className="text-faint">/ {formatCompact(goal.target_amount)}</span>
          </span>
          <span className="text-[15px] font-bold text-accent">{percent}%</span>
        </div>
        <ProgressBar percent={percent} height={10} />
      </div>

      {!goal.completed && (
        <p className="mt-3 text-[13px] text-faint">
          {projection.weeklyAmountNeeded !== null
            ? `Save ${formatCompact(projection.weeklyAmountNeeded)}/wk to hit your date`
            : projection.projectedCompletionDate
              ? `At this pace: ${formatShortDate(projection.projectedCompletionDate.toISOString())}`
              : 'Add a little each week to get going'}
        </p>
      )}

      {!goal.completed && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 w-full rounded-xl border border-accent/30 bg-accent-soft py-2.5 text-[15px] font-semibold text-accent transition active:scale-[0.99]"
        >
          Add money
        </button>
      )}

      {goal.completed && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-accent-soft py-2.5 text-[15px] font-semibold text-accent">
          <IconCheck size={18} /> Goal reached
        </div>
      )}

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={`Add to ${goal.name}`}
      >
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          autoFocus
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="25"
          className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
        />
        <p className="mt-2 text-[13px] text-faint">
          {goal.current_amount + value >= goal.target_amount
            ? "This will complete your goal! 🎉"
            : `${formatCurrency(Math.max(0, goal.target_amount - goal.current_amount - value))} to go`}
        </p>
        {exceeds && (
          <p className="mt-2 text-[13px] text-warn">
            {safeRemaining !== null && safeRemaining < 0.005
              ? "You don't have anything safe to spend today — this goes over."
              : `That's ${formatCompact(overBy)} more than the ${formatCompact(safeRemaining ?? 0)} safe to spend today.`}{' '}
            You can still add it; your number resets at midnight.
          </p>
        )}
        <button
          type="button"
          onClick={confirm}
          disabled={submitting || !(value > 0)}
          className="mt-4 w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-60"
        >
          {exceeds ? 'Add anyway' : amount ? `Add ${formatCurrency(value)}` : 'Add money'}
        </button>
      </BottomSheet>
    </article>
  );
}
