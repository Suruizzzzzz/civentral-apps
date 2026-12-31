import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Check, CircleUser, X } from 'lucide-react-native';
import { styles } from '../styles/ScholarshipDashboard.styles';
import { useEducationTheme } from '../../styles/common.styles';
import { ProgressStage } from '../details/detailHelpers';

import { TerminalProgressTimeline } from './TerminalProgressTimeline';
export interface ScholarshipProgressModalProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  stages?: ProgressStage[];
  timelineItems?: any[];
  scholarship?: any;
  currentPeriodString?: string | null;
  isWithdrawn?: boolean;
  isDisapproved?: boolean;
  withdrawalDate?: string | null;
  withdrawalReason?: string | null;
  application?: any;
  disapprovalCategory?: string;
  disapprovalRemarks?: string;
  disapprovalDate?: string | null;
  onBrowseScholarships?: () => void;
}

export function ScholarshipProgressModal({
  visible,
  onClose,
  isDarkMode: propDark,
  stages = [],
  timelineItems,
  scholarship,
  currentPeriodString,
  isWithdrawn = false,
  isDisapproved = false,
  withdrawalDate,
  withdrawalReason,
  application,
  disapprovalCategory,
  disapprovalRemarks,
  disapprovalDate,
  onBrowseScholarships,
}: ScholarshipProgressModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const stageList: ProgressStage[] =
    stages && stages.length > 0
      ? stages
      : (timelineItems as ProgressStage[]) || [];

  const handleBrowse = () => {
    onClose();
    if (onBrowseScholarships) {
      onBrowseScholarships();
    } else {
      router.push('/education/new-applicant/browse-scholarships' as any);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.progressModalOverlay,
          isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
        ]}
        accessibilityViewIsModal={true}
      >
        <Animated.View
          entering={reducedMotion ? undefined : FadeIn.duration(180)}
          style={StyleSheet.absoluteFill}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss modal backdrop"
          />
        </Animated.View>
        <Animated.View
          entering={reducedMotion ? undefined : SlideInDown.duration(260)}
          style={[
            styles.progressModalSheet,
            { paddingBottom: Math.max(insets.bottom, 24) },
            isDarkMode && card,
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.progressModalHeader,
              isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
            ]}
          >
            <View style={styles.progressModalHeaderTextCol}>
              <Text
                style={[
                  styles.progressModalTitle,
                  isDarkMode && { color: isNeutralDark ? palette.accent : '#C084FC' },
                ]}
              >
                Scholarship Progress
              </Text>
              <Text
                style={[
                  styles.progressModalSubtitle,
                  isDarkMode && { color: palette.textMuted },
                ]}
                numberOfLines={1}
              >
                {scholarship?.program_name || 'Academic Scholarship'}
                {scholarship?.category_name
                  ? ` — ${scholarship.category_name}`
                  : ' — Senior High School'}
              </Text>
              <Text
                style={[
                  styles.progressModalSubtitle,
                  { fontSize: 11, marginTop: 1 },
                  isDarkMode && { color: palette.textMuted },
                ]}
                numberOfLines={1}
              >
                {currentPeriodString || '2026–2027 • Whole Academic Year'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.progressModalCloseBtn,
                isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceElevated : '#334155' },
              ]}
              onPress={onClose}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X
                size={20}
                color={isDarkMode ? '#F8FAFC' : '#0F172A'}
              />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <ScrollView
            style={styles.progressModalBody}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.verticalTimelineContainer}>
              {isWithdrawn || isDisapproved ? (
                <TerminalProgressTimeline
                  isWithdrawn={isWithdrawn}
                  isDarkMode={isDarkMode}
                  stageList={stageList}
                  application={application}
                  withdrawalDate={withdrawalDate}
                  withdrawalReason={withdrawalReason}
                  disapprovalDate={disapprovalDate}
                  disapprovalCategory={disapprovalCategory}
                  disapprovalRemarks={disapprovalRemarks}
                  handleBrowse={handleBrowse}
                />
              ) : (
                /* ==================================================== */
                /* NORMAL 5-STAGE PROGRESS TIMELINE                    */
                /* ==================================================== */
                stageList.map((stg, idx) => {
                  const isLast = idx === stageList.length - 1;
                  const isCompleted = stg.state === 'completed';
                  const isCurrent = stg.state === 'current';
                  const isUpcoming = stg.state === 'upcoming';

                  return (
                    <View key={stg.id} style={styles.verticalTimelineRow}>
                      {/* Left column: Dot and vertical connector */}
                      <View style={styles.verticalTimelineLeftCol}>
                        <View
                          style={[
                            styles.verticalTimelineDot,
                            isCompleted && styles.verticalTimelineDotCompleted,
                            isCurrent && [
                              styles.verticalTimelineDotCurrent,
                              isDarkMode && {
                                backgroundColor: isNeutralDark ? palette.accentSurface : '#2E1065',
                                borderColor: isNeutralDark ? palette.accent : '#C084FC',
                              },
                            ],
                            isUpcoming && [
                              styles.verticalTimelineDotUpcoming,
                              isDarkMode && {
                                backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B',
                                borderColor: isNeutralDark ? palette.border : '#475569',
                              },
                            ],
                          ]}
                        >
                          {isCompleted ? (
                            <Check
                              size={13}
                              color="#FFFFFF"
                            />
                          ) : isCurrent ? (
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: isNeutralDark
                                  ? palette.accent
                                  : isDarkMode
                                    ? '#C084FC'
                                    : '#7E22CE',
                              }}
                            />
                          ) : null}
                        </View>

                        {!isLast ? (
                          <View
                            style={[
                              styles.verticalTimelineConnector,
                              isCompleted &&
                                styles.verticalTimelineConnectorCompleted,
                              isDarkMode &&
                                !isCompleted && {
                                  backgroundColor: isNeutralDark ? palette.divider : '#334155',
                                },
                            ]}
                          />
                        ) : null}
                      </View>

                      {/* Content card */}
                      <View
                        style={[
                          styles.verticalTimelineContentCard,
                          isCurrent && styles.verticalTimelineContentCardActive,
                          isDarkMode && {
                            backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B',
                            borderColor: isCurrent
                              ? isNeutralDark
                                ? palette.accent
                                : '#7E22CE'
                              : isNeutralDark
                                ? palette.border
                                : '#334155',
                          },
                        ]}
                      >
                        <View style={styles.verticalTimelineHeaderRow}>
                          <Text
                            style={[
                              styles.verticalTimelineTitle,
                              isDarkMode && { color: palette.text },
                            ]}
                          >
                            {stg.title}
                          </Text>

                          <View
                            style={[
                              styles.verticalTimelineStatusPill,
                              isCompleted
                                ? {
                                    backgroundColor: isDarkMode
                                      ? '#064E3B'
                                      : '#DCFCE7',
                                  }
                                : isCurrent
                                ? {
                                    backgroundColor: isNeutralDark
                                      ? palette.accentSurface
                                      : isDarkMode
                                        ? '#172554'
                                        : '#EFF6FF',
                                  }
                                : {
                                    backgroundColor: isDarkMode
                                      ? isNeutralDark
                                        ? palette.bg
                                        : '#0F172A'
                                      : '#F1F5F9',
                                  },
                            ]}
                          >
                            <Text
                              style={[
                                styles.verticalTimelineStatusPillText,
                                isCompleted
                                  ? {
                                      color: isDarkMode ? '#4ADE80' : '#15803D',
                                    }
                                  : isCurrent
                                  ? {
                                      color: isNeutralDark
                                        ? palette.accent
                                        : isDarkMode
                                          ? '#C084FC'
                                          : '#7E22CE',
                                    }
                                  : {
                                      color: isDarkMode ? palette.textMuted : '#94A3B8',
                                    },
                              ]}
                            >
                              {isCompleted
                                ? 'COMPLETED'
                                : isCurrent
                                ? 'IN PROGRESS'
                                : 'UPCOMING'}
                            </Text>
                          </View>
                        </View>

                        {stg.date ? (
                          <Text
                            style={[
                              styles.verticalTimelineDate,
                              isDarkMode && { color: '#4ADE80' },
                            ]}
                          >
                            {stg.date}
                          </Text>
                        ) : null}

                        {stg.evaluatorName ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 5,
                              marginTop: 4,
                            }}
                          >
                            <CircleUser
                              size={13}
                              color={isNeutralDark ? palette.accent : isDarkMode ? '#C084FC' : '#7E22CE'}
                            />
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '600',
                                color: isNeutralDark ? palette.accent : isDarkMode ? '#C084FC' : '#7E22CE',
                              }}
                            >
                              Evaluated by: {stg.evaluatorName}
                            </Text>
                          </View>
                        ) : null}

                        <Text
                          style={[
                            styles.verticalTimelineDesc,
                            isDarkMode && { color: '#CBD5E1' },
                          ]}
                        >
                          {stg.description}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
