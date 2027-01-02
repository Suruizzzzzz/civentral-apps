import React from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge } from '@/src/components/ui/Badge';
import { ChevronRight, Circle, CircleCheck, Clock, FileText } from 'lucide-react-native';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { styles } from './styles/MyApplication.styles';
import { useEducationTheme } from '../styles/common.styles';
import { formatDate } from '@/src/utils';
import { WithdrawApplicationModal } from './components/WithdrawApplicationModal';
import { getBadgeConfig, useMyApplication } from './useMyApplication';

export function MyApplicationScreen() {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette, card, elevated, primaryBtn, outlineBtn, outlineBtnText, iconTile, badge, badgeText } =
    useEducationTheme();
  const {
    router,
    isDarkMode,
    isLoading,
    setIsLoading,
    refreshing,
    error,
    isWithdrawModalVisible,
    setIsWithdrawModalVisible,
    isWithdrawing,
    loadData,
    onRefresh,
    application,
    scholarship,
    academicPeriod,
    isDisapproved,
    applicationLifecycleTimeline,
    canWithdraw,
    isWithdrawn,
    handleConfirmWithdrawal,
  } = useMyApplication();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 108, 160) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: palette.bg,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accentFill]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Dashboard"
        onPress={() => router.replace('/education' as any)}
      />

      {/* ERROR STATE */}
      {error ? (
        <View
          style={[
            styles.sectionCard,
            { borderColor: '#EF4444', borderWidth: 1, padding: 16 },
            isDarkMode && card,
          ]}
        >
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '700', marginBottom: 8 }}>
            Unable to load application.
          </Text>
          <Text style={{ color: isDarkMode ? palette.textMuted : '#64748B', fontSize: 13, marginBottom: 14 }}>
            {error}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 8,
              alignSelf: 'flex-start',
            }}
            onPress={() => {
              setIsLoading(true);
              loadData();
            }}
          >
            <Text style={{ color: palette.accentText, fontWeight: '700', fontSize: 13 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={{ gap: 16 }}>
          <Skeleton height={150} borderRadius={20} />
          <Skeleton height={120} borderRadius={20} />
          <Skeleton height={260} borderRadius={20} />
        </View>
      ) : !application ? (
        /* EMPTY STATE: NO ACTIVE APPLICATION */
        <View
          style={[
            styles.emptyCard,
            isDarkMode &&
              (isNeutralDark
                ? card
                : {
                    backgroundColor: '#01091D',
                    borderColor: '#0D213F',
                  }),
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              isDarkMode && (isNeutralDark ? iconTile : { backgroundColor: '#072040' }),
            ]}
          >
            <FileText
              size={30}
              color={palette.accent}
            />
          </View>

          <Text
            style={[
              styles.emptyTitle,
              isDarkMode && { color: palette.text },
            ]}
          >
            No Active Application
          </Text>

          <Text
            style={[
              styles.emptySub,
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            You currently do not have an active scholarship application. Explore our scholarship matching tool to find programs that fit your profile or browse all available opportunities.
          </Text>

          <View style={styles.emptyActionsRow}>
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                isDarkMode && { backgroundColor: isNeutralDark ? primaryBtn.backgroundColor : '#BFDBFE' },
              ]}
              onPress={() => router.push('/education/new-applicant/matching' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.primaryActionBtnText,
                  isDarkMode && { color: isNeutralDark ? palette.accentText : '#0B132B' },
                ]}
              >
                Use Scholarship Matching
              </Text>
              <ChevronRight
                size={14}
                color={isDarkMode ? (isNeutralDark ? palette.accentText : '#0B132B') : '#FFFFFF'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                isDarkMode && (isNeutralDark ? outlineBtn : { borderColor: '#BFDBFE' }),
              ]}
              onPress={() => router.push('/education/new-applicant/browse-scholarships' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.secondaryActionBtnText,
                  isDarkMode && (isNeutralDark ? outlineBtnText : { color: '#BFDBFE' }),
                ]}
              >
                Browse All Scholarships
              </Text>
              <ChevronRight
                size={14}
                color={palette.accent}
              />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          {/* A. APPLICATION IDENTITY & STATUS HEADER CARD */}
          <View
            style={[
              styles.headerCard,
              isDarkMode && card,
            ]}
          >
            <View style={styles.headerTopRow}>
              <Text
                style={[
                  styles.headerPreTitle,
                  isDarkMode && { color: palette.accent },
                ]}
              >
                {scholarship?.category_name?.toUpperCase() || 'SCHOLARSHIP APPLICATION'}
              </Text>
              {(() => {
                const badgeConfig = getBadgeConfig(application.application_status);
                return <Badge label={badgeConfig.label} variant={badgeConfig.variant} />;
              })()}
            </View>

            <Text
              style={[
                styles.headerTitle,
                isDarkMode && { color: palette.text },
              ]}
            >
              {scholarship?.program_name || 'City Government Scholarship Program'}
            </Text>

            <Text
              style={[
                styles.headerSub,
                isDarkMode && { color: palette.textSecondary },
              ]}
            >
              {scholarship?.category_name || 'City Government Educational Assistance'}
            </Text>

            <View
              style={[
                styles.headerMetaRow,
                isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#111827' }),
              ]}
            >
              <View style={styles.headerMetaCol}>
                <Text style={styles.headerMetaLabel}>Reference Code</Text>
                <Text
                  style={[
                    styles.headerMetaCode,
                    isDarkMode && { color: palette.accent },
                  ]}
                >
                  {application.application_code || '—'}
                </Text>
              </View>

              <View style={styles.headerMetaCol}>
                <Text style={styles.headerMetaLabel}>Academic Period</Text>
                <Text
                  style={[
                    styles.headerMetaVal,
                    isDarkMode && { color: palette.text },
                  ]}
                >
                  {academicPeriod?.academic_year || 'AY 2026-2027'} • {academicPeriod?.term || 'Whole Year'}
                </Text>
              </View>
            </View>
          </View>

          {/* FORMAL DISAPPROVAL NOTICE (WHEN DISAPPROVED / REJECTED) */}
          {(application.application_status === 'Disapproved' || application.application_status === 'Rejected') && (
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDarkMode ? '#2A1215' : '#FEF2F2',
                  borderColor: isDarkMode ? '#991B1B' : '#FECACA',
                  borderWidth: 1,
                  padding: 16,
                  borderRadius: 16,
                  marginBottom: 16,
                },
              ]}
            >
              <View style={[styles.sectionHeaderRow, { marginBottom: 8 }]}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDarkMode ? '#F87171' : '#DC2626', marginBottom: 0 },
                  ]}
                >
                  Application Disapproved
                </Text>
                <Badge label="DECIDED" variant="danger" />
              </View>

              <Text
                style={{
                  fontSize: 13,
                  color: isDarkMode ? '#E2E8F0' : '#475569',
                  marginBottom: 12,
                  lineHeight: 18,
                }}
              >
                Your scholarship application has been reviewed and officially disapproved by the Education & Scholarship Management Office.
              </Text>

              {application.disapproval_category ? (
                <View style={[styles.infoRow, { marginBottom: 6 }]}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Disapproval Reason</Text>
                  <Text style={[styles.infoValue, { fontWeight: '700', color: isDarkMode ? '#FCA5A5' : '#DC2626' }]}>
                    {application.disapproval_category}
                  </Text>
                </View>
              ) : null}

              {application.decision_remarks ? (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Decision Remarks</Text>
                  <Text style={[styles.infoValue, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}>
                    {application.decision_remarks}
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          {/* B. SCHEDULED LIVE INTERVIEW NOTICE CARD (WHEN PRESENT & NOT DISAPPROVED) */}
          {application.interview && !isDisapproved ? (
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : '#1E293B') : '#F0F9FF',
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#1E3A8A') : '#BFDBFE',
                  borderWidth: 1,
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: palette.accent, marginBottom: 0 },
                  ]}
                >
                  Scheduled Live Interview Notice
                </Text>
                <Badge
                  label={application.interview.status || 'Pending'}
                  variant="info"
                />
              </View>

              <Text
                style={{
                  fontSize: 12,
                  color: isDarkMode ? palette.textMuted : '#475569',
                  marginBottom: 12,
                  lineHeight: 18,
                }}
              >
                Your scholarship application requires a live interview. Please be guided by the official schedule below:
              </Text>

              <View style={styles.infoGrid}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: palette.textMuted }]}>Date</Text>
                  <Text style={[styles.infoValue, { fontWeight: '700', color: palette.text }]}>
                    {application.interview.scheduled_date || 'TBA'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: palette.textMuted }]}>Time</Text>
                  <Text style={[styles.infoValue, { fontWeight: '700', color: palette.text }]}>
                    {application.interview.scheduled_time || 'TBA'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: palette.textMuted }]}>Method</Text>
                  <Text style={[styles.infoValue, isDarkMode && { color: palette.text }]}>
                    {application.interview.method || 'To be determined'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: palette.textMuted }]}>Venue / Link</Text>
                  <Text style={[styles.infoValue, { color: palette.accent, fontWeight: '600' }]}>
                    {application.interview.venue_or_link || 'To be announced'}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* C. APPLICATION LIFECYCLE PROGRESS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && card,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Application Lifecycle
              </Text>
              <View
                style={[
                  styles.trackerBadge,
                  isDisapproved
                    ? {
                        backgroundColor: isDarkMode ? '#3B1D28' : '#FEF2F2',
                        borderColor: isDarkMode ? '#991B1B' : '#FCA5A5',
                      }
                    : isDarkMode && (isNeutralDark ? badge : { backgroundColor: '#1E293B', borderColor: '#334155' }),
                ]}
              >
                <Text
                  style={[
                    styles.trackerBadgeText,
                    isDisapproved
                      ? { color: isDarkMode ? '#F87171' : '#DC2626' }
                      : isDarkMode && (isNeutralDark ? badgeText : { color: '#BFDBFE' }),
                  ]}
                >
                  {isDisapproved ? 'PROCESS TERMINATED' : 'APPLICATION PROGRESS'}
                </Text>
              </View>
            </View>

            {applicationLifecycleTimeline.length > 0 ? (
              <View style={{ marginTop: 8 }}>
                {applicationLifecycleTimeline.map((item, idx) => {
                  const isLast = idx === applicationLifecycleTimeline.length - 1;
                  const isCompleted = Boolean(item.is_completed);
                  const isCurrent = Boolean(item.is_current);
                  const isTerminal = Boolean(item.is_terminal || item.key === 'disapproved');
                  const nextItemCompleted =
                    !isLast && Boolean(applicationLifecycleTimeline[idx + 1]?.is_completed);

                  return (
                    <View key={item.key || idx} style={styles.timelineItemRow}>
                      <View style={styles.timelineLeftColumn}>
                        <View
                          style={[
                            styles.timelineIconCircle,
                            isTerminal
                              ? {
                                  backgroundColor: isDarkMode ? '#3B1D28' : '#FEE2E2',
                                  borderColor: isDarkMode ? '#EF4444' : '#DC2626',
                                }
                              : {
                                  backgroundColor: isCompleted
                                    ? '#DCFCE7'
                                    : isCurrent
                                    ? isNeutralDark
                                      ? palette.accentSurface
                                      : '#EFF6FF'
                                    : isDarkMode
                                    ? isNeutralDark
                                      ? elevated.backgroundColor
                                      : '#1E293B'
                                    : '#F1F5F9',
                                  borderColor: isCompleted
                                    ? '#16A34A'
                                    : isCurrent
                                    ? palette.accent
                                    : isDarkMode
                                    ? isNeutralDark
                                      ? palette.border
                                      : '#475569'
                                    : '#CBD5E1',
                                },
                          ]}
                        >
                          {isTerminal ? (
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: '#DC2626',
                              }}
                            />
                          ) : isCompleted ? (
                            <CircleCheck
                              size={14}
                              color="#16A34A"
                            />
                          ) : isCurrent ? (
                            <Clock
                              size={14}
                              color={palette.accent}
                            />
                          ) : (
                            <Circle
                              size={14}
                              color={isDarkMode ? palette.textMuted : '#94A3B8'}
                            />
                          )}
                        </View>
                        {!isLast && (
                          <View
                            style={[
                              styles.timelineConnectorLine,
                              {
                                backgroundColor:
                                  isCompleted && nextItemCompleted
                                    ? '#16A34A'
                                    : isCompleted
                                    ? '#86EFAC'
                                    : isDarkMode
                                    ? isNeutralDark
                                      ? palette.divider
                                      : '#334155'
                                    : '#E2E8F0',
                              },
                            ]}
                          />
                        )}
                      </View>

                      <View
                        style={[
                          styles.timelineContentCard,
                          isDarkMode && (isNeutralDark ? elevated : {
                            backgroundColor: '#1E293B',
                            borderColor: '#334155',
                          }),
                          isTerminal && {
                            borderColor: isDarkMode ? '#991B1B' : '#FCA5A5',
                            backgroundColor: isDarkMode ? '#1F1418' : '#FFF5F5',
                            borderWidth: 1.5,
                          },
                          // Highlight actively in-progress (non-completed) stages cleanly
                          isCurrent && !isCompleted && !isTerminal && {
                            borderColor: isNeutralDark ? palette.accentBorder : '#BFDBFE',
                            borderWidth: 1.5,
                          },
                        ]}
                      >
                        <View style={styles.timelineContentHeader}>
                          <Text
                            style={[
                              styles.timelineTitle,
                              isDarkMode && { color: palette.text },
                              isTerminal && { color: isDarkMode ? '#F87171' : '#B91C1C', fontWeight: '700' },
                            ]}
                          >
                            {item.title}
                          </Text>
                          <View
                            style={[
                              styles.timelineStatusPill,
                              isTerminal
                                ? {
                                    backgroundColor: isDarkMode ? '#3B1D28' : '#FEE2E2',
                                    borderColor: isDarkMode ? '#991B1B' : '#FCA5A5',
                                  }
                                : {
                                    backgroundColor: isCompleted
                                      ? '#DCFCE7'
                                      : isCurrent
                                      ? isNeutralDark
                                        ? palette.accentSurface
                                        : '#EFF6FF'
                                      : isDarkMode
                                      ? isNeutralDark
                                        ? palette.bg
                                        : '#0F172A'
                                      : '#F1F5F9',
                                    borderColor: isCompleted
                                      ? '#BBF7D0'
                                      : isCurrent
                                      ? isNeutralDark
                                        ? palette.accentBorder
                                        : '#BFDBFE'
                                      : isDarkMode
                                      ? isNeutralDark
                                        ? palette.border
                                        : '#334155'
                                      : '#E2E8F0',
                                  },
                            ]}
                          >
                            <Text
                              style={[
                                styles.timelineStatusPillText,
                                isTerminal
                                  ? {
                                      color: isDarkMode ? '#F87171' : '#B91C1C',
                                      fontWeight: '700',
                                    }
                                  : {
                                      color: isCompleted
                                        ? '#15803D'
                                        : isCurrent
                                        ? palette.accent
                                        : isDarkMode
                                        ? palette.textMuted
                                        : '#64748B',
                                    },
                              ]}
                            >
                              {isTerminal
                                ? (item.status_label || 'Final Decision')
                                : isCompleted
                                ? 'Completed'
                                : isCurrent
                                ? 'In Progress'
                                : 'Pending'}
                            </Text>
                          </View>
                        </View>

                        {isTerminal && item.subtitle ? (
                          <Text
                            style={{
                              fontSize: 12,
                              color: isDarkMode ? palette.textSecondary : '#64748B',
                              marginTop: 2,
                              marginBottom: 4,
                            }}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}

                        <Text
                          style={[
                            styles.timelineDateText,
                            isTerminal
                              ? {
                                  color: isDarkMode ? '#F87171' : '#DC2626',
                                  fontWeight: '600',
                                }
                              : {
                                  color: isCompleted
                                    ? '#16A34A'
                                    : isCurrent
                                    ? palette.accent
                                    : isDarkMode
                                    ? palette.textMuted
                                    : '#64748B',
                                },
                          ]}
                        >
                          {item.date
                            ? formatDate(item.date)
                            : isTerminal
                            ? 'Final decision'
                            : isCompleted
                            ? 'Completed'
                            : 'Pending execution'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text
                style={{
                  color: isDarkMode ? '#94A3B8' : '#64748B',
                  fontSize: 13,
                  marginTop: 8,
                }}
              >
                No application status history available.
              </Text>
            )}
          </View>

          {/* E. VOLUNTARY WITHDRAWAL SECTION */}
          {canWithdraw && (
            <View
              style={[
                styles.withdrawCard,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? card.backgroundColor : '#1E293B',
                  borderColor: '#F43F5E',
                },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text style={styles.withdrawTitle}>Voluntary Withdrawal</Text>
                <Badge label="Active Application" variant="warning" />
              </View>
              <Text
                style={[
                  styles.withdrawSub,
                  isDarkMode && { color: palette.textSecondary },
                ]}
              >
                Need to apply for a different scholarship program? You may voluntarily withdraw this application while its status is Submitted (before coordinator review begins).
              </Text>
              <TouchableOpacity
                style={styles.withdrawBtn}
                onPress={() => setIsWithdrawModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.withdrawBtnText}>Withdraw Application</Text>
              </TouchableOpacity>
            </View>
          )}

          {isWithdrawn && (
            <View
              style={[
                styles.withdrawnCard,
                isDarkMode && (isNeutralDark ? card : {
                  backgroundColor: '#1E293B',
                  borderColor: '#475569',
                }),
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text
                  style={[
                    styles.sectionTitle,
                    isDarkMode && { color: '#CBD5E1' },
                  ]}
                >
                  Application Withdrawn
                </Text>
                <Badge label="Withdrawn" variant="neutral" />
              </View>
              <Text
                style={{
                  fontSize: 12,
                  color: isDarkMode ? '#94A3B8' : '#64748B',
                  lineHeight: 18,
                }}
              >
                This scholarship application has been voluntarily withdrawn. You are eligible to apply for another available scholarship program.
              </Text>
            </View>
          )}

          {/* WITHDRAWAL CONFIRMATION MODAL */}
          <WithdrawApplicationModal
            visible={isWithdrawModalVisible}
            onClose={() => {
              if (!isWithdrawing) setIsWithdrawModalVisible(false);
            }}
            onConfirmWithdraw={handleConfirmWithdrawal}
            applicationTitle={scholarship?.program_name || application?.application_code}
            applicationId={application?.application_id}
            isSubmitting={isWithdrawing}
            isDarkMode={isDarkMode}
          />
        </>
      )}
    </ScrollView>
  );
}

