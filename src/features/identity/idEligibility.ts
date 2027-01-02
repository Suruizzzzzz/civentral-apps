import { IdApplicationRecord } from '@/src/services/id-issuance-service';

export type IdCategoryId = 'citizen_id' | 'barangay_id' | 'pwd_id' | 'senior_citizen_id' | 'solo_parent_id';
export type IdApplicationType = 'New Application' | 'Renewal' | 'Replacement';

export const RENEWAL_WINDOW_DAYS = 60;

export const ID_VALIDITY_YEARS: Record<IdCategoryId, number | null> = {
  citizen_id: 5,
  barangay_id: 1,
  pwd_id: 3,
  senior_citizen_id: null,
  solo_parent_id: 1,
};

const OPEN_STATUSES = new Set([
  'pending review',
  'under review',
  'processing & verification',
  'approved',
  'ready to print',
  'ready for release',
]);

const CLAIMED_STATUSES = new Set(['claimed', 'completed']);

export function parseYmdDate(input?: string | null): Date | null {
  if (!input) return null;
  const match = /^(\d{4})[-/](\d{2})[-/](\d{2})/.exec(String(input).trim());
  if (!match) {
    const parsed = new Date(input);
    return isNaN(parsed.getTime())
      ? null
      : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const dt = new Date(year, month, day);
  return isNaN(dt.getTime()) ? null : dt;
}

export function formatYmdDate(dt: Date): string {
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDisplayDate(input?: string | Date | null): string {
  const dt = input instanceof Date ? input : parseYmdDate(input);
  if (!dt) return 'N/A';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function addYearsYmd(baseInput?: string | null, years?: number | null): string | null {
  if (years === null || years === undefined) return null;
  const base = parseYmdDate(baseInput);
  if (!base) return null;
  const next = new Date(base.getFullYear() + years, base.getMonth(), base.getDate());
  return formatYmdDate(next);
}

export function computeCitizenIdExpiryDate(params: {
  validUntil?: string | null;
  reviewedAt?: string | null;
  submittedAt?: string | null;
}): string | null {
  const explicit = parseYmdDate(params.validUntil);
  if (explicit) return formatYmdDate(explicit);
  return addYearsYmd(params.reviewedAt || params.submittedAt, ID_VALIDITY_YEARS.citizen_id);
}

export interface IdEligibilityInput {
  isCitizenVerified: boolean;
  categoryId: IdCategoryId | string;
  verificationData?: {
    valid_until?: string | null;
    reviewed_at?: string | null;
    submitted_at?: string | null;
  } | null;
  applications?: IdApplicationRecord[];
  now?: Date;
}

export interface IdEligibilityResult {
  isVerified: boolean;
  canSubmitAny: boolean;
  activeOpenRequest: IdApplicationRecord | null;
  claimedRecord: IdApplicationRecord | null;
  validityYears: number | null;
  isLifetime: boolean;
  validUntil: string | null;
  renewalOpensAt: string | null;
  canSelectNew: boolean;
  newDisabledReason: string | null;
  canSelectRenewal: boolean;
  renewalDisabledReason: string | null;
  canSelectReplacement: boolean;
  replacementDisabledReason: string | null;
  recommendedType: IdApplicationType;
}

export function evaluateIdApplicationEligibility({
  isCitizenVerified,
  categoryId,
  verificationData,
  applications = [],
  now,
}: IdEligibilityInput): IdEligibilityResult {
  const cat = (categoryId in ID_VALIDITY_YEARS ? categoryId : 'barangay_id') as IdCategoryId;
  const validityYears = ID_VALIDITY_YEARS[cat];
  const isLifetime = validityYears === null;

  const today = now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : (() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  })();
  const todayYmd = formatYmdDate(today);

  const categoryApps = applications.filter(
    (app) => String(app.id_category || '').toLowerCase() === cat
  );
  const activeOpenRequest =
    categoryApps.find((app) => OPEN_STATUSES.has(String(app.status || '').trim().toLowerCase())) ||
    null;
  const claimedRecord =
    categoryApps.find((app) => CLAIMED_STATUSES.has(String(app.status || '').trim().toLowerCase())) ||
    null;

  let validUntil: string | null = null;
  if (!isLifetime) {
    if (claimedRecord?.valid_until) {
      validUntil = formatYmdDate(parseYmdDate(claimedRecord.valid_until) || today);
    } else if (claimedRecord) {
      validUntil = addYearsYmd(
        claimedRecord.released_at || claimedRecord.reviewed_at || claimedRecord.created_at,
        validityYears
      );
    } else if (cat === 'citizen_id' && isCitizenVerified) {
      validUntil = computeCitizenIdExpiryDate({
        validUntil: verificationData?.valid_until,
        reviewedAt: verificationData?.reviewed_at,
        submittedAt: verificationData?.submitted_at,
      });
    }
  }

  let renewalOpensAt: string | null = null;
  if (validUntil) {
    const expiryDate = parseYmdDate(validUntil);
    if (expiryDate) {
      const opensDate = new Date(expiryDate);
      opensDate.setDate(opensDate.getDate() - RENEWAL_WINDOW_DAYS);
      renewalOpensAt = formatYmdDate(opensDate);
    }
  }

  if (!isCitizenVerified) {
    const unverifiedMsg = 'Complete Verified ID approval before requesting any ID.';
    return {
      isVerified: false,
      canSubmitAny: false,
      activeOpenRequest: null,
      claimedRecord: null,
      validityYears,
      isLifetime,
      validUntil: null,
      renewalOpensAt: null,
      canSelectNew: false,
      newDisabledReason: unverifiedMsg,
      canSelectRenewal: false,
      renewalDisabledReason: unverifiedMsg,
      canSelectReplacement: false,
      replacementDisabledReason: unverifiedMsg,
      recommendedType: 'New Application',
    };
  }

  if (activeOpenRequest) {
    const openMsg = `Active ${activeOpenRequest.status} request (${activeOpenRequest.reference_no}) is already in progress.`;
    return {
      isVerified: true,
      canSubmitAny: false,
      activeOpenRequest,
      claimedRecord,
      validityYears,
      isLifetime,
      validUntil,
      renewalOpensAt,
      canSelectNew: false,
      newDisabledReason: openMsg,
      canSelectRenewal: false,
      renewalDisabledReason: openMsg,
      canSelectReplacement: false,
      replacementDisabledReason: openMsg,
      recommendedType: 'Replacement',
    };
  }

  let canSelectNew = true;
  let newDisabledReason: string | null = null;

  if (cat === 'citizen_id') {
    canSelectNew = false;
    newDisabledReason =
      'Citizen ID is already issued via Verified ID. Select Renewal near expiry or Replacement if lost/damaged.';
  } else if (claimedRecord && (isLifetime || (validUntil !== null && validUntil > todayYmd))) {
    canSelectNew = false;
    newDisabledReason = `An active ${claimedRecord.id_title || 'ID'} (${claimedRecord.reference_no}) is already issued. Choose Renewal near expiry or Replacement if lost/damaged.`;
  }

  let canSelectRenewal = true;
  let renewalDisabledReason: string | null = null;

  if (isLifetime) {
    canSelectRenewal = false;
    renewalDisabledReason =
      'Senior Citizen IDs carry lifetime validity. Select Replacement if lost or damaged.';
  } else if (validUntil && renewalOpensAt && todayYmd < renewalOpensAt) {
    canSelectRenewal = false;
    renewalDisabledReason = `Renewal opens on ${formatDisplayDate(renewalOpensAt)} (within ${RENEWAL_WINDOW_DAYS} days of ${formatDisplayDate(validUntil)} expiry).`;
  }

  const recommendedType: IdApplicationType = canSelectNew
    ? 'New Application'
    : canSelectRenewal
      ? 'Renewal'
      : 'Replacement';

  return {
    isVerified: true,
    canSubmitAny: true,
    activeOpenRequest: null,
    claimedRecord,
    validityYears,
    isLifetime,
    validUntil,
    renewalOpensAt,
    canSelectNew,
    newDisabledReason,
    canSelectRenewal,
    renewalDisabledReason,
    canSelectReplacement: true,
    replacementDisabledReason: null,
    recommendedType,
  };
}
