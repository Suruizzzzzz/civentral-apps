import { getStatusColors, safeGoBack } from '@/src/utils';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { styles } from './styles/ScholarshipHistory.styles';
import {
  CERT_FILTER_TABS,
  HISTORY_FILTER_TABS,
  HistoryRecord,
  OfficialCertificateRecord,
  useScholarshipHistory,
} from './useScholarshipHistory';

export type { OfficialCertificateRecord, HistoryRecord };

export function ScholarshipHistoryScreen() {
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
    historyFilter,
    setHistoryFilter,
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
    filteredHistory,
  } = useScholarshipHistory();

  const [segmentedWidth, setSegmentedWidth] = useState(0);
  const pillSlideAnim = useRef(
    new Animated.Value(activeMode === 'certificates' ? 1 : 0)
  ).current;
  const contentAnim = useRef(new Animated.Value(1)).current;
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

    contentAnim.setValue(0);
    Animated.timing(contentAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeMode, pillSlideAnim, contentAnim]);

  const tabWidth = segmentedWidth > 6 ? (segmentedWidth - 6) / 2 : 0;
  const pillTranslateX = pillSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });
  const contentTranslateY = contentAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <View style={[styles.safeArea, isDarkMode && { backgroundColor: '#0B132B' }]}>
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
            tintColor={isDarkMode ? '#A78BFA' : '#7C3AED'}
            colors={['#7C3AED']}
          />
        }
      >
        {/* HEADER SECTION */}
        <View style={styles.headerWrapper}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => safeGoBack(router, '/education/dashboard')}
            activeOpacity={0.7}
          >
            <IconSymbol
              name="chevron.left"
              size={15}
              color={isDarkMode ? '#A78BFA' : '#6D28D9'}
            />
            <Text style={[styles.backBtnText, isDarkMode && { color: '#A78BFA' }]}>
              Back to Dashboard
            </Text>
          </TouchableOpacity>

          <View style={styles.headerTitleRow}>
            <Text style={[styles.headerTitle, isDarkMode && { color: '#F8FAFC' }]}>
              {activeMode === 'certificates' ? 'Official Certificates' : 'Scholarship History'}
            </Text>
          </View>

          <Text style={[styles.headerSubtitle, isDarkMode && { color: '#94A3B8' }]}>
            {activeMode === 'certificates'
              ? 'View and download certificates issued by the Scholarship Office.'
              : 'Review your past academic term records, completed grants, and renewal history.'}
          </Text>
        </View>

        {/* TOP SEGMENTED CONTROL (HISTORY FIRST | CERTIFICATES SECOND) */}
        {isLoading ? (
          <View
            style={{
              height: 44,
              borderRadius: 12,
              backgroundColor: isDarkMode ? '#1C2541' : '#E2E8F0',
              padding: 4,
              flexDirection: 'row',
              gap: 6,
              marginBottom: 14,
            }}
          >
            <Skeleton width="49%" height={36} borderRadius={9} />
            <Skeleton width="49%" height={36} borderRadius={9} />
          </View>
        ) : (
        <View
          style={[
            styles.segmentedBar,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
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
                isDarkMode && { backgroundColor: '#8B5CF6' },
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
                  isDarkMode && { backgroundColor: '#8B5CF6' },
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
                isDarkMode && { color: '#94A3B8' },
                activeMode === 'history' && styles.segmentedTabTextActive,
              ]}
            >
              History
            </Text>
            {historyRecords.length > 0 && (
              <View
                style={[
                  styles.segmentedTabBadge,
                  activeMode === 'history' && styles.segmentedTabBadgeActive,
                  isDarkMode && activeMode !== 'history' && { backgroundColor: '#2E1065' },
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabBadgeText,
                    activeMode === 'history' && styles.segmentedTabBadgeTextActive,
                    isDarkMode && activeMode !== 'history' && { color: '#A78BFA' },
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
                  isDarkMode && { backgroundColor: '#8B5CF6' },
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
                isDarkMode && { color: '#94A3B8' },
                activeMode === 'certificates' && styles.segmentedTabTextActive,
              ]}
            >
              Certificates
            </Text>
            {certificates.length > 0 && (
              <View
                style={[
                  styles.segmentedTabBadge,
                  activeMode === 'certificates' && styles.segmentedTabBadgeActive,
                  isDarkMode && activeMode !== 'certificates' && { backgroundColor: '#2E1065' },
                ]}
              >
                <Text
                  style={[
                    styles.segmentedTabBadgeText,
                    activeMode === 'certificates' && styles.segmentedTabBadgeTextActive,
                    isDarkMode && activeMode !== 'certificates' && { color: '#A78BFA' },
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
              Unable to load scholarship records
            </Text>
            <Text
              style={{
                color: isDarkMode ? '#CBD5E1' : '#475569',
                fontSize: 12,
                marginBottom: 10,
              }}
            >
              {error}
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: isDarkMode ? '#8B5CF6' : '#7C3AED',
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
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* LOADING SKELETON */}
        {isLoading ? (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
              <Skeleton width={60} height={30} borderRadius={999} />
              <Skeleton width={90} height={30} borderRadius={999} />
              <Skeleton width={76} height={30} borderRadius={999} />
              <Skeleton width={84} height={30} borderRadius={999} />
            </View>

            {[0, 1].map((idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
                  borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 16,
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton width={92} height={12} borderRadius={5} />
                  <Skeleton width={96} height={22} borderRadius={6} />
                </View>

                <Skeleton width="74%" height={18} borderRadius={6} />

                <View
                  style={{
                    backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                    borderRadius: 10,
                    padding: 12,
                    gap: 10,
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

                <Skeleton width="100%" height={40} borderRadius={10} />
              </View>
            ))}
          </View>
        ) : (
          <Animated.View
            style={{
              opacity: contentAnim,
              transform: [{ translateY: contentTranslateY }],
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
                        isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
                        isActive && styles.filterTabActive,
                        isActive && isDarkMode && { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
                      ]}
                      onPress={() => setCertFilter(tab.key)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Filter by ${tab.label}`}
                    >
                      <Text
                        style={[
                          styles.filterTabText,
                          isDarkMode && { color: '#94A3B8' },
                          isActive && styles.filterTabTextActive,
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
                    isDarkMode && { backgroundColor: '#2E1065' },
                  ]}
                >
                  <IconSymbol
                    name="doc.text"
                    size={26}
                    color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    isDarkMode && { color: '#F8FAFC' },
                  ]}
                >
                  No Official Certificates Issued Yet
                </Text>
                <Text
                  style={[
                    styles.emptyDesc,
                    isDarkMode && { color: '#94A3B8' },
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

                  return (
                    <View
                      key={cert.id}
                      style={[
                        styles.historyCard,
                        isDarkMode && {
                          backgroundColor: '#1C2541',
                          borderColor: '#3A506B',
                        },
                      ]}
                    >
                      {/* Top Row: Category Badge + Status Indicator */}
                      <View style={styles.cardTopRow}>
                        <View
                          style={[
                            styles.categoryBadgePill,
                            isDarkMode && { backgroundColor: '#2E1065', borderColor: '#5B21B6' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryEyebrow,
                              isDarkMode && { color: '#A78BFA' },
                            ]}
                          >
                            {cert.typeLabel.toUpperCase()}
                          </Text>
                        </View>

                        <View style={styles.statusIndicatorRow}>
                          <View
                            style={[
                              styles.certStatusDot,
                              { backgroundColor: statusColors.dotColor || '#16A34A' },
                            ]}
                          />
                          <Text
                            style={[
                              styles.certStatusText,
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {cert.status.toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      {/* Certificate Title */}
                      <Text
                        style={[
                          styles.cardTitle,
                          isDarkMode && { color: '#F8FAFC' },
                        ]}
                      >
                        {cert.title}
                      </Text>

                      {/* Compact 3-Row Spec Table */}
                      <View
                        style={[
                          styles.cardMetaBox,
                          isDarkMode && {
                            backgroundColor: '#0F172A',
                            borderColor: '#293548',
                          },
                        ]}
                      >
                        <View style={styles.cardMetaRow}>
                          <Text
                            style={[
                              styles.cardMetaLabel,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            Certificate No.
                          </Text>
                          <Text
                            style={[
                              styles.cardMetaValue,
                              styles.cardMetaValueMono,
                              { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {cert.documentNumber}
                          </Text>
                        </View>

                        <View style={styles.cardMetaRow}>
                          <Text
                            style={[
                              styles.cardMetaLabel,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            Academic Period
                          </Text>
                          <Text
                            style={[
                              styles.cardMetaValue,
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {cert.period}
                          </Text>
                        </View>

                        <View style={styles.cardMetaRow}>
                          <Text
                            style={[
                              styles.cardMetaLabel,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            Issue Date
                          </Text>
                          <Text
                            style={[
                              styles.cardMetaValue,
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {cert.date}
                          </Text>
                        </View>
                      </View>

                      {/* Rectangular Theme Action Button */}
                      <TouchableOpacity
                        style={[
                          styles.certActionBtn,
                          isDarkMode && { backgroundColor: '#8B5CF6' },
                        ]}
                        onPress={() => handleViewCertificate(cert)}
                        activeOpacity={0.8}
                        disabled={actionLoadingKey === cert.id}
                        accessibilityRole="button"
                        accessibilityLabel={`View and download ${cert.title}`}
                      >
                        {actionLoadingKey === cert.id ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <IconSymbol name="eye.fill" size={14} color="#FFFFFF" />
                            <Text style={styles.certActionBtnText}>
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
            {/* FILTER PILLS BAR */}
            <View style={styles.filterSummaryRow}>
              <View style={styles.filterTabsContainer}>
                {HISTORY_FILTER_TABS.map((tab) => {
                  const isActive = historyFilter === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      style={[
                        styles.filterTab,
                        isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
                        isActive && styles.filterTabActive,
                        isActive && isDarkMode && { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
                      ]}
                      onPress={() => setHistoryFilter(tab.key)}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`Filter by ${tab.label}`}
                    >
                      <Text
                        style={[
                          styles.filterTabText,
                          isDarkMode && { color: '#94A3B8' },
                          isActive && styles.filterTabTextActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* HISTORY RECORDS LIST */}
            {filteredHistory.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    isDarkMode && { backgroundColor: '#2E1065' },
                  ]}
                >
                  <IconSymbol
                    name="folder"
                    size={26}
                    color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    isDarkMode && { color: '#F8FAFC' },
                  ]}
                >
                  No History Records Found
                </Text>
                <Text
                  style={[
                    styles.emptyDesc,
                    isDarkMode && { color: '#94A3B8' },
                  ]}
                >
                  {historyFilter === 'all'
                    ? 'Your past academic term records, completed disbursements, and renewals will be archived here.'
                    : `No ${historyFilter.toLowerCase()} records found in your archive.`}
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {filteredHistory.map((rec) => {
                  const statusColors = getStatusColors(rec.status, isDarkMode);

                  return (
                    <View
                      key={rec.id}
                      style={[
                        styles.historyCard,
                        isDarkMode && {
                          backgroundColor: '#1C2541',
                          borderColor: '#3A506B',
                        },
                      ]}
                    >
                      {/* Top Row: Category Badge + Status Indicator */}
                      <View style={styles.cardTopRow}>
                        <View
                          style={[
                            styles.categoryBadgePill,
                            isDarkMode && { backgroundColor: '#2E1065', borderColor: '#5B21B6' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryEyebrow,
                              isDarkMode && { color: '#A78BFA' },
                            ]}
                          >
                            {rec.recordType.toUpperCase()}
                          </Text>
                        </View>

                        <View style={styles.statusIndicatorRow}>
                          <View
                            style={[
                              styles.certStatusDot,
                              { backgroundColor: statusColors.dotColor || '#6D28D9' },
                            ]}
                          />
                          <Text
                            style={[
                              styles.certStatusText,
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {rec.status.toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      {/* Title */}
                      <Text
                        style={[
                          styles.cardTitle,
                          isDarkMode && { color: '#F8FAFC' },
                        ]}
                      >
                        {rec.programTitle}
                      </Text>

                      {/* Compact 3-Row Spec Table */}
                      <View
                        style={[
                          styles.cardMetaBox,
                          isDarkMode && {
                            backgroundColor: '#0F172A',
                            borderColor: '#293548',
                          },
                        ]}
                      >
                        {rec.referenceCode ? (
                          <View style={styles.cardMetaRow}>
                            <Text
                              style={[
                                styles.cardMetaLabel,
                                isDarkMode && { color: '#94A3B8' },
                              ]}
                            >
                              Reference No.
                            </Text>
                            <Text
                              style={[
                                styles.cardMetaValue,
                                styles.cardMetaValueMono,
                                { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
                                isDarkMode && { color: '#F8FAFC' },
                              ]}
                            >
                              {rec.referenceCode}
                            </Text>
                          </View>
                        ) : null}

                        <View style={styles.cardMetaRow}>
                          <Text
                            style={[
                              styles.cardMetaLabel,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            Academic Period
                          </Text>
                          <Text
                            style={[
                              styles.cardMetaValue,
                              isDarkMode && { color: '#F8FAFC' },
                            ]}
                          >
                            {rec.academicPeriod}
                          </Text>
                        </View>

                        {rec.date ? (
                          <View style={styles.cardMetaRow}>
                            <Text
                              style={[
                                styles.cardMetaLabel,
                                isDarkMode && { color: '#94A3B8' },
                              ]}
                            >
                              Date
                            </Text>
                            <Text
                              style={[
                                styles.cardMetaValue,
                                isDarkMode && { color: '#F8FAFC' },
                              ]}
                            >
                              {rec.date}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {/* Hairline Divider + Right-Aligned View Details Link */}
                      <View style={[styles.historyFooterDivider, isDarkMode && { backgroundColor: '#293548' }]} />
                      <TouchableOpacity
                        style={styles.historyDetailsLink}
                        onPress={() =>
                          router.push({
                            pathname: '/education/dashboard/details',
                            params: {
                              recordType: rec.recordType,
                              recordId: rec.referenceCode || rec.id,
                              academicPeriod: rec.academicPeriod,
                            },
                          } as any)
                        }
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel={`View details for ${rec.academicPeriod} ${rec.recordType}`}
                      >
                        <Text style={[styles.historyDetailsLinkText, isDarkMode && { color: '#A78BFA' }]}>
                          View Details →
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            )}
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>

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
    </View>
  );
}

