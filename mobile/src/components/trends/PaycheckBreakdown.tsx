import { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/lib/theme';
import { budgetAlerts } from '@/lib/calculations';
import { formatCompact } from '@/lib/format';
import type { Budget, FixedExpense } from '@/lib/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Card } from '@/components/ui/Card';
import { Donut } from '@/components/ui/Donut';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface PaycheckBreakdownProps {
  budget: Budget | null;
  fixedExpenses: FixedExpense[];
}

interface Slice {
  name: string;
  value: number;
  color: string;
}

const BILL_COLORS = [
  '#3B82F6',
  '#A855F7',
  '#06B6D4',
  '#F97316',
  '#EC4899',
  '#14B8A6',
  '#F59E0B',
];
const SAVINGS_COLOR = '#22C55E';
const LOAN_COLOR = '#A855F7';
const SPENDING_COLOR = '#64748B';

export function PaycheckBreakdown({ budget, fixedExpenses }: PaycheckBreakdownProps) {
  const router = useRouter();
  const income = budget?.monthly_income ?? 0;

  const slices = useMemo<Slice[]>(() => {
    if (!budget || income <= 0) return [];
    const bills: Slice[] = fixedExpenses.map((f, i) => ({
      name: f.name,
      value: f.amount,
      color: BILL_COLORS[i % BILL_COLORS.length],
    }));
    const billsTotal = fixedExpenses.reduce((sum, f) => sum + f.amount, 0);
    const savings = budget.monthly_savings ?? 0;
    const loan = budget.student_loan_monthly ?? 0;
    const spending = Math.max(0, income - billsTotal - savings - loan);

    return [
      ...bills,
      ...(savings > 0
        ? [{ name: 'Savings', value: savings, color: SAVINGS_COLOR }]
        : []),
      ...(loan > 0
        ? [{ name: 'Student loans', value: loan, color: LOAN_COLOR }]
        : []),
      { name: 'Everyday spending', value: spending, color: SPENDING_COLOR },
    ].filter((s) => s.value > 0);
  }, [budget, fixedExpenses, income]);

  const alerts = useMemo(
    () =>
      budgetAlerts(
        income,
        fixedExpenses,
        budget?.monthly_savings ?? 0,
        budget?.student_loan_monthly ?? 0,
      ),
    [income, fixedExpenses, budget],
  );

  if (!budget || income <= 0) {
    return (
      <Card>
        <Txt size={16} w="semibold">
          Where your paycheck goes
        </Txt>
        <Tap onPress={() => router.push('/settings')} style={{ marginTop: 6 }}>
          <Txt size={15} c={colors.accent}>
            Add your income in Settings to see the breakdown →
          </Txt>
        </Tap>
      </Card>
    );
  }

  return (
    <Card pad={16}>
      <Txt size={16} w="semibold">
        Where your paycheck goes
      </Txt>
      <Txt size={13} c={colors.faint} style={{ marginTop: 2 }}>
        {formatCompact(income)} / month
      </Txt>

      {alerts.length > 0 && (
        <View style={{ marginTop: 12, gap: 8 }}>
          {alerts.map((alert, i) => (
            <AlertBanner key={i} level={alert.level}>
              {alert.message}
            </AlertBanner>
          ))}
        </View>
      )}

      <View style={{ marginTop: 16, alignItems: 'center' }}>
        <Donut
          slices={slices}
          size={176}
          thickness={28}
          center={
            <View style={{ alignItems: 'center' }}>
              <Txt size={11} c={colors.faint} letterSpacing={1}>
                INCOME
              </Txt>
              <Txt size={18} w="bold" tabular>
                {formatCompact(income)}
              </Txt>
            </View>
          }
        />
      </View>

      <View style={{ marginTop: 16, gap: 9 }}>
        {slices.map((s) => (
          <View
            key={s.name}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: s.color,
              }}
            />
            <Txt size={14} numberOfLines={1} style={{ flex: 1 }}>
              {s.name}
            </Txt>
            <Txt size={14} c={colors.muted} tabular>
              {formatCompact(s.value)}
            </Txt>
            <Txt size={14} c={colors.faint} tabular style={{ width: 40, textAlign: 'right' }}>
              {Math.round((s.value / income) * 100)}%
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}
