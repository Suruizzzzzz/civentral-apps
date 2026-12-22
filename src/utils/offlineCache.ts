import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export const CACHE_KEYS = {
  DASHBOARD_COUNTS: 'civentral_cache_dashboard_counts',
  RECENT_ACTIVITY: 'civentral_cache_recent_activity',
  CITIZEN_PROFILE: 'civentral_cache_citizen_profile',
  VERIFICATION_DATA: 'civentral_cache_verification_data',
  SCHOLARSHIP_DASHBOARD: 'civentral_cache_scholarship_dashboard',
  SERVICES_CATALOG: 'civentral_cache_services_catalog',
  TRACKER_ITEMS: 'civentral_cache_tracker_items',
  CITIZEN_GRANT_OVERVIEW: 'civentral_cache_citizen_grant_overview',
  CITIZEN_GRANT_RELEASE: 'civentral_cache_citizen_grant_release',
  OFFICIAL_CERTIFICATES: 'civentral_cache_official_certificates',
  SCHOLARSHIP_HISTORY: 'civentral_cache_scholarship_history',
} as const;

const STRIPPED_CACHE_KEYS = new Set<string>([
  CACHE_KEYS.CITIZEN_PROFILE,
  CACHE_KEYS.VERIFICATION_DATA,
]);

function stripFieldsRecursive(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripFieldsRecursive);
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  const clone: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k === 'valid_id_number' || k === 'qr_code_token') {
      continue;
    }
    clone[k] = stripFieldsRecursive(v);
  }
  return clone;
}

function stripSensitiveCacheFields<T>(key: string, data: T): T {
  if (!STRIPPED_CACHE_KEYS.has(key) || typeof data !== 'object' || data === null) {
    return data;
  }
  return stripFieldsRecursive(data) as T;
}

/**
 * Stores payload in AsyncStorage with timestamp metadata.
 */
export async function setCachedData<T>(key: string, data: T): Promise<boolean> {
  if (data === undefined || data === null) {
    return false;
  }
  try {
    const sanitized = stripSensitiveCacheFields(key, data);
    const entry: CacheEntry<T> = {
      data: sanitized,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
    return true;
  } catch (err) {
    console.warn(`[offlineCache] Failed to write cache for key "${key}":`, err);
    return false;
  }
}

/**
 * Retrieves cached payload and timestamp from AsyncStorage.
 */
export async function getCachedData<T>(key: string): Promise<CacheEntry<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'data' in parsed && 'timestamp' in parsed) {
      return parsed as CacheEntry<T>;
    }
    return null;
  } catch (err) {
    console.warn(`[offlineCache] Failed to read cache for key "${key}":`, err);
    return null;
  }
}

/**
 * Clears cached payload for a given key.
 */
export async function clearCachedData(key: string): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[offlineCache] Failed to remove cache for key "${key}":`, err);
    return false;
  }
}

/**
 * Removes all user-scoped cached entries from AsyncStorage (used on logout / 401).
 */
export async function clearAllCachedData(): Promise<void> {
  try {
    const keys = Object.values(CACHE_KEYS);
    await AsyncStorage.multiRemove(keys);
  } catch (err) {
    console.warn('[offlineCache] Failed to clear all caches:', err);
  }
}

export default {
  CACHE_KEYS,
  setCachedData,
  getCachedData,
  clearCachedData,
  clearAllCachedData,
};
