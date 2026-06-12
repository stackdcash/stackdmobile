import { useMemo } from 'react';
import { View } from 'react-native';
import { colors, withAlpha } from '@/lib/theme';
import { weeklySpendByCategory } from '@/lib/calculations';
import { addDays, formatCompact, startOfWeek } from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import type { Category, Transaction } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Sparkline } from '@/components/ui/Sparkline';
import { Txt } from '@/components/ui/Txt';

interface CategoryBreakdownProps {
  transactions: Transaction[];
  categories: Category[];
}

/** Spend within [weekStart, weekStart+7) for a single category. */
function weekSpend(
  transactions: Transaction[],
  categoryId: string,
  weekStart: Date,
): number {
  const start = weekStart.getTime();
  const end = addDays(weekStart, 7).getTime();
  return transactions
    .filter((t) => {
      if (t.category_id !== categoryId) return false;
      const d = new Date(t.logged_at).getTime();
      return d >= start && d < end;
    })
    .reduce((sum, t) => sum + t.amount, 0);
}

export function CategoryBreakdown({
  transactions,
  categories,
}: CategoryBreakdownProps) {
  const thisWeekStart = startOfWeek(new Date());

  const items = useMemo(
    () => weeklySpendByCategory(transactions, categories, thisWeekStart),
    [transactions, categories, thisWeekStart],
  );

  // Oldest → newest week starts for the 4-week sparkline.
  const weekStarts = useMemo(
    () => [3, 2, 1, 0].map((k) => addDays(thisWeekStart, -7 * k)),
    [thisWeekStart],
  );

  if (items.length === 0) return null;

  return (
    <Card pad={16}>
      <Txt size={16} w="semibold" style={{ marginBottom: 16 }}>
        By category
      </Txt>
      <View style={{ gap: 16 }}>
        {items.map(({ category, spent, limit, percentUsed }) => {
          const series = weekStarts.map((ws) =>
            weekSpend(transactions, category.id, ws),
          );
          const trendingUp = series[3] > series[0];
          return (
            <View
              key={category.id}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: withAlpha(category.color, 0.13),
                }}
              >
                <CategoryIcon name={category.icon} size={18} color={category.color} />
              </View>

              <View style={{ flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <Txt size={15} w="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {category.name}
                  </Txt>
                  <Txt size={13} c={colors.muted} tabular>
                    {formatCompact(spent)}
                    {limit ? ` of ${formatCompact(limit)}` : ''}
                  </Txt>
                </View>
                <View style={{ marginTop: 6 }}>
                  <ProgressBar
                    percent={limit ? percentUsed : 0}
                    color={category.color}
                    useThreshold={Boolean(limit)}
                    height={6}
                  />
                </View>
              </View>

              <Sparkline
                data={series}
                color={trendingUp ? colors.warn : colors.accent}
              />
            </View>
          );
        })}
      </View>
    </Card>
  );
}
