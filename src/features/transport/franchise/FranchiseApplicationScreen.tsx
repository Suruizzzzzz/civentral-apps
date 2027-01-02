import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  getFranchiseApplication,
  getFranchiseReferences,
  submitFranchiseApplication,
  TmmMobileAuthenticationError,
  updateFranchiseApplication,
  type FranchiseReferenceData,
  type TmmMobileUploadFile,
} from '@/src/services/tmm-mobile-api';
import { pickTransportDocument } from '../DocumentUploadPicker';
import {
  DatePickerField,
  DocumentUploadField,
  InfoBanner,
  InputField,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const REQUIRED_DOCS = {
  or_cr: 'OR/CR',
  insurance_policy: 'Insurance Policy',
  inspection_report: 'Inspection Report',
} as const;

const ACCEPTED_TYPES = new Set([
  'bus',
  'modern_jeepney',
  'traditional_jeepney',
  'tricycle',
]);

function dateIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function FranchiseApplicationScreen() {
  const { operator = '', applicationId = '' } = useLocalSearchParams<{
    operator: string;
    applicationId?: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();

  const today = new Date();
  const fiveYears = new Date(today);
  fiveYears.setFullYear(fiveYears.getFullYear() + 5);

  const [form, setForm] = useState({
    route_code: '',
    vehicle_type_code: '',
    requested_units: '1',
    proposed_issued_at: dateIso(today),
    proposed_expires_at: dateIso(fiveYears),
    applicant_notes: '',
  });
  const [refs, setRefs] = useState<FranchiseReferenceData | null>(null);
  const [documents, setDocuments] = useState<Record<string, TmmMobileUploadFile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const saveLock = useRef(false);
  const opIdRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const existing = applicationId
        ? await getFranchiseApplication(applicationId)
        : null;
      const refData = await getFranchiseReferences(operator, applicationId);
      setRefs(refData);
      if (existing) {
        setForm({
          route_code: refData.routes.some((r) => r.code === existing.route.code)
            ? existing.route.code
            : '',
          vehicle_type_code: existing.vehicleType.code,
          requested_units: String(existing.requestedUnits),
          proposed_issued_at: existing.proposedIssuedAt || dateIso(new Date()),
          proposed_expires_at: existing.proposedExpiresAt || dateIso(new Date()),
          applicant_notes: existing.applicantNotes || '',
        });
      } else {
        const types = refData.vehicleTypes.filter((t) =>
          ACCEPTED_TYPES.has(t.code.trim().toLowerCase()),
        );
        setForm((prev) => ({
          ...prev,
          proposed_issued_at: refData.proposedIssuedAt ?? prev.proposed_issued_at,
          proposed_expires_at: refData.proposedExpiresAt ?? prev.proposed_expires_at,
          route_code: refData.routes.length === 1 ? refData.routes[0].code : '',
          vehicle_type_code: types.length === 1 ? types[0].code : '',
        }));
      }
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load franchise application form.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [applicationId, operator]);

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
      setFieldErrors((prev) => ({ ...prev, [docType]: '' }));
    } catch (err) {
      showAppDialog({
        title: 'File Error',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to choose document.',
        primaryAction: { label: 'OK' },
      });
    }
  };

  const handleSubmit = async () => {
    if (saveLock.current) return;
    const errs: Record<string, string> = {};
    if (!form.route_code) errs.route_code = 'Choose an approved route.';
    if (!form.vehicle_type_code) errs.vehicle_type_code = 'Choose a PUV type.';
    const units = Number(form.requested_units);
    if (!Number.isInteger(units) || units < 1) {
      errs.requested_units = 'Enter at least 1 authorized unit.';
    }
    if (!applicationId) {
      (Object.keys(REQUIRED_DOCS) as (keyof typeof REQUIRED_DOCS)[]).forEach((k) => {
        if (!documents[k]) errs[k] = `Choose ${REQUIRED_DOCS[k]}.`;
      });
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    saveLock.current = true;
    setSaving(true);
    try {
      const saved = applicationId
        ? await updateFranchiseApplication({
            id: applicationId,
            route_code: form.route_code,
            vehicle_type_code: form.vehicle_type_code,
            requested_units: units,
            proposed_issued_at: form.proposed_issued_at,
            proposed_expires_at: form.proposed_expires_at,
            applicant_notes: form.applicant_notes.trim(),
          })
        : await submitFranchiseApplication(
            {
              operation_id: (opIdRef.current ??= `franchise-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
              operator_number: operator,
              application_type: 'new',
              route_code: form.route_code,
              vehicle_type_code: form.vehicle_type_code,
              requested_units: units,
              proposed_issued_at: form.proposed_issued_at,
              proposed_expires_at: form.proposed_expires_at,
              applicant_notes: form.applicant_notes.trim(),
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
        title: 'Submission Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to submit franchise application.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const vehicleTypes = (refs?.vehicleTypes ?? []).filter((t) =>
    ACCEPTED_TYPES.has(t.code.trim().toLowerCase()),
  );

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
      <TransportTopBar
        title={applicationId ? 'Update Franchise Application' : 'New Franchise Application'}
        onBack={handleBack}
      />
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
            title="Application unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load()}
          />
        ) : (
          <>
            <SurfaceCard>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                Approved Route *
              </Text>
              <View style={styles.chipWrap}>
                {(refs?.routes ?? []).map((r) => {
                  const active = form.route_code === r.code;
                  return (
                    <TouchableOpacity
                      key={r.code}
                      onPress={() => {
                        setForm((p) => ({ ...p, route_code: r.code }));
                        setFieldErrors((p) => ({ ...p, route_code: '' }));
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? palette.accentFill : palette.bg,
                          borderColor: active ? palette.accentFill : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? palette.accentText : palette.textSecondary,
                        }}
                      >
                        {r.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {fieldErrors.route_code ? (
                <Text style={styles.errText}>{fieldErrors.route_code}</Text>
              ) : null}

              <Text style={[styles.label, { color: palette.textSecondary }]}>
                PUV Vehicle Type *
              </Text>
              <View style={styles.chipWrap}>
                {vehicleTypes.map((vt) => {
                  const active = form.vehicle_type_code === vt.code;
                  return (
                    <TouchableOpacity
                      key={vt.code}
                      onPress={() => {
                        setForm((p) => ({ ...p, vehicle_type_code: vt.code }));
                        setFieldErrors((p) => ({ ...p, vehicle_type_code: '' }));
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? palette.accentFill : palette.bg,
                          borderColor: active ? palette.accentFill : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? palette.accentText : palette.textSecondary,
                        }}
                      >
                        {vt.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {fieldErrors.vehicle_type_code ? (
                <Text style={styles.errText}>{fieldErrors.vehicle_type_code}</Text>
              ) : null}

              <InputField
                label="Requested Authorized Units *"
                value={form.requested_units}
                onChangeText={(t) =>
                  setForm((p) => ({ ...p, requested_units: t }))
                }
                keyboardType="numeric"
                error={fieldErrors.requested_units}
              />
              <DatePickerField
                label="Proposed Issue Date"
                value={form.proposed_issued_at}
                onChange={(v) =>
                  setForm((p) => ({ ...p, proposed_issued_at: v }))
                }
              />
              <DatePickerField
                label="Proposed Expiration Date"
                value={form.proposed_expires_at}
                onChange={(v) =>
                  setForm((p) => ({ ...p, proposed_expires_at: v }))
                }
              />
              <InputField
                label="Notes (optional)"
                value={form.applicant_notes}
                onChangeText={(t) =>
                  setForm((p) => ({ ...p, applicant_notes: t }))
                }
                multiline
              />
            </SurfaceCard>

            {!applicationId ? (
              <SurfaceCard>
                <Text style={[styles.label, { color: palette.text }]}>
                  Required Franchise Documents
                </Text>
                {(
                  Object.entries(REQUIRED_DOCS) as [
                    keyof typeof REQUIRED_DOCS,
                    string,
                  ][]
                ).map(([key, label]) => (
                  <DocumentUploadField
                    key={key}
                    label={label}
                    file={documents[key] ?? null}
                    onChoose={() => void chooseDoc(key)}
                    error={fieldErrors[key]}
                  />
                ))}
              </SurfaceCard>
            ) : null}

            <TransportButton
              label={saving ? 'Submitting...' : 'Submit Franchise Application'}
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
  label: { fontSize: 12, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  errText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
});
