import { formatCurrency, formatDateNullable as formatDate } from '@/src/utils';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useNetworkRecovery } from '@/src/hooks/useNetworkRecovery';
import { useScholarshipStore } from '@/src/store';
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
  downloadOrViewCitizenContract,
  downloadOrViewCitizenInitialCertificate,
  downloadOrViewCitizenRenewalCertificate,
  downloadOrViewCitizenUndertaking,
  fetchCitizenOfficialDocuments,
} from './api/citizenDocumentApi';
import { styles } from './styles/ScholarshipDashboard.styles';
import {
  computeScholarshipStages,
  ProgressStage,
} from './details/detailHelpers';
import {
  ScholarshipProgressModal,
  RecordOfficialDocumentsModal,
  DocumentActionFeedbackModal,
  ModalDocItem,
} from './modals';

interface HistoryItem {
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

interface DashboardCertificateItem {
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

export function ScholarshipDashboardScreen() {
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
  useEffect(() => {
    if (storeDashboardData) {
      setDashboardData(storeDashboardData);
    }
  }, [storeDashboardData]);

  // Per-record official documents modal state
  const [selectedRecordForDocs] = useState<HistoryItem | null>(null);
  const [docsModalVisible, setDocsModalVisible] = useState(false);

  // Full progress modal state
  const [progressModalVisible, setProgressModalVisible] = useState(false);

  // Feedback modal state (view/download)
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  // In-App Document Viewer state
  const [viewerModalVisible, setViewerModalVisible] = useState(false);
  const [viewerLocalUri, setViewerLocalUri] = useState<string | null>(null);
  const [viewerFilename, setViewerFilename] = useState('');
  const [viewerMimeType, setViewerMimeType] = useState('application/pdf');
  const [viewerTitle, setViewerTitle] = useState('');
  const [viewerRefNumber, setViewerRefNumber] = useState('');
  const [viewerStatus, setViewerStatus] = useState('');
  const [viewerDate, setViewerDate] = useState('');
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackBody, setFeedbackBody] = useState('');
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);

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

      if (!force) {
        const cachedCerts = await getCachedData<DashboardCertificateItem[]>(CACHE_KEYS.OFFICIAL_CERTIFICATES);
        if (cachedCerts?.data && cachedCerts.data.length > 0) {
          setCachedCertificates(cachedCerts.data);
        }
      }

      const [dashRes, grantOverRes, grantRelRes, trackedRes, officialDocsRes, renewalOverRes] =
        await Promise.all([
          fetchDashboard(force).catch((err) => {
            console.warn('[ScholarshipDashboard] dashboard fetch failed:', err);
            return null;
          }),
          fetchCitizenGrantOverview().catch((err) => {
            console.warn('[ScholarshipDashboard] grant overview fetch failed:', err);
            return null;
          }),
          fetchCitizenGrantReleases().catch((err) => {
            console.warn('[ScholarshipDashboard] grant releases fetch failed:', err);
            return [] as CitizenGrantReleaseItem[];
          }),
          fetchCitizenTrackedItems().catch((err) => {
            console.warn('[ScholarshipDashboard] tracked items fetch failed:', err);
            return [] as TrackedItem[];
          }),
          fetchCitizenOfficialDocuments().catch((err) => {
            console.warn('[ScholarshipDashboard] official docs fetch failed:', err);
            return null;
          }),
          fetchCitizenRenewalOverview().catch((err) => {
            console.warn('[ScholarshipDashboard] renewal overview fetch failed:', err);
            return null;
          }),
        ]);

      const effectiveDashboard = dashRes || storeDashboardData;
      setIsOffline(Boolean(!dashRes && effectiveDashboard));

      if (!effectiveDashboard && !grantOverRes) {
        setError('Unable to load scholarship information. Please check your connection.');
      } else {
        if (effectiveDashboard) {
          setDashboardData(effectiveDashboard);
        }
        setGrantOverview(grantOverRes);
        setGrantReleases(grantRelRes);
        setTrackedItems(trackedRes);
        setOfficialDocsData(officialDocsRes);
        setRenewalOverview(renewalOverRes);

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
  }, [fetchDashboard, mapOfficialDocsToCertificates, storeDashboardData]);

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

  const scholar = dashboardData?.scholar;
  const scholarship = dashboardData?.scholarship;
  const currentAcademicPeriod = dashboardData?.academic_period;
  const application = dashboardData?.application;

  // Active renewal resolution (from dashboard API or renewal overview)
  const activeRenewal = useMemo(() => {
    if (dashboardData?.renewal) {
      return dashboardData.renewal;
    }
    if (renewalOverview?.renewal && renewalOverview.state === 'RENEWAL_EXISTS') {
      const r = renewalOverview.renewal;
      const p = renewalOverview.renewal_period;
      return {
        renewal_id: r.renewal_id,
        renewal_code: r.renewal_code,
        renewal_status: r.renewal_status,
        submitted_at: r.submitted_at,
        academic_year: p?.academic_year || '',
        term: p?.term || '',
        academic_period: p ? `AY ${p.academic_year} • ${p.term}` : '',
      };
    }
    return null;
  }, [dashboardData?.renewal, renewalOverview]);

  const isRenewalActive = useMemo(() => {
    if (!activeRenewal) return false;
    const s = activeRenewal.renewal_status;
    return [
      'For Review',
      'Under Review',
      'For Compliance',
      'For Evaluation',
      'Returned',
      'Recommended for Continuation',
      'Recommended for Non-Continuation',
      'For Certificate',
    ].includes(s);
  }, [activeRenewal]);

  const processTimeline = useMemo(
    () => dashboardData?.process_timeline || [],
    [dashboardData?.process_timeline]
  );

  const formatCompactTerm = (rawTerm: string | undefined | null): string => {
    if (!rawTerm) return '';
    const t = rawTerm.trim();
    if (t.toLowerCase().includes('whole academic year') || t.toLowerCase().includes('full academic year')) {
      return 'Full Year';
    }
    if (t.toLowerCase() === 'first semester' || t.toLowerCase() === '1st semester') {
      return '1st Sem';
    }
    if (t.toLowerCase() === 'second semester' || t.toLowerCase() === '2nd semester') {
      return '2nd Sem';
    }
    return t;
  };

  const currentPeriodString = useMemo(() => {
    if (isRenewalActive && activeRenewal?.academic_period) {
      return activeRenewal.academic_period.replace(/Whole Academic Year/gi, 'Full Year');
    }
    if (!currentAcademicPeriod) return '';
    const ay = currentAcademicPeriod.academic_year?.trim();
    const term = formatCompactTerm(currentAcademicPeriod.term);
    if (ay && term) {
      return `AY ${ay} • ${term}`;
    }
    if (ay) {
      return `AY ${ay}`;
    }
    return '';
  }, [isRenewalActive, activeRenewal, currentAcademicPeriod]);

  // -------------------------------------------------------------
  // FIVE-STAGE STATUS LOGIC (EXACTLY 5 STAGES)
  // -------------------------------------------------------------
  const stages: ProgressStage[] = useMemo(() => {
    // If an active scholarship renewal exists, elevate progress card to Renewal Lifecycle
    if (isRenewalActive && activeRenewal) {
      const renStatus = activeRenewal.renewal_status;
      const isReviewDone = [
        'For Evaluation',
        'Recommended for Continuation',
        'Recommended for Non-Continuation',
        'For Certificate',
        'Completed',
      ].includes(renStatus);
      const isReviewCurrent = [
        'For Review',
        'Under Review',
        'For Compliance',
        'Returned',
      ].includes(renStatus);

      const isEvalDone = [
        'Recommended for Continuation',
        'Recommended for Non-Continuation',
        'For Certificate',
        'Completed',
      ].includes(renStatus);
      const isEvalCurrent = renStatus === 'For Evaluation';

      const isDecisionDone = ['For Certificate', 'Completed'].includes(renStatus);
      const isDecisionCurrent = [
        'Recommended for Continuation',
        'Recommended for Non-Continuation',
      ].includes(renStatus);

      const isCertDone = renStatus === 'Completed';
      const isCertCurrent = renStatus === 'For Certificate';

      const submittedDate = formatDate(activeRenewal.submitted_at);

      return [
        {
          id: 1,
          label: 'Submitted',
          title: 'Renewal Submitted',
          description: 'Renewal application and academic records submitted.',
          date: submittedDate,
          state: 'completed',
        },
        {
          id: 2,
          label: 'Review',
          title: 'Document & Secretariat Review',
          description: 'Secretariat verification of applicant credentials and eligibility.',
          date: isReviewDone || isReviewCurrent ? submittedDate : null,
          state: isReviewDone ? 'completed' : isReviewCurrent ? 'current' : 'upcoming',
          evaluatorName: activeRenewal.coordinator_name || null,
        },
        {
          id: 3,
          label: 'SSC Eval',
          title: 'SSC Evaluation',
          description: 'Scholarship Selection Committee review and continuation evaluation.',
          date: null,
          state: isEvalDone ? 'completed' : isEvalCurrent ? 'current' : 'upcoming',
          evaluatorName: activeRenewal.evaluator_name || null,
        },
        {
          id: 4,
          label: 'Continuation',
          title: 'Continuation Decision',
          description: 'Committee determination on scholarship retention and renewal continuation.',
          date: null,
          state: isDecisionDone ? 'completed' : isDecisionCurrent ? 'current' : 'upcoming',
        },
        {
          id: 5,
          label: 'Certificate',
          title: 'Renewal Certificate',
          description: 'Official municipal scholarship renewal certificate processing and issuance.',
          date: null,
          state: isCertDone ? 'completed' : isCertCurrent ? 'current' : 'upcoming',
        },
      ];
    }

    return computeScholarshipStages(
      scholar,
      application,
      processTimeline,
      grantOverview,
      dashboardData?.latest_update?.timestamp,
      grantReleases,
      dashboardData
    );
  }, [isRenewalActive, activeRenewal, scholar, application, processTimeline, grantReleases, grantOverview, dashboardData]);

  // Withdrawal detection
  const isWithdrawn = Boolean(application?.application_status === 'Withdrawn');
  const withdrawalDate = formatDate(application?.submitted_at) || 'Recorded';
  const withdrawalReason = 'Citizen voluntarily withdrew application before committee evaluation.';

  // Disapproval detection
  const isDisapproved = Boolean(application?.application_status === 'Disapproved');
  const disapprovalDate = formatDate(application?.decided_at || dashboardData?.latest_update?.timestamp || application?.submitted_at) || 'Recorded';
  const disapprovalCategory = application?.disapproval_category || 'Criteria Not Met';
  const disapprovalRemarks = application?.decision_remarks || 'This application is no longer under active review.';

  // Current active stage index for compact stepper
  const currentStageIndex = useMemo(() => {
    const idx = stages.findIndex((s) => s.state === 'current');
    if (idx !== -1) return idx;
    if (stages.every((s) => s.state === 'completed')) return stages.length - 1;
    const completedCount = stages.filter((s) => s.state === 'completed').length;
    return Math.max(0, completedCount - 1);
  }, [stages]);

  // Current status summary info for cards (monochrome pill + subtle status dot)
  const currentStatusInfo = useMemo(() => {
    const monoBadgeBg = isDarkMode ? '#27272A' : '#F1F5F9';
    const monoBadgeBorder = isDarkMode ? '#3F3F46' : '#E2E8F0';
    const monoTextColor = isDarkMode ? '#FAFAFA' : '#0F172A';
    const monoDotColor = isDarkMode ? '#FAFAFA' : '#0F172A';

    if (isWithdrawn) {
      return {
        label: 'Withdrawn',
        description: 'Application voluntarily withdrawn before committee evaluation.',
        dotColor: '#DC2626',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (isDisapproved) {
      return {
        label: 'Disapproved',
        description: 'Application disapproved. This application is no longer under active review.',
        dotColor: '#DC2626',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (scholar?.scholar_status === 'Active' || scholar?.scholar_status === 'For Renewal') {
      if (isRenewalActive && activeRenewal) {
        const renStatus = activeRenewal.renewal_status;
        if (renStatus === 'For Review' || renStatus === 'Under Review') {
          return {
            label: 'Under Review',
            description: 'Scholarship renewal application is currently under coordinator review.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Evaluation') {
          return {
            label: 'SSC Evaluation',
            description: 'Renewal scheduled for Scholarship Selection Committee continuation evaluation.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Compliance' || renStatus === 'Returned') {
          return {
            label: 'For Compliance',
            description: 'Action required: additional requirements or clarification needed for renewal.',
            dotColor: '#D97706',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'Recommended for Continuation') {
          return {
            label: 'Recommended',
            description: 'Scholarship renewal recommended for continuation by the SSC.',
            dotColor: '#16A34A',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'Recommended for Non-Continuation') {
          return {
            label: 'Non-Continuation',
            description: 'Scholarship renewal evaluated for non-continuation.',
            dotColor: '#DC2626',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Certificate') {
          return {
            label: 'For Certificate',
            description: 'Renewal Certificate of Scholarship is being processed.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        return {
          label: renStatus,
          description: 'Scholarship renewal application in progress.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }

      if (
        stages[4].state === 'current' &&
        stages[4].subLabel &&
        stages[4].subLabel !== 'No Application' &&
        stages[4].subLabel !== 'Pending'
      ) {
        return {
          label: stages[4].subLabel,
          description: stages[4].description || 'Scholarship grant verification in progress.',
          dotColor: stages[4].subLabel === 'Approved for Payroll' ? '#16A34A' : monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }

      if (stages[4].state === 'completed') {
        return {
          label: 'Grant Disbursed',
          description: 'Scholarship grant released for the current academic period.',
          dotColor: '#16A34A',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      return {
        label: 'Active Scholar',
        description: 'Scholar in good standing under Academic Scholarship Program.',
        dotColor: '#16A34A',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (application) {
      const s = application.application_status;
      if (s === 'Approved' || s === 'Post-Approval' || s === 'Completed') {
        return {
          label: s === 'Completed' ? 'Completed' : 'Approved',
          description: 'Application approved for municipal scholarship admission.',
          dotColor: '#16A34A',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Ready for SSC' || s === 'For Evaluation') {
        return {
          label: 'For SSC Evaluation',
          description: 'Scheduled for Scholarship Selection Committee evaluation.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'For Compliance' || s === 'Returned') {
        return {
          label: s,
          description: 'Action required: document compliance or corrections needed.',
          dotColor: '#D97706',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Under Review') {
        return {
          label: 'Under Review',
          description: 'Secretariat verification of submitted documents in progress.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Disapproved') {
        return {
          label: 'Disapproved',
          description: 'Application disapproved. This application is no longer under active review.',
          dotColor: '#DC2626',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Draft') {
        return {
          label: 'Draft',
          description: 'Application started and awaiting final submission.',
          dotColor: '#D97706',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      return {
        label: s || 'Submitted',
        description: 'Application submitted and awaiting coordinator review.',
        dotColor: monoDotColor,
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    return {
      label: 'No Active Record',
      description: 'No active application or scholarship record found.',
      dotColor: '#64748B',
      textColor: isDarkMode ? '#A1A1AA' : '#475569',
      badgeBg: monoBadgeBg,
      badgeBorder: monoBadgeBorder,
    };
  }, [isWithdrawn, isDisapproved, isRenewalActive, activeRenewal, scholar, application, stages, isDarkMode]);


  // -------------------------------------------------------------
  // SCHOLARSHIP HISTORY / RECORDS
  // -------------------------------------------------------------
  const historyList: HistoryItem[] = useMemo(() => {
    const list: HistoryItem[] = [];
    const seenCodes = new Set<string>();
    const seenGrantPeriods = new Set<string>();

    const authoritativeFallback = currentPeriodString || 'Academic Period';

    // Resolves academic period cleanly and eliminates the "AY •" bug
    const cleanAcademicPeriod = (raw: string | undefined | null): string => {
      if (!raw) return authoritativeFallback;
      const trimmed = raw.trim();
      const hasYearDigits = /\d{4}/.test(trimmed);
      if (
        !hasYearDigits ||
        trimmed === 'AY •' ||
        trimmed === 'AY • ' ||
                        trimmed === 'AY' ||
        trimmed === '•' ||
                (trimmed.startsWith('AY •') && trimmed.length <= 5)
      ) {
        return authoritativeFallback;
      }
      return trimmed;
    };

    for (const item of trackedItems) {
      const code =
        item.code ||
        item.details?.application_code ||
        item.details?.renewal_code ||
        item.id;
      let recordType: 'Application' | 'Renewal' | 'Grant' = 'Application';
      if (item.type === 'Scholarship Renewal') recordType = 'Renewal';
      else if (item.type === 'Scholarship Grant') recordType = 'Grant';

      const itemPeriod = cleanAcademicPeriod(item.details?.academic_period);

      // Deduplicate grant records by academic period
      if (recordType === 'Grant') {
        if (seenGrantPeriods.has(itemPeriod)) continue;
        seenGrantPeriods.add(itemPeriod);
      }

      if (code && seenCodes.has(code)) continue;
      if (code) seenCodes.add(code);

      const isCurrent: boolean =
        Boolean(currentPeriodString) &&
        Boolean(
          (item.details as any)?.is_current ||
            (currentAcademicPeriod?.academic_year &&
              itemPeriod.includes(currentAcademicPeriod.academic_year)) ||
            (code && scholar?.scholar_code && code === scholar.scholar_code) ||
            (code && application?.application_code && code === application.application_code) ||
            (code && activeRenewal?.renewal_code && code === activeRenewal.renewal_code)
        );

      const rawTime = new Date(item.updatedAt || item.createdAt).getTime();

      let rawStatus = item.displayStatus || item.status || 'Completed';
      let recordStatus = rawStatus;
      if (rawStatus.trim().toLowerCase() === 'rejected' || rawStatus.trim().toLowerCase() === 'disapproved') {
        recordStatus = 'Disapproved';
      }
      if (
        recordType === 'Application' &&
        (isCurrent || (code && application?.application_code && code === application.application_code)) &&
        (application?.application_status === 'Disapproved' || application?.application_status?.toLowerCase() === 'rejected')
      ) {
        recordStatus = 'Disapproved';
      }
      // Never default unsubmitted drafts to 'Under Review'
      if (
        item.status?.trim().toLowerCase() === 'draft' ||
        rawStatus.trim().toLowerCase() === 'draft' ||
        (recordType === 'Grant' &&
          grantOverview?.application &&
          (code === grantOverview.application.grant_application_code || item.id === `GRA-${grantOverview.application.grant_application_id}`) &&
          grantOverview.application.grant_status?.toLowerCase() === 'draft')
      ) {
        recordStatus = 'Draft';
      }

      list.push({
        id: `tracked-${item.id}`,
        rawId: item.raw_id,
        academicPeriod: itemPeriod,
        isCurrent,
        recordType,
        status: recordStatus,
        date: formatDate(item.updatedAt || item.createdAt),
        referenceCode: code || null,
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    for (const rel of grantReleases) {
      const relIdentifier = rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : null);
      if (rel.release_code && seenCodes.has(rel.release_code)) continue;
      if (relIdentifier && seenCodes.has(relIdentifier)) continue;

      const rawRelPeriod = rel.academic_term
        ? `AY ${rel.academic_year} • ${rel.academic_term}`
        : `AY ${rel.academic_year}`;
      const relPeriod = cleanAcademicPeriod(rawRelPeriod);

      // If a grant item for this period was already added, consolidate and skip
      if (seenGrantPeriods.has(relPeriod)) continue;
      seenGrantPeriods.add(relPeriod);

      if (rel.release_code) seenCodes.add(rel.release_code);
      if (relIdentifier) seenCodes.add(relIdentifier);

      const isCurrent =
        Boolean(currentPeriodString) &&
        rel.academic_year === currentAcademicPeriod?.academic_year &&
        rel.academic_term === currentAcademicPeriod?.term;

      const releasedDate = rel.components?.[0]?.released_at || null;
      const rawTime = releasedDate ? new Date(releasedDate).getTime() : 0;

      list.push({
        id: `release-${rel.release_code || rel.grant_release_id}`,
        academicPeriod: relPeriod,
        isCurrent,
        recordType: 'Grant',
        status: rel.release_status,
        date: formatDate(releasedDate),
        referenceCode: rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : null),
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    // 3. Map active grant application if not already captured
    if (grantOverview?.has_existing_application && grantOverview.application) {
      const gApp = grantOverview.application;
      const gCode = gApp.grant_application_code || `GRA-${gApp.grant_application_id || 'ACTIVE'}`;
      const rawGPeriod = gApp.academic_year && gApp.academic_term
        ? `AY ${gApp.academic_year} • ${gApp.academic_term}`
        : gApp.academic_year
        ? `AY ${gApp.academic_year}`
        : currentPeriodString;
      const gPeriod = cleanAcademicPeriod(rawGPeriod);

      // Consolidate: only add standalone grant application if NO release/grant exists for this cycle
      if (!seenCodes.has(gCode) && !seenGrantPeriods.has(gPeriod)) {
        seenCodes.add(gCode);
        seenGrantPeriods.add(gPeriod);
        list.push({
          id: `grant-app-${gCode}`,
          rawId: gApp.grant_application_id,
          academicPeriod: gPeriod,
          isCurrent: true,
          recordType: 'Grant',
          status: gApp.grant_status || 'Draft',
          date: formatDate(gApp.submitted_at || gApp.created_at),
          referenceCode: gCode,
          timestamp: gApp.submitted_at ? new Date(gApp.submitted_at).getTime() : Date.now(),
        });
      }
    }

    if (list.length === 0 && (scholar || application)) {
      const code = scholar?.scholar_code || application?.application_code || 'Unassigned';
      const dateVal = scholar?.admitted_at || application?.submitted_at || null;
      const rawTime = dateVal ? new Date(dateVal).getTime() : 0;

      list.push({
        id: 'current-scholar-record',
        academicPeriod: currentPeriodString || 'Academic Year',
        isCurrent: true,
        recordType: 'Application',
        status: scholar
          ? 'Approved'
          : application?.application_status?.toLowerCase() === 'rejected'
          ? 'Disapproved'
          : application?.application_status || 'Submitted',
        date: formatDate(dateVal),
        referenceCode: code,
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    list.sort((a, b) => {
      if (a.isCurrent && !b.isCurrent) return -1;
      if (!a.isCurrent && b.isCurrent) return 1;
      return b.timestamp - a.timestamp;
    });

    return list;
  }, [trackedItems, grantReleases, scholar, application, activeRenewal, currentPeriodString, currentAcademicPeriod]);

  // -------------------------------------------------------------
  // RECORD-SPECIFIC OFFICIAL DOCUMENTS RESOLUTION
  // -------------------------------------------------------------
  const modalDocsForSelectedRecord: ModalDocItem[] = useMemo(() => {
    if (!selectedRecordForDocs) return [];

    const isRenewal = selectedRecordForDocs.recordType === 'Renewal';
    const fallbackDate =
      selectedRecordForDocs.date ||
      formatDate(scholar?.admitted_at || application?.submitted_at) ||
      'Pending Schedule';

    if (isRenewal) {
      // 1. Resolve renewal-specific official documents
      const renDocs = officialDocsData?.renewal_documents || [];
      const matchingRenDoc = renDocs.find(
        (d) =>
          (d.period && selectedRecordForDocs.academicPeriod.includes(d.period)) ||
          (selectedRecordForDocs.rawId && d.id === selectedRecordForDocs.rawId)
      ) || renDocs[0];

      return [
        {
          key: 'ren-cert',
          type: 'RENEWAL_CERTIFICATE',
          title: 'Renewal Certificate of Scholarship',
          status: matchingRenDoc?.status || 'Completed',
          date: matchingRenDoc?.date ? formatDate(matchingRenDoc.date) || fallbackDate : fallbackDate,
          documentNumber: matchingRenDoc?.document_number || selectedRecordForDocs.referenceCode || 'Pending Generation',
          rawDoc: matchingRenDoc,
        },
      ];
    }

    // 2. Resolve application-specific official documents (ONLY 3 ALLOWED TYPES)
    const initDocs = officialDocsData?.initial_documents || [];
    const certDoc = initDocs.find(
      (d) =>
        d.type === 'SCHOLARSHIP_CERTIFICATE' ||
        d.title.toLowerCase().includes('certificate')
    );
    const contractDoc = initDocs.find(
      (d) =>
        d.type === 'SCHOLARSHIP_CONTRACT' ||
        d.title.toLowerCase().includes('contract') ||
        d.title.toLowerCase().includes('agreement')
    );
    const undertakingDoc = initDocs.find(
      (d) =>
        d.type === 'SWORN_UNDERTAKING' ||
        d.title.toLowerCase().includes('undertaking')
    );

    const isScholarActive = Boolean(scholar?.scholar_status === 'Active' || application?.application_status === 'Approved');

    return [
      {
        key: 'app-cert',
        type: 'SCHOLARSHIP_CERTIFICATE',
        title: 'Certificate of Scholarship',
        status: certDoc?.status || (isScholarActive ? 'Issued' : 'Pending Issuance'),
        date: certDoc?.date ? formatDate(certDoc.date) || fallbackDate : fallbackDate,
        documentNumber: certDoc?.document_number || scholar?.scholar_code || 'Pending Generation',
        rawDoc: certDoc,
      },
      {
        key: 'app-contract',
        type: 'SCHOLARSHIP_CONTRACT',
        title: 'Scholarship Contract / Agreement',
        status: contractDoc?.status || (isScholarActive ? 'Completed' : 'Pending'),
        date: contractDoc?.date ? formatDate(contractDoc.date) || fallbackDate : fallbackDate,
        documentNumber: contractDoc?.document_number || 'Pending Generation',
        rawDoc: contractDoc,
      },
      {
        key: 'app-undertaking',
        type: 'SWORN_UNDERTAKING',
        title: 'Sworn Undertaking',
        status: undertakingDoc?.status || (isScholarActive ? 'Completed' : 'Pending'),
        date: undertakingDoc?.date ? formatDate(undertakingDoc.date) || fallbackDate : fallbackDate,
        documentNumber: undertakingDoc?.document_number || 'Pending Generation',
        rawDoc: undertakingDoc,
      },
    ];
  }, [selectedRecordForDocs, officialDocsData, scholar, application]);

  // View / Download action handler
  const handleOfficialDocAction = async (doc: ModalDocItem, mode: 'view' | 'download') => {
    const actionKey = `${doc.key}_${mode}`;
    setActionLoadingKey(actionKey);

    const appId = application?.application_id || 1;
    const renewalId = selectedRecordForDocs?.rawId || 1;
    const docNum = doc.documentNumber;

    try {
      let result;
      if (doc.type === 'SCHOLARSHIP_CERTIFICATE') {
        result = await downloadOrViewCitizenInitialCertificate(appId, docNum, mode);
      } else if (doc.type === 'SCHOLARSHIP_CONTRACT') {
        result = await downloadOrViewCitizenContract(appId, docNum, mode);
      } else if (doc.type === 'SWORN_UNDERTAKING') {
        result = await downloadOrViewCitizenUndertaking(appId, docNum, mode);
      } else if (doc.type === 'RENEWAL_CERTIFICATE') {
        result = await downloadOrViewCitizenRenewalCertificate(renewalId, docNum, mode);
      }

      if (mode === 'view' && result?.localUri) {
        setViewerLocalUri(result.localUri);
        setViewerFilename(result.filename);
        setViewerMimeType(result.mimeType || 'application/pdf');
        setViewerTitle(doc.title);
        setViewerRefNumber(docNum);
        setViewerStatus(doc.status);
        setViewerDate(doc.date);
        setViewerModalVisible(true);
        return;
      }

      setFeedbackTitle(`Downloaded: ${doc.title}`);
      setFeedbackBody(
        `Document Title: ${doc.title}\nReference Number: ${docNum}\nStatus: ${doc.status}\nDate: ${doc.date}\n\nOfficial document ${docNum} has been saved to your local device storage.`
      );
      setFeedbackModalVisible(true);
    } catch (err: any) {
      console.error('[handleOfficialDocAction] error:', err);
      Alert.alert(
        'Unable to Process Document',
        err?.message || 'Could not fetch official document. Please check your network connection.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

  const grantAllocationDisplay = useMemo(() => {
    if (dashboardData?.grant?.amount_formatted) {
      return dashboardData.grant.amount_formatted;
    }
    if (dashboardData?.grant?.amount && dashboardData.grant.amount > 0) {
      return formatCurrency(dashboardData.grant.amount);
    }
    const activeRelease =
      grantReleases.find((r) => r.is_current_period) || grantReleases[0];
    if (activeRelease?.authorized_amount && activeRelease.authorized_amount > 0) {
      return formatCurrency(activeRelease.authorized_amount);
    }
    const overviewAmount =
      grantOverview?.actual_tuition_grant_entitlement ??
      grantOverview?.assessed_eligible_tuition ??
      grantOverview?.program_tuition_maximum;
    if (overviewAmount && overviewAmount > 0) {
      return formatCurrency(overviewAmount);
    }
    return 'Pending';
  }, [dashboardData?.grant, grantReleases, grantOverview]);

  const activeStageDisplayName = useMemo(() => {
    if (isWithdrawn) return 'Withdrawn';
    if (isDisapproved) return 'Disapproved';
    const stg = stages[currentStageIndex];
    if (!stg) return 'Active';
    if (stg.id === 5 && !isRenewalActive) return 'Grant Release';
    return stg.title || stg.label || 'Active';
  }, [isWithdrawn, isDisapproved, stages, currentStageIndex, isRenewalActive]);

  const activeEvaluatorName = useMemo(
    () =>
      stages[currentStageIndex]?.evaluatorName ||
      stages[2]?.evaluatorName ||
      stages[1]?.evaluatorName ||
      null,
    [stages, currentStageIndex]
  );

  const dashboardCertificates = useMemo(() => {
    if (officialDocsData) {
      return mapOfficialDocsToCertificates(officialDocsData, dashboardData);
    }
    return cachedCertificates;
  }, [officialDocsData, dashboardData, cachedCertificates, mapOfficialDocsToCertificates]);

  const handleOpenCertificateOneTap = async (cert: DashboardCertificateItem) => {
    setActionLoadingKey(cert.id);
    try {
      let result;
      const appId = cert.applicationId || application?.application_id || 1;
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
      console.error('[handleOpenCertificateOneTap] error:', err);
      Alert.alert(
        'Unable to Open Certificate',
        err?.message || 'Could not load official certificate. Please check your connection.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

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
        <View style={{ gap: 14 }}>
          {/* Official Scholar Pass Hero Skeleton (~185px) */}
          <View
            style={{
              backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
              borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
              borderWidth: 1,
              borderRadius: 18,
              padding: 20,
              minHeight: 185,
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={128} height={11} borderRadius={4} />
              <Skeleton width={126} height={22} borderRadius={6} />
            </View>

            <View style={{ gap: 8, marginVertical: 14 }}>
              <Skeleton width="76%" height={22} borderRadius={6} />
              <Skeleton width="58%" height={13} borderRadius={5} />
            </View>

            <View
              style={{
                flexDirection: 'row',
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? '#2D3B5E' : '#E2E8F0',
                paddingTop: 12,
                gap: 16,
              }}
            >
              <View style={{ flex: 1, gap: 5 }}>
                <Skeleton width={76} height={10} borderRadius={4} />
                <Skeleton width={104} height={13} borderRadius={5} />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Skeleton width={88} height={10} borderRadius={4} />
                <Skeleton width={110} height={13} borderRadius={5} />
              </View>
            </View>
          </View>

          {/* Application & Payout Timeline Vertical Ledger Card Skeleton */}
          <View
            style={{
              backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
              borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
              borderWidth: 1,
              borderRadius: 16,
              padding: 18,
              gap: 14,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={175} height={17} borderRadius={6} />
              <Skeleton width={68} height={13} borderRadius={5} />
            </View>

            <View style={{ gap: 12 }}>
              {['64%', '72%', '58%', '68%', '54%'].map((barWidth, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Skeleton width={22} height={22} borderRadius={11} />
                  <Skeleton width={barWidth} height={14} borderRadius={5} />
                </View>
              ))}
            </View>
          </View>

          {/* Official Certificates Card Skeleton (Header + 3 compact document rows) */}
          <View
            style={{
              backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
              borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
              borderWidth: 1,
              borderRadius: 16,
              padding: 18,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={145} height={17} borderRadius={6} />
              <Skeleton width={60} height={13} borderRadius={5} />
            </View>

            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 8,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: isDarkMode ? '#2D3B5E' : '#E2E8F0',
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Skeleton width={30} height={30} borderRadius={8} />
                  <Skeleton width="66%" height={14} borderRadius={5} />
                </View>
                <Skeleton width={56} height={14} borderRadius={5} />
              </View>
            ))}
          </View>
        </View>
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

