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
import { HTTP_ERROR_CATALOG, normalizeHttpError } from '@/src/utils/errorCatalog';

import {
  IS_DEV_BUILD,
  EDUCATION_API_BASE_URL,
  CITIZEN_API_BASE_URL,
  CORE_API_BASE_URL,
  resolveConfiguredApiBaseUrl,
  enforceHttpsUrl,
  resolveBaseUrl,
  type ApiSubsystem,
} from './api-config';

export {
  EDUCATION_API_BASE_URL,
  CITIZEN_API_BASE_URL,
  CORE_API_BASE_URL,
  resolveConfiguredApiBaseUrl,
  enforceHttpsUrl,
  resolveBaseUrl,
  type ApiSubsystem,
};

export interface ApiRequestOptions {
  subsystem?: ApiSubsystem;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  skipAuth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  rawResponse?: boolean;
  unwrapEnvelope?: boolean;
  onUploadProgress?: (progress: number) => void;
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
  signal: AbortSignal,
  onUploadProgress?: (progress: number) => void,
  onUploadActivity?: () => void
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    // Use JS AbortController inactivity timer when activity callback is wired
    xhr.timeout = onUploadActivity ? 0 : timeoutMs;

    if (xhr.upload && (onUploadProgress || onUploadActivity)) {
      xhr.upload.onprogress = (event: ProgressEvent) => {
        if (event.loaded > 0) {
          onUploadActivity?.();
        }
        if (onUploadProgress && event.lengthComputable && event.total > 0) {
          const pct = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)));
          onUploadProgress(pct);
        }
      };
    }

    if (onUploadActivity) {
      xhr.onreadystatechange = () => {
        if (xhr.readyState === 2) {
          onUploadActivity();
        }
      };
    }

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
  config: {
    timeoutMs?: number;
    maxRetries?: number;
    onUploadProgress?: (progress: number) => void;
  } = {}
): Promise<Response> {
  const safeUrl = enforceHttpsUrl(url);
  const method = (init.method || 'GET').toUpperCase();
  const timeoutMs = config.timeoutMs ?? 20000;
  const maxRetries = config.maxRetries ?? (method === 'GET' ? 2 : 0);

  let lastError: any;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    let timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const resetTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    };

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
          controller.signal,
          config.onUploadProgress,
          resetTimeout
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

export interface NormalizeErrorResponseOptions {
  subsystem?: ApiSubsystem;
  notifyRateLimit?: boolean;
  skipAuthLogout?: boolean;
  fallbackMessage?: string;
}

/**
 * Normalizes non-OK HTTP responses (401, 422, 429, 4xx/5xx) through HTTP_ERROR_CATALOG
 * and sanitizeErrorMessage so services share a single error-parsing path.
 */
export async function normalizeErrorResponse(
  response: Response,
  parsedJson?: any,
  options: NormalizeErrorResponseOptions = {}
): Promise<Error> {
  const subsystem = options.subsystem ?? 'education';
  let json = parsedJson;

  if (json === undefined) {
    try {
      const cloned = response.clone();
      const text = await cloned.text();
      if (text) {
        json = JSON.parse(text);
      }
    } catch {
      json = null;
    }
  }

  if (response.status === 401) {
    if (subsystem !== 'education' && !options.skipAuthLogout) {
      await AuthService.handleUnauthorizedAccess();
      return normalizeHttpError(401, json?.message, HTTP_ERROR_CATALOG[401].message, json);
    }
    return normalizeHttpError(
      401,
      json?.message,
      'Education service authorization failed. Please retry or verify your session.',
      json
    );
  }

  if (response.status === 429) {
    const retryHeader = response.headers?.get ? response.headers.get('Retry-After') : null;
    let fallbackMsg = HTTP_ERROR_CATALOG[429].message;
    if (retryHeader) {
      fallbackMsg = `Too many requests. Please wait ${retryHeader} seconds and try again.`;
    }
    const err = normalizeHttpError(429, json?.message, fallbackMsg, json);
    if (options.notifyRateLimit !== false) {
      Alert.alert(err.title, err.message);
    }
    return err;
  }

  if (response.status === 422) {
    const baseErr = normalizeHttpError(422, json?.message, HTTP_ERROR_CATALOG[422].message, json);
    const errors: Record<string, string[]> =
      json?.errors && typeof json.errors === 'object' ? json.errors : {};
    return new ApiValidationError(baseErr.message, errors, 422);
  }

  return normalizeHttpError(response.status, json?.message, options.fallbackMessage, json);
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
    {
      timeoutMs,
      maxRetries: method === 'GET' ? 2 : 0,
      onUploadProgress: options.onUploadProgress,
    }
  );

  if (options.rawResponse) {
    return response as any;
  }

  if (response.status === 401 || response.status === 429) {
    throw await normalizeErrorResponse(response, undefined, {
      subsystem: options.subsystem ?? 'education',
      notifyRateLimit: true,
    });
  }

  const responseText = await response.text();
  let json: any = null;
  if (responseText) {
    try {
      json = JSON.parse(responseText);
    } catch {
      if (!response.ok) {
        throw await normalizeErrorResponse(response, null, {
          subsystem: options.subsystem ?? 'education',
          notifyRateLimit: false,
        });
      }
      return responseText as any;
    }
  }

  if (!response.ok) {
    throw await normalizeErrorResponse(response, json, {
      subsystem: options.subsystem ?? 'education',
      notifyRateLimit: true,
    });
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
  // GET /education/citizen/summary-counts - FETCH CITIZEN SUMMARY COUNTS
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

  // GET /education/citizen/tracked-items - FETCH CITIZEN TRACKED ITEMS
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

  // DEPRECATED SHIM - USE GETTRACKEDITEMS()
  static async getApplications(_identifier?: string): Promise<DomainApplication[]> {
    return [];
  }
}

export default ApiClient;
