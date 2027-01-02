import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, FileText } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  requestTmmMobile,
  TmmMobileAuthenticationError,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  SectionTitle,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportTopBar,
} from '../transportUi';

interface DriverOverview {
  status: string;
  driver: { name: string; licenseNumber: string; licenseExpiry: string } | null;
  operator: { number: string; name: string } | null;
  vehicle: {
    plateNumber: string;
    type: string;
    make: string | null;
    model: string | null;
    color: string | null;
    registrationExpiry: string;
  } | null;
  franchises: {
    number: string;
    status: string;
    issuedAt: string;
    expiresAt: string;
    isExpired: boolean;
    route: {
      code: string;
      name: string;
      origin: string | null;
      destination: string | null;
    } | null;
  }[];
}

const STATUS_MESSAGES: Record<string, { title: string; message: string }> = {
  unlinked: {
    title: 'Not linked as a PUV driver yet',
    message:
      'Ask your operator to register you as a PUV driver. Once approved by a Records Officer, open your email or SMS invitation link.',
  },
  verification_pending: {
    title: 'Finish invitation verification',
    message:
      'Open your email or SMS invitation and complete verification before viewing assigned PUV records.',
  },
  invitation_expired: {
    title: 'Invitation expired',
    message: 'Ask your operator or Records Officer to send a new invitation.',
  },
  approval_pending: {
    title: 'Waiting for Records Officer approval',
    message:
      'Your PUV driver registration needs approval before assigned PUV records appear.',
  },
};

export function PuvDriverServicesScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const [data, setData] = useState<DriverOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const reqRef = useRef(0);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      const req = ++reqRef.current;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const next = await requestTmmMobile<DriverOverview>(
          '/mobile/puv-driver/overview.php',
        );
        if (req !== reqRef.current) return;
        setData(next);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (req !== reqRef.current) return;
        setData(null);
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
          setError('');
        } else {
          setError(
            err instanceof Error ? err.message : 'Could not load PUV Driver records.',
          );
        }
      } finally {
        if (req === reqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useAutoRefresh(() => load('background'), !authNeeded, true);

  const recordsReady = Boolean(
    data?.driver &&
      ['ready', 'license_expired', 'no_assignment'].includes(data.status),
  );
  const vehicle = data?.status === 'no_assignment' ? null : data?.vehicle;
  const notice = data ? STATUS_MESSAGES[data.status] : null;

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="PUV Driver"
        onBack={handleBack}
        rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('manual')}
              tintColor={palette.accent}
            />
          )
        }
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load('initial')} />
        ) : loading && !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error ? (
          <InfoBanner
            title="PUV Driver unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : !recordsReady || !data?.driver ? (
          <InfoBanner
            title={notice?.title || 'PUV Driver not connected'}
            message={
              notice?.message ||
              'Your PUV driver account is not currently active.'
            }
            tone="info"
            actionLabel="Check Again"
            onAction={() => void load('manual')}
          />
        ) : (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {data.driver.name}
                </Text>
                <StatusBadge
                  status={data.status === 'license_expired' ? 'expired' : 'active'}
                />
              </View>
              <FactRow label="License" value={data.driver.licenseNumber} />
              <FactRow
                label="Expires"
                value={formatDate(data.driver.licenseExpiry)}
              />
              {data.operator ? (
                <FactRow
                  label="Operator"
                  value={`${data.operator.name} (${data.operator.number})`}
                />
              ) : null}
            </SurfaceCard>

            <SectionTitle title="Assigned PUV" />
            <SurfaceCard>
              {vehicle ? (
                <>
                  <Text style={[styles.title, { color: palette.text }]}>
                    {vehicle.plateNumber}
                  </Text>
                  <FactRow
                    label="Type"
                    value={vehicle.type.replaceAll('_', ' ')}
                  />
                  <FactRow
                    label="Model"
                    value={[vehicle.make, vehicle.model].filter(Boolean).join(' ') || 'Not recorded'}
                  />
                  <FactRow
                    label="Registration"
                    value={formatDate(vehicle.registrationExpiry)}
                  />
                </>
              ) : (
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  No vehicle currently assigned. Ask your operator to assign an approved PUV.
                </Text>
              )}
            </SurfaceCard>

            <TouchableOpacity
              onPress={() => router.push('/transport/puv-driver/tickets' as never)}
              activeOpacity={0.85}
            >
              <SurfaceCard style={styles.menuRow}>
                <View
                  style={[
                    styles.iconTile,
                    { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <FileText size={18} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuTitle, { color: palette.text }]}>
                    Violations & Payment Orders
                  </Text>
                  <Text style={[styles.menuSub, { color: palette.textMuted }]}>
                    Your tickets, evidence, and Treasury status
                  </Text>
                </View>
                <ChevronRight size={17} color={palette.textMuted} />
              </SurfaceCard>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontSize: 14, fontWeight: '700' },
  menuSub: { fontSize: 12, marginTop: 2 },
});
