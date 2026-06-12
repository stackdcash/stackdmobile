import { View } from 'react-native';
import { IconBackspace } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface AmountKeypadProps {
  /** The raw entered string, e.g. "12.50". Owned by the parent. */
  value: string;
  onChange: (next: string) => void;
  /** Hero figure size (default 56). */
  displaySize?: number;
}

const MAX_AMOUNT = 9999.99;

const KEYS: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

/** Custom amount keypad — big readout, haptic keys, hold backspace to clear. */
export function AmountKeypad({ value, onChange, displaySize = 56 }: AmountKeypadProps) {
  const numeric = Number.parseFloat(value) || 0;
  const display = value === '' ? '0' : value;

  const pressDigit = (key: string) => {
    haptics.tap();
    if (key === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }
    // Cap at two decimal places.
    const dot = value.indexOf('.');
    if (dot >= 0 && value.length - dot > 2) return;
    // Replace a lone leading zero so "0" + "5" => "5".
    const next = value === '0' ? key : value + key;
    if ((Number.parseFloat(next) || 0) > MAX_AMOUNT) return;
    onChange(next);
  };

  return (
    <View>
      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
        <Txt
          size={displaySize}
          w="bold"
          tabular
          c={numeric > 0 ? colors.accent : colors.faint}
          letterSpacing={-1}
        >
          ${display}
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {KEYS.map((key) =>
          key === 'back' ? (
            <Tap
              key="back"
              accessibilityLabel="Backspace (hold to clear)"
              haptic={false}
              scaleTo={0.94}
              onPress={() => {
                haptics.tap();
                onChange(value.slice(0, -1));
              }}
              onLongPress={() => {
                haptics.thunk();
                onChange('');
              }}
              delayLongPress={450}
              style={keyStyle}
            >
              <IconBackspace size={24} color={colors.white} strokeWidth={1.9} />
            </Tap>
          ) : (
            <Tap
              key={key}
              haptic={false}
              scaleTo={0.94}
              onPress={() => pressDigit(key)}
              style={keyStyle}
            >
              <Txt size={24} w="semibold">
                {key}
              </Txt>
            </Tap>
          ),
        )}
      </View>
    </View>
  );
}

const keyStyle = {
  flexBasis: '31%' as const,
  flexGrow: 1,
  height: 56,
  borderRadius: radii.lg,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
