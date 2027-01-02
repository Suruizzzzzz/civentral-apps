import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  approvalSummaryPdfUrl,
  getOwnedPuv,
  getOwnedPuvQr,
  resolveTmmMobileMediaUrl,
  TmmMobileAuthenticationError,
  type PuvOwnedVehicle,
  type PuvQrStatus,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

export function ApprovedPuvScreen() {
  const { operator = '', id = '' } = useLocalSearchParams<{
    operator: string;
    id: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [item, setItem] = useState<PuvOwnedVehicle | null>(null);
  const [qr, setQr] = useState<PuvQrStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const [vehicle, status] = await Promise.all([
          getOwnedPuv(operator, id),
          getOwnedPuvQr(operator, id),
        ]);
        setItem(vehicle);
        setQr(status);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load PUV details.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, operator],
  );

  useAutoRefresh(() => load('background'), !authNeeded, true);

  const labelUrl = qr?.labelPath ? resolveTmmMobileMediaUrl(qr.labelPath) : null;
  const openPdf = async (download = false) => {
    if (!qr?.qrCode) return;
    try {
      const url = approvalSummaryPdfUrl('puv', qr.qrCode, download);
      if (download) await Linking.openURL(url);
      else await WebBrowser.openBrowserAsync(url);
    } catch {
      showAppDialog({
        title: 'PDF Unavailable',
        icon: 'triangle-alert',
        tone: 'danger',
        message: 'Unable to open approval summary PDF.',
        primaryAction: { label: 'OK' },
      });
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/puv/vehicles?operator=${encodeURIComponent(operator)}` as never,
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={item ? item.plateNumber : 'Vehicle Details'}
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
        ) : loading && !item ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !item ? (
          <InfoBanner
            title="PUV unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : item && qr ? (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {item.plateNumber}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <FactRow
                label="Vehicle Type"
                value={item.vehicleType.name || 'PUV'}
              />
              <FactRow
                label="Brand & Model"
                value={[item.make, item.model].filter(Boolean).join(' ') || 'Not recorded'}
              />
              <FactRow
                label="Year / Color"
                value={[item.modelYear, item.color].filter(Boolean).join(' · ') || 'Not recorded'}
              />
              <FactRow label="Engine #" value={item.engineNumber || 'Not recorded'} />
              <FactRow label="Chassis #" value={item.chassisNumber || 'Not recorded'} />
              <FactRow label="OR/CR Ref" value={item.orCrReference || 'Not recorded'} />
              <FactRow
                label="Reg. Expires"
                value={formatDate(item.registrationExpiry)}
              />
              <FactRow label="Driver" value={item.driverName || 'Not assigned'} />
              <FactRow
                label="Franchise"
                value={
                  item.franchise
                    ? `${item.franchise.number} · ${item.franchise.status}`
                    : 'Not linked'
                }
              />
            </SurfaceCard>

            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  Public QR Verification
                </Text>
                <StatusBadge
                  status={qr.passesPublicVerification ? 'verified' : qr.verificationStatus}
                />
              </View>
              {qr.hasActiveQr && labelUrl ? (
                <>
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
                        `${labelUrl}${sep}format=png&download=1&label=full&v=${Date.now()}`,
                      );
                    }}
                  />
                </>
              ) : null}
              {item.hasApprovalPdf && qr.qrCode ? (
                <TransportButton
                  label="View Approval Summary (PDF)"
                  onPress={() => void openPdf(false)}
                />
              ) : null}
            </SurfaceCard>

            <TransportButton
              label="Update OR/CR Registration"
              variant="secondary"
              onPress={() =>
                router.push(
                  `/transport/puv/update-registration?operator=${encodeURIComponent(
                    operator,
                  )}&vehicleId=${encodeURIComponent(id)}` as never,
                )
              }
            />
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
  qrImage: {
    width: '100%',
    aspectRatio: 720 / 1040,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
});
