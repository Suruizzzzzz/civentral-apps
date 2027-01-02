import { TMM_API_BASE_URL } from './tmm-api-config';

export const TMM_PUBLIC_API_BASE_URL = TMM_API_BASE_URL;

const TRANSPORT_REQUEST_TIMEOUT_MS = 15_000;

export class TmmPublicTimeoutError extends Error {
  constructor(message = 'The Transport service did not respond in time. Please try again.') {
    super(message);
    this.name = 'TmmPublicTimeoutError';
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export type CitizenVerificationKind = 'puv' | 'franchise';

export interface CitizenVerificationInput {
  code: string;
  kind: CitizenVerificationKind | null;
}

export interface PublicRoute {
  code: string;
  name: string;
  origin: string | null;
  destination: string | null;
  description: string | null;
}

export interface PublicLocation {
  code: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface PublicParkingAvailability {
  totalSpaces: number;
  availableSpaces: number;
  occupiedSpaces: number;
  lastUpdatedAt: string | null;
}

export type ParkingVehicleType = 'car' | 'motorcycle' | 'bike' | 'ebike' | 'tricycle' | 'van' | 'truck';

export const PARKING_VEHICLE_TYPES: ParkingVehicleType[] = [
  'car',
  'motorcycle',
  'bike',
  'ebike',
  'tricycle',
  'van',
  'truck',
];

export const PARKING_VEHICLE_TYPE_LABELS: Record<ParkingVehicleType, string> = {
  car: 'Car',
  motorcycle: 'Motorcycle',
  bike: 'Bike',
  ebike: 'E-bike',
  tricycle: 'Tricycle',
  van: 'Van',
  truck: 'Truck',
};

export interface PublicParkingLocation extends PublicLocation {
  availability: PublicParkingAvailability;
  allowedVehicleTypes?: ParkingVehicleType[] | null;
  ratePerHour?: number | null;
}

export interface PublicDrivingRoute {
  coordinates: { latitude: number; longitude: number }[];
  distanceMetres: number;
}

export type PublicTerminalServiceMode = 'jeepney' | 'modern_jeep' | 'bus' | 'van' | 'tricycle';
export type PublicTerminalDispatchStatus = 'available' | 'waiting' | 'boarding' | 'ready';
export type PublicTerminalPassengerStatus = 'seats_available' | 'nearly_full' | 'full';
export type PublicTerminalAlertType = 'delayed' | 'rerouted' | 'suspended';

export interface PublicTerminalBay {
  bayCode: string;
  mode: PublicTerminalServiceMode | null;
  status: PublicTerminalDispatchStatus;
  serviceLabel: string | null;
  destination: string | null;
  queuePosition: number | null;
  passengerStatus: PublicTerminalPassengerStatus | null;
  lastUpdatedAt: string | null;
}

export interface PublicTerminalAlert {
  serviceLabel: string | null;
  serviceMode: PublicTerminalServiceMode | null;
  type: PublicTerminalAlertType;
  message: string;
  publishedAt: string | null;
}

export interface PublicTerminalOperations {
  terminal: PublicLocation & { lastUpdatedAt: string | null };
  bays: PublicTerminalBay[];
  alerts: PublicTerminalAlert[];
}

export interface PuvVerification {
  isVerified: true;
  plateNumber: string;
  vehicleType: { code: string; name: string };
  vehicleDescription: string | null;
  franchiseNumber: string | null;
  route: PublicRoute | null;
}

export interface FranchiseVerification {
  isVerified: true;
  franchiseNumber: string;
  vehicleType: { code: string; name: string } | null;
  route: PublicRoute | null;
}

interface Pagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
}

interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}

async function readJsonResponse<T>(response: Response): Promise<T> {
  const body = await response.text();
  try {
    return JSON.parse(body) as T;
  } catch {
    if (response.status === 404) {
      throw new Error('Transport public endpoint is not deployed (HTTP 404).');
    }
    if (response.status === 502 || response.status === 503) {
      throw new Error(`Transport service is temporarily unavailable (HTTP ${response.status}).`);
    }
    throw new Error(`Transport service returned an invalid response (HTTP ${response.status}).`);
  }
}

async function fetchPublicWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = TRANSPORT_REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new TmmPublicTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestTmmPublic<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetchPublicWithTimeout(`${TMM_PUBLIC_API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Cannot connect to the Transport service. Check your internet connection.');
  }

  const payload = await readJsonResponse<ApiEnvelope<T>>(response);
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || 'The Transport service could not complete the request.');
  }

  return payload.data;
}

export function approvalSummaryPdfUrl(type: 'puv' | 'franchise', code: string, download = false): string {
  return `${TMM_PUBLIC_API_BASE_URL}/public/approval-summary.php?type=${type}&code=${encodeURIComponent(code)}${download ? '&download=1' : ''}`;
}

export function normalizeCitizenVerificationInput(value: string): CitizenVerificationInput {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error('Enter a QR code, plate number, or franchise number.');
  }

  if (!/^https?:\/\//i.test(normalized)) {
    if (normalized.length > 120) {
      throw new Error("This QR code isn't a supported public transport verification code.");
    }
    const kind: CitizenVerificationKind | null = /^PUV1-[A-Za-z0-9_-]{43}$/.test(normalized)
      ? 'puv'
      : /^FRN1-[A-Za-z0-9_-]{43}$/.test(normalized)
        ? 'franchise'
        : null;
    return { code: normalized, kind };
  }

  let verificationUrl: URL;
  try {
    verificationUrl = new URL(normalized);
  } catch {
    throw new Error("This QR code isn't a supported public transport verification code.");
  }

  const path = verificationUrl.pathname.replace(/\/+$/, '').toLowerCase();
  const kind: CitizenVerificationKind | null = path.endsWith('/public/franchise-verification.php')
    ? 'franchise'
    : path.endsWith('/public/puv-verification.php')
      ? 'puv'
      : null;
  const code = verificationUrl.searchParams.get('code')?.trim() ?? '';
  if (!kind || !code || code.length > 120) {
    throw new Error("This QR code isn't a supported public transport verification code.");
  }

  return { code, kind };
}

function codeQuery(code: string, expectedKind: CitizenVerificationKind): string {
  const input = normalizeCitizenVerificationInput(code);
  if (input.kind && input.kind !== expectedKind) {
    const label = input.kind === 'franchise' ? 'Franchise' : 'PUV';
    throw new Error(`This QR code belongs to a ${label} record.`);
  }
  return encodeURIComponent(input.code);
}

export const transportPublicApi = {
  verifyPuv(code: string): Promise<PuvVerification> {
    return requestTmmPublic<PuvVerification>(`/public/puv-verification.php?code=${codeQuery(code, 'puv')}`);
  },

  verifyFranchise(code: string): Promise<FranchiseVerification> {
    return requestTmmPublic<FranchiseVerification>(
      `/public/franchise-verification.php?code=${codeQuery(code, 'franchise')}`,
    );
  },

  getRoutes(page = 1): Promise<Paginated<PublicRoute>> {
    return requestTmmPublic<Paginated<PublicRoute>>(`/public/routes.php?page=${page}&per_page=50`);
  },

  getTerminals(page = 1): Promise<Paginated<PublicLocation>> {
    return requestTmmPublic<Paginated<PublicLocation>>(`/public/terminals.php?page=${page}&per_page=50`);
  },

  getTerminalOperations(code: string): Promise<PublicTerminalOperations> {
    const normalized = code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(normalized)) {
      throw new Error('Choose a valid terminal.');
    }

    return requestTmmPublic<PublicTerminalOperations>(
      '/public/terminal-operations.php?terminal=' + encodeURIComponent(normalized),
    );
  },

  getParkingLocations(page = 1): Promise<Paginated<PublicParkingLocation>> {
    return requestTmmPublic<Paginated<PublicParkingLocation>>(
      `/public/parking-locations.php?page=${page}&per_page=50`,
    );
  },

  getParkingDrivingRoute(
    code: string,
    origin: { latitude: number; longitude: number },
  ): Promise<PublicDrivingRoute> {
    const normalizedCode = code.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,120}$/.test(normalizedCode)) {
      throw new Error('Choose a valid parking area.');
    }
    if (!Number.isFinite(origin.latitude) || !Number.isFinite(origin.longitude)) {
      throw new Error('Your current location is unavailable.');
    }

    return requestTmmPublic<PublicDrivingRoute>('/public/parking-directions.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: normalizedCode,
        latitude: origin.latitude,
        longitude: origin.longitude,
      }),
    });
  },

  getTerminalDrivingRoute(
    code: string,
    origin: { latitude: number; longitude: number },
  ): Promise<PublicDrivingRoute> {
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(normalizedCode)) {
      throw new Error('Choose a valid terminal.');
    }
    if (!Number.isFinite(origin.latitude) || !Number.isFinite(origin.longitude)) {
      throw new Error('Your current location is unavailable.');
    }

    return requestTmmPublic<PublicDrivingRoute>('/public/terminal-directions.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: normalizedCode,
        latitude: origin.latitude,
        longitude: origin.longitude,
      }),
    });
  },
};
