// Client-side Stripe helpers. The secret key never touches the browser — all
// privileged work happens in the create-checkout-session edge function.

import { loadStripe } from '@stripe/stripe-js';
import type { Stripe } from '@stripe/stripe-js';
import { supabase } from './supabase';

export type BillingInterval = 'monthly' | 'annual';

/** True only when real Stripe keys + price IDs are set (not placeholders). */
export function stripeConfigured(): boolean {
  const ok = (v: string | undefined) =>
    Boolean(v) && !(v as string).includes('replace_me');
  return (
    ok(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) &&
    ok(import.meta.env.VITE_STRIPE_PRICE_ID_MONTHLY) &&
    ok(import.meta.env.VITE_STRIPE_PRICE_ID_ANNUAL)
  );
}

let stripePromise: Promise<Stripe | null> | null = null;

/** Lazily load Stripe.js (cached after first call). */
export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
  }
  return stripePromise;
}

export function priceIdFor(interval: BillingInterval): string {
  return interval === 'annual'
    ? import.meta.env.VITE_STRIPE_PRICE_ID_ANNUAL
    : import.meta.env.VITE_STRIPE_PRICE_ID_MONTHLY;
}

/**
 * Kick off Stripe Checkout for the selected plan. Calls the
 * create-checkout-session edge function (which verifies the JWT, creates the
 * customer + session), then redirects the browser to Stripe's hosted page.
 */
export async function startCheckout(interval: BillingInterval): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('You need to be signed in to upgrade.');
  }

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        priceId: priceIdFor(interval),
        userId: session.user.id,
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || 'Could not start checkout.');
  }

  const { url } = (await response.json()) as { url: string };
  if (!url) throw new Error('Checkout session did not return a URL.');
  window.location.href = url;
}

/** Stripe-hosted customer portal URL, if configured (Settings → Manage). */
export function billingPortalUrl(): string | null {
  return import.meta.env.VITE_STRIPE_PORTAL_URL ?? null;
}
