// Stripe upgrade flow for native: the same create-checkout-session edge
// function the web app uses, but the hosted checkout page opens in an
// in-app browser instead of a redirect.

import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

export type BillingInterval = 'monthly' | 'annual';

const PRICE_MONTHLY = process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_MONTHLY;
const PRICE_ANNUAL = process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_ANNUAL;

/** True only when real price IDs are configured (not placeholders). */
export function stripeConfigured(): boolean {
  const ok = (v: string | undefined) => Boolean(v) && !(v as string).includes('replace_me');
  return ok(PRICE_MONTHLY) && ok(PRICE_ANNUAL);
}

export function priceIdFor(interval: BillingInterval): string {
  return (interval === 'annual' ? PRICE_ANNUAL : PRICE_MONTHLY) ?? '';
}

/**
 * Create a checkout session via the edge function (verifies the JWT, creates
 * the customer + session) and open Stripe's hosted page in the browser. The
 * stripe-webhook function flips the user's plan to 'plus' on completion.
 */
export async function startCheckout(interval: BillingInterval): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('You need to be signed in to upgrade.');
  }

  const response = await fetch(
    `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-checkout-session`,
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
  await WebBrowser.openBrowserAsync(url);
}

/** Stripe-hosted customer portal URL, if configured (Settings → Manage). */
export function billingPortalUrl(): string | null {
  return process.env.EXPO_PUBLIC_STRIPE_PORTAL_URL || null;
}
