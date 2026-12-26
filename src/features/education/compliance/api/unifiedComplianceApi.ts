import { getEducationStatusMeta, StatusBadgeVariant } from '@/src/utils/statusTheme';
import {
  ApplicationComplianceItem,
  fetchApplicationCompliance,
} from './newApplicantComplianceApi';
import {
  fetchCitizenRenewalCompliance,
} from '../../renewal/api/renewalApi';
import {
  fetchCitizenGrantOverview,
} from '../../grant/api/grantApi';

export type ComplianceSource = 'New Application' | 'Renewal' | 'Scholarship Grant';

export interface UnifiedComplianceItem {
  key: string;
  id: number;
  source: ComplianceSource;
  title: string;
  code: string;
  instructions: string;
  status: string;
  statusVariant?: StatusBadgeVariant;
  requestedAt: string | null;
  route:
    | '/education/new-applicant/compliance'
    | '/education/renewal/compliance'
    | '/education/grant/compliance';
  targetDocumentId?: number | null;
}

export interface UnifiedComplianceSummary {
  items: UnifiedComplianceItem[];
  actionableCount: number;
}

function isActionableAppCompliance(item: ApplicationComplianceItem): boolean {
  const s = String(item.status || '').toLowerCase();
  return s === 'pending' || s === 'overdue';
}

/**
 * Fetches pending/flagged compliance items in parallel across New Application,
 * Renewal, and Scholarship Grant endpoints without failing or logging out if
 * any individual sub-module has no records.
 */
export async function fetchUnifiedCompliance(): Promise<UnifiedComplianceSummary> {
  const [appResult, renewalResult, grantResult] = await Promise.allSettled([
    fetchApplicationCompliance(),
    fetchCitizenRenewalCompliance(),
    fetchCitizenGrantOverview(),
  ]);

  const items: UnifiedComplianceItem[] = [];

  // 1. New Application Compliance
  if (appResult.status === 'fulfilled' && appResult.value) {
    const reqs = Array.isArray(appResult.value.compliance_requests)
      ? appResult.value.compliance_requests
      : [];
    reqs.filter(isActionableAppCompliance).forEach((req) => {
      items.push({
        key: `New Application-${req.compliance_id}`,
        id: req.compliance_id,
        source: 'New Application',
        title:
          req.target_document?.document_name ||
          req.requirement_title ||
          'Document Correction Required',
        code: req.compliance_code || `APP-COMP-${req.compliance_id}`,
        instructions:
          req.instructions ||
          req.target_document?.review_remarks ||
          'Please upload a clear replacement document for review.',
        status: req.status || 'Pending',
        requestedAt: req.requested_at || null,
        route: '/education/new-applicant/compliance',
        targetDocumentId: req.target_document?.application_document_id ?? null,
      });
    });
  }

  // 2. Renewal Compliance
  if (renewalResult.status === 'fulfilled' && renewalResult.value) {
    const reqs = Array.isArray(renewalResult.value.unresolved_compliance_requests)
      ? renewalResult.value.unresolved_compliance_requests
      : [];
    reqs.forEach((req) => {
      items.push({
        key: `Renewal-${req.renewal_compliance_id}`,
        id: req.renewal_compliance_id,
        source: 'Renewal',
        title:
          req.affected_document?.document_type ||
          req.request_type ||
          'Renewal Compliance Required',
        code: req.compliance_code || `REN-COMP-${req.renewal_compliance_id}`,
        instructions:
          req.instructions ||
          req.affected_document?.review_remarks ||
          'Please submit the requested renewal clarification or replacement file.',
        status: req.compliance_status || 'Pending',
        requestedAt: req.requested_at || null,
        route: '/education/renewal/compliance',
      });
    });
  }

  // 3. Active Grant Compliance
  if (grantResult.status === 'fulfilled' && grantResult.value) {
    const grantApp = grantResult.value.application;
    const docs = Array.isArray(grantApp?.documents) ? grantApp.documents : [];
    const flaggedDocs = docs.filter(
      (d) =>
        d.review_status === 'Needs Replacement' ||
        d.review_status === 'Invalid'
    );
    flaggedDocs.forEach((doc) => {
      items.push({
        key: `Scholarship Grant-${doc.grant_document_id}`,
        id: doc.grant_document_id,
        source: 'Scholarship Grant',
        title: `${doc.document_type} Replacement Required`,
        code:
          grantApp?.grant_application_code ||
          `GRANT-DOC-${doc.grant_document_id}`,
        instructions:
          doc.review_remarks ||
          'Your grant document was flagged and needs a replacement upload.',
        status: doc.review_status || 'Needs Replacement',
        requestedAt: doc.submitted_at || null,
        route: '/education/grant/compliance',
      });
    });

    if (
      flaggedDocs.length === 0 &&
      grantApp?.grant_status === 'For Compliance'
    ) {
      const appId = grantApp.grant_application_id;
      items.push({
        key: `Scholarship Grant-${appId}`,
        id: appId,
        source: 'Scholarship Grant',
        title: 'Grant Compliance Action Required',
        code: grantApp.grant_application_code,
        instructions:
          grantApp.hold_explanation ||
          grantResult.value.hold_explanation ||
          'Your active scholarship grant requires compliance submission.',
        status: 'For Compliance',
        requestedAt: null,
        route: '/education/grant/compliance',
      });
    }
  }

  const normalized = items.map((item) => ({
    ...item,
    statusVariant: getEducationStatusMeta(item.status, { domain: 'compliance' }).variant,
  }));

  return {
    items: normalized,
    actionableCount: normalized.length,
  };
}
