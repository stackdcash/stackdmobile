import { useState } from 'react';
import { View } from 'react-native';
import { IconPlus, IconTarget } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import type { Goal } from '@/lib/types';
import { useGoals } from '@/hooks/useGoals';
import { useSafeToSpend } from '@/hooks/useSafeToSpend';
import { HeaderAvatar, Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { CelebrationOverlay } from '@/components/ui/CelebrationOverlay';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { GoalCard } from '@/components/goals/GoalCard';
import { AddGoalSheet } from '@/components/goals/AddGoalSheet';

export default function Goals() {
  const { goals, addGoal, addToGoal, projectionFor } = useGoals();
  const safeRemaining = useSafeToSpend()?.amount ?? null;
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
    <Screen
      title="Goals"
      tabs
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {goals.length > 0 && (
            <Tap
              accessibilityLabel="New goal"
              onPress={() => setOpen(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: colors.accent,
                borderRadius: radii.full,
                paddingLeft: 10,
                paddingRight: 14,
                paddingVertical: 8,
              }}
            >
              <IconPlus size={16} color={colors.ink} strokeWidth={2.6} />
              <Txt size={13} w="semibold" c={colors.ink}>
                New
              </Txt>
            </Tap>
          )}
          <HeaderAvatar />
        </View>
      }
    >
      {goals.length === 0 ? (
        <EmptyState
          icon={<IconTarget size={30} color={colors.accent} strokeWidth={1.7} />}
          title="No goals yet"
          sub="Saving for something makes spending less feel like a win."
          action={
            <Button
              title="Create your first goal"
              onPress={() => setOpen(true)}
              padV={13}
              style={{ paddingHorizontal: 20 }}
            />
          }
        />
      ) : (
        <View style={{ gap: 16 }}>
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              projection={projectionFor(goal)}
              safeRemaining={safeRemaining}
              onAddMoney={onAddMoney}
            />
          ))}
        </View>
      )}

      <AddGoalSheet open={open} onClose={() => setOpen(false)} onCreate={addGoal} />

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
    </Screen>
  );
}
