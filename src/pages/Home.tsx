import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TopBar } from '../components/layout/TopBar';
import { SafeToSpendCard } from '../components/home/SafeToSpendCard';
import { StatRow } from '../components/home/StatRow';
import { StreakCard } from '../components/home/StreakCard';
import { CategoryList } from '../components/home/CategoryList';
import { RecentTransactions } from '../components/home/RecentTransactions';
import { StudentLoanCard } from '../components/goals/StudentLoanCard';
import { CheckInPrompt } from '../components/home/CheckInPrompt';
import { CelebrationOverlay } from '../components/shared/CelebrationOverlay';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { useSafeToSpend } from '../hooks/useSafeToSpend';
import { useStreak } from '../hooks/useStreak';
import { useTransactions } from '../hooks/useTransactions';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { useStreakStore } from '../store/useStreakStore';
import { usePrefsStore } from '../store/usePrefsStore';
import {
  budgetAlerts,
  studentLoanMonthly,
  weeklySpendByCategory,
} from '../lib/calculations';
import { addDays, startOfWeek } from '../lib/format';
import { AlertBanner } from '../components/shared/AlertBanner';
import type { Mood } from '../lib/types';

interface Celebration {
  emoji: string;
  heading: string;
  subheading: string;
}

export function Home() {
  const firstName = useAuthStore((s) => s.user?.first_name);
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

  const rolloverEnabled = usePrefsStore((s) => s.rolloverEnabled);
  const [rolloverNoticeDismissed, setRolloverNoticeDismissed] = useState(() => {
    try {
      return localStorage.getItem('stackd:rolloverNoticeDismissed') === 'true';
    } catch {
      return false;
    }
  });
  const dismissRolloverNote = () => {
    try {
      localStorage.setItem('stackd:rolloverNoticeDismissed', 'true');
    } catch {
      // ignore
    }
    setRolloverNoticeDismissed(true);
  };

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
        studentLoanMonthly(
          budget?.student_loan_total ?? 0,
          budget?.university_years ?? 0,
        ),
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
        subheading: "A full month straight. This is just who you are now.",
      });
    }
  };

  if (!budgetLoaded || !streakLoaded) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoadingSpinner size={32} />
      </div>
    );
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

      <div className="mx-auto w-full max-w-5xl">
        <TopBar showLogo title={`Hi, ${firstName ?? 'there'}`} />

        <div className="px-5 pb-6 pt-1">
          {(dangerAlerts.length > 0 || atLimit) && (
            <div className="mb-5 space-y-2">
              {dangerAlerts.map((alert, i) => (
                <AlertBanner key={i} level={alert.level}>
                  {alert.message}
                </AlertBanner>
              ))}
              {atLimit && (
                <AlertBanner level="warn">
                  You've hit today's limit — tomorrow resets at midnight.
                </AlertBanner>
              )}
            </div>
          )}
          <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
            <div className="space-y-5">
              {safeToSpend ? (
                <SafeToSpendCard
                  amount={safeToSpend.amount}
                  resetDay={safeToSpend.resetDay}
                  dailyAverage={safeToSpend.dailyAverage}
                  percentUsed={safeToSpend.percentUsed}
                  overToday={safeToSpend.overToday}
                />
              ) : (
                <Link
                  to="/settings"
                  className="block rounded-3xl border border-hairline bg-surface p-6 text-center text-[15px] text-muted"
                >
                  Add your income to see your safe-to-spend number →
                </Link>
              )}

              {rolloverEnabled && !rolloverNoticeDismissed && safeToSpend && (
                <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-surface px-3.5 py-2.5 text-[13px] text-muted">
                  <span className="shrink-0 text-base">🔁</span>
                  <span className="flex-1">
                    Unspent money rolls over to tomorrow.{' '}
                    <Link to="/settings" className="font-medium text-accent">
                      Turn it off
                    </Link>
                  </span>
                  <button
                    type="button"
                    aria-label="Dismiss"
                    onClick={dismissRolloverNote}
                    className="shrink-0 text-lg leading-none text-faint"
                  >
                    ×
                  </button>
                </div>
              )}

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
            </div>

            <div className="space-y-5">
              <StudentLoanCard budget={budget} />

              <CategoryList items={weeklyItems} />

              <RecentTransactions
                transactions={recent}
                categoryById={categoryById}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
