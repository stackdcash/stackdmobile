import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Lightweight client-side UI/calc preferences, persisted to AsyncStorage.

const ROLLOVER_KEY = 'stackd:rollover';
const ROLLOVER_NOTICE_KEY = 'stackd:rolloverNoticeDismissed';

interface PrefsState {
  /** Whether unspent money rolls over to the next day (defaults on). */
  rolloverEnabled: boolean;
  /** The one-time "rollover is on" note on Home. */
  rolloverNoticeDismissed: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setRollover: (on: boolean) => void;
  dismissRolloverNotice: () => void;
}

export const usePrefsStore = create<PrefsState>((set) => ({
  rolloverEnabled: true,
  rolloverNoticeDismissed: false,
  hydrated: false,

  hydrate: async () => {
    try {
      const [rollover, dismissed] = await Promise.all([
        AsyncStorage.getItem(ROLLOVER_KEY),
        AsyncStorage.getItem(ROLLOVER_NOTICE_KEY),
      ]);
      set({
        rolloverEnabled: rollover === null ? true : rollover === 'true',
        rolloverNoticeDismissed: dismissed === 'true',
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setRollover: (on) => {
    AsyncStorage.setItem(ROLLOVER_KEY, String(on)).catch(() => {});
    set({ rolloverEnabled: on });
  },

  dismissRolloverNotice: () => {
    AsyncStorage.setItem(ROLLOVER_NOTICE_KEY, 'true').catch(() => {});
    set({ rolloverNoticeDismissed: true });
  },
}));
