import { useTheme } from "@/src/context/ThemeContext";
import { Settings } from "lucide-react-native";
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
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  return (
    <View
      style={[
        styles.headerContainer,
        { paddingTop: topPadding },
        isDarkMode && {
          backgroundColor: palette.surface,
          borderBottomColor: palette.border,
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
          <Text
            style={[
              styles.brandTitle,
              isDarkMode && { color: isNeutralDark ? palette.accent : "#38BDF8" },
            ]}
          >
            Civentral
          </Text>
          <Text
            style={[styles.brandSubtitle, isDarkMode && { color: palette.textSecondary }]}
          >
            {subtitle}
          </Text>
        </View>
      </View>

      {/* Right: Settings Gear Icon */}
      <TouchableOpacity
        style={[
          styles.settingsBtn,
          isDarkMode && { backgroundColor: palette.bg },
        ]}
        onPress={() => router.push("/settings" as any)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Open Settings"
      >
        <Settings
          size={22}
          color={palette.accent}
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
