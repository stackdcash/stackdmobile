import { View } from 'react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { formatCurrency, relativeTime } from '@/lib/format';
import { CategoryIcon } from '@/lib/icons';
import type { Category, Transaction } from '@/lib/types';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  onPress?: () => void;
  /** Hide the card chrome (used inside sheets). */
  bare?: boolean;
}

/** One logged expense — icon, title, time, amount. */
export function TransactionRow({
  transaction: t,
  category,
  onPress,
  bare,
}: TransactionRowProps) {
  const title = t.merchant || t.note || category?.name || 'Transaction';

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        ...(bare
          ? { paddingVertical: 6 }
          : {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.hairline,
              borderRadius: radii.lg,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }),
      }}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: category
            ? withAlpha(category.color, 0.13)
            : withAlpha(colors.white, 0.08),
        }}
      >
        <CategoryIcon
          name={category?.icon ?? 'dots'}
          size={18}
          color={category?.color ?? colors.muted}
        />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={15} w="medium" numberOfLines={1}>
          {title}
        </Txt>
        <Txt size={13} c={colors.faint} style={{ marginTop: 1 }}>
          {relativeTime(t.logged_at)}
        </Txt>
      </View>

      <Txt size={15} w="semibold" tabular>
        −{formatCurrency(t.amount)}
      </Txt>
    </View>
  );

  if (!onPress) return body;
  return (
    <Tap onPress={onPress} scaleTo={0.98}>
      {body}
    </Tap>
  );
}
