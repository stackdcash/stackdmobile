import { useState } from 'react';
import { View } from 'react-native';
import { colors } from '@/lib/theme';
import { formatCurrency } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import { useMealPlan } from '@/hooks/useMealPlan';
import { AmountKeypad } from '@/components/add/AmountKeypad';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';

interface DiningSpendFormProps {
  remaining: number;
  onLog: (amount: number) => Promise<void> | void;
  onClose: () => void;
}

/**
 * Inner form — lives in its own component so it mounts fresh each time the
 * sheet opens (Sheet unmounts children while closed), resetting the amount
 * without an effect.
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
    haptics.success();
    try {
      await onLog(amount);
      onClose();
    } finally {
      setLogging(false);
    }
  };

  return (
    <View>
      <Txt size={12} c={colors.faint} center>
        {formatCurrency(remaining)} dining dollars left
      </Txt>

      <AmountKeypad value={amountStr} onChange={setAmountStr} displaySize={44} />

      {exceeds && (
        <Txt size={14} c={colors.warn} center style={{ marginTop: 12 }}>
          That’s more than the {formatCurrency(remaining)} you have left —
          you’ll run out of dining dollars.
        </Txt>
      )}

      <View style={{ marginTop: 16 }}>
        <Button
          title={exceeds ? 'Log it anyway' : 'Log it'}
          onPress={() => void log()}
          disabled={!canLog}
          loading={logging}
        />
      </View>
    </View>
  );
}

interface DiningSpendSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Keypad-based logging for dining-dollar purchases (mirrors the Add screen). */
export function DiningSpendSheet({ open, onClose }: DiningSpendSheetProps) {
  const { status, adjustDining } = useMealPlan();

  return (
    <Sheet open={open} onClose={onClose} title="Log dining spend">
      <DiningSpendForm
        remaining={status?.diningRemaining ?? 0}
        onLog={(amount) => adjustDining(-amount)}
        onClose={onClose}
      />
    </Sheet>
  );
}
