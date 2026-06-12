import { View } from 'react-native';
import type { ReactNode } from 'react';
import { colors, radii, withAlpha } from '@/lib/theme';
import { Txt } from './Txt';

type BadgeTone = 'accent' | 'warn' | 'danger' | 'muted';

const TONES: Record<BadgeTone, { bg: string; text: string }> = {
  accent: { bg: colors.accentSoft, text: colors.accent },
  warn: { bg: withAlpha(colors.warn, 0.15), text: colors.warn },
  danger: { bg: withAlpha(colors.danger, 0.15), text: colors.danger },
  muted: { bg: withAlpha(colors.white, 0.1), text: colors.muted },
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
}

export function Badge({ children, tone = 'accent' }: BadgeProps) {
  const t = TONES[tone];
  return (
    <View
      style={{
        backgroundColor: t.bg,
        borderRadius: radii.full,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignSelf: 'flex-start',
      }}
    >
      <Txt size={13} w="medium" c={t.text}>
        {children}
      </Txt>
    </View>
  );
}
