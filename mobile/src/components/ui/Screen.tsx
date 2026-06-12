import {
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewProps,
} from 'react-native';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconChevronLeft } from '@tabler/icons-react-native';
import { colors, screenX } from '@/lib/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { Logo } from './Logo';
import { Tap } from './Tap';
import { Txt } from './Txt';

/** Visible height of the floating tab bar (excludes the safe-area inset). */
export const TAB_BAR_HEIGHT = 62;

/** Avatar chip (user initial) — tapping opens Settings. */
export function HeaderAvatar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const initial = (
    user?.first_name?.trim()?.[0] ??
    user?.email?.[0] ??
    'U'
  ).toUpperCase();

  return (
    <Tap
      accessibilityLabel="Settings"
      onPress={() => router.push('/settings')}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt size={14} w="semibold" c={colors.accent}>
        {initial}
      </Txt>
    </Tap>
  );
}

interface ScreenProps extends Pick<ScrollViewProps, 'keyboardShouldPersistTaps'> {
  /** Large title on the left (omit when using logo). */
  title?: string;
  /** Show the Stackd logo on the left (Home). */
  logo?: boolean;
  /** Right header slot — defaults to the settings avatar. */
  right?: ReactNode;
  /** Show a back chevron (pushed screens). */
  back?: boolean;
  /** Pad the bottom for the floating tab bar. */
  tabs?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Render children directly (no ScrollView) — for list screens. */
  plain?: boolean;
  children: ReactNode;
}

/**
 * Screen scaffold: safe-area aware header (title/logo left, avatar right)
 * over scrollable content with the right padding for the floating tab bar.
 */
export function Screen({
  title,
  logo,
  right,
  back,
  tabs,
  refreshing,
  onRefresh,
  plain,
  keyboardShouldPersistTaps,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const bottomPad = tabs
    ? TAB_BAR_HEIGHT + insets.bottom + 44
    : Math.max(insets.bottom, 16) + 16;

  const header = (
    <View
      style={{
        paddingTop: insets.top + 8,
        paddingBottom: 10,
        paddingHorizontal: screenX,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.ink,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {back ? (
          <Tap
            accessibilityLabel="Back"
            onPress={() => router.back()}
            hitSlop={8}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: -8,
            }}
          >
            <IconChevronLeft size={26} color={colors.white} strokeWidth={2} />
          </Tap>
        ) : null}
        {logo ? <Logo /> : null}
        {title ? (
          <Txt size={22} w="bold" letterSpacing={-0.4}>
            {title}
          </Txt>
        ) : null}
      </View>
      {right ?? <HeaderAvatar />}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      {header}
      {plain ? (
        <View style={{ flex: 1 }}>{children}</View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: screenX,
            paddingTop: 4,
            paddingBottom: bottomPad,
          }}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing ?? false}
                onRefresh={onRefresh}
                tintColor={colors.accent}
                colors={[colors.accent]}
                progressBackgroundColor={colors.surface2}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}
