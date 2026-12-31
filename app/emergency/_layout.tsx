import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { HeaderBar } from '@/src/components/common/HeaderBar';
import { StandaloneTabBar } from '@/src/components/navigation/StandaloneTabBar';
import { useTheme } from '@/src/context/ThemeContext';

export default function EmergencyLayout() {
  const router = useRouter();
  const { palette } = useTheme();
  const reducedMotion = useReducedMotion();
  const screenBg = palette.bg;

  return (
    <View style={[styles.shell, { backgroundColor: screenBg }]}>
      <HeaderBar
        subtitle="Emergency & Disaster Response"
        onNotificationPress={() => router.push('/(tabs)/notifications' as any)}
      />
      <View style={[styles.content, { backgroundColor: screenBg }]}>
        <ErrorBoundary title="Emergency Hotlines Error">
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reducedMotion ? 'none' : 'fade',
              animationDuration: reducedMotion ? 0 : 240,
              gestureEnabled: true,
              contentStyle: { backgroundColor: screenBg },
            }}
          >
            <Stack.Screen name="index" />
          </Stack>
        </ErrorBoundary>
      </View>
      <StandaloneTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  content: { flex: 1 },
});
