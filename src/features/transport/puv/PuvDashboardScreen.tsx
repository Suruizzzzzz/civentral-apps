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
import {
  Building2,
  Bus,
  ChevronRight,
  FileText,
  MapPin,
  Users,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getOperatorAccountLinks,
  getPuvOperatorProfile,
  getPuvSubmissions,
  getPuvViolations,
  TmmMobileAuthenticationError,
  type OperatorAccountLink,
  type PuvOperatorProfile,
  type PuvSubmissionSummary,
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

const RECORD_SECTIONS = [
  {
    title: 'Operator Profile',
    detail: 'Business details and profile changes',
    Icon: Building2,
    path: '/transport/puv/profile',
  },
  {
    title: 'My PUVs',
    detail: 'Vehicles and registration documents',
    Icon: Bus,
    path: '/transport/puv/vehicles',
  },
  {
    title: 'PUV Drivers',
    detail: 'Driver registration and vehicle assignments',
    Icon: Users,
    path: '/transport/puv/drivers',
  },
  {
    title: 'PUV Routes',
    detail: 'Route submissions and approval status',
    Icon: MapPin,
    path: '/transport/puv/routes',
  },
] as const;

export function PuvDashboardScreen() {
  const { operator = '' } = useLocalSearchParams<{ operator?: string }>();
  const router = useRouter();
  const { palette } = useTheme();

  const [links, setLinks] = useState<OperatorAccountLink[]>([]);
  const [selected, setSelected] = useState(operator);
  const [profile, setProfile] = useState<PuvOperatorProfile | null>(null);
  const [submissions, setSubmissions] = useState<PuvSubmissionSummary[]>([]);
  const [violationCount, setViolationCount] = useState(0);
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
      const current = selectedRef.current;
      const opNumber = approved.some((l) => l.operator?.operatorNumber === current)
        ? current
        : approved[0]?.operator?.operatorNumber || '';

      if (opNumber) {
        const [nextProfile, nextSubmissions, nextViolations] = await Promise.all([
          getPuvOperatorProfile(opNumber),
          getPuvSubmissions(opNumber),
          getPuvViolations(opNumber),
        ]);
        setProfile(nextProfile);
        setSubmissions(nextSubmissions.items);
        setViolationCount(nextViolations.summary.total);
      } else {
        setProfile(null);
        setSubmissions([]);
        setViolationCount(0);
      }
      selectedRef.current = opNumber;
      setSelected(opNumber);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to load PUV Management.',
        );
      }
    } finally {
      busyRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useAutoRefresh(() => load(false, true), !authNeeded, true);

  const switchOperator = async (operatorNumber: string) => {
    selectedRef.current = operatorNumber;
    setSelected(operatorNumber);
    await load(true);
  };

  const approvedLinks = links.filter((l) => l.status === 'approved' && l.operator);
  const pendingReg = links.find((l) => l.status === 'pending' && l.registrationSubmissionId);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="PUV Operator Portal"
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
        ) : loading && !profile && links.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && links.length === 0 ? (
          <InfoBanner
            title="PUV Management unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load(false)}
          />
        ) : !profile ? (
          <>
            {pendingReg ? (
              <InfoBanner
                title="Operator registration pending review"
                message={`Business: ${pendingReg.registrationBusinessName || 'Submitted registration'}.`}
                tone="info"
                actionLabel="View Registration"
                onAction={() =>
                  router.push(
                    `/transport/puv/submissions/${encodeURIComponent(
                      pendingReg.registrationSubmissionId!,
                    )}?section=operator&mode=registration` as never,
                  )
                }
              />
            ) : (
              <InfoBanner
                title="Complete Operator Registration"
                message="Register your PUV operator profile once before adding vehicles, routes, drivers, or franchise applications."
                tone="info"
                actionLabel="Register as Operator"
                onAction={() =>
                  router.push('/transport/puv/profile?mode=registration' as never)
                }
              />
            )}
          </>
        ) : (
          <>
            {approvedLinks.length > 1 ? (
              <SurfaceCard>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  Select Operator Business
                </Text>
                <View style={styles.opList}>
                  {approvedLinks.map((link) => {
                    const opNum = link.operator!.operatorNumber;
                    const active = opNum === selected;
                    return (
                      <TouchableOpacity
                        key={link.linkId}
                        onPress={() => void switchOperator(opNum)}
                        style={[
                          styles.opChip,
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
                          {link.operator!.businessName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </SurfaceCard>
            ) : null}

            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {profile.businessName}
                </Text>
                <StatusBadge status={profile.status} />
              </View>
              <FactRow label="Operator Number" value={profile.operatorNumber} />
              <FactRow
                label="Active PUVs"
                value={`${profile.counts.activePuvs} / ${profile.counts.totalPuvs}`}
              />
              <FactRow
                label="Pending Applications"
                value={String(profile.counts.pendingSubmissions)}
              />
              <FactRow
                label="Needs Revision"
                value={String(profile.counts.needsRevision)}
              />
              <FactRow label="Violations" value={String(violationCount)} />
            </SurfaceCard>

            <SectionTitle title="Operator Tools" />
            {RECORD_SECTIONS.map(({ title, detail, Icon, path }) => (
              <TouchableOpacity
                key={path}
                onPress={() =>
                  router.push(`${path}?operator=${encodeURIComponent(selected)}` as never)
                }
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
                      {detail}
                    </Text>
                  </View>
                  <ChevronRight size={17} color={palette.textMuted} />
                </SurfaceCard>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              onPress={() =>
                router.push(
                  `/transport/puv/violations?operator=${encodeURIComponent(selected)}` as never,
                )
              }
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
                    Operator Violations ({violationCount})
                  </Text>
                  <Text style={[styles.menuSub, { color: palette.textMuted }]}>
                    Tickets, evidence, and Payment Orders
                  </Text>
                </View>
                <ChevronRight size={17} color={palette.textMuted} />
              </SurfaceCard>
            </TouchableOpacity>

            <TransportButton
              label="Open Franchise Management"
              variant="secondary"
              onPress={() =>
                router.push(
                  `/transport/franchise?operator=${encodeURIComponent(selected)}` as never,
                )
              }
            />

            {submissions.length > 0 ? (
              <>
                <SectionTitle title={`Recent Applications (${submissions.length})`} />
                {submissions.slice(0, 6).map((sub) => (
                  <TouchableOpacity
                    key={sub.id}
                    onPress={() =>
                      router.push(
                        `/transport/puv/submissions/${encodeURIComponent(
                          sub.id,
                        )}?operator=${encodeURIComponent(selected)}` as never,
                      )
                    }
                    activeOpacity={0.85}
                  >
                    <SurfaceCard>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.subNum, { color: palette.accent }]}>
                          {sub.submissionNumber}
                        </Text>
                        <StatusBadge status={sub.status} />
                      </View>
                      <Text style={[styles.menuTitle, { color: palette.text }]}>
                        {sub.type.replaceAll('_', ' ').toUpperCase()}
                      </Text>
                      <Text style={[styles.menuSub, { color: palette.textMuted }]}>
                        Updated {formatDate(sub.updatedAt, true)}
                      </Text>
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
  opList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  title: { fontSize: 16, fontWeight: '700', flex: 1 },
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
  subNum: { fontSize: 12, fontWeight: '700' },
});
