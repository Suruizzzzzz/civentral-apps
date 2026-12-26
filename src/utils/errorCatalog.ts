import type { IconSymbolName } from '@/src/components/ui/icon-symbol';
import { sanitizeErrorMessage } from './errorUtils';

export type ErrorCatalogKey =
  | 401
  | 403
  | 404
  | 422
  | 429
  | 500
  | 503
  | 'OFFLINE'
  | 'TIMEOUT';

export interface ErrorCatalogEntry {
  code: ErrorCatalogKey;
  title: string;
  message: string;
  icon: IconSymbolName;
  actionLabel: string;
  retryable: boolean;
}

export const HTTP_ERROR_CATALOG: Record<ErrorCatalogKey, ErrorCatalogEntry> = {
  401: {
    code: 401,
    title: 'Session Expired',
    message: 'Your session has expired or requires sign-in. Please sign in again to continue.',
    icon: 'lock.fill',
    actionLabel: 'Sign In',
    retryable: false,
  },
  403: {
    code: 403,
    title: 'Access Restricted',
    message: 'You do not have permission to access this resource.',
    icon: 'shield.fill',
    actionLabel: 'Go Back',
    retryable: false,
  },
  404: {
    code: 404,
    title: 'Not Found',
    message: 'The requested record or service could not be found.',
    icon: 'magnifyingglass',
    actionLabel: 'Refresh',
    retryable: true,
  },
  422: {
    code: 422,
    title: 'Invalid Submission',
    message: 'The submitted information is invalid or incomplete.',
    icon: 'exclamationmark.circle.fill',
    actionLabel: 'Review Details',
    retryable: false,
  },
  429: {
    code: 429,
    title: 'Too Many Requests',
    message: 'Too many requests. Please wait a moment and try again.',
    icon: 'clock.fill',
    actionLabel: 'Try Again',
    retryable: true,
  },
  500: {
    code: 500,
    title: 'Server Error',
    message: 'An unexpected server error occurred. Please try again later.',
    icon: 'exclamationmark.triangle.fill',
    actionLabel: 'Try Again',
    retryable: true,
  },
  503: {
    code: 503,
    title: 'Service Unavailable',
    message: 'This service is temporarily unavailable. Please try again shortly.',
    icon: 'exclamationmark.triangle.fill',
    actionLabel: 'Retry',
    retryable: true,
  },
  OFFLINE: {
    code: 'OFFLINE',
    title: 'No Internet Connection',
    message: 'You appear to be offline. Check your connection and try again.',
    icon: 'exclamationmark.triangle.fill',
    actionLabel: 'Retry',
    retryable: true,
  },
  TIMEOUT: {
    code: 'TIMEOUT',
    title: 'Request Timed Out',
    message: 'The server took too long to respond. Please check your connection and try again.',
    icon: 'clock.fill',
    actionLabel: 'Retry',
    retryable: true,
  },
};

export interface AppHttpErrorOptions {
  status?: number;
  code?: ErrorCatalogKey | number;
  title?: string;
  retryable?: boolean;
  actionLabel?: string;
  data?: any;
}

export class AppHttpError extends Error {
  public readonly status?: number;
  public readonly code: ErrorCatalogKey | number;
  public readonly title: string;
  public readonly retryable: boolean;
  public readonly actionLabel: string;
  public readonly data?: any;

  constructor(message: string, options: AppHttpErrorOptions = {}) {
    super(message);
    this.name = 'AppHttpError';
    this.status = options.status;
    this.code = options.code ?? options.status ?? 500;
    this.title = options.title ?? 'Something went wrong';
    this.retryable = options.retryable ?? true;
    this.actionLabel = options.actionLabel ?? 'Try Again';
    this.data = options.data;
    Object.setPrototypeOf(this, AppHttpError.prototype);
  }
}

export function isAppHttpError(err: unknown): err is AppHttpError {
  return err instanceof AppHttpError || (typeof err === 'object' && err !== null && (err as any).name === 'AppHttpError');
}

export function resolveErrorCatalogEntry(statusOrKey: unknown): ErrorCatalogEntry {
  if (typeof statusOrKey === 'string') {
    const normalizedKey = statusOrKey.trim().toUpperCase();
    if (normalizedKey === 'OFFLINE' || normalizedKey === 'TIMEOUT') {
      return HTTP_ERROR_CATALOG[normalizedKey];
    }
    const parsedNum = Number(normalizedKey);
    if (Number.isFinite(parsedNum) && parsedNum in HTTP_ERROR_CATALOG) {
      return HTTP_ERROR_CATALOG[parsedNum as ErrorCatalogKey];
    }
  } else if (typeof statusOrKey === 'number' && statusOrKey in HTTP_ERROR_CATALOG) {
    return HTTP_ERROR_CATALOG[statusOrKey as ErrorCatalogKey];
  }

  return HTTP_ERROR_CATALOG[500];
}

export function normalizeHttpError(
  statusOrKey: ErrorCatalogKey | number | string,
  rawMessage?: unknown,
  fallback?: string,
  data?: any
): AppHttpError {
  const entry = resolveErrorCatalogEntry(statusOrKey);
  const safeFallback =
    typeof fallback === 'string' && fallback.trim() !== ''
      ? sanitizeErrorMessage(fallback, entry.message)
      : entry.message;

  const rawText = rawMessage === null || rawMessage === undefined ? '' : String(rawMessage).trim();
  const isGenericHttpStub = /^(?:Request failed with HTTP status|Server returned error)\s+\d+/i.test(rawText);
  const message =
    rawText === '' || isGenericHttpStub
      ? safeFallback
      : sanitizeErrorMessage(rawText, safeFallback);

  return new AppHttpError(message, {
    status: typeof entry.code === 'number' ? entry.code : undefined,
    code: entry.code,
    title: entry.title,
    retryable: entry.retryable,
    actionLabel: entry.actionLabel,
    data,
  });
}
