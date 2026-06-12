import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radii } from '@/lib/theme';
import { Txt } from './Txt';

interface FieldProps extends TextInputProps {
  label?: string;
  /** Renders "(optional)" after the label. */
  optional?: boolean;
  /** Leading adornment, e.g. "$". */
  prefix?: string;
  hint?: string;
  error?: string;
  /** Larger text for hero inputs (onboarding income). */
  big?: boolean;
}

/** Standard text input — surface3 fill, hairline border, accent focus ring. */
export function Field({
  label,
  optional,
  prefix,
  hint,
  error,
  big,
  style,
  ...rest
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.accent
      : colors.hairline;

  return (
    <View>
      {label ? (
        <Txt size={13} c={colors.muted} style={{ marginBottom: 6 }}>
          {label}
          {optional ? <Txt size={13} c={colors.faint}> (optional)</Txt> : null}
        </Txt>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface3,
          borderWidth: 1,
          borderColor,
          borderRadius: radii.md,
          paddingHorizontal: 16,
        }}
      >
        {prefix ? (
          <Txt size={big ? 24 : 15} c={colors.faint}>
            {prefix}
          </Txt>
        ) : null}
        <TextInput
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          {...rest}
          style={[
            {
              flex: 1,
              color: colors.white,
              fontFamily: big ? fonts.semibold : fonts.regular,
              fontSize: big ? 24 : 15,
              paddingVertical: big ? 16 : 13,
              paddingHorizontal: prefix ? 8 : 0,
            },
            style,
          ]}
        />
      </View>

      {error ? (
        <Txt size={13} c={colors.danger} style={{ marginTop: 6 }}>
          {error}
        </Txt>
      ) : hint ? (
        <Txt size={13} c={colors.faint} style={{ marginTop: 6 }}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

/** Money input — "$" prefix and a decimal keypad. */
export function MoneyField(props: FieldProps) {
  return (
    <Field
      prefix="$"
      keyboardType="decimal-pad"
      inputMode="decimal"
      {...props}
    />
  );
}
