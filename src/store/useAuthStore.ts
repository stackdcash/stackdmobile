import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { UserProfile } from '../lib/types';

interface AuthState {
  session: Session | null;
  user: UserProfile | null;
  /** True once the initial session check has finished (guards routing). */
  initialized: boolean;
  init: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    firstName: string,
  ) => Promise<{ needsConfirmation: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  /** Optimistically flip the local onboarding flag after completion. */
  markOnboardingComplete: () => void;
}

/**
 * Fetch the user's profile row, creating it on first sight (covers OAuth
 * sign-ups and any session where the public.users row doesn't exist yet).
 */
async function ensureProfile(
  id: string,
  email: string,
  firstName: string | null,
): Promise<UserProfile | null> {
  const { data: existing, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('[auth] failed to load profile', error);
    return null;
  }
  if (existing) return existing as UserProfile;

  const { data: created, error: insertError } = await supabase
    .from('users')
    .insert({ id, email, first_name: firstName })
    .select('*')
    .single();

  if (insertError) {
    console.error('[auth] failed to create profile', insertError);
    return null;
  }
  return created as UserProfile;
}

let listenerBound = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  initialized: false,

  init: async () => {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    set({ session });

    if (session) {
      const profile = await ensureProfile(
        session.user.id,
        session.user.email ?? '',
        (session.user.user_metadata.first_name as string | undefined) ?? null,
      );
      set({ user: profile });
    }
    set({ initialized: true });

    if (!listenerBound) {
      listenerBound = true;
      supabase.auth.onAuthStateChange((_event, newSession) => {
        set({ session: newSession });
        if (!newSession) {
          set({ user: null });
          return;
        }
        // Defer Supabase calls out of the auth callback to avoid the auth lock.
        setTimeout(() => {
          void ensureProfile(
            newSession.user.id,
            newSession.user.email ?? '',
            (newSession.user.user_metadata.first_name as string | undefined) ??
              null,
          ).then((profile) => {
            if (profile) set({ user: profile });
          });
        }, 0);
      });
    }
  },

  signInWithPassword: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  },

  signUp: async (email, password, firstName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { first_name: firstName } },
    });
    if (error) throw error;
    // If email confirmation is enabled there is no session yet.
    return { needsConfirmation: data.session === null };
  },

  signInWithGoogle: async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/home` },
    });
    if (error) throw error;
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null });
  },

  refreshProfile: async () => {
    const { session } = get();
    if (!session) return;
    const profile = await ensureProfile(
      session.user.id,
      session.user.email ?? '',
      (session.user.user_metadata.first_name as string | undefined) ?? null,
    );
    if (profile) set({ user: profile });
  },

  markOnboardingComplete: () => {
    const { user } = get();
    if (user) set({ user: { ...user, onboarding_complete: true } });
  },
}));
