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

import { useTheme, ThemeProvider as AppThemeProvider } from '@/src/context/ThemeContext';
import { useReducedMotion } from 'react-native-reanimated';
import { SessionTimeoutProvider } from '@/src/context/SessionTimeoutContext';
import { AuthService } from '@/src/services/auth-service';
import {
  ensureStatusNotificationChannel,
  initNotificationHandler,
  registerStatusBackgroundTask,
  requestStatusNotificationPermissions,
  syncScholarshipLifecycleState,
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
  const { isDarkMode, palette } = useTheme();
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
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    // Initialize notification handler first (safe to call multiple times)
    initNotificationHandler();

    const triggerLifecycleSync = () => {
      if (!mounted) return;
      const user = AuthService.getCurrentUser();
      if (!user.isGuest && user.token && user.citizen_user_id) {
        void syncScholarshipLifecycleState();
      }
    };

    async function initStatusNotifications() {
      await ensureStatusNotificationChannel();
      await requestStatusNotificationPermissions();
      await registerStatusBackgroundTask();
      triggerLifecycleSync();
    }

    void initStatusNotifications();

    const sessionSub = AuthService.subscribeSessionChange(() => {
      triggerLifecycleSync();
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        triggerLifecycleSync();
      }
    });

    // Lightweight foreground poll while app remains active so alerts & Transaction badge update without opening Dashboard
    pollTimer = setInterval(() => {
      if (AppState.currentState === 'active') {
        triggerLifecycleSync();
      }
    }, 30000);

    const responseSub = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);

    return () => {
      mounted = false;
      sessionSub();
      if (pollTimer) clearInterval(pollTimer);
      appStateSub.remove();
      responseSub.remove();
    };
  }, [handleNotificationResponse]);

  useEffect(() => {
    handleNotificationResponse(lastNotificationResponse);
  }, [handleNotificationResponse, lastNotificationResponse]);

  return (
    <ThemeProvider value={isDarkMode ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <ErrorBoundary title="Application Error">
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reducedMotion ? 'none' : 'fade',
              animationDuration: reducedMotion ? 0 : 240,
              gestureEnabled: true,
              contentStyle: {
                backgroundColor: palette.bg,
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
            <Stack.Screen name="report-a-concern" />
            <Stack.Screen name="public-surveys" />
            <Stack.Screen name="community-feedback" />
            <Stack.Screen name="certificate-requests" />
            <Stack.Screen name="id-issuance" />
            <Stack.Screen name="transport" />
            <Stack.Screen name="driver-invitation" />
            <Stack.Screen name="settings" />
          </Stack>
        </ErrorBoundary>
        <AppDialogHost />
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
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
          <View style={{ flex: 1 }}>
            <RootLayoutNav />
            {!splashAnimationDone && (
              <AnimatedSplashScreen
                onAnimationComplete={() => setSplashAnimationDone(true)}
              />
            )}
          </View>
        </SessionTimeoutProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

