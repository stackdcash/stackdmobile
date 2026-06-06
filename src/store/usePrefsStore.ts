import { create } from 'zustand';

// Lightweight client-side UI/calc preferences, persisted to localStorage.

const ROLLOVER_KEY = 'stackd:rollover';

function loadRollover(): boolean {
  try {
    const value = localStorage.getItem(ROLLOVER_KEY);
    return value === null ? true : value === 'true'; // defaults on
  } catch {
    return true;
  }
}

interface PrefsState {
  /** Whether unspent money rolls over to the next day. */
  rolloverEnabled: boolean;
  setRollover: (on: boolean) => void;
}

export const usePrefsStore = create<PrefsState>((set) => ({
  rolloverEnabled: loadRollover(),
  setRollover: (on) => {
    try {
      localStorage.setItem(ROLLOVER_KEY, String(on));
    } catch {
      // storage unavailable — non-fatal
    }
    set({ rolloverEnabled: on });
  },
}));
