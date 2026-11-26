import { formatDateNullable as formatDate, getStatusColors } from '@/src/utils';
import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { useTheme } from '@/src/context/ThemeContext';
import { useScholarshipStore } from '@/src/store';
import {
  CitizenOfficialDocumentItem,
  CitizenOfficialDocumentsData,
  downloadOrViewCitizenInitialCertificate,
  downloadOrViewCitizenRenewalCertificate,
  downloadOrViewCitizenUndertaking,
  fetchCitizenOfficialDocuments,
} from './api/citizenDocumentApi';
import {
  CitizenDashboardData,
  fetchCitizenTrackedItems,
  TrackedItem,
} from './api/scholarshipDashboardApi';
import { CitizenGrantReleaseItem, fetchCitizenGrantReleases } from '../grant/api/grantReleaseApi';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { styles } from './styles/ScholarshipHistory.styles';

export interface OfficialCertificateRecord {
  id: string;
  rawId: number;
  type: 'SCHOLARSHIP_CERTIFICATE' | 'RENEWAL_CERTIFICATE' | 'SWORN_UNDERTAKING';
  typeLabel: 'Scholarship Certificate' | 'Renewal Certificate' | 'Oath-Taking Certificate';
  filterCategory: 'Scholarship' | 'Oath-Taking' | 'Renewal';
  title: string;
  documentNumber: string;
  status: string;
  date: string;
  period: string;
  originalFilename: string;
  mimeType: string;
  applicationId?: number;
  renewalId?: number;
}

export interface HistoryRecord {
  id: string;
  rawId?: number;
  academicPeriod: string;
  isCurrent: boolean;
  recordType: 'Application' | 'Renewal' | 'Grant';
  status: string;
  date: string | null;
  referenceCode: string | null;
  programTitle: string;
  categorySubtitle: string;
  timestamp: number;
}

type ModeType = 'certificates' | 'history';
type CertFilterCategory = 'all' | 'Scholarship' | 'Oath-Taking' | 'Renewal';
type HistoryFilterCategory = 'all' | 'Application' | 'Grant' | 'Renewal';

const CERT_FILTER_TABS: Array<{ key: CertFilterCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'Scholarship', label: 'Scholarship' },
  { key: 'Oath-Taking', label: 'Oath-Taking' },
  { key: 'Renewal', label: 'Renewal' },
];

const HISTORY_FILTER_TABS: Array<{ key: HistoryFilterCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'Application', label: 'Applications' },
  { key: 'Grant', label: 'Grants' },
  { key: 'Renewal', label: 'Renewals' },
];

export function ScholarshipHistoryScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ view?: string }>();

  // Active top-level mode (History first/default unless ?view=certificates)
  const initialMode: ModeType = params.view === 'certificates' ? 'certificates' : 'history';
  const [activeMode, setActiveMode] = useState<ModeType>(initialMode);

  // Sync mode if route param changes
  useEffect(() => {
    if (params.view === 'certificates') {
      setActiveMode('certificates');
    } else {
      setActiveMode('history');
    }
  }, [params.view]);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  // Sub-filter states
  const [certFilter, setCertFilter] = useState<CertFilterCategory>('all');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilterCategory>('all');

  // Datasets
  const [certificates, setCertificates] = useState<OfficialCertificateRecord[]>([]);
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);

  // Zustand scholarship dashboard data for fallback scholar info
  const { dashboardData: storeDashboardData, fetchDashboard } = useScholarshipStore();
  const [dashboardData, setDashboardData] = useState<CitizenDashboardData | null>(storeDashboardData);

  // Document Viewer Modal State
  const [viewerModalVisible, setViewerModalVisible] = useState(false);
  const [viewerLocalUri, setViewerLocalUri] = useState<string | null>(null);
  const [viewerFilename, setViewerFilename] = useState('');
  const [viewerMimeType, setViewerMimeType] = useState('application/pdf');
  const [viewerTitle, setViewerTitle] = useState('');
  const [viewerRefNumber, setViewerRefNumber] = useState('');
  const [viewerStatus, setViewerStatus] = useState('');
  const [viewerDate, setViewerDate] = useState('');

  /**
   * Maps live API response to filtered admin-issued certificates strictly.
   */
  const mapOfficialDocsToCertificates = useCallback(
    (docsData: CitizenOfficialDocumentsData, dashData: any): OfficialCertificateRecord[] => {
      const list: OfficialCertificateRecord[] = [];
      const initialDocs = docsData?.initial_documents || [];
      const renewalDocs = docsData?.renewal_documents || [];

      const defaultPeriod = dashData?.academic_period
        ? `AY ${dashData.academic_period.academic_year || ''} • ${dashData.academic_period.term || ''}`
        : 'AY 2026–2027';

      // 1. Initial documents: Scholarship Certificate & Sworn Undertaking
      for (const doc of initialDocs) {
        if (doc.type === 'SCHOLARSHIP_CERTIFICATE') {
          list.push({
            id: `init-cert-${doc.id}`,
            rawId: doc.id,
            type: 'SCHOLARSHIP_CERTIFICATE',
            typeLabel: 'Scholarship Certificate',
            filterCategory: 'Scholarship',
            title: doc.title || 'Scholarship Certificate of Award',
            documentNumber: doc.document_number || `CERT-${doc.id}`,
            status: doc.status || 'Issued',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            period: doc.period || defaultPeriod,
            originalFilename: doc.original_filename || `Scholarship_Certificate_${doc.id}.pdf`,
            mimeType: doc.mime_type || 'application/pdf',
            applicationId: doc.id,
          });
        } else if (doc.type === 'SWORN_UNDERTAKING') {
          list.push({
            id: `init-undertaking-${doc.id}`,
            rawId: doc.id,
            type: 'SWORN_UNDERTAKING',
            typeLabel: 'Oath-Taking Certificate',
            filterCategory: 'Oath-Taking',
            title: doc.title || 'Oath-Taking Certificate & Sworn Undertaking',
            documentNumber: doc.document_number || `UND-${doc.id}`,
            status: doc.status || 'Signed',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            period: doc.period || defaultPeriod,
            originalFilename: doc.original_filename || `Oath_Taking_Certificate_${doc.id}.pdf`,
            mimeType: doc.mime_type || 'application/pdf',
            applicationId: doc.id,
          });
        }
      }

      // 2. Renewal documents: Renewal Certificate
      for (const doc of renewalDocs) {
        if (doc.type === 'RENEWAL_CERTIFICATE') {
          list.push({
            id: `renewal-cert-${doc.id}`,
            rawId: doc.id,
            type: 'RENEWAL_CERTIFICATE',
            typeLabel: 'Renewal Certificate',
            filterCategory: 'Renewal',
            title: doc.title || 'Certificate of Renewal Eligibility',
            documentNumber: doc.document_number || `REN-CERT-${doc.id}`,
            status: doc.status || 'Issued',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            period: doc.period || defaultPeriod,
            originalFilename: doc.original_filename || `Renewal_Certificate_${doc.id}.pdf`,
            mimeType: doc.mime_type || 'application/pdf',
            renewalId: doc.id,
          });
        }
      }

      // 3. Fallback: If scholar has an admitted scholarship record but no initial docs array yet
      if (list.length === 0 && dashData?.scholar && dashData.scholar.scholar_status === 'Approved') {
        const scholarCode = dashData.scholar.scholar_code || 'SCH-001';
        const appId = dashData?.application?.application_id || 1;
        list.push({
          id: `fallback-cert-${appId}`,
          rawId: appId,
          type: 'SCHOLARSHIP_CERTIFICATE',
          typeLabel: 'Scholarship Certificate',
          filterCategory: 'Scholarship',
          title: 'Scholarship Certificate of Award',
          documentNumber: `CERT-${scholarCode}`,
          status: 'Issued',
          date: dashData.scholar.admitted_at ? formatDate(dashData.scholar.admitted_at) || 'Issued' : 'Issued',
          period: defaultPeriod,
          originalFilename: `Certificate_${scholarCode}.pdf`,
          mimeType: 'application/pdf',
          applicationId: appId,
        });
      }

      return list;
    },
    []
  );

  /**
   * Maps live tracked items, grant releases, and active records to clean historical directory records.
   */
  const mapHistoryRecords = useCallback(
    (tracked: TrackedItem[], releases: CitizenGrantReleaseItem[], dashData: any): HistoryRecord[] => {
      const list: HistoryRecord[] = [];
      const seenCodes = new Set<string>();
      const seenGrantPeriods = new Set<string>();

      const curPeriod = dashData?.academic_period
        ? `AY ${dashData.academic_period.academic_year || ''} • ${dashData.academic_period.term || ''}`
        : 'AY 2026–2027';

      // 1. Map tracked items
      for (const item of tracked) {
        const code = item.code || item.details?.application_code || item.details?.renewal_code || item.id;
        let recordType: 'Application' | 'Renewal' | 'Grant' = 'Application';
        if (item.type === 'Scholarship Renewal') recordType = 'Renewal';
        else if (item.type === 'Scholarship Grant') recordType = 'Grant';

        const itemPeriod = item.details?.academic_period || curPeriod;

        if (recordType === 'Grant') {
          if (seenGrantPeriods.has(itemPeriod)) continue;
          seenGrantPeriods.add(itemPeriod);
        }

        if (code && seenCodes.has(code)) continue;
        if (code) seenCodes.add(code);

        const rawTime = new Date(item.updatedAt || item.createdAt).getTime();

        let programTitle = dashData?.scholarship?.program_name || 'Academic Scholarship Program';
        let categorySubtitle = dashData?.scholarship?.category_name || 'Educational Assistance';
        if (recordType === 'Grant') {
          programTitle = 'Scholarship Financial Assistance & Grant';
          categorySubtitle = 'Grant Disbursement Release';
        } else if (recordType === 'Renewal') {
          programTitle = dashData?.scholarship?.program_name || 'Scholarship Renewal Application';
          categorySubtitle = 'Continuation & Eligibility Renewal';
        }

        const rawStatus = item.displayStatus || item.status || 'Completed';
        let recordStatus = rawStatus;
        if (rawStatus.trim().toLowerCase() === 'rejected' || rawStatus.trim().toLowerCase() === 'disapproved') {
          recordStatus = 'Disapproved';
        }

        list.push({
          id: `tracked-${item.id}`,
          rawId: item.raw_id,
          academicPeriod: itemPeriod,
          isCurrent: Boolean((item.details as any)?.is_current),
          recordType,
          status: recordStatus,
          date: formatDate(item.updatedAt || item.createdAt),
          referenceCode: code || null,
          programTitle,
          categorySubtitle,
          timestamp: isNaN(rawTime) ? 0 : rawTime,
        });
      }

      // 2. Map grant releases
      for (const rel of releases) {
        const rawRelPeriod = rel.academic_term
          ? `${rel.academic_year ? `AY ${rel.academic_year} • ` : ''}${rel.academic_term}`
          : rel.academic_year ? `AY ${rel.academic_year}` : curPeriod;

        if (seenGrantPeriods.has(rawRelPeriod)) continue;
        seenGrantPeriods.add(rawRelPeriod);

        const relCode = rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : `GRA-${list.length + 1}`);
        if (seenCodes.has(relCode)) continue;
        seenCodes.add(relCode);

        const releasedDate = rel.components?.[0]?.released_at || null;
        const relTime = releasedDate ? new Date(releasedDate).getTime() : 0;

        list.push({
          id: `grant-rel-${rel.release_code || rel.grant_release_id || list.length + 1}`,
          rawId: rel.grant_release_id,
          academicPeriod: rawRelPeriod,
          isCurrent: false,
          recordType: 'Grant',
          status: rel.release_status || 'Approved for Payroll',
          date: releasedDate ? formatDate(releasedDate) : null,
          referenceCode: rel.release_code || null,
          programTitle: rel.program_name || 'Scholarship Financial Assistance & Grant',
          categorySubtitle: rel.authorized_amount ? `Authorized Amount: ₱${rel.authorized_amount.toLocaleString()}` : 'Grant Disbursement Release',
          timestamp: isNaN(relTime) ? 0 : relTime,
        });
      }

      // 3. Fallback: If scholar has active admission record
      if (dashData?.scholar && !seenCodes.has(dashData.scholar.scholar_code)) {
        list.unshift({
          id: `scholar-${dashData.scholar.scholar_id}`,
          rawId: dashData?.application?.application_id || dashData.scholar.scholar_id,
          academicPeriod: curPeriod,
          isCurrent: true,
          recordType: 'Application',
          status: dashData.scholar.scholar_status || dashData?.application?.application_status || 'Approved',
          date: dashData.scholar.admitted_at ? formatDate(dashData.scholar.admitted_at) : null,
          referenceCode: dashData.scholar.scholar_code || dashData?.application?.application_code || null,
          programTitle: dashData?.scholarship?.program_name || 'Academic Scholarship Program',
          categorySubtitle: dashData?.scholarship?.category_name || 'Educational Assistance',
          timestamp: Date.now(),
        });
      }

      // Sort by newest timestamp
      return list.sort((a, b) => b.timestamp - a.timestamp);
    },
    []
  );

  /**
   * Load data with offline fallback and cache restoration for both datasets.
   */
  const loadData = useCallback(
    async (force = false) => {
      try {
        setError(null);

        // Pre-load cached data immediately for instant render
        if (!force) {
          const [cachedCerts, cachedHistory] = await Promise.all([
            getCachedData<OfficialCertificateRecord[]>(CACHE_KEYS.OFFICIAL_CERTIFICATES),
            getCachedData<HistoryRecord[]>(CACHE_KEYS.SCHOLARSHIP_HISTORY),
          ]);
          if (cachedCerts?.data && cachedCerts.data.length > 0) {
            setCertificates(cachedCerts.data);
          }
          if (cachedHistory?.data && cachedHistory.data.length > 0) {
            setHistoryRecords(cachedHistory.data);
          }
          if (cachedCerts?.data || cachedHistory?.data) {
            setIsLoading(false);
          }
        }

        const [docsRes, dashRes, trackedRes, releasesRes] = await Promise.all([
          fetchCitizenOfficialDocuments().catch((err) => {
            console.warn('[ScholarshipHistory] fetchCitizenOfficialDocuments failed:', err);
            return null;
          }),
          fetchDashboard(force).catch(() => null),
          fetchCitizenTrackedItems().catch(() => [] as TrackedItem[]),
          fetchCitizenGrantReleases().catch(() => [] as CitizenGrantReleaseItem[]),
        ]);

        const effectiveDashboard = dashRes || storeDashboardData;
        if (effectiveDashboard) {
          setDashboardData(effectiveDashboard);
        }

        // Process certificates
        if (docsRes) {
          const mappedCerts = mapOfficialDocsToCertificates(docsRes, effectiveDashboard);
          setCertificates(mappedCerts);
          setCachedData(CACHE_KEYS.OFFICIAL_CERTIFICATES, mappedCerts);
        }

        // Process history records
        const mappedHistory = mapHistoryRecords(trackedRes, releasesRes, effectiveDashboard);
        if (mappedHistory.length > 0) {
          setHistoryRecords(mappedHistory);
          setCachedData(CACHE_KEYS.SCHOLARSHIP_HISTORY, mappedHistory);
        }
        setIsOffline(!docsRes && !dashRes && (Boolean(mappedHistory.length > 0) || Boolean(storeDashboardData)));
      } catch (err: any) {
        console.error('[ScholarshipHistory] loadData error:', err);
        const [cachedCerts, cachedHistory] = await Promise.all([
          getCachedData<OfficialCertificateRecord[]>(CACHE_KEYS.OFFICIAL_CERTIFICATES),
          getCachedData<HistoryRecord[]>(CACHE_KEYS.SCHOLARSHIP_HISTORY),
        ]);
        if (cachedCerts?.data) setCertificates(cachedCerts.data);
        if (cachedHistory?.data) setHistoryRecords(cachedHistory.data);
        if (cachedCerts?.data || cachedHistory?.data) {
          setIsOffline(true);
        } else {
          setError(err?.message || 'Unable to load scholarship records. Please check your connection.');
        }
      } finally {
        setIsLoading(false);
        setRefreshing(false);
      }
    },
    [fetchDashboard, mapHistoryRecords, mapOfficialDocsToCertificates, storeDashboardData]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData(true);
  }, [loadData]);

  /**
   * Triggers download/viewing of official PDF certificate.
   */
  const handleViewCertificate = async (cert: OfficialCertificateRecord) => {
    setActionLoadingKey(cert.id);
    try {
      let result;
      const appId = cert.applicationId || 1;
      const renId = cert.renewalId || 1;
      const docNum = cert.documentNumber;

      if (cert.type === 'SCHOLARSHIP_CERTIFICATE') {
        result = await downloadOrViewCitizenInitialCertificate(appId, docNum, 'view');
      } else if (cert.type === 'RENEWAL_CERTIFICATE') {
        result = await downloadOrViewCitizenRenewalCertificate(renId, docNum, 'view');
      } else if (cert.type === 'SWORN_UNDERTAKING') {
        result = await downloadOrViewCitizenUndertaking(appId, docNum, 'view');
      }

      if (result?.localUri) {
        setViewerLocalUri(result.localUri);
        setViewerFilename(result.filename);
        setViewerMimeType(result.mimeType || 'application/pdf');
        setViewerTitle(cert.title);
        setViewerRefNumber(cert.documentNumber);
        setViewerStatus(cert.status);
        setViewerDate(cert.date);
        setViewerModalVisible(true);
      } else {
        Alert.alert('Notice', 'Unable to load certificate preview. Please try again.');
      }
    } catch (err: any) {
      console.error('[handleViewCertificate] error:', err);
      Alert.alert(
        'Unable to Open Certificate',
        err?.message || 'Could not load official certificate. Please check your connection.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

  // Filtered lists
  const filteredCertificates = useMemo(() => {
    if (certFilter === 'all') return certificates;
    return certificates.filter((c) => c.filterCategory === certFilter);
  }, [certificates, certFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return historyRecords;
    return historyRecords.filter((h) => h.recordType === historyFilter);
  }, [historyRecords, historyFilter]);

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
            onPress={() => router.back()}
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
        >
          {/* TAB 1: SCHOLARSHIP HISTORY */}
          <TouchableOpacity
            style={[
              styles.segmentedTab,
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
        ) : activeMode === 'certificates' ? (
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
