// Local notification handling for the daily check-in reminder. Unlike the web
// app (which needed Web Push + a server cron), a scheduled local notification
// fires reliably on device even with the app fully closed.

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const PREFS_KEY = 'stackd:notificationPrefs';
const DAILY_REMINDER_ID = 'stackd-daily-check-in';
const ANDROID_CHANNEL_ID = 'reminders';

export interface NotificationPrefs {
  dailyReminder: boolean;
  /** 'HH:MM' 24-hour local time. */
  reminderTime: string;
  weeklyDigest: boolean;
}

export const DEFAULT_PREFS: NotificationPrefs = {
  dailyReminder: false,
  reminderTime: '20:00',
  weeklyDigest: false,
};

// Show reminders as banners while the app is foregrounded too — a silent
// check-in nudge is the whole point.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function loadNotificationPrefs(): Promise<NotificationPrefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function saveNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // storage unavailable — non-fatal
  }
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Daily reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: '#22C55E',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await ensureAndroidChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

function parseTime(time: string): { hour: number; minute: number } {
  const [h, m] = time.split(':').map(Number);
  return {
    hour: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 20,
    minute: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0,
  };
}

const REMINDER_TITLE = 'Daily check-in 🔥';
const REMINDER_BODY =
  "How's your spending feeling today? Ten seconds keeps your streak alive.";

/** (Re)schedule the repeating daily check-in reminder at the given time. */
export async function scheduleDailyReminder(time: string): Promise<void> {
  await cancelDailyReminder();
  await ensureAndroidChannel();
  const { hour, minute } = parseTime(time);
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: { title: REMINDER_TITLE, body: REMINDER_BODY },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
  } catch {
    // nothing scheduled — fine
  }
}

/** Fire the reminder a few seconds from now so the user can preview it. */
export async function sendTestNotification(): Promise<void> {
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: REMINDER_TITLE, body: REMINDER_BODY },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
    },
  });
}
