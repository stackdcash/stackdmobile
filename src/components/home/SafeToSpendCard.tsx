import { useEffect, useRef, useState } from 'react';
import { ProgressBar } from '../shared/ProgressBar';
import { formatCurrency } from '../../lib/format';

interface SafeToSpendCardProps {
  amount: number;
  resetDay: string;
  dailyAverage: number;
  percentUsed: number;
  overToday?: boolean;
}

/** Count-up animation, no library — eased via requestAnimationFrame. */
function useCountUp(target: number, duration = 650): number {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    cancelAnimationFrame(rafRef.current);

    const tick = (t: number) => {
      const progress = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(from + (target - from) * eased);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}

export function SafeToSpendCard({
  amount,
  resetDay,
  dailyAverage,
  percentUsed,
  overToday = false,
}: SafeToSpendCardProps) {
  const animated = useCountUp(Math.max(0, amount));

  return (
    <section className="rounded-3xl border border-accent/15 bg-surface-2 p-6 shadow-lg shadow-black/40">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        Safe to spend today
      </p>

      <div className="mt-2 flex items-baseline gap-1">
        <span
          className={`font-bold leading-none ${
            amount < 0.005 ? 'text-warn' : 'text-accent'
          }`}
          style={{ fontSize: 48 }}
        >
          {formatCurrency(animated)}
        </span>
      </div>

      {overToday ? (
        <p className="mt-2 text-[15px] font-medium text-warn">
          You've hit today's limit — tomorrow resets at midnight.
        </p>
      ) : (
        <p className="mt-2 text-[13px] text-faint">
          Resets {resetDay} · {formatCurrency(dailyAverage)}/day avg
        </p>
      )}

      <div className="mt-4">
        <ProgressBar percent={percentUsed} useThreshold height={8} />
      </div>
    </section>
  );
}
