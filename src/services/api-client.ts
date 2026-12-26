/**
 * Civentral Mobile Application Unified HTTP Client
 * 
 * Provides centralized network request handling, dynamic base URL routing,
 * automatic session token injection, envelope normalization (BaseController format),
 * and structured HTTP 422 error parsing across municipal subsystems.
 */

import { Alert, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { fetch as expoFetch } from 'expo/fetch';
import { DomainApplication, CivicDomainCategory } from '@/types/domain';
import { AuthService, SECURE_SESSION_KEY } from './auth-service';

const IS_DEV_BUILD =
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

export type ApiSubsystem = 'education' | 'citizen' | 'core';

export interface ApiRequestOptions {
  subsystem?: ApiSubsystem;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  skipAuth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  rawResponse?: boolean;
  unwrapEnvelope?: boolean;
}

export interface ApiResponseEnvelope<T = any> {
  status: 'success' | 'error' | number;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export class ApiValidationError extends Error {
  public errors: Record<string, string[]>;
  public statusCode: number;

  constructor(message: string, errors: Record<string, string[]> = {}, statusCode = 422) {
    super(message);
    this.name = 'ApiValidationError';
    this.errors = errors;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, ApiValidationError.prototype);
  }

  public getFirstError(field?: string): string | null {
    if (field) {
      const fieldErrors = this.errors[field];
      return fieldErrors && fieldErrors.length > 0 ? fieldErrors[0] : null;
    }
    const keys = Object.keys(this.errors);
    if (keys.length === 0) return this.message || null;
    const firstField = this.errors[keys[0]];
    return firstField && firstField.length > 0 ? firstField[0] : null;
  }

  public getAllErrors(): string[] {
    const list: string[] = [];
    for (const [, msgs] of Object.entries(this.errors)) {
      if (Array.isArray(msgs)) {
        msgs.forEach((m) => list.push(m));
      }
    }
    return list.length > 0 ? list : [this.message];
  }
}

export function isApiValidationError(err: unknown): err is ApiValidationError {
  return (
    err instanceof ApiValidationError ||
    (typeof err === 'object' && err !== null && (err as any).name === 'ApiValidationError')
  );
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

export function buildUrl(
  endpoint: string,
  subsystem: ApiSubsystem = 'education',
  params?: Record<string, any>
): string {
  let fullUrl: string;
  if (/^https?:\/\//i.test(endpoint)) {
    fullUrl = enforceHttpsUrl(endpoint);
  } else {
    const base = resolveBaseUrl(subsystem);
    const cleanPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    fullUrl = `${base}${cleanPath}`;
  }

  if (params && Object.keys(params).length > 0) {
    const query = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null) {
        query.append(key, String(val));
      }
    }
    const queryString = query.toString();
    if (queryString) {
      fullUrl += (fullUrl.includes('?') ? '&' : '?') + queryString;
    }
  }

  return fullUrl;
}

export async function getAuthHeaders(
  extraHeaders: Record<string, string> = {}
): Promise<Record<string, string>> {
  let token = AuthService.getAuthToken();
  if (!token) {
    try {
      const raw = await SecureStore.getItemAsync(SECURE_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) {
          token = parsed.token;
        }
      }
    } catch (err) { console.warn("[HandledFallback]", err); }
  }

  const headers: Record<string, string> = { ...extraHeaders };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function unpackApiResponse<T = any>(json: any): T {
  if (json === null || json === undefined) {
    return json as T;
  }

  if (typeof json === 'object') {
    const isSuccess =
      json.status === 'success' ||
      json.status === 200 ||
      json.success === true ||
      json.status_code === 200;

    if (isSuccess && json.data !== undefined) {
      return json.data as T;
    }

    if (json.data !== undefined && json.status !== 'error') {
      return json.data as T;
    }
  }

  return json as T;
}

/**
 * Sends a React Native FormData payload via XMLHttpRequest so { uri, name, type }
 * file descriptors stream natively on Android/iOS without hitting expo/fetch's
 * Unsupported FormDataPart implementation error.
 */
function uploadFormDataWithXhr(
  url: string,
  method: string,
  formData: FormData,
  headersInit: HeadersInit | undefined,
  timeoutMs: number,
  signal: AbortSignal
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.timeout = timeoutMs;

    if (headersInit) {
      const entries =
        headersInit instanceof Headers
          ? Array.from(headersInit.entries())
          : Array.isArray(headersInit)
            ? headersInit
            : Object.entries(headersInit);
      for (const [k, v] of entries) {
        if (k.toLowerCase() !== 'content-type' && v !== undefined && v !== null) {
          xhr.setRequestHeader(k, String(v));
        }
      }
    }

    const onAbort = () => {
      xhr.abort();
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };

    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });

    const cleanup = () => {
      signal.removeEventListener('abort', onAbort);
    };

    xhr.onload = () => {
      cleanup();
      const rawHeaders = xhr.getAllResponseHeaders() || '';
      const headerMap = new Map<string, string>();
      rawHeaders.split(/\r?\n/).forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) {
          headerMap.set(line.slice(0, idx).trim().toLowerCase(), line.slice(idx + 1).trim());
        }
      });
      const bodyText = typeof xhr.responseText === 'string' ? xhr.responseText : '';
      const status = xhr.status || 200;
      const makeResponse = (): Response =>
        ({
          ok: status >= 200 && status < 300,
          status,
          statusText: xhr.statusText || '',
          headers: {
            get: (name: string) => headerMap.get(name.toLowerCase()) ?? null,
          } as unknown as Headers,
          text: async () => bodyText,
          json: async () => JSON.parse(bodyText),
          clone: () => makeResponse(),
        }) as Response;
      resolve(makeResponse());
    };

    xhr.onerror = () => {
      cleanup();
      reject(new Error(`Network request failed: ${method} ${url}`));
    };

    xhr.ontimeout = () => {
      cleanup();
      const timeoutMsg = IS_DEV_BUILD
        ? `Request timed out after ${timeoutMs / 1000}s: ${method} ${url}`
        : `Request timed out after ${timeoutMs / 1000}s.`;
      const timeoutErr = new Error(timeoutMsg);
      timeoutErr.name = 'AbortError';
      reject(timeoutErr);
    };

    xhr.send(formData as any);
  });
}

/**
 * Shared fetch wrapper with AbortController timeout and optional exponential-backoff
 * retry (enabled automatically for idempotent GET requests on network/timeout drops).
 */
export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit = {},
  config: { timeoutMs?: number; maxRetries?: number } = {}
): Promise<Response> {
  const safeUrl = enforceHttpsUrl(url);
  const method = (init.method || 'GET').toUpperCase();
  const timeoutMs = config.timeoutMs ?? 20000;
  const maxRetries = config.maxRetries ?? (method === 'GET' ? 2 : 0);

  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const externalSignal = init.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timeoutId);
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    try {
      const isFormDataBody = typeof FormData !== 'undefined' && init.body instanceof FormData;
      let response: Response;
      if (isFormDataBody && Platform.OS !== 'web' && typeof XMLHttpRequest !== 'undefined') {
        response = await uploadFormDataWithXhr(
          safeUrl,
          method,
          init.body as FormData,
          init.headers,
          timeoutMs,
          controller.signal
        );
      } else {
        const fetchFn = (typeof fetch !== 'undefined' ? fetch : expoFetch) as (
          input: string,
          init?: RequestInit
        ) => Promise<Response>;
        response = await fetchFn(safeUrl, {
          ...init,
          body: init.body ?? undefined,
          signal: controller.signal,
        });
      }

      // Retry transient 502/503/504 only on idempotent GET
      if (
        method === 'GET' &&
        attempt < maxRetries &&
        (response.status === 502 || response.status === 503 || response.status === 504)
      ) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
        continue;
      }

      return response;
    } catch (err: any) {
      if (externalSignal?.aborted) {
        throw err;
      }
      lastError =
        err?.name === 'AbortError'
          ? new Error(
              IS_DEV_BUILD
                ? `Request timed out after ${timeoutMs / 1000}s: ${method} ${safeUrl}`
                : `Request timed out after ${timeoutMs / 1000}s.`
            )
          : err;

      if (method === 'GET' && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  throw lastError;
}

async function executeRequest<T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  endpoint: string,
  body?: any,
  options: ApiRequestOptions = {}
): Promise<T> {
  const url = buildUrl(endpoint, options.subsystem, options.params);

  let headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (!options.skipAuth) {
    headers = await getAuthHeaders(headers);
  }

  let requestBody: any = undefined;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && body !== null) {
    if (isFormData) {
      requestBody = body;
      delete (headers as any)['Content-Type'];
      delete (headers as any)['content-type'];
    } else if (typeof body === 'string') {
      requestBody = body;
      if (!headers['Content-Type'] && !headers['content-type']) {
        headers['Content-Type'] = 'application/json';
      }
    } else {
      requestBody = JSON.stringify(body);
      if (!headers['Content-Type'] && !headers['content-type']) {
        headers['Content-Type'] = 'application/json';
      }
    }
  }

  const timeoutMs = options.timeoutMs || (isFormData ? 35000 : 8000);
  const response = await fetchWithTimeoutAndRetry(
    url,
    {
      method,
      headers,
      body: requestBody,
      signal: options.signal,
    },
    { timeoutMs, maxRetries: method === 'GET' ? 2 : 0 }
  );

  if (options.rawResponse) {
    return response as any;
  }

  if (response.status === 401) {
    const subsystem = options.subsystem ?? 'education';
    if (subsystem !== 'education') {
      await AuthService.handleUnauthorizedAccess();
      throw new Error('Session expired or unauthorized. Please sign in again.');
    }
    throw new Error('Education service authorization failed. Please retry or verify your session.');
  }

  if (response.status === 429) {
    const retryHeader = response.headers?.get ? response.headers.get('Retry-After') : null;
    let message = 'Too many requests. Please wait and try again.';
    try {
      const cloned = response.clone();
      const text = await cloned.text();
      if (text) {
        const json = JSON.parse(text);
        if (json?.message) message = json.message;
      }
    } catch (err) { console.warn("[HandledFallback]", err); }

    if (message === 'Too many requests. Please wait and try again.' && retryHeader) {
      message = `Too many requests. Please wait ${retryHeader} seconds and try again.`;
    }

    Alert.alert('Too Many Requests', message);
    throw new Error(message);
  }

  const responseText = await response.text();
  let json: any = null;
  if (responseText) {
    try {
      json = JSON.parse(responseText);
    } catch {
      if (!response.ok) {
        throw new Error(`Server returned error ${response.status}: ${responseText.slice(0, 150)}`);
      }
      return responseText as any;
    }
  }

  if (response.status === 422) {
    const message = json?.message || 'The submitted information is invalid or incomplete.';
    const errors: Record<string, string[]> =
      json?.errors && typeof json.errors === 'object' ? json.errors : {};
    throw new ApiValidationError(message, errors, 422);
  }

  if (!response.ok) {
    const message = json?.message || `Request failed with HTTP status ${response.status}`;
    throw new Error(message);
  }

  if (options.unwrapEnvelope === false) {
    return json as T;
  }

  return unpackApiResponse<T>(json);
}

export const ApiClient = {
  get: <T = any>(endpoint: string, options?: ApiRequestOptions): Promise<T> =>
    executeRequest<T>('GET', endpoint, undefined, options),

  post: <T = any>(endpoint: string, body?: any, options?: ApiRequestOptions): Promise<T> =>
    executeRequest<T>('POST', endpoint, body, options),

  put: <T = any>(endpoint: string, body?: any, options?: ApiRequestOptions): Promise<T> =>
    executeRequest<T>('PUT', endpoint, body, options),

  patch: <T = any>(endpoint: string, body?: any, options?: ApiRequestOptions): Promise<T> =>
    executeRequest<T>('PATCH', endpoint, body, options),

  delete: <T = any>(endpoint: string, options?: ApiRequestOptions): Promise<T> =>
    executeRequest<T>('DELETE', endpoint, undefined, options),

  request: <T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    endpoint: string,
    body?: any,
    options?: ApiRequestOptions
  ): Promise<T> => executeRequest<T>(method, endpoint, body, options),

  buildUrl,
  resolveBaseUrl,
  getAuthHeaders,
  unpackApiResponse,
};

export interface SummaryCounts {
  active_requests_count: number;
  ready_documents_count: number;
  grant_release_count: number;
}

export type TransactionType =
  | 'Scholarship Application'
  | 'Scholarship Renewal'
  | 'Scholarship Grant'
  | 'Health Permit'
  | 'Business License'
  | 'Housing Application'
  | 'Emergency Assistance'
  | 'Identity Document'
  | 'Citizen Verification'
  | 'Social Service'
  | 'Transport Permit'
  | 'Treasury Transaction'
  | 'Facility Request'
  | 'Civic Request';

export interface TrackedItem {
  id: string;
  raw_id?: number;
  code: string;
  type: TransactionType;
  serviceTitle: string;
  domainId: string;
  domain?: CivicDomainCategory; // Whole-civic domain for department pills
  category?: string; // Sub-category for finer granularity
  status: string;
  displayStatus: string;
  createdAt: string;
  updatedAt: string;
  details?: {
    program_name?: string;
    program_code?: string;
    application_code?: string;
    renewal_code?: string;
    release_code?: string;
    academic_period?: string;
    total_amount?: number;
    components?: {
      component_id: number;
      component_type: string;
      amount: number;
      status: string;
    }[];
    // Additional fields for whole-civic support
    department?: string;
    office?: string;
    reference_number?: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    estimated_completion?: string;
  };
}

export class CivicApiService {
  /**
   * Fetch Citizen Summary Counts from Education Backend API
   * Endpoint: /api/v1/education/citizen/summary-counts
   * Returns SummaryCounts object on success, or null on network/API error.
   */
  static async getCitizenSummaryCounts(): Promise<SummaryCounts | null> {
    try {
      const json = await ApiClient.get<any>('/education/citizen/summary-counts', {
        subsystem: 'education',
        timeoutMs: 12000,
        unwrapEnvelope: false,
      });

      if (json?.status === 'success' && json.data) {
        return {
          active_requests_count: Number(json.data.active_requests_count || 0),
          ready_documents_count: Number(json.data.ready_documents_count || 0),
          grant_release_count: Number(json.data.grant_release_count || 0),
        };
      }
      return null;
    } catch (err: any) {
      if (err?.message && err.message.includes('Session expired')) {
        throw err;
      }
      return null;
    }
  }

  /**
   * Fetch Real Tracked Education Items from Backend API
   * Endpoint: /api/v1/education/citizen/tracked-items
   * Returns TrackedItem[] on success, or null on network/API error.
   */
  static async getTrackedItems(): Promise<TrackedItem[] | null> {
    try {
      const json = await ApiClient.get<any>('/education/citizen/tracked-items', {
        subsystem: 'education',
        timeoutMs: 12000,
        unwrapEnvelope: false,
      });

      if (json?.status === 'success' && Array.isArray(json.data)) {
        return json.data;
      }
      return [];
    } catch (err: any) {
      if (err?.message && err.message.includes('Session expired')) {
        throw err;
      }
      return null;
    }
  }

  /**
   * @deprecated Legacy application fetcher shim. Citizen applications are tracked via getTrackedItems().
   */
  static async getApplications(_identifier?: string): Promise<DomainApplication[]> {
    return [];
  }
}

export default ApiClient;
