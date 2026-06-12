import { useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { IconCalendarMonth, IconClock } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import { dayKey } from '@/lib/format';
import { Tap } from './Tap';
import { Txt } from './Txt';

interface DateFieldProps {
  label?: string;
  optional?: boolean;
  /** 'YYYY-MM-DD' for mode "date", 'HH:MM' for mode "time"; '' for unset. */
  value: string;
  onChange: (next: string) => void;
  mode?: 'date' | 'time';
  placeholder?: string;
  hint?: string;
  minimumDate?: Date;
}

function parseValue(value: string, mode: 'date' | 'time'): Date {
  if (mode === 'time') {
    const [h, m] = value.split(':').map(Number);
    const d = new Date();
    d.setHours(Number.isFinite(h) ? h : 20, Number.isFinite(m) ? m : 0, 0, 0);
    return d;
  }
  if (!value) return new Date();
  const [y, mo, da] = value.split('-').map(Number);
  return new Date(y, (mo ?? 1) - 1, da ?? 1);
}

function toValue(date: Date, mode: 'date' | 'time'): string {
  if (mode === 'time') {
    return `${String(date.getHours()).padStart(2, '0')}:${String(
      date.getMinutes(),
    ).padStart(2, '0')}`;
  }
  return dayKey(date);
}

function displayLabel(value: string, mode: 'date' | 'time'): string {
  if (!value) return '';
  const d = parseValue(value, mode);
  if (mode === 'time') {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/**
 * Native date/time picking. Android opens the system dialog; iOS expands an
 * inline spinner under the row (the iOS Settings pattern) so it composes
 * safely inside bottom sheets.
 */
export function DateField({
  label,
  optional,
  value,
  onChange,
  mode = 'date',
  placeholder = 'Pick a date',
  hint,
  minimumDate,
}: DateFieldProps) {
  const [iosOpen, setIosOpen] = useState(false);

  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: parseValue(value, mode),
        mode,
        minimumDate,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(toValue(date, mode));
        },
      });
    } else {
      setIosOpen((v) => !v);
    }
  };

  const Icon = mode === 'time' ? IconClock : IconCalendarMonth;

  return (
    <View>
      {label ? (
        <Txt size={13} c={colors.muted} style={{ marginBottom: 6 }}>
          {label}
          {optional ? <Txt size={13} c={colors.faint}> (optional)</Txt> : null}
        </Txt>
      ) : null}

      <Tap
        onPress={openPicker}
        scaleTo={0.99}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.surface3,
          borderWidth: 1,
          borderColor: iosOpen ? colors.accent : colors.hairline,
          borderRadius: radii.md,
          paddingHorizontal: 16,
          paddingVertical: 14,
        }}
      >
        <Icon size={18} color={colors.faint} strokeWidth={1.9} />
        <Txt size={15} c={value ? colors.white : colors.faint}>
          {value ? displayLabel(value, mode) : placeholder}
        </Txt>
      </Tap>

      {Platform.OS === 'ios' && iosOpen ? (
        <View style={{ alignItems: 'center' }}>
          <DateTimePicker
            value={parseValue(value, mode)}
            mode={mode}
            display="spinner"
            themeVariant="dark"
            minimumDate={minimumDate}
            onChange={(_event, date) => {
              if (date) onChange(toValue(date, mode));
            }}
          />
        </View>
      ) : null}

      {hint ? (
        <Txt size={13} c={colors.faint} style={{ marginTop: 6 }}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}
