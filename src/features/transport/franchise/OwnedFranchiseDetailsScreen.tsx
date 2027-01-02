import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  approvalSummaryPdfUrl,
  assignFranchiseUnit,
  getOwnedFranchise,
  releaseFranchiseUnit,
  resolveTmmMobileMediaUrl,
  TmmMobileAuthenticationError,
  type OwnedFranchiseDetails,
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

export function OwnedFranchiseDetailsScreen() {
  const { id = '', operator = '' } = useLocalSearchParams<{
    id?: string;
    operator?: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [record, setRecord] = useState<OwnedFranchiseDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const loadLock = useRef(false);

  const load = useCallback(
    async (refresh = false, silent = false) => {
      if (!id || !operator || loadLock.current) return;
      loadLock.current = true;
      if (refresh) setRefreshing(true);
      else if (!silent) setLoading(true);
      try {
        setRecord(await getOwnedFranchise(operator, id));
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load franchise details.',
          );
        }
      } finally {
        loadLock.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, operator],
  );

  useAutoRefresh(() => load(false, true), !authNeeded, true);

  const handleAssign = async (vehicleId: string) => {
    setBusyId(vehicleId);
    try {
      await assignFranchiseUnit(operator, id, vehicleId);
      await load(true);
    } catch (err) {
      showAppDialog({
        title: 'Assignment Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to assign unit.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRelease = (assignmentId: string, plateNumber: string) => {
    showAppDialog({
      title: 'Release Authorized Unit?',
      icon: 'triangle-alert',
      tone: 'warning',
      message: `${plateNumber} will no longer use this franchise.`,
      primaryAction: {
        label: 'Release Unit',
        onPress: () => {
          setBusyId(assignmentId);
          void releaseFranchiseUnit(operator, assignmentId)
            .then(() => load(true))
            .finally(() => setBusyId(null));
        },
      },
      secondaryAction: { label: 'Keep Unit', variant: 'secondary' },
    });
  };

  const labelUrl = record?.qrLabelPath
    ? resolveTmmMobileMediaUrl(record.qrLabelPath)
    : null;

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/franchise?operator=${encodeURIComponent(operator)}` as never,
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={record ? record.franchiseNumber : 'Franchise Details'}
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
        ) : loading && !record ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !record ? (
          <InfoBanner
            title="Franchise unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load(false)}
          />
        ) : record ? (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {record.franchiseNumber}
                </Text>
                <StatusBadge status={record.status} />
              </View>
              <FactRow
                label="Route"
                value={
                  record.route
                    ? `${record.route.code} · ${record.route.name}`
                    : 'Not recorded'
                }
              />
              <FactRow
                label="Vehicle Type"
                value={record.vehicleType?.name || 'Not recorded'}
              />
              <FactRow
                label="Authorized Units"
                value={`${record.assignedUnits} / ${record.authorizedUnits}`}
              />
              <FactRow label="Issued" value={formatDate(record.issuedAt)} />
              <FactRow label="Expires" value={formatDate(record.expiresAt)} />
              {record.hasApprovalPdf && record.qrCode ? (
                <TransportButton
                  label="View Approval Summary (PDF)"
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(
                      approvalSummaryPdfUrl('franchise', record.qrCode!, false),
                    )
                  }
                />
              ) : null}
            </SurfaceCard>

            {record.hasActiveQr && labelUrl ? (
              <SurfaceCard>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  Official Franchise QR Label
                </Text>
                <Image
                  source={{ uri: labelUrl }}
                  style={styles.qrImage}
                  contentFit="contain"
                />
                <TransportButton
                  label="Save QR Image"
                  variant="secondary"
                  onPress={() => {
                    const sep = labelUrl.includes('?') ? '&' : '?';
                    void Linking.openURL(
                      `${labelUrl}${sep}format=png&download=1&v=${Date.now()}`,
                    );
                  }}
                />
              </SurfaceCard>
            ) : null}

            <SectionTitle title={`Assigned Units (${record.vehicles.length})`} />
            {record.vehicles.length === 0 ? (
              <SurfaceCard>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  No vehicles assigned to this franchise yet.
                </Text>
              </SurfaceCard>
            ) : (
              record.vehicles.map((v) => (
                <SurfaceCard key={v.assignmentId}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {v.plateNumber}
                    </Text>
                    <StatusBadge status={v.status} />
                  </View>
                  <FactRow
                    label="Make / Model"
                    value={[v.make, v.model].filter(Boolean).join(' ') || 'Not recorded'}
                  />
                  <TransportButton
                    label="Release Unit"
                    variant="secondary"
                    loading={busyId === v.assignmentId}
                    onPress={() => handleRelease(v.assignmentId, v.plateNumber)}
                  />
                </SurfaceCard>
              ))
            )}

            {record.candidateVehicles.length > 0 &&
            record.assignedUnits < record.authorizedUnits ? (
              <>
                <SectionTitle title="Available PUVs to Assign" />
                <SurfaceCard>
                  <View style={styles.chipWrap}>
                    {record.candidateVehicles.map((v) => (
                      <TouchableOpacity
                        key={v.id}
                        disabled={Boolean(busyId)}
                        onPress={() => void handleAssign(v.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: palette.accentSurface,
                            borderColor: palette.accentBorder,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: palette.accent,
                          }}
                        >
                          Assign {v.plateNumber}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </SurfaceCard>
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 17, fontWeight: '800' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  qrImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
});
