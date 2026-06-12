import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { IconCheck, IconX } from '@tabler/icons-react-native';
import { colors, screenX, withAlpha } from '@/lib/theme';
import { addDays, formatCompact, startOfWeek } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import type { QuickPick } from '@/lib/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useSafeToSpend } from '@/hooks/useSafeToSpend';
import { useTransactions } from '@/hooks/useTransactions';
import { AmountKeypad } from '@/components/add/AmountKeypad';
import { CategoryPicker } from '@/components/add/CategoryPicker';
import { QuickPicks } from '@/components/add/QuickPicks';
import { UpgradeBanner } from '@/components/add/UpgradeBanner';
import { Button } from '@/components/ui/Button';
import { CelebrationOverlay } from '@/components/ui/CelebrationOverlay';
import { Field } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

/** Post-log confirmation: a green check that pops in, then auto-dismisses. */
function LoggedOverlay({ warning }: { warning: string | null }) {
  const pop = useSharedValue(0);

  useEffect(() => {
    pop.value = withSpring(1, { damping: 12, stiffness: 260 });
  }, [pop]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 0.4 + pop.value * 0.6 }],
    opacity: Math.min(1, pop.value * 2),
  }));

  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="fade">
      <View style={styles.loggedRoot}>
        <Animated.View style={[styles.loggedCheck, style]}>
          <IconCheck size={44} color={colors.ink} strokeWidth={2.5} />
        </Animated.View>
        {warning && (
          <Txt size={15} c={colors.warn} center lineHeight={22} style={{ maxWidth: 300 }}>
            {warning}
          </Txt>
        )}
      </View>
    </Modal>
  );
}

export default function Add() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    haptics.tap();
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

    haptics.success();

    if (isFirst) {
      setFirstEver(true);
      return; // CelebrationOverlay handles navigation on dismiss
    }

    setWarning(warn);
    setShowCheck(true);
    setTimeout(() => router.back(), warn ? 1900 : 850);
  };

  const onLogPress = () => {
    if (!canLog) return;
    if (wouldExceed) {
      haptics.warn();
      setConfirmOpen(true); // warn before spending past today's number
      return;
    }
    void log();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      {/* Modal header */}
      <View
        style={{
          paddingTop: insets.top > 0 ? insets.top + 4 : 16,
          paddingHorizontal: screenX,
          paddingBottom: 4,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Txt size={22} w="bold" letterSpacing={-0.4}>
          Add
        </Txt>
        <Tap
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: withAlpha(colors.white, 0.08),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconX size={18} color={colors.muted} strokeWidth={2.2} />
        </Tap>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: screenX,
          paddingBottom: Math.max(insets.bottom, 16) + 16,
          gap: 22,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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
          <Txt size={13} c={colors.faint} center>
            Add a category in Settings to start logging.
          </Txt>
        )}

        {categoryId && (
          <Field
            placeholder="Add a note (optional)"
            value={note}
            onChangeText={setNote}
            returnKeyType="done"
          />
        )}

        <QuickPicks picks={quickPicks} onPick={onPick} />

        <Button title="Log it" onPress={onLogPress} disabled={!canLog} loading={logging} />

        {plan === 'free' && <UpgradeBanner />}
      </ScrollView>

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Heads up">
        <Txt size={15} c={colors.muted} lineHeight={23}>
          {remaining !== null && remaining < 0.005
            ? `You've already hit today's safe-to-spend. Logging ${formatCompact(amount)} puts you ${formatCompact(amount)} over for today.`
            : `${formatCompact(amount)} is ${formatCompact(overBy)} more than the ${formatCompact(remaining ?? 0)} that's safe to spend today.`}{' '}
          No stress — you can still log it, and your number resets at midnight.
        </Txt>
        <View style={{ marginTop: 20, gap: 8 }}>
          <Button
            title="Log it anyway"
            onPress={() => {
              setConfirmOpen(false);
              void log();
            }}
          />
          <Button
            title="Not now"
            variant="ghost"
            padV={10}
            onPress={() => setConfirmOpen(false)}
          />
        </View>
      </Sheet>

      {showCheck && <LoggedOverlay warning={warning} />}

      {firstEver && (
        <CelebrationOverlay
          emoji="🎉"
          heading="First one logged!"
          subheading="That's the whole habit. The more you log, the clearer your number gets."
          onDismiss={() => router.back()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loggedRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 32,
    backgroundColor: withAlpha(colors.ink, 0.92),
  },
  loggedCheck: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
