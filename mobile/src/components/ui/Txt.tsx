import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts, type FontWeight } from '@/lib/theme';

interface TxtProps extends TextProps {
  /** Font size (default 15, the app's body size). */
  size?: number;
  /** Inter weight (default regular). */
  w?: FontWeight;
  /** Text color (default white). */
  c?: string;
  center?: boolean;
  /** Tabular numerals — keeps money figures from jittering as they change. */
  tabular?: boolean;
  lineHeight?: number;
  letterSpacing?: number;
}

/** The app's only Text primitive — guarantees Inter + the right defaults. */
export function Txt({
  size = 15,
  w = 'regular',
  c = colors.white,
  center,
  tabular,
  lineHeight,
  letterSpacing,
  style,
  ...rest
}: TxtProps) {
  const base: TextStyle = {
    fontFamily: fonts[w],
    fontSize: size,
    color: c,
    ...(center ? { textAlign: 'center' } : null),
    ...(tabular ? { fontVariant: ['tabular-nums'] } : null),
    ...(lineHeight !== undefined ? { lineHeight } : null),
    ...(letterSpacing !== undefined ? { letterSpacing } : null),
  };
  return <Text style={[base, style]} {...rest} />;
}
