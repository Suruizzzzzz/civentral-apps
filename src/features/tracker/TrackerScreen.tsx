import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clipboard,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import {
  ArrowRight,
  ChevronRight,
  CircleCheck,
  FileText,
  Funnel,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react-native';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useTheme } from '@/src/context/ThemeContext';
import { useNetworkRecovery } from '@/src/hooks/useNetworkRecovery';
import { usePressLock } from '@/src/hooks/usePressLock';
import {
  ApplicationComplianceItem,
  fetchApplicationCompliance,
} from '@/src/features/education/compliance/api/newApplicantComplianceApi';
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
} from '@/src/features/education/grant/api/grantApi';
import {
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from '@/src/features/education/grant/api/grantReleaseApi';
import {
  formatGrantTimeWindow,
  GrantClaimVoucherData,
  GrantClaimVoucherSheet,
} from '@/src/features/education/grant/components/GrantClaimVoucherSheet';
import { CivicApiService, TrackedItem } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import {
  CitizenVerificationService,
  CitizenVerificationStatusResult,
} from '@/src/services/citizenVerificationService';
import { formatCurrency, formatDate } from '@/src/utils';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { markTrackerItemsSeen, setActionNeededBadgeCount } from '@/src/utils/trackerBadge';
import { styles } from './styles/TrackerScreen.styles';
import {
  MODULE_ROUTES,
  ResolvedWorkflow,
  TRANSACTION_TABS,
  TransactionBucket,
  TransactionTabKey,
  classifyTransactionBucket,
  getDepartmentLabel,
  getSemanticPillPresentation,
  getTransactionReason,
  resolveWorkflowProgress,
} from './trackerWorkflow';
import { MergedTrackedItem, TrackerDetailSheet } from './TrackerDetailSheet';
import { ComplianceUploadSheet } from './ComplianceUploadSheet';
import { GrantActionSheet } from './GrantActionSheet';

type SortOrder = 'newest' | 'oldest';

function getDomainIconName(domain?: string, type?: string): AppIconName {
  const typeLower = (type || '').toLowerCase();
  if (domain === 'identity' || typeLower.includes('verification')) {
    return 'shield-check';
  }
  if (
    typeLower.includes('scholarship') ||
    typeLower.includes('renewal') ||
    domain === 'education'
  ) {
    return 'book-open';
  }
  if (typeLower.includes('grant') || typeLower.includes('payment') || typeLower.includes('release')) {
    return 'banknote';
  }
  switch (domain) {
    case 'treasury':
      return 'credit-card';
    case 'business':
    case 'housing':
    case 'facilities':
      return 'building-2';
    default:
      return 'file-text';
  }
}

export function TrackerScreen() {
  const router = useRouter();
  const { tab: routeTab } = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const session = AuthService.getCurrentUser();
  const activeEmail = session.email || '';

  const [applications, setApplications] = useState<TrackedItem[]>([]);
  const [complianceRequests, setComplianceRequests] = useState<ApplicationComplianceItem[]>([]);
  const [grantOverview, setGrantOverview] = useState<CitizenGrantOverviewData | null>(null);
  const [grantReleases, setGrantReleases] = useState<CitizenGrantReleaseItem[]>([]);
  const [verificationResult, setVerificationResult] = useState<CitizenVerificationStatusResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<TransactionTabKey>('All');

  useEffect(() => {
    const normalized = (routeTab || '').toLowerCase().trim();
    if (normalized === 'action_needed' || normalized === 'action-needed') {
      setSelectedTab('Action Needed');
    } else if (normalized === 'in_progress' || normalized === 'in-progress') {
      setSelectedTab('In Progress');
    } else if (normalized === 'history') {
      setSelectedTab('History');
    }
  }, [routeTab]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [showFilterBar, setShowFilterBar] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bottom sheet state
  const [selectedApp, setSelectedApp] = useState<MergedTrackedItem | null>(null);
  const [complianceTarget, setComplianceTarget] = useState<{
    item: MergedTrackedItem;
    request?: ApplicationComplianceItem | null;
    reason?: string | null;
  } | null>(null);
  const [isGrantActionOpen, setIsGrantActionOpen] = useState(false);
  const [activeVoucher, setActiveVoucher] = useState<GrantClaimVoucherData | null>(null);
  const [pressedCardId, setPressedCardId] = useState<string | null>(null);

  // Merge Grant (REL-...) records into their matching parent (APP-...) card
  const mergedApplications = useMemo<MergedTrackedItem[]>(() => {
    const normalizePeriodKey = (p?: string | null) =>
      (p || '')
        .toLowerCase()
        .replace(/\ba\.?y\.?\s*/g, '')
        .replace(/\bsemester\b/g, 'sem')
        .replace(/[•·—-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const isTerminalGrantStatus = (statusText: string) => {
      const s = statusText.toLowerCase();
      return (
        (s.includes('complet') ||
          s.includes('releas') ||
          s.includes('disburs') ||
          s.includes('paid') ||
          s.includes('settl')) &&
        !s.includes('for release') &&
        !s.includes('schedul') &&
        !s.includes('ready for claim')
      );
    };

    const parents: MergedTrackedItem[] = [];
    const grants: TrackedItem[] = [];

    for (const app of applications) {
      const typeLower = (app.type || '').toLowerCase();
      const codeUpper = (app.code || app.id || '').toUpperCase();
      const titleLower = (app.serviceTitle || '').toLowerCase();
      const statusText = `${app.status || ''} ${app.displayStatus || ''}`;
      const statusLower = statusText.toLowerCase();
      const isGrantRow =
        typeLower.includes('grant') ||
        typeLower.includes('disbursal') ||
        codeUpper.startsWith('REL-') ||
        codeUpper.startsWith('GRA-') ||
        titleLower.includes('financial assistance & grant');

      const isActionableVoucherRelease =
        codeUpper.startsWith('REL-') &&
        (statusLower.includes('ready for claim') || statusLower.includes('schedul'));

      if (isGrantRow && !isActionableVoucherRelease) {
        grants.push(app);
      } else {
        parents.push({ ...app, attachedGrant: null });
      }
    }

    for (const grant of grants) {
      const targetKey = normalizePeriodKey(grant.details?.academic_period);
      const match =
        parents.find(
          (p) =>
            (p.type || '').toLowerCase().includes('renewal') &&
            targetKey !== '' &&
            normalizePeriodKey(p.details?.academic_period) === targetKey
        ) ||
        parents.find(
          (p) =>
            targetKey !== '' &&
            normalizePeriodKey(p.details?.academic_period) === targetKey
        ) ||
        parents.find((p) => (p.domain || p.domainId || 'education') === 'education') ||
        parents[0];

      if (match && !match.attachedGrant) {
        match.attachedGrant = grant;
      } else if (!match) {
        parents.push({ ...grant, attachedGrant: null });
      }
    }

    // Merge active scholarship with pending/in-progress grant requirements from grantOverview
    const grantAppStatus = grantOverview?.application?.grant_status || '';
    const needsGrantAction = Boolean(
      grantOverview?.eligible &&
        (!grantOverview.has_existing_application ||
          grantAppStatus === 'Draft' ||
          grantAppStatus === 'For Compliance')
    );
    const hasInProgressGrant = Boolean(
      grantOverview?.eligible &&
        grantOverview.has_existing_application &&
        grantAppStatus &&
        !isTerminalGrantStatus(grantAppStatus) &&
        !needsGrantAction
    );

    if ((needsGrantAction || hasInProgressGrant) && grantOverview) {
      const grantApp = grantOverview.application;
      const periodLabel = grantApp
        ? `AY ${grantApp.academic_year} · ${grantApp.academic_term}`
        : grantOverview.current_academic_period
        ? `AY ${grantOverview.current_academic_period.academic_year} · ${grantOverview.current_academic_period.term}`
        : undefined;

      const isActiveScholarshipParent = (p: MergedTrackedItem) => {
        const domain = p.domain || p.domainId || 'education';
        if (domain !== 'education') return false;
        if (p.attachedGrant && isTerminalGrantStatus(`${p.attachedGrant.status || ''} ${p.attachedGrant.displayStatus || ''}`)) {
          return false;
        }
        const codeUpper = (p.code || p.id || '').toUpperCase();
        const typeLower = (p.type || '').toLowerCase();
        if (
          codeUpper.startsWith('REL-') ||
          codeUpper.startsWith('GRA-') ||
          typeLower.includes('grant') ||
          typeLower.includes('disbursal')
        ) {
          return false;
        }
        const statusLower = `${p.status || ''} ${p.displayStatus || ''}`.toLowerCase();
        return !(
          statusLower.includes('reject') ||
          statusLower.includes('disapprov') ||
          statusLower.includes('cancel') ||
          statusLower.includes('withdraw') ||
          statusLower.includes('declin')
        );
      };

      const targetIdx = parents.findIndex(
        (p) =>
          isActiveScholarshipParent(p) &&
          (p.code || '').toUpperCase().startsWith('APP-')
      );
      const fallbackIdx =
        targetIdx >= 0 ? targetIdx : parents.findIndex(isActiveScholarshipParent);

      const updateStagesForPendingGrant = (
        item: MergedTrackedItem,
        isWarning: boolean
      ): Record<string, any> | undefined => {
        const rawStages = Array.isArray((item as any).stages)
          ? (item as any).stages
          : Array.isArray((item.details as any)?.stages)
          ? (item.details as any).stages
          : null;
        if (!rawStages || rawStages.length < 2) return undefined;
        return rawStages.map((s: any, idx: number) => {
          const isLast = idx === rawStages.length - 1;
          return {
            ...s,
            is_completed: !isLast,
            is_current: isLast,
            is_warning: isLast && isWarning,
          };
        });
      };

      if (needsGrantAction) {
        const isForCompliance = grantAppStatus === 'For Compliance';
        const rawInstType =
          grantApp?.institution_type ||
          grantOverview.institution?.institution_type ||
          (grantOverview.scholar as any)?.institution_type ||
          (grantOverview.scholar as any)?.school_type;
        const isPrivateSchool = String(rawInstType || '').trim().toLowerCase() === 'private';
        const remarks =
          grantApp?.hold_explanation ||
          (grantApp?.documents || [])
            .filter((d) => d.review_remarks)
            .map((d) => `${d.document_type}: ${d.review_remarks}`)
            .join(' · ') ||
          undefined;
        const grantReason = isForCompliance
          ? remarks ||
            (isPrivateSchool
              ? 'Please re-upload the flagged COR or SOA document.'
              : 'Please re-upload your flagged COR document.')
          : isPrivateSchool
          ? 'Upload your Certificate of Registration (COR) and Statement of Account (SOA) to start your grant payout.'
          : 'Upload your Certificate of Registration (COR) to start your grant payout.';
        const nextStatus = isForCompliance ? 'For Compliance' : 'Action Required';

        if (fallbackIdx >= 0) {
          const target = parents[fallbackIdx];
          const updatedStages = updateStagesForPendingGrant(target, true);
          parents[fallbackIdx] = {
            ...target,
            isGrantAction: true,
            status: nextStatus,
            displayStatus: nextStatus,
            updatedAt: grantApp?.submitted_at || grantApp?.created_at || target.updatedAt,
            ...(updatedStages ? { stages: updatedStages } : {}),
            details: {
              ...target.details,
              academic_period: target.details?.academic_period || periodLabel,
              reason: grantReason,
              ...(updatedStages && (target.details as any)?.stages
                ? { stages: updatedStages }
                : {}),
            } as any,
          };
        } else {
          const grantCode =
            grantApp?.grant_application_code || (isPrivateSchool ? 'COR & SOA' : 'COR');
          parents.unshift({
            id: '__GRANT_ACTION__',
            code: grantCode,
            type: 'Scholarship Grant',
            serviceTitle: 'Scholarship Grant Requirements',
            domainId: 'education',
            domain: 'education',
            status: nextStatus,
            displayStatus: nextStatus,
            isGrantAction: true,
            createdAt: grantApp?.created_at || new Date().toISOString(),
            updatedAt: grantApp?.submitted_at || grantApp?.created_at || new Date().toISOString(),
            details: {
              academic_period: periodLabel,
              reference_number: grantCode,
              reason: grantReason,
            } as any,
            attachedGrant: null,
          });
        }
      } else if (hasInProgressGrant && fallbackIdx >= 0) {
        const target = parents[fallbackIdx];
        const targetBucket = classifyTransactionBucket(target);
        if (targetBucket === 'history' || target.attachedGrant) {
          const updatedStages = updateStagesForPendingGrant(target, false);
          parents[fallbackIdx] = {
            ...target,
            // Preserve approved scholarship progress at Grant Release stage instead of regressing to Submitted (Step 1)
            status: 'For Release',
            displayStatus:
              grantAppStatus.toLowerCase() === 'submitted' ? 'In Progress' : grantAppStatus,
            updatedAt: grantApp?.submitted_at || grantApp?.created_at || target.updatedAt,
            ...(updatedStages ? { stages: updatedStages } : {}),
            details: {
              ...target.details,
              academic_period: target.details?.academic_period || periodLabel,
              ...(updatedStages && (target.details as any)?.stages
                ? { stages: updatedStages }
                : {}),
            } as any,
          };
        }
      }
    }

    // Ensure any parent with an active (non-terminal) attachedGrant does not stay in History/Completed
    for (let i = 0; i < parents.length; i++) {
      const p = parents[i];
      if (!p.attachedGrant || p.isGrantAction) continue;
      const grantStatusText = `${p.attachedGrant.status || ''} ${p.attachedGrant.displayStatus || ''}`;
      if (!isTerminalGrantStatus(grantStatusText) && classifyTransactionBucket(p) === 'history') {
        const rawStages = Array.isArray((p as any).stages)
          ? (p as any).stages
          : Array.isArray((p.details as any)?.stages)
          ? (p.details as any).stages
          : null;
        const updatedStages =
          rawStages && rawStages.length >= 2
            ? rawStages.map((s: any, idx: number) => ({
                ...s,
                is_completed: idx < rawStages.length - 1,
                is_current: idx === rawStages.length - 1,
                is_warning: false,
              }))
            : undefined;
        parents[i] = {
          ...p,
          status: 'For Release',
          displayStatus: 'In Progress',
          updatedAt: p.attachedGrant.updatedAt || p.updatedAt,
          ...(updatedStages ? { stages: updatedStages } : {}),
          details: {
            ...p.details,
            ...(updatedStages && (p.details as any)?.stages ? { stages: updatedStages } : {}),
          } as any,
        };
      }
    }

    return parents;
  }, [applications, grantOverview]);

  // Actionable compliance requests from Education Compliance API
  const pendingComplianceMap = useMemo(() => {
    const map = new Map<string, ApplicationComplianceItem>();
    for (const req of complianceRequests) {
      const statusLower = (req.status || '').toLowerCase();
      if (statusLower === 'pending' || statusLower === 'overdue') {
        if (req.compliance_code) map.set(req.compliance_code.toUpperCase(), req);
        map.set(`APP_ID_${req.application_id}`, req);
      }
    }
    return map;
  }, [complianceRequests]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(['All']);
    mergedApplications.forEach((app) => {
      if (app.domain) depts.add(app.domain);
      else if (app.domainId) depts.add(app.domainId);
    });
    return Array.from(depts);
  }, [mergedApplications]);

  const fetchApplications = useCallback(async () => {
    try {
      const currentSession = AuthService.getCurrentUser();
      const [data, compData, overviewData, releasesData, verifData] = await Promise.all([
        CivicApiService.getTrackedItems(),
        fetchApplicationCompliance().catch(() => null),
        fetchCitizenGrantOverview().catch(() => null),
        fetchCitizenGrantReleases().catch(() => null),
        !currentSession.isGuest
          ? CitizenVerificationService.getVerificationStatus(
              currentSession.citizen_user_id,
              currentSession.email
            ).catch(() => null)
          : Promise.resolve(null),
      ]);

      if (compData?.compliance_requests) {
        setComplianceRequests(compData.compliance_requests);
      }

      if (overviewData !== null) {
        setGrantOverview(overviewData);
        await setCachedData(CACHE_KEYS.CITIZEN_GRANT_OVERVIEW, overviewData);
      } else {
        const cachedOverview = await getCachedData<CitizenGrantOverviewData>(
          CACHE_KEYS.CITIZEN_GRANT_OVERVIEW
        );
        if (cachedOverview?.data) {
          setGrantOverview(cachedOverview.data);
        }
      }

      if (releasesData !== null) {
        setGrantReleases(releasesData);
        await setCachedData(CACHE_KEYS.CITIZEN_GRANT_RELEASE, releasesData);
      } else {
        const cachedReleases = await getCachedData<CitizenGrantReleaseItem[]>(
          CACHE_KEYS.CITIZEN_GRANT_RELEASE
        );
        if (cachedReleases?.data) {
          setGrantReleases(cachedReleases.data);
        }
      }

      if (verifData && verifData.verification_status && verifData.verification_status !== 'Not_Submitted') {
        setVerificationResult(verifData);
        await setCachedData(CACHE_KEYS.VERIFICATION_DATA, verifData);
      } else if (verifData === null) {
        const cachedVerif = await getCachedData<CitizenVerificationStatusResult>(
          CACHE_KEYS.VERIFICATION_DATA
        );
        if (cachedVerif?.data) {
          setVerificationResult(cachedVerif.data);
        }
      } else {
        setVerificationResult(verifData);
      }

      if (data !== null) {
        setApplications(data);
        await setCachedData(CACHE_KEYS.TRACKER_ITEMS, data);
        void markTrackerItemsSeen(data);
        setIsError(false);
        setIsOffline(false);
      } else {
        const [cached, cachedOverview, cachedReleases, cachedVerif] = await Promise.all([
          getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS),
          getCachedData<CitizenGrantOverviewData>(CACHE_KEYS.CITIZEN_GRANT_OVERVIEW),
          getCachedData<CitizenGrantReleaseItem[]>(CACHE_KEYS.CITIZEN_GRANT_RELEASE),
          getCachedData<CitizenVerificationStatusResult>(CACHE_KEYS.VERIFICATION_DATA),
        ]);
        if (cachedOverview?.data) setGrantOverview(cachedOverview.data);
        if (cachedReleases?.data) setGrantReleases(cachedReleases.data);
        if (cachedVerif?.data) setVerificationResult(cachedVerif.data);

        if (cached?.data && cached.data.length > 0) {
          setApplications(cached.data);
          setIsOffline(true);
          setIsError(false);
        } else {
          setApplications([]);
          setIsError(true);
        }
      }
    } catch {
      const [cached, cachedReleases, cachedVerif] = await Promise.all([
        getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS),
        getCachedData<CitizenGrantReleaseItem[]>(CACHE_KEYS.CITIZEN_GRANT_RELEASE),
        getCachedData<CitizenVerificationStatusResult>(CACHE_KEYS.VERIFICATION_DATA),
      ]);
      if (cachedReleases?.data) setGrantReleases(cachedReleases.data);
      if (cachedVerif?.data) setVerificationResult(cachedVerif.data);

      if (cached?.data && cached.data.length > 0) {
        setApplications(cached.data);
        setIsOffline(true);
        setIsError(false);
      } else {
        setApplications([]);
        setIsError(true);
      }
    }
  }, []);

  const { isNetworkOffline } = useNetworkRecovery(fetchApplications);
  const { runWithLock } = usePressLock();

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      let hasCachedData = false;
      try {
        const [cached, cachedOverview, cachedReleases, cachedVerif] = await Promise.all([
          getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS),
          getCachedData<CitizenGrantOverviewData>(CACHE_KEYS.CITIZEN_GRANT_OVERVIEW),
          getCachedData<CitizenGrantReleaseItem[]>(CACHE_KEYS.CITIZEN_GRANT_RELEASE),
          getCachedData<CitizenVerificationStatusResult>(CACHE_KEYS.VERIFICATION_DATA),
        ]);
        if (!isMounted) return;
        if (cachedOverview?.data) setGrantOverview(cachedOverview.data);
        if (cachedReleases?.data) setGrantReleases(cachedReleases.data);
        if (cachedVerif?.data) setVerificationResult(cachedVerif.data);
        if (cached?.data && cached.data.length > 0) {
          setApplications(cached.data);
          hasCachedData = true;
          setIsLoading(false);
        }
      } catch (err) {
        console.warn('[HandledFallback]', err);
      }

      if (!hasCachedData && isMounted) {
        setIsLoading(true);
      }
      try {
        await fetchApplications();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    loadData();

    return () => {
      isMounted = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [activeEmail, fetchApplications]);

  useFocusEffect(
    useCallback(() => {
      void fetchApplications();
    }, [fetchApplications])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchApplications();
    setIsRefreshing(false);
  };

  const filteredAndSortedApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = mergedApplications.filter((app) => {
      const appDomain = app.domain || app.domainId || 'education';
      const matchesDeptFilter = selectedDepartment === 'All' || appDomain === selectedDepartment;

      const matchesQuery =
        query === '' ||
        app.id.toLowerCase().includes(query) ||
        app.code.toLowerCase().includes(query) ||
        app.serviceTitle.toLowerCase().includes(query) ||
        (app.details?.reference_number?.toLowerCase().includes(query) ?? false) ||
        ((app.details as any)?.reason?.toLowerCase().includes(query) ?? false) ||
        (app.attachedGrant?.code?.toLowerCase().includes(query) ?? false);

      return matchesDeptFilter && matchesQuery;
    });

    return [...list].sort((a, b) => {
      const tA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return sortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [mergedApplications, searchQuery, selectedDepartment, sortOrder]);

  const groupedBuckets = useMemo(() => {
    const actionNeeded: MergedTrackedItem[] = [];
    const inProgress: MergedTrackedItem[] = [];
    const history: MergedTrackedItem[] = [];

    for (const item of filteredAndSortedApps) {
      const codeUpper = (item.code || item.id || '').toUpperCase();
      const statusLower = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
      const hasPendingCompliance =
        pendingComplianceMap.has(codeUpper) ||
        (item.raw_id ? pendingComplianceMap.has(`APP_ID_${item.raw_id}`) : false);
      const isReadyForClaim = statusLower.includes('ready for claim');

      const bucket =
        item.isGrantAction || hasPendingCompliance || isReadyForClaim
          ? 'action_needed'
          : classifyTransactionBucket(item);

      if (bucket === 'action_needed') actionNeeded.push(item);
      else if (bucket === 'in_progress') inProgress.push(item);
      else history.push(item);
    }

    // Surface Citizen Verification when status !== 'Not_Submitted'
    const vStatus = verificationResult?.verification_status;
    if (verificationResult && vStatus && vStatus !== 'Not_Submitted') {
      const vData = verificationResult.data || {};
      const vCode =
        verificationResult.citizen_id_number ||
        vData.citizen_id_number ||
        'KYC-VERIFICATION';
      const vReason =
        verificationResult.admin_action_notes ||
        vData.admin_action_notes ||
        verificationResult.rejection_reason ||
        vData.rejection_reason ||
        undefined;
      const vCreatedAt = vData.submitted_at || vData.created_at || new Date().toISOString();
      const vUpdatedAt = vData.reviewed_at || vData.updated_at || vCreatedAt;

      const query = searchQuery.trim().toLowerCase();
      const matchesDept = selectedDepartment === 'All' || selectedDepartment === 'identity';
      const matchesSearch =
        query === '' ||
        'resident identity verification'.includes(query) ||
        'civil registry'.includes(query) ||
        vCode.toLowerCase().includes(query);

      if (matchesDept && matchesSearch) {
        const isAction = vStatus === 'Returned_For_Correction' || vStatus === 'Rejected';
        const isApproved = vStatus === 'Approved';
        const mappedStatus = isApproved
          ? 'Completed'
          : isAction
          ? 'Action Required'
          : 'Under Review';

        const verifItem: MergedTrackedItem = {
          id: '__CITIZEN_VERIFICATION__',
          code: vCode,
          type: 'Citizen Verification',
          serviceTitle: 'Resident Identity Verification',
          domainId: 'identity',
          domain: 'identity',
          status: mappedStatus,
          displayStatus: isApproved
            ? 'Completed'
            : vStatus === 'Returned_For_Correction'
            ? 'Action Needed'
            : vStatus === 'Rejected'
            ? 'Action Needed'
            : vStatus === 'Pending'
            ? 'Pending'
            : 'Under Review',
          createdAt: vCreatedAt,
          updatedAt: vUpdatedAt,
          details: {
            department: 'Civil Registry',
            reference_number: vCode,
            reason: isAction
              ? vReason || 'Please review and resubmit your valid ID and selfie.'
              : undefined,
          } as any,
          attachedGrant: null,
        };

        if (isAction) actionNeeded.push(verifItem);
        else if (isApproved) history.push(verifItem);
        else inProgress.push(verifItem);
      }
    }

    return { actionNeeded, inProgress, history };
  }, [filteredAndSortedApps, pendingComplianceMap, searchQuery, selectedDepartment, verificationResult]);

  // Keep bottom Transaction tab badge synced with total unfiltered Action Needed count
  const totalActionNeededCount = useMemo(() => {
    let count = 0;
    for (const item of mergedApplications) {
      const codeUpper = (item.code || item.id || '').toUpperCase();
      const statusLower = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
      const hasPendingCompliance =
        pendingComplianceMap.has(codeUpper) ||
        (item.raw_id ? pendingComplianceMap.has(`APP_ID_${item.raw_id}`) : false);
      const isReadyForClaim = statusLower.includes('ready for claim');
      if (
        item.isGrantAction ||
        hasPendingCompliance ||
        isReadyForClaim ||
        classifyTransactionBucket(item) === 'action_needed'
      ) {
        count += 1;
      }
    }
    const vStatus = verificationResult?.verification_status;
    if (vStatus === 'Returned_For_Correction' || vStatus === 'Rejected') {
      count += 1;
    }
    return count;
  }, [mergedApplications, pendingComplianceMap, verificationResult]);

  useEffect(() => {
    if (!isLoading) {
      setActionNeededBadgeCount(totalActionNeededCount);
    }
  }, [isLoading, totalActionNeededCount]);

  const handleCopyReference = (code: string, id: string) => {
    Clipboard.setString(code);
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const findMatchingComplianceRequest = (item: MergedTrackedItem): ApplicationComplianceItem | null => {
    const codeUpper = (item.code || item.id || '').toUpperCase();
    if (pendingComplianceMap.has(codeUpper)) {
      return pendingComplianceMap.get(codeUpper) || null;
    }
    if (item.raw_id && pendingComplianceMap.has(`APP_ID_${item.raw_id}`)) {
      return pendingComplianceMap.get(`APP_ID_${item.raw_id}`) || null;
    }
    return null;
  };

  const handleCardPress = (item: MergedTrackedItem, bucket: TransactionBucket) => {
    runWithLock(() => {
      if (item.id === '__GRANT_ACTION__' || item.isGrantAction) {
        setIsGrantActionOpen(true);
        return;
      }

      if (item.id === '__CITIZEN_VERIFICATION__') {
        if (bucket === 'action_needed') {
          router.push('/(auth)/verify-citizen' as any);
        } else {
          setSelectedApp(item);
        }
        return;
      }

      const codeUpper = (item.code || item.id || '').toUpperCase();
      const statusLower = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
      const isActiveRelease =
        (codeUpper.startsWith('REL-') || (item.type || '').toLowerCase().includes('grant')) &&
        (statusLower.includes('schedul') ||
          statusLower.includes('for release') ||
          statusLower.includes('ready for claim'));

      if (isActiveRelease) {
        const matchedRelease =
          grantReleases.find(
            (r) =>
              r.release_code?.toUpperCase() === codeUpper ||
              (item.raw_id && r.grant_release_id === item.raw_id)
          ) || grantReleases[0];

        const f2fComp = matchedRelease?.components?.find((c) => c.f2f_schedule);
        const sched = f2fComp?.f2f_schedule;
        if (sched && (sched.qr_claim_payload || sched.claim_reference)) {
          setActiveVoucher({
            qrValue: sched.qr_claim_payload || sched.claim_reference || matchedRelease.release_code,
            claimRef: sched.claim_reference,
            releaseCode: matchedRelease.release_code,
            claimStatus: sched.claim_status,
            isReleased: sched.claim_status === 'Released',
            amount: f2fComp?.amount ?? matchedRelease.authorized_amount,
            venueName: sched.venue_name,
            venueAddress: sched.complete_address,
            releaseDate: sched.release_date,
            timeWindow: formatGrantTimeWindow(sched.start_time, sched.end_time),
          });
          return;
        }
      }

      if (bucket === 'action_needed') {
        const matchedReq = findMatchingComplianceRequest(item);
        const reason =
          matchedReq?.instructions ||
          matchedReq?.target_document?.review_remarks ||
          getTransactionReason(item);
        setComplianceTarget({ item, request: matchedReq, reason });
        return;
      }
      setSelectedApp(item);
    });
  };

  const selectedDetailRows = useMemo(() => {
    if (!selectedApp?.details) return [];
    const d = selectedApp.details;
    const rows: { label: string; value: string; copyValue?: string }[] = [];
    if (d.reference_number) {
      rows.push({ label: 'Reference Number', value: d.reference_number, copyValue: d.reference_number });
    }
    if (d.department) rows.push({ label: 'Department', value: d.department });
    if (d.office) rows.push({ label: 'Office', value: d.office });
    if (d.academic_period) rows.push({ label: 'Academic Period', value: d.academic_period });
    if (d.priority) {
      rows.push({
        label: 'Priority',
        value: d.priority.charAt(0).toUpperCase() + d.priority.slice(1),
      });
    }
    if (d.estimated_completion) {
      rows.push({ label: 'Est. Completion', value: formatDate(d.estimated_completion, d.estimated_completion.split(' ')[0]) });
    }
    return rows;
  }, [selectedApp]);

  const selectedDomain = selectedApp ? (selectedApp.domain || selectedApp.domainId || 'education') : 'education';
  const selectedModuleRoute = MODULE_ROUTES[selectedDomain];
  const selectedWorkflow = useMemo(
    () => (selectedApp ? resolveWorkflowProgress(selectedApp) : null),
    [selectedApp]
  );

  const getProgressBarColor = (tone: ResolvedWorkflow['tone']) => {
    switch (tone) {
      case 'success':
        return isDarkMode ? '#22C55E' : '#16A34A';
      case 'danger':
        return isDarkMode ? '#F87171' : '#DC2626';
      case 'warning':
        return isDarkMode ? '#FBBF24' : '#D97706';
      default:
        return palette.accent;
    }
  };

  const getSegmentStepColor = (state: ResolvedWorkflow['stages'][number]['state']) => {
    switch (state) {
      case 'done':
        return isDarkMode ? '#22C55E' : '#16A34A';
      case 'active':
        return isDarkMode ? (isNeutralDark ? palette.accent : '#60A5FA') : '#1E3A8A';
      case 'danger':
      case 'warning':
        return isDarkMode ? '#F87171' : '#DC2626';
      default:
        return isDarkMode
          ? isNeutralDark
            ? palette.surfaceElevated
            : '#1E293B'
          : '#E2E8F0';
    }
  };

  const renderTransactionCard = (item: MergedTrackedItem, bucket: TransactionBucket) => {
    const workflow = resolveWorkflowProgress(item);
    const pill = getSemanticPillPresentation(item, bucket, isDarkMode, isNeutralDark);
    const isPressed = pressedCardId === item.id;
    const appDomain = item.domain || item.domainId || 'education';
    const deptLabel = getDepartmentLabel(appDomain);
    const displayCode = item.details?.reference_number || item.code || item.id;
    const currentStageObj =
      workflow.stages[Math.min(workflow.currentStageNumber - 1, workflow.stages.length - 1)];
    const currentStageName = currentStageObj?.shortLabel || currentStageObj?.title || 'In Review';

    const matchedReq = bucket === 'action_needed' ? findMatchingComplianceRequest(item) : null;
    const inlineReason =
      bucket === 'action_needed' || pill.label === 'Rejected'
        ? matchedReq?.instructions || matchedReq?.target_document?.review_remarks || getTransactionReason(item)
        : null;

    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.txCard,
          isDarkMode && styles.darkTxCard,
          isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
          isPressed &&
            (isNeutralDark
              ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
              : isDarkMode
              ? styles.darkTxCardPressed
              : styles.txCardPressed),
        ]}
        onPress={() => handleCardPress(item, bucket)}
        onPressIn={() => setPressedCardId(item.id)}
        onPressOut={() => setPressedCardId(null)}
        activeOpacity={0.9}
      >
        {/* Top Row: Left monochrome icon + Title & Dept/REF + Right Chevron */}
        <View style={styles.txCardTopRow}>
          <View style={styles.txCardIconWrap}>
            <AppIcon
              name={getDomainIconName(appDomain, item.type)}
              size={20}
              color={palette.accent}
            />
          </View>

          <View style={styles.txCardTitleCol}>
            <Text
              numberOfLines={1}
              style={[
                styles.txCardTitle,
                isDarkMode && styles.darkTxCardTitle,
                isNeutralDark && { color: palette.text },
              ]}
            >
              {item.serviceTitle}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.txCardMeta,
                isDarkMode && styles.darkTxCardMeta,
                isNeutralDark && { color: palette.textMuted },
              ]}
            >
              {deptLabel} · {displayCode}
            </Text>
          </View>

          <ChevronRight
            size={16}
            color={isDarkMode ? palette.textMuted : '#64748B'}
          />
        </View>

        {/* Step X of Y + Segmented Progress Bar */}
        <View style={styles.txProgressSection}>
          <Text
            numberOfLines={1}
            style={[
              styles.txProgressLabel,
              isDarkMode && styles.darkTxProgressLabel,
              isNeutralDark && { color: palette.textSecondary },
            ]}
          >
            Step {workflow.currentStageNumber} of {workflow.totalStages}: {currentStageName}
          </Text>
          <View style={styles.segmentedBarRow}>
            {workflow.stages.map((stage) => (
              <View
                key={`${item.id}-${stage.key}`}
                style={[
                  styles.segmentedBarStep,
                  { backgroundColor: getSegmentStepColor(stage.state) },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Inline soft-red Reason box for rejected / non-compliant items */}
        {inlineReason ? (
          <View style={[styles.reasonBox, isDarkMode && styles.darkReasonBox]}>
            <Text style={[styles.reasonText, isDarkMode && styles.darkReasonText]} numberOfLines={2}>
              <Text style={{ fontWeight: '700' }}>Reason: </Text>
              {inlineReason}
            </Text>
          </View>
        ) : null}

        {/* Footer Row: Updated Date + Semantic Pill */}
        <View
          style={[
            styles.txCardFooterRow,
            isDarkMode && styles.darkTxCardFooterRow,
            isNeutralDark && { borderTopColor: palette.divider },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.updatedDateText,
              { flex: 1 },
              isDarkMode && styles.darkUpdatedDateText,
              isNeutralDark && { color: palette.textMuted },
            ]}
          >
            Updated {formatDate(item.updatedAt || item.createdAt, 'Recently')}
            {item.attachedGrant?.details?.total_amount
              ? (() => {
                  const gs = `${item.attachedGrant.status || ''} ${item.attachedGrant.displayStatus || ''}`.toLowerCase();
                  const isPreApproval =
                    gs.includes('submit') ||
                    gs.includes('under review') ||
                    gs.includes('in review') ||
                    gs.includes('pending') ||
                    gs.includes('verif') ||
                    gs.includes('draft') ||
                    gs.includes('complian') ||
                    gs.includes('action required');
                  if (isPreApproval) return '';
                  const isReleased =
                    (gs.includes('complet') ||
                      gs.includes('releas') ||
                      gs.includes('disburs') ||
                      gs.includes('paid') ||
                      gs.includes('settl')) &&
                    !gs.includes('for release') &&
                    !gs.includes('schedul') &&
                    !gs.includes('ready for claim');
                  return ` · ${formatCurrency(item.attachedGrant.details.total_amount)} ${isReleased ? 'released' : 'grant'}`;
                })()
              : ''}
          </Text>

          <View
            style={[
              styles.semanticPill,
              { backgroundColor: pill.bg, borderColor: pill.border },
            ]}
          >
            <Text style={[styles.semanticPillText, { color: pill.text }]}>
              {pill.label}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSection = (
    title: string,
    subtitle: string,
    items: MergedTrackedItem[],
    bucket: TransactionBucket,
    showViewAll?: boolean
  ) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, isDarkMode && styles.darkSectionTitle, isNeutralDark && { color: palette.text }]}>{title}</Text>
            <Text style={[styles.sectionSubtitle, isDarkMode && styles.darkSectionSubtitle, isNeutralDark && { color: palette.textMuted }]}>
              {subtitle}
            </Text>
          </View>
          {showViewAll ? (
            <TouchableOpacity onPress={() => setSelectedTab('History')} hitSlop={8}>
              <Text
                style={[
                  styles.sectionViewAllText,
                  isDarkMode && styles.darkSectionViewAllText,
                  isNeutralDark && { color: palette.accent },
                ]}
              >
                View All
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.appsStack}>
          {items.map((item) => renderTransactionCard(item, bucket))}
        </View>
      </View>
    );
  };

  const totalBucketCount =
    groupedBuckets.actionNeeded.length +
    groupedBuckets.inProgress.length +
    groupedBuckets.history.length;

  const visibleCount =
    selectedTab === 'All'
      ? totalBucketCount
      : selectedTab === 'Action Needed'
      ? groupedBuckets.actionNeeded.length
      : selectedTab === 'In Progress'
      ? groupedBuckets.inProgress.length
      : groupedBuckets.history.length;

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer, isNeutralDark && { backgroundColor: palette.bg }]}>
      {/* Pinned Sub-Header below the global Civentral HeaderBar */}
      <View
        style={[
          styles.pinnedSubHeader,
          isDarkMode && styles.darkPinnedSubHeader,
          isNeutralDark && { backgroundColor: palette.bg, borderBottomColor: palette.divider },
        ]}
      >
        <Text style={[styles.subHeaderTitle, isDarkMode && styles.darkSubHeaderTitle, isNeutralDark && { color: palette.text }]}>
          Transactions
        </Text>

        {/* Search Bar + Filter/Sort Icon Button */}
        <View style={styles.searchFilterRow}>
          <View
            style={[
              styles.searchBoxCompact,
              isDarkMode && styles.darkSearchBoxCompact,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Search size={16} color={isDarkMode ? palette.textMuted : '#64748B'} />
            <TextInput
              style={[styles.searchInput, isDarkMode && styles.darkSearchInput, isNeutralDark && { color: palette.text }]}
              placeholder="Search reference, program, or dept..."
              placeholderTextColor={isDarkMode ? (isNeutralDark ? palette.textMuted : '#64748B') : '#94A3B8'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn} hitSlop={8}>
                <X size={14} color={isDarkMode ? palette.textMuted : '#64748B'} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={[
              styles.filterSortBtn,
              isDarkMode && styles.darkFilterSortBtn,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
              (showFilterBar || selectedDepartment !== 'All' || sortOrder === 'oldest') &&
                (isNeutralDark
                  ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
                  : isDarkMode
                  ? styles.darkFilterSortBtnActive
                  : styles.filterSortBtnActive),
            ]}
            onPress={() => setShowFilterBar((prev) => !prev)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Filter or sort transactions"
          >
            <Funnel
              size={16}
              color={
                showFilterBar || selectedDepartment !== 'All' || sortOrder === 'oldest'
                  ? palette.accent
                  : isDarkMode
                  ? palette.textSecondary
                  : '#475569'
              }
            />
          </TouchableOpacity>
        </View>

        {/* Optional Compact Filter / Sort Drawer */}
        {showFilterBar ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.filterScroll, { paddingBottom: 10 }]}
          >
            <TouchableOpacity
              style={[
                styles.filterPill,
                isDarkMode && styles.darkFilterPill,
                isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
                sortOrder === 'oldest' &&
                  (isNeutralDark
                    ? { backgroundColor: palette.accentFill, borderColor: palette.accentFill }
                    : isDarkMode
                    ? styles.darkFilterPillActive
                    : styles.filterPillActive),
              ]}
              onPress={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterPillText,
                  isDarkMode && styles.darkFilterPillText,
                  isNeutralDark && { color: palette.textSecondary },
                  sortOrder === 'oldest' &&
                    (isNeutralDark
                      ? { color: palette.accentText, fontWeight: '700' }
                      : isDarkMode
                      ? styles.darkFilterPillTextActive
                      : styles.filterPillTextActive),
                ]}
              >
                Sort: {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
              </Text>
            </TouchableOpacity>

            {availableDepartments.length > 2
              ? availableDepartments.map((dept) => {
                  const isSelected = selectedDepartment === dept;
                  return (
                    <TouchableOpacity
                      key={dept}
                      style={[
                        styles.filterPill,
                        isDarkMode && styles.darkFilterPill,
                        isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
                        isSelected &&
                          (isNeutralDark
                            ? { backgroundColor: palette.accentFill, borderColor: palette.accentFill }
                            : isDarkMode
                            ? styles.darkFilterPillActive
                            : styles.filterPillActive),
                      ]}
                      onPress={() => setSelectedDepartment(dept)}
                      activeOpacity={0.8}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.filterPillText,
                          isDarkMode && styles.darkFilterPillText,
                          isNeutralDark && { color: palette.textSecondary },
                          isSelected &&
                            (isNeutralDark
                              ? { color: palette.accentText, fontWeight: '700' }
                              : isDarkMode
                              ? styles.darkFilterPillTextActive
                              : styles.filterPillTextActive),
                        ]}
                      >
                        {getDepartmentLabel(dept)}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              : null}
          </ScrollView>
        ) : null}

        {/* Underline Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.underlineTabsRow}
        >
          {TRANSACTION_TABS.map((tab) => {
            const isActive = selectedTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setSelectedTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                style={[
                  styles.underlineTabBtn,
                  isActive &&
                    (isNeutralDark
                      ? { borderBottomColor: palette.accent }
                      : isDarkMode
                      ? styles.darkUnderlineTabBtnActive
                      : styles.underlineTabBtnActive),
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.underlineTabText,
                    isDarkMode && styles.darkUnderlineTabText,
                    isNeutralDark && { color: palette.textMuted },
                    isActive &&
                      (isNeutralDark
                        ? { color: palette.accent, fontWeight: '700' }
                        : isDarkMode
                        ? styles.darkUnderlineTabTextActive
                        : styles.underlineTabTextActive),
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Scrollable Body */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 14, paddingBottom: Math.max(insets.bottom, 12) + 108 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={palette.accent}
          />
        }
      >
        <OfflineNotice
          visible={isOffline || isNetworkOffline}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          style={{ marginBottom: 12 }}
        />

        {isLoading && !isRefreshing ? (
          <View style={styles.sectionsStack}>
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Skeleton width={132} height={16} borderRadius={6} />
                  <Skeleton width={216} height={12} borderRadius={5} />
                </View>
              </View>

              <View style={styles.appsStack}>
                {[0, 1].map((idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.txCard,
                      isDarkMode && styles.darkTxCard,
                      isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.txCardTopRow}>
                      <Skeleton width={28} height={28} borderRadius={8} />
                      <View style={styles.txCardTitleCol}>
                        <Skeleton width="66%" height={15} borderRadius={5} />
                        <Skeleton width="48%" height={12} borderRadius={5} style={{ marginTop: 4 }} />
                      </View>
                      <Skeleton width={16} height={16} borderRadius={4} />
                    </View>

                    <View style={styles.txProgressSection}>
                      <Skeleton width="44%" height={12} borderRadius={5} style={{ marginBottom: 6 }} />
                      <View style={styles.segmentedBarRow}>
                        {[0, 1, 2, 3, 4].map((seg) => (
                          <Skeleton
                            key={seg}
                            style={styles.segmentedBarStep}
                            height={5}
                            borderRadius={999}
                          />
                        ))}
                      </View>
                    </View>

                    <View style={[styles.txCardFooterRow, isDarkMode && styles.darkTxCardFooterRow]}>
                      <Skeleton width={120} height={12} borderRadius={5} />
                      <Skeleton width={82} height={22} borderRadius={999} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ) : isError ? (
          <View
            style={[
              styles.emptyContainer,
              isDarkMode && styles.darkEmptyContainer,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconBox,
                isDarkMode && styles.darkEmptyIconBox,
                isNeutralDark && { backgroundColor: palette.accentSurface },
              ]}
            >
              <TriangleAlert size={24} color="#F59E0B" />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle, isNeutralDark && { color: palette.text }]}>
              Unable to Load Transactions
            </Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub, isNeutralDark && { color: palette.textMuted }]}>
              We couldn’t reach the server. Pull down to refresh or try again.
            </Text>
            <TouchableOpacity
              style={[
                styles.applyCtaBtn,
                isDarkMode && styles.darkApplyCtaBtn,
                isNeutralDark && { backgroundColor: palette.accentFill },
              ]}
              onPress={handleRefresh}
              activeOpacity={0.85}
            >
              <Text style={[styles.applyCtaText, isNeutralDark && { color: palette.accentText }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : visibleCount === 0 ? (
          <View
            style={[
              styles.emptyContainer,
              isDarkMode && styles.darkEmptyContainer,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconBox,
                isDarkMode && styles.darkEmptyIconBox,
                isNeutralDark && { backgroundColor: palette.accentSurface },
              ]}
            >
              <FileText size={24} color={palette.accent} />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle, isNeutralDark && { color: palette.text }]}>
              No transactions found
            </Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub, isNeutralDark && { color: palette.textMuted }]}>
              {searchQuery || selectedTab !== 'All' || selectedDepartment !== 'All'
                ? 'Try clearing your search or switching tabs.'
                : 'You currently have no active civic applications or requests.'}
            </Text>
            <TouchableOpacity
              style={[
                styles.applyCtaBtn,
                isDarkMode && styles.darkApplyCtaBtn,
                isNeutralDark && { backgroundColor: palette.accentFill },
              ]}
              onPress={() => router.push('/(tabs)/services')}
              activeOpacity={0.85}
            >
              <Text style={[styles.applyCtaText, isNeutralDark && { color: palette.accentText }]}>
                Browse Civic Services
              </Text>
              <ArrowRight size={14} color={palette.accentText} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.sectionsStack}>
            {selectedTab === 'All' ? (
              <>
                {renderSection(
                  'Action Needed',
                  'Requests that require your attention or action',
                  groupedBuckets.actionNeeded,
                  'action_needed'
                )}
                {renderSection(
                  'In Progress',
                  'Requests that are currently being processed',
                  groupedBuckets.inProgress,
                  'in_progress'
                )}
                {renderSection(
                  'Transaction History',
                  'All of your past transactions and their details',
                  groupedBuckets.history,
                  'history',
                  true
                )}
              </>
            ) : selectedTab === 'Action Needed' ? (
              renderSection(
                'Action Needed',
                'Requests that require your attention or action',
                groupedBuckets.actionNeeded,
                'action_needed'
              )
            ) : selectedTab === 'In Progress' ? (
              renderSection(
                'In Progress',
                'Requests that are currently being processed',
                groupedBuckets.inProgress,
                'in_progress'
              )
            ) : (
              renderSection(
                'Transaction History',
                'All of your past transactions and their details',
                groupedBuckets.history,
                'history'
              )
            )}
          </View>
        )}
      </ScrollView>

      {/* Copied Toast */}
      {copiedId ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(150)}
          style={[
            styles.copiedToast,
            isDarkMode && styles.darkCopiedToast,
            isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
          pointerEvents="none"
        >
          <CircleCheck size={15} color="#4ADE80" />
          <Text style={styles.copiedToastText}>Reference code copied</Text>
        </Animated.View>
      ) : null}

      <TrackerDetailSheet
        selectedApp={selectedApp}
        setSelectedApp={setSelectedApp}
        isDarkMode={isDarkMode}
        insets={insets}
        copiedId={copiedId}
        selectedDomain={selectedDomain}
        handleCopyReference={handleCopyReference}
        selectedWorkflow={selectedWorkflow}
        selectedDetailRows={selectedDetailRows}
        selectedModuleRoute={selectedModuleRoute}
        getProgressBarColor={getProgressBarColor}
        router={router}
      />

      <ComplianceUploadSheet
        selectedItem={complianceTarget?.item || null}
        complianceRequest={complianceTarget?.request}
        reasonText={complianceTarget?.reason}
        isDarkMode={isDarkMode}
        insets={insets}
        onClose={() => setComplianceTarget(null)}
        onSubmitted={() => {
          void fetchApplications();
        }}
      />

      <GrantActionSheet
        visible={isGrantActionOpen}
        grantOverview={grantOverview}
        isDarkMode={isDarkMode}
        insets={insets}
        onClose={() => setIsGrantActionOpen(false)}
        onSubmitted={() => {
          void fetchApplications();
        }}
        onFallbackToFullApplication={() => {
          router.push('/education/grant/application?autostart=1' as any);
        }}
      />

      <GrantClaimVoucherSheet
        visible={activeVoucher !== null}
        voucher={activeVoucher}
        isDarkMode={isDarkMode}
        onClose={() => setActiveVoucher(null)}
      />
    </View>
  );
}
