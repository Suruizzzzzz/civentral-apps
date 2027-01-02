import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PhoneCall } from 'lucide-react-native';
import { AppIcon } from '@/src/components/ui/AppIcon';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getActionNeededBadgeCount,
  subscribeTrackerBadgeChange,
} from '@/src/utils/trackerBadge';

/**
 * StandaloneTabBar — identical floating capsule design to CustomTabBar,
 * but uses useRouter/usePathname instead of Tabs navigator props.
 * Used by department layout screens (education, health, etc.)
 * that live outside (tabs)/ but still need the nav bar.
 */

const TAB_ITEMS = [
  { route: '/(tabs)/', icon: 'home', label: 'Home' },
  { route: '/(tabs)/services', icon: 'layout-grid', label: 'Services' },
  { route: '/(tabs)/sos', icon: 'phone-call', label: 'Emergency hotline', isSOS: true },
  { route: '/(tabs)/tracker', icon: 'file-text', label: 'Transaction' },
  { route: '/(tabs)/profile', icon: 'circle-user', label: 'Profile' },
] as const;

const SERVICE_SUB_ROUTE_PREFIXES = [
  '/services',
  '/education',
  '/facilities',
  '/transport',
  '/health',
  '/business',
  '/housing',
  '/report-a-concern',
  '/certificate-requests',
  '/id-issuance',
] as const;

function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function StandaloneTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12) + 8;

  const activeColor = palette.accent;
  const inactiveColor = isDarkMode
    ? isNeutralDark
      ? palette.textMuted
      : '#64748B'
    : '#94A3B8';

  // Badge counter state
  const [trackerBadgeCount, setTrackerBadgeCount] = useState(0);

  // Compute live Action Needed transaction badge count
  useEffect(() => {
    let mounted = true;
    async function computeBadgeCount() {
      try {
        const count = await getActionNeededBadgeCount();
        if (mounted) setTrackerBadgeCount(count);
      } catch {
        if (mounted) setTrackerBadgeCount(0);
      }
    }
    void computeBadgeCount();
    const unsubscribe = subscribeTrackerBadgeChange(() => {
      void computeBadgeCount();
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [pathname]);

  return (
    <View
      style={[
        styles.container,
        {
          bottom: bottomOffset,
        },
        isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
      ]}>
      {TAB_ITEMS.map((item) => {
        const isSOS = 'isSOS' in item && item.isSOS;

        if (isSOS) {
          const isSosActive =
            matchesRoutePrefix(pathname, '/emergency') ||
            matchesRoutePrefix(pathname, '/sos');
          return (
            <TouchableOpacity
              key={item.route}
              accessibilityRole="button"
              accessibilityState={isSosActive ? { selected: true } : {}}
              accessibilityLabel="Emergency hotline"
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.85}
              style={styles.sosButtonContainer}>
              <View
                style={[
                  styles.sosAnchor,
                  isSosActive && styles.sosAnchorActive,
                ]}
              >
                {isSosActive && (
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
                    isSosActive && styles.sosCircleActive,
                    isSosActive &&
                      isDarkMode && {
                        borderColor: isNeutralDark ? '#121316' : palette.surface,
                        borderWidth: 3.5,
                      },
                  ]}
                >
                  <PhoneCall
                    size={24}
                    color="#FFFFFF"
                    fill={isSosActive ? 'rgba(255, 255, 255, 0.22)' : 'none'}
                  />
                </View>
              </View>
              {isSosActive && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.sosActiveDot,
                    { backgroundColor: isDarkMode ? '#EF4444' : '#DC2626' },
                  ]}
                />
              )}
            </TouchableOpacity>
          );
        }

        // Keep Services highlighted when navigating into service sub-routes
        const isActive =
          item.label === 'Home'
            ? pathname === '/'
            : item.label === 'Services'
              ? SERVICE_SUB_ROUTE_PREFIXES.some((prefix) =>
                  matchesRoutePrefix(pathname, prefix),
                )
              : pathname.startsWith(item.route.replace('/(tabs)', ''));

        const color = isActive ? activeColor : inactiveColor;

        return (
          <TouchableOpacity
            key={item.route}
            accessibilityRole="button"
            accessibilityState={isActive ? { selected: true } : {}}
            accessibilityLabel={item.label}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.7}
            style={styles.tabItem}>
            <View style={styles.iconWrapper}>
              <AppIcon name={item.icon} size={22} color={color} />
              {item.label === 'Transaction' && trackerBadgeCount > 0 && (
                <View style={[
                  styles.badge,
                  isDarkMode && styles.darkBadge,
                  isActive && styles.badgeActive,
                ]}>
                  <Text style={[
                    styles.badgeText,
                    isDarkMode && styles.darkBadgeText,
                    isActive && styles.badgeTextActive,
                  ]}>
                    {trackerBadgeCount > 9 ? '9+' : trackerBadgeCount}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.tabLabel, { color }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    height: 64,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  sosButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 64,
  },
  sosAnchor: {
    position: 'absolute',
    top: -22,
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosAnchorActive: {
    transform: [{ translateY: -2 }, { scale: 1.06 }],
  },
  sosActiveHalo: {
    position: 'absolute',
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 3,
  },
  sosActiveHaloLight: {
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    borderColor: 'rgba(220, 38, 38, 0.28)',
  },
  sosActiveHaloDark: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  sosCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  sosCircleActive: {
    backgroundColor: '#B91C1C',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 10,
  },
  sosActiveDot: {
    position: 'absolute',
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

