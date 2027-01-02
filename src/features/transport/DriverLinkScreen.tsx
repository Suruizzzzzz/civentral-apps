import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { pickTransportDocument } from './DocumentUploadPicker';
import { TransportAuthenticationError, transportRepository } from './repository';
import type { DriverLink } from './types';
import { useAutoRefresh } from './use-auto-refresh';
import {
  DatePickerField,
  DocumentUploadField,
  FactRow,
  formatDate,
  formatRecordedValue,
  InfoBanner,
  InputField,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

interface SelectedDoc {
  uri: string;
  name: string;
  mimeType: string;
}

export function DriverLinkScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const latestReq = useRef(0);
  const submittingRef = useRef(false);

  const [link, setLink] = useState<DriverLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [licenseDoc, setLicenseDoc] = useState<SelectedDoc | null>(null);
  const [orcrDoc, setOrcrDoc] = useState<SelectedDoc | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearErr = (field: string) =>
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));

  const load = useCallback(async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
    const req = ++latestReq.current;
    if (mode === 'initial') setLoading(true);
    else if (mode === 'manual') setRefreshing(true);

    try {
      const next = await transportRepository.getDriverLink();
      if (req !== latestReq.current) return;
      setLink(next);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (req !== latestReq.current) return;
      if (err instanceof TransportAuthenticationError) {
        setAuthNeeded(true);
        setError('');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load driver verification status.',
        );
      }
    } finally {
      if (req === latestReq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const hasDraft = Boolean(
    licenseNumber || licenseExpiry || plateNumber || licenseDoc || orcrDoc,
  );
  const editing = !link || link.status === 'not_linked' || link.status === 'rejected';
  useAutoRefresh(
    () => load('background'),
    !submitting && !authNeeded && !(editing && hasDraft),
    true,
  );

  const chooseDocument = async (kind: 'license' | 'orcr') => {
    if (submitting) return;
    try {
      const res = await pickTransportDocument(true);
      if (res.canceled) return;
      const asset = res.assets[0];
      const next = { uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType };
      if (kind === 'license') {
        setLicenseDoc(next);
        clearErr('licenseDoc');
      } else {
        setOrcrDoc(next);
        clearErr('orcrDoc');
      }
    } catch (err) {
      showAppDialog({
        title: 'File Error',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to select file.',
        primaryAction: { label: 'OK' },
      });
    }
  };

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    const errs: Record<string, string> = {};
    if (!licenseNumber.trim()) errs.license = 'Driver license number is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(licenseExpiry)) {
      errs.expiry = 'Select the license expiry date.';
    }
    if (!plateNumber.trim()) errs.plate = 'Plate number is required.';
    if (!licenseDoc) errs.licenseDoc = 'Choose a clear license photo or PDF.';
    if (!orcrDoc) errs.orcrDoc = 'Choose a clear OR/CR photo or PDF.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0 || !licenseDoc || !orcrDoc) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const req = await transportRepository.submitDriverLink({
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiry,
        plateNumber: plateNumber.trim().toUpperCase(),
        evidenceUri: licenseDoc.uri,
        evidenceName: licenseDoc.name,
        evidenceMimeType: licenseDoc.mimeType,
        orcrEvidenceUri: orcrDoc.uri,
        orcrEvidenceName: orcrDoc.name,
        orcrEvidenceMimeType: orcrDoc.mimeType,
      });
      setLink(req);
      showAppDialog({
        title: 'Verification Submitted',
        icon: 'circle-check',
        tone: 'info',
        message: 'Your driver link request has been sent for Vehicle Officer review.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      if (err instanceof TransportAuthenticationError) {
        setAuthNeeded(true);
      } else {
        showAppDialog({
          title: 'Submission Failed',
          icon: 'triangle-alert',
          tone: 'danger',
          message: err instanceof Error ? err.message : 'Unable to submit verification.',
          primaryAction: { label: 'OK' },
        });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport/driver-dashboard' as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar
        title="Driver Verification"
        onBack={handleBack}
        rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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
        ) : loading && !link ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !link ? (
          <InfoBanner
            title="Verification unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : link?.status === 'approved' ? (
          <>
            <InfoBanner
              title="Your driver record is approved"
              message="You can view your private traffic tickets, Payment Orders, and case updates."
              tone="success"
            />
            <SurfaceCard>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Verified Driver Record
              </Text>
              <FactRow label="Driver" value={formatRecordedValue(link.driverName)} />
              <FactRow
                label="License"
                value={formatRecordedValue(link.licenseNumberMasked)}
              />
              <FactRow label="Reference" value={formatRecordedValue(link.requestId)} />
              <FactRow label="Reviewed" value={formatDate(link.reviewedAt, true)} />
            </SurfaceCard>
            <TransportButton
              label="Open Private Driver Dashboard"
              onPress={() => router.replace('/transport/driver-dashboard' as never)}
            />
          </>
        ) : link?.status === 'pending' ? (
          <>
            <InfoBanner
              title="Under Vehicle Officer review"
              message="Private tickets remain hidden until your identity and license match are approved."
              tone="info"
            />
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  Request Details
                </Text>
                <StatusBadge status={link.status} />
              </View>
              <FactRow label="Reference" value={formatRecordedValue(link.requestId)} />
              <FactRow
                label="License"
                value={formatRecordedValue(link.licenseNumberMasked)}
              />
            </SurfaceCard>
          </>
        ) : (
          <>
            {link?.status === 'rejected' ? (
              <InfoBanner
                title="Previous verification returned"
                message={
                  link.reviewNote ||
                  'Please double-check your details and upload clearer copies.'
                }
                tone="danger"
              />
            ) : (
              <InfoBanner
                title="Link your driver record"
                message="Submit your driver's license and vehicle OR/CR once to unlock private violation tracking and online settlement."
                tone="info"
              />
            )}

            <SurfaceCard>
              <InputField
                label="Driver's License Number *"
                value={licenseNumber}
                onChangeText={(t) => {
                  setLicenseNumber(t);
                  clearErr('license');
                }}
                placeholder="e.g., N01-23-456789"
                autoCapitalize="characters"
                error={fieldErrors.license}
              />
              <DatePickerField
                label="License Expiry Date *"
                value={licenseExpiry}
                onChange={(v) => {
                  setLicenseExpiry(v);
                  clearErr('expiry');
                }}
                error={fieldErrors.expiry}
              />
              <InputField
                label="Vehicle Plate Number *"
                value={plateNumber}
                onChangeText={(t) => {
                  setPlateNumber(t);
                  clearErr('plate');
                }}
                placeholder="e.g., ABC 1234"
                autoCapitalize="characters"
                error={fieldErrors.plate}
              />
              <DocumentUploadField
                label="Driver's License Photo / PDF"
                file={
                  licenseDoc
                    ? {
                        uri: licenseDoc.uri,
                        name: licenseDoc.name,
                        type: licenseDoc.mimeType,
                      }
                    : null
                }
                onChoose={() => void chooseDocument('license')}
                onRemove={() => setLicenseDoc(null)}
                error={fieldErrors.licenseDoc}
              />
              <DocumentUploadField
                label="Vehicle OR/CR Photo / PDF"
                file={
                  orcrDoc
                    ? { uri: orcrDoc.uri, name: orcrDoc.name, type: orcrDoc.mimeType }
                    : null
                }
                onChoose={() => void chooseDocument('orcr')}
                onRemove={() => setOrcrDoc(null)}
                error={fieldErrors.orcrDoc}
              />
            </SurfaceCard>

            <TransportButton
              label={submitting ? 'Submitting Verification...' : 'Submit Verification Request'}
              onPress={() => void handleSubmit()}
              loading={submitting}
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
  cardTitle: { fontSize: 15, fontWeight: '700' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
