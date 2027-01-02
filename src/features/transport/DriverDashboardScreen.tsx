import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { ChevronRight, FileText, Receipt, Scale, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { hasCurrentConsent, recordConsent } from '@/src/services/consent-service';
import { TransportAuthenticationError, transportRepository } from './repository';
import type { DriverDashboard } from './types';
import { TicketCard } from './TicketCard';
import { useAutoRefresh } from './use-auto-refresh';
import {
  FactRow,
  InfoBanner,
  SectionTitle,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

const SECTIONS = [
  {
    title: 'Driver Verification',
    subtitle: 'View or update your driver record',
    Icon: ShieldCheck,
    path: '/transport/link-driver',
  },
  {
    title: 'Traffic Tickets',
    subtitle: 'Assessments, evidence, and official updates',
    Icon: FileText,
    path: '/transport/violations',
  },
  {
    title: 'Payments',
    subtitle: 'Payment Orders and Treasury status',
    Icon: Receipt,
    path: '/transport/violations?filter=payment',
  },
  {
    title: 'Contests & Hearings',
    subtitle: 'Track case review and hearing schedules',
    Icon: Scale,
    path: '/transport/violations?filter=contested',
  },
] as const;

export function DriverDashboardScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const session = AuthService.getCurrentUser();
  const consentKey = String(session.citizen_user_id || session.email || '');

  const [consentStatus, setConsentStatus] = useState<'loading' | 'required' | 'accepted'>(
    'loading',
  );
  const [dashboard, setDashboard] = useState<DriverDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const pendingRef = useRef(false);

  useEffect(() => {
    let active = true;
    hasCurrentConsent(consentKey, 'driver-services')
      .then((accepted) => {
        if (!active) return;
        setConsentStatus(accepted ? 'accepted' : 'required');
      })
      .catch(() => {
        if (active) setConsentStatus('required');
      });
    return () => {
      active = false;
    };
  }, [consentKey]);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (consentStatus !== 'accepted' || pendingRef.current) return;
      pendingRef.current = true;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        const next = await transportRepository.getDashboard();
        setDashboard(next);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TransportAuthenticationError) {
          setAuthNeeded(true);
          setError('');
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load Private Driver records.',
          );
        }
      } finally {
        pendingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [consentStatus],
  );

  useAutoRefresh(
    () => load('background'),
    consentStatus === 'accepted' && !authNeeded,
    true,
  );

  const handleAcceptConsent = async () => {
    if (!consentKey) {
      setAuthNeeded(true);
      return;
    }
    await recordConsent(consentKey, 'driver-services');
    setConsentStatus('accepted');
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="Private Driver Portal"
        onBack={handleBack}
        rightAction={
          consentStatus === 'accepted'
            ? { onPress: () => void load('manual'), busy: refreshing }
            : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' || consentStatus !== 'accepted' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('manual')}
              tintColor={palette.accent}
            />
          )
        }
      >
        {consentStatus === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : consentStatus === 'required' ? (
          <SurfaceCard>
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Private Driver Privacy Notice
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              Civentral accesses your verified driver license, violation tickets, Payment
              Orders, and contest records only to let you review and manage them securely.
            </Text>
            <TransportButton
              label="Continue to Private Driver"
              onPress={() => void handleAcceptConsent()}
            />
          </SurfaceCard>
        ) : authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load('initial')} />
        ) : loading && !dashboard ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !dashboard ? (
          <InfoBanner
            title="Unable to load Private Driver"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : dashboard ? (
          <>
            {dashboard.link.status !== 'approved' ? (
              <InfoBanner
                title={
                  dashboard.link.status === 'pending'
                    ? 'Driver verification pending'
                    : 'Link your driver record'
                }
                message={
                  dashboard.link.status === 'pending'
                    ? 'Your request is being reviewed by a Vehicle Officer.'
                    : 'Verify your driver license and OR/CR to unlock tickets and online settlement.'
                }
                tone={dashboard.link.status === 'rejected' ? 'danger' : 'info'}
                actionLabel="Open Driver Verification"
                onAction={() => router.push('/transport/link-driver' as never)}
              />
            ) : null}

            <SurfaceCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                {dashboard.driverName || 'Driver Record'}
              </Text>
              <FactRow
                label="License Number"
                value={dashboard.licenseNumberMasked || 'Not linked'}
              />
              <FactRow
                label="Active Tickets"
                value={String(dashboard.counts.activeTickets)}
              />
              <FactRow
                label="Overdue Tickets"
                value={String(dashboard.counts.overdueTickets)}
              />
              <FactRow
                label="Open Contests"
                value={String(dashboard.counts.openContests)}
              />
              <FactRow
                label="Pending Payments"
                value={String(dashboard.counts.pendingPayments)}
              />
            </SurfaceCard>

            <SectionTitle title="Driver Services" />
            {SECTIONS.map(({ title, subtitle, Icon, path }) => (
              <TouchableOpacity
                key={path}
                onPress={() => router.push(path as never)}
                activeOpacity={0.85}
              >
                <SurfaceCard style={styles.menuRow}>
                  <View
                    style={[
                      styles.iconTile,
                      { backgroundColor: palette.accentSurface },
                    ]}
                  >
                    <Icon size={18} color={palette.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>{title}</Text>
                    <Text style={[styles.menuSub, { color: palette.textMuted }]}>
                      {subtitle}
                    </Text>
                  </View>
                  <ChevronRight size={17} color={palette.textMuted} />
                </SurfaceCard>
              </TouchableOpacity>
            ))}

            {dashboard.recentTickets.length > 0 ? (
              <>
                <SectionTitle title="Recent Tickets" />
                {dashboard.recentTickets.map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    onPress={() =>
                      router.push(
                        `/transport/tickets/${encodeURIComponent(ticket.id)}` as never,
                      )
                    }
                  />
                ))}
              </>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 19 },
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
