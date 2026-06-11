import { useState } from 'react';
import { BottomSheet } from '../shared/BottomSheet';
import { AmountKeypad } from '../quickadd/AmountKeypad';
import { formatCurrency } from '../../lib/format';
import { useMealPlan } from '../../hooks/useMealPlan';

interface DiningSpendFormProps {
  remaining: number;
  onLog: (amount: number) => Promise<void> | void;
  onClose: () => void;
}

/**
 * Inner form — lives in its own component so it mounts fresh each time the sheet
 * opens (BottomSheet renders nothing while closed), resetting the amount without
 * an effect.
 */
function DiningSpendForm({ remaining, onLog, onClose }: DiningSpendFormProps) {
  const [amountStr, setAmountStr] = useState('');
  const [logging, setLogging] = useState(false);

  const amount = Number.parseFloat(amountStr) || 0;
  const exceeds = amount > remaining + 0.005;
  const canLog = amount > 0 && !logging;

  const log = async () => {
    if (!canLog) return;
    setLogging(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([10, 40, 10]);
    }
    try {
      await onLog(amount);
      onClose();
    } finally {
      setLogging(false);
    }
  };

  return (
    <div>
      <p className="text-center text-[12px] text-faint">
        {formatCurrency(remaining)} dining dollars left
      </p>

      <AmountKeypad value={amountStr} onChange={setAmountStr} />

      {exceeds && (
        <p className="mt-3 text-center text-[14px] text-warn">
          That's more than the {formatCurrency(remaining)} you have left — you'll
          run out of dining dollars.
        </p>
      )}

      <button
        type="button"
        onClick={log}
        disabled={!canLog}
        className="mt-4 w-full rounded-xl bg-accent py-4 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-40"
      >
        {exceeds ? 'Log it anyway' : 'Log it'}
      </button>
    </div>
  );
}

interface DiningSpendSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Keypad-based logging for dining-dollar purchases (mirrors the regular /add). */
export function DiningSpendSheet({ open, onClose }: DiningSpendSheetProps) {
  const { status, adjustDining } = useMealPlan();

  return (
    <BottomSheet open={open} onClose={onClose} title="Log dining spend">
      <DiningSpendForm
        remaining={status?.diningRemaining ?? 0}
        onLog={(amount) => adjustDining(-amount)}
        onClose={onClose}
      />
    </BottomSheet>
  );
}
