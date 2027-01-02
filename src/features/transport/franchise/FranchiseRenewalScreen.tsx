import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  getFranchiseApplication,
  submitFranchiseApplication,
  TmmMobileAuthenticationError,
  updateFranchiseApplication,
  type TmmMobileUploadFile,
} from '@/src/services/tmm-mobile-api';
import { pickTransportDocument } from '../DocumentUploadPicker';
import {
  DocumentUploadField,
  FactRow,
  formatDate,
  InfoBanner,
  InputField,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const RENEWAL_DOCS = {
  cpc_certificate: 'CPC / Franchise Certificate',
  or_cr: 'OR/CR',
  insurance_policy: 'Insurance Policy',
  inspection_report: 'Inspection Report',
} as const;

export function FranchiseRenewalScreen() {
  const {
    operator = '',
    franchiseNumber = '',
    currentExpiry = '',
    applicationId = '',
  } = useLocalSearchParams<{
    operator: string;
    franchiseNumber: string;
    currentExpiry?: string;
    applicationId?: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();

  const [notes, setNotes] = useState('');
  const [expiry, setExpiry] = useState(currentExpiry);
  const [documents, setDocuments] = useState<Record<string, TmmMobileUploadFile>>({});
  const [loading, setLoading] = useState(Boolean(applicationId));
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [docErrors, setDocErrors] = useState<Record<string, string>>({});
  const saveLock = useRef(false);
  const opIdRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!applicationId) return;
    setLoading(true);
    try {
      const item = await getFranchiseApplication(applicationId);
      setNotes(item.applicantNotes || '');
      setExpiry(item.currentExpiresAt || currentExpiry);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load renewal.');
      }
    } finally {
      setLoading(false);
    }
  }, [applicationId, currentExpiry]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const chooseDoc = async (docType: string) => {
    try {
      const picked = await pickTransportDocument();
      if (picked.canceled) return;
      const asset = picked.assets[0];
      setDocuments((prev) => ({
        ...prev,
        [docType]: {
          uri: asset.uri,
          name: asset.fileName,
          type: asset.mimeType,
          size: asset.size,
        },
      }));
      setDocErrors((prev) => ({ ...prev, [docType]: '' }));
    } catch (err) {
      showAppDialog({
        title: 'File Error',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to pick document.',
        primaryAction: { label: 'OK' },
      });
    }
  };

  const handleSubmit = async () => {
    if (saveLock.current) return;
    if (!applicationId) {
      const errs: Record<string, string> = {};
      (Object.keys(RENEWAL_DOCS) as (keyof typeof RENEWAL_DOCS)[]).forEach((k) => {
        if (!documents[k]) errs[k] = `Choose ${RENEWAL_DOCS[k]}.`;
      });
      setDocErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }

    saveLock.current = true;
    setSaving(true);
    try {
      const saved = applicationId
        ? await updateFranchiseApplication({
            id: applicationId,
            applicant_notes: notes.trim(),
          })
        : await submitFranchiseApplication(
            {
              operation_id: (opIdRef.current ??= `renewal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
              operator_number: operator,
              application_type: 'renewal',
              franchise_number: franchiseNumber,
              applicant_notes: notes.trim(),
            },
            documents,
          );
      router.replace(
        `/transport/franchise/applications/${encodeURIComponent(
          saved.id,
        )}?operator=${encodeURIComponent(operator)}` as never,
      );
    } catch (err) {
      showAppDialog({
        title: 'Renewal Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to submit renewal.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/franchise?operator=${encodeURIComponent(operator)}` as never,
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar title="Franchise Renewal" onBack={handleBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load()} />
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error ? (
          <InfoBanner
            title="Renewal unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load()}
          />
        ) : (
          <>
            <SurfaceCard>
              <Text style={[styles.title, { color: palette.text }]}>
                {franchiseNumber || 'Franchise Renewal'}
              </Text>
              <FactRow label="Operator #" value={operator} />
              <FactRow label="Current Expiry" value={formatDate(expiry)} />
            </SurfaceCard>

            <SurfaceCard>
              <InputField
                label="Renewal Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </SurfaceCard>

            {!applicationId ? (
              <SurfaceCard>
                <Text style={[styles.label, { color: palette.text }]}>
                  Required Renewal Documents
                </Text>
                {(
                  Object.entries(RENEWAL_DOCS) as [
                    keyof typeof RENEWAL_DOCS,
                    string,
                  ][]
                ).map(([key, label]) => (
                  <DocumentUploadField
                    key={key}
                    label={label}
                    file={documents[key] ?? null}
                    onChoose={() => void chooseDoc(key)}
                    error={docErrors[key]}
                  />
                ))}
              </SurfaceCard>
            ) : null}

            <TransportButton
              label={saving ? 'Submitting Renewal...' : 'Submit Franchise Renewal'}
              loading={saving}
              onPress={() => void handleSubmit()}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700' },
});
