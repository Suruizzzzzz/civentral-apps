import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { formatDateNullable as formatDate, safeGoBack } from '@/src/utils';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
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
    currentAcademicPeriod,
    isSameActiveCycle,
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
  } = useScholarshipDashboardData();

  const { runWithLock } = usePressLock();
  const [selectedStage, setSelectedStage] = useState<ProgressStage | null>(null);
  const [fullDetailsVisible, setFullDetailsVisible] = useState(false);
  const [activeVoucher, setActiveVoucher] = useState<GrantClaimVoucherData | null>(null);
  const activeStage = stages[currentStageIndex] || stages[0];

  const grantRecord = dashboardData?.grant;
  const activeStageTitle = activeStage?.title || activeStageDisplayName || '';

  const isPreReleaseRenewalOrReviewState = (() => {
    if (isRenewalActive) return true;
    if (
      dashboardData?.state === 'RENEWAL_IN_PROGRESS' ||
      dashboardData?.state === 'APPLICATION_IN_PROGRESS' ||
      dashboardData?.state === 'APPLICATION_DISAPPROVED' ||
      dashboardData?.state === 'NO_SCHOLARSHIP'
    ) {
      return true;
    }

    const candidates = [
      currentStatusInfo.label,
      activeStageDisplayName,
      activeStageTitle,
    ]
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase());

    const preReleaseLabels = [
      'under review',
      'for review',
      'pending',
      'submitted',
      'for evaluation',
      'ssc evaluation',
      'for ssc evaluation',
      'for compliance',
      'returned',
      'recommended',
      'non-continuation',
      'for certificate',
      'draft',
      'document & secretariat review',
      'continuation decision',
      'renewal certificate',
      'renewal submitted',
      'application submitted',
      'requirements needed',
      'grant pending',
    ];

    return candidates.some((label) =>
      preReleaseLabels.some((blocked) => label.includes(blocked))
    );
  })();

  const f2fVoucherItem = (grantReleases || [])
    .filter((r) => {
      if ((r.release_status || '').trim().toLowerCase() === 'cancelled') return false;
      return isSameActiveCycle(r.academic_year, r.academic_term, r.is_current_period);
    })
    .flatMap((r) => (r.components || []).map((c) => ({ release: r, component: c })))
    .find((x) => {
      if (x.component.release_method !== 'Face-to-Face') return false;
      const compStatus = (x.component.component_status || '').trim().toLowerCase();
      if (compStatus === 'cancelled' || compStatus === 'failed') return false;

      const sched = x.component.f2f_schedule;
      const hasExplicitVoucherPayload = Boolean(sched?.qr_claim_payload || sched?.claim_reference);
      if (!hasExplicitVoucherPayload) return false;

      const claimStatus = (sched?.claim_status || '').trim().toLowerCase();
      return (
        claimStatus === 'ready for claim' ||
        claimStatus === 'released' ||
        compStatus === 'released'
      );
    });

  const showScholarPassQrButton =
    !isWithdrawn &&
    !isDisapproved &&
    !isPreReleaseRenewalOrReviewState &&
    Boolean(f2fVoucherItem);

  useEffect(() => {
    if (!showScholarPassQrButton) {
      setActiveVoucher(null);
    }
  }, [showScholarPassQrButton, activeRenewal?.renewal_code, currentPeriodString]);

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
    <SharedAxisZView style={{ backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC' }}>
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
        backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
          colors={['#1E3A8A']}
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
            backgroundColor: isDarkMode ? '#1C2541' : '#FEF2F2',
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
              color: isDarkMode ? '#94A3B8' : '#64748B',
              fontSize: 12,
              marginBottom: 10,
            }}
          >
            {error}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#1E3A8A',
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
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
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
              isDarkMode && { backgroundColor: '#172554' },
            ]}
          >
            <IconSymbol
              name="book.closed.fill"
              size={26}
              color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
            />
          </View>
          <Text style={[styles.emptyTitle, isDarkMode && { color: '#F8FAFC' }]}>
            No Active Scholarship Found
          </Text>
          <Text style={[styles.emptySubtitle, isDarkMode && { color: '#94A3B8' }]}>
            Your scholarship progress, official documents, and grant disbursement
            records will appear here once an application is submitted or approved.
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() =>
              runWithLock(() =>
                router.push('/education/new-applicant/browse-scholarships' as any)
              )
            }
            activeOpacity={0.8}
          >
            <Text style={styles.emptyButtonText}>
              Browse Available Scholarships
            </Text>
            <IconSymbol name="chevron.right" size={13} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : (
        /* ============================================================== */
        /* SCHOLAR PASS + MILESTONE PROGRESS + QUICK-ACTION GRID          */
        /* ============================================================== */
        <View>
          {/* HEADER */}
          <View style={styles.dashboardHeaderBlock}>
            <Text style={[styles.dashboardHeaderTitle, isDarkMode && { color: '#F8FAFC' }]}>
              Scholarship Dashboard
            </Text>
            <Text
              style={[styles.dashboardHeaderSubtitle, isDarkMode && { color: '#94A3B8' }]}
              numberOfLines={1}
            >
              Active grant progress, records, and official certificates.
            </Text>
          </View>

          {/* A. HERO "ACTIVE SCHOLAR PASS" CARD */}
          <View
            style={[
              styles.scholarPassCard,
              isDarkMode && {
                backgroundColor: '#172554',
                borderColor: '#1E3A8A',
              },
            ]}
          >
            {/* Top Row: Eyebrow + Crisp Civic Credential Tag */}
            <View style={styles.scholarPassTopRow}>
              <Text style={styles.scholarPassEyebrow}>OFFICIAL SCHOLAR PASS</Text>
              <View style={styles.scholarPassTag}>
                <Text style={styles.scholarPassTagText} numberOfLines={1}>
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
                <Text style={styles.scholarPassSub} numberOfLines={2}>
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
                  <Ionicons name="qr-code-outline" size={30} color="#1E3A8A" />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: '#1E3A8A',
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
            <View style={styles.scholarPassStrip}>
              <View style={styles.scholarPassStatCol}>
                <Text style={styles.scholarPassStatLabel}>Grant Allocation</Text>
                <Text style={styles.scholarPassStatValue} numberOfLines={1}>
                  {grantAllocationDisplay}
                </Text>
              </View>
              <View style={styles.scholarPassStatDivider} />
              <View style={styles.scholarPassStatCol}>
                <Text style={styles.scholarPassStatLabel}>Current Stage</Text>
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
              isDarkMode && {
                backgroundColor: '#1C2541',
                borderColor: '#3A506B',
              },
            ]}
          >
            <View style={styles.milestoneHeaderRow}>
              <Text
                style={[
                  styles.milestoneTitle,
                  isDarkMode && { color: '#F8FAFC' },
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
                    isDarkMode && { color: '#BFDBFE' },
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
                <IconSymbol name="xmark.circle.fill" size={14} color="#DC2626" />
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
                <IconSymbol name="xmark.circle.fill" size={14} color="#DC2626" />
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
                              isDarkMode && { backgroundColor: '#334155' },
                              prevCompleted && [
                                styles.hStepperHalfLineCompleted,
                                isDarkMode && { backgroundColor: '#1E3A8A' },
                              ],
                              isFirst && styles.hStepperHalfLineHidden,
                            ]}
                          />
                          <View
                            style={[
                              styles.hStepperNode,
                              isDarkMode && !isCompleted && !isCurrent && !isStopped && {
                                backgroundColor: '#0F172A',
                                borderColor: '#475569',
                              },
                              isCompleted && [
                                styles.hStepperNodeCompleted,
                                isDarkMode && { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' },
                              ],
                              isCurrent && [
                                styles.hStepperNodeCurrent,
                                isDarkMode && { backgroundColor: '#1C2541', borderColor: '#BFDBFE' },
                              ],
                              isStopped && [
                                styles.hStepperNodeStopped,
                                isDarkMode && { backgroundColor: '#4C1D24', borderColor: '#F87171' },
                              ],
                            ]}
                          >
                            {isCompleted ? (
                              <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                            ) : isCurrent ? (
                              <View
                                style={[
                                  styles.hStepperNodeCurrentDot,
                                  isDarkMode && { backgroundColor: '#BFDBFE' },
                                ]}
                              />
                            ) : isStopped ? (
                              <Ionicons name="close" size={13} color="#DC2626" />
                            ) : null}
                          </View>
                          <View
                            style={[
                              styles.hStepperHalfLine,
                              isDarkMode && { backgroundColor: '#334155' },
                              isCompleted && [
                                styles.hStepperHalfLineCompleted,
                                isDarkMode && { backgroundColor: '#1E3A8A' },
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
                              isDarkMode && { color: '#F8FAFC' },
                            ],
                            isCurrent && [
                              styles.hStepperLabelCurrent,
                              isDarkMode && { color: '#BFDBFE' },
                            ],
                            !isCompleted && !isCurrent && !isStopped && [
                              styles.hStepperLabelUpcoming,
                              isDarkMode && { color: '#64748B' },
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
                      isDarkMode && {
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeSummaryTitle,
                        isDarkMode && { color: '#F8FAFC' },
                      ]}
                      numberOfLines={1}
                    >
                      {activeStage.title || activeStage.label}
                    </Text>

                    {activeEvaluatorName ? (
                      <Text
                        style={[
                          styles.activeSummaryEvaluator,
                          isDarkMode && { color: '#94A3B8' },
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        Evaluated by {activeEvaluatorName}
                      </Text>
                    ) : null}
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
                        backgroundColor: isDarkMode ? '#172554' : '#EFF6FF',
                        borderColor: isDarkMode ? '#1E3A8A' : '#BFDBFE',
                        gap: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          lineHeight: 18,
                          color: isDarkMode ? '#E2E8F0' : '#1E293B',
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
                            color: isDarkMode ? '#93C5FD' : '#1E3A8A',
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
              isDarkMode && {
                backgroundColor: '#1C2541',
                borderColor: '#3A506B',
              },
            ]}
          >
            <View style={styles.certificatesHeaderRow}>
              <Text
                style={[
                  styles.certificatesTitle,
                  isDarkMode && { color: '#F8FAFC' },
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
                      isDarkMode && { color: '#BFDBFE' },
                    ]}
                  >
                    View All →
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {dashboardCertificates.length === 0 ? (
              <View style={styles.certEmptyRow}>
                <Text style={[styles.certEmptyText, isDarkMode && { color: '#94A3B8' }]}>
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
                        isDarkMode && {
                          backgroundColor: '#0F172A',
                          borderColor: '#334155',
                        },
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
                            isDarkMode && { backgroundColor: '#172554', borderColor: '#1E3A8A' },
                          ]}
                        >
                          <IconSymbol
                            name="doc.text.fill"
                            size={15}
                            color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                          />
                        </View>

                        {isRowLoading ? (
                          <ActivityIndicator
                            size="small"
                            color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                          />
                        ) : (
                          <View style={styles.certRowPdfIndicator}>
                            <Text
                              style={[
                                styles.certRowPdfText,
                                isDarkMode && { color: '#BFDBFE' },
                              ]}
                            >
                              PDF
                            </Text>
                            <IconSymbol
                              name="chevron.right"
                              size={12}
                              color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                            />
                          </View>
                        )}
                      </View>

                      <View style={styles.certGridBody}>
                        <Text
                          style={[
                            styles.certGridTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                          numberOfLines={2}
                        >
                          {cert.title}
                        </Text>
                        <Text
                          style={[
                            styles.certGridMeta,
                            isDarkMode && { color: '#94A3B8' },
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
                isDarkMode && {
                  backgroundColor: '#172554',
                  borderColor: '#1E3A8A',
                },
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
                  isDarkMode && { color: '#BFDBFE' },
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
        visible={activeVoucher !== null}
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


