import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { budgetAlerts, studentLoanMonthly } from '../../lib/calculations';
import { formatCompact } from '../../lib/format';
import { AlertBanner } from '../shared/AlertBanner';
import type { Budget, FixedExpense } from '../../lib/types';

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

interface TooltipProps {
  active?: boolean;
  payload?: { name?: string; value?: number }[];
  total: number;
}

function PieTooltip({ active, payload, total }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const value = entry.value ?? 0;
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="rounded-xl border border-hairline bg-surface-2 px-3 py-2 text-[13px] shadow-lg">
      <p className="font-semibold text-white">{entry.name}</p>
      <p className="text-muted">
        {formatCompact(value)} · {pct}%
      </p>
    </div>
  );
}

export function PaycheckBreakdown({ budget, fixedExpenses }: PaycheckBreakdownProps) {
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
    const loan = studentLoanMonthly(
      budget.student_loan_total ?? 0,
      budget.university_years ?? 0,
    );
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
        studentLoanMonthly(
          budget?.student_loan_total ?? 0,
          budget?.university_years ?? 0,
        ),
      ),
    [income, fixedExpenses, budget],
  );

  if (!budget || income <= 0) {
    return (
      <section className="rounded-3xl border border-hairline bg-surface p-5">
        <h2 className="text-base font-semibold text-white">
          Where your paycheck goes
        </h2>
        <Link
          to="/settings"
          className="mt-1 block text-[15px] text-accent"
        >
          Add your income in Settings to see the breakdown →
        </Link>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-hairline bg-surface p-4">
      <h2 className="text-base font-semibold text-white">
        Where your paycheck goes
      </h2>
      <p className="text-[13px] text-faint">{formatCompact(income)} / month</p>

      {alerts.length > 0 && (
        <div className="mt-3 space-y-2">
          {alerts.map((alert, i) => (
            <AlertBanner key={i} level={alert.level}>
              {alert.message}
            </AlertBanner>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative shrink-0" style={{ width: 176, height: 176 }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={84}
                paddingAngle={2}
                stroke="none"
              >
                {slices.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<PieTooltip total={income} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] uppercase tracking-wide text-faint">
              Income
            </span>
            <span className="text-lg font-bold text-white">
              {formatCompact(income)}
            </span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-2">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center gap-2 text-[14px]">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: s.color }}
              />
              <span className="flex-1 truncate text-white">{s.name}</span>
              <span className="text-muted">{formatCompact(s.value)}</span>
              <span className="w-9 text-right text-faint">
                {Math.round((s.value / income) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
