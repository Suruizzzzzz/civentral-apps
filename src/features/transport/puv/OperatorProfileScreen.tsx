import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  createPuvSubmission,
  getPuvOperatorProfile,
  getPuvSubmission,
  getPuvSubmissions,
  TmmMobileAuthenticationError,
  updatePuvSubmission,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  InfoBanner,
  InputField,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

const MOBILE_PLACEHOLDER = '09xxxxxxxxx';

function mobileForInput(value: string): string {
  return /^\+?639[0-9]{9}$/.test(value)
    ? `0${value.replace(/^\+?63/, '')}`
    : value;
}

function isValidMobile(value: string): boolean {
  return value.length === 11 && /^09[0-9]{9}$/.test(value);
}

function operationId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function OperatorProfileScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const { operator = '', submissionId = '', mode = '' } = useLocalSearchParams<{
    operator?: string;
    submissionId?: string;
    mode?: string;
  }>();
  const initialRegistration =
    mode === 'registration' || (!operator && Boolean(submissionId));

  const [business, setBusiness] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [draftId, setDraftId] = useState('');
  const [approvedValues, setApprovedValues] = useState({
    business: '',
    contact: '',
    address: '',
  });
  const [draftValues, setDraftValues] = useState({
    business: '',
    contact: '',
    address: '',
  });
  const [loading, setLoading] = useState(
    !initialRegistration || Boolean(submissionId),
  );
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    business?: string;
    contact?: string;
    address?: string;
  }>({});
  const loadLock = useRef(false);
  const saveLock = useRef(false);

  const load = useCallback(
    async (refresh = false) => {
      if (loadLock.current) return;
      if (initialRegistration && !submissionId) {
        setLoading(false);
        return;
      }
      loadLock.current = true;
      if (refresh) setRefreshing(true);

      try {
        if (submissionId) {
          const item = await getPuvSubmission(submissionId);
          const next = {
            business: String(item.proposed.business_name || ''),
            contact: mobileForInput(String(item.proposed.contact_number || '')),
            address: String(item.proposed.business_address || ''),
          };
          setBusiness(next.business);
          setContact(next.contact);
          setAddress(next.address);
          setDraftValues(next);
        } else {
          const [item, drafts] = await Promise.all([
            getPuvOperatorProfile(operator),
            getPuvSubmissions(operator, 'draft', 1, 'operator_profile'),
          ]);
          const draft = drafts.items.find((c) => c.type === 'operator_profile');
          const proposal = draft ? (await getPuvSubmission(draft.id)).proposed : null;
          setApprovedValues({
            business: item.businessName,
            contact: item.contactNumber || '',
            address: item.address,
          });
          setDraftId(draft?.id || '');
          const next = {
            business: String(proposal?.business_name ?? item.businessName),
            contact: mobileForInput(
              String(proposal?.contact_number ?? item.contactNumber ?? ''),
            ),
            address: String(proposal?.business_address ?? item.address),
          };
          setBusiness(next.business);
          setContact(next.contact);
          setAddress(next.address);
          setDraftValues(next);
        }
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load operator profile.',
          );
        }
      } finally {
        loadLock.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [initialRegistration, operator, submissionId],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  useAutoRefresh(
    () => load(false),
    !initialRegistration && !authNeeded && !saving,
    false,
  );

  const changedFromApproved =
    business.trim() !== approvedValues.business.trim() ||
    contact.trim() !== mobileForInput(approvedValues.contact).trim() ||
    address.trim() !== approvedValues.address.trim();
  const changedFromDraft =
    business.trim() !== draftValues.business.trim() ||
    contact.trim() !== draftValues.contact.trim() ||
    address.trim() !== draftValues.address.trim();

  const handleSave = async () => {
    if (saveLock.current || loading) return;
    const nextErrs: { business?: string; contact?: string; address?: string } = {};
    if (business.trim().length < 2) {
      nextErrs.business = 'Enter a business name of at least 2 characters.';
    }
    if (address.trim().length < 5) {
      nextErrs.address = 'Enter a complete business address.';
    }
    if (contact.trim() && !isValidMobile(contact.trim())) {
      nextErrs.contact = 'Enter an 11-digit mobile number (09xxxxxxxxx).';
    }
    setFieldErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    saveLock.current = true;
    setSaving(true);
    try {
      let id = submissionId || draftId;
      if (id) {
        if (changedFromDraft) {
          await updatePuvSubmission({
            id,
            business_name: business.trim(),
            contact_number: contact.trim(),
            business_address: address.trim(),
          });
        }
      } else {
        id = (
          await createPuvSubmission({
            operation_id: operationId(
              initialRegistration ? 'operator-registration' : 'operator-profile',
            ),
            operator_number: operator,
            type: 'operator_profile',
            initial_registration: initialRegistration,
            business_name: business.trim(),
            contact_number: contact.trim(),
            business_address: address.trim(),
          })
        ).id;
      }
      router.replace(
        `/transport/puv/submissions/${encodeURIComponent(id)}?operator=${encodeURIComponent(
          operator,
        )}&section=operator${initialRegistration ? '&mode=registration' : ''}` as never,
      );
    } catch (err) {
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        showAppDialog({
          title: 'Save Failed',
          icon: 'triangle-alert',
          tone: 'danger',
          message:
            err instanceof Error ? err.message : 'Unable to save application.',
          primaryAction: { label: 'OK' },
        });
      }
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport/puv' as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar
        title={initialRegistration ? 'Operator Registration' : 'Operator Profile'}
        onBack={handleBack}
        rightAction={
          !initialRegistration
            ? { onPress: () => void load(true), busy: refreshing }
            : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' || initialRegistration ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={palette.accent}
            />
          )
        }
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load(false)} />
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !approvedValues.business && !initialRegistration ? (
          <InfoBanner
            title="Operator information unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load(false)}
          />
        ) : (
          <>
            {!initialRegistration && approvedValues.business ? (
              <SurfaceCard>
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: palette.text }]}>
                    {approvedValues.business}
                  </Text>
                  <StatusBadge status="verified" />
                </View>
                <Text style={[styles.meta, { color: palette.textMuted }]}>
                  {operator}
                </Text>
              </SurfaceCard>
            ) : null}

            <InfoBanner
              title="Required Documents (Next Step)"
              message="After saving your details, upload Proof of Operator Identity, Government ID, and Business Registration on the next screen."
              tone="info"
            />

            <SurfaceCard>
              <InputField
                label="Business Name *"
                value={business}
                onChangeText={(t) => {
                  setBusiness(t);
                  setFieldErrors((e) => ({ ...e, business: undefined }));
                }}
                error={fieldErrors.business}
                placeholder="Enter registered operator or coop name"
              />
              <InputField
                label="Contact Number"
                value={contact}
                onChangeText={(t) => {
                  setContact(t);
                  setFieldErrors((e) => ({ ...e, contact: undefined }));
                }}
                error={fieldErrors.contact}
                placeholder={MOBILE_PLACEHOLDER}
                keyboardType="phone-pad"
              />
              <InputField
                label="Business Address *"
                value={address}
                onChangeText={(t) => {
                  setAddress(t);
                  setFieldErrors((e) => ({ ...e, address: undefined }));
                }}
                error={fieldErrors.address}
                placeholder="Complete street and barangay address"
                multiline
              />
            </SurfaceCard>

            <TransportButton
              label={
                saving
                  ? 'Saving...'
                  : initialRegistration
                    ? 'Save & Add Documents'
                    : draftId || submissionId
                      ? 'Continue Draft'
                      : 'Save Profile Change'
              }
              disabled={
                saving ||
                (!initialRegistration && !draftId && !submissionId && !changedFromApproved)
              }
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  meta: { fontSize: 12 },
});
