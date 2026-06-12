import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, radii } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import { Txt } from './Txt';

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** iOS-style segmented control with a sliding indicator. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const segW = options.length > 0 ? width / options.length : 0;

  const x = useDerivedValue(() =>
    withSpring(index * segW, { damping: 28, stiffness: 320 }),
  );
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 6)}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface3,
        borderRadius: radii.md,
        padding: 3,
      }}
    >
      {segW > 0 && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 3,
              bottom: 3,
              left: 3,
              width: segW,
              borderRadius: radii.md - 3,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.hairline,
            },
            indicatorStyle,
          ]}
        />
      )}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (!active) {
                haptics.tap();
                onChange(option.value);
              }
            }}
            style={{ flex: 1, paddingVertical: 9, alignItems: 'center' }}
          >
            <Txt size={13} w="semibold" c={active ? colors.white : colors.faint}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
