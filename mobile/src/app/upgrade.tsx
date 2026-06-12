import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconX } from '@tabler/icons-react-native';
import { colors, screenX, withAlpha } from '@/lib/theme';
import { Logo } from '@/components/ui/Logo';
import { Tap } from '@/components/ui/Tap';
import { GoPlus } from '@/components/upgrade/GoPlus';

export default function Upgrade() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        style={{
          paddingTop: insets.top > 0 ? insets.top + 4 : 16,
          paddingHorizontal: screenX,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Logo size="sm" />
        <Tap
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: withAlpha(colors.white, 0.08),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconX size={18} color={colors.muted} strokeWidth={2.2} />
        </Tap>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <GoPlus />
      </ScrollView>
    </View>
  );
}
