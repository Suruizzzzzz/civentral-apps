import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/src/context/ThemeContext';
import { TmmMobileAuthenticationError } from '@/src/services/tmm-mobile-api';
import {
  citizenTransportService,
  type CitizenComplaintCategory,
  type CitizenComplaintEvidence,
  type CitizenComplaintSubmissionResult,
} from './citizen-transport-service';
import {
  DocumentUploadField,
  InfoBanner,
  InputField,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

const CATEGORIES: { id: CitizenComplaintCategory; label: string }[] = [
  { id: 'puv', label: 'PUV' },
  { id: 'franchise', label: 'Franchise' },
  { id: 'route', label: 'Route' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'parking', label: 'Parking' },
  { id: 'violation', label: 'Violation' },
  { id: 'other', label: 'Other' },
];

const REFERENCE_HINTS: Record<
  CitizenComplaintCategory,
  { label: string; placeholder: string }
> = {
  puv: { label: 'Plate or PUV number', placeholder: 'e.g., ABC 1234' },
  franchise: { label: 'Franchise number', placeholder: 'e.g., FRN-2026-001' },
  route: { label: 'Route or route code', placeholder: 'e.g., RT-01' },
  terminal: { label: 'Terminal name or code', placeholder: 'e.g., TRM-CENTRAL' },
  parking: { label: 'Parking area or code', placeholder: 'e.g., PRK-01' },
  violation: { label: 'Plate or ticket reference', placeholder: 'e.g., ABC 1234' },
  other: {
    label: 'Related reference (optional)',
    placeholder: 'Add a plate, franchise, or terminal reference',
  },
};

const MAX_BYTES = 8 * 1024 * 1024;

function supportedImageMime(
  mime?: string | null,
  fileName?: string | null,
): 'image/jpeg' | 'image/png' | null {
  const m = mime?.toLowerCase();
  if (m === 'image/jpeg' || m === 'image/jpg') return 'image/jpeg';
  if (m === 'image/png') return 'image/png';
  const f = fileName?.toLowerCase();
  if (f?.endsWith('.jpg') || f?.endsWith('.jpeg')) return 'image/jpeg';
  if (f?.endsWith('.png')) return 'image/png';
  return null;
}

export function CitizenComplaintForm({
  onSubmitted,
  onCancel,
}: {
  onSubmitted: (result: CitizenComplaintSubmissionResult) => void;
  onCancel: () => void;
}) {
  const { palette } = useTheme();
  const [category, setCategory] = useState<CitizenComplaintCategory>('puv');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [reportedReference, setReportedReference] = useState('');
  const [locationName, setLocationName] = useState('');
  const [evidence, setEvidence] = useState<CitizenComplaintEvidence | null>(null);
  const [selectingEvidence, setSelectingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ subject?: string; details?: string }>({});
  const [submitError, setSubmitError] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);

  const chooseEvidence = async () => {
    if (submitting || selectingEvidence) return;
    setSelectingEvidence(true);
    setEvidenceError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_BYTES) {
        setEvidenceError('Choose an image no larger than 8 MB.');
        return;
      }
      const mimeType = supportedImageMime(asset.mimeType, asset.fileName || asset.uri);
      if (!mimeType) {
        setEvidenceError('Only JPG or PNG photos are supported.');
        return;
      }
      setEvidence({
        uri: asset.uri,
        name: asset.fileName || `complaint-${Date.now()}.${mimeType === 'image/png' ? 'png' : 'jpg'}`,
        mimeType,
      });
    } catch {
      setEvidenceError('Could not open photo library.');
    } finally {
      setSelectingEvidence(false);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: { subject?: string; details?: string } = {};
    if (subject.trim().length < 3) {
      nextErrors.subject = 'Enter a short summary (at least 3 characters).';
    }
    if (details.trim().length < 10) {
      nextErrors.details = 'Describe what happened in at least 10 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    setAuthNeeded(false);
    try {
      const res = await citizenTransportService.submitComplaint({
        category,
        subject,
        details,
        reportedReference,
        locationName,
        evidence: evidence ?? undefined,
      });
      onSubmitted(res);
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to submit complaint.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const refCopy = REFERENCE_HINTS[category];

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar title="Report a Transport Concern" onBack={onCancel} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => setAuthNeeded(false)} />
        ) : null}

        {submitError ? (
          <InfoBanner title="Submission Error" message={submitError} tone="danger" />
        ) : null}

        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
            Concern Category *
          </Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setCategory(c.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.accentFill : palette.bg,
                      borderColor: active ? palette.accentFill : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.accentText : palette.textSecondary },
                    ]}
                  >
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <InputField
            label="Subject *"
            value={subject}
            onChangeText={(t) => {
              setSubject(t);
              if (errors.subject) setErrors((e) => ({ ...e, subject: undefined }));
            }}
            placeholder="Brief title of your transport concern"
            error={errors.subject}
          />

          <InputField
            label="Details *"
            value={details}
            onChangeText={(t) => {
              setDetails(t);
              if (errors.details) setErrors((e) => ({ ...e, details: undefined }));
            }}
            placeholder="Include date, time, route, driver behavior, or violation details"
            multiline
            error={errors.details}
          />

          <InputField
            label={refCopy.label}
            value={reportedReference}
            onChangeText={setReportedReference}
            placeholder={refCopy.placeholder}
            autoCapitalize="characters"
          />

          <InputField
            label="Location (optional)"
            value={locationName}
            onChangeText={setLocationName}
            placeholder="Street, terminal, or barangay"
          />

          <DocumentUploadField
            label="Photo Evidence (optional)"
            hint="JPG or PNG · Max 8 MB"
            required={false}
            file={
              evidence
                ? { uri: evidence.uri, name: evidence.name, type: evidence.mimeType }
                : null
            }
            onChoose={() => void chooseEvidence()}
            onRemove={() => setEvidence(null)}
            error={evidenceError}
            busy={selectingEvidence}
          />
        </View>

        <TransportButton
          label={submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
          onPress={() => void handleSubmit()}
          loading={submitting}
        />
        <TransportButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={onCancel}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  sectionLabel: { fontSize: 12, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
});
