import { getStatusColors, safeGoBack } from '@/src/utils';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronRight, Eye, FileText, Folder } from 'lucide-react-native';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { usePressLock } from '@/src/hooks/usePressLock';
import { useReducedMotion } from 'react-native-reanimated';
import { RecordDetailBottomSheet } from './components/RecordDetailBottomSheet';
import { WithdrawApplicationModal } from '../new-applicant/components/WithdrawApplicationModal';
import { withdrawCitizenApplication } from './api/scholarshipDashboardApi';
import { RENEWAL_WITHDRAWAL_REASONS, withdrawCitizenRenewal } from '../renewal/api/renewalApi';
import { useScholarshipStore } from '@/src/store';
import { styles } from './styles/ScholarshipHistory.styles';
import { useEducationTheme } from '../styles/common.styles';
import {
  CERT_FILTER_TABS,
  HistoryRecord,
  OfficialCertificateRecord,
  useScholarshipHistory,
} from './useScholarshipHistory';

export type { OfficialCertificateRecord, HistoryRecord };

function formatCompactPeriod(rawPeriod?: string | null): string {
  if (!rawPeriod) return '';
  const cleaned = rawPeriod
    .replace(/\bA\.?Y\.?\s*/gi, '')
    .replace(/\bSemester\b/gi, 'Sem')
    .replace(/(\d{4})\s*-\s*(\d{4})/g, '$1–$2')
    .trim();

  const parts = cleaned
    .split(/\s*[•·—]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 2) {
    const [first, second] = parts;
    if (/^\d{4}–\d{4}$/.test(first)) {
      return `${second} ${first}`;
    }
    return `${first} ${second}`;
  }
  return cleaned;
}

export function ScholarshipHistoryScreen() {
  const { runWithLock } = usePressLock();
  const { isNeutralDark, palette, bg, card, primaryBtn, primaryBtnText, iconTile, badge } =
    useEducationTheme();
  const {
    router,
    isDarkMode,
    insets,
    activeMode,
    setActiveMode,
    isLoading,
    setIsLoading,
    refreshing,
    error,
    isOffline,
    certFilter,
    setCertFilter,
    certificates,
    historyRecords,
    actionLoadingKey,
    viewerModalVisible,
    setViewerModalVisible,
    viewerLocalUri,
    viewerFilename,
    viewerMimeType,
    viewerTitle,
    viewerRefNumber,
    viewerStatus,
    viewerDate,
    loadData,
    onRefresh,
    handleViewCertificate,
    filteredCertificates,
  } = useScholarshipHistory();

  const [segmentedWidth, setSegmentedWidth] = useState(0);
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<HistoryRecord | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<HistoryRecord | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const handleConfirmHistoryWithdrawal = async (recordId: number | string, reason: string) => {
    const target = withdrawTarget;
    const numericId = Number(recordId) || target?.rawId;
    if (!target || !numericId) return;

    const isRenewal = target.recordType === 'Renewal';
    try {
      setIsWithdrawing(true);
      if (isRenewal) {
        await withdrawCitizenRenewal(numericId, reason);
      } else {
        await withdrawCitizenApplication(numericId, reason);
      }
      useScholarshipStore.getState().invalidate();
      void useScholarshipStore.getState().fetchDashboard(true);
      setWithdrawTarget(null);
      Alert.alert(
        isRenewal ? 'Renewal Withdrawn' : 'Application Withdrawn',
        isRenewal
          ? 'Your scholarship renewal has been withdrawn successfully.'
          : 'Your scholarship application has been withdrawn successfully.',
        [{ text: 'OK', onPress: () => void loadData(true) }]
      );
    } catch (err: any) {
      Alert.alert(
        isRenewal ? 'Unable to Withdraw Renewal' : 'Unable to Withdraw Application',
        err?.message ||
          (isRenewal
            ? 'Renewal has already progressed beyond the withdrawal boundary and can no longer be withdrawn.'
            : 'Application has already progressed beyond the withdrawal boundary and can no longer be withdrawn.')
      );
    } finally {
      setIsWithdrawing(false);
    }
  };
  const reducedMotion = useReducedMotion();
  const pillSlideAnim = useRef(
    new Animated.Value(activeMode === 'certificates' ? 1 : 0)
  ).current;
  const contentAnim = useRef(new Animated.Value(1)).current;
  const contentScaleAnim = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    Animated.spring(pillSlideAnim, {
      toValue: activeMode === 'certificates' ? 1 : 0,
      useNativeDriver: true,
      tension: 90,
      friction: 14,
    }).start();

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (reducedMotion) {
      contentAnim.setValue(1);
      contentScaleAnim.setValue(1);
      return;
    }

    contentAnim.setValue(0);
    contentScaleAnim.setValue(0.96);
    Animated.parallel([
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
      Animated.timing(contentScaleAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.bezier(0.2, 0, 0, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeMode, pillSlideAnim, contentAnim, contentScaleAnim, reducedMotion]);

  const tabWidth = segmentedWidth > 6 ? (segmentedWidth - 6) / 2 : 0;
  const pillTranslateX = pillSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  return (
    <SharedAxisZView
      animateOnBack
      style={[styles.safeArea, isDarkMode && bg]}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.accent}
            colors={[palette.accentFill]}
          />
        }
      >
        {/* HEADER SECTION */}
        <SeamlessBackHeader
          label="Back to Dashboard"
          onPress={() => safeGoBack(router, '/education/dashboard')}
          title={activeMode === 'certificates' ? 'Official Certificates' : 'Scholarship History'}
          subtitle={
            activeMode === 'certificates'
              ? 'View and download certificates issued by the Scholarship Office.'
              : 'Review your past academic term records, completed grants, and renewal history.'
          }
          containerStyle={{ marginBottom: 12 }}
        />

        {/* TOP SEGMENTED CONTROL (HISTORY FIRST | CERTIFICATES SECOND) */}
        {isLoading ? (
          <View
            style={{
              height: 40,
              borderRadius: 12,
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#E2E8F0',
              padding: 3,
              flexDirection: 'row',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <Skeleton width="49%" height={34} borderRadius={9} />
            <Skeleton width="49%" height={34} borderRadius={9} />
          </View>
        ) : (
        <View
          style={[
            styles.segmentedBar,
            isDarkMode && card,
          ]}
          onLayout={(e) => setSegmentedWidth(e.nativeEvent.layout.width)}
        >
          {tabWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.segmentedIndicator,
                {
                  width: tabWidth,
                  transform: [{ translateX: pillTranslateX }],
                },
                isDarkMode && { backgroundColor: palette.accentFill },
              ]}
            />
          ) : null}

          {/* TAB 1: SCHOLARSHIP HISTORY */}
          <TouchableOpacity
            style={[
              styles.segmentedTab,
              tabWidth === 0 &&
                activeMode === 'history' && [
                  styles.segmentedTabActive,
                  isDarkMode && { backgroundColor: palette.accentFill },
                ],
            ]}
            onPress={() => setActiveMode('history')}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Scholarship History Tab"
          >
            <Text
              style={[
                styles.segmentedTabText,
                isDarkMode && { color: palette.textMuted },
                activeMode === 'history' && [
                  styles.segmentedTabTextActive,
                  isNeutralDark && { color: palette.accentText },
                ],
              ]}
            >
              History
            </Text>
            {historyRecords.length > 0 && (
              <View
                style={[
                  styles.segmentedTabBadge,
                  activeMode === 'history' && [
                    styles.segmentedTabBadgeActive,
                    isNeutralDark && { backgroundColor: 'rgba(18, 19, 22, 0.14)' },
                  ],
                  isDarkMode &&
                    activeMode !== 'history' &&
                    (isNeutralDark ? badge : { backgroundColor: '#172554' }),
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabBadgeText,
                    activeMode === 'history' && [
                      styles.segmentedTabBadgeTextActive,
                      isNeutralDark && { color: palette.accentText },
                    ],
                    isDarkMode && activeMode !== 'history' && { color: palette.accent },
                  ]}
                >
                  {historyRecords.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* TAB 2: OFFICIAL CERTIFICATES */}
          <TouchableOpacity
            style={[
              styles.segmentedTab,
              tabWidth === 0 &&
                activeMode === 'certificates' && [
                  styles.segmentedTabActive,
                  isDarkMode && { backgroundColor: palette.accentFill },
                ],
            ]}
            onPress={() => setActiveMode('certificates')}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Official Certificates Tab"
          >
            <Text
              style={[
                styles.segmentedTabText,
                isDarkMode && { color: palette.textMuted },
                activeMode === 'certificates' && [
                  styles.segmentedTabTextActive,
                  isNeutralDark && { color: palette.accentText },
                ],
              ]}
            >
              Certificates
            </Text>
            {certificates.length > 0 && (
              <View
                style={[
                  styles.segmentedTabBadge,
                  activeMode === 'certificates' && [
                    styles.segmentedTabBadgeActive,
                    isNeutralDark && { backgroundColor: 'rgba(18, 19, 22, 0.14)' },
                  ],
                  isDarkMode &&
                    activeMode !== 'certificates' &&
                    (isNeutralDark ? badge : { backgroundColor: '#172554' }),
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabBadgeText,
                    activeMode === 'certificates' && [
                      styles.segmentedTabBadgeTextActive,
                      isNeutralDark && { color: palette.accentText },
                    ],
                    isDarkMode && activeMode !== 'certificates' && { color: palette.accent },
                  ]}
                >
                  {certificates.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        )}

        <OfflineNotice
          visible={isOffline && !isLoading && !error}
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
              padding: 14,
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
              Unable to load scholarship records
            </Text>
            <Text
              style={{
                color: isDarkMode ? palette.textSecondary : '#475569',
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
                loadData(true);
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
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 2 }}>
              <Skeleton width={60} height={28} borderRadius={999} />
              <Skeleton width={90} height={28} borderRadius={999} />
              <Skeleton width={76} height={28} borderRadius={999} />
              <Skeleton width={84} height={28} borderRadius={999} />
            </View>

            {[0, 1].map((idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 13,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton width={92} height={20} borderRadius={6} />
                  <Skeleton width={76} height={12} borderRadius={4} />
                </View>

                <Skeleton width="74%" height={17} borderRadius={6} />

                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: isDarkMode ? (isNeutralDark ? palette.divider : '#293548') : '#E2E8F0',
                    paddingTop: 8,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Skeleton width={78} height={12} borderRadius={4} />
                    <Skeleton width={116} height={12} borderRadius={4} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Skeleton width={86} height={12} borderRadius={4} />
                    <Skeleton width={96} height={12} borderRadius={4} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Skeleton width={72} height={12} borderRadius={4} />
                    <Skeleton width={124} height={12} borderRadius={4} />
                  </View>
                </View>

                <Skeleton width="100%" height={36} borderRadius={10} />
              </View>
            ))}
          </View>
        ) : (
          <Animated.View
            style={{
              opacity: contentAnim,
              transform: reducedMotion ? undefined : [{ scale: contentScaleAnim }],
            }}
          >
            {activeMode === 'certificates' ? (
              /* ============================================================== */
              /* MODE 2: OFFICIAL CERTIFICATES DIRECTORY                        */
              /* ============================================================== */
          <>
            {/* FILTER PILLS BAR */}
            <View style={styles.filterSummaryRow}>
              <View style={styles.filterTabsContainer}>
                {CERT_FILTER_TABS.map((tab) => {
                  const isActive = certFilter === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      style={[
                        styles.filterTab,
                        isDarkMode && card,
                        isActive && styles.filterTabActive,
                        isActive && isDarkMode && {
                          backgroundColor: palette.accentFill,
                          borderColor: palette.accentFill,
                        },
                      ]}
                      onPress={() => setCertFilter(tab.key)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Filter by ${tab.label}`}
                    >
                      <Text
                        style={[
                          styles.filterTabText,
                          isDarkMode && { color: palette.textMuted },
                          isActive && [
                            styles.filterTabTextActive,
                            isNeutralDark && { color: palette.accentText },
                          ],
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* CERTIFICATES LIST */}
            {filteredCertificates.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    isDarkMode && iconTile,
                  ]}
                >
                  <FileText
                    size={26}
                    color={palette.accent}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    isDarkMode && { color: palette.text },
                  ]}
                >
                  No Official Certificates Issued Yet
                </Text>
                <Text
                  style={[
                    styles.emptyDesc,
                    isDarkMode && { color: palette.textMuted },
                  ]}
                >
                  {certFilter === 'all'
                    ? 'Official scholarship awards, renewal certifications, and oath-taking documents will appear here once verified and issued by the administration.'
                    : `No ${certFilter.toLowerCase()} certificates found in your directory.`}
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {filteredCertificates.map((cert) => {
                  const statusColors = getStatusColors(cert.status, isDarkMode);
                  const compactPeriod = formatCompactPeriod(cert.period);
                  const certMetaLine = [compactPeriod, cert.date].filter(Boolean).join(' · ');

                  return (
                    <View
                      key={cert.id}
                      style={[
                        styles.compactCertCard,
                        isDarkMode && card,
                      ]}
                    >
                      <View>
                        {/* Row 1: Single-line Title + Compact Status Label */}
                        <View style={styles.compactHistoryTitleRow}>
                          <Text
                            style={[
                              styles.compactHistoryTitle,
                              isDarkMode && { color: palette.text },
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {cert.title}
                          </Text>

                          <Text
                            style={[
                              styles.certStatusText,
                              { color: statusColors.textColor },
                            ]}
                          >
                            {cert.status.toUpperCase()}
                          </Text>
                        </View>

                        {/* Row 2: Normalized Period · Issue Date */}
                        <Text
                          style={[
                            styles.compactHistoryMetaLine,
                            isDarkMode && { color: palette.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {certMetaLine}
                        </Text>
                      </View>

                      {/* Slim Royal Navy Blue Action Button */}
                      <TouchableOpacity
                        style={[
                          styles.certActionBtn,
                          isDarkMode && primaryBtn,
                        ]}
                        onPress={() => runWithLock(() => handleViewCertificate(cert))}
                        activeOpacity={0.8}
                        disabled={actionLoadingKey === cert.id}
                        accessibilityRole="button"
                        accessibilityLabel={`View and download ${cert.title}`}
                      >
                        {actionLoadingKey === cert.id ? (
                          <ActivityIndicator size="small" color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                        ) : (
                          <>
                            <Eye size={14} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                            <Text style={[styles.certActionBtnText, isNeutralDark && primaryBtnText]}>
                              View / Download PDF
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          /* ============================================================== */
          /* MODE 1: SCHOLARSHIP HISTORY DIRECTORY                          */
          /* ============================================================== */
          <>
            {/* HISTORY RECORDS LIST */}
            {historyRecords.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    isDarkMode && iconTile,
                  ]}
                >
                  <Folder
                    size={26}
                    color={palette.accent}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    isDarkMode && { color: palette.text },
                  ]}
                >
                  No History Records Found
                </Text>
                <Text
                  style={[
                    styles.emptyDesc,
                    isDarkMode && { color: palette.textMuted },
                  ]}
                >
                  Your past academic term records, completed disbursements, and renewals will be archived here.
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {historyRecords.map((rec) => {
                  const statusColors = getStatusColors(rec.status, isDarkMode);
                  const compactPeriod = formatCompactPeriod(rec.academicPeriod);
                  const metaLine = [compactPeriod, rec.date].filter(Boolean).join(' · ');

                  return (
                    <TouchableOpacity
                      key={rec.id}
                      style={[
                        styles.compactHistoryCard,
                        isDarkMode && card,
                      ]}
                      onPress={() => runWithLock(() => setSelectedHistoryRecord(rec))}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`View details for ${rec.programTitle}`}
                    >
                      <View style={styles.compactHistoryMainCol}>
                        {/* Row 1: Single-line Title + Compact Status Dot & Label */}
                        <View style={styles.compactHistoryTitleRow}>
                          <Text
                            style={[
                              styles.compactHistoryTitle,
                              isDarkMode && { color: palette.text },
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {rec.programTitle}
                          </Text>

                          <Text
                            style={[
                              styles.certStatusText,
                              { color: statusColors.textColor },
                            ]}
                          >
                            {rec.status.toUpperCase()}
                          </Text>
                        </View>

                        {/* Row 2: Normalized Period · Date */}
                        <Text
                          style={[
                            styles.compactHistoryMetaLine,
                            isDarkMode && { color: palette.textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {metaLine}
                        </Text>
                      </View>

                      <ChevronRight
                        size={16}
                        color={isDarkMode ? palette.textMuted : '#94A3B8'}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* RECORD DETAILS BOTTOM SHEET */}
      <RecordDetailBottomSheet
        visible={selectedHistoryRecord !== null}
        record={selectedHistoryRecord}
        isDarkMode={isDarkMode}
        onClose={() => setSelectedHistoryRecord(null)}
        onWithdrawPress={(rec) => {
          setSelectedHistoryRecord(null);
          setWithdrawTarget(rec);
        }}
      />

      {/* VOLUNTARY WITHDRAWAL MODAL (APPLICATION OR RENEWAL) */}
      <WithdrawApplicationModal
        visible={withdrawTarget !== null}
        onClose={() => setWithdrawTarget(null)}
        onConfirmWithdraw={handleConfirmHistoryWithdrawal}
        applicationTitle={withdrawTarget?.programTitle}
        applicationId={withdrawTarget?.rawId}
        isSubmitting={isWithdrawing}
        isDarkMode={isDarkMode}
        title={withdrawTarget?.recordType === 'Renewal' ? 'Withdraw Renewal?' : 'Withdraw Application?'}
        description={
          withdrawTarget?.recordType === 'Renewal'
            ? 'Are you sure you want to withdraw this renewal? You may resubmit while the renewal period remains open.'
            : 'Are you sure you want to withdraw this application? This action cannot be undone. Once withdrawn, you may apply for any eligible scholarship program.'
        }
        reasons={
          withdrawTarget?.recordType === 'Renewal'
            ? [...RENEWAL_WITHDRAWAL_REASONS]
            : undefined
        }
        keepLabel={withdrawTarget?.recordType === 'Renewal' ? 'Keep Renewal' : 'Keep Application'}
        confirmLabel={withdrawTarget?.recordType === 'Renewal' ? 'Withdraw Renewal' : 'Confirm Withdrawal'}
      />

      {/* IN-APP DOCUMENT VIEWER MODAL */}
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
    </SharedAxisZView>
  );
}

