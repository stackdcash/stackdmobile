import { useState } from 'react';
import { View } from 'react-native';
import { IconCheck } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import { formatCompact, formatCurrency, formatShortDate } from '@/lib/format';
import type { Goal, GoalProjection } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MoneyField } from '@/components/ui/Field';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';

interface GoalCardProps {
  goal: Goal;
  projection: GoalProjection;
  /** Dollars still safe to spend today (null if no budget set yet). */
  safeRemaining: number | null;
  onAddMoney: (goalId: string, amount: number) => Promise<void> | void;
}

function AddMoneyForm({
  goal,
  safeRemaining,
  onSubmit,
}: {
  goal: Goal;
  safeRemaining: number | null;
  onSubmit: (amount: number) => Promise<void>;
}) {
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const value = Number.parseFloat(amount) || 0;
  const overBy = safeRemaining !== null ? Math.max(0, value - safeRemaining) : 0;
  const exceeds = safeRemaining !== null && value > safeRemaining + 0.005;

  const confirm = async () => {
    if (!Number.isFinite(value) || value <= 0) return;
    setSubmitting(true);
    try {
      await onSubmit(value);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      <MoneyField
        autoFocus
        placeholder="25"
        value={amount}
        onChangeText={setAmount}
      />
      <Txt size={13} c={colors.faint} style={{ marginTop: 8 }}>
        {goal.current_amount + value >= goal.target_amount
          ? 'This will complete your goal! 🎉'
          : `${formatCurrency(
              Math.max(0, goal.target_amount - goal.current_amount - value),
            )} to go`}
      </Txt>
      {exceeds && (
        <Txt size={13} c={colors.warn} lineHeight={19} style={{ marginTop: 8 }}>
          {safeRemaining !== null && safeRemaining < 0.005
            ? "You don't have anything safe to spend today — this goes over."
            : `That's ${formatCompact(overBy)} more than the ${formatCompact(
                safeRemaining ?? 0,
              )} safe to spend today.`}{' '}
          You can still add it; your number resets at midnight.
        </Txt>
      )}
      <View style={{ marginTop: 16 }}>
        <Button
          title={
            exceeds
              ? 'Add anyway'
              : value > 0
                ? `Add ${formatCurrency(value)}`
                : 'Add money'
          }
          onPress={() => void confirm()}
          disabled={submitting || !(value > 0)}
          loading={submitting}
        />
      </View>
    </View>
  );
}

export function GoalCard({
  goal,
  projection,
  safeRemaining,
  onAddMoney,
}: GoalCardProps) {
  const [open, setOpen] = useState(false);

  const percent = Math.min(
    100,
    Math.round((goal.current_amount / goal.target_amount) * 100),
  );

  return (
    <Card>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 }}>
          <Txt size={30}>{goal.emoji}</Txt>
          <View style={{ flexShrink: 1 }}>
            <Txt size={18} w="semibold" numberOfLines={1}>
              {goal.name}
            </Txt>
            {goal.target_date ? (
              <Txt size={13} c={colors.faint} style={{ marginTop: 1 }}>
                by {formatShortDate(goal.target_date)}
              </Txt>
            ) : null}
          </View>
        </View>
        {goal.completed && <Badge>Complete 🎉</Badge>}
      </View>

      <View style={{ marginTop: 16 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <Txt size={15} w="medium" tabular>
            {formatCompact(goal.current_amount)}{' '}
            <Txt size={15} c={colors.faint} tabular>
              / {formatCompact(goal.target_amount)}
            </Txt>
          </Txt>
          <Txt size={15} w="bold" c={colors.accent} tabular>
            {percent}%
          </Txt>
        </View>
        <ProgressBar percent={percent} height={10} />
      </View>

      {!goal.completed && (
        <Txt size={13} c={colors.faint} style={{ marginTop: 12 }}>
          {projection.weeklyAmountNeeded !== null
            ? `Save ${formatCompact(projection.weeklyAmountNeeded)}/wk to hit your date`
            : projection.projectedCompletionDate
              ? `At this pace: ${formatShortDate(
                  projection.projectedCompletionDate.toISOString(),
                )}`
              : 'Add a little each week to get going'}
        </Txt>
      )}

      <View style={{ marginTop: 16 }}>
        {goal.completed ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: colors.accentSoft,
              borderRadius: radii.md,
              paddingVertical: 11,
            }}
          >
            <IconCheck size={18} color={colors.accent} strokeWidth={2.2} />
            <Txt size={15} w="semibold" c={colors.accent}>
              Goal reached
            </Txt>
          </View>
        ) : (
          <Button
            title="Add money"
            variant="soft"
            padV={11}
            onPress={() => setOpen(true)}
          />
        )}
      </View>

      <Sheet open={open} onClose={() => setOpen(false)} title={`Add to ${goal.name}`}>
        <AddMoneyForm
          goal={goal}
          safeRemaining={safeRemaining}
          onSubmit={async (amount) => {
            await onAddMoney(goal.id, amount);
            setOpen(false);
          }}
        />
      </Sheet>
    </Card>
  );
}
