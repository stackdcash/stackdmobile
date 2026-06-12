import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, withAlpha } from '@/lib/theme';
import { addDays, formatCompact, startOfDay, startOfWeek } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import type { Category, Transaction } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface WeeklyBarChartProps {
  transactions: Transaction[];
  categories: Category[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CHART_HEIGHT = 130;

interface DayDatum {
  label: string;
  total: number;
  color: string;
  items: { name: string; amount: number }[];
}

function buildWeek(
  transactions: Transaction[],
  categories: Category[],
): DayDatum[] {
  const start = startOfWeek(new Date());
  const byId = new Map(categories.map((c) => [c.id, c]));

  return DAY_LABELS.map((label, i) => {
    const day = addDays(start, i);
    const dayTime = day.getTime();
    const dayTxns = transactions.filter(
      (t) => startOfDay(new Date(t.logged_at)).getTime() === dayTime,
    );

    const total = dayTxns.reduce((sum, t) => sum + t.amount, 0);

    // Dominant category (most spend) drives the bar color.
    const spendByCat = new Map<string, number>();
    for (const t of dayTxns) {
      if (!t.category_id) continue;
      spendByCat.set(t.category_id, (spendByCat.get(t.category_id) ?? 0) + t.amount);
    }
    let dominantColor = '#3A3F4B';
    let max = -1;
    for (const [catId, amt] of spendByCat) {
      if (amt > max) {
        max = amt;
        dominantColor = byId.get(catId)?.color ?? dominantColor;
      }
    }

    const items = dayTxns.map((t) => ({
      name:
        t.merchant || (t.category_id ? byId.get(t.category_id)?.name : null) || 'Spend',
      amount: t.amount,
    }));

    return { label, total, color: dominantColor, items };
  });
}

function Bar({
  datum,
  maxTotal,
  selected,
  dimmed,
  onPress,
}: {
  datum: DayDatum;
  maxTotal: number;
  selected: boolean;
  dimmed: boolean;
  onPress: () => void;
}) {
  const ratio = maxTotal > 0 ? datum.total / maxTotal : 0;
  const target = datum.total > 0 ? Math.max(6, ratio * CHART_HEIGHT) : 4;

  const height = useDerivedValue(() => withTiming(target, { duration: 450 }));
  const barStyle = useAnimatedStyle(() => ({ height: height.value }));

  return (
    <Tap
      haptic={false}
      onPress={onPress}
      scaleTo={0.95}
      style={{ flex: 1, alignItems: 'center', gap: 6 }}
      accessibilityLabel={`${datum.label}: ${formatCompact(datum.total)}`}
    >
      <View
        style={{
          height: CHART_HEIGHT,
          justifyContent: 'flex-end',
          alignItems: 'center',
          alignSelf: 'stretch',
        }}
      >
        {datum.total > 0 && (
          <Txt size={10} c={selected ? colors.white : colors.faint} tabular style={{ marginBottom: 4 }}>
            {formatCompact(datum.total)}
          </Txt>
        )}
        <Animated.View
          style={[
            {
              width: 26,
              borderTopLeftRadius: 6,
              borderTopRightRadius: 6,
              backgroundColor:
                datum.total > 0 ? datum.color : withAlpha(colors.white, 0.08),
              opacity: dimmed ? 0.45 : 1,
              borderWidth: selected ? 1.5 : 0,
              borderColor: withAlpha(colors.white, 0.7),
            },
            barStyle,
          ]}
        />
      </View>
      <Txt size={12} c={selected ? colors.white : colors.faint} w={selected ? 'semibold' : 'regular'}>
        {datum.label}
      </Txt>
    </Tap>
  );
}

/** "This week" daily spending bars with a tap-to-inspect day detail. */
export function WeeklyBarChart({ transactions, categories }: WeeklyBarChartProps) {
  const data = useMemo(
    () => buildWeek(transactions, categories),
    [transactions, categories],
  );
  const todayIndex = (new Date().getDay() + 6) % 7;
  const [selected, setSelected] = useState<number>(todayIndex);

  const maxTotal = Math.max(...data.map((d) => d.total));
  const day = data[selected];

  return (
    <Card pad={16}>
      <Txt size={16} w="semibold" style={{ marginBottom: 16 }}>
        This week
      </Txt>

      <View style={{ flexDirection: 'row', gap: 4 }}>
        {data.map((d, i) => (
          <Bar
            key={d.label}
            datum={d}
            maxTotal={maxTotal}
            selected={i === selected}
            dimmed={selected !== i && d.total > 0}
            onPress={() => {
              haptics.tap();
              setSelected(i);
            }}
          />
        ))}
      </View>

      {/* Selected-day detail */}
      <Animated.View
        key={selected}
        entering={FadeIn.duration(180)}
        style={{
          marginTop: 14,
          borderRadius: radii.md,
          backgroundColor: colors.surface2,
          borderWidth: 1,
          borderColor: colors.hairline,
          padding: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} w="semibold">
            {day.label}
            {selected === todayIndex ? ' · Today' : ''}
          </Txt>
          <Txt size={13} w="semibold" tabular>
            {formatCompact(day.total)}
          </Txt>
        </View>
        {day.items.length === 0 ? (
          <Txt size={13} c={colors.faint} style={{ marginTop: 6 }}>
            Nothing logged
          </Txt>
        ) : (
          <View style={{ marginTop: 8, gap: 5 }}>
            {day.items.slice(0, 6).map((it, idx) => (
              <View
                key={idx}
                style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}
              >
                <Txt size={13} c={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {it.name}
                </Txt>
                <Txt size={13} c={colors.muted} tabular>
                  {formatCompact(it.amount)}
                </Txt>
              </View>
            ))}
            {day.items.length > 6 && (
              <Txt size={12} c={colors.faint}>
                +{day.items.length - 6} more
              </Txt>
            )}
          </View>
        )}
      </Animated.View>
    </Card>
  );
}
