import { useState } from 'react';
import { BottomSheet } from '../shared/BottomSheet';
import { ProgressBar } from '../shared/ProgressBar';
import { formatCompact, formatCurrency } from '../../lib/format';
import { useMealPlan } from '../../hooks/useMealPlan';
import { DiningSpendSheet } from './DiningSpendSheet';

function haptic() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(10);
  }
}

/** "2", "1.5", "0.5" — trims to one decimal, drops a trailing .0. */
function fmtPace(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/**
 * Home card for a campus meal plan: the same depleting-resource glance as
 * safe-to-spend, in swipes (and optional dining dollars). Self-fetching — it
 * pulls from the store and renders nothing when there's no plan, so Home stays
 * clean for users without one.
 */
export function MealSwipeCard() {
  const { status, adjustSwipes } = useMealPlan();
  const [diningOpen, setDiningOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!status || !status.hasSwipes) return null;

  const swipe = () => {
    haptic();
    void adjustSwipes(-1);
  };

  // Spending past today's safe-to-swipe borrows from the days ahead, so warn
  // first — same pattern as QuickAdd's over-budget confirmation.
  const atLimit =
    status.safeSwipesToday !== null && Math.floor(status.safeSwipesToday) <= 0;

  const onSwipeClick = () => {
    if (status.swipesRemaining <= 0) return;
    if (atLimit) {
      setConfirmOpen(true);
      return;
    }
    swipe();
  };

  return (
    <article className="rounded-3xl border border-hairline bg-surface p-5">
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
        <span className="text-base">🍽️</span> Meal swipes
      </p>

      {/* Swipes left (balance) on the left, safe-to-swipe-today on the right. */}
      <div className="mt-3 rounded-2xl border border-accent/15 bg-surface-2 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Swipes left
            </p>
            <p className="mt-1 text-3xl font-bold leading-none text-lilac">
              {Math.round(status.swipesRemaining)}
            </p>
          </div>
          {status.safeSwipesToday !== null && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Safe to swipe today
              </p>
              <p className="mt-1 text-3xl font-bold leading-none text-accent">
                {Math.floor(status.safeSwipesToday)}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="mt-2 text-[13px] text-faint">
        {status.swipesPerDay !== null
          ? `≈${fmtPace(status.swipesPerDay)}/day avg · ${status.resetLabel}`
          : status.resetLabel}
      </p>

      <div className="mt-3">
        <ProgressBar percent={status.swipesPercentUsed} useThreshold height={8} />
      </div>

      <button
        type="button"
        onClick={onSwipeClick}
        disabled={status.swipesRemaining <= 0}
        className="mt-4 w-full rounded-xl border border-accent/30 bg-accent-soft py-2.5 text-[15px] font-semibold text-accent transition active:scale-[0.99] disabled:opacity-40"
      >
        Use a swipe
      </button>

      {status.hasDining && (
        <div className="mt-4 border-t border-hairline pt-4">
          <div className="rounded-2xl border border-accent/15 bg-surface-2 p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Dining dollars
                </p>
                <p className="mt-1 text-2xl font-bold leading-none text-lilac">
                  {formatCurrency(status.diningRemaining)}
                </p>
              </div>
              {status.safeDiningToday !== null && (
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                    Safe to spend today
                  </p>
                  <p className="mt-1 text-2xl font-bold leading-none text-accent">
                    {formatCurrency(status.safeDiningToday)}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3">
            <ProgressBar
              percent={status.diningPercentUsed}
              useThreshold
              height={6}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-[13px] text-faint">
              {status.diningPerDay !== null
                ? `≈${formatCompact(status.diningPerDay)}/day avg`
                : 'No end date set'}
            </p>
            <button
              type="button"
              onClick={() => setDiningOpen(true)}
              className="text-[13px] font-medium text-accent"
            >
              Log spend
            </button>
          </div>
        </div>
      )}

      <DiningSpendSheet open={diningOpen} onClose={() => setDiningOpen(false)} />

      <BottomSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Heads up"
      >
        <p className="text-[15px] leading-relaxed text-muted">
          You've used today's safe swipes — this one borrows from the days
          ahead, leaving fewer to work with later.{' '}
          {status.resetLabel === 'Resets Sunday'
            ? 'No stress — your swipes refill Sunday night.'
            : 'No stress — just something to keep in mind.'}
        </p>
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={() => {
              setConfirmOpen(false);
              swipe();
            }}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99]"
          >
            Swipe anyway
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="w-full py-2 text-[15px] font-medium text-faint"
          >
            Not now
          </button>
        </div>
      </BottomSheet>
    </article>
  );
}
