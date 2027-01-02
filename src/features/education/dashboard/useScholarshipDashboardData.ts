import { formatDateNullable as formatDate } from '@/src/utils';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/context/ThemeContext';
import { useNetworkRecovery } from '@/src/hooks/useNetworkRecovery';
import { useScholarshipStore } from '@/src/store';
import { refreshActionNeededBadgeCount } from '@/src/utils/trackerBadge';
import {
  CitizenDashboardData,
  fetchCitizenTrackedItems,
  TrackedItem,
} from './api/scholarshipDashboardApi';
import { CitizenGrantOverviewData, fetchCitizenGrantOverview } from '../grant/api/grantApi';
import { CitizenGrantReleaseItem, fetchCitizenGrantReleases } from '../grant/api/grantReleaseApi';
import { CitizenRenewalOverviewData, fetchCitizenRenewalOverview } from '../renewal/api/renewalApi';
import {
  CitizenOfficialDocumentsData,
  fetchCitizenOfficialDocuments,
} from './api/citizenDocumentApi';
import { useScholarshipDashboardSelectors } from './useScholarshipDashboardSelectors';
import { useScholarshipDashboardDocuments } from './useScholarshipDashboardDocuments';

export interface HistoryItem {
  id: string;
  rawId?: number;
  academicPeriod: string;
  isCurrent: boolean;
  recordType: 'Application' | 'Renewal' | 'Grant';
  status: string;
  date: string | null;
  referenceCode: string | null;
  timestamp: number;
}

export interface DashboardCertificateItem {
  id: string;
  rawId: number;
  type: 'SCHOLARSHIP_CERTIFICATE' | 'RENEWAL_CERTIFICATE' | 'SWORN_UNDERTAKING';
  typeLabel: 'Scholarship Certificate' | 'Renewal Certificate' | 'Oath-Taking Certificate';
  filterCategory: 'Scholarship' | 'Oath-Taking' | 'Renewal';
  title: string;
  documentNumber: string;
  status: string;
  date: string;
  timestamp: number;
  period: string;
  originalFilename: string;
  mimeType: string;
  applicationId?: number;
  renewalId?: number;
}

function parseCertTimestamp(rawDate: string | undefined | null, fallbackId: number): number {
  if (rawDate) {
    const parsed = Date.parse(rawDate);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallbackId;
}

export function useScholarshipDashboardData() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  // Authoritative data states from Zustand store & local hooks
  const { dashboardData: storeDashboardData, fetchDashboard } = useScholarshipStore();
  const [dashboardData, setDashboardData] = useState<CitizenDashboardData | null>(storeDashboardData);
  const [grantOverview, setGrantOverview] = useState<CitizenGrantOverviewData | null>(null);
  const [grantReleases, setGrantReleases] = useState<CitizenGrantReleaseItem[]>([]);
  const [trackedItems, setTrackedItems] = useState<TrackedItem[]>([]);
  const [officialDocsData, setOfficialDocsData] = useState<CitizenOfficialDocumentsData | null>(null);
  const [cachedCertificates, setCachedCertificates] = useState<DashboardCertificateItem[]>([]);
  const [renewalOverview, setRenewalOverview] = useState<CitizenRenewalOverviewData | null>(null);

  // Sync state when store updates
  const [prevStoreData, setPrevStoreData] = useState(storeDashboardData);
  if (storeDashboardData !== prevStoreData) {
    setPrevStoreData(storeDashboardData);
    if (storeDashboardData) {
      setDashboardData(storeDashboardData);
    }
  }

  // Per-record official documents modal state
  const [selectedRecordForDocs] = useState<HistoryItem | null>(null);

  const mapOfficialDocsToCertificates = useCallback(
    (docsData: CitizenOfficialDocumentsData, dashData: CitizenDashboardData | null): DashboardCertificateItem[] => {
      const list: DashboardCertificateItem[] = [];
      const initialDocs = docsData?.initial_documents || [];
      const renewalDocs = docsData?.renewal_documents || [];

      const defaultPeriod = dashData?.academic_period
        ? `AY ${dashData.academic_period.academic_year || ''} • ${dashData.academic_period.term || ''}`
        : 'AY 2026–2027';

      for (const doc of initialDocs) {
        if (doc.type === 'SCHOLARSHIP_CERTIFICATE') {
          list.push({
            id: `init-cert-${doc.id}`,
            rawId: doc.id,
            type: 'SCHOLARSHIP_CERTIFICATE',
            typeLabel: 'Scholarship Certificate',
            filterCategory: 'Scholarship',
            title: doc.title || 'Certificate of Scholarship',
            documentNumber: doc.document_number || `CERT-${doc.id}`,
            status: doc.status || 'Issued',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            timestamp: parseCertTimestamp(doc.date, doc.id),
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
            title: doc.title || 'Sworn Undertaking',
            documentNumber: doc.document_number || `UND-${doc.id}`,
            status: doc.status || 'Signed',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            timestamp: parseCertTimestamp(doc.date, doc.id),
            period: doc.period || defaultPeriod,
            originalFilename: doc.original_filename || `Oath_Taking_Certificate_${doc.id}.pdf`,
            mimeType: doc.mime_type || 'application/pdf',
            applicationId: doc.id,
          });
        }
      }

      for (const doc of renewalDocs) {
        if (doc.type === 'RENEWAL_CERTIFICATE') {
          list.push({
            id: `renewal-cert-${doc.id}`,
            rawId: doc.id,
            type: 'RENEWAL_CERTIFICATE',
            typeLabel: 'Renewal Certificate',
            filterCategory: 'Renewal',
            title: doc.title || 'Renewal Certificate',
            documentNumber: doc.document_number || `REN-CERT-${doc.id}`,
            status: doc.status || 'Issued',
            date: doc.date ? formatDate(doc.date) || doc.date : 'Available',
            timestamp: parseCertTimestamp(doc.date, doc.id),
            period: doc.period || defaultPeriod,
            originalFilename: doc.original_filename || `Renewal_Certificate_${doc.id}.pdf`,
            mimeType: doc.mime_type || 'application/pdf',
            renewalId: doc.id,
          });
        }
      }

      if (list.length === 0 && dashData?.scholar && dashData.scholar.scholar_status === 'Approved') {
        const scholarCode = dashData.scholar.scholar_code || 'SCH-001';
        const appId = dashData?.application?.application_id || 1;
        list.push({
          id: `fallback-cert-${appId}`,
          rawId: appId,
          type: 'SCHOLARSHIP_CERTIFICATE',
          typeLabel: 'Scholarship Certificate',
          filterCategory: 'Scholarship',
          title: 'Certificate of Scholarship',
          documentNumber: `CERT-${scholarCode}`,
          status: 'Issued',
          date: dashData.scholar.admitted_at ? formatDate(dashData.scholar.admitted_at) || 'Issued' : 'Issued',
          timestamp: parseCertTimestamp(dashData.scholar.admitted_at, appId),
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

  const loadData = useCallback(async (force = false) => {
    try {
      setError(null);

      const initialStoreDash = useScholarshipStore.getState().dashboardData;
      if (initialStoreDash) {
        setDashboardData(initialStoreDash);
        setIsLoading(false);
      }

      if (!force) {
        const cachedCerts = await getCachedData<DashboardCertificateItem[]>(CACHE_KEYS.OFFICIAL_CERTIFICATES);
        if (cachedCerts?.data && cachedCerts.data.length > 0) {
          setCachedCertificates(cachedCerts.data);
        }
      }

      // Kick off primary and secondary requests in parallel, but never block
      // the entire dashboard skeleton on secondary endpoints.
      const dashPromise = fetchDashboard(force).catch((err) => {
        console.warn('[ScholarshipDashboard] dashboard fetch failed:', err);
        return null;
      });

      const secondaryPromise = Promise.allSettled([
        fetchCitizenGrantOverview(),
        fetchCitizenGrantReleases(),
        fetchCitizenTrackedItems(),
        fetchCitizenOfficialDocuments(),
        fetchCitizenRenewalOverview(),
      ]);

      const dashRes = await dashPromise;
      const effectiveDashboard = dashRes || useScholarshipStore.getState().dashboardData;
      setIsOffline(Boolean(!dashRes && effectiveDashboard));

      if (effectiveDashboard) {
        setDashboardData(effectiveDashboard);
        setIsLoading(false);
      }

      const [grantOverSettled, grantRelSettled, trackedSettled, officialDocsSettled, renewalOverSettled] =
        await secondaryPromise;

      const grantOverRes =
        grantOverSettled.status === 'fulfilled'
          ? grantOverSettled.value
          : (console.warn('[ScholarshipDashboard] grant overview fetch failed:', grantOverSettled.reason), null);
      const grantRelRes =
        grantRelSettled.status === 'fulfilled'
          ? grantRelSettled.value
          : (console.warn('[ScholarshipDashboard] grant releases fetch failed:', grantRelSettled.reason),
            [] as CitizenGrantReleaseItem[]);
      const trackedRes =
        trackedSettled.status === 'fulfilled'
          ? trackedSettled.value
          : (console.warn('[ScholarshipDashboard] tracked items fetch failed:', trackedSettled.reason),
            [] as TrackedItem[]);
      const officialDocsRes =
        officialDocsSettled.status === 'fulfilled'
          ? officialDocsSettled.value
          : (console.warn('[ScholarshipDashboard] official docs fetch failed:', officialDocsSettled.reason), null);
      const renewalOverRes =
        renewalOverSettled.status === 'fulfilled'
          ? renewalOverSettled.value
          : (console.warn('[ScholarshipDashboard] renewal overview fetch failed:', renewalOverSettled.reason), null);

      if (!effectiveDashboard && !grantOverRes) {
        setError('Unable to load scholarship information. Please check your connection.');
      } else {
        setGrantOverview(grantOverRes);
        setGrantReleases(grantRelRes);
        setTrackedItems(trackedRes);
        setOfficialDocsData(officialDocsRes);
        setRenewalOverview(renewalOverRes);
        void refreshActionNeededBadgeCount({ grantOverview: grantOverRes });

        if (officialDocsRes) {
          const mappedCerts = mapOfficialDocsToCertificates(officialDocsRes, effectiveDashboard);
          setCachedCertificates(mappedCerts);
          setCachedData(CACHE_KEYS.OFFICIAL_CERTIFICATES, mappedCerts);
        }
      }
    } catch (err: any) {
      console.error('[ScholarshipDashboard] loadData error:', err);
      setError(err?.message || 'Unable to load scholarship information.');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [fetchDashboard, mapOfficialDocsToCertificates]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const { isNetworkOffline } = useNetworkRecovery(
    useCallback(() => {
      setIsOffline(false);
      setError(null);
      loadData(true);
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData(true);
  }, [loadData]);


  const selectors = useScholarshipDashboardSelectors({
    isDarkMode,
    dashboardData,
    grantOverview,
    grantReleases,
    trackedItems,
    officialDocsData,
    cachedCertificates,
    renewalOverview,
    selectedRecordForDocs,
    mapOfficialDocsToCertificates,
  });

  const documents = useScholarshipDashboardDocuments({
    application: selectors.application,
    dashboardCertificates: selectors.dashboardCertificates,
  });

  return {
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
    trackedItems,
    officialDocsData,
    renewalOverview,
    loadData,
    onRefresh,
    ...selectors,
    ...documents,
  };
}
