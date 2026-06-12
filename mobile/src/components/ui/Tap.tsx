import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as haptics from '@/lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TapProps extends PressableProps {
  /** Scale while pressed (default 0.97; use 1 to disable). */
  scaleTo?: number;
  /** Play a light haptic tick on press (default true). */
  haptic?: boolean;
}

/**
 * The app's tappable surface: a Pressable that springs down slightly while
 * pressed and ticks the haptic engine — the texture that makes a native app
 * feel native. Used in place of Pressable everywhere.
 */
export function Tap({
  scaleTo = 0.97,
  haptic = true,
  onPressIn,
  onPressOut,
  onPress,
  style,
  disabled,
  ...rest
}: TapProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - scaleTo) }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={(e) => {
        pressed.value = withTiming(1, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withSpring(0, { damping: 20, stiffness: 350 });
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) haptics.tap();
        onPress?.(e);
      }}
      style={[animatedStyle, style as never]}
      {...rest}
    />
  );
}
