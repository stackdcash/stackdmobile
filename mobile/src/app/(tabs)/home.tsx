import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { IconX } from '@tabler/icons-react-native';
import { colors } from '@/lib/theme';
import { budgetAlerts, weeklySpendByCategory } from '@/lib/calculations';
import { addDays, startOfWeek } from '@/lib/format';
import type { Mood } from '@/lib/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useStreakStore } from '@/store/useStreakStore';
import { usePrefsStore } from '@/store/usePrefsStore';
import { useSafeToSpend } from '@/hooks/useSafeToSpend';
import { useStreak } from '@/hooks/useStreak';
import { useTransactions } from '@/hooks/useTransactions';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { FullScreenLoader } from '@/components/ui/Spinner';
import { CelebrationOverlay } from '@/components/ui/CelebrationOverlay';
import { SafeToSpendCard } from '@/components/home/SafeToSpendCard';
import { MealSwipeCard } from '@/components/home/MealSwipeCard';
import { StatRow } from '@/components/home/StatRow';
import { StreakCard } from '@/components/home/StreakCard';
import { CategoryList } from '@/components/home/CategoryList';
import { RecentTransactions } from '@/components/home/RecentTransactions';
import { CheckInPrompt } from '@/components/home/CheckInPrompt';

interface Celebration {
  emoji: string;
  heading: string;
  subheading: string;
}

export default function Home() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const transactions = useBudgetStore((s) => s.transactions);
  const categories = useBudgetStore((s) => s.categories);
  const goals = useBudgetStore((s) => s.goals);
  const budget = useBudgetStore((s) => s.budget);
  const fixedExpenses = useBudgetStore((s) => s.fixedExpenses);
  const budgetLoaded = useBudgetStore((s) => s.loaded);
  const streakLoaded = useStreakStore((s) => s.loaded);

  const safeToSpend = useSafeToSpend();
  const { streakCount, weekDays, checkedInToday, checkIn } = useStreak();
  const { recent, categoryById } = useTransactions();

  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const rolloverEnabled = usePrefsStore((s) => s.rolloverEnabled);
  const rolloverNoticeDismissed = usePrefsStore((s) => s.rolloverNoticeDismissed);
  const dismissRolloverNote = usePrefsStore((s) => s.dismissRolloverNotice);

  const { weeklyItems, spentThisWeek, spentLastWeek } = useMemo(() => {
    const weekStart = startOfWeek(new Date());
    const items = weeklySpendByCategory(transactions, categories, weekStart);
    const sumBetween = (a: Date, b: Date) =>
      transactions
        .filter((t) => {
          if (t.source === 'goal') return false; // savings isn't spending
          const d = new Date(t.logged_at);
          return d >= a && d < b;
        })
        .reduce((sum, t) => sum + t.amount, 0);
    return {
      weeklyItems: items.slice(0, 5),
      spentThisWeek: sumBetween(weekStart, addDays(weekStart, 7)),
      spentLastWeek: sumBetween(addDays(weekStart, -7), weekStart),
    };
  }, [transactions, categories]);

  // Surface only the critical "expenses exceed your paycheck" dangers on Home;
  // the softer breakdown warnings live on the Trends paycheck card.
  const dangerAlerts = useMemo(
    () =>
      budgetAlerts(
        budget?.monthly_income ?? 0,
        fixedExpenses,
        budget?.monthly_savings ?? 0,
        budget?.student_loan_monthly ?? 0,
      ).filter((a) => a.level === 'danger'),
    [budget, fixedExpenses],
  );

  // Spent the whole daily allowance (headline reads $0). Don't stack it on top
  // of a structural income-danger banner, which already explains the $0.
  const atLimit =
    dangerAlerts.length === 0 &&
    safeToSpend !== null &&
    safeToSpend.amount < 0.005;

  const activeGoal = goals.find((g) => !g.completed) ?? goals[0] ?? null;
  const goalPercent = activeGoal
    ? Math.min(
        100,
        Math.round((activeGoal.current_amount / activeGoal.target_amount) * 100),
      )
    : null;

  const onCheckIn = async (mood: Mood) => {
    const newStreak = await checkIn(mood);
    if (newStreak === 7) {
      setCelebration({
        emoji: '🔥',
        heading: 'One full week!',
        subheading: "Seven days of showing up — that's a real habit forming.",
      });
    } else if (newStreak === 30) {
      setCelebration({
        emoji: '🏆',
        heading: '30-day streak!',
        subheading: 'A full month straight. This is just who you are now.',
      });
    }
  };

  const onRefresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    try {
      await Promise.all([
        useBudgetStore.getState().loadAll(userId),
        useStreakStore.getState().loadCheckIns(userId),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [userId]);

  if (!budgetLoaded || !streakLoaded) {
    return <FullScreenLoader />;
  }

  return (
    <>
      {!checkedInToday && <CheckInPrompt onComplete={onCheckIn} />}

      {celebration && (
        <CelebrationOverlay
          emoji={celebration.emoji}
          heading={celebration.heading}
          subheading={celebration.subheading}
          onDismiss={() => setCelebration(null)}
        />
      )}

      <Screen logo tabs refreshing={refreshing} onRefresh={() => void onRefresh()}>
        {(dangerAlerts.length > 0 || atLimit) && (
          <View style={{ gap: 8, marginBottom: 20 }}>
            {dangerAlerts.map((alert, i) => (
              <AlertBanner key={i} level={alert.level}>
                {alert.message}
              </AlertBanner>
            ))}
            {atLimit && (
              <AlertBanner level="warn">
                You’ve hit today’s limit — tomorrow resets at midnight.
              </AlertBanner>
            )}
          </View>
        )}

        <View style={{ gap: 20 }}>
          {safeToSpend ? (
            <SafeToSpendCard
              amount={safeToSpend.amount}
              resetDay={safeToSpend.resetDay}
              dailyAverage={safeToSpend.dailyAverage}
              percentUsed={safeToSpend.percentUsed}
              overToday={safeToSpend.overToday}
            />
          ) : (
            <Tap onPress={() => router.push('/settings')} scaleTo={0.98}>
              <Card style={{ alignItems: 'center' }} pad={24}>
                <Txt size={15} c={colors.muted} center>
                  Add your income to see your safe-to-spend number →
                </Txt>
              </Card>
            </Tap>
          )}

          {rolloverEnabled && !rolloverNoticeDismissed && safeToSpend && (
            <Card
              pad={0}
              radius={16}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Txt size={16}>🔁</Txt>
              <Txt size={13} c={colors.muted} style={{ flex: 1 }} lineHeight={18}>
                Unspent money rolls over to tomorrow.{' '}
                <Txt
                  size={13}
                  w="medium"
                  c={colors.accent}
                  onPress={() => router.push('/settings')}
                >
                  Turn it off
                </Txt>
              </Txt>
              <Tap
                accessibilityLabel="Dismiss"
                onPress={dismissRolloverNote}
                hitSlop={8}
              >
                <IconX size={16} color={colors.faint} strokeWidth={2} />
              </Tap>
            </Card>
          )}

          <MealSwipeCard />

          <StatRow
            spentThisWeek={spentThisWeek}
            spentLastWeek={spentLastWeek}
            goalName={activeGoal?.name ?? null}
            goalPercent={goalPercent}
          />

          <StreakCard
            streakCount={streakCount}
            weekDays={weekDays}
            checkedInToday={checkedInToday}
          />

          <CategoryList items={weeklyItems} />

          <RecentTransactions transactions={recent} categoryById={categoryById} />
        </View>
      </Screen>
    </>
  );
}
