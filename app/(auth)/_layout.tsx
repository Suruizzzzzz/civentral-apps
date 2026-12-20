import { useTheme } from '@/src/context/ThemeContext';
import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

export default function AuthLayout() {
  const { isDarkMode } = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'none' : 'slide_from_right',
        animationDuration: reducedMotion ? 0 : 220,
        gestureEnabled: true,
        contentStyle: {
          backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
        },
      }}
    >
      <Stack.Screen name="index" options={{ gestureEnabled: false }} />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="verify" />
      <Stack.Screen name="verify-phone" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="verify-citizen" />
    </Stack>
  );
}
