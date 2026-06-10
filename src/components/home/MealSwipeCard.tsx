import { useState } from 'react';
import { BottomSheet } from '../shared/BottomSheet';
import { ProgressBar } from '../shared/ProgressBar';
import { formatCompact, formatCurrency } from '../../lib/format';
import { useMealPlan } from '../../hooks/useMealPlan';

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
  const { status, adjustSwipes, adjustDining } = useMealPlan();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [swipesField, setSwipesField] = useState('');
  const [diningSpent, setDiningSpent] = useState('');

  if (!status || !status.hasSwipes) return null;

  const useSwipe = () => {
    if (status.swipesRemaining <= 0) return;
    haptic();
    void adjustSwipes(-1);
  };

  const openSheet = () => {
    setSwipesField(String(Math.round(status.swipesRemaining)));
    setDiningSpent('');
    setSheetOpen(true);
  };

  const saveCorrection = () => {
    const n = Number.parseInt(swipesField, 10);
    if (Number.isFinite(n)) void adjustSwipes(n - status.swipesRemaining);
    const spent = Number.parseFloat(diningSpent);
    if (Number.isFinite(spent) && spent > 0) void adjustDining(-spent);
    setSheetOpen(false);
  };

  return (
    <article className="rounded-3xl border border-hairline bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
          <span className="text-base">🍽️</span> Meal swipes
        </p>
        <button
          type="button"
          onClick={openSheet}
          className="text-[13px] font-medium text-accent"
        >
          Adjust
        </button>
      </div>

      {/* Swipes left (balance) on the left, safe-to-swipe-today on the right. */}
      <div className="mt-3 rounded-2xl border border-accent/15 bg-surface-2 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Swipes left
            </p>
            <p className="mt-1 text-3xl font-bold leading-none text-white">
              {Math.round(status.swipesRemaining)}
            </p>
          </div>
          {status.safeSwipesToday !== null && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Safe to swipe today
              </p>
              <p className="mt-1 text-3xl font-bold leading-none text-accent">
                {fmtPace(status.safeSwipesToday)}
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
        onClick={useSwipe}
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
                <p className="mt-1 text-2xl font-bold leading-none text-white">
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
              onClick={openSheet}
              className="text-[13px] font-medium text-accent"
            >
              Log spend
            </button>
          </div>
        </div>
      )}

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Adjust meal plan"
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] text-muted">Swipes left</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={swipesField}
              onChange={(e) => setSwipesField(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white focus:border-accent focus:outline-none"
            />
          </div>

          {status.hasDining && (
            <div>
              <label className="mb-1 block text-[13px] text-muted">
                Log a dining purchase{' '}
                <span className="text-faint">(optional)</span>
              </label>
              <div className="flex items-center rounded-xl border border-hairline bg-surface-3 px-4">
                <span className="text-faint">$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={diningSpent}
                  onChange={(e) => setDiningSpent(e.target.value)}
                  placeholder="Amount spent"
                  className="w-full bg-transparent px-2 py-3 text-[15px] text-white placeholder:text-faint focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[13px] text-faint">
                {formatCurrency(status.diningRemaining)} left — this subtracts
                from it.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={saveCorrection}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99]"
          >
            Save
          </button>
        </div>
      </BottomSheet>
    </article>
  );
}
