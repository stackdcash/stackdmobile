import { colors, radii } from '@/lib/theme';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface OptionButtonProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

/** Rounded-rect select button used in grids (pay frequency, yes/no, …). */
export function OptionButton({ label, selected, onPress }: OptionButtonProps) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        flex: 1,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: selected ? colors.accent : colors.hairline,
        backgroundColor: selected ? colors.accentSoft : 'transparent',
        paddingVertical: 12,
        alignItems: 'center',
      }}
    >
      <Txt size={15} w="medium" c={selected ? colors.accent : colors.muted}>
        {label}
      </Txt>
    </Tap>
  );
}
