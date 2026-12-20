import AsyncStorage from '@react-native-async-storage/async-storage';
import { CivicApiService, TrackedItem } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';

const SEEN_STORAGE_PREFIX = '@civentral_tracker_seen_';
const BADGEABLE_STATUSES = new Set([
  'Under Review',
  'For Compliance',
  'Action Required',
]);

type BadgeListener = () => void;
const listeners = new Set<BadgeListener>();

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

export async function clearTrackerBadgeCache(): Promise<void> {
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
