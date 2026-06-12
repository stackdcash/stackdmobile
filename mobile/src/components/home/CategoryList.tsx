import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, withAlpha } from '@/lib/theme';
import { formatCompact } from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import type { CategorySpend } from '@/lib/types';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface CategoryListProps {
  items: CategorySpend[];
}

/** "This week" per-category spending with limit progress. */
export function CategoryList({ items }: CategoryListProps) {
  const router = useRouter();
  if (items.length === 0) return null;

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <Txt size={16} w="semibold">
          This week
        </Txt>
        <Tap onPress={() => router.push('/(tabs)/trends')} hitSlop={8}>
          <Txt size={13} w="medium" c={colors.accent}>
            see all
          </Txt>
        </Tap>
      </View>

      <View style={{ gap: 14 }}>
        {items.map(({ category, spent, limit, percentUsed }) => (
          <View
            key={category.id}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: withAlpha(category.color, 0.13),
              }}
            >
              <CategoryIcon name={category.icon} size={20} color={category.color} />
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
                  {limit ? ` / ${formatCompact(limit)}` : ''}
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
          </View>
        ))}
      </View>
    </View>
  );
}
