import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  RefreshCw,
  X,
} from 'lucide-react-native';
import { AuthService } from '@/src/services/auth-service';
import {
  CIVENTRAL_ID_ISSUANCE_DEFAULTS,
  IdApplicationRecord,
  IdIssuanceService,
} from '@/src/services/id-issuance-service';
import {
  evaluateIdApplicationEligibility,
  formatDisplayDate,
  IdApplicationType,
} from '../idEligibility';
import { useTheme } from '@/src/context/ThemeContext';

type RequestTypeOption = 'New Application' | 'Renewal' | 'Replacement';

export interface PhysicalIdClaimStripProps {
  appData: any | null;
  isDarkMode: boolean;
}

function getStatusPillColors(status: string, isDarkMode: boolean) {
  const norm = status.trim().toLowerCase();
  if (norm === 'claimed' || norm === 'completed') {
    return {
      bg: isDarkMode ? '#064E3B' : '#DCFCE7',
      text: isDarkMode ? '#6EE7B7' : '#166534',
    };
  }
  if (norm === 'ready for release' || norm === 'ready to print' || norm === 'approved') {
    return {
      bg: isDarkMode ? '#0F2942' : '#DBEAFE',
      text: isDarkMode ? '#7DD3FC' : '#1D4ED8',
    };
  }
  if (norm === 'rejected') {
    return {
      bg: isDarkMode ? '#450A0A' : '#FEE2E2',
      text: isDarkMode ? '#FCA5A5' : '#B91C1C',
    };
  }
  return {
    bg: isDarkMode ? '#451A03' : '#FEF3C7',
    text: isDarkMode ? '#FCD34D' : '#B45309',
  };
}

export function PhysicalIdClaimStrip({ appData, isDarkMode }: PhysicalIdClaimStripProps) {
  const { isNeutralDark, palette } = useTheme();
  const [records, setRecords] = useState<IdApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [requestType, setRequestType] = useState<RequestTypeOption>('Renewal');
  const getDefaultContactNumber = () => {
    const session = AuthService.getCurrentUser();
    return String(
      appData?.contact_number ||
        appData?.phone ||
        session?.phone ||
        session?.user?.mobile_number ||
        ''
    );
  };
  const [contactNumber, setContactNumber] = useState<string>(getDefaultContactNumber);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccessRef, setSubmitSuccessRef] = useState<string | null>(null);

  const dmCard = isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF';
  const dmBorder = isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0';
  const dmText = isDarkMode ? palette.text : '#0F172A';
  const dmSubText = isDarkMode ? palette.textMuted : '#64748B';
  const dmSurfaceAlt = isDarkMode ? (isNeutralDark ? palette.surfaceElevated : '#152238') : '#F8FAFC';

  const loadPhysicalRecords = useCallback(async () => {
    const session = AuthService.getCurrentUser();
    const uid = appData?.citizen_user_id || session?.citizen_user_id || session?.user?.citizen_user_id;
    const email = appData?.email || session?.email || session?.user?.email;

    try {
      setIsLoading(true);
      const list = await IdIssuanceService.getMyApplications(
        uid ? Number(uid) : undefined,
        email || undefined
      );
      setRecords(list);
    } finally {
      setIsLoading(false);
    }
  }, [appData]);

  useEffect(() => {
    void loadPhysicalRecords();
  }, [loadPhysicalRecords]);

  const latestRecord = records[0] || null;
  const eligibility = evaluateIdApplicationEligibility({
    isCitizenVerified: true,
    categoryId: CIVENTRAL_ID_ISSUANCE_DEFAULTS.idCategory,
    verificationData: appData,
    applications: records,
  });

  const activeRequestType: IdApplicationType =
    (requestType === 'New Application' && eligibility.canSelectNew) ||
    (requestType === 'Renewal' && eligibility.canSelectRenewal) ||
    (requestType === 'Replacement' && eligibility.canSelectReplacement)
      ? requestType
      : eligibility.recommendedType;

  const hasActivePendingRequest = Boolean(eligibility.activeOpenRequest);

  const handleOpenModal = (defaultType: RequestTypeOption) => {
    setRequestType(defaultType);
    const defaultPhone = getDefaultContactNumber();
    if (defaultPhone) {
      setContactNumber((prev) => prev || defaultPhone);
    }
    setSubmitError(null);
    setSubmitSuccessRef(null);
    setIsModalVisible(true);
  };

  const handleSubmitRequest = async () => {
    setSubmitError(null);
    if (!eligibility.canSubmitAny && eligibility.activeOpenRequest) {
      setSubmitError(
        `Active ${eligibility.activeOpenRequest.status} request (${eligibility.activeOpenRequest.reference_no}) is already in progress.`
      );
      return;
    }
    const trimmedPhone = contactNumber.trim();
    if (!trimmedPhone) {
      setSubmitError('Please enter a valid contact number for pickup updates.');
      return;
    }

    const session = AuthService.getCurrentUser();
    const u = session?.user || {};
    const uid = appData?.citizen_user_id || session?.citizen_user_id || u?.citizen_user_id || null;
    const email = appData?.email || session?.email || u?.email || undefined;
    const refNo = `CIV-CARD-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

    setIsSubmitting(true);
    try {
      const res = await IdIssuanceService.submitApplication({
        reference_no: refNo,
        id_category: CIVENTRAL_ID_ISSUANCE_DEFAULTS.idCategory,
        id_title: CIVENTRAL_ID_ISSUANCE_DEFAULTS.idTitle,
        application_type: activeRequestType,
        first_name: String(appData?.first_name || u?.first_name || 'Citizen').trim(),
        middle_name: appData?.middle_name || u?.middle_name || '',
        last_name: String(appData?.last_name || u?.last_name || 'Resident').trim(),
        suffix: appData?.suffix || u?.suffix || '',
        gender: appData?.sex || 'Male',
        birthdate: appData?.birth_date || undefined,
        civil_status: appData?.civil_status || 'Single',
        contact_number: trimmedPhone,
        email,
        street_address: String(appData?.street_address || u?.address || 'Civentral City').trim(),
        barangay: String(appData?.barangay || u?.barangay || 'Barangay 1').trim(),
        district: appData?.district || 'District 1',
        resident_since: appData?.years_resident ? String(appData.years_resident) : '1',
        signature_url: appData?.signature_photo_url || null,
        signature_mode: 'upload',
        issuing_bureau: CIVENTRAL_ID_ISSUANCE_DEFAULTS.issuingBureau,
        primary_doc_name: appData?.valid_id_type || 'Verified Citizen Registry Record',
        primary_doc_url: appData?.id_front_photo_url || null,
        photo_2x2_url: appData?.photo_1x1_url || null,
        claim_office: CIVENTRAL_ID_ISSUANCE_DEFAULTS.claimOffice,
        estimated_turnaround: CIVENTRAL_ID_ISSUANCE_DEFAULTS.estimatedTurnaround,
        citizen_user_id: uid ? Number(uid) : null,
      });

      if (!res.success) {
        setSubmitError(res.message || 'Could not submit physical ID request.');
        return;
      }

      setSubmitSuccessRef(res.data?.reference_no || refNo);
      await loadPhysicalRecords();
    } finally {
      setIsSubmitting(false);
    }
  };

  const pillColors = latestRecord
    ? getStatusPillColors(latestRecord.status, isDarkMode)
    : {
        bg: isDarkMode ? palette.surfaceElevated : '#F1F5F9',
        text: dmSubText,
      };

  const defaultActionType: RequestTypeOption = eligibility.recommendedType;
  const actionLabel = hasActivePendingRequest
    ? 'View / Request Status'
    : eligibility.canSelectRenewal
      ? 'Renew / Replace Physical ID'
      : 'Request Physical Replacement';

  return (
    <View
      style={[
        localStyles.stripCard,
        { backgroundColor: dmCard, borderColor: dmBorder },
      ]}
    >
      <View style={localStyles.headerRow}>
        <View style={localStyles.titleGroup}>
          <View
            style={[
              localStyles.iconBox,
              {
                backgroundColor: isDarkMode
                  ? isNeutralDark
                    ? palette.accentSurface
                    : '#0F2942'
                  : '#EFF6FF',
              },
            ]}
          >
            <CreditCard
              size={17}
              color={isDarkMode ? (isNeutralDark ? palette.accent : '#38BDF8') : '#0284C7'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[localStyles.title, { color: dmText }]}>
              Physical Card &amp; Claim Status
            </Text>
            <Text style={[localStyles.subtitle, { color: dmSubText }]}>
              Civentral City printed PVC pickup tracking
            </Text>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator size="small" color={isDarkMode ? '#38BDF8' : '#0284C7'} />
        ) : (
          <View style={[localStyles.statusPill, { backgroundColor: pillColors.bg }]}>
            <Text style={[localStyles.statusPillText, { color: pillColors.text }]}>
              {latestRecord ? latestRecord.status : 'Not Requested'}
            </Text>
          </View>
        )}
      </View>

      {latestRecord ? (
        <View
          style={[
            localStyles.detailsBox,
            { backgroundColor: dmSurfaceAlt, borderColor: dmBorder },
          ]}
        >
          <View style={localStyles.detailRow}>
            <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Reference No.</Text>
            <Text style={[localStyles.detailValue, { color: dmText }]}>
              {latestRecord.reference_no}
            </Text>
          </View>

          <View style={localStyles.detailRow}>
            <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Request Type</Text>
            <Text style={[localStyles.detailValue, { color: dmText }]}>
              {latestRecord.application_type}
            </Text>
          </View>

          <View style={localStyles.detailRow}>
            <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Claim Office</Text>
            <Text style={[localStyles.detailValue, { color: dmText }]} numberOfLines={2}>
              {latestRecord.claim_office || CIVENTRAL_ID_ISSUANCE_DEFAULTS.claimOffice}
            </Text>
          </View>

          <View style={localStyles.detailRow}>
            <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Est. Turnaround</Text>
            <Text style={[localStyles.detailValue, { color: dmText }]}>
              {latestRecord.estimated_turnaround || CIVENTRAL_ID_ISSUANCE_DEFAULTS.estimatedTurnaround}
            </Text>
          </View>

          {latestRecord.status === 'Claimed' && latestRecord.released_at ? (
            <View style={localStyles.detailRow}>
              <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Claimed On</Text>
              <Text style={[localStyles.detailValue, { color: dmText }]}>
                {String(latestRecord.released_at).slice(0, 10)}
              </Text>
            </View>
          ) : null}

          {eligibility.validUntil ? (
            <View style={localStyles.detailRow}>
              <Text style={[localStyles.detailLabel, { color: dmSubText }]}>Card Valid Until</Text>
              <Text style={[localStyles.detailValue, { color: dmText }]}>
                {formatDisplayDate(eligibility.validUntil)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={[localStyles.emptyCopy, { color: dmSubText }]}>
          Your digital Citizen ID is active{eligibility.validUntil ? ` (valid until ${formatDisplayDate(eligibility.validUntil)})` : ''}. Request a replacement card if lost or damaged, or renew within 60 days of expiry.
        </Text>
      )}

      <View style={localStyles.actionsRow}>
        <TouchableOpacity
          style={[
            localStyles.actionBtn,
            { borderColor: dmBorder, backgroundColor: dmSurfaceAlt },
            hasActivePendingRequest && { opacity: 0.7 },
          ]}
          onPress={() => handleOpenModal(defaultActionType)}
          activeOpacity={0.8}
        >
          <Building2 size={15} color={dmText} />
          <Text style={[localStyles.actionBtnText, { color: dmText }]}>
            {actionLabel}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[localStyles.refreshIconBtn, { borderColor: dmBorder, backgroundColor: dmSurfaceAlt }]}
          onPress={() => void loadPhysicalRecords()}
          activeOpacity={0.75}
        >
          <RefreshCw size={15} color={dmSubText} />
        </TouchableOpacity>
      </View>

      <Modal
        visible={isModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={localStyles.modalOverlay}>
          <View style={[localStyles.modalCard, { backgroundColor: dmCard, borderColor: dmBorder }]}>
            <View style={localStyles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[localStyles.modalTitle, { color: dmText }]}>
                  Physical ID Card Request
                </Text>
                <Text style={[localStyles.modalSubtitle, { color: dmSubText }]}>
                  {CIVENTRAL_ID_ISSUANCE_DEFAULTS.claimOffice}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={20} color={dmSubText} />
              </TouchableOpacity>
            </View>

            {submitSuccessRef ? (
              <View style={[localStyles.successBox, { borderColor: dmBorder, backgroundColor: dmSurfaceAlt }]}>
                <CheckCircle2 size={28} color="#10B981" />
                <Text style={[localStyles.successTitle, { color: dmText }]}>
                  Physical ID Request Submitted
                </Text>
                <Text style={[localStyles.successSub, { color: dmSubText }]}>
                  Reference: {submitSuccessRef} · {CIVENTRAL_ID_ISSUANCE_DEFAULTS.estimatedTurnaround}
                </Text>
                <TouchableOpacity
                  style={[
                    localStyles.submitBtn,
                    { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                  ]}
                  onPress={() => setIsModalVisible(false)}
                >
                  <Text
                    style={[
                      localStyles.submitBtnText,
                      isNeutralDark && { color: palette.accentText },
                    ]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={[localStyles.fieldLabel, { color: dmSubText }]}>Request Type</Text>
                <View style={localStyles.typeRow}>
                  {(['New Application', 'Renewal', 'Replacement'] as RequestTypeOption[]).map((opt) => {
                    const allowed =
                      opt === 'New Application'
                        ? eligibility.canSelectNew
                        : opt === 'Renewal'
                          ? eligibility.canSelectRenewal
                          : eligibility.canSelectReplacement;
                    const active = activeRequestType === opt && allowed;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          localStyles.typeChip,
                          { borderColor: dmBorder, backgroundColor: dmSurfaceAlt },
                          active && {
                            borderColor: isNeutralDark ? palette.accent : '#1E3A8A',
                            backgroundColor: isNeutralDark ? palette.accentSurface : '#EFF6FF',
                          },
                          !allowed && { opacity: 0.45 },
                        ]}
                        disabled={!allowed}
                        onPress={() => setRequestType(opt)}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {!allowed ? <Lock size={11} color={dmSubText} /> : null}
                          <Text
                            style={[
                              localStyles.typeChipText,
                              { color: dmSubText },
                              active && {
                                color: isNeutralDark ? palette.accent : '#1E3A8A',
                                fontWeight: '700',
                              },
                            ]}
                          >
                            {opt === 'New Application' ? 'New Card' : opt}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {!eligibility.canSubmitAny && eligibility.activeOpenRequest ? (
                  <Text style={[localStyles.eligibilityNote, { color: dmSubText }]}>
                    Active {eligibility.activeOpenRequest.status} request (
                    {eligibility.activeOpenRequest.reference_no}) is already in progress.
                  </Text>
                ) : (
                  <>
                    {eligibility.newDisabledReason ? (
                      <Text style={[localStyles.eligibilityNote, { color: dmSubText }]}>
                        {eligibility.newDisabledReason}
                      </Text>
                    ) : null}
                    {eligibility.renewalDisabledReason ? (
                      <Text style={[localStyles.eligibilityNote, { color: dmSubText }]}>
                        {eligibility.renewalDisabledReason}
                      </Text>
                    ) : null}
                  </>
                )}

                <Text style={[localStyles.fieldLabel, { color: dmSubText }]}>
                  Pickup Contact Number *
                </Text>
                <TextInput
                  style={[
                    localStyles.input,
                    { backgroundColor: dmSurfaceAlt, borderColor: dmBorder, color: dmText },
                  ]}
                  placeholder="09XXXXXXXXX"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={contactNumber}
                  onChangeText={setContactNumber}
                />

                <View style={localStyles.turnaroundRow}>
                  <Clock size={14} color={dmSubText} />
                  <Text style={[localStyles.turnaroundText, { color: dmSubText }]}>
                    Estimated Release: {CIVENTRAL_ID_ISSUANCE_DEFAULTS.estimatedTurnaround}
                  </Text>
                </View>

                {submitError ? (
                  <Text style={localStyles.errorText}>{submitError}</Text>
                ) : null}

                <View style={localStyles.modalFooter}>
                  <TouchableOpacity
                    style={[localStyles.cancelBtn, { borderColor: dmBorder }]}
                    onPress={() => setIsModalVisible(false)}
                    disabled={isSubmitting}
                  >
                    <Text style={[localStyles.cancelBtnText, { color: dmText }]}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      localStyles.submitBtn,
                      {
                        flex: 1,
                        backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                        opacity: isSubmitting || !eligibility.canSubmitAny ? 0.55 : 1,
                      },
                    ]}
                    onPress={() => void handleSubmitRequest()}
                    disabled={isSubmitting || !eligibility.canSubmitAny}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                    ) : (
                      <Text
                        style={[
                          localStyles.submitBtnText,
                          isNeutralDark && { color: palette.accentText },
                        ]}
                      >
                        Submit Request
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const localStyles = StyleSheet.create({
  stripCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11.5,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 7,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  emptyCopy: {
    fontSize: 12,
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  refreshIconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  eligibilityNote: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  turnaroundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  turnaroundText: {
    fontSize: 12,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  successBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  successTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  successSub: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
});
