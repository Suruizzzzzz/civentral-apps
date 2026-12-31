import React, { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EdgeInsets } from 'react-native-safe-area-context';
import { Check, Circle, Clipboard, Clock, TriangleAlert, X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { TrackedItem } from '@/src/services/api-client';
import { formatCurrency, formatDate } from '@/src/utils';
import { styles } from './styles/TrackerScreen.styles';
import {
  getDepartmentLabel,
  getStatusPresentation,
  resolveWorkflowProgress,
  ResolvedWorkflow,
} from './trackerWorkflow';

export type MergedTrackedItem = TrackedItem & {
  attachedGrant?: TrackedItem | null;
  isGrantAction?: boolean;
};

export interface TrackerDetailSheetProps {
  selectedApp: MergedTrackedItem | null;
  setSelectedApp: (v: MergedTrackedItem | null) => void;
  isDarkMode: boolean;
  insets: EdgeInsets;
  copiedId: string | null;
  selectedDomain: string;
  handleCopyReference: (code: string, id: string) => void;
  selectedWorkflow: ResolvedWorkflow | null;
  selectedDetailRows: { label: string; value: string; copyValue?: string }[];
  selectedModuleRoute?: { route: string; label: string };
  getProgressBarColor: (tone: ResolvedWorkflow['tone']) => string;
  router: ReturnType<typeof useRouter>;
}

export function TrackerDetailSheet({
  selectedApp,
  setSelectedApp,
  isDarkMode,
  insets,
  copiedId,
  selectedDomain,
  handleCopyReference,
  selectedWorkflow,
}: TrackerDetailSheetProps) {
  const { isNeutralDark, palette } = useTheme();
  const [cachedApp, setCachedApp] = useState<MergedTrackedItem | null>(selectedApp);

  useEffect(() => {
    if (selectedApp) setCachedApp(selectedApp);
  }, [selectedApp]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: selectedApp !== null && Boolean(selectedWorkflow),
    onClose: () => setSelectedApp(null),
  });

  const displayApp = selectedApp || cachedApp;
  const displayWorkflow = displayApp ? resolveWorkflowProgress(displayApp) : selectedWorkflow;

  if (!isMounted || !displayApp || !displayWorkflow) {
    return null;
  }

  const attachedGrant = displayApp.attachedGrant || null;
  const grantWorkflow = attachedGrant ? resolveWorkflowProgress(attachedGrant) : null;

  const attachedStatusOnly = `${attachedGrant?.status || ''} ${attachedGrant?.displayStatus || ''}`.toLowerCase();
  const isPreApprovalGrant =
    Boolean(attachedGrant) &&
    (attachedStatusOnly.includes('submit') ||
      attachedStatusOnly.includes('under review') ||
      attachedStatusOnly.includes('in review') ||
      attachedStatusOnly.includes('pending') ||
      attachedStatusOnly.includes('verif') ||
      attachedStatusOnly.includes('draft') ||
      attachedStatusOnly.includes('complian') ||
      attachedStatusOnly.includes('action required'));

  const statusInfo = getStatusPresentation(
    isPreApprovalGrant
      ? 'For Review'
      : displayApp.displayStatus || displayApp.status,
    isDarkMode,
    isNeutralDark
  );

  const appRefCode = displayApp.details?.reference_number || displayApp.code || displayApp.id;
  const appUpdatedDate = formatDate(displayApp.updatedAt || displayApp.createdAt, 'Recently');
  const grantRefCode = attachedGrant
    ? attachedGrant.details?.reference_number || attachedGrant.code || attachedGrant.id
    : '';
  const grantDetails = (attachedGrant?.details || displayApp.details || {}) as Record<string, any>;
  const parseNumeric = (val: unknown): number | null => {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  };
  const tuitionAmount = parseNumeric(
    grantDetails.tuition_grant_amount ??
      grantDetails.actual_tuition_grant_entitlement ??
      grantDetails.tuition_amount
  );
  const stipendAmount = parseNumeric(
    grantDetails.stipend_amount ?? grantDetails.stipend_entitlement
  );
  const rawTotal = parseNumeric(
    attachedGrant?.details?.total_amount ?? displayApp.details?.total_amount
  );
  const hasBreakdown = tuitionAmount !== null || stipendAmount !== null;
  const amountValue =
    rawTotal ??
    (hasBreakdown ? (tuitionAmount || 0) + (stipendAmount || 0) : null);

  const grantStatusText = `${attachedGrant?.status || ''} ${attachedGrant?.displayStatus || ''} ${displayApp.status || ''} ${displayApp.displayStatus || ''}`.toLowerCase();
  const isGrantCompleted =
    (grantStatusText.includes('complet') ||
      grantStatusText.includes('releas') ||
      grantStatusText.includes('disburs') ||
      grantStatusText.includes('paid') ||
      grantStatusText.includes('settl')) &&
    !grantStatusText.includes('for release') &&
    !grantStatusText.includes('schedul') &&
    !grantStatusText.includes('ready for claim');

  const totalLabel = hasBreakdown
    ? isGrantCompleted
      ? 'Total Released'
      : 'Total Grant Allocation'
    : isGrantCompleted
    ? 'Amount Released'
    : 'Total Grant Allocation';

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View style={[styles.sheetOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.68)' }]} accessibilityViewIsModal={true}>
        <Animated.View style={[styles.sheetBackdrop, { opacity: backdropOpacity }]}>
          <Pressable style={{ flex: 1 }} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheetCard,
            isDarkMode && styles.darkSheetCard,
            isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            { paddingBottom: Math.max(insets.bottom + 12, 20), transform: [{ translateY }] },
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panHandlers}>
            <View style={{ paddingTop: 10, paddingBottom: 6 }}>
              <View
                style={[
                  styles.sheetHandle,
                  { marginBottom: 0 },
                  isDarkMode && styles.darkSheetHandle,
                  isNeutralDark && { backgroundColor: palette.border },
                ]}
              />
            </View>

            <View style={[styles.sheetHeaderRow, { marginBottom: 10 }]}>
              <View style={styles.sheetHeaderTextCol}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusInfo.bg, borderColor: statusInfo.border },
                    ]}
                  >
                    <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                      {statusInfo.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.sheetMetaText,
                      { marginTop: 0 },
                      isDarkMode && styles.darkSheetMetaText,
                      isNeutralDark && { color: palette.textSecondary },
                    ]}
                  >
                    {getDepartmentLabel(selectedDomain)} • {displayApp.type}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.sheetTitleText,
                    isDarkMode && styles.darkSheetTitleText,
                    isNeutralDark && { color: palette.text },
                  ]}
                >
                  {displayApp.serviceTitle}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => animateClose()}
                style={[
                  styles.sheetCloseBtn,
                  isDarkMode && styles.darkSheetCloseBtn,
                  isNeutralDark && { backgroundColor: palette.bg },
                ]}
                hitSlop={8}
              >
                <X size={16} color={isDarkMode ? palette.textSecondary : '#475569'} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {/* Unified Compact Summary Card */}
            <View
              style={{
                backgroundColor: isDarkMode ? (isNeutralDark ? palette.bg : '#0F172A') : '#F8FAFC',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#293548') : '#E2E8F0',
                paddingHorizontal: 12,
                paddingVertical: 4,
                marginBottom: 14,
              }}
            >
              {/* Application Ref. */}
              <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                <Text
                  style={[
                    styles.sheetDetailLabel,
                    isDarkMode && styles.darkSheetDetailLabel,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Application Ref.
                </Text>
                <TouchableOpacity
                  style={[styles.sheetRefRow, { marginBottom: 0 }]}
                  onPress={() => handleCopyReference(appRefCode, `sheet-${displayApp.id}`)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.refCodeText,
                      isDarkMode && styles.darkRefCodeText,
                      isNeutralDark && { color: palette.textSecondary },
                      copiedId === `sheet-${displayApp.id}` && {
                        color: isDarkMode ? '#4ADE80' : '#16A34A',
                      },
                    ]}
                  >
                    {displayApp.code || displayApp.id}
                  </Text>
                  {copiedId === `sheet-${displayApp.id}` ? (
                    <Check
                      size={13}
                      color={isDarkMode ? '#4ADE80' : '#16A34A'}
                    />
                  ) : (
                    <Clipboard
                      size={13}
                      color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                    />
                  )}
                </TouchableOpacity>
              </View>

              {/* Grant Release Ref. (if attached) */}
              {attachedGrant && grantWorkflow ? (
                <>
                  <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />
                  <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                    <Text
                      style={[
                        styles.sheetDetailLabel,
                        isDarkMode && styles.darkSheetDetailLabel,
                        isNeutralDark && { color: palette.textMuted },
                      ]}
                    >
                      Grant Release Ref.
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: isDarkMode ? palette.textMuted : '#64748B',
                        }}
                      >
                        {grantWorkflow.currentStageNumber}/{grantWorkflow.totalStages} stages
                      </Text>
                      <TouchableOpacity
                        style={[styles.sheetRefRow, { marginBottom: 0 }]}
                        onPress={() => handleCopyReference(grantRefCode, `sheet-grant-${attachedGrant.id}`)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.refCodeText,
                            isDarkMode && styles.darkRefCodeText,
                            isNeutralDark && { color: palette.textSecondary },
                            copiedId === `sheet-grant-${attachedGrant.id}` && {
                              color: isDarkMode ? '#4ADE80' : '#16A34A',
                            },
                          ]}
                        >
                          {attachedGrant.code || attachedGrant.id}
                        </Text>
                        {copiedId === `sheet-grant-${attachedGrant.id}` ? (
                          <Check
                            size={13}
                            color={isDarkMode ? '#4ADE80' : '#16A34A'}
                          />
                        ) : (
                          <Clipboard
                            size={13}
                            color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                          />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              ) : null}

              {/* Grant Allocation / Breakdown */}
              {isPreApprovalGrant ? (
                <>
                  <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />
                  <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                    <Text
                      style={[
                        styles.sheetDetailLabel,
                        isDarkMode && styles.darkSheetDetailLabel,
                        isNeutralDark && { color: palette.textMuted },
                      ]}
                    >
                      Grant Allocation
                    </Text>
                    <Text
                      style={[
                        styles.sheetDetailValue,
                        { fontWeight: '700', color: isDarkMode ? palette.textMuted : '#64748B' },
                      ]}
                    >
                      Pending
                    </Text>
                  </View>
                </>
              ) : amountValue !== null ? (
                <>
                  {tuitionAmount !== null ? (
                    <>
                      <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />
                      <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                        <Text
                          style={[
                            styles.sheetDetailLabel,
                            isDarkMode && styles.darkSheetDetailLabel,
                            isNeutralDark && { color: palette.textMuted },
                          ]}
                        >
                          Tuition Grant
                        </Text>
                        <Text
                          style={[
                            styles.sheetDetailValue,
                            isDarkMode && styles.darkSheetDetailValue,
                            isNeutralDark && { color: palette.text },
                          ]}
                        >
                          {formatCurrency(tuitionAmount)}
                        </Text>
                      </View>
                    </>
                  ) : null}

                  {stipendAmount !== null ? (
                    <>
                      <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />
                      <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                        <Text
                          style={[
                            styles.sheetDetailLabel,
                            isDarkMode && styles.darkSheetDetailLabel,
                            isNeutralDark && { color: palette.textMuted },
                          ]}
                        >
                          Stipend
                        </Text>
                        <Text
                          style={[
                            styles.sheetDetailValue,
                            isDarkMode && styles.darkSheetDetailValue,
                            isNeutralDark && { color: palette.text },
                          ]}
                        >
                          {formatCurrency(stipendAmount)}
                        </Text>
                      </View>
                    </>
                  ) : null}

                  <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />
                  <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                    <Text
                      style={[
                        styles.sheetDetailLabel,
                        isDarkMode && styles.darkSheetDetailLabel,
                        isNeutralDark && { color: palette.textMuted },
                        hasBreakdown && { fontWeight: '700', color: isDarkMode ? palette.text : '#0F172A' },
                      ]}
                    >
                      {totalLabel}
                    </Text>
                    <Text style={[styles.sheetDetailValue, { fontWeight: '800', color: isDarkMode ? '#BFDBFE' : '#1E3A8A' }]}>
                      {formatCurrency(amountValue)}
                    </Text>
                  </View>
                </>
              ) : null}

              <View style={{ height: 1, backgroundColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0' }} />

              {/* Last Updated (shown once) */}
              <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                <Text
                  style={[
                    styles.sheetDetailLabel,
                    isDarkMode && styles.darkSheetDetailLabel,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Last Updated
                </Text>
                <Text
                  style={[
                    styles.sheetDetailValue,
                    { fontWeight: '700' },
                    isDarkMode && styles.darkSheetDetailValue,
                    isNeutralDark && { color: palette.text },
                  ]}
                >
                  {appUpdatedDate}
                </Text>
              </View>
            </View>

            {/* Workflow Milestones */}
            <Text
              style={[
                styles.sheetSectionTitle,
                isDarkMode && styles.darkSheetSectionTitle,
                isNeutralDark && { color: palette.textMuted },
              ]}
            >
              WORKFLOW PROGRESS · {displayWorkflow.currentStageNumber} OF {displayWorkflow.totalStages}
            </Text>

            {displayWorkflow.stages.map((milestone, index) => {
              const isLast = index === displayWorkflow.stages.length - 1;
              const isDone = milestone.state === 'done';
              const isActive = milestone.state === 'active';
              const isWarning = milestone.state === 'warning';
              const isDanger = milestone.state === 'danger';

              return (
                <View key={`${milestone.step}-${milestone.key}`} style={styles.milestoneRow}>
                  <View style={styles.milestoneRailCol}>
                    <View
                      style={[
                        styles.milestoneIconCircle,
                        isDone
                          ? styles.milestoneIconDone
                          : isDanger
                          ? styles.milestoneIconDanger
                          : isWarning
                          ? styles.milestoneIconWarning
                          : isActive
                          ? (isDarkMode ? styles.darkMilestoneIconActive : styles.milestoneIconActive)
                          : [
                              styles.milestoneIconPending,
                              isDarkMode && styles.darkMilestoneIconPending,
                              isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                            ],
                      ]}
                    >
                      {isDone ? (
                        <Check size={13} color="#FFFFFF" />
                      ) : isDanger ? (
                        <X size={13} color="#FFFFFF" />
                      ) : isWarning ? (
                        <TriangleAlert size={13} color="#FFFFFF" />
                      ) : isActive ? (
                        <Clock size={13} color="#FFFFFF" />
                      ) : (
                        <Circle
                          size={13}
                          color={isDarkMode ? (isNeutralDark ? palette.textMuted : '#64748B') : '#94A3B8'}
                        />
                      )}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.milestoneConnectorLine,
                          isDone
                            ? styles.milestoneConnectorDone
                            : [
                                styles.milestoneConnectorPending,
                                isDarkMode && styles.darkMilestoneConnectorPending,
                                isNeutralDark && { backgroundColor: palette.border },
                              ],
                        ]}
                      />
                    ) : null}
                  </View>

                  <View style={[styles.milestoneContent, isLast && styles.milestoneContentLast]}>
                    <Text
                      style={[
                        styles.milestoneTitle,
                        isDarkMode && styles.darkMilestoneTitle,
                        isNeutralDark && { color: palette.text },
                      ]}
                    >
                      {milestone.step}. {milestone.title}
                    </Text>
                    <Text
                      style={[
                        styles.milestoneSub,
                        isDarkMode && styles.darkMilestoneSub,
                        isNeutralDark && { color: palette.textMuted },
                      ]}
                    >
                      {milestone.description}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer Secondary Close Button */}
          <View style={[styles.sheetActionsRow, isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#293548' }]}>
            <TouchableOpacity
              style={[
                styles.sheetSecondaryBtn,
                isDarkMode && styles.darkSheetSecondaryBtn,
                isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
              ]}
              onPress={() => animateClose()}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.sheetSecondaryBtnText,
                  isDarkMode && styles.darkSheetSecondaryBtnText,
                  isNeutralDark && { color: palette.textSecondary },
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
