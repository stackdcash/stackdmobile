import { View } from 'react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { Txt } from './Txt';

interface LogoProps {
  /** Show the "Stackd" wordmark next to the mark. */
  withWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const MARK: Record<NonNullable<LogoProps['size']>, number> = {
  sm: 28,
  md: 32,
  lg: 40,
};

const TEXT: Record<NonNullable<LogoProps['size']>, number> = {
  sm: 18,
  md: 20,
  lg: 24,
};

/** The Stackd mark — three green bars of decreasing opacity. */
export function Logo({ withWordmark = true, size = 'md' }: LogoProps) {
  const box = MARK[size];
  const barH = Math.max(2.5, box * 0.095);
  const gap = box * 0.105;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View
        style={{
          width: box,
          height: box,
          borderRadius: radii.md * (box / 32),
          backgroundColor: colors.surface2,
          justifyContent: 'center',
          paddingHorizontal: box * 0.19,
          gap,
        }}
        accessibilityLabel="Stackd"
      >
        <View style={{ height: barH, borderRadius: radii.full, backgroundColor: colors.accent }} />
        <View style={{ height: barH, borderRadius: radii.full, backgroundColor: withAlpha(colors.accent, 0.7) }} />
        <View style={{ height: barH, borderRadius: radii.full, backgroundColor: withAlpha(colors.accent, 0.4) }} />
      </View>
      {withWordmark && (
        <Txt size={TEXT[size]} w="bold" letterSpacing={-0.4}>
          Stackd
        </Txt>
      )}
    </View>
  );
}
