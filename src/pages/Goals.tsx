import { useState } from 'react';
import { IconPlus, IconTarget } from '@tabler/icons-react';
import { TopBar } from '../components/layout/TopBar';
import { GoalCard } from '../components/goals/GoalCard';
import { StudentLoanCard } from '../components/goals/StudentLoanCard';
import { AddGoalModal } from '../components/goals/AddGoalModal';
import { CelebrationOverlay } from '../components/shared/CelebrationOverlay';
import { useGoals } from '../hooks/useGoals';
import { useSafeToSpend } from '../hooks/useSafeToSpend';
import { useBudgetStore } from '../store/useBudgetStore';
import type { Goal } from '../lib/types';

export function Goals() {
  const { goals, addGoal, addToGoal, projectionFor } = useGoals();
  const safeRemaining = useSafeToSpend()?.amount ?? null;
  const budget = useBudgetStore((s) => s.budget);
  const hasLoan =
    !!budget &&
    (budget.student_loan_total ?? 0) > 0 &&
    (budget.university_years ?? 0) > 0;
  const [open, setOpen] = useState(false);
  const [celebration, setCelebration] = useState<Goal | null>(null);

  const onAddMoney = async (goalId: string, amount: number) => {
    const before = goals.find((g) => g.id === goalId);
    const updated = await addToGoal(goalId, amount);
    if (updated && updated.completed && !before?.completed) {
      setCelebration(updated);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <TopBar
        title="Goals"
        right={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-[15px] font-semibold text-ink transition hover:bg-accent-strong active:scale-[0.99] md:inline-flex"
          >
            <IconPlus size={18} stroke={2.4} /> New goal
          </button>
        }
      />

      <div className="px-5 pb-28 pt-1 md:pb-10">
        {goals.length === 0 && !hasLoan ? (
          <div className="mt-10 flex flex-col items-center gap-4 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent">
              <IconTarget size={32} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white">No goals yet</h2>
              <p className="mt-1 text-[15px] text-muted">
                Saving for something makes spending less feel like a win.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold text-ink"
            >
              Create your first goal
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                projection={projectionFor(goal)}
                safeRemaining={safeRemaining}
                onAddMoney={onAddMoney}
              />
            ))}
            <StudentLoanCard budget={budget} />
          </div>
        )}
      </div>

      {/* Floating add button — mobile only (desktop uses the header button). */}
      {(goals.length > 0 || hasLoan) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[88px] z-30 md:hidden">
          <button
            type="button"
            aria-label="Add goal"
            onClick={() => setOpen(true)}
            className="pointer-events-auto absolute right-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-ink shadow-lg shadow-accent/30 transition active:scale-95"
          >
            <IconPlus size={28} stroke={2.4} />
          </button>
        </div>
      )}

      <AddGoalModal open={open} onClose={() => setOpen(false)} onCreate={addGoal} />

      {celebration && (
        <CelebrationOverlay
          emoji={celebration.emoji}
          heading="Goal reached! 🎉"
          subheading={`You hit ${celebration.name}. Ready to start a new goal?`}
          onDismiss={() => {
            setCelebration(null);
            setOpen(true);
          }}
        />
      )}
    </div>
  );
}
