import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  IconArrowDownRight,
  IconArrowUpRight,
} from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import { formatCompact } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface StatRowProps {
  spentThisWeek: number;
  spentLastWeek: number;
  goalName: string | null;
  goalPercent: number | null;
}

export function StatRow({
  spentThisWeek,
  spentLastWeek,
  goalName,
  goalPercent,
}: StatRowProps) {
  const router = useRouter();
  const hasLast = spentLastWeek > 0;
  const deltaPercent = hasLast
    ? Math.round(((spentThisWeek - spentLastWeek) / spentLastWeek) * 100)
    : null;
  // Spending less than last week is the encouraging direction (green).
  const spendingLess = deltaPercent !== null && deltaPercent < 0;

  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Card pad={16} radius={radii.lg} style={{ flex: 1 }}>
        <Txt size={13} c={colors.muted}>
          Spent this week
        </Txt>
        <Txt size={20} w="bold" tabular style={{ marginTop: 6 }}>
          {formatCompact(spentThisWeek)}
        </Txt>
        {deltaPercent !== null ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 2,
              marginTop: 3,
            }}
          >
            {spendingLess ? (
              <IconArrowDownRight size={14} color={colors.accent} strokeWidth={2} />
            ) : (
              <IconArrowUpRight size={14} color={colors.muted} strokeWidth={2} />
            )}
            <Txt size={13} c={spendingLess ? colors.accent : colors.muted}>
              {Math.abs(deltaPercent)}% vs last week
            </Txt>
          </View>
        ) : (
          <Txt size={13} c={colors.faint} style={{ marginTop: 3 }}>
            First week — nice start
          </Txt>
        )}
      </Card>

      <Card pad={16} radius={radii.lg} style={{ flex: 1 }}>
        <Txt size={13} c={colors.muted}>
          Savings goal
        </Txt>
        {goalPercent !== null ? (
          <>
            <Txt size={20} w="bold" tabular style={{ marginTop: 6 }}>
              {goalPercent}%
            </Txt>
            <Txt size={13} c={colors.faint} numberOfLines={1} style={{ marginTop: 3 }}>
              {goalName}
            </Txt>
          </>
        ) : (
          <Tap onPress={() => router.push('/(tabs)/goals')} style={{ marginTop: 6 }}>
            <Txt size={15} w="medium" c={colors.accent}>
              Set a goal →
            </Txt>
          </Tap>
        )}
      </Card>
    </View>
  );
}
