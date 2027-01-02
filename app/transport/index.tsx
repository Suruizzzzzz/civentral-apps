import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bus,
  ChevronLeft,
  ChevronRight,
  FileText,
  IdCard,
  Lock,
  MapPin,
  MessageSquare,
  ParkingSquare,
  ShieldCheck,
  UserCheck,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { AuthService } from '@/src/services/auth-service';

const SERVICE_GROUPS = [
  { id: 'records', title: 'Your Records', hint: 'Vehicles, franchises & driver portals' },
  { id: 'travel', title: 'Your Journey', hint: 'Public verification, terminals & parking' },
  { id: 'support', title: 'Your Concerns', hint: 'Report & track transport issues' },
] as const;

const TRANSPORT_SERVICES = [
  {
    id: 'puv',
    group: 'records',
    title: 'PUV Management',
    subtitle: 'Register vehicles, manage drivers, routes & violations.',
    route: '/transport/puv',
    requiresAuth: true,
    Icon: Bus,
  },
  {
    id: 'franchise',
    group: 'records',
    title: 'Franchise Management',
    subtitle: 'Applications, renewals & authorized franchise units.',
    route: '/transport/franchise',
    requiresAuth: true,
    Icon: FileText,
  },
  {
    id: 'puv-driver',
    group: 'records',
    title: 'PUV Driver',
    subtitle: 'View assigned PUV, franchise validity & driver tickets.',
    route: '/transport/puv-driver',
    requiresAuth: true,
    Icon: IdCard,
  },
  {
    id: 'driver',
    group: 'records',
    title: 'Private Driver',
    subtitle: 'Link your driver record, check tickets & contest hearings.',
    route: '/transport/driver-dashboard',
    requiresAuth: true,
    Icon: UserCheck,
  },
  {
    id: 'verification',
    group: 'travel',
    title: 'Verify a PUV or Franchise',
    subtitle: 'Check plate numbers, franchise authorization & approved routes.',
    route: '/transport/citizen-service?service=verification',
    requiresAuth: false,
    Icon: ShieldCheck,
  },
  {
    id: 'routes',
    group: 'travel',
    title: 'PUV Routes & Terminals',
    subtitle: 'Explore terminals on the map, live bay status & directions.',
    route: '/transport/citizen-service?service=routes',
    requiresAuth: false,
    Icon: MapPin,
  },
  {
    id: 'parking',
    group: 'travel',
    title: 'Public Parking Areas',
    subtitle: 'View city parking availability, vehicle filters & hourly rates.',
    route: '/transport/citizen-service?service=parking',
    requiresAuth: false,
    Icon: ParkingSquare,
  },
  {
    id: 'complaints',
    group: 'support',
    title: 'My Complaints',
    subtitle: 'Report a transport concern and track official officer updates.',
    route: '/transport/citizen-service?service=complaints',
    requiresAuth: true,
    Icon: MessageSquare,
  },
] as const;

export default function TransportIndexRoute() {
  const router = useRouter();
  const { palette } = useTheme();
  const session = AuthService.getCurrentUser();
  const isGuestMode = session.isGuest || (!session.email && !session.citizen_user_id);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/services' as never);
    }
  };

  const handlePress = (item: (typeof TRANSPORT_SERVICES)[number]) => {
    if (isGuestMode && item.requiresAuth) {
      showAppDialog({
        title: 'Sign In Required',
        icon: 'lock',
        tone: 'info',
        message: `${item.title} requires a verified Civentral account so private records stay protected.`,
        primaryAction: {
          label: 'Sign In',
          onPress: () => router.push('/(auth)/login' as never),
        },
        secondaryAction: { label: 'Cancel', variant: 'secondary' },
      });
      return;
    }
    router.push(item.route as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.75}>
          <ChevronLeft size={20} color={palette.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.text }]}>
          Transport & Mobility
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.bannerCard,
            {
              backgroundColor: palette.accentFill,
              borderColor: palette.accentBorder,
            },
          ]}
        >
          <View style={styles.bannerIconBadge}>
            <Bus size={24} color={palette.accentText} />
          </View>
          <Text style={[styles.bannerTitle, { color: palette.accentText }]}>
            Civentral Transport & Mobility
          </Text>
          <Text style={[styles.bannerSub, { color: palette.accentText, opacity: 0.9 }]}>
            One hub for public PUV verification, live terminals, parking, driver records,
            operator fleets, franchises, and transport complaints.
          </Text>
        </View>

        {SERVICE_GROUPS.map((group) => (
          <View key={group.id} style={styles.groupBlock}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.text }]}>
                {group.title}
              </Text>
              <Text style={[styles.sectionSub, { color: palette.textSecondary }]}>
                {group.hint}
              </Text>
            </View>

            <View style={styles.list}>
              {TRANSPORT_SERVICES.filter((s) => s.group === group.id).map((item) => {
                const { id, title, subtitle, requiresAuth, Icon } = item;
                const locked = isGuestMode && requiresAuth;
                return (
                  <TouchableOpacity
                    key={id}
                    style={[
                      styles.serviceCard,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                      },
                    ]}
                    onPress={() => handlePress(item)}
                    activeOpacity={0.85}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: palette.accentSurface },
                      ]}
                    >
                      <Icon size={20} color={palette.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: palette.text }]}>
                        {title}
                      </Text>
                      <Text
                        style={[styles.cardDesc, { color: palette.textSecondary }]}
                        numberOfLines={2}
                      >
                        {subtitle}
                      </Text>
                    </View>
                    {locked ? (
                      <Lock size={16} color={palette.textMuted} />
                    ) : (
                      <ChevronRight size={17} color={palette.textMuted} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: { fontSize: 16, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 28, gap: 16 },
  bannerCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    gap: 8,
  },
  bannerIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontSize: 17, fontWeight: '800' },
  bannerSub: { fontSize: 12, lineHeight: 18 },
  groupBlock: { gap: 10 },
  sectionHeader: { gap: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  sectionSub: { fontSize: 12 },
  list: { gap: 10 },
  serviceCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  cardDesc: { fontSize: 12, lineHeight: 17, marginTop: 2 },
});
