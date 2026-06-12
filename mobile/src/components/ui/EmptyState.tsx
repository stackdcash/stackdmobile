import { View } from 'react-native';
import type { ReactNode } from 'react';
import { colors } from '@/lib/theme';
import { Txt } from './Txt';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  sub: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, sub, action }: EmptyStateProps) {
  return (
    <View style={{ alignItems: 'center', gap: 16, marginTop: 48, paddingHorizontal: 16 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>
      <View style={{ gap: 4 }}>
        <Txt size={18} w="semibold" center>
          {title}
        </Txt>
        <Txt size={15} c={colors.muted} center lineHeight={21}>
          {sub}
        </Txt>
      </View>
      {action}
    </View>
  );
}
