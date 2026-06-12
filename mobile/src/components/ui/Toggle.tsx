import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, withAlpha } from '@/lib/theme';
import * as haptics from '@/lib/haptics';

interface ToggleProps {
  on: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

/** Animated switch matching the app's accent palette on both platforms. */
export function Toggle({ on, onChange, disabled }: ToggleProps) {
  const progress = useDerivedValue(() =>
    withTiming(on ? 1 : 0, { duration: 170 }),
  );

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [withAlpha(colors.white, 0.15), colors.accent],
    ),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: 2 + progress.value * 16 }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onChange(!on);
      }}
      hitSlop={8}
    >
      <Animated.View
        style={[
          {
            width: 40,
            height: 24,
            borderRadius: 12,
            justifyContent: 'center',
            opacity: disabled ? 0.5 : 1,
          },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: colors.white,
            },
            thumbStyle,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}
