import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { styles } from './styles/ScholarshipDashboard.styles';
import {
  ScholarshipProgressModal,
  RecordOfficialDocumentsModal,
  DocumentActionFeedbackModal,
} from './modals';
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
    dashboardCertificates,
    handleOpenCertificateOneTap,
  } = useScholarshipDashboardData();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? '#A78BFA' : '#7C3AED'}
          colors={['#7C3AED']}
        />
      }
    >
      {/* BACK NAVIGATION */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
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
            size={16}
            color={isDarkMode ? '#A78BFA' : '#6D28D9'}
          />
        </View>
        <Text style={[styles.backText, isDarkMode && { color: '#A78BFA' }]}>
          Back to Education Hub
        </Text>
      </TouchableOpacity>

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
              backgroundColor: isDarkMode ? '#8B5CF6' : '#6D28D9',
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
        /* NO SCHOLARSHIP FOUND VIEW */
        <View
          style={[
            styles.emptyContainer,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          <View
            style={[
              styles.emptyIconBox,
              isDarkMode && { backgroundColor: '#2E1065' },
            ]}
          >
            <IconSymbol
              name="book.closed.fill"
              size={24}
              color={isDarkMode ? '#A78BFA' : '#6D28D9'}
            />
          </View>
          <Text style={[styles.emptyTitle, isDarkMode && { color: '#F8FAFC' }]}>
            No Active Scholarship Found
          </Text>
          <Text style={[styles.emptySubtitle, isDarkMode && { color: '#CBD5E1' }]}>
            Your scholarship progress, official documents, and grant disbursement
            records will appear here once an application is submitted or approved.
          </Text>
          <TouchableOpacity
            style={[
              styles.emptyButton,
              isDarkMode && { backgroundColor: '#8B5CF6' },
            ]}
            onPress={() =>
              router.push('/education/new-applicant/browse-scholarships' as any)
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
                backgroundColor: '#4C1D95',
                borderColor: '#7C3AED',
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

            {/* Main Program Title & Lavender Subtitle */}
            <Text style={styles.scholarPassTitle} numberOfLines={2}>
              {scholarship?.program_name || 'Academic Scholarship Program'}
            </Text>
            <Text style={styles.scholarPassSub} numberOfLines={2}>
              {[currentPeriodString, scholarship?.category_name].filter(Boolean).join(' • ')}
            </Text>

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
                onPress={() =>
                  router.push({
                    pathname: '/education/dashboard/details',
                    params: {
                      recordType: isRenewalActive ? 'Renewal' : 'Application',
                      recordId: (isRenewalActive && activeRenewal?.renewal_code)
                        ? activeRenewal.renewal_code
                        : (application?.application_code || scholar?.scholar_code || '1'),
                      academicPeriod: currentPeriodString,
                    },
                  } as any)
                }
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="View Full Details"
              >
                <Text
                  style={[
                    styles.milestoneDetailsLinkText,
                    isDarkMode && { color: '#A78BFA' },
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
              <TouchableOpacity
                onPress={() => setProgressModalVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Open full milestone timeline"
              >
                <View style={styles.ledgerList}>
                  {stages.map((stg, idx) => {
                    const isLast = idx === stages.length - 1;
                    const isCompleted = stg.state === 'completed';
                    const isCurrent = stg.state === 'current';
                    const isStopped = stg.state === 'stopped';
                    return (
                      <View key={stg.id} style={styles.ledgerRow}>
                        <View style={styles.ledgerRailCol}>
                          <View
                            style={[
                              styles.ledgerNode,
                              isDarkMode && !isCompleted && !isCurrent && !isStopped && {
                                backgroundColor: '#0F172A',
                                borderColor: '#475569',
                              },
                              isCompleted && [
                                styles.ledgerNodeCompleted,
                                isDarkMode && { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
                              ],
                              isCurrent && [
                                styles.ledgerNodeCurrent,
                                isDarkMode && { backgroundColor: '#1C2541', borderColor: '#A78BFA' },
                              ],
                              isStopped && styles.ledgerNodeStopped,
                            ]}
                          >
                            {isCompleted ? (
                              <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                            ) : isCurrent ? (
                              <View
                                style={[
                                  styles.ledgerNodeCurrentDot,
                                  isDarkMode && { backgroundColor: '#A78BFA' },
                                ]}
                              />
                            ) : isStopped ? (
                              <Ionicons name="close" size={12} color="#DC2626" />
                            ) : null}
                          </View>
                          {!isLast && (
                            <View
                              style={[
                                styles.ledgerRailLine,
                                isDarkMode && !isCompleted && { backgroundColor: '#334155' },
                                isCompleted && [
                                  styles.ledgerRailLineCompleted,
                                  isDarkMode && { backgroundColor: '#8B5CF6' },
                                ],
                              ]}
                            />
                          )}
                        </View>

                        <View
                          style={[
                            styles.ledgerContentRow,
                            isLast && styles.ledgerContentRowLast,
                          ]}
                        >
                          <Text
                            style={[
                              styles.ledgerStepTitle,
                              isDarkMode && isCompleted && { color: '#F8FAFC' },
                              isCurrent && [
                                styles.ledgerStepTitleCurrent,
                                isDarkMode && { color: '#A78BFA' },
                              ],
                              !isCompleted && !isCurrent && !isStopped && [
                                styles.ledgerStepTitleUpcoming,
                                isDarkMode && { color: '#64748B' },
                              ],
                            ]}
                            numberOfLines={1}
                          >
                            {stg.title || stg.label}
                          </Text>

                          {isCompleted ? (
                            <Text
                              style={[
                                styles.ledgerStatusCompleted,
                                isDarkMode && { color: '#94A3B8' },
                              ]}
                            >
                              Completed
                            </Text>
                          ) : isCurrent ? (
                            <View
                              style={[
                                styles.ledgerStatusCurrentPill,
                                isDarkMode && { backgroundColor: '#2E1065', borderColor: '#6D28D9' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.ledgerStatusCurrentText,
                                  isDarkMode && { color: '#A78BFA' },
                                ]}
                              >
                                In Progress
                              </Text>
                            </View>
                          ) : (
                            <Text
                              style={[
                                styles.ledgerStatusUpcoming,
                                isDarkMode && { color: '#64748B' },
                              ]}
                            >
                              Pending
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </TouchableOpacity>
            )}

            {activeEvaluatorName ? (
              <View style={[styles.milestoneFooterRow, isDarkMode && { borderTopColor: '#293548' }]}>
                <Text
                  style={[styles.milestoneFootnote, isDarkMode && { color: '#94A3B8' }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  Evaluated by {activeEvaluatorName}
                </Text>
              </View>
            ) : null}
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
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/education/dashboard/history',
                    params: { view: 'history' },
                  } as any)
                }
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Open Scholarship History"
              >
                <Text
                  style={[
                    styles.certificatesHistoryLink,
                    isDarkMode && { color: '#A78BFA' },
                  ]}
                >
                  Scholarship History →
                </Text>
              </TouchableOpacity>
            </View>

            {dashboardCertificates.length === 0 ? (
              <View style={styles.certEmptyRow}>
                <Text style={[styles.certEmptyText, isDarkMode && { color: '#94A3B8' }]}>
                  Official certificates will appear here once issued by the Scholarship Office.
                </Text>
              </View>
            ) : (
              <>
                {dashboardCertificates.slice(0, 3).map((cert, index, arr) => {
                  const isLast = index === arr.length - 1;
                  const isRowLoading = actionLoadingKey === cert.id;
                  return (
                    <TouchableOpacity
                      key={cert.id}
                      style={[
                        styles.certRow,
                        isDarkMode && { borderBottomColor: '#293548' },
                        isLast && styles.certRowLast,
                      ]}
                      onPress={() => handleOpenCertificateOneTap(cert)}
                      activeOpacity={0.75}
                      disabled={isRowLoading}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${cert.title} PDF`}
                    >
                      <View
                        style={[
                          styles.certRowIconBox,
                          isDarkMode && { backgroundColor: '#2E1065', borderColor: '#5B21B6' },
                        ]}
                      >
                        <IconSymbol
                          name="doc.text.fill"
                          size={15}
                          color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                        />
                      </View>
                      <View style={styles.certRowTextCol}>
                        <Text
                          style={[
                            styles.certRowTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                          numberOfLines={1}
                        >
                          {cert.title}
                        </Text>
                        <Text
                          style={[
                            styles.certRowSub,
                            isDarkMode && { color: '#94A3B8' },
                          ]}
                          numberOfLines={1}
                        >
                          {cert.documentNumber} • {cert.status}
                        </Text>
                      </View>
                      {isRowLoading ? (
                        <ActivityIndicator
                          size="small"
                          color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                        />
                      ) : (
                        <View style={styles.certRowPdfIndicator}>
                          <Text
                            style={[
                              styles.certRowPdfText,
                              isDarkMode && { color: '#A78BFA' },
                            ]}
                          >
                            PDF
                          </Text>
                          <IconSymbol
                            name="chevron.right"
                            size={13}
                            color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}

                {dashboardCertificates.length > 3 ? (
                  <TouchableOpacity
                    style={[
                      styles.certViewAllBtn,
                      isDarkMode && { borderTopColor: '#293548' },
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: '/education/dashboard/history',
                        params: { view: 'certificates' },
                      } as any)
                    }
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.certViewAllText,
                        isDarkMode && { color: '#A78BFA' },
                      ]}
                    >
                      View All →
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </>
            )}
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
    </ScrollView>
  );
}


