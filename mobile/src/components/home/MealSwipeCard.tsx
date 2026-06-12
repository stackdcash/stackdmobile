import { useState } from 'react';
import { View } from 'react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { formatCompact, formatCurrency } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import { useMealPlan } from '@/hooks/useMealPlan';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { DiningSpendSheet } from './DiningSpendSheet';

/** "2", "1.5", "0.5" — trims to one decimal, drops a trailing .0. */
function fmtPace(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function InnerStat({
  label,
  value,
  color,
  align = 'left',
  size = 30,
}: {
  label: string;
  value: string;
  color: string;
  align?: 'left' | 'right';
  size?: number;
}) {
  return (
    <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
      <Txt size={11} w="semibold" c={colors.muted} letterSpacing={1.4}>
        {label.toUpperCase()}
      </Txt>
      <Txt size={size} w="bold" c={color} tabular style={{ marginTop: 4 }}>
        {value}
      </Txt>
    </View>
  );
}

/**
 * Home card for a campus meal plan: the same depleting-resource glance as
 * safe-to-spend, in swipes (and optional dining dollars). Self-fetching — it
 * renders nothing when there's no plan, so Home stays clean without one.
 */
export function MealSwipeCard() {
  const { status, adjustSwipes } = useMealPlan();
  const [diningOpen, setDiningOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!status || !status.hasSwipes) return null;

  const swipe = () => {
    haptics.success();
    void adjustSwipes(-1);
  };

  // Spending past today's safe-to-swipe borrows from the days ahead, so warn
  // first — same pattern as the Add screen's over-budget confirmation.
  const atLimit =
    status.safeSwipesToday !== null && Math.floor(status.safeSwipesToday) <= 0;

  const onSwipePress = () => {
    if (status.swipesRemaining <= 0) return;
    if (atLimit) {
      haptics.warn();
      setConfirmOpen(true);
      return;
    }
    swipe();
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt size={16}>🍽️</Txt>
        <Txt size={13} w="medium" c={colors.muted}>
          Meal swipes
        </Txt>
      </View>

      <View
        style={{
          marginTop: 12,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: withAlpha(colors.accent, 0.15),
          backgroundColor: colors.surface2,
          padding: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <InnerStat
          label="Swipes left"
          value={String(Math.round(status.swipesRemaining))}
          color={colors.lilac}
        />
        {status.safeSwipesToday !== null && (
          <InnerStat
            label="Safe to swipe today"
            value={String(Math.floor(status.safeSwipesToday))}
            color={colors.accent}
            align="right"
          />
        )}
      </View>

      <Txt size={13} c={colors.faint} style={{ marginTop: 8 }}>
        {status.swipesPerDay !== null
          ? `≈${fmtPace(status.swipesPerDay)}/day avg · ${status.resetLabel}`
          : status.resetLabel}
      </Txt>

      <View style={{ marginTop: 12 }}>
        <ProgressBar percent={status.swipesPercentUsed} useThreshold height={8} />
      </View>

      <View style={{ marginTop: 16 }}>
        <Button
          title="Use a swipe"
          variant="soft"
          padV={11}
          onPress={onSwipePress}
          disabled={status.swipesRemaining <= 0}
        />
      </View>

      {status.hasDining && (
        <View
          style={{
            marginTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.hairline,
            paddingTop: 16,
          }}
        >
          <View
            style={{
              borderRadius: radii.lg,
              borderWidth: 1,
              borderColor: withAlpha(colors.accent, 0.15),
              backgroundColor: colors.surface2,
              padding: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
            }}
          >
            <InnerStat
              label="Dining dollars"
              value={formatCurrency(status.diningRemaining)}
              color={colors.lilac}
              size={24}
            />
            {status.safeDiningToday !== null && (
              <InnerStat
                label="Safe to spend today"
                value={formatCurrency(status.safeDiningToday)}
                color={colors.accent}
                align="right"
                size={24}
              />
            )}
          </View>

          <View style={{ marginTop: 12 }}>
            <ProgressBar percent={status.diningPercentUsed} useThreshold height={6} />
          </View>

          <View
            style={{
              marginTop: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Txt size={13} c={colors.faint}>
              {status.diningPerDay !== null
                ? `≈${formatCompact(status.diningPerDay)}/day avg`
                : 'No end date set'}
            </Txt>
            <Tap onPress={() => setDiningOpen(true)} hitSlop={8}>
              <Txt size={13} w="medium" c={colors.accent}>
                Log spend
              </Txt>
            </Tap>
          </View>
        </View>
      )}

      <DiningSpendSheet open={diningOpen} onClose={() => setDiningOpen(false)} />

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Heads up">
        <Txt size={15} c={colors.muted} lineHeight={23}>
          You’ve used today’s safe swipes — this one borrows from the days
          ahead, leaving fewer to work with later.{' '}
          {status.resetLabel === 'Resets Sunday'
            ? 'No stress — your swipes refill Sunday night.'
            : 'No stress — just something to keep in mind.'}
        </Txt>
        <View style={{ marginTop: 20, gap: 8 }}>
          <Button
            title="Swipe anyway"
            onPress={() => {
              setConfirmOpen(false);
              swipe();
            }}
          />
          <Button title="Not now" variant="ghost" padV={10} onPress={() => setConfirmOpen(false)} />
        </View>
      </Sheet>
    </Card>
  );
}
