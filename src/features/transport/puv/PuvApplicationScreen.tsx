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
  createPuvSubmission,
  getPuvReferences,
  getPuvSubmission,
  TmmMobileAuthenticationError,
  updatePuvSubmission,
  type PuvReferenceData,
} from '@/src/services/tmm-mobile-api';
import {
  DatePickerField,
  InfoBanner,
  InputField,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const EMPTY_FORM = {
  vehicle_type_code: '',
  plate_number: '',
  engine_number: '',
  chassis_number: '',
  make: '',
  model: '',
  model_year: '',
  color: '',
  or_cr_reference: '',
  registration_expiry: '',
};

const ACCEPTED_TYPES = new Set([
  'bus',
  'modern_jeepney',
  'traditional_jeepney',
  'tricycle',
]);

export function PuvApplicationScreen() {
  const { operator = '', submissionId = '' } = useLocalSearchParams<{
    operator: string;
    submissionId?: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [form, setForm] = useState(EMPTY_FORM);
  const [refs, setRefs] = useState<PuvReferenceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof typeof EMPTY_FORM, string>>
  >({});
  const saveLock = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const refData = await getPuvReferences();
      if (submissionId) {
        const sub = await getPuvSubmission(submissionId);
        setForm(
          Object.fromEntries(
            Object.keys(EMPTY_FORM).map((k) => [k, String(sub.proposed[k] ?? '')]),
          ) as typeof EMPTY_FORM,
        );
      }
      setRefs(refData);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to load vehicle form.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const vehicleTypes = (refs?.vehicleTypes ?? []).filter((t) =>
    ACCEPTED_TYPES.has(t.code.trim().toLowerCase()),
  );

  const setField = (key: keyof typeof EMPTY_FORM) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSave = async () => {
    if (saveLock.current) return;
    const errs: Partial<Record<keyof typeof EMPTY_FORM, string>> = {};
    (Object.keys(EMPTY_FORM) as (keyof typeof EMPTY_FORM)[]).forEach((k) => {
      if (!form[k].trim()) errs[k] = 'This field is required.';
    });
    const yr = Number(form.model_year);
    if (form.model_year.trim() && (!Number.isInteger(yr) || yr < 1900 || yr > 2100)) {
      errs.model_year = 'Enter a valid model year.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    saveLock.current = true;
    setSaving(true);
    try {
      const payload = { ...form, model_year: Number(form.model_year) };
      let id = submissionId;
      if (id) {
        await updatePuvSubmission({ id, ...payload });
      } else {
        const res = await createPuvSubmission({
          operation_id: `new-puv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          operator_number: operator,
          type: 'new_vehicle',
          ...payload,
        });
        id = res.id;
      }
      router.replace(
        `/transport/puv/submissions/${encodeURIComponent(id)}?operator=${encodeURIComponent(
          operator,
        )}&section=vehicle` as never,
      );
    } catch (err) {
      showAppDialog({
        title: 'Save Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to save PUV application.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(`/transport/puv/vehicles?operator=${encodeURIComponent(operator)}` as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar
        title={submissionId ? 'Correct Vehicle Details' : 'Register a PUV'}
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
                PUV Type *
              </Text>
              <View style={styles.chipWrap}>
                {vehicleTypes.map((vt) => {
                  const active = form.vehicle_type_code === vt.code;
                  return (
                    <TouchableOpacity
                      key={vt.code}
                      onPress={() => setField('vehicle_type_code')(vt.code)}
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
                label="Plate Number *"
                value={form.plate_number}
                onChangeText={setField('plate_number')}
                autoCapitalize="characters"
                error={fieldErrors.plate_number}
              />
              <InputField
                label="Brand / Make *"
                value={form.make}
                onChangeText={setField('make')}
                error={fieldErrors.make}
              />
              <InputField
                label="Model *"
                value={form.model}
                onChangeText={setField('model')}
                error={fieldErrors.model}
              />
              <InputField
                label="Model Year *"
                value={form.model_year}
                onChangeText={setField('model_year')}
                keyboardType="numeric"
                error={fieldErrors.model_year}
              />
              <InputField
                label="Color *"
                value={form.color}
                onChangeText={setField('color')}
                error={fieldErrors.color}
              />
              <InputField
                label="Engine Number *"
                value={form.engine_number}
                onChangeText={setField('engine_number')}
                autoCapitalize="characters"
                error={fieldErrors.engine_number}
              />
              <InputField
                label="Chassis Number *"
                value={form.chassis_number}
                onChangeText={setField('chassis_number')}
                autoCapitalize="characters"
                error={fieldErrors.chassis_number}
              />
              <InputField
                label="OR/CR Reference *"
                value={form.or_cr_reference}
                onChangeText={setField('or_cr_reference')}
                autoCapitalize="characters"
                error={fieldErrors.or_cr_reference}
              />
              <DatePickerField
                label="Registration Expiry *"
                value={form.registration_expiry}
                onChange={setField('registration_expiry')}
                error={fieldErrors.registration_expiry}
              />
            </SurfaceCard>

            <TransportButton
              label={saving ? 'Saving...' : 'Save & Upload Documents'}
              loading={saving}
              onPress={() => void handleSave()}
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
