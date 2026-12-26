/**
 * Centralized API endpoint configuration and live HTTPS enforcement.
 * Kept independent of auth-service to avoid circular module initialization.
 */

export type ApiSubsystem = 'education' | 'citizen' | 'core';

export const IS_DEV_BUILD =
  typeof __DEV__ !== 'undefined'
    ? Boolean(__DEV__)
    : process.env.NODE_ENV !== 'production';

const IS_EXPLICIT_LOCAL_DEV =
  IS_DEV_BUILD &&
  String(process.env.EXPO_PUBLIC_ALLOW_LOCAL_API || '').trim().toLowerCase() === 'true';

const LOCAL_OR_LAN_URL_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?(\/|$)/i;

function assertValidEndpointUrl(envName: string, url: string): string {
  const normalized = url.trim().replace(/\/+$/, '');
  if (!IS_EXPLICIT_LOCAL_DEV) {
    if (!/^https:\/\//i.test(normalized)) {
      throw new Error(
        `[api-client] ${envName} must use https:// outside explicit local dev (${normalized}).`
      );
    }
    if (LOCAL_OR_LAN_URL_REGEX.test(normalized)) {
      throw new Error(
        `[api-client] ${envName} cannot target localhost or LAN addresses outside explicit local dev.`
      );
    }
  }
  return normalized;
}

export function resolveConfiguredApiBaseUrl(
  envName: string,
  envValue: string | undefined,
  liveFallback: string
): string {
  const trimmed = typeof envValue === 'string' ? envValue.trim() : '';
  const candidate = trimmed !== '' ? trimmed : liveFallback;
  return assertValidEndpointUrl(envName, candidate);
}

export const EDUCATION_API_BASE_URL = resolveConfiguredApiBaseUrl(
  'EXPO_PUBLIC_EDUCATION_API_BASE_URL',
  process.env.EXPO_PUBLIC_EDUCATION_API_BASE_URL,
  'https://api.civentral.tech/api/v1'
);

export const CITIZEN_API_BASE_URL = resolveConfiguredApiBaseUrl(
  'EXPO_PUBLIC_CITIZEN_API_URL',
  process.env.EXPO_PUBLIC_CITIZEN_API_URL,
  'https://api-citizen.civentral.tech/api/citizen'
);

export const CORE_API_BASE_URL = resolveConfiguredApiBaseUrl(
  'EXPO_PUBLIC_API_BASE_URL',
  process.env.EXPO_PUBLIC_API_BASE_URL,
  'https://civentral.tech/api/citizen'
);

/**
 * Rejects cleartext http:// or localhost/LAN URLs unless explicit local dev mode is enabled,
 * and ensures production endpoints remain https://.
 */
export function enforceHttpsUrl(url: string): string {
  if (!url) return url;
  const trimmed = url.trim();
  if (!IS_EXPLICIT_LOCAL_DEV) {
    if (LOCAL_OR_LAN_URL_REGEX.test(trimmed)) {
      throw new Error(
        '[api-client] Rejected localhost/LAN API URL in live mode.'
      );
    }
    if (/^http:\/\//i.test(trimmed)) {
      return trimmed.replace(/^http:\/\//i, 'https://');
    }
  }
  return trimmed;
}

export function resolveBaseUrl(subsystem: ApiSubsystem = 'education'): string {
  let rawUrl: string;
  switch (subsystem) {
    case 'citizen':
      rawUrl = CITIZEN_API_BASE_URL;
      break;
    case 'core':
      rawUrl = CORE_API_BASE_URL;
      break;
    case 'education':
    default:
      rawUrl = EDUCATION_API_BASE_URL;
      break;
  }
  return enforceHttpsUrl(rawUrl).replace(/\/+$/, '');
}
