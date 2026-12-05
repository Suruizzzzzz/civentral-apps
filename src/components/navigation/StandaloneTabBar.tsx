import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import { CivicApiService } from '@/src/services/api';
import { AuthService } from '@/src/services/auth-service';

/**
 * StandaloneTabBar — identical pill design to CustomTabBar,
 * but uses useRouter/usePathname instead of Tabs navigator props.
 * Used by department layout screens (education, health, etc.)
 * that live outside (tabs)/ but still need the nav bar.
 */

const TAB_ITEMS = [
  { route: '/(tabs)/', icon: 'house.fill', label: 'Home' },
  { route: '/(tabs)/services', icon: 'square.grid.2x2.fill', label: 'Services' },
  { route: '/(tabs)/sos', icon: 'shield.fill', label: 'SOS', isSOS: true },
  { route: '/(tabs)/tracker', icon: 'doc.text.fill', label: 'Transaction' },
  { route: '/(tabs)/profile', icon: 'person.crop.circle.fill', label: 'Profile' },
] as const;

export function StandaloneTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 10);

  const activeColor = isDarkMode ? '#38BDF8' : '#176B87';
  const inactiveColor = isDarkMode ? '#64748B' : '#94A3B8';

  // Badge counter state
  const [trackerBadgeCount, setTrackerBadgeCount] = useState(0);

  // Compute unseen/active transaction badge count
  useEffect(() => {
    let mounted = true;
    async function computeBadgeCount() {
      try {
        const session = AuthService.getCurrentUser();
        if (!session?.citizen_user_id && !session?.email) {
          if (mounted) setTrackerBadgeCount(0);
          return;
        }

        // Get current tracked items from API
        const items = await CivicApiService.getTrackedItems();
        if (!items || !mounted) {
          if (mounted) setTrackerBadgeCount(0);
          return;
        }

        // Filter for active (Under Review) transactions
        const activeCount = items.filter(
          (item) => (item.displayStatus || item.status) === 'Under Review'
        ).length;

        if (mounted) setTrackerBadgeCount(activeCount);
      } catch {
        if (mounted) setTrackerBadgeCount(0);
      }
    }
    computeBadgeCount();
    return () => { mounted = false; };
  }, []);

  return (
    <View
      style={[
        styles.container,
        {
          height: 60 + bottomInset,
          paddingBottom: bottomInset,
        },
        isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
      ]}>
      {TAB_ITEMS.map((item) => {
        const isSOS = 'isSOS' in item && item.isSOS;

        if (isSOS) {
          return (
            <TouchableOpacity
              key={item.route}
              accessibilityRole="button"
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.85}
              style={styles.sosButtonContainer}>
              <View style={[styles.sosCircle, isDarkMode && { borderColor: '#1C2541' }]}>
                <IconSymbol name={item.icon as any} size={30} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          );
        }

        // Consider tab active if pathname starts with the tab root
        const isActive = item.label === 'Home'
          ? pathname === '/'
          : pathname.startsWith(item.route.replace('/(tabs)', ''));

        const color = isActive ? activeColor : inactiveColor;

        return (
          <TouchableOpacity
            key={item.route}
            accessibilityRole="button"
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.7}
            style={styles.tabItem}>
            <View style={styles.iconWrapper}>
              <IconSymbol name={item.icon as any} size={22} color={color} />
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
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: 70,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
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
    width: 64,
    height: 60,
  },
  sosCircle: {
    position: 'absolute',
    top: -28,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 12,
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

