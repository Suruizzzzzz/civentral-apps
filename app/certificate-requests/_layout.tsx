import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { HeaderBar } from '@/src/components/common/HeaderBar';
import { StandaloneTabBar } from '@/src/components/navigation/StandaloneTabBar';
import { useTheme } from '@/src/context/ThemeContext';

export default function CertificateRequestsLayout() {
  const router = useRouter();
  const { palette } = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <View style={[styles.shell, { backgroundColor: palette.bg }]}>
      <HeaderBar
        subtitle="Certificate & Document Requests"
        onNotificationPress={() => router.push('/(tabs)/notifications' as any)}
      />
      <View style={[styles.content, { backgroundColor: palette.bg }]}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reducedMotion ? 'none' : 'fade',
            animationDuration: reducedMotion ? 0 : 240,
            gestureEnabled: true,
            contentStyle: { backgroundColor: palette.bg },
          }}
        >
          <Stack.Screen name="index" />
        </Stack>
      </View>
      <StandaloneTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
