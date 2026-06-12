import { View, type ViewProps } from 'react-native';
import { colors, radii, withAlpha } from '@/lib/theme';

interface CardProps extends ViewProps {
  /**
   * base — standard card (surface, hairline border).
   * elevated — hero card (lifted surface, faint accent border, soft shadow).
   * soft — accent-tinted card (streaks, upsells).
   */
  variant?: 'base' | 'elevated' | 'soft';
  /** Inner padding (default 20). */
  pad?: number;
  radius?: number;
}

export function Card({
  variant = 'base',
  pad = 20,
  radius = radii.xl,
  style,
  ...rest
}: CardProps) {
  const variantStyle =
    variant === 'elevated'
      ? {
          backgroundColor: colors.surface2,
          borderColor: withAlpha(colors.accent, 0.15),
          shadowColor: '#000000',
          shadowOpacity: 0.4,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        }
      : variant === 'soft'
        ? {
            backgroundColor: colors.accentSoft,
            borderColor: withAlpha(colors.accent, 0.2),
          }
        : {
            backgroundColor: colors.surface,
            borderColor: colors.hairline,
          };

  return (
    <View
      style={[
        { borderWidth: 1, borderRadius: radius, padding: pad },
        variantStyle,
        style,
      ]}
      {...rest}
    />
  );
}
