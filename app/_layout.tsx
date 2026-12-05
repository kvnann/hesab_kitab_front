import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClientProvider } from '@tanstack/react-query';
import { NavigationBar } from 'expo-navigation-bar';
import {
  ErrorBoundary as RouterErrorBoundary,
  Stack,
  type ErrorBoundaryProps,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { bootstrapSession } from '../src/auth/session';
import { useAuthStore } from '../src/auth/store';
import { useTheme, useThemeStore } from '../src/theme/theme';
import { hydrateLanguage } from '../src/i18n/persistence';
import { ThemeTransition } from '../src/components/themeTransition';
import { TopNotice } from '../src/components/topNotice';
import { queryClient } from '../src/features/queryClient';
import { log, startLogging } from '../src/logging/logger';
import { hydrateDrafts, syncDrafts } from '../src/offline/drafts';
import { startOfflineSupport } from '../src/offline/start';
import { lockPhonesToPortrait } from '../src/utils/orientation';

startLogging();
lockPhonesToPortrait();
startOfflineSupport();

export function ErrorBoundary(props: ErrorBoundaryProps) {
  const { error } = props;
  useEffect(() => {
    log.error('render_crash', '', { error });
  }, [error]);
  return <RouterErrorBoundary {...props} />;
}

export default function RootLayout() {
  const { colors } = useTheme();
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const status = useAuthStore((state) => state.status);
  const scheme = useThemeStore((state) => state.scheme);
  const statusBarStyle = scheme === 'light' ? 'dark' : 'light';
  const [booted, setBooted] = useState(false);

  const hydrateTheme = useThemeStore((state) => state.hydrate);

  useEffect(() => {
    void Promise.all([
      bootstrapSession(),
      hydrateTheme(),
      hydrateLanguage(),
      hydrateDrafts(),
    ]).finally(() => {
      setBooted(true);
      void syncDrafts();
    });
  }, [hydrateTheme]);

  if (!fontsLoaded || !booted || status === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg.base,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.text.secondary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={statusBarStyle} />
          <NavigationBar hidden />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg.base },
            }}
          >
            <Stack.Protected guard={status === 'authed'}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={status !== 'authed'}>
              <Stack.Screen name="login" />
              <Stack.Screen name="register" />
            </Stack.Protected>
            <Stack.Screen name="language" options={{ presentation: 'modal' }} />
          </Stack>
          <TopNotice />
          <ThemeTransition />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
