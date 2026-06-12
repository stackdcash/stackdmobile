import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/lib/theme';
import type { Category, Transaction } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { TransactionRow } from '@/components/TransactionRow';

interface RecentTransactionsProps {
  transactions: Transaction[];
  categoryById: Map<string, Category>;
}

export function RecentTransactions({
  transactions,
  categoryById,
}: RecentTransactionsProps) {
  const router = useRouter();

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
          Recent
        </Txt>
        <Tap onPress={() => router.push('/(tabs)/activity')} hitSlop={8}>
          <Txt size={13} w="medium" c={colors.accent}>
            all transactions
          </Txt>
        </Tap>
      </View>

      {transactions.length === 0 ? (
        <Card pad={16}>
          <Txt size={15} c={colors.faint}>
            Nothing logged yet. Tap the + to add your first one.
          </Txt>
        </Card>
      ) : (
        <View style={{ gap: 8 }}>
          {transactions.map((t) => (
            <TransactionRow
              key={t.id}
              transaction={t}
              category={t.category_id ? categoryById.get(t.category_id) : undefined}
            />
          ))}
        </View>
      )}
    </View>
  );
}
