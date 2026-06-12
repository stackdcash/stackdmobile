import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/lib/theme';

export function Spinner({ size = 'large' as const }) {
  return <ActivityIndicator size={size} color={colors.accent} />;
}

export function FullScreenLoader() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.ink,
      }}
    >
      <Spinner />
    </View>
  );
}
