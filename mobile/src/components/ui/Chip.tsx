import type { ReactNode } from 'react';
import { colors, radii, withAlpha } from '@/lib/theme';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface ChipProps {
  label: string;
  selected?: boolean;
  /** Tint when selected (defaults to accent). */
  color?: string;
  icon?: ReactNode;
  onPress?: () => void;
  size?: 'sm' | 'md';
}

/** Selectable pill — category pickers, filters, frequency choices. */
export function Chip({
  label,
  selected = false,
  color = colors.accent,
  icon,
  onPress,
  size = 'md',
}: ChipProps) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: radii.full,
        borderWidth: 1,
        paddingHorizontal: size === 'md' ? 16 : 14,
        paddingVertical: size === 'md' ? 10 : 8,
        borderColor: selected ? color : colors.hairline,
        backgroundColor: selected ? withAlpha(color, 0.13) : 'transparent',
      }}
    >
      {icon}
      <Txt
        size={size === 'md' ? 15 : 13}
        w="medium"
        c={selected ? color : colors.muted}
      >
        {label}
      </Txt>
    </Tap>
  );
}
