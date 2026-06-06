import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStreakStore } from '../store/useStreakStore';
import { hasCheckedInToday } from '../lib/calculations';
import { dayKey } from '../lib/format';
import {
  loadNotificationPrefs,
  showCheckInNotification,
} from '../lib/notifications';

const LAST_REMINDER_KEY = 'stackd:lastReminder';

/**
 * Fires the daily check-in reminder at the user's chosen time while the app is
 * running (foreground, a backgrounded tab, or an installed PWA in the
 * background). Guards: reminder enabled, notification permission granted, not
 * already checked in today, at most once per day, and only when the app isn't
 * currently in view (the in-app prompt covers that case).
 *
 * Note: this can't fire when the app/browser is fully closed — that requires
 * server-side Web Push (see README "Notifications & scheduled jobs").
 */
export function useCheckInReminder(): void {
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    if (!userId || typeof window === 'undefined') return;

    const maybeRemind = () => {
      const prefs = loadNotificationPrefs();
      if (!prefs.dailyReminder) return;
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
        return;
      }
      // They're already in the app — the full-screen check-in handles it.
      if (document.visibilityState === 'visible') return;

      const now = new Date();
      // Read the latest check-ins straight from the store at fire time.
      if (hasCheckedInToday(useStreakStore.getState().checkIns, now)) return;

      const [hStr, mStr] = prefs.reminderTime.split(':');
      const hours = Number(hStr);
      const minutes = Number(mStr);
      if (Number.isNaN(hours) || Number.isNaN(minutes)) return;

      const due = new Date(now);
      due.setHours(hours, minutes, 0, 0);
      if (now < due) return;

      const today = dayKey(now);
      if (localStorage.getItem(LAST_REMINDER_KEY) === today) return;
      localStorage.setItem(LAST_REMINDER_KEY, today);

      void showCheckInNotification();
    };

    const interval = window.setInterval(maybeRemind, 60_000);
    // Check the moment the tab is backgrounded, too.
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') maybeRemind();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [userId]);
}
