import AsyncStorage from '@react-native-async-storage/async-storage';
import { CivicApiService, TrackedItem } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import { CitizenVerificationService } from '@/src/services/citizenVerificationService';
import { fetchApplicationCompliance } from '@/src/features/education/compliance/api/newApplicantComplianceApi';
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
} from '@/src/features/education/grant/api/grantApi';
import {
  buildPendingComplianceMap,
  computeActionNeededCount,
  mergeTrackedItemsWithGrantOverview,
} from '@/src/features/tracker/trackerWorkflow';

const SEEN_STORAGE_PREFIX = '@civentral_tracker_seen_';
const BADGEABLE_STATUSES = new Set([
  'Under Review',
  'For Compliance',
  'Action Required',
]);
const BADGE_SYNC_TTL_MS = 15 * 1000;

type BadgeListener = () => void;
const listeners = new Set<BadgeListener>();

let actionNeededCount = 0;
let hasSyncedActionCount = false;
let lastSyncedAt = 0;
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

export function getCachedActionNeededBadgeCount(): number {
  const session = AuthService.getCurrentUser();
  if (session.isGuest || !session.token || !session.citizen_user_id) {
    return 0;
  }
  return actionNeededCount;
}

export function setActionNeededBadgeCount(count: number): void {
  const normalized = Math.max(0, Math.floor(count));
  const changed = !hasSyncedActionCount || actionNeededCount !== normalized;
  actionNeededCount = normalized;
  hasSyncedActionCount = true;
  lastSyncedAt = Date.now();
  if (changed) {
    notifyBadgeListeners();
  }
}

export async function getActionNeededBadgeCount(
  force = false,
  prefetched?: {
    grantOverview?: CitizenGrantOverviewData | null;
  }
): Promise<number> {
  const session = AuthService.getCurrentUser();
  if (session.isGuest || !session.token || (!session.citizen_user_id && !session.email)) {
    if (actionNeededCount !== 0 || hasSyncedActionCount) {
      actionNeededCount = 0;
      hasSyncedActionCount = false;
      lastSyncedAt = 0;
      notifyBadgeListeners();
    }
    return 0;
  }

  const now = Date.now();
  if (!force && hasSyncedActionCount && now - lastSyncedAt < BADGE_SYNC_TTL_MS) {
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
        prefetched?.grantOverview !== undefined
          ? Promise.resolve(prefetched.grantOverview)
          : fetchCitizenGrantOverview().catch(() => null),
        CitizenVerificationService.getVerificationStatus(
          session.citizen_user_id,
          session.email
        ).catch(() => null),
      ]);

      const mergedItems = mergeTrackedItemsWithGrantOverview(items || [], grantOverview);
      const pendingComplianceMap = buildPendingComplianceMap(compData?.compliance_requests || []);
      const count = computeActionNeededCount({
        mergedItems,
        pendingComplianceMap,
        verificationResult: verifData,
      });

      const changed = !hasSyncedActionCount || actionNeededCount !== count;
      actionNeededCount = count;
      hasSyncedActionCount = true;
      lastSyncedAt = Date.now();
      if (changed) {
        notifyBadgeListeners();
      }
      return count;
    } catch {
      return actionNeededCount;
    } finally {
      inFlightBadgePromise = null;
    }
  })();

  return inFlightBadgePromise;
}

export function refreshActionNeededBadgeCount(
  prefetched?: { grantOverview?: CitizenGrantOverviewData | null }
): Promise<number> {
  return getActionNeededBadgeCount(true, prefetched);
}

export async function clearTrackerBadgeCache(): Promise<void> {
  actionNeededCount = 0;
  hasSyncedActionCount = false;
  lastSyncedAt = 0;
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
