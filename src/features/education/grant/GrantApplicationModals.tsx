import React from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { formatCurrency } from '@/src/utils';
import { GrantApplicationDetail } from './api/grantApi';
import { styles } from './styles/ScholarshipGrant.styles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface GrantApplicationModalsProps {
  isDarkMode: boolean;
  submitting: boolean;
  confirmModalVisible: boolean;
  setConfirmModalVisible: (v: boolean) => void;
  confirmModalAnim: Animated.Value;
  handleConfirmSubmit: () => void;
  successModalVisible: boolean;
  setSuccessModalVisible: (v: boolean) => void;
  successModalAnim: Animated.Value;
  submittedResult: GrantApplicationDetail | null;
  application: GrantApplicationDetail | null;
  institutionDisplayName: string;
  activePeriodLabel: string;
  previewQrData: {
    qrValue: string;
    claimRef: string;
    venueName?: string | null;
    amount?: number | null;
  } | null;
  setPreviewQrData: (v: null) => void;
}

export function GrantApplicationModals({
  isDarkMode,
  submitting,
  confirmModalVisible,
  setConfirmModalVisible,
  confirmModalAnim,
  handleConfirmSubmit,
  successModalVisible,
  setSuccessModalVisible,
  successModalAnim,
  submittedResult,
  application,
  institutionDisplayName,
  activePeriodLabel,
  previewQrData,
  setPreviewQrData,
}: GrantApplicationModalsProps) {
  const router = useRouter();
  const attachedDocs = (application?.documents || []).filter(
    (d) => d.submission_status !== 'Removed'
  );
  const attachedDocTypes = attachedDocs.map((d) => d.document_type).join(', ');
  const documentsSummaryText =
    attachedDocs.length > 0
      ? `${attachedDocs.length} attached (${attachedDocTypes})`
      : 'None attached';
  const grantReferenceCode =
    submittedResult?.grant_application_code || application?.grant_application_code || null;

  return (
    <>
      {/* SUBMIT CONFIRMATION MODAL */}
      <Modal
        visible={confirmModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => {
          if (!submitting) setConfirmModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.confirmModalCard,
              isDarkMode && styles.confirmModalCardDark,
              {
                opacity: confirmModalAnim,
                transform: [
                  {
                    scale: confirmModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1],
                    }),
                  },
                  {
                    translateY: confirmModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
            accessibilityRole="alert"
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.confirmIconContainer, isDarkMode && styles.confirmIconContainerDark]}>
                <IconSymbol
                  name="doc.text.fill"
                  size={18}
                  color={isDarkMode ? '#FB923C' : '#EA580C'}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.confirmModalTitle, isDarkMode && { color: '#F8FAFC' }]}
                  accessibilityRole="header"
                >
                  Submit Grant Application
                </Text>
                <Text style={[styles.confirmModalSub, isDarkMode && { color: '#94A3B8' }]}>
                  Confirm your enrollment details and uploaded documents for review.
                </Text>
              </View>
            </View>

            <View style={[styles.summaryCard, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
              <View
                style={[
                  styles.summaryRow,
                  { flexDirection: 'column', alignItems: 'flex-start', gap: 3, paddingVertical: 10 },
                  isDarkMode && { borderBottomColor: '#334155' },
                ]}
              >
                <Text style={[styles.summaryLabel, isDarkMode && { color: '#94A3B8' }]}>
                  GRANT REFERENCE
                </Text>
                <Text
                  style={[styles.summaryValueRef, { color: isDarkMode ? '#FB923C' : '#EA580C', textAlign: 'left' }]}
                  numberOfLines={1}
                >
                  {application?.grant_application_code || '--'}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryRow,
                  { flexDirection: 'column', alignItems: 'flex-start', gap: 3, paddingVertical: 10 },
                  isDarkMode && { borderBottomColor: '#334155' },
                ]}
              >
                <Text style={[styles.summaryLabel, isDarkMode && { color: '#94A3B8' }]}>
                  INSTITUTION
                </Text>
                <Text
                  style={[
                    styles.summaryValueInst,
                    { textAlign: 'left', flex: 0, width: '100%' },
                    isDarkMode && { color: '#F8FAFC' },
                  ]}
                >
                  {institutionDisplayName}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryRow,
                  { flexDirection: 'column', alignItems: 'flex-start', gap: 3, paddingVertical: 10, borderBottomWidth: 0 },
                ]}
              >
                <Text style={[styles.summaryLabel, isDarkMode && { color: '#94A3B8' }]}>
                  DOCUMENTS
                </Text>
                <Text
                  style={[
                    styles.summaryValueInst,
                    { textAlign: 'left', flex: 0, width: '100%', color: isDarkMode ? '#4ADE80' : '#15803D' },
                  ]}
                >
                  {documentsSummaryText}
                </Text>
              </View>
            </View>

            <View style={styles.confirmBtnRow}>
              <TouchableOpacity
                style={[styles.cancelBtn, { minHeight: 44 }, isDarkMode && styles.cancelBtnDark]}
                onPress={() => setConfirmModalVisible(false)}
                disabled={submitting}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Cancel grant submission"
              >
                <Text style={[styles.cancelBtnText, isDarkMode && { color: '#CBD5E1' }]} numberOfLines={1}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmSubmitBtn,
                  { backgroundColor: '#EA580C', minHeight: 44 },
                  submitting && styles.primaryBtnDisabled,
                ]}
                onPress={handleConfirmSubmit}
                disabled={submitting}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Confirm and submit grant application"
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.confirmSubmitBtnText} numberOfLines={1}>Confirm & Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* SUCCESS SUBMISSION MODAL */}
      <Modal
        visible={successModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setSuccessModalVisible(false)}
      >
        <View style={styles.successModalOverlay}>
          <Animated.View
            style={[
              styles.successModalCard,
              { borderRadius: 20, padding: 24 },
              isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
              {
                opacity: successModalAnim,
                transform: [
                  {
                    scale: successModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.96, 1],
                    }),
                  },
                  {
                    translateY: successModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View
              style={[
                styles.successIconContainer,
                { marginBottom: 14 },
                isDarkMode && { backgroundColor: '#052E16' },
              ]}
            >
              <IconSymbol
                name="checkmark.circle.fill"
                size={34}
                color={isDarkMode ? '#4ADE80' : '#16A34A'}
              />
            </View>

            <Text style={[styles.successModalTitle, { marginBottom: 8 }, isDarkMode && { color: '#F8FAFC' }]}>
              Application Submitted Successfully
            </Text>

            <Text
              style={[
                styles.successModalSub,
                { marginBottom: grantReferenceCode ? 14 : 20, lineHeight: 20 },
                isDarkMode && { color: '#94A3B8' },
              ]}
            >
              Your grant documents have been sent. Please go to the Scholarship Dashboard and wait for updates on your review and payout progress.
            </Text>

            {grantReferenceCode ? (
              <View
                style={{
                  backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                  borderWidth: 1,
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  marginBottom: 18,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: isDarkMode ? '#CBD5E1' : '#475569',
                    letterSpacing: 0.3,
                  }}
                >
                  {grantReferenceCode}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { width: '100%', marginTop: 0, backgroundColor: '#EA580C', borderRadius: 12 },
              ]}
              onPress={() => {
                setSuccessModalVisible(false);
                router.replace('/education/dashboard' as any);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>Go to Dashboard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ paddingVertical: 10, paddingHorizontal: 16, marginTop: 6 }}
              onPress={() => setSuccessModalVisible(false)}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  fontSize: 13.5,
                  fontWeight: '600',
                  color: isDarkMode ? '#94A3B8' : '#64748B',
                }}
              >
                Done
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* LARGE QR CODE PREVIEW MODAL */}
      <Modal
        visible={previewQrData !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setPreviewQrData(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
              borderRadius: 20,
              padding: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.25,
              shadowRadius: 15,
              elevation: 10,
            }}
          >
            {/* Modal Header */}
            <View
              style={{
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: isDarkMode ? '#0F3057' : '#EFF6FF',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <IconSymbol
                    name="qrcode"
                    size={18}
                    color={isDarkMode ? '#38BDF8' : '#0284C7'}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: isDarkMode ? '#F8FAFC' : '#0F172A',
                  }}
                >
                  Disbursement Claim QR
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setPreviewQrData(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: isDarkMode ? '#334155' : '#F1F5F9',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
                accessibilityRole="button"
                accessibilityLabel="Close QR preview"
              >
                <IconSymbol
                  name="xmark"
                  size={14}
                  color={isDarkMode ? '#94A3B8' : '#64748B'}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 12,
                color: isDarkMode ? '#94A3B8' : '#64748B',
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              Present this enlarged QR code at the disbursement counter for instant scanning.
            </Text>

            {/* BIG QR CODE CONTAINER */}
            {previewQrData ? (
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  padding: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 4,
                }}
              >
                <QRCode
                  value={previewQrData.qrValue}
                  size={Math.min(SCREEN_WIDTH - 100, 240)}
                  quietZone={8}
                />
              </View>
            ) : null}

            {/* Monospace Claim Reference Chip */}
            {previewQrData?.claimRef ? (
              <View
                style={{
                  marginTop: 14,
                  backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  alignItems: 'center',
                  width: '100%',
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: isDarkMode ? '#94A3B8' : '#64748B',
                    letterSpacing: 0.5,
                  }}
                >
                  CLAIM REFERENCE CODE
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '800',
                    color: isDarkMode ? '#FB923C' : '#EA580C',
                    fontFamily: 'monospace',
                    letterSpacing: 1.5,
                    marginTop: 2,
                  }}
                  selectable
                >
                  {previewQrData.claimRef}
                </Text>
              </View>
            ) : null}

            {/* Venue & Payout Details */}
            {(previewQrData?.venueName || previewQrData?.amount) && (
              <View
                style={{
                  marginTop: 10,
                  width: '100%',
                  padding: 10,
                  backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
                  borderRadius: 8,
                  gap: 4,
                }}
              >
                {previewQrData?.amount ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B' }}>Entitlement</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: isDarkMode ? '#34D399' : '#16A34A' }}>
                      {formatCurrency(previewQrData.amount)}
                    </Text>
                  </View>
                ) : null}
                {previewQrData?.venueName ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B' }}>Disbursement Venue</Text>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: isDarkMode ? '#CBD5E1' : '#334155' }}>
                      {previewQrData.venueName}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Brightness hint */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginTop: 12,
                marginBottom: 16,
              }}
            >
              <IconSymbol name="sun.max.fill" size={13} color="#F59E0B" />
              <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
                Increase screen brightness for optimal counter scanning
              </Text>
            </View>

            {/* Close Button */}
            <TouchableOpacity
              style={{
                width: '100%',
                paddingVertical: 12,
                borderRadius: 10,
                backgroundColor: isDarkMode ? '#334155' : '#0F172A',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={() => setPreviewQrData(null)}
              activeOpacity={0.8}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}
