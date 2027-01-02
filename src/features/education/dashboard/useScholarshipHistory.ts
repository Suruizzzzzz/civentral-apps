import { formatCurrency, formatDateNullable as formatDate } from '@/src/utils';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/context/ThemeContext';
import { useScholarshipStore } from '@/src/store';
import {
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

export interface HistoryRecordComponent {
  label: string;
  method?: string | null;
  amount?: string | null;
  status: string;
  date?: string | null;
}

export interface AttachedGrantInfo {
  referenceCode: string | null;
  status: string;
  date: string | null;
  amountDisplay: string | null;
  components?: HistoryRecordComponent[];
}

export interface HistoryRecord {
  id: string;
  rawId?: number;
  academicPeriod: string;
  isCurrent: boolean;
  recordType: 'Application' | 'Renewal' | 'Grant';
  status: string;
  rawStatus?: string | null;
  date: string | null;
  referenceCode: string | null;
  programTitle: string;
  categorySubtitle: string;
  timestamp: number;
  amountDisplay?: string | null;
  stageLabel?: string | null;
  remarks?: string | null;
  components?: HistoryRecordComponent[];
  attachedGrant?: AttachedGrantInfo | null;
}

type ModeType = 'certificates' | 'history';
type CertFilterCategory = 'all' | 'Scholarship' | 'Oath-Taking' | 'Renewal';

export const CERT_FILTER_TABS: { key: CertFilterCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'Scholarship', label: 'Scholarship' },
  { key: 'Oath-Taking', label: 'Oath-Taking' },
  { key: 'Renewal', label: 'Renewal' },
];

export function useScholarshipHistory() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ view?: string }>();

  // Active top-level mode (History first/default unless ?view=certificates)
  const initialMode: ModeType = params.view === 'certificates' ? 'certificates' : 'history';
  const [activeMode, setActiveMode] = useState<ModeType>(initialMode);

  // Sync mode if route param changes
  const [prevViewParam, setPrevViewParam] = useState(params.view);
  if (params.view !== prevViewParam) {
    setPrevViewParam(params.view);
    setActiveMode(params.view === 'certificates' ? 'certificates' : 'history');
  }

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  // Sub-filter states
  const [certFilter, setCertFilter] = useState<CertFilterCategory>('all');

  // Datasets
  const [certificates, setCertificates] = useState<OfficialCertificateRecord[]>([]);
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);

  // Zustand scholarship dashboard data for fallback scholar info
  const { dashboardData: storeDashboardData, fetchDashboard } = useScholarshipStore();
  const [, setDashboardData] = useState<CitizenDashboardData | null>(storeDashboardData);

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
   * Maps live tracked items, grant releases, and active records to clean historical directory records,
   * merging Grant / Financial Assistance releases into their matching parent Application or Renewal.
   */
  const mapHistoryRecords = useCallback(
    (tracked: TrackedItem[], releases: CitizenGrantReleaseItem[], dashData: any): HistoryRecord[] => {
      const parentRecords: HistoryRecord[] = [];
      const grantEntries: { period: string; grant: AttachedGrantInfo }[] = [];
      const seenCodes = new Set<string>();
      const seenGrantPeriods = new Set<string>();
      const seenApplicationIds = new Set<number>();
      const seenApplicationPeriods = new Set<string>();

      const normalizePeriodKey = (p?: string | null) =>
        (p || '')
          .toLowerCase()
          .replace(/\ba\.?y\.?\s*/g, '')
          .replace(/\bsemester\b/g, 'sem')
          .replace(/[•·—-]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const curPeriod = dashData?.academic_period
        ? `AY ${dashData.academic_period.academic_year || ''} • ${dashData.academic_period.term || ''}`
        : 'AY 2026–2027';

      // 1. Map tracked items (separate parent Application/Renewal from Grant)
      for (const item of tracked) {
        const code = item.code || item.details?.application_code || item.details?.renewal_code || item.id;
        let recordType: 'Application' | 'Renewal' | 'Grant' = 'Application';
        if (item.type === 'Scholarship Renewal') recordType = 'Renewal';
        else if (item.type === 'Scholarship Grant') recordType = 'Grant';

        const itemPeriod = item.details?.academic_period || curPeriod;
        const itemRawStatus = item.status || null;
        const displayStatusValue = item.displayStatus || item.status || 'Completed';
        let recordStatus = displayStatusValue;
        if (
          displayStatusValue.trim().toLowerCase() === 'rejected' ||
          displayStatusValue.trim().toLowerCase() === 'disapproved'
        ) {
          recordStatus = 'Disapproved';
        }

        const trackedComponents: HistoryRecordComponent[] | undefined =
          item.details?.components?.map((c) => ({
            label: c.component_type || 'Grant Component',
            amount: typeof c.amount === 'number' ? formatCurrency(c.amount) : null,
            status: c.status || recordStatus,
          }));

        if (recordType === 'Grant') {
          const periodKey = normalizePeriodKey(itemPeriod);
          if (seenGrantPeriods.has(periodKey)) continue;
          seenGrantPeriods.add(periodKey);
          if (code && seenCodes.has(code)) continue;
          if (code) seenCodes.add(code);

          grantEntries.push({
            period: itemPeriod,
            grant: {
              referenceCode: code || null,
              status: recordStatus,
              date: formatDate(item.updatedAt || item.createdAt),
              amountDisplay:
                typeof item.details?.total_amount === 'number'
                  ? formatCurrency(item.details.total_amount)
                  : null,
              components: trackedComponents,
            },
          });
          continue;
        }

        if (recordType === 'Application') {
          if (item.raw_id && seenApplicationIds.has(item.raw_id)) continue;
          if (item.raw_id) seenApplicationIds.add(item.raw_id);
          seenApplicationPeriods.add(itemPeriod);
        }

        if (code && seenCodes.has(code)) continue;
        if (code) seenCodes.add(code);

        const rawTime = new Date(item.updatedAt || item.createdAt).getTime();

        let programTitle = dashData?.scholarship?.program_name || 'Academic Scholarship';
        let categorySubtitle = dashData?.scholarship?.category_name || 'Educational Assistance';
        if (recordType === 'Renewal') {
          programTitle = dashData?.scholarship?.program_name || 'Scholarship Renewal';
          categorySubtitle = 'Continuation & Eligibility Renewal';
        }

        parentRecords.push({
          id: `tracked-${item.id}`,
          rawId: item.raw_id,
          academicPeriod: itemPeriod,
          isCurrent: Boolean((item.details as any)?.is_current),
          recordType,
          status: recordStatus,
          rawStatus: itemRawStatus,
          date: formatDate(item.updatedAt || item.createdAt),
          referenceCode: code || null,
          programTitle,
          categorySubtitle,
          timestamp: isNaN(rawTime) ? 0 : rawTime,
          amountDisplay:
            typeof item.details?.total_amount === 'number'
              ? formatCurrency(item.details.total_amount)
              : null,
          stageLabel: recordStatus,
          components: trackedComponents,
        });
      }

      // 2. Map grant releases into grantEntries (attached to parent Application/Renewal)
      for (const rel of releases) {
        const rawRelPeriod = rel.academic_term
          ? `${rel.academic_year ? `AY ${rel.academic_year} • ` : ''}${rel.academic_term}`
          : rel.academic_year ? `AY ${rel.academic_year}` : curPeriod;

        const periodKey = normalizePeriodKey(rawRelPeriod);
        const relCode = rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : `GRA-${grantEntries.length + 1}`);
        if (seenCodes.has(relCode)) continue;
        seenCodes.add(relCode);

        const releasedDate = rel.components?.[0]?.released_at || null;
        const relComponents: HistoryRecordComponent[] | undefined = rel.components?.map((c) => ({
          label: c.component_type || 'Grant Release',
          method: c.release_method || null,
          amount: typeof c.amount === 'number' ? formatCurrency(c.amount) : null,
          status: c.component_status || rel.release_status || 'Completed',
          date: c.released_at ? formatDate(c.released_at) : null,
        }));

        const grantInfo: AttachedGrantInfo = {
          referenceCode: rel.release_code || null,
          status: rel.release_status || 'Approved for Payroll',
          date: releasedDate ? formatDate(releasedDate) : null,
          amountDisplay: rel.authorized_amount ? formatCurrency(rel.authorized_amount) : null,
          components: relComponents,
        };

        const existingIdx = grantEntries.findIndex(
          (g) => normalizePeriodKey(g.period) === periodKey
        );
        if (existingIdx >= 0) {
          // Prefer detailed release info over tracked summary
          grantEntries[existingIdx] = { period: rawRelPeriod, grant: grantInfo };
        } else {
          seenGrantPeriods.add(periodKey);
          grantEntries.push({ period: rawRelPeriod, grant: grantInfo });
        }
      }

      // 3. Fallback: Only add active admission record if no Application record already exists for this application/period
      const linkedAppId = dashData?.application?.application_id;
      const linkedAppCode = dashData?.application?.application_code;
      const hasExistingApplicationRecord =
        (dashData?.scholar?.scholar_code && seenCodes.has(dashData.scholar.scholar_code)) ||
        (linkedAppCode && seenCodes.has(linkedAppCode)) ||
        (linkedAppId && seenApplicationIds.has(linkedAppId)) ||
        seenApplicationPeriods.has(curPeriod);

      if (dashData?.scholar && !hasExistingApplicationRecord) {
        parentRecords.unshift({
          id: `scholar-${dashData.scholar.scholar_id}`,
          rawId: linkedAppId || dashData.scholar.scholar_id,
          academicPeriod: curPeriod,
          isCurrent: true,
          recordType: 'Application',
          status: dashData.scholar.scholar_status || dashData?.application?.application_status || 'Approved',
          rawStatus: dashData?.application?.application_status || dashData.scholar.scholar_status || null,
          date: dashData.scholar.admitted_at ? formatDate(dashData.scholar.admitted_at) : null,
          referenceCode: dashData.scholar.scholar_code || linkedAppCode || null,
          programTitle: dashData?.scholarship?.program_name || 'Academic Scholarship',
          categorySubtitle: dashData?.scholarship?.category_name || 'Educational Assistance',
          timestamp: Date.now(),
          stageLabel: dashData.scholar.scholar_status || 'Approved',
          remarks: dashData.scholar.status_reason || null,
        });
      }

      // Sort parents newest first
      parentRecords.sort((a, b) => b.timestamp - a.timestamp);

      // 4. Attach each grant entry to its matching parent Renewal or Application
      for (const entry of grantEntries) {
        const targetKey = normalizePeriodKey(entry.period);
        const match =
          parentRecords.find(
            (p) => p.recordType === 'Renewal' && normalizePeriodKey(p.academicPeriod) === targetKey
          ) ||
          parentRecords.find(
            (p) => normalizePeriodKey(p.academicPeriod) === targetKey
          ) ||
          parentRecords[0];

        if (match && !match.attachedGrant) {
          match.attachedGrant = entry.grant;
        }
      }

      return parentRecords;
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

  // Filtered certificates
  const filteredCertificates = useMemo(() => {
    if (certFilter === 'all') return certificates;
    return certificates.filter((c) => c.filterCategory === certFilter);
  }, [certificates, certFilter]);

  return {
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
  };
}
