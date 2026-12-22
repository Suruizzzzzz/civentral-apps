import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { HeaderBar } from '@/src/components/common/HeaderBar';
import { StandaloneTabBar } from '@/src/components/navigation/StandaloneTabBar';

export default function EmergencyLayout() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  return (
    <View style={styles.shell}>
      <HeaderBar subtitle="Emergency & Disaster Response" onNotificationPress={() => router.push('/(tabs)/notifications' as any)} />
      <View style={styles.content}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reducedMotion ? 'none' : 'fade',
            animationDuration: reducedMotion ? 0 : 240,
            gestureEnabled: true,
          }}
        />
      </View>
      <StandaloneTabBar />
    </View>
  );
}
const styles = StyleSheet.create({ shell: { flex: 1, backgroundColor: '#F8FAFC' }, content: { flex: 1 } });
