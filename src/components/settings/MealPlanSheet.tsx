import { useState } from 'react';
import { BottomSheet } from '../shared/BottomSheet';
import { useMealPlan } from '../../hooks/useMealPlan';
import type { MealPlan, MealPlanReset } from '../../lib/types';
import type { MealPlanInput } from '../../store/useBudgetStore';

const RESETS: { value: MealPlanReset; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'semester', label: 'Semester' },
];

const inputClass =
  'w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none';

interface MealPlanFormProps {
  plan: MealPlan | null;
  onSave: (input: MealPlanInput) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onClose: () => void;
}

/**
 * The form body. Lives in its own component so it mounts fresh each time the
 * sheet opens (BottomSheet renders nothing while closed) — that lets the
 * useState initializers below prefill from the current plan without an effect.
 */
function MealPlanForm({ plan, onSave, onRemove, onClose }: MealPlanFormProps) {
  const [reset, setReset] = useState<MealPlanReset>(plan?.reset ?? 'weekly');
  const [swipesTotal, setSwipesTotal] = useState(
    plan ? String(plan.swipes_total) : '',
  );
  const [swipesLeft, setSwipesLeft] = useState(
    plan ? String(plan.swipes_remaining) : '',
  );
  const [diningTotal, setDiningTotal] = useState(
    plan && plan.dining_total > 0 ? String(plan.dining_total) : '',
  );
  const [diningLeft, setDiningLeft] = useState(
    plan && plan.dining_total > 0 ? String(plan.dining_remaining) : '',
  );
  const [periodEnd, setPeriodEnd] = useState(plan?.period_end ?? '');
  const [saving, setSaving] = useState(false);

  const total = Number.parseFloat(swipesTotal) || 0;
  const canSave = total > 0 && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const leftNum = Number.parseFloat(swipesLeft);
      const dLeftNum = Number.parseFloat(diningLeft);
      await onSave({
        reset,
        swipes_total: total,
        swipes_remaining: Number.isFinite(leftNum) ? leftNum : undefined,
        dining_total: Number.parseFloat(diningTotal) || 0,
        dining_remaining: Number.isFinite(dLeftNum) ? dLeftNum : undefined,
        period_end: periodEnd || null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!plan) return;
    setSaving(true);
    try {
      await onRemove(plan.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-[13px] text-muted">Plan type</label>
        <div className="grid grid-cols-2 gap-2">
          {RESETS.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setReset(r.value)}
              className={`rounded-xl border py-2.5 text-[15px] font-medium transition ${
                reset === r.value
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-hairline text-muted'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-faint">
          {reset === 'weekly'
            ? "Resets Sunday night — unused swipes don't roll over."
            : 'Flexible until your term ends.'}
        </p>
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-muted">
          {reset === 'weekly' ? 'Swipes per week' : 'Total swipes'}
        </label>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          value={swipesTotal}
          onChange={(e) => setSwipesTotal(e.target.value)}
          placeholder={reset === 'weekly' ? '14' : '150'}
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-muted">
          Swipes left now <span className="text-faint">(optional)</span>
        </label>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          value={swipesLeft}
          onChange={(e) => setSwipesLeft(e.target.value)}
          placeholder="Defaults to the full amount"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-muted">
          Dining dollars <span className="text-faint">(optional)</span>
        </label>
        <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
          <span className="text-faint">$</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={diningTotal}
            onChange={(e) => setDiningTotal(e.target.value)}
            placeholder="Total for the term"
            className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
          />
        </div>
        {Number.parseFloat(diningTotal) > 0 && (
          <div className="mt-2 flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
            <span className="text-faint">$</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={diningLeft}
              onChange={(e) => setDiningLeft(e.target.value)}
              placeholder="Left now (optional)"
              className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
            />
          </div>
        )}
      </div>

      <div>
        <label className="mb-1 block text-[13px] text-muted">
          Term ends{' '}
          <span className="text-faint">
            {reset === 'semester' ? '(sets your daily pace)' : '(optional)'}
          </span>
        </label>
        <input
          type="date"
          value={periodEnd}
          onChange={(e) => setPeriodEnd(e.target.value)}
          className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white focus:border-accent focus:outline-none"
        />
        <p className="mt-1 text-[13px] text-faint">
          {reset === 'semester'
            ? 'Swipes are spread evenly across the days until this date.'
            : 'Used to pace your dining dollars across the term.'}
        </p>
      </div>

      <button
        type="button"
        onClick={save}
        disabled={!canSave}
        className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-40"
      >
        {saving ? 'Saving…' : plan ? 'Save changes' : 'Add meal plan'}
      </button>

      {plan && (
        <button
          type="button"
          onClick={remove}
          disabled={saving}
          className="w-full py-2 text-[15px] font-medium text-danger disabled:opacity-60"
        >
          Remove meal plan
        </button>
      )}
    </div>
  );
}

interface MealPlanSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Setup / edit form for the campus meal plan (opened from Settings). */
export function MealPlanSheet({ open, onClose }: MealPlanSheetProps) {
  const { plan, saveMealPlan, deleteMealPlan } = useMealPlan();

  return (
    <BottomSheet open={open} onClose={onClose} title="Campus meal plan">
      <MealPlanForm
        plan={plan}
        onSave={saveMealPlan}
        onRemove={deleteMealPlan}
        onClose={onClose}
      />
    </BottomSheet>
  );
}
