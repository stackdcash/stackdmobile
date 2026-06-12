import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { dayKey, formatCompact, startOfDay } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import type { Category, Transaction } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { TransactionRow } from '@/components/TransactionRow';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

interface DayCell {
  day: number;
  key: string;
  spent: number;
}

interface CalendarViewProps {
  transactions: Transaction[];
  categoryById: Map<string, Category>;
}

/** Month-grid spending heatmap with a tap-in day detail sheet. */
export function CalendarView({ transactions, categoryById }: CalendarViewProps) {
  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Spending per calendar day (savings/goal outflows aren't spending).
  const spendByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions) {
      if (t.source === 'goal') continue;
      const key = dayKey(new Date(t.logged_at));
      map.set(key, (map.get(key) ?? 0) + t.amount);
    }
    return map;
  }, [transactions]);

  const { cells, monthTotal, maxDay } = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0

    const grid: (DayCell | null)[] = [];
    for (let i = 0; i < leadOffset; i += 1) grid.push(null);

    let total = 0;
    let max = 0;
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = dayKey(new Date(year, month, d));
      const spent = spendByDay.get(key) ?? 0;
      total += spent;
      if (spent > max) max = spent;
      grid.push({ day: d, key, spent });
    }
    // Pad the trailing week so the last row keeps the 7-column cell width.
    while (grid.length % 7 !== 0) grid.push(null);
    return { cells: grid, monthTotal: total, maxDay: max };
  }, [viewMonth, spendByDay]);

  const now = new Date();
  const todayKey = dayKey(startOfDay(now));
  const currentFirst = new Date(now.getFullYear(), now.getMonth(), 1);
  const canGoNext = viewMonth < currentFirst;

  const shiftMonth = (delta: number) => {
    haptics.tap();
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  };

  const dayTxns = useMemo(() => {
    if (!selectedDay) return [];
    return transactions
      .filter(
        (t) => t.source !== 'goal' && dayKey(new Date(t.logged_at)) === selectedDay,
      )
      .sort(
        (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime(),
      );
  }, [selectedDay, transactions]);

  const selectedTotal = dayTxns.reduce((sum, t) => sum + t.amount, 0);
  const selectedDate = selectedDay ? new Date(`${selectedDay}T00:00:00`) : null;

  return (
    <>
      <Card pad={14}>
        {/* Month switcher */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Tap
            accessibilityLabel="Previous month"
            onPress={() => shiftMonth(-1)}
            haptic={false}
            style={navButton}
          >
            <IconChevronLeft size={22} color={colors.white} strokeWidth={1.9} />
          </Tap>
          <View style={{ alignItems: 'center' }}>
            <Txt size={16} w="semibold">
              {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </Txt>
            <Txt size={13} c={colors.faint} tabular>
              {formatCompact(monthTotal)} spent
            </Txt>
          </View>
          <Tap
            accessibilityLabel="Next month"
            onPress={() => canGoNext && shiftMonth(1)}
            haptic={false}
            disabled={!canGoNext}
            style={[navButton, !canGoNext && { opacity: 0.3 }]}
          >
            <IconChevronRight size={22} color={colors.white} strokeWidth={1.9} />
          </Tap>
        </View>

        {/* Weekday header */}
        <View style={{ flexDirection: 'row', marginTop: 10, gap: 5 }}>
          {WEEKDAYS.map((w, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
              <Txt size={11} w="medium" c={colors.faint}>
                {w}
              </Txt>
            </View>
          ))}
        </View>

        {/* Day grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 5 }}>
          {cells.map((cell, i) => {
            if (!cell) {
              return <View key={`pad-${i}`} style={{ flexBasis: '13%', flexGrow: 1, aspectRatio: 1 }} />;
            }
            const isToday = cell.key === todayKey;
            const intensity =
              cell.spent > 0 && maxDay > 0 ? 0.07 + 0.33 * (cell.spent / maxDay) : 0;
            return (
              <Tap
                key={cell.key}
                haptic={cell.spent > 0}
                disabled={cell.spent === 0}
                onPress={() => setSelectedDay(cell.key)}
                scaleTo={0.92}
                style={{
                  flexBasis: '13%',
                  flexGrow: 1,
                  aspectRatio: 1,
                  borderRadius: radii.md,
                  borderWidth: 1,
                  borderColor: isToday ? colors.accent : colors.hairline,
                  backgroundColor:
                    intensity > 0 ? withAlpha(colors.white, intensity) : undefined,
                }}
              >
                <Txt
                  size={11}
                  tabular
                  c={isToday ? colors.accent : colors.faint}
                  style={{ position: 'absolute', top: 4, right: 6 }}
                >
                  {cell.day}
                </Txt>
                {cell.spent > 0 && (
                  <View
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Txt size={12} w="semibold" tabular>
                      {formatCompact(cell.spent)}
                    </Txt>
                  </View>
                )}
              </Tap>
            );
          })}
        </View>
      </Card>

      {transactions.length === 0 && (
        <Card pad={16} style={{ marginTop: 16 }}>
          <Txt size={15} c={colors.faint}>
            Once you start logging, your spending history fills in here.
          </Txt>
        </Card>
      )}

      {/* Day detail */}
      <Sheet
        open={selectedDay !== null}
        onClose={() => setSelectedDay(null)}
        title={
          selectedDate
            ? selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })
            : ''
        }
      >
        <Txt size={15} w="semibold" tabular>
          {formatCompact(selectedTotal)} spent
        </Txt>
        <View style={{ marginTop: 12, gap: 4 }}>
          {dayTxns.map((t) => (
            <TransactionRow
              key={t.id}
              transaction={t}
              category={t.category_id ? categoryById.get(t.category_id) : undefined}
              bare
            />
          ))}
        </View>
      </Sheet>
    </>
  );
}

const navButton = {
  width: 36,
  height: 36,
  borderRadius: 18,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
