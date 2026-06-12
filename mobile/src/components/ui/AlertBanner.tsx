import { View } from 'react-native';
import { IconAlertTriangle } from '@tabler/icons-react-native';
import { colors, radii, withAlpha } from '@/lib/theme';
import { Txt } from './Txt';

interface AlertBannerProps {
  level: 'warn' | 'danger';
  children: string;
}

export function AlertBanner({ level, children }: AlertBannerProps) {
  const tint = level === 'danger' ? colors.danger : colors.warn;

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: withAlpha(tint, 0.3),
        backgroundColor: withAlpha(tint, 0.1),
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      <View style={{ marginTop: 1 }}>
        <IconAlertTriangle size={18} color={tint} strokeWidth={1.9} />
      </View>
      <Txt size={14} c={tint} lineHeight={19} style={{ flex: 1 }}>
        {children}
      </Txt>
    </View>
  );
}
