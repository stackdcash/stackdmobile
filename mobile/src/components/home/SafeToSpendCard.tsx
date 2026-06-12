import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii, withAlpha } from '@/lib/theme';
import { formatCurrency } from '@/lib/format';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Txt } from '@/components/ui/Txt';

interface SafeToSpendCardProps {
  amount: number;
  resetDay: string;
  dailyAverage: number;
  percentUsed: number;
  overToday?: boolean;
}

/** Count-up animation — eased via requestAnimationFrame, no library. */
function useCountUp(target: number, duration = 650): number {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const start = Date.now();
    cancelAnimationFrame(rafRef.current);

    const tick = () => {
      const progress = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(from + (target - from) * eased);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}

/** The headline card — the one number the whole app exists to show. */
export function SafeToSpendCard({
  amount,
  resetDay,
  dailyAverage,
  percentUsed,
  overToday = false,
}: SafeToSpendCardProps) {
  const animated = useCountUp(Math.max(0, amount));
  const atZero = amount < 0.005;

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[colors.surface2, '#111A14']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Txt size={12} w="semibold" c={colors.muted} letterSpacing={1.7}>
        SAFE TO SPEND TODAY
      </Txt>

      <Txt
        size={52}
        w="extrabold"
        c={atZero ? colors.warn : colors.accent}
        tabular
        letterSpacing={-1}
        style={{ marginTop: 10 }}
      >
        {formatCurrency(animated)}
      </Txt>

      {overToday ? (
        <Txt size={15} w="medium" c={colors.warn} style={{ marginTop: 8 }}>
          You’ve hit today’s limit — tomorrow resets at midnight.
        </Txt>
      ) : (
        <Txt size={13} c={colors.faint} style={{ marginTop: 8 }}>
          Resets {resetDay} · {formatCurrency(dailyAverage)}/day avg
        </Txt>
      )}

      <View style={{ marginTop: 16 }}>
        <ProgressBar percent={percentUsed} useThreshold height={8} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: withAlpha(colors.accent, 0.15),
    padding: 24,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
});
