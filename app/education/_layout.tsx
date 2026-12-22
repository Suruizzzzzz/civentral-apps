import { ErrorBoundary } from "@/src/components/common/ErrorBoundary";
import { HeaderBar } from "@/src/components/common/HeaderBar";
import { StandaloneTabBar } from "@/src/components/navigation/StandaloneTabBar";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "@/src/features/education/styles/layout.styles";
import { Stack, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

export default function EducationLayout() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const screenBg = isDarkMode ? "#0B132B" : "#F8FAFC";

  return (
    <View style={[styles.shell, { backgroundColor: screenBg }]}>
      <HeaderBar
        subtitle="Education & Scholarship Portal"
        onNotificationPress={() => router.push("/(tabs)/notifications" as any)}
      />
      <View style={[styles.content, { backgroundColor: screenBg }]}>
        <ErrorBoundary title="Education Portal Error">
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reducedMotion ? "none" : "fade",
              animationDuration: reducedMotion ? 0 : 240,
              gestureEnabled: true,
              contentStyle: { backgroundColor: screenBg },
            }}
          >
            <Stack.Screen
              name="dashboard/index"
              options={{
                animation: reducedMotion ? "none" : "fade",
                animationDuration: reducedMotion ? 0 : 240,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen
              name="dashboard/history"
              options={{
                animation: reducedMotion ? "none" : "fade",
                animationDuration: reducedMotion ? 0 : 240,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen
              name="dashboard/details"
              options={{
                animation: reducedMotion ? "none" : "fade",
                animationDuration: reducedMotion ? 0 : 240,
                gestureEnabled: true,
              }}
            />
          </Stack>
        </ErrorBoundary>
      </View>
      <StandaloneTabBar />
    </View>
  );
}
