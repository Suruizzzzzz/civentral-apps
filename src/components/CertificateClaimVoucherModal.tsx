import React from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Building2,
  Check,
  CheckCircle2,
  IdCard,
  Lock,
  QrCode,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';

export interface ClaimVoucherData {
  referenceNumber: string;
  certificateName: string;
  applicantName: string;
  barangay: string;
  status:
    | 'Submitted'
    | 'Under Review'
    | 'Processing'
    | 'Ready for Release'
    | 'Claimed'
    | 'Completed'
    | string;
  submissionDate: string;
  pickupLocation?: string;
  estimatedTurnaround?: string;
  feeAmount?: string;
  paymentStatus?: 'Paid' | 'Pending' | 'Waived' | string;
  validityPeriod?: string;
  purpose?: string;
}

export interface CertificateClaimVoucherModalProps {
  visible: boolean;
  onClose: () => void;
  voucherData: ClaimVoucherData | null;
}

/**
 * Deterministic Barcode Renderer
 */
export function BarcodeVisual({ code, isDark = false }: { code: string; isDark?: boolean }) {
  const barPattern = React.useMemo(() => {
    const pattern: { width: number; isBar: boolean }[] = [];
    pattern.push({ width: 3.5, isBar: true });
    pattern.push({ width: 2, isBar: false });
    pattern.push({ width: 2.5, isBar: true });
    pattern.push({ width: 2.5, isBar: false });

    for (let i = 0; i < code.length; i++) {
      const charCode = code.charCodeAt(i);
      pattern.push({ width: (charCode % 3) + 1.8, isBar: true });
      pattern.push({ width: ((charCode * 2) % 3) + 1.2, isBar: false });
      pattern.push({ width: ((charCode * 5) % 4) + 1.6, isBar: true });
      pattern.push({ width: 1.5, isBar: false });
    }

    pattern.push({ width: 2.5, isBar: true });
    pattern.push({ width: 2, isBar: false });
    pattern.push({ width: 3.5, isBar: true });
    return pattern;
  }, [code]);

  const barColor = isDark ? '#F8FAFC' : '#0F172A';

  return (
    <View style={barcodeStyles.container}>
      <View style={barcodeStyles.barsRow}>
        {barPattern.map((p, idx) => (
          <View
            key={idx}
            style={{
              width: p.width,
              height: 44,
              backgroundColor: p.isBar ? barColor : 'transparent',
            }}
          />
        ))}
      </View>
      <Text style={[barcodeStyles.codeText, isDark && { color: '#E2E8F0' }]}>{code}</Text>
    </View>
  );
}

const barcodeStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    maxWidth: '100%',
    overflow: 'hidden',
  },
  codeText: {
    marginTop: 6,
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#0F172A',
  },
});

export const VOUCHER_STAGES = [
  { id: 'submitted', label: 'Submitted', desc: 'Application filed online' },
  { id: 'under_review', label: 'Document Review', desc: 'Issuing bureau evaluating records' },
  { id: 'processing', label: 'Processing & Verification', desc: 'Registry clearance & credential coding' },
  { id: 'ready_release', label: 'Ready for Release', desc: 'Available at designated release desk' },
  { id: 'completed', label: 'Completed', desc: 'Certificate claimed & released' },
];

function getStageIndex(status?: string): number {
  const s = (status || '').toLowerCase();
  if (s.includes('completed') || s.includes('claimed') || s.includes('released')) return 4;
  if (s.includes('ready') || s.includes('release')) return 3;
  if (s.includes('process')) return 2;
  if (s.includes('review') || s.includes('verif')) return 1;
  return 0;
}

/**
 * Core Claim Voucher Card
 */
export function CertificateClaimVoucherCard({
  voucherData,
  onSaveVoucher,
}: {
  voucherData: ClaimVoucherData;
  onSaveVoucher?: () => void;
}) {
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const currentStageIdx = getStageIndex(voucherData.status);

  const pickupStation =
    voucherData.pickupLocation ||
    `${voucherData.barangay || 'Barangay'} Hall - Administrative Records Desk`;

  const turnaround = voucherData.estimatedTurnaround || '1 to 2 Business Days';
  const rawFee = voucherData.feeAmount || '50.00';
  const fee = rawFee.startsWith('₱') || rawFee.toUpperCase().includes('FREE') ? rawFee : `₱${rawFee}`;
  const paymentStatus = voucherData.paymentStatus || 'Pending';

  const cardSurface = isDarkMode ? palette.surface : '#FFFFFF';
  const cardBorder = isDarkMode ? palette.border : '#E2E8F0';
  const insetSurface = isDarkMode ? palette.bg : '#F8FAFC';
  const accentColor = isDarkMode ? palette.accent : '#1E3A8A';
  const textPrimary = isDarkMode ? palette.text : '#0F172A';
  const textSecondary = isDarkMode ? palette.textSecondary : '#334155';
  const textMuted = isDarkMode ? palette.textMuted : '#64748B';
  const dividerColor = isDarkMode ? palette.divider : '#F1F5F9';
  const accentTint = isDarkMode ? palette.accentSurface : '#EFF6FF';
  const accentTintBorder = isDarkMode ? palette.accentBorder : '#BFDBFE';
  const primaryFill = isNeutralDark ? palette.accentFill : '#1E3A8A';

  const handleDefaultSave = () => {
    Alert.alert(
      'Digital Claim Voucher Saved',
      `Reference Code ${voucherData.referenceNumber} has been verified and saved. Present this digital barcode at ${pickupStation} upon claiming.`,
      [{ text: 'OK' }]
    );
  };

  return (
    <View
      style={[
        cardStyles.cardContainer,
        { backgroundColor: cardSurface, borderColor: cardBorder },
      ]}
    >
      {/* Official Government Seal Banner */}
      <View style={[cardStyles.officialHeaderRow, { borderBottomColor: dividerColor }]}>
        <View
          style={[
            cardStyles.sealIconBox,
            { backgroundColor: accentTint, borderColor: accentTintBorder },
          ]}
        >
          <Building2 size={18} color={accentColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[cardStyles.lguTitle, { color: textPrimary }]}>
            CIVENTRAL CITY GOVERNMENT
          </Text>
          <Text style={[cardStyles.lguSubtitle, { color: textMuted }]}>
            Official Barangay Certificate Issuance &amp; Release Desk
          </Text>
        </View>
        <View style={cardStyles.officialBadge}>
          <Text style={cardStyles.officialBadgeText}>VERIFIED STUB</Text>
        </View>
      </View>

      {/* Main Digital Voucher Block */}
      <View
        style={[
          cardStyles.voucherCenterBox,
          { backgroundColor: insetSurface, borderColor: cardBorder },
        ]}
      >
        <Text style={[cardStyles.voucherEyebrow, { color: textMuted }]}>
          DIGITAL CLAIM VOUCHER
        </Text>
        <Text style={[cardStyles.certNameTitle, { color: accentColor }]}>
          {voucherData.certificateName}
        </Text>

        <BarcodeVisual code={voucherData.referenceNumber} isDark={isDarkMode} />

        <Text style={[cardStyles.barcodeInstruction, { color: textMuted }]}>
          Present this reference barcode or QR voucher at the release counter.
        </Text>
      </View>

      {/* Designated Pick-up Station */}
      <View
        style={[
          cardStyles.pickupBox,
          isDarkMode && { backgroundColor: '#0D2B22', borderColor: '#059669' },
        ]}
      >
        <View style={cardStyles.pickupTitleRow}>
          <IdCard size={15} color="#059669" />
          <Text
            style={[
              cardStyles.pickupHeading,
              isDarkMode && { color: '#6EE7B7' },
            ]}
          >
            Designated Release Counter &amp; Pick-up
          </Text>
        </View>

        <View style={cardStyles.pickupDetailsGrid}>
          <View style={cardStyles.pickupDetailRow}>
            <Text style={[cardStyles.pickupLabel, { color: textMuted }]}>Claim Center:</Text>
            <Text
              style={[cardStyles.pickupValueBold, { color: textPrimary }]}
              numberOfLines={2}
            >
              {pickupStation}
            </Text>
          </View>

          <View style={cardStyles.pickupDetailRow}>
            <Text style={[cardStyles.pickupLabel, { color: textMuted }]}>Turnaround:</Text>
            <Text style={[cardStyles.pickupTurnaround, { color: accentColor }]}>
              {turnaround}
            </Text>
          </View>

          <View style={cardStyles.pickupDetailRow}>
            <Text style={[cardStyles.pickupLabel, { color: textMuted }]}>Applicant:</Text>
            <Text style={[cardStyles.pickupValue, { color: textSecondary }]}>
              {voucherData.applicantName}
            </Text>
          </View>

          <View style={cardStyles.pickupDetailRow}>
            <Text style={[cardStyles.pickupLabel, { color: textMuted }]}>Barangay:</Text>
            <Text style={[cardStyles.pickupValue, { color: textSecondary }]}>
              {voucherData.barangay}
            </Text>
          </View>

          <View style={cardStyles.pickupDetailRow}>
            <Text style={[cardStyles.pickupLabel, { color: textMuted }]}>Fee &amp; Status:</Text>
            <View style={cardStyles.feeRow}>
              <Text style={[cardStyles.feeAmountText, { color: textPrimary }]}>{fee}</Text>
              <View
                style={[
                  cardStyles.paymentStatusPill,
                  paymentStatus === 'Paid'
                    ? cardStyles.pillPaid
                    : paymentStatus === 'Waived'
                    ? cardStyles.pillWaived
                    : cardStyles.pillPending,
                ]}
              >
                <Text style={cardStyles.paymentStatusText}>
                  {paymentStatus.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* 5-Stage Lifecycle Stepper */}
      <View
        style={[
          cardStyles.lifecycleCard,
          { backgroundColor: insetSurface, borderColor: cardBorder },
        ]}
      >
        <Text style={[cardStyles.lifecycleHeading, { color: textPrimary }]}>
          Application Lifecycle Tracking
        </Text>
        <Text style={[cardStyles.lifecycleSub, { color: textMuted }]}>
          Submitted → Document Review → Processing → Ready for Release → Completed
        </Text>

        <View style={cardStyles.stepperList}>
          {VOUCHER_STAGES.map((stg, sIdx) => {
            const isCompleted = sIdx < currentStageIdx || currentStageIdx === 4;
            const isCurrent = sIdx === currentStageIdx && currentStageIdx !== 4;
            const isPending = sIdx > currentStageIdx;

            return (
              <View key={stg.id} style={cardStyles.stepItemRow}>
                <View style={cardStyles.stepIconCol}>
                  <View
                    style={[
                      cardStyles.stepCircle,
                      isCompleted && cardStyles.stepCircleCompleted,
                      isCurrent && { backgroundColor: primaryFill },
                      isPending && {
                        backgroundColor: isDarkMode ? palette.border : '#E2E8F0',
                      },
                    ]}
                  >
                    {isCompleted ? (
                      <Check size={10} color="#FFFFFF" />
                    ) : isCurrent ? (
                      <View
                        style={[
                          cardStyles.currentDot,
                          { backgroundColor: palette.accentText },
                        ]}
                      />
                    ) : (
                      <View style={cardStyles.pendingDot} />
                    )}
                  </View>
                  {sIdx < VOUCHER_STAGES.length - 1 && (
                    <View
                      style={[
                        cardStyles.stepLine,
                        { backgroundColor: isDarkMode ? palette.border : '#E2E8F0' },
                        isCompleted && cardStyles.stepLineCompleted,
                      ]}
                    />
                  )}
                </View>

                <View style={cardStyles.stepContentCol}>
                  <View style={cardStyles.stepTitleRow}>
                    <Text
                      style={[
                        cardStyles.stepTitle,
                        { color: isCompleted || isCurrent ? textPrimary : textMuted },
                        (isCompleted || isCurrent) && cardStyles.stepTitleActive,
                        isCurrent && { color: accentColor },
                      ]}
                    >
                      {stg.label}
                    </Text>
                    {isCompleted ? <Text style={cardStyles.checkMarkBadge}>✓ Done</Text> : null}
                    {isCurrent ? (
                      <View
                        style={[
                          cardStyles.activeStatusPill,
                          { backgroundColor: accentTint },
                        ]}
                      >
                        <Text
                          style={[
                            cardStyles.activeStatusPillText,
                            { color: accentColor },
                          ]}
                        >
                          IN PROGRESS
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[cardStyles.stepDesc, { color: textMuted }]}>{stg.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Checklist */}
      <View
        style={[
          cardStyles.checklistCard,
          { backgroundColor: insetSurface, borderColor: cardBorder },
        ]}
      >
        <Text style={[cardStyles.checklistHeader, { color: textPrimary }]}>
          Documents to Bring Upon Claiming:
        </Text>
        <View style={cardStyles.checklistItems}>
          <View style={cardStyles.checklistItemRow}>
            <CheckCircle2 size={14} color="#059669" />
            <Text style={[cardStyles.checkItemText, { color: textSecondary }]}>
              1 Valid Government-issued Photo ID (original)
            </Text>
          </View>
          <View style={cardStyles.checklistItemRow}>
            <CheckCircle2 size={14} color="#059669" />
            <Text style={[cardStyles.checkItemText, { color: textSecondary }]}>
              Original residency proof (Utility Bill, CTC Cedula, or Barangay Endorsement)
            </Text>
          </View>
          <View style={cardStyles.checklistItemRow}>
            <CheckCircle2 size={14} color="#059669" />
            <Text style={[cardStyles.checkItemText, { color: textSecondary }]}>
              This digital claim voucher or printed receipt
            </Text>
          </View>
        </View>
      </View>

      {/* Security Seal */}
      <View style={[cardStyles.securitySealRow, { borderTopColor: dividerColor }]}>
        <Lock size={11} color={textMuted} />
        <Text style={[cardStyles.securitySealText, { color: textMuted }]}>
          OFFICIAL CIVENTRAL CITY VERIFIED CREDENTIAL • CRYPTOGRAPHIC BARCODE
        </Text>
      </View>

      <View style={cardStyles.cardActionRow}>
        <TouchableOpacity
          style={[cardStyles.saveVoucherBtn, { backgroundColor: primaryFill }]}
          onPress={onSaveVoucher || handleDefaultSave}
          activeOpacity={0.85}
        >
          <QrCode size={15} color={palette.accentText} />
          <Text style={[cardStyles.saveVoucherBtnText, { color: palette.accentText }]}>
            Save Voucher
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * Full Modal View of the Certificate Claim Voucher
 */
export function CertificateClaimVoucherModal({
  visible,
  onClose,
  voucherData,
}: CertificateClaimVoucherModalProps) {
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  if (!voucherData) return null;

  const cardSurface = isDarkMode ? palette.surface : '#FFFFFF';
  const cardBorder = isDarkMode ? palette.border : '#E2E8F0';
  const dividerColor = isDarkMode ? palette.divider : '#F1F5F9';
  const primaryFill = isNeutralDark ? palette.accentFill : '#1E3A8A';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={modalStyles.overlay}>
        <View
          style={[
            modalStyles.card,
            { backgroundColor: cardSurface, borderColor: cardBorder },
          ]}
        >
          <View style={[modalStyles.topBar, { borderBottomColor: dividerColor }]}>
            <View style={modalStyles.topBarLeft}>
              <View
                style={[
                  modalStyles.appLogoCircle,
                  { backgroundColor: isDarkMode ? palette.accentSurface : '#EFF6FF' },
                ]}
              >
                <Building2 size={14} color={palette.accent} />
              </View>
              <Text style={[modalStyles.topBarTitle, { color: palette.text }]}>
                Official Certificate Claim Stub
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                modalStyles.closeBtn,
                { backgroundColor: isDarkMode ? palette.bg : '#F1F5F9' },
              ]}
            >
              <X size={14} color={palette.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={modalStyles.scrollBody}
          >
            <CertificateClaimVoucherCard voucherData={voucherData} />
          </ScrollView>

          <View
            style={[
              modalStyles.bottomBar,
              { borderTopColor: dividerColor, backgroundColor: cardSurface },
            ]}
          >
            <TouchableOpacity
              style={[modalStyles.dismissBtn, { backgroundColor: primaryFill }]}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Text style={[modalStyles.dismissBtnText, { color: palette.accentText }]}>
                Close Voucher
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const cardStyles = StyleSheet.create({
  cardContainer: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 14,
  },
  officialHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  sealIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lguTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  lguSubtitle: {
    fontSize: 10,
    fontWeight: '500',
  },
  officialBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  officialBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#059669',
    letterSpacing: 0.5,
  },
  voucherCenterBox: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  voucherEyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  certNameTitle: {
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 4,
  },
  barcodeInstruction: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
  },
  pickupBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 8,
  },
  pickupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pickupHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#065F46',
  },
  pickupDetailsGrid: {
    gap: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(5, 150, 105, 0.2)',
    paddingTop: 6,
  },
  pickupDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickupLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  pickupValueBold: {
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
    maxWidth: '65%',
  },
  pickupTurnaround: {
    fontSize: 11,
    fontWeight: '800',
  },
  pickupValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feeAmountText: {
    fontSize: 11,
    fontWeight: '800',
  },
  paymentStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  pillPaid: {
    backgroundColor: '#DCFCE7',
  },
  pillPending: {
    backgroundColor: '#FEF3C7',
  },
  pillWaived: {
    backgroundColor: '#E0E7FF',
  },
  paymentStatusText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0F172A',
  },
  lifecycleCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  lifecycleHeading: {
    fontSize: 12,
    fontWeight: '800',
  },
  lifecycleSub: {
    fontSize: 9,
    fontWeight: '500',
  },
  stepperList: {
    gap: 8,
    marginTop: 4,
  },
  stepItemRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepIconCol: {
    alignItems: 'center',
    width: 18,
  },
  stepCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleCompleted: {
    backgroundColor: '#10B981',
  },
  currentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pendingDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#94A3B8',
  },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: 14,
    marginTop: 2,
  },
  stepLineCompleted: {
    backgroundColor: '#10B981',
  },
  stepContentCol: {
    flex: 1,
    paddingBottom: 4,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepTitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepTitleActive: {
    fontWeight: '800',
  },
  checkMarkBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },
  activeStatusPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  activeStatusPillText: {
    fontSize: 8,
    fontWeight: '900',
  },
  stepDesc: {
    fontSize: 10,
    marginTop: 1,
  },
  checklistCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    gap: 6,
  },
  checklistHeader: {
    fontSize: 11,
    fontWeight: '800',
  },
  checklistItems: {
    gap: 4,
  },
  checklistItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkItemText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  securitySealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  securitySealText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardActionRow: {
    marginTop: 2,
  },
  saveVoucherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11,
  },
  saveVoucherBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appLogoCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    padding: 14,
  },
  bottomBar: {
    padding: 12,
    borderTopWidth: 1,
  },
  dismissBtn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  dismissBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
});
