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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getMyFranchises,
  getOperatorAccountLinks,
  TmmMobileAuthenticationError,
  type MyFranchiseDashboard,
  type OperatorAccountLink,
  type OwnedFranchise,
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
  TransportButton,
  TransportTopBar,
} from '../transportUi';

function isRenewalEligible(expiresAt: string): boolean {
  const expiration = new Date(`${expiresAt}T00:00:00Z`);
  if (Number.isNaN(expiration.getTime())) return false;
  const horizon = new Date();
  horizon.setUTCFullYear(horizon.getUTCFullYear() + 1);
  return expiration <= horizon;
}

export function MyFranchiseScreen() {
  const { operator = '' } = useLocalSearchParams<{ operator?: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [links, setLinks] = useState<OperatorAccountLink[]>([]);
  const [selected, setSelected] = useState(operator);
  const [dashboard, setDashboard] = useState<MyFranchiseDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const selectedRef = useRef(operator);
  const busyRef = useRef(false);

  const load = useCallback(async (refresh = false, silent = false) => {
    if (busyRef.current) return;
    busyRef.current = true;
    if (refresh) setRefreshing(true);
    else if (!silent) setLoading(true);
    try {
      const nextLinks = await getOperatorAccountLinks();
      setLinks(nextLinks);
      const approved = nextLinks.filter((l) => l.status === 'approved' && l.operator);
      const opNum = approved.some(
        (l) => l.operator?.operatorNumber === selectedRef.current,
      )
        ? selectedRef.current
        : approved[0]?.operator?.operatorNumber || '';
      if (opNum) {
        const nextDash = await getMyFranchises(opNum);
        selectedRef.current = opNum;
        setSelected(opNum);
        setDashboard(nextDash);
      } else {
        setDashboard(null);
      }
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to load franchise records.',
        );
      }
    } finally {
      busyRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useAutoRefresh(() => load(false, true), !authNeeded, true);

  const openRenewal = (item: OwnedFranchise) => {
    const existing = dashboard?.applications.find(
      (a) =>
        a.type === 'renewal' &&
        a.franchiseNumber === item.franchiseNumber &&
        ['pending', 'needs_revision'].includes(a.status),
    );
    if (existing?.id) {
      router.push(
        `/transport/franchise/applications/${encodeURIComponent(
          existing.id,
        )}?operator=${encodeURIComponent(selected)}` as never,
      );
      return;
    }
    router.push(
      `/transport/franchise/renewal?operator=${encodeURIComponent(
        selected,
      )}&franchiseNumber=${encodeURIComponent(
        item.franchiseNumber,
      )}&currentExpiry=${encodeURIComponent(item.expiresAt)}` as never,
    );
  };

  const approvedOps = links.filter((l) => l.status === 'approved' && l.operator);
  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="Franchise Management"
        onBack={handleBack}
        rightAction={{ onPress: () => void load(true), busy: refreshing }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={palette.accent}
            />
          )
        }
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load(false)} />
        ) : loading && !dashboard && links.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !dashboard ? (
          <InfoBanner
            title="Franchise Management unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load(false)}
          />
        ) : !dashboard ? (
          <InfoBanner
            title="Complete operator registration first"
            message="An approved PUV operator account is required before managing or applying for a franchise."
            tone="info"
            actionLabel="Open PUV Management"
            onAction={() => router.push('/transport/puv' as never)}
          />
        ) : (
          <>
            {approvedOps.length > 1 ? (
              <SurfaceCard>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  Select Operator Business
                </Text>
                <View style={styles.chipRow}>
                  {approvedOps.map((l) => {
                    const opNum = l.operator!.operatorNumber;
                    const active = opNum === selected;
                    return (
                      <TouchableOpacity
                        key={l.linkId}
                        onPress={() => {
                          selectedRef.current = opNum;
                          setSelected(opNum);
                          void load(true);
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? palette.accentFill
                              : palette.bg,
                            borderColor: active
                              ? palette.accentFill
                              : palette.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: active ? palette.accentText : palette.text,
                          }}
                        >
                          {l.operator!.businessName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </SurfaceCard>
            ) : null}

            <SurfaceCard>
              <Text style={[styles.title, { color: palette.text }]}>
                {dashboard.operator.businessName}
              </Text>
              <FactRow label="Operator #" value={dashboard.operator.operatorNumber} />
              <FactRow label="Total Franchises" value={String(dashboard.summary.total)} />
              <FactRow label="Active" value={String(dashboard.summary.active)} />
              <FactRow
                label="Expiring Soon"
                value={String(dashboard.summary.expiringSoon)}
              />
            </SurfaceCard>

            <TransportButton
              label="Apply for New Franchise"
              onPress={() =>
                router.push(
                  `/transport/franchise/application?operator=${encodeURIComponent(selected)}` as never,
                )
              }
            />

            <SectionTitle title={`Franchises (${dashboard.items.length})`} />
            {dashboard.items.length === 0 ? (
              <SurfaceCard>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  No approved franchises linked yet. Apply above to submit a franchise request.
                </Text>
              </SurfaceCard>
            ) : (
              dashboard.items.map((item) => (
                <SurfaceCard key={item.id}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: palette.text }]}>
                      {item.franchiseNumber}
                    </Text>
                    <StatusBadge status={item.status} />
                  </View>
                  <FactRow
                    label="Route"
                    value={item.route ? `${item.route.code} · ${item.route.name}` : 'Not linked'}
                  />
                  <FactRow
                    label="Units"
                    value={`${item.assignedUnits} / ${item.authorizedUnits} assigned`}
                  />
                  <FactRow label="Expires" value={formatDate(item.expiresAt)} />
                  <View style={styles.actions}>
                    <TransportButton
                      label="View Franchise & Units"
                      onPress={() =>
                        router.push(
                          `/transport/franchise/${encodeURIComponent(
                            item.id,
                          )}?operator=${encodeURIComponent(selected)}` as never,
                        )
                      }
                    />
                    {isRenewalEligible(item.expiresAt) ? (
                      <TransportButton
                        label="Renew / Continue Renewal"
                        variant="secondary"
                        onPress={() => openRenewal(item)}
                      />
                    ) : null}
                  </View>
                </SurfaceCard>
              ))
            )}

            {dashboard.applications.length > 0 ? (
              <>
                <SectionTitle
                  title={`Franchise Applications (${dashboard.applications.length})`}
                />
                {dashboard.applications.map((app, i) => (
                  <TouchableOpacity
                    key={app.id || `${app.applicationNumber}-${i}`}
                    disabled={!app.id}
                    onPress={() => {
                      if (app.id) {
                        router.push(
                          `/transport/franchise/applications/${encodeURIComponent(
                            app.id,
                          )}?operator=${encodeURIComponent(selected)}` as never,
                        );
                      }
                    }}
                    activeOpacity={0.85}
                  >
                    <SurfaceCard style={styles.appRow}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.rowBetween}>
                          <Text style={[styles.code, { color: palette.accent }]}>
                            {app.applicationNumber}
                          </Text>
                          <StatusBadge status={app.status} />
                        </View>
                        <Text style={[styles.body, { color: palette.textMuted }]}>
                          {app.type.toUpperCase()} · Submitted {formatDate(app.submittedAt)}
                        </Text>
                      </View>
                      <ChevronRight size={17} color={palette.textMuted} />
                    </SurfaceCard>
                  </TouchableOpacity>
                ))}
              </>
            ) : null}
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
  label: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  title: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  code: { fontSize: 13, fontWeight: '700' },
  actions: { gap: 8, marginTop: 4 },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
