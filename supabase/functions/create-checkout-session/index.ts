// Supabase Edge Function: create-checkout-session
//
// Verifies the caller's JWT, finds or creates their Stripe customer, and
// returns a Stripe Checkout Session URL for a 7-day-trial subscription.
//
// Deploy:  supabase functions deploy create-checkout-session
// Secrets: STRIPE_SECRET_KEY, APP_URL (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
//          are injected automatically in deployed functions).

import Stripe from 'https://esm.sh/stripe@16.12.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { corsHeaders } from '../_shared/cors.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    if (!token) return json({ error: 'Missing Authorization header' }, 401);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const {
      data: { user },
      error: userError,
    } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: 'Unauthorized' }, 401);

    const { priceId, userId } = await req.json();
    if (!priceId) return json({ error: 'Missing priceId' }, 400);
    if (userId && userId !== user.id) {
      return json({ error: 'User mismatch' }, 403);
    }

    // Find or create the Stripe customer for this user.
    const { data: profile } = await admin
      .from('users')
      .select('stripe_customer_id, email')
      .eq('id', user.id)
      .maybeSingle();

    let customerId: string | null = profile?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? profile?.email ?? undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await admin
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id);
    }

    const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: 7,
        metadata: { userId: user.id },
      },
      allow_promotion_codes: true,
      success_url: `${appUrl}/settings?upgraded=1`,
      cancel_url: `${appUrl}/upgrade`,
      metadata: { userId: user.id },
    });

    return json({ url: session.url }, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return json({ error: message }, 500);
  }
});
