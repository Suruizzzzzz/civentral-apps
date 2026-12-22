import React, { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EdgeInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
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
  const [cachedApp, setCachedApp] = useState<MergedTrackedItem | null>(selectedApp);
  const [cachedWorkflow, setCachedWorkflow] = useState<ResolvedWorkflow | null>(selectedWorkflow);

  useEffect(() => {
    if (selectedApp) setCachedApp(selectedApp);
    if (selectedWorkflow) setCachedWorkflow(selectedWorkflow);
  }, [selectedApp, selectedWorkflow]);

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
  const displayWorkflow = selectedWorkflow || cachedWorkflow;

  if (!isMounted || !displayApp || !displayWorkflow) {
    return null;
  }

  const statusInfo = getStatusPresentation(
    displayApp.displayStatus || displayApp.status,
    isDarkMode
  );
  const attachedGrant = displayApp.attachedGrant || null;
  const grantWorkflow = attachedGrant ? resolveWorkflowProgress(attachedGrant) : null;

  const appRefCode = displayApp.details?.reference_number || displayApp.code || displayApp.id;
  const appUpdatedDate = formatDate(displayApp.updatedAt || displayApp.createdAt, 'Recently');
  const grantRefCode = attachedGrant
    ? attachedGrant.details?.reference_number || attachedGrant.code || attachedGrant.id
    : '';
  const amountValue =
    attachedGrant?.details?.total_amount ?? displayApp.details?.total_amount ?? null;

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View style={styles.sheetOverlay} accessibilityViewIsModal={true}>
        <Animated.View style={[styles.sheetBackdrop, { opacity: backdropOpacity }]}>
          <Pressable style={{ flex: 1 }} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheetCard,
            isDarkMode && styles.darkSheetCard,
            { paddingBottom: Math.max(insets.bottom + 12, 20), transform: [{ translateY }] },
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panHandlers}>
            <View style={{ paddingTop: 10, paddingBottom: 6 }}>
              <View style={[styles.sheetHandle, { marginBottom: 0 }, isDarkMode && styles.darkSheetHandle]} />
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
                  <Text style={[styles.sheetMetaText, { marginTop: 0 }, isDarkMode && styles.darkSheetMetaText]}>
                    {getDepartmentLabel(selectedDomain)} • {displayApp.type}
                  </Text>
                </View>

                <Text style={[styles.sheetTitleText, isDarkMode && styles.darkSheetTitleText]}>
                  {displayApp.serviceTitle}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => animateClose()}
                style={[styles.sheetCloseBtn, isDarkMode && styles.darkSheetCloseBtn]}
                hitSlop={8}
              >
                <IconSymbol name="xmark" size={16} color={isDarkMode ? '#CBD5E1' : '#475569'} />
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
                backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDarkMode ? '#293548' : '#E2E8F0',
                paddingHorizontal: 12,
                paddingVertical: 4,
                marginBottom: 14,
              }}
            >
              {/* Application Ref. */}
              <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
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
                      copiedId === `sheet-${displayApp.id}` && {
                        color: isDarkMode ? '#4ADE80' : '#16A34A',
                      },
                    ]}
                  >
                    {displayApp.code || displayApp.id}
                  </Text>
                  <IconSymbol
                    name={copiedId === `sheet-${displayApp.id}` ? 'checkmark' : 'clipboard'}
                    size={13}
                    color={
                      copiedId === `sheet-${displayApp.id}`
                        ? isDarkMode ? '#4ADE80' : '#16A34A'
                        : isDarkMode ? '#BFDBFE' : '#1E3A8A'
                    }
                  />
                </TouchableOpacity>
              </View>

              {/* Grant Release Ref. (if attached) */}
              {attachedGrant && grantWorkflow ? (
                <>
                  <View style={{ height: 1, backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0' }} />
                  <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                    <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
                      Grant Release Ref.
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: isDarkMode ? '#94A3B8' : '#64748B',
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
                            copiedId === `sheet-grant-${attachedGrant.id}` && {
                              color: isDarkMode ? '#4ADE80' : '#16A34A',
                            },
                          ]}
                        >
                          {attachedGrant.code || attachedGrant.id}
                        </Text>
                        <IconSymbol
                          name={copiedId === `sheet-grant-${attachedGrant.id}` ? 'checkmark' : 'clipboard'}
                          size={13}
                          color={
                            copiedId === `sheet-grant-${attachedGrant.id}`
                              ? isDarkMode ? '#4ADE80' : '#16A34A'
                              : isDarkMode ? '#BFDBFE' : '#1E3A8A'
                          }
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              ) : null}

              {/* Amount Released */}
              {amountValue ? (
                <>
                  <View style={{ height: 1, backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0' }} />
                  <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                    <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
                      Amount Released
                    </Text>
                    <Text style={[styles.sheetDetailValue, { fontWeight: '800', color: isDarkMode ? '#BFDBFE' : '#1E3A8A' }]}>
                      {formatCurrency(amountValue)}
                    </Text>
                  </View>
                </>
              ) : null}

              <View style={{ height: 1, backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0' }} />

              {/* Last Updated (shown once) */}
              <View style={[styles.sheetDetailRow, { paddingVertical: 8 }]}>
                <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
                  Last Updated
                </Text>
                <Text style={[styles.sheetDetailValue, { fontWeight: '700' }, isDarkMode && styles.darkSheetDetailValue]}>
                  {appUpdatedDate}
                </Text>
              </View>
            </View>

            {/* Workflow Milestones */}
            <Text style={[styles.sheetSectionTitle, isDarkMode && styles.darkSheetSectionTitle]}>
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
                          : [styles.milestoneIconPending, isDarkMode && styles.darkMilestoneIconPending],
                      ]}
                    >
                      <IconSymbol
                        name={
                          isDone
                            ? 'checkmark'
                            : isDanger
                            ? 'xmark'
                            : isWarning
                            ? 'exclamationmark.triangle.fill'
                            : isActive
                            ? 'clock.fill'
                            : 'circle'
                        }
                        size={13}
                        color={
                          isDone || isActive || isWarning || isDanger
                            ? '#FFFFFF'
                            : isDarkMode ? '#64748B' : '#94A3B8'
                        }
                      />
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
                              ],
                        ]}
                      />
                    ) : null}
                  </View>

                  <View style={[styles.milestoneContent, isLast && styles.milestoneContentLast]}>
                    <Text style={[styles.milestoneTitle, isDarkMode && styles.darkMilestoneTitle]}>
                      {milestone.step}. {milestone.title}
                    </Text>
                    <Text style={[styles.milestoneSub, isDarkMode && styles.darkMilestoneSub]}>
                      {milestone.description}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer Secondary Close Button */}
          <View style={[styles.sheetActionsRow, isDarkMode && { borderTopColor: '#293548' }]}>
            <TouchableOpacity
              style={[
                styles.sheetSecondaryBtn,
                isDarkMode && styles.darkSheetSecondaryBtn,
              ]}
              onPress={() => animateClose()}
              activeOpacity={0.8}
            >
              <Text style={[styles.sheetSecondaryBtnText, isDarkMode && styles.darkSheetSecondaryBtnText]}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
