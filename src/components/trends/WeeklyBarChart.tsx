import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDays, formatCompact, startOfDay, startOfWeek } from '../../lib/format';
import type { Category, Transaction } from '../../lib/types';

interface WeeklyBarChartProps {
  transactions: Transaction[];
  categories: Category[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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
      spendByCat.set(
        t.category_id,
        (spendByCat.get(t.category_id) ?? 0) + t.amount,
      );
    }
    let dominantColor = '#3a3f4b';
    let max = -1;
    for (const [catId, amt] of spendByCat) {
      if (amt > max) {
        max = amt;
        dominantColor = byId.get(catId)?.color ?? dominantColor;
      }
    }

    const items = dayTxns.map((t) => ({
      name: t.merchant || (t.category_id ? byId.get(t.category_id)?.name : null) || 'Spend',
      amount: t.amount,
    }));

    return { label, total, color: dominantColor, items };
  });
}

interface TooltipPayload {
  active?: boolean;
  payload?: { payload: DayDatum }[];
}

function DayTooltip({ active, payload }: TooltipPayload) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0].payload;
  return (
    <div className="max-w-[200px] rounded-xl border border-hairline bg-surface-2 p-3 text-left shadow-lg">
      <p className="text-[13px] font-semibold text-white">
        {datum.label} · {formatCompact(datum.total)}
      </p>
      {datum.items.length === 0 ? (
        <p className="mt-1 text-[13px] text-faint">Nothing logged</p>
      ) : (
        <ul className="mt-1.5 space-y-1">
          {datum.items.slice(0, 6).map((it, idx) => (
            <li
              key={idx}
              className="flex justify-between gap-3 text-[13px] text-muted"
            >
              <span className="truncate">{it.name}</span>
              <span className="shrink-0">{formatCompact(it.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WeeklyBarChart({ transactions, categories }: WeeklyBarChartProps) {
  const data = useMemo(
    () => buildWeek(transactions, categories),
    [transactions, categories],
  );

  return (
    <div className="rounded-3xl border border-hairline bg-surface p-4">
      <h2 className="mb-3 text-base font-semibold text-white">This week</h2>
      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#6b7280', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              tick={{ fill: '#6b7280', fontSize: 12 }}
              tickFormatter={(v: number) => `$${v}`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              trigger="click"
              content={<DayTooltip />}
            />
            <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={28}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-center text-[13px] text-faint">
        Tap a bar to see that day's spending
      </p>
    </div>
  );
}
