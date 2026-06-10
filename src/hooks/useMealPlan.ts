import { useCallback, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { MealPlanInput } from '../store/useBudgetStore';
import { useAuthStore } from '../store/useAuthStore';
import { mealPlanStatus } from '../lib/calculations';
import type { MealPlanStatus } from '../lib/types';

export function useMealPlan() {
  const plan = useBudgetStore((s) => s.mealPlan);
  const save = useBudgetStore((s) => s.saveMealPlan);
  const adjustSwipes = useBudgetStore((s) => s.adjustSwipes);
  const adjustDining = useBudgetStore((s) => s.adjustDining);
  const deleteMealPlan = useBudgetStore((s) => s.deleteMealPlan);
  const user = useAuthStore((s) => s.user);

  const saveMealPlan = useCallback(
    (input: MealPlanInput) => {
      if (!user) return Promise.resolve();
      return save(user.id, input);
    },
    [user, save],
  );

  const status: MealPlanStatus | null = useMemo(
    () => (plan ? mealPlanStatus(plan) : null),
    [plan],
  );

  return { plan, status, saveMealPlan, adjustSwipes, adjustDining, deleteMealPlan };
}
