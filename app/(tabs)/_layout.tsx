import React, { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { HeaderBar } from '@/src/components/common/HeaderBar';
import { CustomTabBar } from '@/src/components/navigation/CustomTabBar';
import { useTheme } from '@/src/context/ThemeContext';
import { syncScholarshipLifecycleState } from '@/src/services/status-notification-service';

export default function TabLayout() {
  const router = useRouter();
  const { palette } = useTheme();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    void syncScholarshipLifecycleState();
  }, []);

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        animation: reducedMotion ? 'none' : 'fade',
        sceneStyle: {
          backgroundColor: palette.bg,
        },
        header: () => (
          <HeaderBar
            subtitle="Civentral Government Services"
            onNotificationPress={() => router.push('/(tabs)/notifications')}
          />
        ),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Services',
        }}
      />
      <Tabs.Screen
        name="sos"
        options={{
          title: 'SOS',
        }}
      />
      <Tabs.Screen
        name="tracker"
        options={{
          title: 'Tracker',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Notifications',
        }}
      />
    </Tabs>
  );
}
