import { ActivityIndicator, View } from 'react-native';
import type { ReactNode } from 'react';
import { colors, radii, withAlpha } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import { Tap } from './Tap';
import { Txt } from './Txt';

type Variant = 'primary' | 'soft' | 'ghost' | 'danger';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  /** Vertical padding (default 16 — the web's py-4 primary buttons). */
  padV?: number;
  icon?: ReactNode;
  style?: object;
}

const TEXT_COLOR: Record<Variant, string> = {
  primary: colors.ink,
  soft: colors.accent,
  ghost: colors.faint,
  danger: colors.white,
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  padV = 16,
  icon,
  style,
}: ButtonProps) {
  const blocked = disabled || loading;

  const container =
    variant === 'primary'
      ? { backgroundColor: colors.accent }
      : variant === 'soft'
        ? {
            backgroundColor: colors.accentSoft,
            borderWidth: 1,
            borderColor: withAlpha(colors.accent, 0.3),
          }
        : variant === 'danger'
          ? { backgroundColor: colors.danger }
          : null;

  return (
    <Tap
      onPress={() => {
        if (blocked) return;
        if (variant === 'primary' || variant === 'danger') haptics.thunk();
        onPress?.();
      }}
      haptic={variant === 'soft' || variant === 'ghost'}
      scaleTo={variant === 'ghost' ? 1 : 0.98}
      disabled={blocked}
      accessibilityRole="button"
      style={[
        {
          borderRadius: radii.md,
          paddingVertical: padV,
          opacity: blocked ? 0.45 : 1,
        },
        container,
        style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={TEXT_COLOR[variant]} />
        ) : (
          icon
        )}
        <Txt size={15} w="semibold" c={TEXT_COLOR[variant]}>
          {title}
        </Txt>
      </View>
    </Tap>
  );
}
