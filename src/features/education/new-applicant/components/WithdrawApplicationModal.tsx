import React, { useEffect, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import { DialogCard } from '@/src/components/ui/DialogCard';
import { useEducationTheme } from '../../styles/common.styles';

export interface WithdrawApplicationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmWithdraw: (applicationId: number | string, reason: string) => Promise<void> | void;
  applicationTitle?: string;
  referenceCode?: string | null;
  applicationId?: number | string | null;
  recordType?: 'Application' | 'Renewal';
  isSubmitting?: boolean;
  isDarkMode?: boolean;
  title?: string;
  description?: string;
  reasons?: string[];
  keepLabel?: string;
  confirmLabel?: string;
  submittingLabel?: string;
}

const WITHDRAWAL_REASONS = [
  'Applying to a different scholarship program',
  'Transferred school or course',
  'No longer eligible',
  'Personal reasons',
  'Other',
];

export function WithdrawApplicationModal({
  visible,
  onClose,
  onConfirmWithdraw,
  applicationTitle,
  referenceCode,
  applicationId,
  recordType,
  isSubmitting = false,
  isDarkMode: propDark,
  title = 'Withdraw Application?',
  description,
  reasons,
  keepLabel = 'Keep Application',
  confirmLabel = 'Confirm Withdrawal',
  submittingLabel = 'Withdrawing...',
}: WithdrawApplicationModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const activeReasons = reasons && reasons.length > 0 ? reasons : WITHDRAWAL_REASONS;
  const [withdrawReason, setWithdrawReason] = useState<string | null>(null);
  const [otherReasonText, setOtherReasonText] = useState('');
  const { showDialog, dialogProps } = useAppDialog();

  const isRenewal = recordType === 'Renewal' || title.toLowerCase().includes('renewal');
  const resolvedDescription =
    description ??
    (isRenewal
      ? 'This cannot be undone. You may submit a new renewal while the period remains open.'
      : 'This cannot be undone. Withdrawal is only available while your application is still Submitted.');

  const contextLabel = [applicationTitle, referenceCode].filter(Boolean).join(' • ');

  const isReasonValid =
    Boolean(withdrawReason) &&
    (withdrawReason !== 'Other' || otherReasonText.trim().length > 0);
  const isConfirmDisabled = isSubmitting || !isReasonValid;

  useEffect(() => {
    if (visible) {
      setWithdrawReason(null);
      setOtherReasonText('');
    }
  }, [visible]);

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const handleConfirm = () => {
    if (!withdrawReason) {
      showDialog({
        title: 'Reason Required',
        message: 'Please select a reason for withdrawal.',
        tone: 'warning',
      });
      return;
    }

    let finalReason = withdrawReason;
    if (withdrawReason === 'Other') {
      const trimmed = otherReasonText.trim();
      if (!trimmed) {
        showDialog({
          title: 'Reason Required',
          message: 'Please provide specific details for "Other" reason.',
          tone: 'warning',
        });
        return;
      }
      finalReason = `Other: ${trimmed}`;
    }

    const targetId = applicationId ?? 0;
    onConfirmWithdraw(targetId, finalReason);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View
        style={[
          modalStyles.backdrop,
          isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
        ]}
      >
        <DialogCard
          style={[
            modalStyles.dialogCard,
            isDarkMode && {
              backgroundColor: isNeutralDark ? card.backgroundColor : '#1E293B',
              borderColor: isNeutralDark ? palette.border : '#334155',
              shadowOpacity: 0.28,
            },
          ]}
        >
          <Text
            style={[
              modalStyles.title,
              isDarkMode && { color: palette.text },
            ]}
          >
            {title}
          </Text>

          {contextLabel ? (
            <View
              style={[
                modalStyles.contextPill,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? elevated.backgroundColor : '#0F172A',
                  borderColor: isNeutralDark ? palette.border : '#334155',
                },
              ]}
            >
              <Text
                style={[
                  modalStyles.contextPillText,
                  isDarkMode && { color: palette.textSecondary },
                ]}
                numberOfLines={1}
              >
                {contextLabel}
              </Text>
            </View>
          ) : null}

          <Text
            style={[
              modalStyles.description,
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            {resolvedDescription}
          </Text>

          <Text
            style={[
              modalStyles.sectionLabel,
              isDarkMode && { color: palette.textMuted },
            ]}
          >
            Reason for Withdrawal
          </Text>

          <View style={modalStyles.reasonList}>
            {activeReasons.map((opt) => {
              const isSelected = withdrawReason === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[
                    modalStyles.reasonRow,
                    isDarkMode && {
                      backgroundColor: isNeutralDark ? 'rgba(255,255,255,0.02)' : '#0F172A',
                      borderColor: isNeutralDark ? palette.border : '#334155',
                    },
                    isSelected && (isDarkMode
                      ? {
                          backgroundColor: isNeutralDark ? elevated.backgroundColor : '#273549',
                          borderColor: '#E2E8F0',
                        }
                      : modalStyles.reasonRowActive),
                  ]}
                  onPress={() => setWithdrawReason(opt)}
                  disabled={isSubmitting}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      modalStyles.radioOuter,
                      isDarkMode && { borderColor: '#64748B' },
                      isSelected && {
                        borderColor: isDarkMode ? '#F8FAFC' : '#0F172A',
                      },
                    ]}
                  >
                    {isSelected && (
                      <View
                        style={[
                          modalStyles.radioInner,
                          { backgroundColor: isDarkMode ? '#F8FAFC' : '#0F172A' },
                        ]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      modalStyles.reasonText,
                      isDarkMode && { color: palette.textSecondary },
                      isSelected && {
                        color: isDarkMode ? palette.text : '#0F172A',
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {withdrawReason === 'Other' && (
            <View style={modalStyles.otherWrap}>
              <Text
                style={[
                  modalStyles.otherLabel,
                  isDarkMode && { color: palette.textMuted },
                ]}
              >
                Details
              </Text>
              <TextInput
                style={[
                  modalStyles.otherInput,
                  isDarkMode && {
                    borderColor: isNeutralDark ? palette.border : '#475569',
                    backgroundColor: isNeutralDark ? palette.bg : '#0F172A',
                    color: palette.text,
                  },
                ]}
                multiline
                numberOfLines={3}
                placeholder="Enter details..."
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                value={otherReasonText}
                onChangeText={setOtherReasonText}
                editable={!isSubmitting}
              />
            </View>
          )}

          <View style={modalStyles.footerRow}>
            <TouchableOpacity
              style={[
                modalStyles.keepBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? elevated.backgroundColor : '#0F172A',
                  borderColor: isNeutralDark ? palette.border : '#334155',
                },
              ]}
              onPress={handleClose}
              disabled={isSubmitting}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  modalStyles.keepBtnText,
                  isDarkMode && { color: palette.textSecondary },
                ]}
              >
                {keepLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                modalStyles.confirmBtn,
                isConfirmDisabled && (isDarkMode
                  ? { backgroundColor: '#334155', borderColor: '#334155' }
                  : modalStyles.confirmBtnDisabled),
              ]}
              onPress={handleConfirm}
              disabled={isConfirmDisabled}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  modalStyles.confirmBtnText,
                  isConfirmDisabled && { color: isDarkMode ? '#64748B' : '#94A3B8' },
                ]}
              >
                {isSubmitting ? submittingLabel : confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </DialogCard>
      </View>
      <AppDialog {...dialogProps} />
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  contextPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginBottom: 10,
  },
  contextPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  description: {
    fontSize: 13,
    lineHeight: 18.5,
    color: '#475569',
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#64748B',
    marginBottom: 8,
  },
  reasonList: {
    gap: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  reasonRowActive: {
    borderColor: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  radioOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.75,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  reasonText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#334155',
  },
  otherWrap: {
    marginTop: 10,
  },
  otherLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  otherInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    borderRadius: 10,
    padding: 10,
    fontSize: 12.5,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  keepBtn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  keepBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  confirmBtn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#991B1B',
    backgroundColor: '#B91C1C',
  },
  confirmBtnDisabled: {
    borderColor: '#E2E8F0',
    backgroundColor: '#E2E8F0',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
