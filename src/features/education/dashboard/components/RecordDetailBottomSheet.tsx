import { CheckCircle2, Copy, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Clipboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { getStatusColors } from '@/src/utils';
import { RENEWAL_WITHDRAWABLE_STATUSES } from '../../renewal/api/renewalApi';
import { useEducationTheme } from '../../styles/common.styles';
import type { HistoryRecord } from '../useScholarshipHistory';

export interface RecordDetailBottomSheetProps {
  visible: boolean;
  record: HistoryRecord | null;
  isDarkMode: boolean;
  onClose: () => void;
  onWithdrawPress?: (record: HistoryRecord) => void;
}

export function RecordDetailBottomSheet({
  visible,
  record,
  isDarkMode: propDark,
  onClose,
  onWithdrawPress,
}: RecordDetailBottomSheetProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, badge, badgeText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const [copiedKey, setCopiedKey] = useState<'record' | 'grant' | null>(null);
  const [cachedRecord, setCachedRecord] = useState<HistoryRecord | null>(record);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible,
    onClose,
  });

  useEffect(() => {
    if (record) {
      setCachedRecord(record);
    }
  }, [record]);

  useEffect(() => {
    setCopiedKey(null);
  }, [record?.id, visible]);

  const displayRecord = record || cachedRecord;
  if (!isMounted || !displayRecord) return null;

  const effectiveRawStatus = (displayRecord.rawStatus || displayRecord.status).trim();
  const statusColors = getStatusColors(effectiveRawStatus, isDarkMode);
  const canWithdrawApplication =
    displayRecord.recordType === 'Application' &&
    Boolean(displayRecord.rawId) &&
    effectiveRawStatus === 'Submitted';
  const canWithdrawRenewal =
    displayRecord.recordType === 'Renewal' &&
    Boolean(displayRecord.rawId) &&
    RENEWAL_WITHDRAWABLE_STATUSES.includes(
      effectiveRawStatus as (typeof RENEWAL_WITHDRAWABLE_STATUSES)[number]
    );
  const canWithdrawRecord =
    Boolean(onWithdrawPress) && (canWithdrawApplication || canWithdrawRenewal);
  const isAlreadyTerminated = ['withdrawn', 'cancelled'].includes(
    effectiveRawStatus.toLowerCase()
  );
  const withdrawLockedMessage =
    Boolean(onWithdrawPress) &&
    !canWithdrawRecord &&
    !isAlreadyTerminated &&
    (displayRecord.recordType === 'Application' || displayRecord.recordType === 'Renewal')
      ? displayRecord.recordType === 'Application'
        ? 'Review has started — withdrawal is only available while Submitted.'
        : 'Withdrawal is no longer available at this stage.'
      : null;
  const withdrawButtonLabel =
    displayRecord.recordType === 'Renewal' ? 'Withdraw Renewal' : 'Withdraw Application';
  const refValue = displayRecord.referenceCode || displayRecord.id;
  const attachedGrant = displayRecord.attachedGrant;
  const grantStatusColors = attachedGrant
    ? getStatusColors(attachedGrant.status, isDarkMode)
    : null;

  const handleCopyText = (val: string, key: 'record' | 'grant') => {
    if (!val) return;
    Clipboard.setString(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const amountOrStageLabel = displayRecord.amountDisplay ? 'Amount' : 'Stage / Status';
  const amountOrStageValue =
    displayRecord.amountDisplay ||
    displayRecord.rawStatus ||
    displayRecord.stageLabel ||
    displayRecord.status;

  const defaultSummaryText =
    displayRecord.recordType === 'Grant'
      ? 'Financial assistance release processed and tracked by the Scholarship Office.'
      : displayRecord.recordType === 'Renewal'
        ? 'Term continuation and academic eligibility renewal record.'
        : 'Scholarship program application and admission evaluation record.';

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View style={sheetStyles.overlay} accessibilityViewIsModal={true}>
        <Animated.View
          style={[
            sheetStyles.backdrop,
            { opacity: backdropOpacity },
            isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.sheet,
            {
              paddingBottom: Math.max(insets.bottom + 14, 20),
              transform: [{ translateY }],
            },
            isDarkMode && card,
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panHandlers}>
            <View style={sheetStyles.handleRow}>
              <View
                style={[
                  sheetStyles.handleBar,
                  isDarkMode && { backgroundColor: isNeutralDark ? '#3F3F46' : '#475569' },
                ]}
              />
            </View>

            <View
              style={[
                sheetStyles.header,
                isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
              ]}
            >
              <View style={sheetStyles.headerTopBar}>
                <View
                  style={[
                    sheetStyles.typeBadge,
                    isDarkMode && badge,
                  ]}
                >
                  <Text
                    style={[
                      sheetStyles.typeBadgeText,
                      isDarkMode && badgeText,
                    ]}
                  >
                    {displayRecord.recordType.toUpperCase()}
                  </Text>
                </View>

                <View style={sheetStyles.headerRightGroup}>
                  <View style={sheetStyles.statusRow}>
                    <View
                      style={[
                        sheetStyles.statusDot,
                        { backgroundColor: statusColors.dotColor || palette.accentFill },
                      ]}
                    />
                    <Text
                      style={[
                        sheetStyles.statusText,
                        isDarkMode && { color: palette.text },
                      ]}
                    >
                      {effectiveRawStatus.toUpperCase()}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      sheetStyles.closeBtn,
                      isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#0F172A' }),
                    ]}
                    onPress={() => animateClose()}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel="Close record details"
                  >
                    <X
                      size={17}
                      color={isDarkMode ? palette.textSecondary : '#475569'}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Text
                style={[
                  sheetStyles.title,
                  isDarkMode && { color: palette.text },
                ]}
                numberOfLines={2}
              >
                {displayRecord.programTitle}
              </Text>

              {displayRecord.categorySubtitle ? (
                <Text
                  style={[
                    sheetStyles.subtitle,
                    isDarkMode && { color: palette.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {displayRecord.categorySubtitle}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={sheetStyles.body}
            contentContainerStyle={sheetStyles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Key Summary Strip */}
            <View
              style={[
                sheetStyles.summaryBox,
                isDarkMode && (isNeutralDark ? elevated : {
                  backgroundColor: '#0F172A',
                  borderColor: '#293548',
                }),
              ]}
            >
              <View style={sheetStyles.summaryGridRow}>
                <View style={sheetStyles.summaryCellWide}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Academic Period
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      isDarkMode && { color: palette.text },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {displayRecord.academicPeriod}
                  </Text>
                </View>

                <View style={sheetStyles.summaryCellNarrow}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Date
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      isDarkMode && { color: palette.text },
                    ]}
                    numberOfLines={1}
                  >
                    {displayRecord.date || '—'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  sheetStyles.summaryDivider,
                  isDarkMode && { backgroundColor: palette.divider },
                ]}
              />

              <View style={sheetStyles.summaryGridRow}>
                <View style={sheetStyles.summaryCellWide}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Reference No.
                  </Text>
                  <View style={sheetStyles.refValueRow}>
                    <Text
                      style={[
                        sheetStyles.summaryValue,
                        sheetStyles.monoText,
                        { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                        isDarkMode && { color: palette.text },
                      ]}
                      numberOfLines={1}
                    >
                      {refValue}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleCopyText(refValue, 'record')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel="Copy reference number"
                    >
                      {copiedKey === 'record' ? (
                        <CheckCircle2 size={14} color="#16A34A" />
                      ) : (
                        <Copy
                          size={14}
                          color={palette.accent}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={sheetStyles.summaryCellNarrow}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    {amountOrStageLabel}
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      isDarkMode && { color: palette.text },
                    ]}
                    numberOfLines={1}
                  >
                    {amountOrStageValue}
                  </Text>
                </View>
              </View>
            </View>

            {/* Attached Grant / Financial Release Section */}
            {attachedGrant ? (
              <View style={sheetStyles.section}>
                <View style={sheetStyles.sectionHeaderRow}>
                  <Text
                    style={[
                      sheetStyles.sectionTitle,
                      isDarkMode && { color: palette.text },
                    ]}
                  >
                    Grant / Financial Release
                  </Text>
                  <Text
                    style={[
                      sheetStyles.grantStatusText,
                      { color: grantStatusColors?.textColor || palette.accent },
                    ]}
                  >
                    {attachedGrant.status.toUpperCase()}
                  </Text>
                </View>

                <View
                  style={[
                    sheetStyles.summaryBox,
                    isDarkMode && (isNeutralDark ? elevated : {
                      backgroundColor: '#0F172A',
                      borderColor: '#293548',
                    }),
                  ]}
                >
                  <View style={sheetStyles.summaryGridRow}>
                    <View style={sheetStyles.summaryCellWide}>
                      <Text
                        style={[
                          sheetStyles.summaryLabel,
                          isDarkMode && { color: palette.textMuted },
                        ]}
                      >
                        Release Ref.
                      </Text>
                      <View style={sheetStyles.refValueRow}>
                        <Text
                          style={[
                            sheetStyles.summaryValue,
                            sheetStyles.monoText,
                            { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                            isDarkMode && { color: palette.text },
                          ]}
                          numberOfLines={1}
                        >
                          {attachedGrant.referenceCode || '—'}
                        </Text>
                        {attachedGrant.referenceCode ? (
                          <TouchableOpacity
                            onPress={() => handleCopyText(attachedGrant.referenceCode!, 'grant')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Copy grant release reference"
                          >
                            {copiedKey === 'grant' ? (
                              <CheckCircle2 size={14} color="#16A34A" />
                            ) : (
                              <Copy
                                size={14}
                                color={palette.accent}
                              />
                            )}
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>

                    <View style={sheetStyles.summaryCellNarrow}>
                      <Text
                        style={[
                          sheetStyles.summaryLabel,
                          isDarkMode && { color: palette.textMuted },
                        ]}
                      >
                        Amount
                      </Text>
                      <Text
                        style={[
                          sheetStyles.summaryValue,
                          isDarkMode && { color: palette.accent },
                        ]}
                        numberOfLines={1}
                      >
                        {attachedGrant.amountDisplay || '—'}
                      </Text>
                    </View>
                  </View>

                  {attachedGrant.date ? (
                    <>
                      <View
                        style={[
                          sheetStyles.summaryDivider,
                          isDarkMode && { backgroundColor: palette.divider },
                        ]}
                      />
                      <View style={sheetStyles.summaryGridRow}>
                        <View style={sheetStyles.summaryCellWide}>
                          <Text
                            style={[
                              sheetStyles.summaryLabel,
                              isDarkMode && { color: palette.textMuted },
                            ]}
                          >
                            Release Date
                          </Text>
                          <Text
                            style={[
                              sheetStyles.summaryValue,
                              isDarkMode && { color: palette.text },
                            ]}
                          >
                            {attachedGrant.date}
                          </Text>
                        </View>
                      </View>
                    </>
                  ) : null}
                </View>

                {attachedGrant.components && attachedGrant.components.length > 0 ? (
                  <View style={sheetStyles.componentsList}>
                    {attachedGrant.components.map((comp, idx) => (
                      <View
                        key={`grant-comp-${comp.label}-${idx}`}
                        style={[
                          sheetStyles.componentRow,
                          isDarkMode && (isNeutralDark ? elevated : {
                            backgroundColor: '#0F172A',
                            borderColor: '#293548',
                          }),
                        ]}
                      >
                        <View style={sheetStyles.componentLeft}>
                          <Text
                            style={[
                              sheetStyles.componentTitle,
                              isDarkMode && { color: palette.text },
                            ]}
                          >
                            {comp.label}
                          </Text>
                          <Text
                            style={[
                              sheetStyles.componentMeta,
                              isDarkMode && { color: palette.textMuted },
                            ]}
                          >
                            {[comp.method, comp.status, comp.date].filter(Boolean).join(' • ')}
                          </Text>
                        </View>
                        {comp.amount ? (
                          <Text
                            style={[
                              sheetStyles.componentAmount,
                              isDarkMode && { color: palette.accent },
                            ]}
                          >
                            {comp.amount}
                          </Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Timeline / Payout / Evaluation Details */}
            <View style={sheetStyles.section}>
              <Text
                style={[
                  sheetStyles.sectionTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                {displayRecord.components && displayRecord.components.length > 0
                  ? 'Disbursement & Payout Breakdown'
                  : 'Record Details'}
              </Text>

              {displayRecord.components && displayRecord.components.length > 0 ? (
                <View style={sheetStyles.componentsList}>
                  {displayRecord.components.map((comp, idx) => (
                    <View
                      key={`${comp.label}-${idx}`}
                      style={[
                        sheetStyles.componentRow,
                        isDarkMode && (isNeutralDark ? elevated : {
                          backgroundColor: '#0F172A',
                          borderColor: '#293548',
                        }),
                      ]}
                    >
                      <View style={sheetStyles.componentLeft}>
                        <Text
                          style={[
                            sheetStyles.componentTitle,
                            isDarkMode && { color: palette.text },
                          ]}
                        >
                          {comp.label}
                        </Text>
                        <Text
                          style={[
                            sheetStyles.componentMeta,
                            isDarkMode && { color: palette.textMuted },
                          ]}
                        >
                          {[comp.method, comp.status, comp.date].filter(Boolean).join(' • ')}
                        </Text>
                      </View>
                      {comp.amount ? (
                        <Text
                          style={[
                            sheetStyles.componentAmount,
                            isDarkMode && { color: palette.accent },
                          ]}
                        >
                          {comp.amount}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    sheetStyles.remarksCard,
                    isDarkMode && (isNeutralDark ? elevated : {
                      backgroundColor: '#0F172A',
                      borderColor: '#293548',
                    }),
                  ]}
                >
                  <Text
                    style={[
                      sheetStyles.remarksText,
                      isDarkMode && { color: palette.textSecondary },
                    ]}
                  >
                    {displayRecord.remarks || defaultSummaryText}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View
            style={[
              sheetStyles.footer,
              isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#293548' },
            ]}
          >
            {withdrawLockedMessage ? (
              <Text
                style={[
                  sheetStyles.withdrawLockedCaption,
                  isDarkMode && { color: palette.textMuted },
                ]}
              >
                {withdrawLockedMessage}
              </Text>
            ) : null}

            <View style={canWithdrawRecord ? sheetStyles.footerSplit : undefined}>
              <TouchableOpacity
                style={[
                  sheetStyles.secondaryBtn,
                  canWithdrawRecord && { flex: 1 },
                  isDarkMode && (isNeutralDark ? elevated : {
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                  }),
                ]}
                onPress={() => animateClose()}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Text
                  style={[
                    sheetStyles.secondaryBtnText,
                    isDarkMode && { color: palette.textSecondary },
                  ]}
                >
                  Close
                </Text>
              </TouchableOpacity>

              {canWithdrawRecord && (
                <TouchableOpacity
                  style={[
                    sheetStyles.withdrawBtn,
                    isDarkMode && {
                      backgroundColor: 'rgba(244, 63, 94, 0.08)',
                      borderColor: 'rgba(251, 113, 133, 0.35)',
                    },
                  ]}
                  onPress={() => onWithdrawPress?.(displayRecord)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={withdrawButtonLabel}
                >
                  <Text
                    style={[
                      sheetStyles.withdrawBtnText,
                      isDarkMode && { color: '#FDA4AF' },
                    ]}
                  >
                    {withdrawButtonLabel}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },

  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: '85%',
  },

  handleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },

  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },

  header: {
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },

  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },

  typeBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E3A8A',
    letterSpacing: 0.5,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.4,
  },

  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },

  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },

  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  body: {
    flexGrow: 0,
  },

  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 12,
  },

  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    gap: 8,
  },

  summaryGridRow: {
    flexDirection: 'row',
    gap: 10,
  },

  summaryCellWide: {
    flex: 1.35,
    gap: 2,
  },

  summaryCellNarrow: {
    flex: 0.85,
    gap: 2,
  },

  summaryLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  summaryValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },

  monoText: {
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },

  refValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  summaryDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  section: {
    gap: 7,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  grantStatusText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },

  componentsList: {
    gap: 8,
  },

  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    gap: 10,
  },

  componentLeft: {
    flex: 1,
    gap: 2,
  },

  componentTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },

  componentMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
  },

  componentAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E3A8A',
  },

  remarksCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },

  remarksText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
    lineHeight: 19,
  },

  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  withdrawLockedCaption: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 16,
  },

  footerSplit: {
    flexDirection: 'row',
    gap: 10,
  },

  withdrawBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(225, 29, 72, 0.03)',
    borderWidth: 1,
    borderColor: '#FDA4AF',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },

  withdrawBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#BE123C',
  },

  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },

  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#334155',
  },
});
