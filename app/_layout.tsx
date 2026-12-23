import 'react-native-gesture-handler';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Asset } from 'expo-asset';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import 'react-native-reanimated';

import { useColorScheme } from '@/src/hooks/use-color-scheme';
import { useTheme, ThemeProvider as AppThemeProvider } from '@/src/context/ThemeContext';
import { useReducedMotion } from 'react-native-reanimated';
import { SessionTimeoutProvider } from '@/src/context/SessionTimeoutContext';
import { AuthService } from '@/src/services/auth-service';
import {
  checkAndNotifyStatusTransitions,
  ensureStatusNotificationChannel,
  initNotificationHandler,
  registerStatusBackgroundTask,
  requestStatusNotificationPermissions,
} from '@/src/services/status-notification-service';
import { AnimatedSplashScreen } from '@/src/components/common/AnimatedSplashScreen';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { AppDialogHost } from '@/src/components/ui/AppDialog';

// Hold native splash screen at module scope until the app and session are ready
SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  initialRouteName: 'index',
};

function RootLayoutNav() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const lastNotificationResponse = Notifications.useLastNotificationResponse();
  const handledNotificationIdRef = useRef<string | null>(null);

  useEffect(() => {
    AuthService.setUnauthorizedListener(() => {
      router.replace('/(auth)' as any);
    });
    return () => {
      AuthService.setUnauthorizedListener(null);
    };
  }, [router]);

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      const route = response.notification.request.content.data?.route;
      if (typeof route === 'string' && handledNotificationIdRef.current !== id) {
        handledNotificationIdRef.current = id;
        router.push(route as any);
      }
    },
    [router]
  );

  useEffect(() => {
    let mounted = true;

    // Initialize notification handler first (safe to call multiple times)
    initNotificationHandler();

    async function initStatusNotifications() {
      await ensureStatusNotificationChannel();
      await requestStatusNotificationPermissions();
      await registerStatusBackgroundTask();
      if (mounted) {
        void checkAndNotifyStatusTransitions();
      }
    }

    void initStatusNotifications();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkAndNotifyStatusTransitions();
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);

    return () => {
      mounted = false;
      appStateSub.remove();
      responseSub.remove();
    };
  }, [handleNotificationResponse]);

  useEffect(() => {
    handleNotificationResponse(lastNotificationResponse);
  }, [handleNotificationResponse, lastNotificationResponse]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'none' : 'fade',
        animationDuration: reducedMotion ? 0 : 240,
        gestureEnabled: true,
        contentStyle: {
          backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
        },
      }}
    >
      <Stack.Screen name="index" options={{ animation: 'none', gestureEnabled: false }} />
      <Stack.Screen name="(auth)" options={{ animation: reducedMotion ? 'none' : 'fade', gestureEnabled: false }} />
      <Stack.Screen name="(tabs)" options={{ animation: reducedMotion ? 'none' : 'fade', gestureEnabled: false }} />
      <Stack.Screen name="education" />
      <Stack.Screen name="health" />
      <Stack.Screen name="business" />
      <Stack.Screen name="housing" />
      <Stack.Screen name="emergency" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [appIsReady, setAppIsReady] = useState(false);
  const [splashAnimationDone, setSplashAnimationDone] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function prepare() {
      try {
        const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 1500));
        await Promise.race([
          Promise.all([
            AuthService.restoreSession().catch((err) => {
              console.warn('[RootLayout] Error restoring session:', err);
            }),
            Asset.loadAsync([
              require('@/assets/images/logo.png'),
              require('@/assets/images/splash-icon.png'),
            ]).catch(() => {}),
          ]),
          timeoutPromise,
        ]);
      } catch (e) {
        console.warn('[RootLayout] Initialization error:', e);
      } finally {
        if (isMounted) {
          setAppIsReady(true);
        }
      }
    }

    prepare();

    return () => {
      isMounted = false;
    };
  }, []);

  if (!appIsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <SessionTimeoutProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <View style={{ flex: 1 }}>
              <ErrorBoundary title="Application Error">
                <RootLayoutNav />
              </ErrorBoundary>
              <AppDialogHost />
              <StatusBar style="auto" />
              {!splashAnimationDone && (
                <AnimatedSplashScreen
                  onAnimationComplete={() => setSplashAnimationDone(true)}
                />
              )}
            </View>
          </ThemeProvider>
        </SessionTimeoutProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

