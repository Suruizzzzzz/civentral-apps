import { Check, CheckCircle2, Copy, X } from 'lucide-react-native';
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
import { useEducationTheme } from '../../styles/common.styles';
import { ProgressStage } from '../details/detailHelpers';

export interface ScholarshipFullDetailsSheetProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  programName: string;
  periodSubtitle: string;
  statusLabel: string;
  grantAllocation: string;
  currentStage: string;
  referenceNo: string;
  recordDate: string;
  stages: ProgressStage[];
}

export function ScholarshipFullDetailsSheet({
  visible,
  onClose,
  isDarkMode: propDark,
  programName,
  periodSubtitle,
  statusLabel,
  grantAllocation,
  currentStage,
  referenceNo,
  recordDate,
  stages,
}: ScholarshipFullDetailsSheetProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, badge, badgeText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const [copiedRef, setCopiedRef] = useState(false);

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
    setCopiedRef(false);
  }, [visible, referenceNo]);

  if (!isMounted) return null;

  const handleCopyRef = () => {
    if (!referenceNo || referenceNo === '—') return;
    Clipboard.setString(referenceNo);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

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
          <Pressable
            style={{ flex: 1 }}
            onPress={() => animateClose()}
            accessibilityRole="button"
            accessibilityLabel="Close full details"
          />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.sheet,
            {
              paddingBottom: Math.max(insets.bottom + 12, 20),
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
              <View style={sheetStyles.headerTopRow}>
                <View
                  style={[
                    sheetStyles.statusPill,
                    isDarkMode && badge,
                  ]}
                >
                  <Text
                    style={[
                      sheetStyles.statusPillText,
                      isDarkMode && badgeText,
                    ]}
                    numberOfLines={1}
                  >
                    {statusLabel}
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
                  accessibilityLabel="Close full details"
                >
                  <X
                    size={17}
                    color={isDarkMode ? palette.textSecondary : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <Text
                style={[
                  sheetStyles.title,
                  isDarkMode && { color: palette.text },
                ]}
                numberOfLines={2}
              >
                {programName}
              </Text>

              {periodSubtitle ? (
                <Text
                  style={[
                    sheetStyles.subtitle,
                    isDarkMode && { color: palette.textMuted },
                  ]}
                  numberOfLines={2}
                >
                  {periodSubtitle}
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
            {/* 2-Column Summary Grid */}
            <View
              style={[
                sheetStyles.summaryBox,
                isDarkMode && (isNeutralDark ? elevated : {
                  backgroundColor: '#0F172A',
                  borderColor: '#293548',
                }),
              ]}
            >
              <View style={sheetStyles.summaryRow}>
                <View style={sheetStyles.summaryCell}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Grant Allocation
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      { color: palette.accent },
                    ]}
                    numberOfLines={1}
                  >
                    {grantAllocation}
                  </Text>
                </View>

                <View style={sheetStyles.summaryCell}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Current Stage
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      isDarkMode && { color: palette.text },
                    ]}
                    numberOfLines={2}
                  >
                    {currentStage}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  sheetStyles.summaryDivider,
                  isDarkMode && { backgroundColor: palette.divider },
                ]}
              />

              <View style={sheetStyles.summaryRow}>
                <View style={sheetStyles.summaryCell}>
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    Reference No.
                  </Text>
                  <View style={sheetStyles.refRow}>
                    <Text
                      style={[
                        sheetStyles.summaryValue,
                        sheetStyles.monoText,
                        { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                        isDarkMode && { color: palette.text },
                      ]}
                      numberOfLines={1}
                    >
                      {referenceNo}
                    </Text>
                    {referenceNo && referenceNo !== '—' ? (
                      <TouchableOpacity
                        onPress={handleCopyRef}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel="Copy reference number"
                      >
                        {copiedRef ? (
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

                <View style={sheetStyles.summaryCell}>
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
                    {recordDate}
                  </Text>
                </View>
              </View>
            </View>

            {/* Vertical Application & Payout Timeline */}
            <View style={sheetStyles.timelineSection}>
              <Text
                style={[
                  sheetStyles.sectionTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Application &amp; Payout Timeline
              </Text>

              <View style={sheetStyles.timelineList}>
                {stages.map((stg, idx) => {
                  const isLast = idx === stages.length - 1;
                  const isCompleted = stg.state === 'completed';
                  const isCurrent = stg.state === 'current';
                  const isStopped = stg.state === 'stopped';

                  return (
                    <View key={stg.id} style={sheetStyles.timelineRow}>
                      {/* Left Rail */}
                      <View style={sheetStyles.railCol}>
                        <View
                          style={[
                            sheetStyles.nodeCircle,
                            isDarkMode &&
                              !isCompleted &&
                              !isCurrent &&
                              !isStopped && {
                                backgroundColor: isNeutralDark ? '#121316' : '#0F172A',
                                borderColor: isNeutralDark ? '#3F3F46' : '#475569',
                              },
                            isCompleted && [
                              sheetStyles.nodeCompleted,
                              isNeutralDark && {
                                backgroundColor: '#FFFFFF',
                                borderColor: '#FFFFFF',
                              },
                            ],
                            isCurrent && [
                              sheetStyles.nodeCurrent,
                              isDarkMode && {
                                backgroundColor: isNeutralDark ? '#24272D' : '#1C2541',
                                borderColor: palette.accent,
                              },
                            ],
                            isStopped && [
                              sheetStyles.nodeStopped,
                              isDarkMode && {
                                backgroundColor: '#4C1D24',
                                borderColor: '#F87171',
                              },
                            ],
                          ]}
                        >
                          {isCompleted ? (
                            <Check size={12} color={isNeutralDark ? '#121316' : '#FFFFFF'} />
                          ) : isCurrent ? (
                            <View
                              style={[
                                sheetStyles.nodeCurrentDot,
                                isDarkMode && { backgroundColor: palette.accent },
                              ]}
                            />
                          ) : isStopped ? (
                            <X size={12} color="#DC2626" />
                          ) : null}
                        </View>

                        {!isLast ? (
                          <View
                            style={[
                              sheetStyles.railLine,
                              isDarkMode && { backgroundColor: isNeutralDark ? '#2E323B' : '#334155' },
                              isCompleted && [
                                sheetStyles.railLineCompleted,
                                isNeutralDark && { backgroundColor: '#FFFFFF' },
                              ],
                            ]}
                          />
                        ) : null}
                      </View>

                      {/* Right Stage Details */}
                      <View
                        style={[
                          sheetStyles.stageContent,
                          isLast && { paddingBottom: 2 },
                        ]}
                      >
                        <View style={sheetStyles.stageHeaderRow}>
                          <Text
                            style={[
                              sheetStyles.stageTitle,
                              isDarkMode && { color: palette.text },
                              !isCompleted &&
                                !isCurrent &&
                                !isStopped && {
                                  color: isDarkMode ? palette.textMuted : '#94A3B8',
                                },
                            ]}
                          >
                            {stg.title || stg.label}
                          </Text>
                          {stg.date ? (
                            <Text
                              style={[
                                sheetStyles.stageDate,
                                isDarkMode && { color: palette.textMuted },
                              ]}
                            >
                              {stg.date}
                            </Text>
                          ) : null}
                        </View>

                        {(isCompleted || isCurrent || isStopped) && stg.evaluatorName ? (
                          <Text
                            style={[
                              sheetStyles.stageEvaluator,
                              isDarkMode && { color: palette.textSecondary },
                            ]}
                          >
                            Evaluated by {stg.evaluatorName}
                          </Text>
                        ) : null}

                        {stg.remarks ? (
                          <Text
                            style={[
                              sheetStyles.stageRemarks,
                              isDarkMode && { color: palette.textMuted },
                            ]}
                          >
                            {stg.remarks}
                          </Text>
                        ) : stg.description && (isCompleted || isCurrent || isStopped) ? (
                          <Text
                            style={[
                              sheetStyles.stageRemarks,
                              isDarkMode && { color: palette.textMuted },
                            ]}
                          >
                            {stg.description}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View
            style={[
              sheetStyles.footer,
              isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#293548' },
            ]}
          >
            <TouchableOpacity
              style={[
                sheetStyles.secondaryBtn,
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
    maxHeight: '88%',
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

  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },

  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },

  statusPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E3A8A',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },

  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#475569',
    marginTop: 3,
  },

  body: {
    flexGrow: 0,
  },

  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 14,
  },

  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 9,
  },

  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },

  summaryCell: {
    flex: 1,
    gap: 2,
  },

  summaryLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },

  monoText: {
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },

  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  summaryDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  timelineSection: {
    gap: 10,
  },

  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },

  timelineList: {
    paddingLeft: 2,
  },

  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  railCol: {
    width: 24,
    alignItems: 'center',
    marginRight: 10,
  },

  nodeCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },

  nodeCompleted: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },

  nodeCurrent: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1E3A8A',
  },

  nodeCurrentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E3A8A',
  },

  nodeStopped: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },

  railLine: {
    width: 2,
    flex: 1,
    minHeight: 16,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
  },

  railLineCompleted: {
    backgroundColor: '#1E3A8A',
  },

  stageContent: {
    flex: 1,
    paddingBottom: 14,
    gap: 3,
  },

  stageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  stageTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },

  stageDate: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#475569',
  },

  stageEvaluator: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A8A',
  },

  stageRemarks: {
    fontSize: 12,
    fontWeight: '500',
    color: '#475569',
    lineHeight: 17,
  },

  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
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
