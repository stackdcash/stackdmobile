import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { colors, withAlpha } from '@/lib/theme';
import { Card } from '@/components/ui/Card';
import { Txt } from '@/components/ui/Txt';

interface StreakCardProps {
  streakCount: number;
  /** 7 booleans, Mon–Sun. */
  weekDays: boolean[];
  checkedInToday: boolean;
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Encouraging copy that escalates with streak length. */
function getStreakCopy(count: number): string {
  if (count >= 30) return "A genuine habit. You've got this.";
  if (count >= 14) return 'Two weeks strong';
  if (count >= 7) return 'One full week — impressive';
  if (count >= 3) return "You're building something";
  if (count >= 1) return 'A great start';
  return 'Check in to start your streak';
}

/** The unfilled "today" dot pulses gently until the user checks in. */
function PulsingDot() {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800 }),
        withTiming(0, { duration: 800 }),
      ),
      -1,
    );
  }, [pulse]);

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.65 }],
    opacity: 0.5 - pulse.value * 0.5,
  }));

  return (
    <View style={{ width: 14, height: 14 }}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            inset: 0,
            borderRadius: 7,
            backgroundColor: colors.accent,
          },
          ring,
        ]}
      />
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          borderWidth: 1,
          borderColor: withAlpha(colors.accent, 0.5),
        }}
      />
    </View>
  );
}

export function StreakCard({
  streakCount,
  weekDays,
  checkedInToday,
}: StreakCardProps) {
  // Today as a Mon–Sun index (0 = Monday).
  const todayIndex = (new Date().getDay() + 6) % 7;

  return (
    <Card variant="soft">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt size={30}>🔥</Txt>
        <View>
          <Txt size={24} w="bold" tabular>
            {streakCount} {streakCount === 1 ? 'day' : 'days'}
          </Txt>
          <Txt size={13} c={colors.accent} style={{ marginTop: 2 }}>
            {getStreakCopy(streakCount)}
          </Txt>
        </View>
      </View>

      <View
        style={{
          marginTop: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}
      >
        {weekDays.map((filled, i) => {
          const isTodayPending = i === todayIndex && !checkedInToday;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 6 }}>
              {filled ? (
                <View
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    backgroundColor: colors.accent,
                  }}
                />
              ) : isTodayPending ? (
                <PulsingDot />
              ) : (
                <View
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    borderWidth: 1,
                    borderColor: withAlpha(colors.accent, 0.4),
                  }}
                />
              )}
              <Txt size={11} c={colors.faint}>
                {WEEKDAY_LETTERS[i]}
              </Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
