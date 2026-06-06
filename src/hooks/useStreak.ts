import { useCallback, useMemo } from 'react';
import { useStreakStore } from '../store/useStreakStore';
import { useAuthStore } from '../store/useAuthStore';
import { currentStreak, hasCheckedInToday } from '../lib/calculations';
import { addDays, dayKey, startOfWeek } from '../lib/format';
import type { CheckIn, Mood } from '../lib/types';

/** Booleans for Mon–Sun of the current week: did a check-in land that day? */
function computeWeekDays(checkIns: CheckIn[], now: Date): boolean[] {
  const start = startOfWeek(now);
  const days = new Set(checkIns.map((c) => dayKey(new Date(c.checked_in_at))));
  return Array.from({ length: 7 }, (_, i) => days.has(dayKey(addDays(start, i))));
}

export function useStreak() {
  const checkIns = useStreakStore((s) => s.checkIns);
  const doCheckIn = useStreakStore((s) => s.checkIn);
  const user = useAuthStore((s) => s.user);

  const streakCount = useMemo(() => currentStreak(checkIns), [checkIns]);
  const checkedInToday = useMemo(
    () => hasCheckedInToday(checkIns),
    [checkIns],
  );
  const weekDays = useMemo(
    () => computeWeekDays(checkIns, new Date()),
    [checkIns],
  );

  const checkIn = useCallback(
    (mood: Mood) => {
      if (!user) return Promise.resolve(0);
      return doCheckIn(user.id, mood);
    },
    [user, doCheckIn],
  );

  return { streakCount, checkedInToday, weekDays, checkIn };
}
