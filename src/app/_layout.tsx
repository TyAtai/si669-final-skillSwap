import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppStore } from '@/store/appStore';
import { ToastProvider } from '@/ui/components';
import { appFonts, colors, typography } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash may already be hidden (e.g. fast refresh); safe to ignore.
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const fontsReady = fontsLoaded || !!fontError; // fall back to system font rather than blocking the demo
  // Keep the splash up until persisted data is read, so no screen ever renders a placeholder balance.
  const hydrated = useAppStore((s) => s.hydrated);
  const ready = fontsReady && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.bg },
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            headerTintColor: colors.text,
            headerTitleStyle: { fontFamily: typography.bodyStrong.fontFamily, fontSize: 17 },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="post/new" options={{ presentation: 'modal', title: 'Share with your community' }} />
          <Stack.Screen name="dev/design-system" options={{ title: 'Design system', presentation: 'card' }} />
          <Stack.Screen name="demo" options={{ title: 'Demo settings' }} />
        </Stack>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
