import { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';
import { clamp } from '@/lib/format';
import { colors, radii, withAlpha } from '@/lib/theme';

interface ProgressBarProps {
  /** Progress as a percentage (0–100+, values over 100 render as full). */
  percent: number;
  /** Explicit fill color. Ignored below thresholds when useThreshold is on. */
  color?: string;
  /** White/base → amber at 75% → red at 95%. */
  useThreshold?: boolean;
  height?: number;
}

export function ProgressBar({
  percent,
  color,
  useThreshold = false,
  height = 8,
}: ProgressBarProps) {
  const [trackW, setTrackW] = useState(0);
  const ratio = clamp(percent, 0, 100) / 100;

  let fill = color ?? colors.accent;
  if (useThreshold) {
    if (percent >= 95) fill = colors.danger;
    else if (percent >= 75) fill = colors.warn;
    else fill = color ?? colors.white;
  }

  const width = useDerivedValue(() =>
    withTiming(trackW * ratio, { duration: 500 }),
  );
  const fillStyle = useAnimatedStyle(() => ({ width: width.value }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamp(percent, 0, 100)) }}
      onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
      style={{
        height,
        borderRadius: radii.full,
        backgroundColor: withAlpha(colors.white, 0.1),
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          { height: '100%', borderRadius: radii.full, backgroundColor: fill },
          fillStyle,
        ]}
      />
    </View>
  );
}
