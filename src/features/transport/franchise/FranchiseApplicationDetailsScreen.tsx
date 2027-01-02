import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  changeFranchiseApplicationStatus,
  getFranchiseApplication,
  getTmmMobileMediaHeaders,
  resolveTmmMobileMediaUrl,
  TmmMobileAuthenticationError,
  uploadFranchiseDocument,
  type FranchiseApplicationDetails,
} from '@/src/services/tmm-mobile-api';
import { pickTransportDocument } from '../DocumentUploadPicker';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  DocumentPreviewRow,
  DocumentUploadField,
  FactRow,
  formatDate,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const DOC_LABELS: Record<string, string> = {
  cpc_certificate: 'CPC / Franchise Certificate',
  or_cr: 'OR/CR',
  insurance_policy: 'Insurance Policy',
  inspection_report: 'Inspection Report',
};

export function FranchiseApplicationDetailsScreen() {
  const { operator = '', id = '' } = useLocalSearchParams<{
    operator?: string;
    id: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [item, setItem] = useState<FranchiseApplicationDetails | null>(null);
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const busyRef = useRef(false);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const app = await getFranchiseApplication(id);
        const h = await getTmmMobileMediaHeaders().catch(() => null);
        setItem(app);
        setHeaders(h);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load franchise application.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id],
  );

  useAutoRefresh(() => load('background'), !busy && !authNeeded, true);

  const editable = item?.status === 'needs_revision';

  const handleUpload = async (docType: string) => {
    if (busyRef.current || !editable) return;
    busyRef.current = true;
    setBusy(docType);
    try {
      const picked = await pickTransportDocument();
      if (picked.canceled) return;
      const asset = picked.assets[0];
      await uploadFranchiseDocument(id, docType, {
        uri: asset.uri,
        name: asset.fileName,
        type: asset.mimeType,
        size: asset.size,
      });
      await load('manual');
    } catch (err) {
      showAppDialog({
        title: 'Upload Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to upload file.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const handleStatusChange = async (action: 'submit' | 'cancel') => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(action);
    try {
      await changeFranchiseApplicationStatus(id, action);
      await load('manual');
    } catch (err) {
      showAppDialog({
        title: 'Action Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to update application.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/franchise?operator=${encodeURIComponent(
          item?.operatorNumber || operator,
        )}` as never,
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={item ? item.applicationNumber : 'Franchise Application'}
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
            title="Application unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : item ? (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {item.applicationNumber}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <FactRow
                label="Type"
                value={item.applicationType.toUpperCase()}
              />
              <FactRow label="Business" value={item.businessName} />
              <FactRow
                label="Route"
                value={`${item.route.code} · ${item.route.name}`}
              />
              <FactRow
                label="Vehicle Type"
                value={item.vehicleType.name}
              />
              <FactRow
                label="Requested Units"
                value={String(item.requestedUnits)}
              />
              <FactRow label="Submitted" value={formatDate(item.submittedAt, true)} />
            </SurfaceCard>

            {item.reviewNotes ? (
              <InfoBanner
                title="Officer Review Notes"
                message={item.reviewNotes}
                tone={item.status === 'needs_revision' ? 'warning' : 'info'}
              />
            ) : null}

            <SurfaceCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Application Documents
              </Text>
              {item.documents.map((doc) => {
                const url = resolveTmmMobileMediaUrl(
                  `/mobile/operator/franchise-documents.php?id=${encodeURIComponent(doc.id)}`,
                );
                if (editable) {
                  return (
                    <DocumentUploadField
                      key={doc.id}
                      label={DOC_LABELS[doc.type] || doc.type}
                      busy={busy === doc.type}
                      file={{
                        uri: url,
                        name: doc.name,
                        type: doc.mimeType,
                        headers: headers ?? undefined,
                      }}
                      onChoose={() => void handleUpload(doc.type)}
                    />
                  );
                }
                return (
                  <DocumentPreviewRow
                    key={doc.id}
                    label={DOC_LABELS[doc.type] || doc.type}
                    doc={{
                      uri: url,
                      name: doc.name,
                      type: doc.mimeType,
                      headers: headers ?? undefined,
                    }}
                  />
                );
              })}
            </SurfaceCard>

            {editable ? (
              <TransportButton
                label={busy === 'submit' ? 'Resubmitting...' : 'Resubmit for Review'}
                loading={busy === 'submit'}
                onPress={() => void handleStatusChange('submit')}
              />
            ) : null}

            {['pending', 'needs_revision'].includes(item.status) ? (
              <TransportButton
                label="Cancel Application"
                variant="danger"
                loading={busy === 'cancel'}
                onPress={() => void handleStatusChange('cancel')}
              />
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
  title: { fontSize: 16, fontWeight: '700', flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
});
