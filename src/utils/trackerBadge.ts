import AsyncStorage from '@react-native-async-storage/async-storage';
import { CivicApiService, TrackedItem } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import { CitizenVerificationService } from '@/src/services/citizenVerificationService';
import { fetchApplicationCompliance } from '@/src/features/education/compliance/api/newApplicantComplianceApi';
import { fetchCitizenGrantOverview } from '@/src/features/education/grant/api/grantApi';
import { classifyTransactionBucket } from '@/src/features/tracker/trackerWorkflow';

const SEEN_STORAGE_PREFIX = '@civentral_tracker_seen_';
const BADGEABLE_STATUSES = new Set([
  'Under Review',
  'For Compliance',
  'Action Required',
]);

type BadgeListener = () => void;
const listeners = new Set<BadgeListener>();

let actionNeededCount = 0;
let hasSyncedActionCount = false;
let inFlightBadgePromise: Promise<number> | null = null;

export function subscribeTrackerBadgeChange(listener: BadgeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyBadgeListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors
    }
  });
}

function getUserStorageKey(): string | null {
  const session = AuthService.getCurrentUser();
  const identifier = session?.citizen_user_id || session?.email;
  if (!identifier) return null;
  return `${SEEN_STORAGE_PREFIX}${String(identifier).trim().toLowerCase()}`;
}

export function getTrackerItemSignature(item: TrackedItem): string {
  const effectiveStatus = item.displayStatus || item.status || '';
  return `${item.id}:${effectiveStatus}:${item.updatedAt || ''}`;
}

export function getBadgeableTrackerItems(items: TrackedItem[]): TrackedItem[] {
  return items.filter((item) =>
    BADGEABLE_STATUSES.has(item.displayStatus || item.status || '')
  );
}

export async function getUnseenTrackerBadgeCount(
  prefetchedItems?: TrackedItem[] | null
): Promise<number> {
  const storageKey = getUserStorageKey();
  if (!storageKey) return 0;

  const items = prefetchedItems ?? (await CivicApiService.getTrackedItems());
  if (!items || items.length === 0) return 0;

  const badgeable = getBadgeableTrackerItems(items);
  if (badgeable.length === 0) return 0;

  try {
    const raw = await AsyncStorage.getItem(storageKey);
    const seenList: string[] = raw ? JSON.parse(raw) : [];
    const seenSet = new Set(Array.isArray(seenList) ? seenList : []);
    return badgeable.filter((item) => !seenSet.has(getTrackerItemSignature(item))).length;
  } catch {
    return badgeable.length;
  }
}

export async function markTrackerItemsSeen(items: TrackedItem[]): Promise<void> {
  const storageKey = getUserStorageKey();
  if (!storageKey || !items || items.length === 0) return;

  const signatures = getBadgeableTrackerItems(items).map(getTrackerItemSignature);
  if (signatures.length === 0) {
    notifyBadgeListeners();
    return;
  }

  try {
    const raw = await AsyncStorage.getItem(storageKey);
    const existing: string[] = raw ? JSON.parse(raw) : [];
    const merged = Array.from(
      new Set([...(Array.isArray(existing) ? existing : []), ...signatures])
    ).slice(-100);
    await AsyncStorage.setItem(storageKey, JSON.stringify(merged));
  } catch {
    // Non-blocking
  } finally {
    notifyBadgeListeners();
  }
}

export function setActionNeededBadgeCount(count: number): void {
  const normalized = Math.max(0, Math.floor(count));
  const changed = !hasSyncedActionCount || actionNeededCount !== normalized;
  actionNeededCount = normalized;
  hasSyncedActionCount = true;
  if (changed) {
    notifyBadgeListeners();
  }
}

export async function getActionNeededBadgeCount(): Promise<number> {
  const session = AuthService.getCurrentUser();
  if (session.isGuest || (!session.citizen_user_id && !session.email)) {
    return 0;
  }

  if (hasSyncedActionCount) {
    return actionNeededCount;
  }

  if (inFlightBadgePromise) {
    return inFlightBadgePromise;
  }

  inFlightBadgePromise = (async () => {
    try {
      const [items, compData, grantOverview, verifData] = await Promise.all([
        CivicApiService.getTrackedItems().catch(() => null),
        fetchApplicationCompliance().catch(() => null),
        fetchCitizenGrantOverview().catch(() => null),
        CitizenVerificationService.getVerificationStatus(
          session.citizen_user_id,
          session.email
        ).catch(() => null),
      ]);

      const pendingCompKeys = new Set<string>();
      for (const req of compData?.compliance_requests || []) {
        const s = (req.status || '').toLowerCase();
        if (s === 'pending' || s === 'overdue') {
          if (req.compliance_code) pendingCompKeys.add(req.compliance_code.toUpperCase());
          pendingCompKeys.add(`APP_ID_${req.application_id}`);
        }
      }

      const grantAppStatus = grantOverview?.application?.grant_status || '';
      const needsGrantAction = Boolean(
        grantOverview?.eligible &&
          (!grantOverview.has_existing_application ||
            grantAppStatus === 'Draft' ||
            grantAppStatus === 'For Compliance')
      );

      let count = 0;
      let mergedGrantIntoParent = false;

      for (const item of items || []) {
        const codeUpper = (item.code || item.id || '').toUpperCase();
        const typeLower = (item.type || '').toLowerCase();
        const statusLower = `${item.status || ''} ${item.displayStatus || ''}`.toLowerCase();
        const isGrantRow =
          typeLower.includes('grant') ||
          typeLower.includes('disbursal') ||
          codeUpper.startsWith('REL-') ||
          codeUpper.startsWith('GRA-');

        if (
          needsGrantAction &&
          !mergedGrantIntoParent &&
          (item.domain || item.domainId || 'education') === 'education' &&
          !isGrantRow &&
          !(
            statusLower.includes('reject') ||
            statusLower.includes('disapprov') ||
            statusLower.includes('cancel') ||
            statusLower.includes('withdraw') ||
            statusLower.includes('declin')
          )
        ) {
          mergedGrantIntoParent = true;
          count += 1;
          continue;
        }

        const hasPendingCompliance =
          pendingCompKeys.has(codeUpper) ||
          (item.raw_id ? pendingCompKeys.has(`APP_ID_${item.raw_id}`) : false);
        const isReadyForClaim = statusLower.includes('ready for claim');

        if (
          hasPendingCompliance ||
          isReadyForClaim ||
          classifyTransactionBucket(item) === 'action_needed'
        ) {
          count += 1;
        }
      }

      if (needsGrantAction && !mergedGrantIntoParent) {
        count += 1;
      }

      const vStatus = verifData?.verification_status;
      if (vStatus === 'Returned_For_Correction' || vStatus === 'Rejected') {
        count += 1;
      }

      actionNeededCount = count;
      hasSyncedActionCount = true;
      return count;
    } catch {
      return actionNeededCount;
    } finally {
      inFlightBadgePromise = null;
    }
  })();

  return inFlightBadgePromise;
}

export async function clearTrackerBadgeCache(): Promise<void> {
  actionNeededCount = 0;
  hasSyncedActionCount = false;
  inFlightBadgePromise = null;
  try {
    const keys = await AsyncStorage.getAllKeys();
    const badgeKeys = keys.filter((k) => k.startsWith(SEEN_STORAGE_PREFIX));
    if (badgeKeys.length > 0) {
      await AsyncStorage.multiRemove(badgeKeys);
    }
  } catch {
    // Non-blocking
  } finally {
    notifyBadgeListeners();
  }
}
