import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconCheck } from '@tabler/icons-react';
import { TopBar } from '../components/layout/TopBar';
import { AmountKeypad } from '../components/quickadd/AmountKeypad';
import { CategoryPicker } from '../components/quickadd/CategoryPicker';
import { QuickPicks } from '../components/quickadd/QuickPicks';
import { UpgradeBanner } from '../components/quickadd/UpgradeBanner';
import { BottomSheet } from '../components/shared/BottomSheet';
import { CelebrationOverlay } from '../components/shared/CelebrationOverlay';
import { useSafeToSpend } from '../hooks/useSafeToSpend';
import { useTransactions } from '../hooks/useTransactions';
import { useBudgetStore } from '../store/useBudgetStore';
import { useAuthStore } from '../store/useAuthStore';
import { addDays, formatCompact, startOfWeek } from '../lib/format';
import type { QuickPick } from '../lib/types';

export function QuickAdd() {
  const navigate = useNavigate();
  const categories = useBudgetStore((s) => s.categories);
  const transactions = useBudgetStore((s) => s.transactions);
  const plan = useAuthStore((s) => s.user?.plan ?? 'free');
  const { quickPicks, addTransaction } = useTransactions();
  const safeToSpend = useSafeToSpend();

  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [merchant, setMerchant] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [logging, setLogging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Post-log feedback.
  const [showCheck, setShowCheck] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [firstEver, setFirstEver] = useState(false);

  const amount = Number.parseFloat(amountStr) || 0;
  const canLog = amount > 0 && categoryId !== null && !logging;

  // How much of today's safe-to-spend is left, and whether this expense blows
  // past it (covers both "nothing left" and "more than what's left").
  const remaining = safeToSpend?.amount ?? null;
  const overBy = remaining !== null ? Math.max(0, amount - remaining) : 0;
  const wouldExceed = remaining !== null && amount > remaining + 0.005;

  const onPick = (pick: QuickPick) => {
    setAmountStr(String(pick.amount));
    setMerchant(pick.merchant);
    if (pick.categoryId) setCategoryId(pick.categoryId);
  };

  const log = async () => {
    if (!canLog) return;
    setLogging(true);

    const isFirst = transactions.length === 0;
    await addTransaction({
      category_id: categoryId,
      amount,
      note: note.trim() || null,
      merchant,
    });

    // Did this push a category to/over 95% of its weekly limit?
    let warn: string | null = null;
    const cat = categories.find((c) => c.id === categoryId);
    if (cat?.weekly_limit) {
      const weekStart = startOfWeek(new Date());
      const weekEnd = addDays(weekStart, 7);
      const spent = useBudgetStore
        .getState()
        .transactions.filter((t) => {
          if (t.category_id !== cat.id) return false;
          const d = new Date(t.logged_at);
          return d >= weekStart && d < weekEnd;
        })
        .reduce((sum, t) => sum + t.amount, 0);
      const pct = (spent / cat.weekly_limit) * 100;
      if (pct >= 100) {
        warn = `You've gone over your ${cat.name} amount this week — no stress, just a heads up.`;
      } else if (pct >= 95) {
        warn = `Heads up — you're close to your ${cat.name} limit.`;
      }
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([10, 40, 10]);
    }

    if (isFirst) {
      setFirstEver(true);
      return; // CelebrationOverlay handles navigation on dismiss
    }

    setWarning(warn);
    setShowCheck(true);
    setTimeout(() => navigate('/home'), warn ? 1900 : 850);
  };

  const onLogClick = () => {
    if (!canLog) return;
    if (wouldExceed) {
      setConfirmOpen(true); // warn before spending past today's number
      return;
    }
    void log();
  };

  return (
    <>
      <div className="mx-auto w-full max-w-md">
      <TopBar title="Add" right={<span />} />

      <div className="space-y-6 px-5 pb-8">
        <AmountKeypad value={amountStr} onChange={setAmountStr} />

        {categories.length > 0 ? (
          <CategoryPicker
            categories={categories}
            selectedId={categoryId}
            onSelect={(id) => {
              setCategoryId(id);
              setMerchant(null);
            }}
          />
        ) : (
          <p className="text-center text-[13px] text-faint">
            Add a category in Settings to start logging.
          </p>
        )}

        {categoryId && (
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note (optional)"
            className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
          />
        )}

        <QuickPicks picks={quickPicks} onPick={onPick} />

        <button
          type="button"
          onClick={onLogClick}
          disabled={!canLog}
          className="w-full rounded-xl bg-accent py-4 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-40"
        >
          Log it
        </button>

        {plan === 'free' && <UpgradeBanner />}
      </div>
      </div>

      <BottomSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Heads up"
      >
        <p className="text-[15px] leading-relaxed text-muted">
          {remaining !== null && remaining < 0.005
            ? `You've already hit today's safe-to-spend. Logging ${formatCompact(amount)} puts you ${formatCompact(amount)} over for today.`
            : `${formatCompact(amount)} is ${formatCompact(overBy)} more than the ${formatCompact(remaining ?? 0)} that's safe to spend today.`}{' '}
          No stress — you can still log it, and your number resets at midnight.
        </p>
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={() => {
              setConfirmOpen(false);
              void log();
            }}
            className="w-full rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99]"
          >
            Log it anyway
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

      {showCheck && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/90 px-8 text-center backdrop-blur-sm">
          <span className="flex h-20 w-20 animate-pop items-center justify-center rounded-full bg-accent text-ink">
            <IconCheck size={44} stroke={2.5} />
          </span>
          {warning && <p className="max-w-xs text-[15px] text-warn">{warning}</p>}
        </div>
      )}

      {firstEver && (
        <CelebrationOverlay
          emoji="🎉"
          heading="First one logged!"
          subheading="That's the whole habit. The more you log, the clearer your number gets."
          onDismiss={() => navigate('/home')}
        />
      )}
    </>
  );
}
