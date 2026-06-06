/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_STRIPE_PUBLISHABLE_KEY: string;
  readonly VITE_STRIPE_PRICE_ID_MONTHLY: string;
  readonly VITE_STRIPE_PRICE_ID_ANNUAL: string;
  readonly VITE_APP_URL: string;
  /** Optional Stripe-hosted customer portal login URL (Settings → Manage). */
  readonly VITE_STRIPE_PORTAL_URL?: string;
  /** VAPID public key for Web Push (background reminders). */
  readonly VITE_VAPID_PUBLIC_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
