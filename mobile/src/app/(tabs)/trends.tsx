import { useMemo } from 'react';
import { View } from 'react-native';
import { colors } from '@/lib/theme';
import { useBudgetStore } from '@/store/useBudgetStore';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Txt } from '@/components/ui/Txt';
import { PaycheckBreakdown } from '@/components/trends/PaycheckBreakdown';
import { WeeklyBarChart } from '@/components/trends/WeeklyBarChart';
import { CategoryBreakdown } from '@/components/trends/CategoryBreakdown';
import { SpendingPersonality } from '@/components/trends/SpendingPersonality';

export default function Trends() {
  const allTransactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const budget = useBudgetStore((s) => s.budget);
  const fixedExpenses = useBudgetStore((s) => s.fixedExpenses);

  // Goal contributions are outflows, not spending — exclude from analytics.
  const transactions = useMemo(
    () => allTransactions.filter((t) => t.source !== 'goal'),
    [allTransactions],
  );

  return (
    <Screen title="Trends" tabs>
      <View style={{ gap: 20 }}>
        <PaycheckBreakdown budget={budget} fixedExpenses={fixedExpenses} />

        {transactions.length === 0 && (
          <Card pad={16}>
            <Txt size={15} c={colors.faint}>
              Log a few things and your trends will show up here.
            </Txt>
          </Card>
        )}

        <WeeklyBarChart transactions={transactions} categories={categories} />
        <CategoryBreakdown transactions={transactions} categories={categories} />
        <SpendingPersonality transactions={transactions} categories={categories} />
      </View>
    </Screen>
  );
}
