import { useState } from 'react';
import { View } from 'react-native';
import { colors } from '@/lib/theme';
import type { MealPlan, MealPlanReset } from '@/lib/types';
import type { MealPlanInput } from '@/store/useBudgetStore';
import { useMealPlan } from '@/hooks/useMealPlan';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DateField } from '@/components/ui/DateField';
import { Field, MoneyField } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';

const RESETS: { value: MealPlanReset; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'semester', label: 'Semester' },
];

interface MealPlanFormProps {
  plan: MealPlan | null;
  onSave: (input: MealPlanInput) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onClose: () => void;
}

/**
 * The form body — mounts fresh each time the sheet opens (Sheet unmounts
 * children while closed), so the useState initializers prefill from the
 * current plan without an effect.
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
    <View style={{ gap: 16 }}>
      <View>
        <Txt size={13} c={colors.muted} style={{ marginBottom: 8 }}>
          Plan type
        </Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {RESETS.map((r) => (
            <View key={r.value} style={{ flex: 1 }}>
              <Chip
                label={r.label}
                selected={reset === r.value}
                onPress={() => setReset(r.value)}
              />
            </View>
          ))}
        </View>
        <Txt size={13} c={colors.faint} style={{ marginTop: 6 }}>
          {reset === 'weekly'
            ? "Resets Sunday night — unused swipes don't roll over."
            : 'Flexible until your term ends.'}
        </Txt>
      </View>

      <Field
        label={reset === 'weekly' ? 'Swipes per week' : 'Total swipes'}
        keyboardType="number-pad"
        placeholder={reset === 'weekly' ? '14' : '150'}
        value={swipesTotal}
        onChangeText={setSwipesTotal}
      />

      <Field
        label="Swipes left now"
        optional
        keyboardType="number-pad"
        placeholder="Defaults to the full amount"
        value={swipesLeft}
        onChangeText={setSwipesLeft}
      />

      <View style={{ gap: 8 }}>
        <MoneyField
          label="Dining dollars"
          optional
          placeholder="Total for the term"
          value={diningTotal}
          onChangeText={setDiningTotal}
        />
        {Number.parseFloat(diningTotal) > 0 && (
          <MoneyField
            placeholder="Left now (optional)"
            value={diningLeft}
            onChangeText={setDiningLeft}
          />
        )}
      </View>

      <DateField
        label={reset === 'semester' ? 'Term ends (sets your daily pace)' : 'Term ends'}
        optional={reset !== 'semester'}
        value={periodEnd}
        onChange={setPeriodEnd}
        placeholder="Pick a date"
        hint={
          reset === 'semester'
            ? 'Swipes are spread evenly across the days until this date.'
            : 'Used to pace your dining dollars across the term.'
        }
      />

      <Button
        title={saving ? 'Saving…' : plan ? 'Save changes' : 'Add meal plan'}
        onPress={() => void save()}
        disabled={!canSave}
        loading={saving}
      />

      {plan && (
        <Button
          title="Remove meal plan"
          variant="ghost"
          padV={8}
          onPress={() => void remove()}
          disabled={saving}
          style={{ marginTop: -4 }}
        />
      )}
    </View>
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
    <Sheet open={open} onClose={onClose} title="Campus meal plan">
      <MealPlanForm
        plan={plan}
        onSave={saveMealPlan}
        onRemove={deleteMealPlan}
        onClose={onClose}
      />
    </Sheet>
  );
}
