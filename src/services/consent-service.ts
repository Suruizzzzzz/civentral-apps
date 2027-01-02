import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const LEGAL_NOTICE_VERSION = '2026-09-07';

export type ConsentPurpose = 'account-terms' | 'driver-services';

interface ConsentRecord {
  accountKey: string;
  purpose: ConsentPurpose;
  version: string;
  acceptedAt: string;
}

const STORAGE_PREFIX = 'civentral.consent.';

function normalizeAccountKey(value: string): string {
  return value.trim().toLowerCase();
}

function storageKey(accountKey: string, purpose: ConsentPurpose): string {
  const normalized = normalizeAccountKey(accountKey);
  return `${STORAGE_PREFIX}${purpose}.${encodeURIComponent(normalized)}`;
}

async function readItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function writeItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function hasCurrentConsent(
  accountKey: string,
  purpose: ConsentPurpose,
): Promise<boolean> {
  if (!normalizeAccountKey(accountKey)) return false;
  const raw = await readItem(storageKey(accountKey, purpose));
  if (!raw) return false;

  try {
    const record = JSON.parse(raw) as Partial<ConsentRecord>;
    return (
      record.accountKey === normalizeAccountKey(accountKey) &&
      record.purpose === purpose &&
      record.version === LEGAL_NOTICE_VERSION &&
      typeof record.acceptedAt === 'string'
    );
  } catch {
    return false;
  }
}

export async function recordConsent(
  accountKey: string,
  purpose: ConsentPurpose,
): Promise<void> {
  const normalized = normalizeAccountKey(accountKey);
  if (!normalized) throw new Error('A signed-in account is required to record consent.');

  const record: ConsentRecord = {
    accountKey: normalized,
    purpose,
    version: LEGAL_NOTICE_VERSION,
    acceptedAt: new Date().toISOString(),
  };
  await writeItem(storageKey(normalized, purpose), JSON.stringify(record));
}
