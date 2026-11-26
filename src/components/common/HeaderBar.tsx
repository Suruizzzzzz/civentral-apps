import { useTheme } from "@/src/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface HeaderBarProps {
  subtitle?: string;
  onNotificationPress?: () => void;
  hasUnreadNotifications?: boolean;
}

export function HeaderBar({
  subtitle = "Civentral Government Services",
}: HeaderBarProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, 16);
  const router = useRouter();
  const { isDarkMode } = useTheme();

  return (
    <View
      style={[
        styles.headerContainer,
        { paddingTop: topPadding },
        isDarkMode && {
          backgroundColor: "#1C2541",
          borderBottomColor: "#3A506B",
        },
      ]}
    >
      {/* Left: Logo + App Name + Subtitle */}
      <View style={styles.leftBrand}>
        <Image
          source={require("@/assets/images/logo.png")}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <View style={styles.textStack}>
          <Text style={[styles.brandTitle, isDarkMode && { color: "#38BDF8" }]}>
            Civentral
          </Text>
          <Text
            style={[styles.brandSubtitle, isDarkMode && { color: "#CBD5E1" }]}
          >
            {subtitle}
          </Text>
        </View>
      </View>

      {/* Right: Settings Gear Icon */}
      <TouchableOpacity
        style={[
          styles.settingsBtn,
          isDarkMode && { backgroundColor: "#0B132B" },
        ]}
        onPress={() => router.push("/settings" as any)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Open Settings"
      >
        <Ionicons
          name="settings-outline"
          size={22}
          color={isDarkMode ? "#38BDF8" : "#176B87"}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  leftBrand: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoImage: {
    width: 36,
    height: 36,
    marginRight: 10,
  },
  textStack: {
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#176B87",
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
    marginTop: -1,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
