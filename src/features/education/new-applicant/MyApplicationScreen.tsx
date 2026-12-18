import React from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { styles } from './styles/MyApplication.styles';
import { formatDate } from '@/src/utils';
import { WithdrawApplicationModal } from './components/WithdrawApplicationModal';
import { MyApplicationGrantSection } from './MyApplicationGrantSection';
import { getBadgeConfig, useMyApplication } from './useMyApplication';

export function MyApplicationScreen() {
  const {
    router,
    isDarkMode,
    isLoading,
    setIsLoading,
    refreshing,
    error,
    grantOverview,
    grantReleases,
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
    hasExistingGrantApp,
    isGrantEligible,
    showGrantContinuation,
    canWithdraw,
    isWithdrawn,
    handleConfirmWithdrawal,
  } = useMyApplication();

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? '#38BDF8' : '#0284C7'}
          colors={['#0284C7']}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/education' as any)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.backIconCircle,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          <IconSymbol
            name="chevron.left"
            size={18}
            color={isDarkMode ? '#38BDF8' : '#0284C7'}
          />
        </View>
        <Text
          style={[
            styles.backText,
            isDarkMode && {
              color: '#38BDF8',
            },
          ]}
        >
          Back to Dashboard
        </Text>
      </TouchableOpacity>

      {/* ERROR STATE */}
      {error ? (
        <View
          style={[
            styles.sectionCard,
            { borderColor: '#EF4444', borderWidth: 1, padding: 16 },
            isDarkMode && { backgroundColor: '#1C2541' },
          ]}
        >
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '700', marginBottom: 8 }}>
            Unable to load application.
          </Text>
          <Text style={{ color: isDarkMode ? '#94A3B8' : '#64748B', fontSize: 13, marginBottom: 14 }}>
            {error}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#0284C7',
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
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Retry</Text>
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
            isDarkMode && {
              backgroundColor: '#01091D',
              borderColor: '#0D213F',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              isDarkMode && { backgroundColor: '#072040' },
            ]}
          >
            <IconSymbol
              name="doc.text.fill"
              size={30}
              color={isDarkMode ? '#38BDF8' : '#0284C7'}
            />
          </View>

          <Text
            style={[
              styles.emptyTitle,
              isDarkMode && { color: '#F8FAFC' },
            ]}
          >
            No Active Application
          </Text>

          <Text
            style={[
              styles.emptySub,
              isDarkMode && { color: '#CBD5E1' },
            ]}
          >
            You currently do not have an active scholarship application. Explore our scholarship matching tool to find programs that fit your profile or browse all available opportunities.
          </Text>

          <View style={styles.emptyActionsRow}>
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                isDarkMode && { backgroundColor: '#38BDF8' },
              ]}
              onPress={() => router.push('/education/new-applicant/matching' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.primaryActionBtnText,
                  isDarkMode && { color: '#0B132B' },
                ]}
              >
                Use Scholarship Matching
              </Text>
              <IconSymbol
                name="chevron.right"
                size={14}
                color={isDarkMode ? '#0B132B' : '#FFFFFF'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                isDarkMode && { borderColor: '#38BDF8' },
              ]}
              onPress={() => router.push('/education/new-applicant/browse-scholarships' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.secondaryActionBtnText,
                  isDarkMode && { color: '#38BDF8' },
                ]}
              >
                Browse All Scholarships
              </Text>
              <IconSymbol
                name="chevron.right"
                size={14}
                color={isDarkMode ? '#38BDF8' : '#0284C7'}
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
              isDarkMode && {
                backgroundColor: '#1C2541',
                borderColor: '#3A506B',
              },
            ]}
          >
            <View style={styles.headerTopRow}>
              <Text
                style={[
                  styles.headerPreTitle,
                  isDarkMode && { color: '#38BDF8' },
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
                isDarkMode && { color: '#F8FAFC' },
              ]}
            >
              {scholarship?.program_name || 'City Government Scholarship Program'}
            </Text>

            <Text
              style={[
                styles.headerSub,
                isDarkMode && { color: '#CBD5E1' },
              ]}
            >
              {scholarship?.category_name || 'City Government Educational Assistance'}
            </Text>

            <View
              style={[
                styles.headerMetaRow,
                isDarkMode && { backgroundColor: '#111827' },
              ]}
            >
              <View style={styles.headerMetaCol}>
                <Text style={styles.headerMetaLabel}>Reference Code</Text>
                <Text
                  style={[
                    styles.headerMetaCode,
                    isDarkMode && { color: '#38BDF8' },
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
                    isDarkMode && { color: '#F8FAFC' },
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
                  backgroundColor: isDarkMode ? '#1E293B' : '#F0F9FF',
                  borderColor: isDarkMode ? '#0284C7' : '#BAE6FD',
                  borderWidth: 1,
                },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDarkMode ? '#38BDF8' : '#0284C7', marginBottom: 0 },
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
                  color: isDarkMode ? '#94A3B8' : '#475569',
                  marginBottom: 12,
                  lineHeight: 18,
                }}
              >
                Your scholarship application requires a live interview. Please be guided by the official schedule below:
              </Text>

              <View style={styles.infoGrid}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Date</Text>
                  <Text style={[styles.infoValue, { fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>
                    {application.interview.scheduled_date || 'TBA'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Time</Text>
                  <Text style={[styles.infoValue, { fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>
                    {application.interview.scheduled_time || 'TBA'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Method</Text>
                  <Text style={[styles.infoValue, isDarkMode && { color: '#F8FAFC' }]}>
                    {application.interview.method || 'To be determined'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Venue / Link</Text>
                  <Text style={[styles.infoValue, { color: isDarkMode ? '#38BDF8' : '#0284C7', fontWeight: '600' }]}>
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
              isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && { color: '#F8FAFC' },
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
                    : isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
                ]}
              >
                <Text
                  style={[
                    styles.trackerBadgeText,
                    isDisapproved
                      ? { color: isDarkMode ? '#F87171' : '#DC2626' }
                      : isDarkMode && { color: '#38BDF8' },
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
                                    ? '#E0F2FE'
                                    : isDarkMode
                                    ? '#1E293B'
                                    : '#F1F5F9',
                                  borderColor: isCompleted
                                    ? '#16A34A'
                                    : isCurrent
                                    ? '#0284C7'
                                    : isDarkMode
                                    ? '#475569'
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
                          ) : (
                            <IconSymbol
                              name={
                                isCompleted
                                  ? 'checkmark.circle.fill'
                                  : isCurrent
                                  ? 'clock.fill'
                                  : 'circle'
                              }
                              size={14}
                              color={
                                isCompleted
                                  ? '#16A34A'
                                  : isCurrent
                                  ? '#0284C7'
                                  : isDarkMode
                                  ? '#64748B'
                                  : '#94A3B8'
                              }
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
                                    ? '#334155'
                                    : '#E2E8F0',
                              },
                            ]}
                          />
                        )}
                      </View>

                      <View
                        style={[
                          styles.timelineContentCard,
                          isDarkMode && {
                            backgroundColor: '#1E293B',
                            borderColor: '#334155',
                          },
                          isTerminal && {
                            borderColor: isDarkMode ? '#991B1B' : '#FCA5A5',
                            backgroundColor: isDarkMode ? '#1F1418' : '#FFF5F5',
                            borderWidth: 1.5,
                          },
                          // Highlight actively in-progress (non-completed) stages cleanly
                          isCurrent && !isCompleted && !isTerminal && { borderColor: '#38BDF8', borderWidth: 1.5 },
                        ]}
                      >
                        <View style={styles.timelineContentHeader}>
                          <Text
                            style={[
                              styles.timelineTitle,
                              isDarkMode && { color: '#F8FAFC' },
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
                                      ? '#E0F2FE'
                                      : isDarkMode
                                      ? '#0F172A'
                                      : '#F1F5F9',
                                    borderColor: isCompleted
                                      ? '#BBF7D0'
                                      : isCurrent
                                      ? '#BAE6FD'
                                      : isDarkMode
                                      ? '#334155'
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
                                        ? '#0284C7'
                                        : isDarkMode
                                        ? '#94A3B8'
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
                              color: isDarkMode ? '#CBD5E1' : '#64748B',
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
                                    ? '#0284C7'
                                    : isDarkMode
                                    ? '#94A3B8'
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

          <MyApplicationGrantSection
            showGrantContinuation={showGrantContinuation}
            hasExistingGrantApp={hasExistingGrantApp}
            isGrantEligible={isGrantEligible}
            academicPeriod={academicPeriod}
            grantOverview={grantOverview}
            grantReleases={grantReleases}
            isDarkMode={isDarkMode}
            router={router}
          />
          {/* E. VOLUNTARY WITHDRAWAL SECTION */}
          {canWithdraw && (
            <View
              style={[
                styles.withdrawCard,
                isDarkMode && {
                  backgroundColor: '#1E293B',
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
                  isDarkMode && { color: '#CBD5E1' },
                ]}
              >
                Need to apply for a different scholarship program? You may voluntarily withdraw this active application before formal committee evaluation.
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
                isDarkMode && {
                  backgroundColor: '#1E293B',
                  borderColor: '#475569',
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

