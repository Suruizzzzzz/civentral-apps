import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { AuthApiResponse, AuthService } from '@/src/services/auth-service';
import { useAuthStore } from '@/src/store/useAuthStore';

WebBrowser.maybeCompleteAuthSession();

function normalizeEnv(value: string | undefined): string | undefined {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed !== '' ? trimmed : undefined;
}

function getCitizenPlatform(): 'Android' | 'iOS' | 'Web' {
  if (Platform.OS === 'android') return 'Android';
  if (Platform.OS === 'ios') return 'iOS';
  return 'Web';
}

export interface UseGoogleAuthOptions {
  onSuccess?: (response: AuthApiResponse) => void;
  onError?: (message: string) => void;
}

export function useGoogleAuth(options?: UseGoogleAuthOptions) {
  const router = useRouter();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const webClientId = normalizeEnv(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);
  const androidClientId = normalizeEnv(process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID);
  const iosClientId = normalizeEnv(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);

  const isPlatformConfigured =
    (Platform.OS === 'android' && Boolean(androidClientId)) ||
    (Platform.OS === 'ios' && Boolean(iosClientId)) ||
    (Platform.OS === 'web' && Boolean(webClientId));

  const [request, , promptAsync] = Google.useIdTokenAuthRequest({
    webClientId,
    androidClientId,
    iosClientId,
  });

  const reportError = useCallback(
    (message: string) => {
      setGoogleError(message);
      options?.onError?.(message);
    },
    [options],
  );

  const signInWithGoogle = useCallback(async () => {
    setGoogleError(null);

    if (!isPlatformConfigured || !request) {
      reportError('Google Sign-In is not configured for this platform.');
      return;
    }

    setIsGoogleLoading(true);
    try {
      const result = await promptAsync();

      if (result.type === 'cancel' || result.type === 'dismiss') {
        return;
      }

      if (result.type === 'error') {
        reportError(
          result.error?.description ||
            'Google Sign-In could not be completed. Please try again.',
        );
        return;
      }

      if (result.type !== 'success') {
        return;
      }

      const idToken =
        result.authentication?.idToken ??
        (typeof result.params?.id_token === 'string'
          ? result.params.id_token
          : undefined);

      if (!idToken) {
        reportError('Google Sign-In did not return an ID token.');
        return;
      }

      const res = await AuthService.loginWithGoogle(
        idToken,
        getCitizenPlatform(),
      );

      if (res.status === 'success') {
        useAuthStore.getState().syncFromAuthService();
        setGoogleError(null);
        if (options?.onSuccess) {
          options.onSuccess(res);
        } else {
          router.replace({
            pathname: '/(tabs)',
            params: {
              email: res.email || res.user?.email || '',
              citizenUserId:
                res.citizen_user_id || res.user?.citizen_user_id || '',
              isGuest: 'false',
            },
          } as any);
        }
      } else {
        reportError(res.message || 'Google Sign-In failed. Please try again.');
      }
    } catch (err: any) {
      reportError(
        err?.message || 'Unable to launch Google Sign-In. Please try again.',
      );
    } finally {
      setIsGoogleLoading(false);
    }
  }, [isPlatformConfigured, options, promptAsync, reportError, request, router]);

  const clearGoogleError = useCallback(() => {
    setGoogleError(null);
  }, []);

  return {
    signInWithGoogle,
    isGoogleLoading,
    isGoogleReady: Boolean(request) && isPlatformConfigured,
    googleError,
    clearGoogleError,
  };
}
