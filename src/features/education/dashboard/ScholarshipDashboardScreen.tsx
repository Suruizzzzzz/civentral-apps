import { BookOpen, Check, ChevronRight, CircleX, FileText, Mail, MailCheck, QrCode, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { formatDateNullable as formatDate, safeGoBack } from '@/src/utils';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { usePressLock } from '@/src/hooks/usePressLock';
import {
  formatGrantTimeWindow,
  GrantClaimVoucherData,
  GrantClaimVoucherSheet,
} from '../grant/components/GrantClaimVoucherSheet';
import { styles } from './styles/ScholarshipDashboard.styles';
import { useEducationTheme } from '../styles/common.styles';
import {
  ScholarshipProgressModal,
  RecordOfficialDocumentsModal,
  DocumentActionFeedbackModal,
  StageDetailModal,
} from './modals';
import { ProgressStage } from './details/detailHelpers';
import { ScholarshipFullDetailsSheet } from './components/ScholarshipFullDetailsSheet';
import { ScholarshipDashboardSkeleton } from './ScholarshipDashboardSkeleton';
import { useScholarshipDashboardData } from './useScholarshipDashboardData';

export function ScholarshipDashboardScreen() {
  const {
    router,
    isDarkMode,
    insets,
    isLoading,
    setIsLoading,
    refreshing,
    error,
    isOffline,
    isNetworkOffline,
    dashboardData,
    grantOverview,
    grantReleases,
    selectedRecordForDocs,
    docsModalVisible,
    setDocsModalVisible,
    progressModalVisible,
    setProgressModalVisible,
    feedbackModalVisible,
    setFeedbackModalVisible,
    viewerModalVisible,
    setViewerModalVisible,
    viewerLocalUri,
    viewerFilename,
    viewerMimeType,
    viewerTitle,
    viewerRefNumber,
    viewerStatus,
    viewerDate,
    feedbackTitle,
    feedbackBody,
    actionLoadingKey,
    loadData,
    onRefresh,
    scholar,
    scholarship,
    application,
    activeRenewal,
    isRenewalActive,
    currentPeriodString,
    stages,
    isWithdrawn,
    withdrawalDate,
    withdrawalReason,
    isDisapproved,
    disapprovalDate,
    disapprovalCategory,
    disapprovalRemarks,
    currentStatusInfo,
    historyList,
    modalDocsForSelectedRecord,
    handleOfficialDocAction,
    grantAllocationDisplay,
    activeStageDisplayName,
    activeEvaluatorName,
    currentStageIndex,
    dashboardCertificates,
    handleOpenCertificateOneTap,
    isPreReleaseRenewalOrReviewState,
    f2fVoucherItem,
    scheduledReleaseNotice,
  } = useScholarshipDashboardData();

  const { runWithLock } = usePressLock();
  const {
    isNeutralDark,
    palette,
    card,
    elevated,
    primaryBtn,
    primaryBtnText,
    outlineBtn,
    outlineBtnText,
    iconTile,
  } = useEducationTheme();
  const [selectedStage, setSelectedStage] = useState<ProgressStage | null>(null);
  const [fullDetailsVisible, setFullDetailsVisible] = useState(false);
  const [activeVoucher, setActiveVoucher] = useState<GrantClaimVoucherData | null>(null);
  const activeStage = stages[currentStageIndex] || stages[0];

  const grantRecord = dashboardData?.grant;

  const showScholarPassQrButton =
    !isWithdrawn &&
    !isDisapproved &&
    !isPreReleaseRenewalOrReviewState &&
    Boolean(f2fVoucherItem);

  const handleOpenScholarPassVoucher = () => {
    if (!showScholarPassQrButton || !f2fVoucherItem) {
      setActiveVoucher(null);
      return;
    }

    const sched = f2fVoucherItem.component.f2f_schedule;
    const qrVal = sched?.qr_claim_payload || sched?.claim_reference;
    if (!qrVal) return;

    const isVoucherClaimed =
      sched?.claim_status === 'Released' ||
      f2fVoucherItem.component.component_status === 'Released';

    setActiveVoucher({
      qrValue: String(qrVal),
      claimRef: sched?.claim_reference || null,
      releaseCode: f2fVoucherItem.release.release_code || null,
      claimStatus: sched?.claim_status || f2fVoucherItem.component.component_status || null,
      isReleased: isVoucherClaimed,
      amount: f2fVoucherItem.component.amount ?? grantRecord?.amount ?? null,
      venueName: sched?.venue_name || null,
      venueAddress: sched?.complete_address || null,
      releaseDate: sched?.release_date || grantRecord?.expected_release_date || null,
      timeWindow: sched
        ? formatGrantTimeWindow(sched.start_time, sched.end_time)
        : null,
    });
  };

  return (
    <SharedAxisZView style={{ backgroundColor: palette.bg }}>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        {
          flexGrow: 1,
          paddingBottom:
            !isLoading && dashboardData?.state === 'NO_SCHOLARSHIP' && historyList.length === 0
              ? Math.max(insets.bottom + 72, 80)
              : Math.max(insets.bottom + 128, 140),
        },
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
      {/* BACK NAVIGATION */}
      <SeamlessBackHeader
        label="Back to Education Hub"
        onPress={() => safeGoBack(router, '/education')}
      />

      <OfflineNotice
        visible={(isOffline || isNetworkOffline) && !isLoading && !error}
        onRetry={onRefresh}
        isRetrying={refreshing}
        style={{ marginBottom: 12 }}
      />

      {/* ERROR STATE */}
      {error ? (
        <View
          style={{
            borderColor: '#EF4444',
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginBottom: 16,
            backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FEF2F2',
          }}
        >
          <Text
            style={{
              color: '#EF4444',
              fontSize: 14,
              fontWeight: '700',
              marginBottom: 4,
            }}
          >
            Unable to load scholarship information
          </Text>
          <Text
            style={{
              color: isDarkMode ? palette.textMuted : '#64748B',
              fontSize: 12,
              marginBottom: 10,
            }}
          >
            {error}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 8,
              alignSelf: 'flex-start',
            }}
            onPress={() => {
              setIsLoading(true);
              loadData();
            }}
          >
            <Text style={{ color: palette.accentText, fontWeight: '700', fontSize: 12 }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* LOADING SKELETON */}
      {isLoading ? (
        <ScholarshipDashboardSkeleton isDarkMode={isDarkMode} />
      ) : dashboardData?.state === 'NO_SCHOLARSHIP' && historyList.length === 0 ? (
        /* NO SCHOLARSHIP FOUND VIEW (BOXLESS) */
        <View style={styles.emptyContainer}>
          <View
            style={[
              styles.emptyIconBox,
              isDarkMode && iconTile,
            ]}
          >
            <BookOpen
              size={26}
              color={palette.accent}
            />
          </View>
          <Text style={[styles.emptyTitle, isDarkMode && { color: palette.text }]}>
            No Active Scholarship Found
          </Text>
          <Text style={[styles.emptySubtitle, isDarkMode && { color: palette.textMuted }]}>
            Your scholarship progress, official documents, and grant disbursement
            records will appear here once an application is submitted or approved.
          </Text>
          <TouchableOpacity
            style={[styles.emptyButton, isNeutralDark && primaryBtn]}
            onPress={() =>
              runWithLock(() =>
                router.push('/education/new-applicant/browse-scholarships' as any)
              )
            }
            activeOpacity={0.8}
          >
            <Text style={[styles.emptyButtonText, isNeutralDark && primaryBtnText]}>
              Browse Available Scholarships
            </Text>
            <ChevronRight size={13} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
          </TouchableOpacity>
        </View>
      ) : (
        /* ============================================================== */
        /* SCHOLAR PASS + MILESTONE PROGRESS + QUICK-ACTION GRID          */
        /* ============================================================== */
        <View>
          {/* HEADER */}
          <View style={styles.dashboardHeaderBlock}>
            <Text style={[styles.dashboardHeaderTitle, isDarkMode && { color: palette.text }]}>
              Scholarship Dashboard
            </Text>
            <Text
              style={[styles.dashboardHeaderSubtitle, isDarkMode && { color: palette.textMuted }]}
              numberOfLines={1}
            >
              Active grant progress, records, and official certificates.
            </Text>
          </View>

          {/* A. HERO "ACTIVE SCHOLAR PASS" CARD */}
          <View
            style={[
              styles.scholarPassCard,
              isDarkMode && !isNeutralDark && {
                backgroundColor: '#172554',
                borderColor: '#1E3A8A',
              },
              isNeutralDark && {
                backgroundColor: '#1C1E22',
                borderColor: '#3F3F46',
                shadowColor: '#000000',
              },
            ]}
          >
            {/* Top Row: Eyebrow + Crisp Civic Credential Tag */}
            <View style={styles.scholarPassTopRow}>
              <Text style={[styles.scholarPassEyebrow, isNeutralDark && { color: palette.textMuted }]}>
                OFFICIAL SCHOLAR PASS
              </Text>
              <View style={styles.scholarPassTag}>
                <Text
                  style={[
                    styles.scholarPassTagText,
                    isNeutralDark && { color: palette.accentText },
                  ]}
                  numberOfLines={1}
                >
                  {currentStatusInfo.label.toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Main Program Title & Lavender Subtitle (+ Optional QR Voucher Tile) */}
            <View
              style={
                showScholarPassQrButton
                  ? {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }
                  : undefined
              }
            >
              <View style={showScholarPassQrButton ? { flex: 1, minWidth: 0 } : undefined}>
                <Text style={styles.scholarPassTitle} numberOfLines={2}>
                  {scholarship?.program_name || 'Academic Scholarship Program'}
                </Text>
                <Text
                  style={[styles.scholarPassSub, isNeutralDark && { color: palette.textSecondary }]}
                  numberOfLines={2}
                >
                  {[currentPeriodString, scholarship?.category_name].filter(Boolean).join(' • ')}
                </Text>
              </View>

              {showScholarPassQrButton ? (
                <PressableScale
                  onPress={handleOpenScholarPassVoucher}
                  scaleTo={0.94}
                  accessibilityRole="button"
                  accessibilityLabel="Open QR Claim Voucher"
                  style={{
                    minWidth: 76,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 16,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                    elevation: 2,
                  }}
                >
                  <QrCode size={30} color={isNeutralDark ? '#121316' : '#1E3A8A'} />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: isNeutralDark ? '#121316' : '#1E3A8A',
                      letterSpacing: 0.2,
                    }}
                    numberOfLines={1}
                  >
                    Voucher
                  </Text>
                </PressableScale>
              ) : null}
            </View>

            {/* Bottom 2-Column Translucent Strip */}
            <View
              style={[
                styles.scholarPassStrip,
                isNeutralDark && { borderTopColor: '#2E323B' },
              ]}
            >
              <View style={styles.scholarPassStatCol}>
                <Text
                  style={[
                    styles.scholarPassStatLabel,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Grant Allocation
                </Text>
                <Text style={styles.scholarPassStatValue} numberOfLines={1}>
                  {grantAllocationDisplay}
                </Text>
              </View>
              <View
                style={[
                  styles.scholarPassStatDivider,
                  isNeutralDark && { backgroundColor: '#2E323B' },
                ]}
              />
              <View style={styles.scholarPassStatCol}>
                <Text
                  style={[
                    styles.scholarPassStatLabel,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Current Stage
                </Text>
                <Text style={styles.scholarPassStatValue} numberOfLines={2}>
                  {activeStageDisplayName}
                </Text>
              </View>
            </View>
          </View>

          {/* B. VERTICAL MILESTONE LEDGER CARD */}
          <View
            style={[
              styles.milestoneCard,
              isDarkMode && card,
            ]}
          >
            <View style={styles.milestoneHeaderRow}>
              <Text
                style={[
                  styles.milestoneTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Application & Payout Timeline
              </Text>
              <TouchableOpacity
                style={styles.milestoneDetailsLink}
                onPress={() => runWithLock(() => setFullDetailsVisible(true))}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="View Full Details"
              >
                <Text
                  style={[
                    styles.milestoneDetailsLinkText,
                    isDarkMode && { color: palette.accent },
                  ]}
                >
                  View Full Details →
                </Text>
              </TouchableOpacity>
            </View>

            {isWithdrawn ? (
              <View
                style={[
                  styles.compactTerminatedBar,
                  isDarkMode && {
                    backgroundColor: '#3B1D28',
                    borderColor: '#991B1B',
                  },
                ]}
              >
                <CircleX size={14} color="#DC2626" />
                <Text
                  style={[
                    styles.compactTerminatedText,
                    isDarkMode && { color: '#F87171' },
                  ]}
                >
                  Application Terminated — Voluntarily Withdrawn
                </Text>
              </View>
            ) : isDisapproved ? (
              <View
                style={[
                  styles.compactTerminatedBar,
                  isDarkMode && {
                    backgroundColor: '#3B1D28',
                    borderColor: '#991B1B',
                  },
                ]}
              >
                <CircleX size={14} color="#DC2626" />
                <Text
                  style={[
                    styles.compactTerminatedText,
                    isDarkMode && { color: '#F87171' },
                  ]}
                >
                  Application Disapproved — No Longer Active
                </Text>
              </View>
            ) : (
              <>
                {/* 5-Node Horizontal Stepper */}
                <View style={styles.hStepperRow}>
                  {stages.map((stg, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === stages.length - 1;
                    const isCompleted = stg.state === 'completed';
                    const isCurrent = stg.state === 'current';
                    const isStopped = stg.state === 'stopped';
                    const prevCompleted = idx > 0 && stages[idx - 1]?.state === 'completed';

                    return (
                      <TouchableOpacity
                        key={stg.id}
                        style={styles.hStepperCol}
                        onPress={() => runWithLock(() => setSelectedStage(stg))}
                        activeOpacity={0.75}
                        hitSlop={{ top: 6, bottom: 6 }}
                        accessibilityRole="button"
                        accessibilityLabel={`View ${stg.label} stage details`}
                      >
                        <View style={styles.hStepperTrackRow}>
                          <View
                            style={[
                              styles.hStepperHalfLine,
                              isDarkMode && { backgroundColor: isNeutralDark ? '#2E323B' : '#334155' },
                              prevCompleted && [
                                styles.hStepperHalfLineCompleted,
                                isDarkMode && { backgroundColor: isNeutralDark ? '#FFFFFF' : '#1E3A8A' },
                              ],
                              isFirst && styles.hStepperHalfLineHidden,
                            ]}
                          />
                          <View
                            style={[
                              styles.hStepperNode,
                              isDarkMode && !isCompleted && !isCurrent && !isStopped && {
                                backgroundColor: isNeutralDark ? '#121316' : '#0F172A',
                                borderColor: isNeutralDark ? '#3F3F46' : '#475569',
                              },
                              isCompleted && [
                                styles.hStepperNodeCompleted,
                                isDarkMode && {
                                  backgroundColor: isNeutralDark ? '#FFFFFF' : '#1E3A8A',
                                  borderColor: isNeutralDark ? '#FFFFFF' : '#1E3A8A',
                                },
                              ],
                              isCurrent && [
                                styles.hStepperNodeCurrent,
                                isDarkMode && {
                                  backgroundColor: isNeutralDark ? '#24272D' : '#1C2541',
                                  borderColor: palette.accent,
                                },
                              ],
                              isStopped && [
                                styles.hStepperNodeStopped,
                                isDarkMode && { backgroundColor: '#4C1D24', borderColor: '#F87171' },
                              ],
                            ]}
                          >
                            {isCompleted ? (
                              <Check size={13} color={isNeutralDark ? '#121316' : '#FFFFFF'} />
                            ) : isCurrent ? (
                              <View
                                style={[
                                  styles.hStepperNodeCurrentDot,
                                  isDarkMode && { backgroundColor: palette.accent },
                                ]}
                              />
                            ) : isStopped ? (
                              <X size={13} color="#DC2626" />
                            ) : null}
                          </View>
                          <View
                            style={[
                              styles.hStepperHalfLine,
                              isDarkMode && { backgroundColor: isNeutralDark ? '#2E323B' : '#334155' },
                              isCompleted && [
                                styles.hStepperHalfLineCompleted,
                                isDarkMode && { backgroundColor: isNeutralDark ? '#FFFFFF' : '#1E3A8A' },
                              ],
                              isLast && styles.hStepperHalfLineHidden,
                            ]}
                          />
                        </View>

                        <Text
                          style={[
                            styles.hStepperLabel,
                            isCompleted && [
                              styles.hStepperLabelCompleted,
                              isDarkMode && { color: palette.text },
                            ],
                            isCurrent && [
                              styles.hStepperLabelCurrent,
                              isDarkMode && { color: palette.accent },
                            ],
                            !isCompleted && !isCurrent && !isStopped && [
                              styles.hStepperLabelUpcoming,
                              isDarkMode && { color: palette.textMuted },
                            ],
                            isStopped && { color: isDarkMode ? '#F87171' : '#DC2626' },
                          ]}
                          numberOfLines={1}
                        >
                          {stg.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Active Stage Summary Card */}
                {activeStage ? (
                  <View
                    style={[
                      styles.activeSummaryCard,
                      isDarkMode && (isNeutralDark ? elevated : {
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                      }),
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeSummaryTitle,
                        isDarkMode && { color: palette.text },
                      ]}
                      numberOfLines={1}
                    >
                      {activeStage.title || activeStage.label}
                    </Text>

                    {activeEvaluatorName ? (
                      <Text
                        style={[
                          styles.activeSummaryEvaluator,
                          isDarkMode && { color: palette.textMuted },
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        Evaluated by {activeEvaluatorName}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {scheduledReleaseNotice ? (
                  <View
                    style={{
                      marginTop: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderRadius: 12,
                      borderWidth: 1,
                      backgroundColor:
                        scheduledReleaseNotice.status === 'dispatched'
                          ? (isDarkMode ? '#064E3B' : '#ECFDF5')
                          : (isDarkMode ? palette.accentSurface : '#EFF6FF'),
                      borderColor:
                        scheduledReleaseNotice.status === 'dispatched'
                          ? (isDarkMode ? '#059669' : '#A7F3D0')
                          : (isDarkMode ? palette.accentBorder : '#BFDBFE'),
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 9,
                    }}
                  >
                    {scheduledReleaseNotice.status === 'dispatched' ? (
                      <MailCheck
                        size={16}
                        color={isDarkMode ? '#6EE7B7' : '#047857'}
                        style={{ marginTop: 1 }}
                      />
                    ) : (
                      <Mail
                        size={16}
                        color={isDarkMode ? palette.accent : '#1E3A8A'}
                        style={{ marginTop: 1 }}
                      />
                    )}
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '600',
                          lineHeight: 17,
                          color:
                            scheduledReleaseNotice.status === 'dispatched'
                              ? (isDarkMode ? '#D1FAE5' : '#065F46')
                              : (isDarkMode ? palette.text : '#1E3A8A'),
                        }}
                      >
                        {scheduledReleaseNotice.message}
                      </Text>
                      {scheduledReleaseNotice.subtext ? (
                        <Text
                          style={{
                            fontSize: 11.5,
                            lineHeight: 16,
                            color:
                              scheduledReleaseNotice.status === 'dispatched'
                                ? (isDarkMode ? '#A7F3D0' : '#047857')
                                : (isDarkMode ? palette.textMuted : '#475569'),
                          }}
                        >
                          {scheduledReleaseNotice.subtext}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                {/* Next-Step Callout when Scholarship is Approved and COR/SOA upload is pending */}
                {(() => {
                  const grantAppStatus = grantOverview?.application?.grant_status || '';
                  const needsGrantUpload = Boolean(
                    grantOverview?.eligible &&
                      (!grantOverview.has_existing_application ||
                        grantAppStatus === 'Draft' ||
                        grantAppStatus === 'For Compliance')
                  );
                  const stageText = (
                    activeStage?.title ||
                    activeStage?.label ||
                    activeStageDisplayName ||
                    ''
                  ).toLowerCase();
                  if (
                    !(
                      stageText.includes('scholarship approved') ||
                      stageText.includes('scholarship grant') ||
                      stageText.includes('requirements needed')
                    ) ||
                    !needsGrantUpload
                  ) {
                    return null;
                  }
                  const rawInstType =
                    grantOverview?.application?.institution_type ||
                    grantOverview?.institution?.institution_type ||
                    (grantOverview?.scholar as any)?.institution_type ||
                    (grantOverview?.scholar as any)?.school_type;
                  const isPrivateSchool =
                    String(rawInstType || '').trim().toLowerCase() === 'private';
                  return (
                    <View
                      style={{
                        marginTop: 10,
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        backgroundColor: isDarkMode ? palette.accentSurface : '#EFF6FF',
                        borderColor: isDarkMode ? palette.accentBorder : '#BFDBFE',
                        gap: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          lineHeight: 18,
                          color: isDarkMode ? palette.textSecondary : '#1E293B',
                        }}
                      >
                        Next step: Please go to{' '}
                        <Text style={{ fontWeight: '700' }}>Transactions</Text> to upload your{' '}
                        {isPrivateSchool
                          ? 'Certificate of Registration (COR) and Statement of Account (SOA)'
                          : 'Certificate of Registration (COR)'}{' '}
                        to start your grant payout.
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          runWithLock(() =>
                            router.push('/(tabs)/tracker?tab=action_needed' as any)
                          )
                        }
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel="Go to Transactions"
                        style={{ alignSelf: 'flex-start', paddingVertical: 2 }}
                      >
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '700',
                            color: isDarkMode ? palette.accent : '#1E3A8A',
                          }}
                        >
                          Go to Transactions →
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })()}
              </>
            )}
          </View>

          {/* C. ONE-TAP OFFICIAL CERTIFICATES + HISTORY LINK CARD */}
          <View
            style={[
              styles.certificatesCard,
              isDarkMode && card,
            ]}
          >
            <View style={styles.certificatesHeaderRow}>
              <Text
                style={[
                  styles.certificatesTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Official Certificates
              </Text>
              {dashboardCertificates.length > 2 ? (
                <TouchableOpacity
                  onPress={() =>
                    runWithLock(() =>
                      router.push({
                        pathname: '/education/dashboard/history',
                        params: { view: 'certificates' },
                      } as any)
                    )
                  }
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="View All Official Certificates"
                >
                  <Text
                    style={[
                      styles.certificatesHistoryLink,
                      isDarkMode && { color: palette.accent },
                    ]}
                  >
                    View All →
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {dashboardCertificates.length === 0 ? (
              <View style={styles.certEmptyRow}>
                <Text style={[styles.certEmptyText, isDarkMode && { color: palette.textMuted }]}>
                  Official certificates will appear here once issued by the Scholarship Office.
                </Text>
              </View>
            ) : (
              <View style={styles.certGridRow}>
                {dashboardCertificates.slice(0, 2).map((cert) => {
                  const isRowLoading = actionLoadingKey === cert.id;
                  return (
                    <TouchableOpacity
                      key={cert.id}
                      style={[
                        styles.certGridCard,
                        isDarkMode && (isNeutralDark ? elevated : {
                          backgroundColor: '#0F172A',
                          borderColor: '#334155',
                        }),
                      ]}
                      onPress={() => runWithLock(() => handleOpenCertificateOneTap(cert))}
                      activeOpacity={0.75}
                      disabled={isRowLoading}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${cert.title} PDF`}
                    >
                      <View style={styles.certGridCardTop}>
                        <View
                          style={[
                            styles.certRowIconBox,
                            isDarkMode && iconTile,
                          ]}
                        >
                          <FileText
                            size={15}
                            color={palette.accent}
                          />
                        </View>

                        {isRowLoading ? (
                          <ActivityIndicator
                            size="small"
                            color={palette.accent}
                          />
                        ) : (
                          <View style={styles.certRowPdfIndicator}>
                            <Text
                              style={[
                                styles.certRowPdfText,
                                isDarkMode && { color: palette.accent },
                              ]}
                            >
                              PDF
                            </Text>
                            <ChevronRight
                              size={12}
                              color={palette.accent}
                            />
                          </View>
                        )}
                      </View>

                      <View style={styles.certGridBody}>
                        <Text
                          style={[
                            styles.certGridTitle,
                            isDarkMode && { color: palette.text },
                          ]}
                          numberOfLines={2}
                        >
                          {cert.title}
                        </Text>
                        <Text
                          style={[
                            styles.certGridMeta,
                            isDarkMode && { color: palette.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {cert.date || cert.status}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.historyOutlineBtn,
                isDarkMode && outlineBtn,
              ]}
              onPress={() =>
                runWithLock(() =>
                  router.push({
                    pathname: '/education/dashboard/history',
                    params: { view: 'history' },
                  } as any)
                )
              }
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="View Scholarship History & Records"
            >
              <Text
                style={[
                  styles.historyOutlineBtnText,
                  isDarkMode && outlineBtnText,
                ]}
              >
                View Scholarship History & Records →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ============================================================== */}
      {/* 1. FULL PROGRESS DETAILED TIMELINE MODAL                      */}
      {/* ============================================================== */}
      <ScholarshipProgressModal
        visible={progressModalVisible}
        onClose={() => setProgressModalVisible(false)}
        isDarkMode={isDarkMode}
        stages={stages}
        scholarship={scholarship}
        currentPeriodString={currentPeriodString}
        isWithdrawn={isWithdrawn}
        isDisapproved={isDisapproved}
        withdrawalDate={withdrawalDate}
        withdrawalReason={withdrawalReason}
        application={application}
        disapprovalCategory={disapprovalCategory}
        disapprovalRemarks={disapprovalRemarks}
        disapprovalDate={disapprovalDate}
      />

      {/* ============================================================== */}
      {/* 2. IN-APP DOCUMENT VIEWER MODAL                                */}
      {/* ============================================================== */}
      <InAppDocumentViewerModal
        visible={viewerModalVisible}
        onClose={() => setViewerModalVisible(false)}
        localUri={viewerLocalUri}
        filename={viewerFilename}
        mimeType={viewerMimeType}
        documentTitle={viewerTitle}
        referenceNumber={viewerRefNumber}
        statusBadge={viewerStatus}
        date={viewerDate}
      />

      {/* ============================================================== */}
      {/* 3. PER-RECORD OFFICIAL DOCUMENTS MODAL                         */}
      {/* ============================================================== */}
      <RecordOfficialDocumentsModal
        visible={docsModalVisible}
        onClose={() => setDocsModalVisible(false)}
        isDarkMode={isDarkMode}
        selectedRecord={selectedRecordForDocs}
        officialDocs={modalDocsForSelectedRecord}
        actionLoadingKey={actionLoadingKey}
        onDocAction={handleOfficialDocAction}
      />

      {/* ============================================================== */}
      {/* 4. DOCUMENT ACTION FEEDBACK / PREVIEW MODAL                    */}
      {/* ============================================================== */}
      <DocumentActionFeedbackModal
        visible={feedbackModalVisible}
        onClose={() => setFeedbackModalVisible(false)}
        isDarkMode={isDarkMode}
        title={feedbackTitle}
        body={feedbackBody}
        feedbackData={{ title: feedbackTitle, body: feedbackBody }}
      />

      {/* ============================================================== */}
      {/* 5. TAP-TO-OPEN STAGE DETAIL MODAL                              */}
      {/* ============================================================== */}
      <StageDetailModal
        stage={selectedStage}
        onClose={() => setSelectedStage(null)}
        isDarkMode={isDarkMode}
      />

      {/* ============================================================== */}
      {/* 6. GRANT CLAIM VOUCHER SHEET                                   */}
      {/* ============================================================== */}
      <GrantClaimVoucherSheet
        visible={showScholarPassQrButton && activeVoucher !== null}
        voucher={activeVoucher}
        isDarkMode={isDarkMode}
        onClose={() => setActiveVoucher(null)}
      />

      {/* ============================================================== */}
      {/* 7. FULL SCHOLARSHIP & PAYOUT DETAILS BOTTOM SHEET              */}
      {/* ============================================================== */}
      <ScholarshipFullDetailsSheet
        visible={fullDetailsVisible}
        onClose={() => setFullDetailsVisible(false)}
        isDarkMode={isDarkMode}
        programName={scholarship?.program_name || 'Academic Scholarship Program'}
        periodSubtitle={[currentPeriodString, scholarship?.category_name]
          .filter(Boolean)
          .join(' · ')}
        statusLabel={currentStatusInfo.label.toUpperCase()}
        grantAllocation={grantAllocationDisplay}
        currentStage={activeStageDisplayName}
        referenceNo={
          (isRenewalActive && activeRenewal?.renewal_code)
            ? activeRenewal.renewal_code
            : (application?.application_code || scholar?.scholar_code || '—')
        }
        recordDate={
          formatDate(
            grantReleases?.[0]?.components?.[0]?.released_at ||
              scholar?.admitted_at ||
              application?.submitted_at
          ) || '—'
        }
        stages={stages}
      />
    </ScrollView>
    </SharedAxisZView>
  );
}


