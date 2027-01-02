import type { CivicDomainCategory } from '@/src/types/domain';
import type { ApplicationComplianceItem } from '@/src/features/education/compliance/api/newApplicantComplianceApi';
import type { CitizenGrantOverviewData } from '@/src/features/education/grant/api/grantApi';
import type { CitizenComplaint } from '@/src/features/transport/citizen-transport-service';
import type { DriverTicketSummary } from '@/src/features/transport/types';
import type {
  OwnedFranchiseApplication,
  PuvSubmissionSummary,
} from '@/src/services/tmm-mobile-api';
import { TrackedItem } from '@/src/services/api-client';
import type { CitizenVerificationStatusResult } from '@/src/services/citizenVerificationService';
import type { IdApplicationRecord } from '@/src/services/id-issuance-service';
import { formatDate } from '@/src/utils';

export type SharedMergedTrackedItem = TrackedItem & {
  attachedGrant?: TrackedItem | null;
  isGrantAction?: boolean;
};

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
    combined.includes('overdue') ||
    combined.includes('partially paid') ||
    combined.includes('partially_paid') ||
    combined.includes('needs revision') ||
    combined.includes('needs_revision') ||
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
      combined.includes('resolv') ||
      combined.includes('closed') ||
      combined.includes('confirm') ||
      combined.includes('void') ||
      (item.domain === 'transport' && combined.includes('approv')) ||
      combined.includes('claim')) &&
      !combined.includes('for release') &&
      !combined.includes('ready for claim')) ||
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
  'Transport Complaints': {
    route: '/transport/citizen-service?service=complaints',
    label: 'Open My Complaints',
  },
  'Traffic Violation': {
    route: '/transport/violations',
    label: 'Open Traffic Violations',
  },
  'PUV Application': { route: '/transport/puv', label: 'Open PUV Management' },
  'Franchise Application': {
    route: '/transport/franchise',
    label: 'Open Franchise Management',
  },
  facilities: { route: '/facilities', label: 'Open Facilities Module' },
  identity: { route: '/(auth)/verify-citizen', label: 'Open Verified ID' },
  'ID Issuance': { route: '/id-issuance', label: 'Open ID Issuance' },
  'Certificate Requests': { route: '/certificate-requests', label: 'Open Certificate Requests' },
  'Report a Concern': { route: '/report-a-concern', label: 'Open Report a Concern' },
  'Verified ID': { route: '/(auth)/verify-citizen', label: 'Open Verified ID' },
};

function inferConcernDomain(category?: string | null): CivicDomainCategory {
  const c = (category || '').toLowerCase();
  if (c.includes('education') || c.includes('scholar')) return 'education';
  if (c.includes('health')) return 'health';
  if (c.includes('business')) return 'business';
  if (c.includes('housing') || c.includes('zoning')) return 'housing';
  if (c.includes('transport') || c.includes('traffic')) return 'transport';
  if (c.includes('tax') || c.includes('treasury') || c.includes('fee')) return 'treasury';
  if (c.includes('safety') || c.includes('emergency')) return 'emergency';
  if (
    c.includes('road') ||
    c.includes('garbage') ||
    c.includes('flood') ||
    c.includes('drainage') ||
    c.includes('streetlight') ||
    c.includes('environment')
  ) {
    return 'facilities';
  }
  if (c.includes('social')) return 'social-services';
  return 'identity';
}

export function buildCitizenTrackedItems(params: {
  idApplications?: IdApplicationRecord[];
  certificates?: any[];
  concerns?: any[];
  citizenUserId?: number | null;
  citizenEmail?: string | null;
  citizenPhone?: string | null;
}): TrackedItem[] {
  const {
    idApplications = [],
    certificates = [],
    concerns = [],
    citizenUserId,
    citizenEmail,
    citizenPhone,
  } = params;
  const items: TrackedItem[] = [];

  for (const rec of idApplications) {
    const refCode = rec.reference_no || `ID-${rec.id}`;
    items.push({
      id: `CIT-ID-${rec.id || refCode}`,
      raw_id: rec.id,
      code: refCode,
      type: 'Identity Document',
      serviceTitle: rec.id_title || 'ID Issuance',
      domainId: 'identity',
      domain: 'identity',
      category: rec.application_type || rec.id_category,
      status: rec.status || 'Pending Review',
      displayStatus: rec.status || 'Pending Review',
      createdAt: rec.created_at || new Date().toISOString(),
      updatedAt: rec.released_at || rec.reviewed_at || rec.updated_at || rec.created_at || new Date().toISOString(),
      details: {
        department: 'Civil Registry',
        office: rec.claim_office,
        reference_number: refCode,
        reason: rec.rejection_reason || rec.review_notes || undefined,
      } as any,
    });
  }

  for (const cert of certificates) {
    const certId = cert.request_id || cert.id || cert.reference_no;
    const refCode = cert.reference_no || `CERT-${certId}`;
    items.push({
      id: `CIT-CERT-${certId}`,
      raw_id: typeof cert.request_id === 'number' ? cert.request_id : undefined,
      code: refCode,
      type: 'Civic Request',
      serviceTitle: cert.certificate_type || 'Certificate Requests',
      domainId: 'identity',
      domain: 'identity',
      category: cert.purpose || 'Certificate Requests',
      status: cert.status || 'Pending',
      displayStatus: cert.status || 'Pending',
      createdAt: cert.created_at || cert.submission_date || new Date().toISOString(),
      updatedAt: cert.updated_at || cert.created_at || cert.submission_date || new Date().toISOString(),
      details: {
        department: 'Barangay & Records',
        office:
          cert.pickup_location ||
          (cert.barangay ? `${cert.barangay} Barangay Hall` : 'Barangay Records Desk'),
        reference_number: refCode,
        reason: cert.remarks || cert.rejection_reason || undefined,
      } as any,
    });
  }

  const cleanEmail = citizenEmail?.trim().toLowerCase() || '';
  const cleanPhone = (citizenPhone || '').replace(/\D/g, '');
  for (const rep of concerns) {
    const matchesOwner =
      (citizenUserId && rep.citizen_user_id && Number(rep.citizen_user_id) === Number(citizenUserId)) ||
      (cleanEmail && rep.citizen_email && String(rep.citizen_email).trim().toLowerCase() === cleanEmail) ||
      (cleanPhone.length >= 7 &&
        rep.citizen_phone &&
        String(rep.citizen_phone).replace(/\D/g, '').endsWith(cleanPhone.slice(-10))) ||
      (!rep.citizen_user_id && !rep.citizen_email && !rep.citizen_phone);

    if (!matchesOwner) continue;

    const concernId = rep.concern_id || rep.id || rep.ticket_number;
    const ticketNo = rep.ticket_number || `CON-${concernId}`;
    const rawPriority = String(rep.priority || '').toLowerCase();
    const mappedPriority =
      rawPriority === 'low' || rawPriority === 'normal' || rawPriority === 'high' || rawPriority === 'urgent'
        ? rawPriority
        : undefined;

    const concernDomain = inferConcernDomain(rep.category);

    items.push({
      id: `CIT-CONC-${concernId}`,
      raw_id: typeof rep.concern_id === 'number' ? rep.concern_id : undefined,
      code: ticketNo,
      type: 'Civic Request',
      serviceTitle: rep.title ? `Concern: ${rep.title}` : rep.category || 'Report a Concern',
      domainId: concernDomain,
      domain: concernDomain,
      category: rep.category || 'Report a Concern',
      status: rep.status || 'Pending',
      displayStatus: rep.status || 'Pending',
      createdAt: rep.created_at || rep.submission_date || new Date().toISOString(),
      updatedAt:
        rep.updated_at || rep.resolved_at || rep.created_at || rep.submission_date || new Date().toISOString(),
      details: {
        department: rep.recommended_department || rep.category || 'City Helpdesk',
        office: rep.barangay || rep.location,
        reference_number: ticketNo,
        priority: mappedPriority,
        reason: rep.resolution_notes || rep.admin_notes || rep.remarks || undefined,
      } as any,
    });
  }

  return items;
}

export function buildTransportTrackedItems(params: {
  complaints?: CitizenComplaint[];
  driverTickets?: DriverTicketSummary[];
  puvSubmissions?: PuvSubmissionSummary[];
  franchiseApplications?: OwnedFranchiseApplication[];
}): TrackedItem[] {
  const {
    complaints = [],
    driverTickets = [],
    puvSubmissions = [],
    franchiseApplications = [],
  } = params;
  const items: TrackedItem[] = [];

  for (const c of complaints) {
    const rawStatus = (c.status || 'submitted').toLowerCase();
    const mappedStatus =
      rawStatus === 'resolved'
        ? 'Resolved'
        : rawStatus === 'closed'
          ? 'Closed'
          : rawStatus === 'in_review'
            ? 'In Review'
            : 'Submitted';

    items.push({
      id: `TRN-COMP-${c.id}`,
      raw_id: c.id as any,
      code: c.referenceNumber || `CMP-${c.id}`,
      type: 'Civic Request',
      serviceTitle: c.subject || 'Transport Concern',
      domainId: 'transport',
      domain: 'transport',
      category: 'Transport Complaints',
      status: mappedStatus,
      displayStatus: mappedStatus,
      createdAt: c.submittedAt || new Date().toISOString(),
      updatedAt: c.updatedAt || c.submittedAt || new Date().toISOString(),
      details: {
        department: 'Transport & Mobility',
        office: c.locationName || undefined,
        reference_number: c.referenceNumber,
        reason: c.latestUpdate?.message || undefined,
      } as any,
    });
  }

  for (const t of driverTickets) {
    const rawStatus = (t.status || 'unpaid').toLowerCase();
    const mappedStatus =
      rawStatus === 'overdue'
        ? 'Overdue'
        : rawStatus === 'partially_paid'
          ? 'Partially Paid'
          : rawStatus === 'contested'
            ? 'Contested'
            : rawStatus === 'paid'
              ? 'Paid'
              : rawStatus === 'voided'
                ? 'Voided'
                : 'Unpaid';
    const isAction =
      rawStatus === 'unpaid' ||
      rawStatus === 'overdue' ||
      rawStatus === 'partially_paid';

    items.push({
      id: `TRN-TKT-${t.id}`,
      raw_id: t.id as any,
      code: t.ticketNumber || `TKT-${t.id}`,
      type: 'Treasury Transaction',
      serviceTitle: t.violationName || 'Traffic Violation Ticket',
      domainId: 'transport',
      domain: 'transport',
      category: 'Traffic Violation',
      status: mappedStatus,
      displayStatus: mappedStatus,
      createdAt: t.occurredAt || new Date().toISOString(),
      updatedAt: t.dueAt || t.occurredAt || new Date().toISOString(),
      details: {
        department: 'Transport & Mobility',
        reference_number: t.ticketNumber,
        reason: isAction
          ? `Payment order pending settlement${t.dueAt ? ` (Due ${formatDate(t.dueAt)})` : ''}.`
          : undefined,
      } as any,
    });
  }

  for (const sub of puvSubmissions) {
    const rawStatus = (sub.status || 'pending_review').toLowerCase();
    const mappedStatus =
      rawStatus === 'needs_revision'
        ? 'Needs Revision'
        : rawStatus === 'approved'
          ? 'Completed'
          : rawStatus === 'rejected'
            ? 'Rejected'
            : rawStatus === 'cancelled'
              ? 'Cancelled'
              : 'In Review';

    items.push({
      id: `TRN-PUV-${sub.id}`,
      raw_id: sub.id as any,
      code: sub.submissionNumber || `PUV-${sub.id}`,
      type: 'Transport Permit',
      serviceTitle: `PUV ${sub.type.replaceAll('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}`,
      domainId: 'transport',
      domain: 'transport',
      category: 'PUV Application',
      status: mappedStatus,
      displayStatus: mappedStatus,
      createdAt: sub.createdAt || sub.submittedAt || new Date().toISOString(),
      updatedAt: sub.updatedAt || sub.decidedAt || sub.createdAt || new Date().toISOString(),
      details: {
        department: 'Transport & Mobility',
        office: sub.businessName,
        reference_number: sub.submissionNumber,
        reason:
          rawStatus === 'needs_revision'
            ? 'Officer requested revisions on your PUV application.'
            : undefined,
      } as any,
    });
  }

  for (const frn of franchiseApplications) {
    const rawId = frn.id || frn.applicationNumber;
    const rawStatus = (frn.status || 'pending').toLowerCase();
    const mappedStatus =
      rawStatus === 'needs_revision'
        ? 'Needs Revision'
        : rawStatus === 'approved'
          ? 'Completed'
          : rawStatus === 'rejected'
            ? 'Rejected'
            : rawStatus === 'cancelled'
              ? 'Cancelled'
              : 'Pending Review';

    items.push({
      id: `TRN-FRN-${rawId}`,
      raw_id: rawId as any,
      code: frn.applicationNumber,
      type: 'Transport Permit',
      serviceTitle: `Franchise ${frn.type.replace(/\b\w/g, (l) => l.toUpperCase())} Application`,
      domainId: 'transport',
      domain: 'transport',
      category: 'Franchise Application',
      status: mappedStatus,
      displayStatus: mappedStatus,
      createdAt: frn.submittedAt || new Date().toISOString(),
      updatedAt: frn.decidedAt || frn.submittedAt || new Date().toISOString(),
      details: {
        department: 'Transport & Mobility',
        office: frn.route?.name || undefined,
        reference_number: frn.applicationNumber,
        reason: frn.reviewNotes || undefined,
      } as any,
    });
  }

  return items;
}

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
      lower.includes('resolv') ||
      lower.includes('closed') ||
      lower.includes('claim') ||
      lower.includes('settled')) &&
    !lower.includes('for release') &&
    !lower.includes('ready for claim')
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

export function buildPendingComplianceMap(
  complianceRequests: ApplicationComplianceItem[] = []
): Map<string, ApplicationComplianceItem> {
  const map = new Map<string, ApplicationComplianceItem>();
  for (const req of complianceRequests) {
    const statusLower = (req.status || '').toLowerCase();
    if (statusLower === 'pending' || statusLower === 'overdue') {
      if (req.compliance_code) map.set(req.compliance_code.toUpperCase(), req);
      map.set(`APP_ID_${req.application_id}`, req);
    }
  }
  return map;
}

export function mergeTrackedItemsWithGrantOverview(
  applications: TrackedItem[] = [],
  grantOverview: CitizenGrantOverviewData | null = null
): SharedMergedTrackedItem[] {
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

  const parents: SharedMergedTrackedItem[] = [];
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

    const isActiveScholarshipParent = (p: SharedMergedTrackedItem) => {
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
      item: SharedMergedTrackedItem,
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
}

export function computeActionNeededCount(params: {
  mergedItems: SharedMergedTrackedItem[];
  pendingComplianceMap: Map<string, ApplicationComplianceItem>;
  verificationResult?: CitizenVerificationStatusResult | null;
}): number {
  const { mergedItems, pendingComplianceMap, verificationResult } = params;
  let count = 0;
  for (const item of mergedItems) {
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
}
