import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { currentStreak } from '../lib/calculations';
import type { CheckIn, Mood } from '../lib/types';

interface StreakState {
  checkIns: CheckIn[];
  loaded: boolean;
  loadCheckIns: (userId: string) => Promise<void>;
  /** Record today's check-in (if not already done) and return the new streak. */
  checkIn: (userId: string, mood: Mood) => Promise<number>;
  clear: () => void;
}

export const useStreakStore = create<StreakState>((set, get) => ({
  checkIns: [],
  loaded: false,

  loadCheckIns: async (userId) => {
    const { data, error } = await supabase
      .from('check_ins')
      .select('*')
      .eq('user_id', userId)
      .order('checked_in_at', { ascending: false });
    if (error) {
      console.error('[streak] failed to load check-ins', error);
      return;
    }
    set({ checkIns: (data as CheckIn[] | null) ?? [], loaded: true });
  },

  checkIn: async (userId, mood) => {
    const now = new Date();
    const existing = get().checkIns;

    // Streak the new check-in will produce (currentStreak already accounts for
    // a check-in landing today).
    const tentative: CheckIn = {
      id: 'pending',
      user_id: userId,
      checked_in_at: now.toISOString(),
      streak_count: 0,
      mood,
    };
    const newStreak = currentStreak([tentative, ...existing], now);

    const { data, error } = await supabase
      .from('check_ins')
      .insert({
        user_id: userId,
        checked_in_at: now.toISOString(),
        streak_count: newStreak,
        mood,
      })
      .select('*')
      .single();
    if (error) throw error;

    set({ checkIns: [data as CheckIn, ...existing] });
    return newStreak;
  },

  clear: () => set({ checkIns: [], loaded: false }),
}));
