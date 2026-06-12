import { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  IconChartBar,
  IconHome2,
  IconListDetails,
  IconPlus,
  IconTarget,
} from '@tabler/icons-react-native';
import { colors, withAlpha } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import { useAuthStore } from '@/store/useAuthStore';
import { useBudgetStore } from '@/store/useBudgetStore';
import { useStreakStore } from '@/store/useStreakStore';
import { TAB_BAR_HEIGHT } from '@/components/ui/Screen';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

const TAB_META: Record<string, { label: string; Icon: typeof IconHome2 }> = {
  home: { label: 'Home', Icon: IconHome2 },
  trends: { label: 'Trends', Icon: IconChartBar },
  goals: { label: 'Goals', Icon: IconTarget },
  activity: { label: 'Activity', Icon: IconListDetails },
};

/**
 * Custom tab bar: four tabs around a raised green + button that opens the
 * Add modal — the app's single most important action.
 */
function StackdTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const renderTab = (routeName: string) => {
    const routeIndex = state.routes.findIndex((r) => r.name === routeName);
    const route = state.routes[routeIndex];
    if (!route) return <View key={routeName} style={{ flex: 1 }} />;
    const focused = state.index === routeIndex;
    const meta = TAB_META[routeName];

    return (
      <Tap
        key={routeName}
        haptic={false}
        scaleTo={0.94}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            haptics.tap();
            navigation.navigate(route.name);
          }
        }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          paddingTop: 10,
        }}
      >
        <meta.Icon
          size={24}
          color={focused ? colors.accent : colors.faint}
          strokeWidth={focused ? 2.2 : 1.8}
        />
        <Txt size={11} w="medium" c={focused ? colors.accent : colors.faint}>
          {meta.label}
        </Txt>
      </Tap>
    );
  };

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        borderTopWidth: 1,
        borderTopColor: colors.hairline,
        backgroundColor: withAlpha(colors.ink, 0.97),
        paddingBottom: insets.bottom,
        height: TAB_BAR_HEIGHT + insets.bottom,
        flexDirection: 'row',
      }}
    >
      {renderTab('home')}
      {renderTab('trends')}

      {/* Raised center add button */}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Tap
          haptic={false}
          scaleTo={0.92}
          accessibilityLabel="Add transaction"
          onPress={() => {
            haptics.thunk();
            router.push('/add');
          }}
          style={{
            marginTop: -26,
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: colors.accent,
            shadowOpacity: 0.4,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
          }}
        >
          <IconPlus size={30} color={colors.ink} strokeWidth={2.4} />
        </Tap>
      </View>

      {renderTab('goals')}
      {renderTab('activity')}
    </View>
  );
}

export default function TabLayout() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;

  // Load the user's data into the stores once we know who they are.
  useEffect(() => {
    if (!userId) return;
    void useBudgetStore.getState().loadAll(userId);
    void useStreakStore.getState().loadCheckIns(userId);
  }, [userId]);

  if (!session) return <Redirect href="/auth" />;
  if (user && !user.onboarding_complete) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => <StackdTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.ink },
      }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="trends" />
      <Tabs.Screen name="goals" />
      <Tabs.Screen name="activity" />
    </Tabs>
  );
}
