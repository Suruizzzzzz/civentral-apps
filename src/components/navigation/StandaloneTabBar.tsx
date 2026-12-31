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
          return (
            <TouchableOpacity
              key={item.route}
              accessibilityRole="button"
              accessibilityLabel="Emergency hotline"
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.85}
              style={styles.sosButtonContainer}>
              <View style={[styles.sosCircle, isDarkMode && { borderColor: palette.surface }]}>
                <PhoneCall size={24} color="#FFFFFF" />
              </View>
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
  sosCircle: {
    position: 'absolute',
    top: -18,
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

