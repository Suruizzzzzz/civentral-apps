import React from 'react';
import { Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { EdgeInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { TrackedItem } from '@/src/services/api-client';
import { formatCurrency, formatDate } from '@/src/utils';
import { styles } from './styles/TrackerScreen.styles';
import {
  getDepartmentLabel,
  getStatusPresentation,
  ResolvedWorkflow,
} from './trackerWorkflow';

export interface TrackerDetailSheetProps {
  selectedApp: TrackedItem | null;
  setSelectedApp: (v: TrackedItem | null) => void;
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
  selectedDetailRows,
  selectedModuleRoute,
  getProgressBarColor,
  router,
}: TrackerDetailSheetProps) {
  const reducedMotion = useReducedMotion();

  return (
      <Modal
        visible={selectedApp !== null}
        transparent
        animationType="none"
        onRequestClose={() => setSelectedApp(null)}>
        <View style={styles.sheetOverlay} accessibilityViewIsModal={true}>
          <Animated.View
            entering={reducedMotion ? undefined : FadeIn.duration(180)}
            style={styles.sheetBackdrop}
          >
            <Pressable style={{ flex: 1 }} onPress={() => setSelectedApp(null)} />
          </Animated.View>

          {selectedApp && selectedWorkflow ? (
            <Animated.View
              entering={reducedMotion ? undefined : SlideInDown.duration(260)}
              style={[
                styles.sheetCard,
                isDarkMode && styles.darkSheetCard,
                { paddingBottom: Math.max(insets.bottom + 12, 24) },
              ]}>
              <View style={[styles.sheetHandle, isDarkMode && styles.darkSheetHandle]} />

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Sheet Header */}
                <View style={styles.sheetHeaderRow}>
                  <View style={styles.sheetHeaderTextCol}>
                    <TouchableOpacity
                      style={styles.sheetRefRow}
                      onPress={() =>
                        handleCopyReference(
                          selectedApp.details?.reference_number || selectedApp.code || selectedApp.id,
                          `sheet-${selectedApp.id}`
                        )
                      }
                      activeOpacity={0.7}>
                      <Text
                        style={[
                          styles.refCodeText,
                          isDarkMode && styles.darkRefCodeText,
                          copiedId === `sheet-${selectedApp.id}` && {
                            color: isDarkMode ? '#4ADE80' : '#16A34A',
                          },
                        ]}>
                        {selectedApp.code || selectedApp.id}
                      </Text>
                      <IconSymbol
                        name={copiedId === `sheet-${selectedApp.id}` ? 'checkmark' : 'clipboard'}
                        size={13}
                        color={
                          copiedId === `sheet-${selectedApp.id}`
                            ? isDarkMode
                              ? '#4ADE80'
                              : '#16A34A'
                            : isDarkMode
                            ? '#38BDF8'
                            : '#176B87'
                        }
                      />
                    </TouchableOpacity>
                    <Text style={[styles.sheetTitleText, isDarkMode && styles.darkSheetTitleText]}>
                      {selectedApp.serviceTitle}
                    </Text>
                    <Text style={[styles.sheetMetaText, isDarkMode && styles.darkSheetMetaText]}>
                      {getDepartmentLabel(selectedDomain)} • {selectedApp.type}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setSelectedApp(null)}
                    style={[styles.sheetCloseBtn, isDarkMode && styles.darkSheetCloseBtn]}
                    hitSlop={8}>
                    <IconSymbol name="xmark" size={16} color={isDarkMode ? '#CBD5E1' : '#475569'} />
                  </TouchableOpacity>
                </View>

                {/* Status Badge & Updated Date */}
                {(() => {
                  const statusInfo = getStatusPresentation(
                    selectedApp.displayStatus || selectedApp.status,
                    isDarkMode
                  );
                  return (
                    <View style={styles.sheetBadgeRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusInfo.bg, borderColor: statusInfo.border },
                        ]}>
                        <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                          {statusInfo.label}
                        </Text>
                      </View>
                      <Text style={[styles.sheetUpdatedText, isDarkMode && styles.darkSheetUpdatedText]}>
                        Updated {formatDate(selectedApp.updatedAt || selectedApp.createdAt, 'Recently')}
                      </Text>
                    </View>
                  );
                })()}

                {/* Authorized Amount */}
                {selectedApp.details?.total_amount ? (
                  <View style={[styles.sheetAmountCard, isDarkMode && styles.darkSheetAmountCard]}>
                    <Text style={[styles.sheetAmountLabel, isDarkMode && styles.darkSheetAmountLabel]}>
                      Authorized Amount
                    </Text>
                    <Text style={[styles.sheetAmountValue, isDarkMode && styles.darkSheetAmountValue]}>
                      {formatCurrency(selectedApp.details.total_amount)}
                    </Text>
                  </View>
                ) : null}

                {/* Detail Key-Value Rows (Only rendered if rows exist) */}
                {selectedDetailRows.length > 0 ? (
                  <>
                    <View style={[styles.sheetDivider, isDarkMode && styles.darkSheetDivider]} />
                    <View style={styles.sheetDetailList}>
                      {selectedDetailRows.map((row) => (
                        <View key={row.label} style={styles.sheetDetailRow}>
                          <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
                            {row.label}
                          </Text>
                          {row.copyValue ? (
                            <TouchableOpacity
                              onPress={() => handleCopyReference(row.copyValue!, `row-${selectedApp.id}`)}
                              activeOpacity={0.7}>
                              <Text
                                style={[
                                  styles.sheetDetailValue,
                                  isDarkMode && styles.darkSheetDetailValue,
                                  { color: isDarkMode ? '#38BDF8' : '#176B87' },
                                ]}>
                                {row.value}
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <Text style={[styles.sheetDetailValue, isDarkMode && styles.darkSheetDetailValue]}>
                              {row.value}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  </>
                ) : null}

                <View style={[styles.sheetDivider, isDarkMode && styles.darkSheetDivider]} />

                <Text style={[styles.sheetSectionTitle, isDarkMode && styles.darkSheetSectionTitle]}>
                  Workflow Progress ({selectedWorkflow.summaryText})
                </Text>

                {/* Dynamic Milestones: connector line rendered strictly between step icons */}
                {selectedWorkflow.stages.map((milestone, index) => {
                  const isLast = index === selectedWorkflow.stages.length - 1;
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
                          ]}>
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
                                : isDarkMode
                                ? '#64748B'
                                : '#94A3B8'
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

              {/* Sheet Footer Actions */}
              <View style={styles.sheetActionsRow}>
                {selectedModuleRoute ? (
                  <>
                    <TouchableOpacity
                      style={[styles.sheetSecondaryBtn, isDarkMode && styles.darkSheetSecondaryBtn]}
                      onPress={() => setSelectedApp(null)}
                      activeOpacity={0.8}>
                      <Text style={[styles.sheetSecondaryBtnText, isDarkMode && styles.darkSheetSecondaryBtnText]}>
                        Close
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sheetPrimaryBtn, isDarkMode && styles.darkSheetPrimaryBtn]}
                      onPress={() => {
                        const target = selectedModuleRoute.route;
                        setSelectedApp(null);
                        router.push(target as any);
                      }}
                      activeOpacity={0.85}>
                      <Text style={styles.sheetPrimaryBtnText}>
                        {selectedModuleRoute.label}
                      </Text>
                      <IconSymbol name="arrow.right" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.sheetPrimaryBtn, isDarkMode && styles.darkSheetPrimaryBtn]}
                    onPress={() => setSelectedApp(null)}
                    activeOpacity={0.85}>
                    <Text style={styles.sheetPrimaryBtnText}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          ) : null}
        </View>
      </Modal>
  );
}
