import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { IconLink } from '@tabler/icons-react-native';
import { colors, radii } from '@/lib/theme';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

/** Free-tier upsell shown at the bottom of the Add screen. */
export function UpgradeBanner() {
  const router = useRouter();

  return (
    <Tap
      onPress={() => router.push('/upgrade')}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: colors.hairline,
        backgroundColor: colors.surface,
        padding: 14,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconLink size={18} color={colors.accent} strokeWidth={1.9} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={15} w="medium">
          Connect your bank
        </Txt>
        <Txt size={13} c={colors.faint}>
          Auto-import every transaction
        </Txt>
      </View>
      <View
        style={{
          backgroundColor: colors.accent,
          borderRadius: radii.full,
          paddingHorizontal: 12,
          paddingVertical: 6,
        }}
      >
        <Txt size={13} w="semibold" c={colors.ink}>
          Go Plus →
        </Txt>
      </View>
    </Tap>
  );
}
