import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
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
  changePuvDriverAssignment,
  getOperatorAccountLinks,
  getPuvDrivers,
  registerPuvDriver,
  TmmMobileAuthenticationError,
  type PuvDriverRegistry,
  type TmmMobileUploadFile,
} from '@/src/services/tmm-mobile-api';
import { pickTransportDocument } from '../DocumentUploadPicker';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  DatePickerField,
  DocumentUploadField,
  FactRow,
  formatDate,
  InfoBanner,
  InputField,
  SectionTitle,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const INITIAL_FORM = {
  first_name: '',
  middle_name: '',
  last_name: '',
  contact: '',
  license_number: '',
  license_expiry: '',
  address: '',
  emergency_contact: '',
};

export function PuvDriversScreen() {
  const { operator = '' } = useLocalSearchParams<{ operator?: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [registry, setRegistry] = useState<PuvDriverRegistry | null>(null);
  const [operatorNumber, setOperatorNumber] = useState(operator);
  const [form, setForm] = useState(INITIAL_FORM);
  const [docs, setDocs] = useState<
    Partial<Record<'driver_license' | 'government_id', TmmMobileUploadFile>>
  >({});
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const busyRef = useRef(false);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const op =
          operator ||
          (await getOperatorAccountLinks()).find(
            (l) => l.status === 'approved' && l.operator,
          )?.operator?.operatorNumber ||
          '';
        if (!op) {
          throw new Error('Complete and obtain approval for operator registration first.');
        }
        const data = await getPuvDrivers(op);
        setOperatorNumber(op);
        setRegistry(data);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load PUV drivers.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [operator],
  );

  useAutoRefresh(() => load('background'), !showForm && !busy && !authNeeded, true);

  const chooseDoc = async (key: 'driver_license' | 'government_id') => {
    try {
      const picked = await pickTransportDocument(true);
      if (picked.canceled) return;
      const asset = picked.assets[0];
      setDocs((prev) => ({
        ...prev,
        [key]: {
          uri: asset.uri,
          name: asset.fileName,
          type: asset.mimeType,
          size: asset.size,
        },
      }));
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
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

  const handleRegister = async () => {
    if (busyRef.current) return;
    const errs: Record<string, string> = {};
    if (!form.first_name.trim()) errs.first_name = 'First name is required.';
    if (!form.last_name.trim()) errs.last_name = 'Last name is required.';
    if (!form.contact.trim()) errs.contact = 'Email or mobile number is required.';
    if (!form.license_number.trim()) errs.license_number = 'License number is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.license_expiry)) {
      errs.license_expiry = 'Select license expiry date.';
    }
    if (!form.address.trim()) errs.address = 'Address is required.';
    if (!docs.driver_license) errs.driver_license = 'Choose driver license file.';
    if (!docs.government_id) errs.government_id = 'Choose government ID file.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    busyRef.current = true;
    setBusy('register');
    try {
      await registerPuvDriver(
        {
          operator_number: operatorNumber,
          first_name: form.first_name.trim(),
          middle_name: form.middle_name.trim(),
          last_name: form.last_name.trim(),
          contact: form.contact.trim(),
          license_number: form.license_number.trim().toUpperCase(),
          license_expiry: form.license_expiry,
          address: form.address.trim(),
          emergency_contact: form.emergency_contact.trim(),
        },
        docs,
      );
      setForm(INITIAL_FORM);
      setDocs({});
      setShowForm(false);
      await load('manual');
      showAppDialog({
        title: 'Driver Registered',
        icon: 'circle-check',
        tone: 'info',
        message: 'Driver registration submitted for Records Officer approval.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      showAppDialog({
        title: 'Registration Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message:
          err instanceof Error ? err.message : 'Unable to register driver.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const assignVehicle = async (driverId: string, vehicleId: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(driverId);
    try {
      await changePuvDriverAssignment({
        operator_number: operatorNumber,
        driver_id: driverId,
        vehicle_id: vehicleId,
        action: 'assign',
      });
      await load('manual');
    } catch (err) {
      showAppDialog({
        title: 'Assignment Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to assign vehicle.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const releaseVehicle = async (assignmentId: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(assignmentId);
    try {
      await changePuvDriverAssignment({
        operator_number: operatorNumber,
        assignment_id: assignmentId,
        action: 'release',
      });
      await load('manual');
    } catch (err) {
      showAppDialog({
        title: 'Release Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to release vehicle.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      busyRef.current = false;
      setBusy('');
    }
  };

  const handleBack = () => {
    if (showForm) {
      setShowForm(false);
      return;
    }
    if (router.canGoBack()) router.back();
    else {
      router.replace(
        `/transport/puv?operator=${encodeURIComponent(operatorNumber)}` as never,
      );
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={showForm ? 'Register PUV Driver' : 'PUV Drivers'}
        onBack={handleBack}
        rightAction={
          !showForm ? { onPress: () => void load('manual'), busy: refreshing } : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' || showForm ? undefined : (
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
        ) : showForm ? (
          <>
            <SurfaceCard>
              <InputField
                label="First Name *"
                value={form.first_name}
                onChangeText={(t) => setForm((p) => ({ ...p, first_name: t }))}
                error={fieldErrors.first_name}
              />
              <InputField
                label="Middle Name"
                value={form.middle_name}
                onChangeText={(t) => setForm((p) => ({ ...p, middle_name: t }))}
              />
              <InputField
                label="Last Name *"
                value={form.last_name}
                onChangeText={(t) => setForm((p) => ({ ...p, last_name: t }))}
                error={fieldErrors.last_name}
              />
              <InputField
                label="Email or Mobile Number *"
                value={form.contact}
                onChangeText={(t) => setForm((p) => ({ ...p, contact: t }))}
                autoCapitalize="none"
                error={fieldErrors.contact}
              />
              <InputField
                label="License Number *"
                value={form.license_number}
                onChangeText={(t) => setForm((p) => ({ ...p, license_number: t }))}
                autoCapitalize="characters"
                error={fieldErrors.license_number}
              />
              <DatePickerField
                label="License Expiry Date *"
                value={form.license_expiry}
                onChange={(v) => setForm((p) => ({ ...p, license_expiry: v }))}
                error={fieldErrors.license_expiry}
              />
              <InputField
                label="Residential Address *"
                value={form.address}
                onChangeText={(t) => setForm((p) => ({ ...p, address: t }))}
                multiline
                error={fieldErrors.address}
              />
              <InputField
                label="Emergency Contact"
                value={form.emergency_contact}
                onChangeText={(t) => setForm((p) => ({ ...p, emergency_contact: t }))}
              />
              <DocumentUploadField
                label="Driver's License"
                file={docs.driver_license ?? null}
                onChoose={() => void chooseDoc('driver_license')}
                error={fieldErrors.driver_license}
              />
              <DocumentUploadField
                label="Government-Issued ID"
                file={docs.government_id ?? null}
                onChoose={() => void chooseDoc('government_id')}
                error={fieldErrors.government_id}
              />
            </SurfaceCard>
            <TransportButton
              label={busy === 'register' ? 'Submitting...' : 'Submit Driver Registration'}
              loading={busy === 'register'}
              onPress={() => void handleRegister()}
            />
          </>
        ) : loading && !registry ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !registry ? (
          <InfoBanner
            title="PUV drivers unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : registry ? (
          <>
            <TransportButton
              label="Register a New PUV Driver"
              onPress={() => setShowForm(true)}
            />
            <SectionTitle title={`Registered Drivers (${registry.items.length})`} />
            {registry.items.length === 0 ? (
              <SurfaceCard>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  No drivers registered under this operator yet.
                </Text>
              </SurfaceCard>
            ) : (
              registry.items.map((driver) => (
                <SurfaceCard key={driver.id}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: palette.text }]}>
                      {driver.name}
                    </Text>
                    <StatusBadge status={driver.status} />
                  </View>
                  <FactRow label="License" value={driver.licenseNumber} />
                  <FactRow
                    label="License Expiry"
                    value={formatDate(driver.licenseExpiry)}
                  />
                  <FactRow
                    label="Assigned PUV"
                    value={
                      driver.assignment
                        ? driver.assignment.plateNumber
                        : 'Not assigned'
                    }
                  />
                  {driver.assignment ? (
                    <TransportButton
                      label="Release Vehicle Assignment"
                      variant="secondary"
                      loading={busy === driver.assignment.id}
                      onPress={() => void releaseVehicle(driver.assignment!.id)}
                    />
                  ) : driver.status === 'active' &&
                    registry.availableVehicles.length > 0 ? (
                    <View style={styles.assignWrap}>
                      <Text style={[styles.assignLabel, { color: palette.textMuted }]}>
                        Assign Available PUV:
                      </Text>
                      <View style={styles.chipWrap}>
                        {registry.availableVehicles.map((v) => (
                          <TouchableOpacity
                            key={v.id}
                            disabled={Boolean(busy)}
                            onPress={() => void assignVehicle(driver.id, v.id)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: palette.accentSurface,
                                borderColor: palette.accentBorder,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent }}>
                              {v.plate_number}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </SurfaceCard>
              ))
            )}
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
  title: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  assignWrap: { gap: 6, marginTop: 4 },
  assignLabel: { fontSize: 11, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
});
