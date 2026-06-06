// Client-side notification preferences + permission helpers.
// Actual scheduled delivery (9pm streak reminder, Sunday digest) runs
// server-side — see README "Notifications & scheduled jobs".

export interface NotificationPrefs {
  dailyReminder: boolean;
  reminderTime: string; // "HH:MM"
  weeklyDigest: boolean;
}

const STORAGE_KEY = 'stackd:notifications';

const DEFAULTS: NotificationPrefs = {
  dailyReminder: false,
  reminderTime: '20:00',
  weeklyDigest: false,
};

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    // ignore malformed storage
  }
  return DEFAULTS;
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // storage unavailable (private mode) — non-fatal
  }
}

/** Ask the browser for notification permission. Returns true if granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

/** Copy for the streak-protection push (sent server-side at 9pm). */
export function streakReminderMessage(streak: number): string {
  return `Your ${streak}-day streak ends at midnight — 30 seconds is all it takes 🔥`;
}

/**
 * Show the daily check-in notification now. Uses the service worker
 * registration when available (so it persists in the OS tray and the SW's
 * notificationclick handler can open the app), falling back to a foreground
 * Notification in dev where no SW is registered. No-ops without permission.
 */
export async function showCheckInNotification(): Promise<void> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }

  const title = 'Time for your check-in 🔥';
  const options: NotificationOptions = {
    body: 'How are you feeling about your spending today? It takes 30 seconds.',
    icon: '/icons/icon-192.svg',
    badge: '/icons/icon-192.svg',
    tag: 'stackd-checkin',
    data: { url: '/home' },
  };

  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
  } catch {
    // fall back to a foreground notification below
  }

  try {
    new Notification(title, options);
  } catch {
    // notifications unavailable — non-fatal
  }
}
