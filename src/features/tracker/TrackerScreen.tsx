import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Clipboard,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { useTheme } from '@/src/context/ThemeContext';
import { CivicApiService, TrackedItem } from '@/src/services/api';
import { AuthService } from '@/src/services/auth-service';
import { formatDate } from '@/src/utils';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { styles } from './styles/TrackerScreen.styles';

type StatusFilterKey = 'All' | 'Under Review' | 'Approved' | 'Completed';

type WorkflowStageKey =
  | 'submitted'
  | 'review'
  | 'assessment'
  | 'orientation'
  | 'approved'
  | 'release'
  | 'completed';

interface WorkflowStageDef {
  key: WorkflowStageKey;
  shortLabel: string;
  title: string;
  pendingDesc: string;
  activeDesc: string;
  doneDesc: string;
}

interface ResolvedMilestone {
  step: number;
  key: string;
  shortLabel: string;
  title: string;
  state: 'done' | 'active' | 'warning' | 'danger' | 'pending';
  description: string;
}

interface ResolvedWorkflow {
  stages: ResolvedMilestone[];
  totalStages: number;
  currentStageNumber: number;
  summaryText: string;
  percent: number;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

const DEPARTMENT_LABELS: Record<string, string> = {
  identity: 'Identity',
  'social-services': 'Social Services',
  health: 'Health',
  education: 'Education',
  emergency: 'Emergency',
  housing: 'Housing',
  business: 'Business',
  treasury: 'Treasury',
  transport: 'Transport',
  facilities: 'Facilities',
};

const MODULE_ROUTES: Record<string, { route: string; label: string }> = {
  education: { route: '/education', label: 'Open Education Module' },
  health: { route: '/health', label: 'Open Health Module' },
  business: { route: '/business', label: 'Open Business Module' },
  housing: { route: '/housing', label: 'Open Housing Module' },
  emergency: { route: '/emergency', label: 'Open Emergency Module' },
  transport: { route: '/transport', label: 'Open Transport Module' },
  facilities: { route: '/facilities', label: 'Open Facilities Module' },
};

const STATUS_SEGMENTS: ReadonlyArray<{ key: StatusFilterKey; label: string }> = [
  { key: 'All', label: 'All' },
  { key: 'Under Review', label: 'In Review' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Completed', label: 'Completed' },
];

function getDepartmentLabel(domain?: string): string {
  if (!domain || domain === 'All') return 'All Departments';
  return DEPARTMENT_LABELS[domain] || domain.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getStatusPresentation(status: string, isDarkMode: boolean) {
  const normalized = (status || '').trim();
  const lower = normalized.toLowerCase();

  if (
    lower.includes('disapprov') ||
    lower.includes('reject') ||
    lower.includes('withdraw') ||
    lower.includes('cancel') ||
    lower.includes('declin')
  ) {
    return {
      label: normalized,
      tone: 'danger' as const,
      bg: isDarkMode ? '#3B1D28' : '#FEE2E2',
      border: isDarkMode ? '#991B1B' : '#FECACA',
      text: isDarkMode ? '#F87171' : '#B91C1C',
    };
  }

  if (
    (lower.includes('complet') ||
      lower.includes('disburs') ||
      lower.includes('releas') ||
      lower.includes('issued') ||
      lower.includes('settled')) &&
    !lower.includes('for release')
  ) {
    return {
      label: normalized,
      tone: 'success' as const,
      bg: isDarkMode ? '#064E3B' : '#DCFCE7',
      border: isDarkMode ? '#059669' : '#BBF7D0',
      text: isDarkMode ? '#4ADE80' : '#15803D',
    };
  }

  if (
    lower.includes('approv') ||
    lower.includes('interview') ||
    lower.includes('assess') ||
    lower.includes('eval') ||
    lower.includes('ssc') ||
    lower.includes('orient') ||
    lower.includes('for release') ||
    lower.includes('schedul')
  ) {
    return {
      label: normalized,
      tone: 'info' as const,
      bg: isDarkMode ? '#0F2942' : '#E0F2FE',
      border: isDarkMode ? '#176B87' : '#BAE6FD',
      text: isDarkMode ? '#38BDF8' : '#0369A1',
    };
  }

  if (
    lower === 'under review' ||
    lower === 'in review' ||
    lower.includes('review') ||
    lower.includes('verif') ||
    lower.includes('draft') ||
    lower.includes('complian') ||
    lower.includes('return') ||
    lower.includes('submitted')
  ) {
    return {
      label: normalized === 'Under Review' ? 'In Review' : normalized,
      tone: 'warning' as const,
      bg: isDarkMode ? 'rgba(217, 119, 6, 0.18)' : '#FEF3C7',
      border: isDarkMode ? '#B45309' : '#FDE68A',
      text: isDarkMode ? '#FBBF24' : '#B45309',
    };
  }

  return {
    label: normalized || 'Pending',
    tone: 'neutral' as const,
    bg: isDarkMode ? '#0F2942' : '#F1F5F9',
    border: isDarkMode ? '#3A506B' : '#E2E8F0',
    text: isDarkMode ? '#CBD5E1' : '#475569',
  };
}

function getWorkflowTemplate(item: TrackedItem): WorkflowStageDef[] {
  const domain = item.domain || item.domainId || 'education';
  const typeLower = (item.type || '').toLowerCase();
  const codeUpper = (item.code || item.id || '').toUpperCase();
  const statusText = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
  const createdLabel = formatDate(item.createdAt, 'Recently');
  const detailsAny = (item.details || {}) as Record<string, any>;
  const hasInterview = Boolean(detailsAny.requires_interview || statusText.includes('interview'));
  const hasOrientation = Boolean(detailsAny.requires_orientation || statusText.includes('orient'));

  if (domain === 'education') {
    if (typeLower.includes('renewal') || codeUpper.startsWith('REN-')) {
      return [
        {
          key: 'submitted',
          shortLabel: 'Submitted',
          title: 'Renewal Application Filed',
          pendingDesc: 'Awaiting renewal submission',
          activeDesc: `Submitted ${createdLabel}`,
          doneDesc: `Filed ${createdLabel}`,
        },
        {
          key: 'review',
          shortLabel: 'Academic Review',
          title: 'Grades & Document Verification',
          pendingDesc: 'Pending academic standing check',
          activeDesc: 'Verifying grades and enrollment documents',
          doneDesc: 'Grades and documents verified',
        },
        {
          key: 'approved',
          shortLabel: 'Approved',
          title: 'Continuation Approved',
          pendingDesc: 'Awaiting scholarship continuation approval',
          activeDesc: 'Recommended for continuation & certificate',
          doneDesc: 'Approved for continued scholarship',
        },
        {
          key: 'completed',
          shortLabel: 'Completed',
          title: 'Renewal Finalized',
          pendingDesc: 'Pending final certificate issuance',
          activeDesc: 'Issuing renewal confirmation',
          doneDesc: 'Renewal completed and active',
        },
      ];
    }

    if (typeLower.includes('grant') || typeLower.includes('disbursal') || codeUpper.startsWith('REL-') || codeUpper.startsWith('GRA-')) {
      return [
        {
          key: 'submitted',
          shortLabel: 'Submitted',
          title: 'Grant Request Logged',
          pendingDesc: 'Awaiting grant request',
          activeDesc: `Logged ${createdLabel}`,
          doneDesc: `Logged ${createdLabel}`,
        },
        {
          key: 'review',
          shortLabel: 'Verification',
          title: 'School & Document Verification',
          pendingDesc: 'Pending enrollment & billing verification',
          activeDesc: 'Verifying COR/SOA and partner school records',
          doneDesc: 'Enrollment & billing documents verified',
        },
        {
          key: 'release',
          shortLabel: 'For Release',
          title: 'Payroll & Release Scheduling',
          pendingDesc: 'Pending payroll clearance',
          activeDesc: 'Approved for payroll and release scheduling',
          doneDesc: 'Cleared and scheduled for disbursement',
        },
        {
          key: 'completed',
          shortLabel: 'Completed',
          title: 'Grant Disbursed',
          pendingDesc: 'Pending grant payout',
          activeDesc: 'Processing final grant release',
          doneDesc: 'Grant disbursed successfully',
        },
      ];
    }

    const stages: WorkflowStageDef[] = [
      {
        key: 'submitted',
        shortLabel: 'Submitted',
        title: 'Application Received & Logged',
        pendingDesc: 'Awaiting application submission',
        activeDesc: `Record created ${createdLabel}`,
        doneDesc: `Record created ${createdLabel}`,
      },
      {
        key: 'review',
        shortLabel: 'Document Review',
        title: 'Document & Secretariat Verification',
        pendingDesc: 'Pending initial document screening',
        activeDesc: 'Education officers verifying submitted requirements',
        doneDesc: 'Documents and eligibility verified',
      },
      {
        key: 'assessment',
        shortLabel: hasInterview ? 'Interview' : 'Assessment',
        title: hasInterview ? 'Interview & Committee Assessment' : 'Committee Evaluation & Assessment',
        pendingDesc: hasInterview ? 'Pending interview & committee assessment' : 'Pending committee evaluation',
        activeDesc: hasInterview ? 'Interview & qualification assessment in progress' : 'Under committee evaluation',
        doneDesc: 'Evaluation & assessment passed',
      },
    ];

    if (hasOrientation) {
      stages.push({
        key: 'orientation',
        shortLabel: 'Orientation',
        title: 'Scholar Orientation & Contract',
        pendingDesc: 'Pending scholar orientation',
        activeDesc: 'Completing orientation and undertaking',
        doneDesc: 'Orientation and contract completed',
      });
    }

    stages.push(
      {
        key: 'approved',
        shortLabel: 'Approved',
        title: 'Scholarship Admission Approved',
        pendingDesc: 'Pending official approval',
        activeDesc: 'Approved for municipal scholarship admission',
        doneDesc: 'Approved for grant release',
      },
      {
        key: 'release',
        shortLabel: 'Grant Release',
        title: 'Grant Disbursal / Completion',
        pendingDesc: 'Pending grant release',
        activeDesc: 'Grant release in progress',
        doneDesc: 'Disbursed & completed successfully',
      }
    );

    return stages;
  }

  if (domain === 'business') {
    return [
      { key: 'submitted', shortLabel: 'Submitted', title: 'Business Application Filed', pendingDesc: 'Awaiting filing', activeDesc: `Filed ${createdLabel}`, doneDesc: `Filed ${createdLabel}` },
      { key: 'review', shortLabel: 'Document Review', title: 'Requirements Verification', pendingDesc: 'Pending document check', activeDesc: 'Verifying DTI/SEC and barangay clearance', doneDesc: 'Requirements verified' },
      { key: 'assessment', shortLabel: 'Inspection', title: 'Zoning & Sanitary Assessment', pendingDesc: 'Pending inspection', activeDesc: 'Zoning, fire, and sanitary inspection in progress', doneDesc: 'Inspection cleared' },
      { key: 'approved', shortLabel: 'Approved', title: 'Fee Assessment & Approval', pendingDesc: 'Pending approval', activeDesc: 'Approved for permit issuance', doneDesc: 'Permit approved' },
      { key: 'completed', shortLabel: 'Completed', title: 'Business License Issued', pendingDesc: 'Pending permit release', activeDesc: 'Preparing business permit', doneDesc: 'Business license issued' },
    ];
  }

  if (domain === 'housing') {
    return [
      { key: 'submitted', shortLabel: 'Submitted', title: 'Housing Application Submitted', pendingDesc: 'Awaiting submission', activeDesc: `Submitted ${createdLabel}`, doneDesc: `Submitted ${createdLabel}` },
      { key: 'review', shortLabel: 'Verification', title: 'Residency & Document Check', pendingDesc: 'Pending residency verification', activeDesc: 'Verifying household and residency records', doneDesc: 'Residency verified' },
      { key: 'assessment', shortLabel: 'Interview', title: 'Eligibility Interview & Assessment', pendingDesc: 'Pending eligibility interview', activeDesc: 'Conducting beneficiary interview & site assessment', doneDesc: 'Eligibility confirmed' },
      { key: 'approved', shortLabel: 'Approved', title: 'Award & Unit Allocation', pendingDesc: 'Pending unit allocation', activeDesc: 'Approved for housing award', doneDesc: 'Unit allocated' },
      { key: 'completed', shortLabel: 'Completed', title: 'Award Finalized', pendingDesc: 'Pending award release', activeDesc: 'Finalizing housing award', doneDesc: 'Housing unit assigned' },
    ];
  }

  if (domain === 'health' || domain === 'social-services' || domain === 'identity' || domain === 'transport') {
    const midLabel =
      domain === 'social-services'
        ? 'Interview'
        : domain === 'identity'
        ? 'Verification'
        : 'Assessment';
    const midTitle =
      domain === 'health'
        ? 'Health Office Assessment'
        : domain === 'social-services'
        ? 'Case Interview & Assessment'
        : domain === 'identity'
        ? 'Identity & Background Check'
        : 'Route & Safety Assessment';

    return [
      { key: 'submitted', shortLabel: 'Submitted', title: 'Request Received & Logged', pendingDesc: 'Awaiting submission', activeDesc: `Submitted ${createdLabel}`, doneDesc: `Submitted ${createdLabel}` },
      { key: domain === 'identity' ? 'review' : 'assessment', shortLabel: midLabel, title: midTitle, pendingDesc: `Pending ${midLabel.toLowerCase()}`, activeDesc: `${midTitle} in progress`, doneDesc: `${midLabel} passed` },
      { key: 'approved', shortLabel: 'Approved', title: 'Department Approval', pendingDesc: 'Pending approval', activeDesc: 'Approved for final processing', doneDesc: 'Approved' },
      { key: 'completed', shortLabel: 'Completed', title: 'Issuance & Delivery', pendingDesc: 'Pending final release', activeDesc: 'Finalizing release', doneDesc: 'Completed successfully' },
    ];
  }

  // 3-stage streamlined workflow (Emergency, Treasury, Facilities, Civic)
  return [
    { key: 'submitted', shortLabel: 'Submitted', title: 'Request Logged', pendingDesc: 'Awaiting submission', activeDesc: `Logged ${createdLabel}`, doneDesc: `Logged ${createdLabel}` },
    { key: 'assessment', shortLabel: 'Assessment', title: 'Review & Processing', pendingDesc: 'Pending review', activeDesc: 'Department processing in progress', doneDesc: 'Review completed' },
    { key: 'completed', shortLabel: 'Completed', title: 'Completed / Released', pendingDesc: 'Pending completion', activeDesc: 'Finalizing completion', doneDesc: 'Completed successfully' },
  ];
}

function resolveWorkflowProgress(item: TrackedItem): ResolvedWorkflow {
  const detailsAny = (item.details || {}) as Record<string, any>;
  const apiStages = Array.isArray((item as any).stages)
    ? (item as any).stages
    : Array.isArray(detailsAny.stages)
    ? detailsAny.stages
    : null;

  if (apiStages && apiStages.length >= 2) {
    const mapped: ResolvedMilestone[] = apiStages.map((s: any, idx: number) => ({
      step: idx + 1,
      key: String(s.key || idx + 1),
      shortLabel: String(s.short_label || s.label || s.title || `Stage ${idx + 1}`),
      title: String(s.title || s.label || `Stage ${idx + 1}`),
      state: s.is_terminal
        ? 'danger'
        : s.is_completed
        ? 'done'
        : s.is_current
        ? 'active'
        : 'pending',
      description: String(s.subtitle || s.description || s.status_label || ''),
    }));
    const total = mapped.length;
    const completedCount = mapped.filter((m) => m.state === 'done').length;
    const currentIdx = mapped.findIndex((m) => m.state === 'active' || m.state === 'danger');
    const allDone = completedCount === total;
    const activeStage = currentIdx >= 0 ? mapped[currentIdx] : mapped[Math.max(completedCount - 1, 0)];
    const stageNum = allDone ? total : currentIdx >= 0 ? currentIdx + 1 : Math.max(completedCount, 1);
    const hasDanger = mapped.some((m) => m.state === 'danger');
    return {
      stages: mapped,
      totalStages: total,
      currentStageNumber: stageNum,
      summaryText: allDone
        ? `Completed · ${total} of ${total} stages`
        : `Stage ${stageNum} of ${total} · ${activeStage.shortLabel}`,
      percent: allDone ? 100 : Math.round((stageNum / total) * 100),
      tone: hasDanger ? 'danger' : allDone ? 'success' : 'info',
    };
  }

  const template = getWorkflowTemplate(item);
  const total = template.length;
  const rawStatus = (item.status || item.displayStatus || '').trim();
  const displayStatus = (item.displayStatus || item.status || '').trim();
  const combined = `${rawStatus} ${displayStatus}`.toLowerCase();

  const findIndex = (keys: WorkflowStageKey[], fallbackIdx: number) => {
    const idx = template.findIndex((s) => keys.includes(s.key));
    return idx >= 0 ? idx : Math.min(fallbackIdx, total - 1);
  };

  // Helper to materialize milestone list from activeIndex and mode
  const buildFromIndex = (
    activeIdx: number,
    mode: 'completed' | 'active' | 'approved' | 'warning' | 'danger',
    labelOverride?: string,
    percentOverride?: number
  ): ResolvedWorkflow => {
    const clampedIdx = Math.max(0, Math.min(activeIdx, total - 1));
    const stages: ResolvedMilestone[] = template.map((def, idx) => {
      let state: ResolvedMilestone['state'] = 'pending';
      let description = def.pendingDesc;

      if (mode === 'completed') {
        state = 'done';
        description = def.doneDesc;
      } else if (mode === 'approved') {
        if (idx <= clampedIdx) {
          state = 'done';
          description = def.doneDesc;
        }
      } else {
        if (idx < clampedIdx) {
          state = 'done';
          description = def.doneDesc;
        } else if (idx === clampedIdx) {
          state = mode === 'danger' ? 'danger' : mode === 'warning' ? 'warning' : 'active';
          description =
            mode === 'danger'
              ? `Process stopped (${rawStatus || displayStatus})`
              : mode === 'warning'
              ? `Action required (${rawStatus || displayStatus})`
              : def.activeDesc;
        }
      }

      return {
        step: idx + 1,
        key: def.key,
        shortLabel: def.shortLabel,
        title: def.title,
        state,
        description,
      };
    });

    const stageNumber = clampedIdx + 1;
    const stageLabel = labelOverride || template[clampedIdx].shortLabel;
    const percent =
      percentOverride !== undefined
        ? percentOverride
        : mode === 'completed'
        ? 100
        : Math.round((stageNumber / total) * 100);

    const tone: ResolvedWorkflow['tone'] =
      mode === 'completed'
        ? 'success'
        : mode === 'danger'
        ? 'danger'
        : mode === 'warning'
        ? 'warning'
        : 'info';

    const summaryText =
      mode === 'completed'
        ? `Completed · ${total} of ${total} stages`
        : `Stage ${stageNumber} of ${total} · ${stageLabel}`;

    return {
      stages,
      totalStages: total,
      currentStageNumber: stageNumber,
      summaryText,
      percent,
      tone,
    };
  };

  if (
    (combined.includes('complet') ||
      combined.includes('disburs') ||
      combined.includes('releas') ||
      combined.includes('paid') ||
      combined.includes('issued') ||
      combined.includes('settled') ||
      combined.includes('confirm')) &&
    !combined.includes('for release')
  ) {
    return buildFromIndex(total - 1, 'completed');
  }

  if (
    combined.includes('disapprov') ||
    combined.includes('reject') ||
    combined.includes('withdraw') ||
    combined.includes('cancel') ||
    combined.includes('declin')
  ) {
    const reachedAssessment =
      combined.includes('interview') ||
      combined.includes('assess') ||
      combined.includes('eval') ||
      combined.includes('ssc');
    const stopIdx = reachedAssessment
      ? findIndex(['assessment', 'review'], 1)
      : findIndex(['review', 'assessment'], 1);
    return buildFromIndex(stopIdx, 'danger', rawStatus || displayStatus);
  }

  if (
    combined.includes('complian') ||
    combined.includes('return') ||
    combined.includes('correction') ||
    combined.includes('action required')
  ) {
    const reviewIdx = findIndex(['review', 'assessment'], 1);
    return buildFromIndex(reviewIdx, 'warning', 'Action Required');
  }

  if (combined.includes('draft')) {
    return buildFromIndex(0, 'warning', 'Draft', Math.max(10, Math.round((1 / total) * 50)));
  }

  if (
    combined.includes('for release') ||
    combined.includes('payroll') ||
    combined.includes('schedul') ||
    combined.includes('for certificate')
  ) {
    const releaseIdx = findIndex(['release', 'completed'], total - 1);
    return buildFromIndex(releaseIdx, 'active', 'For Release', releaseIdx === total - 1 ? 90 : undefined);
  }

  if (combined.includes('orient')) {
    const orientIdx = findIndex(['orientation', 'approved'], total - 2);
    return buildFromIndex(orientIdx, 'active', 'Orientation');
  }

  if (
    combined.includes('approv') ||
    combined.includes('post-approval') ||
    combined.includes('recommended') ||
    combined.includes('active')
  ) {
    const approvedIdx = findIndex(['approved', 'release'], Math.max(total - 2, 1));
    return buildFromIndex(approvedIdx, 'approved', 'Approved');
  }

  if (
    combined.includes('interview') ||
    combined.includes('assess') ||
    combined.includes('eval') ||
    combined.includes('ssc') ||
    combined.includes('inspect') ||
    combined.includes('triage')
  ) {
    const assessIdx = findIndex(['assessment', 'review'], 1);
    const label = combined.includes('interview') ? 'Interview' : template[assessIdx].shortLabel;
    return buildFromIndex(assessIdx, 'active', label);
  }

  if (
    combined.includes('review') ||
    combined.includes('verif') ||
    combined.includes('processing')
  ) {
    const reviewIdx = findIndex(['review', 'assessment'], 1);
    return buildFromIndex(reviewIdx, 'active');
  }

  // Submitted / Initial state
  return buildFromIndex(0, 'active', 'Submitted');
}

export function TrackerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode } = useTheme();

  const session = AuthService.getCurrentUser();
  const activeEmail = session.email || '';

  const [applications, setApplications] = useState<TrackedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<StatusFilterKey>('All');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fallback bottom sheet for departments without a dedicated detail route yet
  const [selectedApp, setSelectedApp] = useState<TrackedItem | null>(null);
  const [pressedCardId, setPressedCardId] = useState<string | null>(null);

  const summaryMetrics = useMemo(() => {
    const total = applications.length;
    const active = applications.filter((a) => (a.displayStatus || a.status) === 'Under Review').length;
    const approved = applications.filter((a) => (a.displayStatus || a.status) === 'Approved').length;
    const completed = applications.filter((a) => (a.displayStatus || a.status) === 'Completed').length;
    return { total, active, approved, completed };
  }, [applications]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(['All']);
    applications.forEach((app) => {
      if (app.domain) depts.add(app.domain);
      else if (app.domainId) depts.add(app.domainId);
    });
    return Array.from(depts);
  }, [applications]);

  const fetchApplications = useCallback(async () => {
    try {
      const data = await CivicApiService.getTrackedItems();
      if (data !== null) {
        setApplications(data);
        await setCachedData(CACHE_KEYS.TRACKER_ITEMS, data);
        setIsError(false);
        setIsOffline(false);
      } else {
        const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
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
      const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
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

  useEffect(() => {
    async function loadData() {
      try {
        const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
        if (cached?.data && cached.data.length > 0) {
          setApplications(cached.data);
          setIsLoading(false);
        }
      } catch {}

      setIsLoading(true);
      await fetchApplications();
      setIsLoading(false);
    }
    loadData();

    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [activeEmail, fetchApplications]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchApplications();
    setIsRefreshing(false);
  };

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const statusMatch = app.displayStatus || app.status;
      const matchesStatusFilter = selectedFilter === 'All' || statusMatch === selectedFilter;

      const appDomain = app.domain || app.domainId || 'education';
      const matchesDeptFilter = selectedDepartment === 'All' || appDomain === selectedDepartment;

      const matchesQuery =
        query === '' ||
        app.id.toLowerCase().includes(query) ||
        app.code.toLowerCase().includes(query) ||
        app.serviceTitle.toLowerCase().includes(query) ||
        (app.details?.reference_number?.toLowerCase().includes(query) ?? false);

      return matchesStatusFilter && matchesDeptFilter && matchesQuery;
    });
  }, [applications, searchQuery, selectedDepartment, selectedFilter]);

  const handleCopyReference = (code: string, id: string) => {
    Clipboard.setString(code);
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const handleOpenDetails = (app: TrackedItem) => {
    const appDomain = app.domain || app.domainId || 'education';
    if (appDomain === 'education') {
      const typeLower = (app.type || '').toLowerCase();
      const codeUpper = (app.code || app.id || '').toUpperCase();
      let recordType: 'Application' | 'Grant' | 'Renewal' = 'Application';
      if (typeLower.includes('grant') || typeLower.includes('disbursal') || codeUpper.startsWith('REL-') || codeUpper.startsWith('GRA-')) {
        recordType = 'Grant';
      } else if (typeLower.includes('renewal') || codeUpper.startsWith('REN-')) {
        recordType = 'Renewal';
      }

      router.push({
        pathname: '/education/dashboard/details',
        params: {
          recordType,
          recordId:
            app.code ||
            app.details?.application_code ||
            app.details?.renewal_code ||
            app.details?.release_code ||
            app.id,
          code: app.code || app.id,
          id: app.raw_id?.toString() || app.id,
          release_code: app.details?.release_code,
          academicPeriod: app.details?.academic_period,
          status: app.displayStatus || app.status,
        } as any,
      });
      return;
    }

    setSelectedApp(app);
  };

  const selectedDetailRows = useMemo(() => {
    if (!selectedApp?.details) return [];
    const d = selectedApp.details;
    const rows: Array<{ label: string; value: string; copyValue?: string }> = [];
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
        return isDarkMode ? '#38BDF8' : '#176B87';
    }
  };

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 96, 120) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={isDarkMode ? '#38BDF8' : '#176B87'}
          />
        }>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={[styles.headerTitle, isDarkMode && styles.darkHeaderTitle]}>Transactions</Text>
          <Text style={[styles.headerSubtitle, isDarkMode && styles.darkHeaderSubtitle]}>
            Track civic applications, permits, and releases across departments.
          </Text>
        </View>

        {/* Compact Single-Row Clickable Status Strip */}
        <View style={[styles.segmentTrack, isDarkMode && styles.darkSegmentTrack]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentScrollContent}>
            {STATUS_SEGMENTS.map((seg) => {
              const count =
                seg.key === 'All'
                  ? summaryMetrics.total
                  : seg.key === 'Under Review'
                  ? summaryMetrics.active
                  : seg.key === 'Approved'
                  ? summaryMetrics.approved
                  : summaryMetrics.completed;
              const isActive = selectedFilter === seg.key;

              return (
                <Pressable
                  key={seg.key}
                  onPress={() => setSelectedFilter(seg.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={[
                    styles.segmentBtn,
                    isActive && (isDarkMode ? styles.darkSegmentBtnActive : styles.segmentBtnActive),
                  ]}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentText,
                      isDarkMode && styles.darkSegmentText,
                      isActive && (isDarkMode ? styles.darkSegmentTextActive : styles.segmentTextActive),
                    ]}>
                    {seg.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Offline Notice */}
        <OfflineNotice
          visible={isOffline}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          style={{ marginBottom: 12 }}
        />

        {/* Search Bar */}
        <View style={[styles.searchBox, isDarkMode && styles.darkSearchBox]}>
          <IconSymbol name="magnifyingglass" size={17} color={isDarkMode ? '#94A3B8' : '#64748B'} />
          <TextInput
            style={[styles.searchInput, isDarkMode && styles.darkSearchInput]}
            placeholder="Search reference code, program, or department..."
            placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn} hitSlop={8}>
              <IconSymbol name="xmark" size={14} color={isDarkMode ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Department Filter Pills Only */}
        {availableDepartments.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}>
            {availableDepartments.map((dept) => {
              const isSelected = selectedDepartment === dept;
              return (
                <TouchableOpacity
                  key={dept}
                  style={[
                    styles.filterPill,
                    isDarkMode && styles.darkFilterPill,
                    isSelected && (isDarkMode ? styles.darkFilterPillActive : styles.filterPillActive),
                  ]}
                  onPress={() => setSelectedDepartment(dept)}
                  activeOpacity={0.8}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.filterPillText,
                      isDarkMode && styles.darkFilterPillText,
                      isSelected && (isDarkMode ? styles.darkFilterPillTextActive : styles.filterPillTextActive),
                    ]}>
                    {getDepartmentLabel(dept)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Loading State */}
        {isLoading && !isRefreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={isDarkMode ? '#38BDF8' : '#176B87'} />
            <Text style={[styles.loadingText, isDarkMode && styles.darkLoadingText]}>Loading transactions...</Text>
          </View>
        ) : null}

        {/* Error / Empty / Transaction Cards */}
        {!isLoading && isError ? (
          <View style={[styles.emptyContainer, isDarkMode && styles.darkEmptyContainer]}>
            <View style={[styles.emptyIconBox, isDarkMode && styles.darkEmptyIconBox]}>
              <IconSymbol name="exclamationmark.triangle.fill" size={24} color="#F59E0B" />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle]}>Unable to Load Transactions</Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub]}>
              We couldn’t reach the server. Pull down to refresh or try again.
            </Text>
            <TouchableOpacity
              style={[styles.applyCtaBtn, isDarkMode && styles.darkApplyCtaBtn]}
              onPress={handleRefresh}
              activeOpacity={0.85}>
              <Text style={styles.applyCtaText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : !isLoading && filteredApps.length === 0 ? (
          <View style={[styles.emptyContainer, isDarkMode && styles.darkEmptyContainer]}>
            <View style={[styles.emptyIconBox, isDarkMode && styles.darkEmptyIconBox]}>
              <IconSymbol name="doc.text.fill" size={24} color={isDarkMode ? '#38BDF8' : '#176B87'} />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle]}>No transactions found</Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub]}>
              {searchQuery || selectedFilter !== 'All' || selectedDepartment !== 'All'
                ? 'Try clearing your search or switching status filters.'
                : 'You currently have no active civic applications or requests.'}
            </Text>
            <TouchableOpacity
              style={[styles.applyCtaBtn, isDarkMode && styles.darkApplyCtaBtn]}
              onPress={() => router.push('/(tabs)/services')}
              activeOpacity={0.85}>
              <Text style={styles.applyCtaText}>Browse Civic Services</Text>
              <IconSymbol name="arrow.right" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.appsStack}>
            {filteredApps.map((app) => {
              const rawStatus = app.displayStatus || app.status;
              const statusInfo = getStatusPresentation(rawStatus, isDarkMode);
              const workflow = resolveWorkflowProgress(app);
              const fillColor = getProgressBarColor(workflow.tone);
              const isPressed = pressedCardId === app.id;
              const appDomain = app.domain || app.domainId || 'education';
              const deptLabel = getDepartmentLabel(appDomain);
              const referenceCode = app.details?.reference_number || app.code || app.id;
              const displayCode = app.code || app.id;
              const isCopied = copiedId === app.id;

              const metaParts = [deptLabel, app.type];
              if (app.details?.academic_period) {
                metaParts.push(app.details.academic_period);
              }

              return (
                <TouchableOpacity
                  key={app.id}
                  style={[
                    styles.appCard,
                    isDarkMode && styles.darkAppCard,
                    isPressed && (isDarkMode ? styles.darkAppCardPressed : styles.appCardPressed),
                  ]}
                  onPress={() => handleOpenDetails(app)}
                  onPressIn={() => setPressedCardId(app.id)}
                  onPressOut={() => setPressedCardId(null)}
                  activeOpacity={0.9}>
                  {/* Top Row: Monospace Code + Copy Icon | Status Badge */}
                  <View style={styles.cardTopRow}>
                    <TouchableOpacity
                      style={styles.refCopyBtn}
                      onPress={() => handleCopyReference(referenceCode, app.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 12 }}
                      activeOpacity={0.65}
                      accessibilityLabel={`Copy reference code ${displayCode}`}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.refCodeText,
                          isDarkMode && styles.darkRefCodeText,
                          isCopied && { color: isDarkMode ? '#4ADE80' : '#16A34A' },
                        ]}>
                        {displayCode}
                      </Text>
                      <IconSymbol
                        name={isCopied ? 'checkmark' : 'clipboard'}
                        size={13}
                        color={isCopied ? (isDarkMode ? '#4ADE80' : '#16A34A') : (isDarkMode ? '#38BDF8' : '#176B87')}
                      />
                    </TouchableOpacity>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusInfo.bg, borderColor: statusInfo.border },
                      ]}>
                      <Text numberOfLines={1} style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                        {statusInfo.label}
                      </Text>
                    </View>
                  </View>

                  {/* Middle Row: Bold Title + Single-Line Metadata */}
                  <Text numberOfLines={1} style={[styles.appTitleText, isDarkMode && styles.darkAppTitleText]}>
                    {app.serviceTitle}
                  </Text>
                  <Text numberOfLines={1} style={[styles.appSubtitleText, isDarkMode && styles.darkAppSubtitleText]}>
                    {metaParts.join(' • ')}
                  </Text>

                  {/* Dynamic Workflow Progress Bar (Scales cleanly across 3-6+ stages) */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressHeaderRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.progressStageText,
                          isDarkMode && styles.darkProgressStageText,
                        ]}>
                        {workflow.summaryText}
                      </Text>
                      <Text
                        style={[
                          styles.progressPercentText,
                          isDarkMode && styles.darkProgressPercentText,
                          { color: fillColor },
                        ]}>
                        {workflow.percent}%
                      </Text>
                    </View>

                    <View style={[styles.progressTrack, isDarkMode && styles.darkProgressTrack]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${workflow.percent}%`,
                            backgroundColor: fillColor,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Footer Row: Updated Date | View Details -> */}
                  <View style={[styles.cardFooterRow, isDarkMode && styles.darkCardFooterRow]}>
                    <Text style={[styles.updatedDateText, isDarkMode && styles.darkUpdatedDateText]}>
                      Updated {formatDate(app.updatedAt || app.createdAt, 'Recently')}
                    </Text>
                    <TouchableOpacity
                      style={styles.viewDetailsBtn}
                      onPress={() => handleOpenDetails(app)}
                      hitSlop={{ top: 8, bottom: 8, left: 10, right: 6 }}
                      activeOpacity={0.7}>
                      <Text style={[styles.viewDetailsText, isDarkMode && styles.darkViewDetailsText]}>
                        View Details
                      </Text>
                      <IconSymbol
                        name="arrow.right"
                        size={13}
                        color={isDarkMode ? '#38BDF8' : '#176B87'}
                      />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Copied Toast */}
      {copiedId ? (
        <View style={[styles.copiedToast, isDarkMode && styles.darkCopiedToast]} pointerEvents="none">
          <IconSymbol name="checkmark.circle.fill" size={15} color="#4ADE80" />
          <Text style={styles.copiedToastText}>Reference code copied</Text>
        </View>
      ) : null}

      {/* FALLBACK BOTTOM SHEET (Only for departments without a dedicated detail route) */}
      <Modal
        visible={selectedApp !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedApp(null)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setSelectedApp(null)} />

          {selectedApp && selectedWorkflow ? (
            <View
              style={[
                styles.sheetCard,
                isDarkMode && styles.darkSheetCard,
                { paddingBottom: Math.max(insets.bottom + 12, 24) },
              ]}>
              <View style={[styles.sheetHandle, isDarkMode && styles.darkSheetHandle]} />

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Sheet Header */}
                <View style={styles.sheetHeaderRow}>
                  <View style={styles.sheetHeaderTextCol}>
                    <TouchableOpacity
                      style={styles.sheetRefRow}
                      onPress={() =>
                        handleCopyReference(
                          selectedApp.details?.reference_number || selectedApp.code || selectedApp.id,
                          `sheet-${selectedApp.id}`
                        )
                      }
                      activeOpacity={0.7}>
                      <Text
                        style={[
                          styles.refCodeText,
                          isDarkMode && styles.darkRefCodeText,
                          copiedId === `sheet-${selectedApp.id}` && {
                            color: isDarkMode ? '#4ADE80' : '#16A34A',
                          },
                        ]}>
                        {selectedApp.code || selectedApp.id}
                      </Text>
                      <IconSymbol
                        name={copiedId === `sheet-${selectedApp.id}` ? 'checkmark' : 'clipboard'}
                        size={13}
                        color={
                          copiedId === `sheet-${selectedApp.id}`
                            ? isDarkMode
                              ? '#4ADE80'
                              : '#16A34A'
                            : isDarkMode
                            ? '#38BDF8'
                            : '#176B87'
                        }
                      />
                    </TouchableOpacity>
                    <Text style={[styles.sheetTitleText, isDarkMode && styles.darkSheetTitleText]}>
                      {selectedApp.serviceTitle}
                    </Text>
                    <Text style={[styles.sheetMetaText, isDarkMode && styles.darkSheetMetaText]}>
                      {getDepartmentLabel(selectedDomain)} • {selectedApp.type}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setSelectedApp(null)}
                    style={[styles.sheetCloseBtn, isDarkMode && styles.darkSheetCloseBtn]}
                    hitSlop={8}>
                    <IconSymbol name="xmark" size={16} color={isDarkMode ? '#CBD5E1' : '#475569'} />
                  </TouchableOpacity>
                </View>

                {/* Status Badge & Updated Date */}
                {(() => {
                  const statusInfo = getStatusPresentation(
                    selectedApp.displayStatus || selectedApp.status,
                    isDarkMode
                  );
                  return (
                    <View style={styles.sheetBadgeRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusInfo.bg, borderColor: statusInfo.border },
                        ]}>
                        <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                          {statusInfo.label}
                        </Text>
                      </View>
                      <Text style={[styles.sheetUpdatedText, isDarkMode && styles.darkSheetUpdatedText]}>
                        Updated {formatDate(selectedApp.updatedAt || selectedApp.createdAt, 'Recently')}
                      </Text>
                    </View>
                  );
                })()}

                {/* Authorized Amount */}
                {selectedApp.details?.total_amount ? (
                  <View style={[styles.sheetAmountCard, isDarkMode && styles.darkSheetAmountCard]}>
                    <Text style={[styles.sheetAmountLabel, isDarkMode && styles.darkSheetAmountLabel]}>
                      Authorized Amount
                    </Text>
                    <Text style={[styles.sheetAmountValue, isDarkMode && styles.darkSheetAmountValue]}>
                      ₱{Number(selectedApp.details.total_amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                ) : null}

                {/* Detail Key-Value Rows (Only rendered if rows exist) */}
                {selectedDetailRows.length > 0 ? (
                  <>
                    <View style={[styles.sheetDivider, isDarkMode && styles.darkSheetDivider]} />
                    <View style={styles.sheetDetailList}>
                      {selectedDetailRows.map((row) => (
                        <View key={row.label} style={styles.sheetDetailRow}>
                          <Text style={[styles.sheetDetailLabel, isDarkMode && styles.darkSheetDetailLabel]}>
                            {row.label}
                          </Text>
                          {row.copyValue ? (
                            <TouchableOpacity
                              onPress={() => handleCopyReference(row.copyValue!, `row-${selectedApp.id}`)}
                              activeOpacity={0.7}>
                              <Text
                                style={[
                                  styles.sheetDetailValue,
                                  isDarkMode && styles.darkSheetDetailValue,
                                  { color: isDarkMode ? '#38BDF8' : '#176B87' },
                                ]}>
                                {row.value}
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <Text style={[styles.sheetDetailValue, isDarkMode && styles.darkSheetDetailValue]}>
                              {row.value}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  </>
                ) : null}

                <View style={[styles.sheetDivider, isDarkMode && styles.darkSheetDivider]} />

                <Text style={[styles.sheetSectionTitle, isDarkMode && styles.darkSheetSectionTitle]}>
                  Workflow Progress ({selectedWorkflow.summaryText})
                </Text>

                {/* Dynamic Milestones: connector line rendered strictly between step icons */}
                {selectedWorkflow.stages.map((milestone, index) => {
                  const isLast = index === selectedWorkflow.stages.length - 1;
                  const isDone = milestone.state === 'done';
                  const isActive = milestone.state === 'active';
                  const isWarning = milestone.state === 'warning';
                  const isDanger = milestone.state === 'danger';

                  return (
                    <View key={`${milestone.step}-${milestone.key}`} style={styles.milestoneRow}>
                      <View style={styles.milestoneRailCol}>
                        <View
                          style={[
                            styles.milestoneIconCircle,
                            isDone
                              ? styles.milestoneIconDone
                              : isDanger
                              ? styles.milestoneIconDanger
                              : isWarning
                              ? styles.milestoneIconWarning
                              : isActive
                              ? (isDarkMode ? styles.darkMilestoneIconActive : styles.milestoneIconActive)
                              : [styles.milestoneIconPending, isDarkMode && styles.darkMilestoneIconPending],
                          ]}>
                          <IconSymbol
                            name={
                              isDone
                                ? 'checkmark'
                                : isDanger
                                ? 'xmark'
                                : isWarning
                                ? 'exclamationmark.triangle.fill'
                                : isActive
                                ? 'clock.fill'
                                : 'circle'
                            }
                            size={13}
                            color={
                              isDone || isActive || isWarning || isDanger
                                ? '#FFFFFF'
                                : isDarkMode
                                ? '#64748B'
                                : '#94A3B8'
                            }
                          />
                        </View>
                        {!isLast ? (
                          <View
                            style={[
                              styles.milestoneConnectorLine,
                              isDone
                                ? styles.milestoneConnectorDone
                                : [
                                    styles.milestoneConnectorPending,
                                    isDarkMode && styles.darkMilestoneConnectorPending,
                                  ],
                            ]}
                          />
                        ) : null}
                      </View>

                      <View style={[styles.milestoneContent, isLast && styles.milestoneContentLast]}>
                        <Text style={[styles.milestoneTitle, isDarkMode && styles.darkMilestoneTitle]}>
                          {milestone.step}. {milestone.title}
                        </Text>
                        <Text style={[styles.milestoneSub, isDarkMode && styles.darkMilestoneSub]}>
                          {milestone.description}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {/* Sheet Footer Actions */}
              <View style={styles.sheetActionsRow}>
                {selectedModuleRoute ? (
                  <>
                    <TouchableOpacity
                      style={[styles.sheetSecondaryBtn, isDarkMode && styles.darkSheetSecondaryBtn]}
                      onPress={() => setSelectedApp(null)}
                      activeOpacity={0.8}>
                      <Text style={[styles.sheetSecondaryBtnText, isDarkMode && styles.darkSheetSecondaryBtnText]}>
                        Close
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sheetPrimaryBtn, isDarkMode && styles.darkSheetPrimaryBtn]}
                      onPress={() => {
                        const target = selectedModuleRoute.route;
                        setSelectedApp(null);
                        router.push(target as any);
                      }}
                      activeOpacity={0.85}>
                      <Text style={styles.sheetPrimaryBtnText}>
                        {selectedModuleRoute.label}
                      </Text>
                      <IconSymbol name="arrow.right" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.sheetPrimaryBtn, isDarkMode && styles.darkSheetPrimaryBtn]}
                    onPress={() => setSelectedApp(null)}
                    activeOpacity={0.85}>
                    <Text style={styles.sheetPrimaryBtnText}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
