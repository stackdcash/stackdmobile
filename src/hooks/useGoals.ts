import { useCallback } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { GoalInput } from '../store/useBudgetStore';
import { useAuthStore } from '../store/useAuthStore';
import { goalProjection } from '../lib/calculations';
import { daysBetween } from '../lib/format';
import type { Goal, GoalProjection } from '../lib/types';

export function useGoals() {
  const goals = useBudgetStore((s) => s.goals);
  const add = useBudgetStore((s) => s.addGoal);
  const addToGoal = useBudgetStore((s) => s.addToGoal);
  const deleteGoal = useBudgetStore((s) => s.deleteGoal);
  const user = useAuthStore((s) => s.user);

  const addGoal = useCallback(
    (input: GoalInput) => {
      if (!user) return Promise.resolve(null);
      return add(user.id, input);
    },
    [user, add],
  );

  /**
   * Projection for a single goal. We don't keep a per-contribution ledger, so
   * average weekly savings is approximated from progress since creation.
   */
  const projectionFor = useCallback((goal: Goal): GoalProjection => {
    const weeksSinceCreated = Math.max(
      1,
      daysBetween(new Date(goal.created_at), new Date()) / 7,
    );
    const avgWeeklySavings = goal.current_amount / weeksSinceCreated;
    return goalProjection(
      goal.target_amount,
      goal.current_amount,
      avgWeeklySavings,
      goal.target_date,
    );
  }, []);

  return { goals, addGoal, addToGoal, deleteGoal, projectionFor };
}
