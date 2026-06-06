import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { TopBar } from '../components/layout/TopBar';
import { BottomSheet } from '../components/shared/BottomSheet';
import { CategoryIcon } from '../lib/icons';
import { useBudgetStore } from '../store/useBudgetStore';
import {
  dayKey,
  formatCompact,
  formatCurrency,
  startOfDay,
} from '../lib/format';
import type { Category } from '../lib/types';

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

export function Calendar() {
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);

  const categoryById = useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories],
  );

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
    return { cells: grid, monthTotal: total, maxDay: max };
  }, [viewMonth, spendByDay]);

  const now = new Date();
  const todayKey = dayKey(startOfDay(now));
  const currentFirst = new Date(now.getFullYear(), now.getMonth(), 1);
  const canGoNext = viewMonth < currentFirst;

  const shiftMonth = (delta: number) =>
    setViewMonth(
      (m) => new Date(m.getFullYear(), m.getMonth() + delta, 1),
    );

  const dayTxns = useMemo(() => {
    if (!selectedDay) return [];
    return transactions
      .filter(
        (t) => t.source !== 'goal' && dayKey(new Date(t.logged_at)) === selectedDay,
      )
      .sort(
        (a, b) =>
          new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime(),
      );
  }, [selectedDay, transactions]);

  const selectedTotal = dayTxns.reduce((sum, t) => sum + t.amount, 0);
  const selectedDate = selectedDay
    ? new Date(`${selectedDay}T00:00:00`)
    : null;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <TopBar title="Calendar" right={<span />} />

      <div className="space-y-5 px-5 pb-6 pt-1">
        <section className="rounded-3xl border border-hairline bg-surface p-4">
          {/* Month switcher */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white active:bg-white/10"
            >
              <IconChevronLeft size={22} />
            </button>
            <div className="text-center">
              <p className="text-base font-semibold text-white">
                {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
              </p>
              <p className="text-[13px] text-faint">
                {formatCompact(monthTotal)} spent
              </p>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => canGoNext && shiftMonth(1)}
              disabled={!canGoNext}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white active:bg-white/10 disabled:opacity-30"
            >
              <IconChevronRight size={22} />
            </button>
          </div>

          {/* Weekday header */}
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <div
                key={i}
                className="text-center text-[11px] font-medium text-faint"
              >
                {w}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {cells.map((cell, i) => {
              if (!cell) return <div key={`pad-${i}`} className="aspect-square" />;
              const isToday = cell.key === todayKey;
              const intensity =
                cell.spent > 0 && maxDay > 0
                  ? 0.07 + 0.33 * (cell.spent / maxDay)
                  : 0;
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.spent === 0}
                  onClick={() => setSelectedDay(cell.key)}
                  className={`relative aspect-square rounded-xl border transition ${
                    isToday ? 'border-accent' : 'border-hairline'
                  } ${cell.spent > 0 ? 'active:scale-95' : ''}`}
                  style={{
                    backgroundColor:
                      intensity > 0
                        ? `rgba(255,255,255,${intensity.toFixed(3)})`
                        : undefined,
                  }}
                >
                  {/* Date — top-right corner */}
                  <span
                    className={`absolute right-1.5 top-1 font-mono text-[13px] leading-none tabular-nums ${
                      isToday ? 'text-accent' : 'text-faint'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {/* Money — centered, the focal point */}
                  {cell.spent > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center text-[15px] font-semibold tabular-nums text-white">
                      {formatCompact(cell.spent)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {transactions.length === 0 && (
          <p className="rounded-2xl border border-hairline bg-surface p-4 text-[15px] text-faint">
            Once you start logging, your spending history fills in here.
          </p>
        )}
      </div>

      {/* Day detail */}
      <BottomSheet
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
        <p className="text-[15px] font-semibold text-white">
          {formatCompact(selectedTotal)} spent
        </p>
        <ul className="mt-3 space-y-2">
          {dayTxns.map((t) => {
            const category = t.category_id
              ? categoryById.get(t.category_id)
              : undefined;
            const title = t.merchant || t.note || category?.name || 'Transaction';
            return (
              <li key={t.id} className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: category ? `${category.color}22` : '#ffffff14',
                    color: category?.color ?? '#a1a1aa',
                  }}
                >
                  <CategoryIcon name={category?.icon ?? 'dots'} size={18} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px] text-white">
                  {title}
                </span>
                <span className="shrink-0 text-[15px] font-medium text-white">
                  −{formatCurrency(t.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      </BottomSheet>
    </div>
  );
}
