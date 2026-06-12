import { useEffect } from 'react';
import { DarkTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
// Per-weight imports keep the unused Inter weights out of the app bundle.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { colors } from '@/lib/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { usePrefsStore } from '@/store/usePrefsStore';
// Installs the foreground notification handler app-wide (side effect).
import '@/lib/notifications';

SplashScreen.preventAutoHideAsync();

// Keep navigator chrome on-palette (background flashes, back gestures, etc.).
const stackdTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.ink,
    card: colors.ink,
    text: colors.white,
    border: colors.hairline,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const authInitialized = useAuthStore((s) => s.initialized);
  const prefsHydrated = usePrefsStore((s) => s.hydrated);

  useEffect(() => {
    void useAuthStore.getState().init();
    void usePrefsStore.getState().hydrate();
  }, []);

  const ready = fontsLoaded && authInitialized && prefsHydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // The native splash stays up until fonts + session are ready, so the app
  // never flashes a half-loaded frame.
  if (!ready) return null;

  return (
    <ThemeProvider value={stackdTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.ink },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="upgrade" options={{ presentation: 'modal' }} />
        <Stack.Screen
          name="add"
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
      </Stack>
    </ThemeProvider>
  );
}
