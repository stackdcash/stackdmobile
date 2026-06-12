import { Children, Fragment } from 'react';
import { View } from 'react-native';
import type { ReactNode } from 'react';
import { IconChevronRight } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import { Tap } from './Tap';
import { Txt } from './Txt';

/** Grouped settings section — uppercase caption over a divided card. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View>
      <Txt
        size={13}
        w="semibold"
        c={colors.faint}
        letterSpacing={0.6}
        style={{ marginBottom: 8, marginLeft: 4, textTransform: 'uppercase' }}
      >
        {title}
      </Txt>
      <View
        style={{
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.hairline,
          backgroundColor: colors.surface,
          overflow: 'hidden',
        }}
      >
        {items.map((child, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <View style={{ height: 1, backgroundColor: colors.hairline }} />
            )}
            {child}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

interface RowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  icon?: ReactNode;
  /** Custom right-side control (e.g. a Toggle) instead of value+chevron. */
  control?: ReactNode;
  /** Secondary line under the label. */
  sub?: string;
}

/** One row inside a Section. */
export function Row({ label, value, onPress, danger, icon, control, sub }: RowProps) {
  const inner = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 14,
      }}
    >
      {icon}
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Txt size={15} c={danger ? colors.danger : colors.white}>
          {label}
        </Txt>
        {sub ? (
          <Txt size={13} c={colors.faint} style={{ marginTop: 2 }}>
            {sub}
          </Txt>
        ) : null}
      </View>
      {control ?? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {value ? (
            <Txt size={15} c={colors.muted}>
              {value}
            </Txt>
          ) : null}
          {onPress ? (
            <IconChevronRight size={18} color={colors.faint} strokeWidth={1.9} />
          ) : null}
        </View>
      )}
    </View>
  );

  if (!onPress) return inner;
  return (
    <Tap onPress={onPress} scaleTo={1}>
      {inner}
    </Tap>
  );
}
