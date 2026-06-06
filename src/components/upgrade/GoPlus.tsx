import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { startCheckout, stripeConfigured } from '../../lib/stripe';
import type { BillingInterval } from '../../lib/stripe';
import { useAuthStore } from '../../store/useAuthStore';

const FREE_FEATURES = [
  'Unlimited expense logging',
  'Daily safe-to-spend number',
  'Check-in streaks',
  'Unlimited categories & goals',
  'Trends & spending personality',
  'Spending calendar',
];

const PLUS_FEATURES = [
  'Everything in Free',
  'Automatic bank sync',
  'Accountability buddy',
  'Financial aid semester planner',
];

interface GoPlusProps {
  /**
   * Runs before redirecting to Stripe Checkout — used during onboarding to
   * persist the user's setup and mark onboarding complete first, so returning
   * from Stripe lands them in the app rather than back in onboarding.
   */
  onBeforeCheckout?: () => Promise<void>;
}

/** The "Go Plus" upgrade offering, shared by the Upgrade page and onboarding. */
export function GoPlus({ onBeforeCheckout }: GoPlusProps) {
  const plan = useAuthStore((s) => s.user?.plan ?? 'free');
  const [interval, setInterval] = useState<BillingInterval>('annual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onStart = async () => {
    setError(null);
    setNotice(null);

    // Plus isn't live yet — show a placeholder until Stripe is configured.
    if (!stripeConfigured()) {
      setNotice("Plus features are coming soon — we're putting the finishing touches on them. ✨");
      return;
    }

    setLoading(true);
    try {
      if (onBeforeCheckout) await onBeforeCheckout();
      await startCheckout(interval);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start checkout. Check your Stripe configuration.',
      );
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-center text-3xl font-bold text-white">Go Plus</h1>
      <p className="mt-2 text-center text-[15px] text-muted">
        Everything in free, plus the tools that do the work for you.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-hairline bg-surface p-4">
          <p className="text-[15px] font-semibold text-white">Free</p>
          {plan === 'free' && (
            <p className="mb-2 text-[13px] text-faint">Current</p>
          )}
          <ul className="mt-3 space-y-2">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-1.5 text-[13px] text-muted">
                <IconCheck size={15} className="mt-0.5 shrink-0 text-faint" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border-2 border-accent bg-accent-soft p-4">
          <p className="text-[15px] font-semibold text-accent">Plus</p>
          <ul className="mt-3 space-y-2">
            {PLUS_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-1.5 text-[13px] text-white">
                <IconCheck size={15} className="mt-0.5 shrink-0 text-accent" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Pricing */}
      <div className="mt-7 space-y-2">
        <button
          type="button"
          onClick={() => setInterval('annual')}
          className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
            interval === 'annual'
              ? 'border-accent bg-accent-soft'
              : 'border-hairline'
          }`}
        >
          <span>
            <span className="block text-[15px] font-semibold text-white">
              Annual
            </span>
            <span className="block text-[13px] text-muted">$2.50/month</span>
          </span>
          <span className="text-right">
            <span className="block text-xl font-bold text-white">$29.99</span>
            <span className="block text-[13px] text-faint">/year</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setInterval('monthly')}
          className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
            interval === 'monthly'
              ? 'border-accent bg-accent-soft'
              : 'border-hairline'
          }`}
        >
          <span className="text-[15px] font-semibold text-white">Monthly</span>
          <span className="text-right">
            <span className="block text-lg font-bold text-white">$4.99</span>
            <span className="block text-[13px] text-faint">/month</span>
          </span>
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2 text-[13px] text-accent">
          {notice}
        </p>
      )}

      <button
        type="button"
        onClick={onStart}
        disabled={loading || plan === 'plus'}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-60"
      >
        {loading && <LoadingSpinner size={16} />}
        {plan === 'plus' ? "You're on Plus" : 'Start 7-day free trial'}
      </button>

      <p className="mt-3 text-center text-[13px] text-faint">
        Cancel anytime. No charge for 7 days.
      </p>
    </div>
  );
}
