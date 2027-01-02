import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { HeaderBar } from '@/src/components/common/HeaderBar';
import { StandaloneTabBar } from '@/src/components/navigation/StandaloneTabBar';
import { useTheme } from '@/src/context/ThemeContext';

export default function TransportLayout() {
  const router = useRouter();
  const { palette } = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <View style={[styles.shell, { backgroundColor: palette.bg }]}>
      <HeaderBar
        subtitle="Transport & Mobility Portal"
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
          <Stack.Screen name="citizen-service" />
          <Stack.Screen name="terminal/[code]" />
          <Stack.Screen name="link-driver" />
          <Stack.Screen name="driver-dashboard" />
          <Stack.Screen name="violations" />
          <Stack.Screen name="tickets/[id]" />
          <Stack.Screen name="contest/[ticketId]" />
          <Stack.Screen name="payment/[ticketId]" />
          <Stack.Screen name="puv-driver" />
          <Stack.Screen name="puv-driver/tickets/index" />
          <Stack.Screen name="puv-driver/tickets/[id]" />
          <Stack.Screen name="puv/index" />
          <Stack.Screen name="puv/profile" />
          <Stack.Screen name="puv/vehicles" />
          <Stack.Screen name="puv/application" />
          <Stack.Screen name="puv/update-registration" />
          <Stack.Screen name="puv/drivers" />
          <Stack.Screen name="puv/routes" />
          <Stack.Screen name="puv/violations" />
          <Stack.Screen name="puv/vehicles/[id]" />
          <Stack.Screen name="puv/submissions/[id]" />
          <Stack.Screen name="puv/violations/[id]" />
          <Stack.Screen name="franchise/index" />
          <Stack.Screen name="franchise/application" />
          <Stack.Screen name="franchise/renewal" />
          <Stack.Screen name="franchise/[id]" />
          <Stack.Screen name="franchise/applications/[id]" />
        </Stack>
      </View>
      <StandaloneTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  content: { flex: 1 },
});
