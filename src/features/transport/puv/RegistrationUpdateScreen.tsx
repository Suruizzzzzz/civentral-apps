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
  createPuvSubmission,
  getOwnedPuv,
  getPuvSubmission,
  TmmMobileAuthenticationError,
  updatePuvSubmission,
  type PuvOwnedVehicle,
} from '@/src/services/tmm-mobile-api';
import {
  DatePickerField,
  FactRow,
  formatDate,
  InfoBanner,
  InputField,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

export function RegistrationUpdateScreen() {
  const { operator = '', vehicleId = '', submissionId = '' } = useLocalSearchParams<{
    operator: string;
    vehicleId?: string;
    submissionId?: string;
  }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [vehicle, setVehicle] = useState<PuvOwnedVehicle | null>(null);
  const [reference, setReference] = useState('');
  const [expiry, setExpiry] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    reference?: string;
    expiry?: string;
  }>({});
  const saveLock = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (submissionId) {
        const sub = await getPuvSubmission(submissionId);
        const targetId = String(sub.proposed.vehicle_id || '');
        if (!targetId) throw new Error('Choose an approved PUV first.');
        const v = await getOwnedPuv(operator, targetId);
        setReference(String(sub.proposed.or_cr_reference || ''));
        setExpiry(String(sub.proposed.registration_expiry || ''));
        setVehicle(v);
      } else if (vehicleId) {
        setVehicle(await getOwnedPuv(operator, vehicleId));
      } else {
        throw new Error('Choose an approved PUV first.');
      }
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to load registration.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [operator, submissionId, vehicleId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const handleSave = async () => {
    if (saveLock.current || !vehicle) return;
    const errs: { reference?: string; expiry?: string } = {};
    if (reference.trim().length < 2) errs.reference = 'Enter the new OR/CR reference.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      errs.expiry = 'Select a new expiration date.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    saveLock.current = true;
    setSaving(true);
    try {
      let id = submissionId;
      if (id) {
        await updatePuvSubmission({
          id,
          vehicle_id: vehicle.id,
          or_cr_reference: reference.trim(),
          registration_expiry: expiry,
        });
      } else {
        id = (
          await createPuvSubmission({
            operation_id: `orcr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            operator_number: operator,
            type: 'registration_update',
            vehicle_id: vehicle.id,
            or_cr_reference: reference.trim(),
            registration_expiry: expiry,
          })
        ).id;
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
          err instanceof Error ? err.message : 'Unable to save registration update.',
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
        `/transport/puv/vehicles?operator=${encodeURIComponent(operator)}` as never,
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar title="Update OR/CR" onBack={handleBack} />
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
        ) : error || !vehicle ? (
          <InfoBanner
            title="Registration unavailable"
            message={error || 'Choose an approved PUV first.'}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load()}
          />
        ) : (
          <>
            <SurfaceCard>
              <Text style={[styles.title, { color: palette.text }]}>
                {vehicle.plateNumber}
              </Text>
              <FactRow
                label="Current OR/CR"
                value={vehicle.orCrReference || 'Not recorded'}
              />
              <FactRow
                label="Current Expiration"
                value={formatDate(vehicle.registrationExpiry)}
              />
            </SurfaceCard>

            <SurfaceCard>
              <InputField
                label="New OR/CR Reference *"
                value={reference}
                onChangeText={(t) => {
                  setReference(t);
                  setFieldErrors((e) => ({ ...e, reference: undefined }));
                }}
                error={fieldErrors.reference}
              />
              <DatePickerField
                label="New Expiration Date *"
                value={expiry}
                onChange={(v) => {
                  setExpiry(v);
                  setFieldErrors((e) => ({ ...e, expiry: undefined }));
                }}
                error={fieldErrors.expiry}
              />
            </SurfaceCard>

            <TransportButton
              label={saving ? 'Saving...' : 'Save & Add Renewed Documents'}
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
  title: { fontSize: 16, fontWeight: '700' },
});
