import { AppIcon, type AppIconName } from "@/src/components/ui/AppIcon";
import { useTheme } from "@/src/context/ThemeContext";
import { BottomTabBarProps } from "expo-router/tabs";
import { PhoneCall } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getActionNeededBadgeCount,
  getCachedActionNeededBadgeCount,
  subscribeTrackerBadgeChange,
} from "@/src/utils/trackerBadge";
import { AuthService } from "@/src/services/auth-service";

export function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: BottomTabBarProps) {
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12) + 8;

  // Badge counter state
  const [trackerBadgeCount, setTrackerBadgeCount] = useState(() =>
    getCachedActionNeededBadgeCount()
  );

  // Only display the 5 main tabs (Home, Services, SOS, Tracker, Profile)
  const validTabNames = ["index", "services", "sos", "tracker", "profile"];
  const routesToDisplay = state.routes.filter((r) =>
    validTabNames.includes(r.name),
  );

  // Keep Transaction tab badge synced with cached/live Action Needed count
  useEffect(() => {
    let mounted = true;
    const syncBadge = (force = false) => {
      void getActionNeededBadgeCount(force)
        .then((count) => {
          if (mounted) setTrackerBadgeCount(count);
        })
        .catch(() => {
          if (mounted) setTrackerBadgeCount(getCachedActionNeededBadgeCount());
        });
    };

    syncBadge(false);

    const unsubscribeBadge = subscribeTrackerBadgeChange(() => {
      if (mounted) {
        setTrackerBadgeCount(getCachedActionNeededBadgeCount());
      }
    });

    const unsubscribeSession = AuthService.subscribeSessionChange(() => {
      const user = AuthService.getCurrentUser();
      if (!user.isGuest && user.token && user.citizen_user_id) {
        syncBadge(true);
      } else if (mounted) {
        setTrackerBadgeCount(0);
      }
    });

    return () => {
      mounted = false;
      unsubscribeBadge();
      unsubscribeSession();
    };
  }, [state.index]);

  return (
    <View
      style={[
        styles.container,
        {
          bottom: bottomOffset,
        },
        isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      {routesToDisplay.map((route) => {
        const { options } = descriptors[route.key];
        const isFocused = state.routes[state.index]?.key === route.key;
        const isSOS = route.name === "sos";

        const onPress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: "tabLongPress",
            target: route.key,
          });
        };

        // Render Prominent Raised Emergency Hotline Center Button (icon-only)
        if (isSOS) {
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel="Emergency hotline"
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.85}
              style={styles.sosButtonContainer}
            >
              <View
                style={[
                  styles.sosAnchor,
                  isFocused && styles.sosAnchorActive,
                ]}
              >
                {isFocused && (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.sosActiveHalo,
                      isDarkMode
                        ? styles.sosActiveHaloDark
                        : styles.sosActiveHaloLight,
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.sosCircle,
                    isDarkMode && { borderColor: palette.surface },
                    isFocused && styles.sosCircleActive,
                    isFocused &&
                      isDarkMode && {
                        borderColor: isNeutralDark ? "#121316" : palette.surface,
                        borderWidth: 3.5,
                      },
                  ]}
                >
                  <PhoneCall
                    size={24}
                    color="#FFFFFF"
                    fill={isFocused ? "rgba(255, 255, 255, 0.22)" : "none"}
                  />
                </View>
              </View>
              {isFocused && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.sosActiveDot,
                    { backgroundColor: isDarkMode ? "#EF4444" : "#DC2626" },
                  ]}
                />
              )}
            </TouchableOpacity>
          );
        }

        // Determine Icon Name and Label for Standard Tabs
        let iconName: AppIconName = "home";
        let label = "Home";

        if (route.name === "index") {
          iconName = "home";
          label = "Home";
        } else if (route.name === "services") {
          iconName = "layout-grid";
          label = "Services";
        } else if (route.name === "tracker") {
          iconName = "file-text";
          label = "Transaction";
        } else if (route.name === "profile") {
          iconName = "circle-user";
          label = "Profile";
        }

        const activeColor = palette.accent;
        const inactiveColor = isDarkMode
          ? isNeutralDark
            ? palette.textMuted
            : "#64748B"
          : "#94A3B8";
        const currentColor = isFocused ? activeColor : inactiveColor;

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.7}
            style={styles.tabItem}
          >
            <View style={styles.iconWrapper}>
              <AppIcon name={iconName} size={22} color={currentColor} />
              {route.name === 'tracker' && trackerBadgeCount > 0 && (
                <View style={[
                  styles.badge,
                  isDarkMode && styles.darkBadge,
                  isFocused && styles.badgeActive,
                ]}>
                  <Text style={[
                    styles.badgeText,
                    isDarkMode && styles.darkBadgeText,
                    isFocused && styles.badgeTextActive,
                  ]}>
                    {trackerBadgeCount > 9 ? '9+' : trackerBadgeCount}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.tabLabel, { color: currentColor }]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 32,
    height: 64,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",

    // Soft Floating Capsule Shadow / Elevation
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 3,
  },
  sosButtonContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
    height: 64,
  },
  sosAnchor: {
    position: "absolute",
    top: -22,
    width: 66,
    height: 66,
    alignItems: "center",
    justifyContent: "center",
  },
  sosAnchorActive: {
    transform: [{ translateY: -2 }, { scale: 1.06 }],
  },
  sosActiveHalo: {
    position: "absolute",
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 3,
  },
  sosActiveHaloLight: {
    backgroundColor: "rgba(220, 38, 38, 0.12)",
    borderColor: "rgba(220, 38, 38, 0.28)",
  },
  sosActiveHaloDark: {
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    borderColor: "rgba(239, 68, 68, 0.45)",
  },
  sosCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",

    // Clean White Border Ring
    borderWidth: 4,
    borderColor: "#FFFFFF",

    // Subtle Neutral Shadow / Elevation
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  sosCircleActive: {
    backgroundColor: "#B91C1C",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 10,
  },
  sosActiveDot: {
    position: "absolute",
    bottom: 8,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  // Badge counter styles
  iconWrapper: {
    position: 'relative',
    marginBottom: 2,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  darkBadge: {
    backgroundColor: '#EF4444',
  },
  badgeActive: {
    backgroundColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 12,
  },
  darkBadgeText: {
    color: '#FFFFFF',
  },
  badgeTextActive: {
    color: '#176B87',
  },
});
