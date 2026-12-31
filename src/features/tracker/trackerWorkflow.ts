import { TrackedItem } from '@/src/services/api-client';
import { formatDate } from '@/src/utils';

export type StatusFilterKey = 'All' | 'Under Review' | 'Approved' | 'Completed';
export type TransactionTabKey = 'All' | 'Action Needed' | 'In Progress' | 'History';
export type TransactionBucket = 'action_needed' | 'in_progress' | 'history';

export const TRANSACTION_TABS: readonly { key: TransactionTabKey; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Action Needed', label: 'Action Needed' },
  { key: 'In Progress', label: 'In Progress' },
  { key: 'History', label: 'History' },
];

export function classifyTransactionBucket(item: TrackedItem): TransactionBucket {
  const combined = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();

  if (
    combined.includes('complian') ||
    combined.includes('return') ||
    combined.includes('correction') ||
    combined.includes('action required') ||
    combined.includes('action needed') ||
    combined.includes('missing') ||
    combined.includes('payment') ||
    combined.includes('unpaid') ||
    combined.includes('settlement')
  ) {
    return 'action_needed';
  }

  if (
    ((combined.includes('complet') ||
      combined.includes('disburs') ||
      combined.includes('releas') ||
      combined.includes('paid') ||
      combined.includes('issued') ||
      combined.includes('settled') ||
      combined.includes('confirm')) &&
      !combined.includes('for release')) ||
    combined.includes('disapprov') ||
    combined.includes('reject') ||
    combined.includes('withdraw') ||
    combined.includes('cancel') ||
    combined.includes('declin')
  ) {
    return 'history';
  }

  return 'in_progress';
}

export function getSemanticPillPresentation(
  item: TrackedItem,
  bucket: TransactionBucket,
  isDarkMode: boolean,
  isNeutralDark = false
) {
  const combined = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();

  if (bucket === 'action_needed') {
    return {
      label: 'Action Needed',
      bg: isDarkMode ? '#3B1D28' : '#FEE2E2',
      border: isDarkMode ? '#991B1B' : '#FECACA',
      text: isDarkMode ? '#F87171' : '#B91C1C',
    };
  }

  if (bucket === 'in_progress') {
    const label =
      combined.includes('eval') || combined.includes('ssc')
        ? 'For SSC Evaluation'
        : 'In Progress';
    return {
      label,
      bg: isDarkMode ? (isNeutralDark ? '#272A30' : '#172554') : '#EFF6FF',
      border: isDarkMode ? (isNeutralDark ? '#3F3F46' : '#1E3A8A') : '#BFDBFE',
      text: isDarkMode ? (isNeutralDark ? '#FFFFFF' : '#BFDBFE') : '#1E3A8A',
    };
  }

  if (combined.includes('cancel') || combined.includes('withdraw')) {
    return {
      label: 'Cancelled',
      bg: isDarkMode ? (isNeutralDark ? '#24272D' : '#1E293B') : '#F1F5F9',
      border: isDarkMode ? (isNeutralDark ? '#2E323B' : '#334155') : '#E2E8F0',
      text: isDarkMode ? (isNeutralDark ? '#D4D4D8' : '#CBD5E1') : '#475569',
    };
  }

  if (
    combined.includes('reject') ||
    combined.includes('disapprov') ||
    combined.includes('declin')
  ) {
    return {
      label: 'Rejected',
      bg: isDarkMode ? '#3B1D28' : '#FEE2E2',
      border: isDarkMode ? '#991B1B' : '#FECACA',
      text: isDarkMode ? '#F87171' : '#B91C1C',
    };
  }

  return {
    label: 'Completed',
    bg: isDarkMode ? '#064E3B' : '#DCFCE7',
    border: isDarkMode ? '#059669' : '#BBF7D0',
    text: isDarkMode ? '#4ADE80' : '#15803D',
  };
}

export function getTransactionReason(item: TrackedItem): string | null {
  const detailsAny = (item.details || {}) as Record<string, any>;
  const explicitReason =
    detailsAny.reason ||
    detailsAny.rejection_reason ||
    detailsAny.compliance_reason ||
    detailsAny.review_remarks ||
    detailsAny.remarks;

  if (typeof explicitReason === 'string' && explicitReason.trim().length > 0) {
    return explicitReason.trim();
  }

  const combined = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
  if (
    combined.includes('complian') ||
    combined.includes('return') ||
    combined.includes('correction') ||
    combined.includes('action required') ||
    combined.includes('action needed')
  ) {
    return 'Updated or missing supporting document is required before review can continue.';
  }
  if (
    combined.includes('reject') ||
    combined.includes('disapprov') ||
    combined.includes('declin')
  ) {
    return 'Request did not meet the required verification or eligibility criteria.';
  }
  return null;
}

export type WorkflowStageKey =
  | 'submitted'
  | 'review'
  | 'assessment'
  | 'orientation'
  | 'approved'
  | 'release'
  | 'completed';

export interface WorkflowStageDef {
  key: WorkflowStageKey;
  shortLabel: string;
  title: string;
  pendingDesc: string;
  activeDesc: string;
  doneDesc: string;
}

export interface ResolvedMilestone {
  step: number;
  key: string;
  shortLabel: string;
  title: string;
  state: 'done' | 'active' | 'warning' | 'danger' | 'pending';
  description: string;
}

export interface ResolvedWorkflow {
  stages: ResolvedMilestone[];
  totalStages: number;
  currentStageNumber: number;
  summaryText: string;
  percent: number;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

export const DEPARTMENT_LABELS: Record<string, string> = {
  identity: 'Civil Registry',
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

export const MODULE_ROUTES: Record<string, { route: string; label: string }> = {
  education: { route: '/education', label: 'Open Education Module' },
  health: { route: '/health', label: 'Open Health Module' },
  business: { route: '/business', label: 'Open Business Module' },
  housing: { route: '/housing', label: 'Open Housing Module' },
  emergency: { route: '/emergency', label: 'Open Emergency Module' },
  transport: { route: '/transport', label: 'Open Transport Module' },
  facilities: { route: '/facilities', label: 'Open Facilities Module' },
};

export const STATUS_SEGMENTS: readonly { key: StatusFilterKey; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Under Review', label: 'In Review' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Completed', label: 'Completed' },
];

export function getDepartmentLabel(domain?: string): string {
  if (!domain || domain === 'All') return 'All Departments';
  return DEPARTMENT_LABELS[domain] || domain.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getStatusPresentation(
  status: string,
  isDarkMode: boolean,
  isNeutralDark = false
) {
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
    const displayLabel =
      lower === 'for evaluation' || lower === 'ready for ssc'
        ? 'For SSC Evaluation'
        : normalized;
    return {
      label: displayLabel,
      tone: 'info' as const,
      bg: isDarkMode ? (isNeutralDark ? '#272A30' : '#172554') : '#EFF6FF',
      border: isDarkMode ? (isNeutralDark ? '#3F3F46' : '#1E3A8A') : '#BFDBFE',
      text: isDarkMode ? (isNeutralDark ? '#FFFFFF' : '#BFDBFE') : '#1E3A8A',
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
    bg: isDarkMode ? (isNeutralDark ? '#24272D' : '#0F2942') : '#F1F5F9',
    border: isDarkMode ? (isNeutralDark ? '#2E323B' : '#3A506B') : '#E2E8F0',
    text: isDarkMode ? (isNeutralDark ? '#D4D4D8' : '#CBD5E1') : '#475569',
  };
}

export function getWorkflowTemplate(item: TrackedItem): WorkflowStageDef[] {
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
        shortLabel: hasInterview ? 'Interview' : 'SSC Evaluation',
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

  if (domain === 'identity') {
    return [
      {
        key: 'submitted',
        shortLabel: 'Submitted',
        title: 'Identity Verification Submitted',
        pendingDesc: 'Awaiting KYC submission',
        activeDesc: `Submitted ${createdLabel}`,
        doneDesc: `Submitted ${createdLabel}`,
      },
      {
        key: 'review',
        shortLabel: 'Registry Review',
        title: 'Civil Registry Verification',
        pendingDesc: 'Pending identity & document check',
        activeDesc: 'Civil Registry reviewing submitted ID and selfie',
        doneDesc: 'Identity and residency verified',
      },
      {
        key: 'completed',
        shortLabel: 'Verified',
        title: 'Resident Identity Approved',
        pendingDesc: 'Pending final approval',
        activeDesc: 'Finalizing digital resident ID',
        doneDesc: 'Verified resident status active',
      },
    ];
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

export function resolveWorkflowProgress(item: TrackedItem): ResolvedWorkflow {
  const template = getWorkflowTemplate(item);
  const total = template.length;
  const rawStatus = (item.status || item.displayStatus || '').trim();
  const displayStatus = (item.displayStatus || item.status || '').trim();
  const combined = `${rawStatus} ${displayStatus}`.toLowerCase().replace(/[_-]+/g, ' ');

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

  const resolveStatusFallback = (): ResolvedWorkflow => {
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
      combined.includes('for ssc evaluation') ||
      combined.includes('endorsed to ssc') ||
      combined.includes('for evaluation') ||
      combined.includes('ready for ssc')
    ) {
      const assessIdx = findIndex(['assessment', 'review'], 1);
      return buildFromIndex(assessIdx, 'active', 'For SSC Evaluation');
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
      const label = combined.includes('interview')
        ? 'Interview'
        : combined.includes('eval') || combined.includes('ssc')
        ? 'For SSC Evaluation'
        : template[assessIdx].shortLabel;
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
  };

  const statusFallback = resolveStatusFallback();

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
        : s.is_warning
        ? 'warning'
        : s.is_completed
        ? 'done'
        : s.is_current
        ? 'active'
        : 'pending',
      description: String(s.subtitle || s.description || s.status_label || ''),
    }));
    const apiTotal = mapped.length;
    const hasDanger = mapped.some((m) => m.state === 'danger');
    const hasWarning = mapped.some((m) => m.state === 'warning');
    let completedCount = mapped.filter((m) => m.state === 'done').length;
    let currentIdx = mapped.findIndex(
      (m) => m.state === 'active' || m.state === 'warning' || m.state === 'danger'
    );
    let allDone = completedCount === apiTotal;
    let stageNum = allDone ? apiTotal : currentIdx >= 0 ? currentIdx + 1 : Math.max(completedCount, 1);

    // Align with Dashboard stage logic: if raw status indicates a further active/completed stage
    // (e.g. 'For Evaluation' -> Stage 3 SSC Evaluation while apiStages still marks Stage 2 current),
    // advance the active stage instead of staying stuck on an earlier step.
    if (!hasDanger && !allDone && statusFallback.tone !== 'danger' && statusFallback.tone !== 'warning') {
      const targetStageNum =
        statusFallback.tone === 'success'
          ? apiTotal
          : Math.min(statusFallback.currentStageNumber, apiTotal);

      if (targetStageNum > stageNum) {
        const isSscTarget =
          combined.includes('for ssc evaluation') ||
          combined.includes('endorsed to ssc') ||
          combined.includes('for evaluation') ||
          combined.includes('ready for ssc') ||
          combined.includes('ssc') ||
          combined.includes('eval');
        const matchedSscIdx = isSscTarget
          ? mapped.findIndex(
              (m) =>
                m.key.toLowerCase().includes('ssc') ||
                m.key.toLowerCase().includes('eval') ||
                m.key.toLowerCase().includes('assess') ||
                m.title.toLowerCase().includes('ssc') ||
                m.title.toLowerCase().includes('eval')
            )
          : -1;
        const targetIdx = matchedSscIdx >= 0 ? matchedSscIdx : targetStageNum - 1;

        for (let i = 0; i < mapped.length; i++) {
          if (statusFallback.tone === 'success') {
            mapped[i] = { ...mapped[i], state: 'done' };
          } else if (i < targetIdx) {
            mapped[i] = { ...mapped[i], state: 'done' };
          } else if (i === targetIdx) {
            mapped[i] = { ...mapped[i], state: 'active' };
          } else {
            mapped[i] = { ...mapped[i], state: 'pending' };
          }
        }

        completedCount = mapped.filter((m) => m.state === 'done').length;
        currentIdx = mapped.findIndex((m) => m.state === 'active');
        allDone = completedCount === apiTotal;
        stageNum = allDone ? apiTotal : currentIdx >= 0 ? currentIdx + 1 : targetIdx + 1;
      }
    }

    const activeStage = currentIdx >= 0 ? mapped[currentIdx] : mapped[Math.max(completedCount - 1, 0)];
    return {
      stages: mapped,
      totalStages: apiTotal,
      currentStageNumber: stageNum,
      summaryText: allDone
        ? `Completed · ${apiTotal} of ${apiTotal} stages`
        : `Stage ${stageNum} of ${apiTotal} · ${activeStage.shortLabel}`,
      percent: allDone ? 100 : Math.round((stageNum / apiTotal) * 100),
      tone: hasDanger ? 'danger' : hasWarning ? 'warning' : allDone ? 'success' : 'info',
    };
  }

  return statusFallback;
}
