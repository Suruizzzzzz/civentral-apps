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
  changePuvSubmissionStatus,
  getPuvSubmission,
  getTmmMobileMediaHeaders,
  resolveTmmMobileMediaUrl,
  TmmMobileAuthenticationError,
  uploadPuvSubmissionDocument,
  type PuvSubmissionDetails,
  type PuvSubmissionType,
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

const REQUIRED_DOCS: Record<PuvSubmissionType, string[]> = {
  operator_profile: ['operator_identity', 'government_id', 'business_registration'],
  new_vehicle: ['official_receipt', 'certificate_registration'],
  registration_update: ['official_receipt', 'certificate_registration'],
};

const DOC_LABELS: Record<string, string> = {
  operator_identity: 'Proof of operator identity or authority',
  government_id: 'Government-issued ID',
  business_registration: 'Business registration',
  official_receipt: 'Official Receipt',
  certificate_registration: 'Certificate of Registration',
};

export function SubmissionDetailsScreen() {
  const { operator = '', id = '' } = useLocalSearchParams<{
    operator?: string;
    id: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [item, setItem] = useState<PuvSubmissionDetails | null>(null);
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
        const sub = await getPuvSubmission(id);
        const h = await getTmmMobileMediaHeaders().catch(() => null);
        setItem(sub);
        setHeaders(h);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load application.',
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

  const editable = item ? ['draft', 'needs_revision'].includes(item.status) : false;
  const required = item ? REQUIRED_DOCS[item.type] : [];

  const handleUpload = async (docType: string) => {
    if (busyRef.current || !editable) return;
    busyRef.current = true;
    setBusy(docType);
    try {
      const picked = await pickTransportDocument();
      if (picked.canceled) return;
      const asset = picked.assets[0];
      await uploadPuvSubmissionDocument(id, docType, {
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
      await changePuvSubmissionStatus(id, action);
      await load('manual');
      showAppDialog({
        title: action === 'submit' ? 'Submitted for Review' : 'Application Cancelled',
        icon: 'circle-check',
        tone: 'info',
        message:
          action === 'submit'
            ? 'Your application is now waiting for Records Officer review.'
            : 'This application has been cancelled.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      showAppDialog({
        title: 'Action Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to update status.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const missingRequired = required.some(
    (docType) => !item?.documents.some((d) => d.type === docType),
  );

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/puv?operator=${encodeURIComponent(
          item?.operatorNumber || operator,
        )}` as never,
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={item ? item.submissionNumber : 'Application Details'}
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
                  {item.type.replaceAll('_', ' ').toUpperCase()}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <FactRow label="Reference" value={item.submissionNumber} />
              {item.businessName ? (
                <FactRow label="Business" value={item.businessName} />
              ) : null}
              <FactRow label="Updated" value={formatDate(item.updatedAt, true)} />
            </SurfaceCard>

            <SurfaceCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Submitted Details
              </Text>
              {Object.entries(item.proposed).map(([k, v]) => (
                <FactRow
                  key={k}
                  label={k.replaceAll('_', ' ')}
                  value={v === null || v === undefined ? 'Not recorded' : String(v)}
                />
              ))}
            </SurfaceCard>

            <SurfaceCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Required Documents
              </Text>
              {required.map((docType) => {
                const uploaded = item.documents.find((d) => d.type === docType);
                const docUri = uploaded
                  ? resolveTmmMobileMediaUrl(
                      `/mobile/operator/documents.php?id=${encodeURIComponent(uploaded.id)}`,
                    )
                  : '';
                if (editable) {
                  return (
                    <DocumentUploadField
                      key={docType}
                      label={DOC_LABELS[docType] || docType}
                      busy={busy === docType}
                      file={
                        uploaded
                          ? {
                              uri: docUri,
                              name: uploaded.name,
                              type: uploaded.mimeType,
                              headers: headers ?? undefined,
                            }
                          : null
                      }
                      onChoose={() => void handleUpload(docType)}
                    />
                  );
                }
                return uploaded ? (
                  <DocumentPreviewRow
                    key={docType}
                    label={DOC_LABELS[docType] || docType}
                    doc={{
                      uri: docUri,
                      name: uploaded.name,
                      type: uploaded.mimeType,
                      headers: headers ?? undefined,
                    }}
                  />
                ) : (
                  <FactRow
                    key={docType}
                    label={DOC_LABELS[docType] || docType}
                    value="Not uploaded"
                  />
                );
              })}
            </SurfaceCard>

            {editable ? (
              <TransportButton
                label={busy === 'submit' ? 'Submitting...' : 'Submit for Review'}
                disabled={missingRequired || Boolean(busy)}
                loading={busy === 'submit'}
                onPress={() => void handleStatusChange('submit')}
              />
            ) : null}

            {['draft', 'pending_review', 'needs_revision'].includes(item.status) ? (
              <TransportButton
                label="Cancel Application"
                variant="danger"
                disabled={Boolean(busy)}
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
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
});
