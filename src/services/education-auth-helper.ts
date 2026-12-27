import {
  ApiClient,
  ApiValidationError,
  isApiValidationError,
  unpackApiResponse,
  getAuthHeaders,
  normalizeErrorResponse,
} from './api-client';

export { ApiClient, ApiValidationError, isApiValidationError, unpackApiResponse };

// BUILD AUTH HEADERS WITH BEARER TOKEN FOR CITIZEN EDUCATION API
export async function getEducationAuthHeaders(
  extraHeaders: Record<string, string> = {}
): Promise<Record<string, string>> {
  return getAuthHeaders(extraHeaders);
}

// CHECK IF API RESPONSE INDICATES SUCCESS
export function isEducationSuccess(json: any): boolean {
  if (!json || typeof json !== 'object') return false;
  return (
    json.status === 'success' ||
    json.status === 200 ||
    json.success === true ||
    json.status_code === 200
  );
}

/**
 * Normalizes API response envelopes, safely extracting inner payload data.
 */
export function unpackEducationResponse<T = any>(json: any): T {
  return unpackApiResponse<T>(json);
}

/**
 * Handles HTTP responses for PROTECTED Education API requests.
 * Reuses ApiClient's shared error normalization without wiping the Citizen auth session on 401.
 */
export async function handleEducationResponse(res: Response): Promise<Response> {
  if (res.status === 401 || res.status === 429 || res.status === 422) {
    throw await normalizeErrorResponse(res, undefined, {
      subsystem: 'education',
      notifyRateLimit: true,
      skipAuthLogout: true,
    });
  }

  return res;
}
