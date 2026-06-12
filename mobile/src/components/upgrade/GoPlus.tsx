import { useState } from 'react';
import { View } from 'react-native';
import { IconCheck } from '@tabler/icons-react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { startCheckout, stripeConfigured } from '@/lib/stripe';
import type { BillingInterval } from '@/lib/stripe';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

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
   * Runs before opening Stripe Checkout — used during onboarding to persist
   * the user's setup first, so returning from Stripe lands them in the app.
   */
  onBeforeCheckout?: () => Promise<void>;
}

/** The "Go Plus" upgrade offering, shared by the Upgrade screen and onboarding. */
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
      setNotice(
        "Plus features are coming soon — we're putting the finishing touches on them. ✨",
      );
      return;
    }

    setLoading(true);
    try {
      if (onBeforeCheckout) await onBeforeCheckout();
      await startCheckout(interval);
      setLoading(false);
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
    <View>
      <Txt size={30} w="bold" center>
        Go Plus
      </Txt>
      <Txt size={15} c={colors.muted} center style={{ marginTop: 8 }}>
        Everything in free, plus the tools that do the work for you.
      </Txt>

      <View style={{ marginTop: 28, flexDirection: 'row', gap: 12 }}>
        <View
          style={{
            flex: 1,
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: colors.hairline,
            backgroundColor: colors.surface,
            padding: 16,
          }}
        >
          <Txt size={15} w="semibold">
            Free
          </Txt>
          {plan === 'free' && (
            <Txt size={13} c={colors.faint}>
              Current
            </Txt>
          )}
          <View style={{ marginTop: 12, gap: 8 }}>
            {FREE_FEATURES.map((f) => (
              <View key={f} style={{ flexDirection: 'row', gap: 6 }}>
                <View style={{ marginTop: 2 }}>
                  <IconCheck size={14} color={colors.faint} strokeWidth={2.2} />
                </View>
                <Txt size={13} c={colors.muted} lineHeight={17} style={{ flex: 1 }}>
                  {f}
                </Txt>
              </View>
            ))}
          </View>
        </View>

        <View
          style={{
            flex: 1,
            borderRadius: radii.lg,
            borderWidth: 2,
            borderColor: colors.accent,
            backgroundColor: colors.accentSoft,
            padding: 16,
          }}
        >
          <Txt size={15} w="semibold" c={colors.accent}>
            Plus
          </Txt>
          <View style={{ marginTop: 12, gap: 8 }}>
            {PLUS_FEATURES.map((f) => (
              <View key={f} style={{ flexDirection: 'row', gap: 6 }}>
                <View style={{ marginTop: 2 }}>
                  <IconCheck size={14} color={colors.accent} strokeWidth={2.2} />
                </View>
                <Txt size={13} lineHeight={17} style={{ flex: 1 }}>
                  {f}
                </Txt>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Pricing */}
      <View style={{ marginTop: 28, gap: 8 }}>
        <Tap
          onPress={() => setInterval('annual')}
          scaleTo={0.99}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: interval === 'annual' ? colors.accent : colors.hairline,
            backgroundColor: interval === 'annual' ? colors.accentSoft : 'transparent',
            padding: 16,
          }}
        >
          <View>
            <Txt size={15} w="semibold">
              Annual
            </Txt>
            <Txt size={13} c={colors.muted}>
              $2.50/month
            </Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt size={20} w="bold" tabular>
              $29.99
            </Txt>
            <Txt size={13} c={colors.faint}>
              /year
            </Txt>
          </View>
        </Tap>

        <Tap
          onPress={() => setInterval('monthly')}
          scaleTo={0.99}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: interval === 'monthly' ? colors.accent : colors.hairline,
            backgroundColor: interval === 'monthly' ? colors.accentSoft : 'transparent',
            padding: 16,
          }}
        >
          <Txt size={15} w="semibold">
            Monthly
          </Txt>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt size={18} w="bold" tabular>
              $4.99
            </Txt>
            <Txt size={13} c={colors.faint}>
              /month
            </Txt>
          </View>
        </Tap>
      </View>

      {error && (
        <View
          style={{
            marginTop: 16,
            backgroundColor: withAlpha(colors.danger, 0.1),
            borderRadius: radii.md,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Txt size={13} c={colors.danger}>
            {error}
          </Txt>
        </View>
      )}
      {notice && (
        <View
          style={{
            marginTop: 16,
            backgroundColor: colors.accentSoft,
            borderRadius: radii.md,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Txt size={13} c={colors.accent}>
            {notice}
          </Txt>
        </View>
      )}

      <View style={{ marginTop: 24 }}>
        <Button
          title={plan === 'plus' ? "You're on Plus" : 'Start 7-day free trial'}
          onPress={() => void onStart()}
          disabled={loading || plan === 'plus'}
          loading={loading}
        />
      </View>

      <Txt size={13} c={colors.faint} center style={{ marginTop: 12 }}>
        Cancel anytime. No charge for 7 days.
      </Txt>
    </View>
  );
}
