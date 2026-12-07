import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppStore } from '@/store/appStore';
import { ToastProvider } from '@/ui/components';
import { appFonts, colors, typography } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const hydrated = useAppStore((s) => s.hydrated);
  const ready = (fontsLoaded || !!fontError) && hydrated;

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
          <Stack.Screen name="request/new" options={{ presentation: 'modal', title: 'New request' }} />
          <Stack.Screen name="request/[id]" options={{ title: 'Matches' }} />
          <Stack.Screen name="match/[requestId]/[userId]" options={{ title: '' }} />
          <Stack.Screen name="user/[id]" options={{ title: '' }} />
          <Stack.Screen name="chat/[id]" options={{ title: '' }} />
          <Stack.Screen name="proposal/new" options={{ presentation: 'modal', title: 'Propose a swap' }} />
          <Stack.Screen name="swap/[id]" options={{ title: 'Swap' }} />
          <Stack.Screen name="review/[swapId]" options={{ presentation: 'modal', title: 'Leave a review' }} />
          <Stack.Screen name="profile/edit" options={{ presentation: 'modal', title: 'Edit profile' }} />
          <Stack.Screen name="dev/index" options={{ title: 'Demo & diagnostics' }} />
          <Stack.Screen name="dev/inspect" options={{ title: 'How this was calculated' }} />
          <Stack.Screen name="dev/run" options={{ title: "Demo driver" }} />
        </Stack>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
