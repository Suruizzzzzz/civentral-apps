import { TMM_API_BASE_URL } from './tmm-api-config';
import { TmmSessionService, type TmmSession } from './tmm-session-service';
import { AuthService } from './auth-service';
import type { DriverTicketDetail, DriverTicketSummary } from '@/src/features/transport/types';

export {
  approvalSummaryPdfUrl,
  requestTmmPublic,
  TmmPublicTimeoutError,
} from './tmm-public-api';

export const TMM_MOBILE_API_BASE_URL = TMM_API_BASE_URL;

const TRANSPORT_REQUEST_TIMEOUT_MS = 15_000;

export class TmmMobileTimeoutError extends Error {
  constructor(message = 'The Transport service did not respond in time. Please try again.') {
    super(message);
    this.name = 'TmmMobileTimeoutError';
  }
}

export class TmmMobileAuthenticationError extends Error {
  constructor(message = 'Your Transport session has expired or requires sign-in. Please sign in again.') {
    super(message);
    this.name = 'TmmMobileAuthenticationError';
  }
}

export class TmmMobileValidationError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors: { field?: string; message?: string; code?: string }[],
  ) {
    super(message);
    this.name = 'TmmMobileValidationError';
  }
}

export interface TmmMobileUploadFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: { code?: string; field?: string; message?: string }[];
  meta?: { request_id?: string };
}

export async function appendTmmMobileFile(
  form: FormData,
  fieldName: string,
  file: TmmMobileUploadFile,
): Promise<void> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', file.uri);
    request.responseType = 'blob';
    request.onload = () => {
      if (request.status === 0 || (request.status >= 200 && request.status < 300)) {
        const response = request.response as Blob;
        resolve(response.slice(0, response.size, file.type));
        return;
      }
      reject(new Error('The selected file could not be opened. Please choose it again.'));
    };
    request.onerror = () =>
      reject(new Error('The selected file could not be opened. Please choose it again.'));
    request.send();
  });
  form.append(fieldName, blob, file.name);
}

export function resolveTmmMobileMediaUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  if (!path.startsWith('/')) {
    return `${TMM_MOBILE_API_BASE_URL}/${path}`;
  }
  const origin = TMM_MOBILE_API_BASE_URL.match(/^https?:\/\/[^/]+/i)?.[0];
  return origin ? `${origin}${path}` : path;
}

export async function getTmmMobileMediaHeaders(): Promise<Record<string, string> | null> {
  const accessToken = await TmmSessionService.getAccessToken();
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : null;
}

async function fetchTransportWithTimeout(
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
      throw new TmmMobileTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function readJsonResponse<T>(response: Response, serviceName: string): Promise<T> {
  const body = await response.text();
  try {
    return JSON.parse(body) as T;
  } catch {
    if (response.status === 404) {
      throw new Error(`${serviceName} endpoint is not deployed (HTTP 404).`);
    }
    if (response.status === 502 || response.status === 503) {
      throw new Error(`${serviceName} is temporarily unavailable (HTTP ${response.status}).`);
    }
    throw new Error(`${serviceName} returned an invalid response (HTTP ${response.status}).`);
  }
}

export function refreshTmmMobileSession(): Promise<TmmSession> {
  return TmmSessionService.refreshSession();
}

export async function requestTmmMobile<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
  timeoutMs = TRANSPORT_REQUEST_TIMEOUT_MS,
): Promise<T> {
  let accessToken: string;
  try {
    accessToken = await TmmSessionService.ensureSession();
  } catch (error) {
    if (error instanceof TmmMobileAuthenticationError) throw error;
    throw new TmmMobileAuthenticationError(
      error instanceof Error ? error.message : undefined,
    );
  }

  const requestUrl = `${TMM_MOBILE_API_BASE_URL}${path}`;
  const sendRequest = (token: string): Promise<Response> =>
    fetchTransportWithTimeout(
      requestUrl,
      {
        ...init,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
          ...init.headers,
        },
      },
      timeoutMs,
    );

  let response: Response;
  try {
    response = await sendRequest(accessToken);
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error('Cannot connect to the Transport service. Check your internet connection.');
  }

  if (response.status === 401 && retry) {
    try {
      const currentAccessToken = await TmmSessionService.getAccessToken();
      accessToken =
        currentAccessToken && currentAccessToken !== accessToken
          ? currentAccessToken
          : (await TmmSessionService.refreshSession()).accessToken;
      response = await sendRequest(accessToken);
    } catch (error) {
      if (error instanceof TmmMobileAuthenticationError) throw error;
      throw new TmmMobileAuthenticationError(
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  const payload = await readJsonResponse<ApiEnvelope<T>>(response, 'Transport service');
  if (response.status === 401) {
    await TmmSessionService.clearSession();
    throw new TmmMobileAuthenticationError(payload.message);
  }
  if (!response.ok || !payload.success) {
    if (response.status === 422 && payload.errors?.some((error) => error.field)) {
      throw new TmmMobileValidationError(
        payload.message || 'Check the highlighted fields.',
        payload.errors,
      );
    }
    throw new Error(payload.message || 'The Transport service could not complete the request.');
  }

  return payload.data;
}

export interface PuvViolationList {
  items: DriverTicketSummary[];
  summary: { total: number; outstanding: number; assessedAmount: number };
  pagination: { page: number; totalPages: number };
}

export function getPuvViolations(operatorNumber: string, page = 1): Promise<PuvViolationList> {
  return requestTmmMobile(
    `/mobile/operator/violations.php?operator_number=${encodeURIComponent(operatorNumber)}&page=${page}`,
  );
}

export function getPuvViolation(
  operatorNumber: string,
  ticketId: string,
): Promise<DriverTicketDetail> {
  return requestTmmMobile(
    `/mobile/operator/violations.php?operator_number=${encodeURIComponent(operatorNumber)}&id=${encodeURIComponent(ticketId)}`,
  );
}

export function getPuvDriverTickets(page = 1): Promise<PuvViolationList> {
  return requestTmmMobile(`/mobile/puv-driver/tickets.php?page=${page}`);
}

export async function getPuvDriverTicket(ticketId: string): Promise<DriverTicketDetail> {
  const ticket = await requestTmmMobile<DriverTicketDetail>(
    `/mobile/puv-driver/tickets.php?id=${encodeURIComponent(ticketId)}`,
  );
  if (ticket.debtor?.type !== 'puv_driver') {
    throw new Error('This ticket is unavailable in PUV Driver.');
  }
  return ticket;
}

export type TreasuryPaymentMethod =
  | 'GCash'
  | 'PayMaya'
  | 'Bank Transfer'
  | 'Debit/Credit Card';

export async function startTreasuryCheckout(input: {
  ticket_id: string;
  service: 'private_driver' | 'operator' | 'puv_driver';
  operator_number?: string;
}): Promise<{
  checkoutUrl: string;
  paymentReference: string;
  paymentMethod: TreasuryPaymentMethod;
}> {
  const identity = await TmmSessionService.getIdentity();
  const fallbackUser = AuthService.getCurrentUser();
  const receiptEmail = (identity?.email || fallbackUser.email || '').trim();
  if (receiptEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiptEmail)) {
    throw new Error('Your account email is unavailable. Sign in again before starting payment.');
  }

  const result = await requestTmmMobile<{
    checkoutUrl: string;
    paymentReference: string;
    paymentMethod: TreasuryPaymentMethod;
  }>(
    '/mobile/payment-checkout.php',
    {
      method: 'POST',
      body: JSON.stringify({ ...input, email: receiptEmail, payment_method: 'GCash' }),
    },
    false,
    25_000,
  );

  const url = new URL(result.checkoutUrl);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443') ||
    !['checkout.paymongo.com', 'revenue.civentral.tech'].includes(url.hostname)
  ) {
    throw new Error('Treasury returned an unavailable payment link.');
  }
  return result;
}

export type OperatorAccountLinkStatus = 'pending' | 'approved' | 'rejected' | 'removed';
export type PuvSubmissionType = 'operator_profile' | 'new_vehicle' | 'registration_update';
export type PuvSubmissionStatus =
  | 'draft'
  | 'pending_review'
  | 'needs_revision'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface OperatorAccountLink {
  linkId: string;
  status: OperatorAccountLinkStatus;
  requestedAt: string;
  verifiedAt: string | null;
  reviewNote: string | null;
  registrationSubmissionId: string | null;
  registrationSubmissionStatus: PuvSubmissionStatus | null;
  registrationBusinessName: string | null;
  operator: {
    operatorNumber: string;
    businessName: string;
    contactNumber: string | null;
    address: string;
    status: 'active';
  } | null;
}

export async function getOperatorAccountLinks(): Promise<OperatorAccountLink[]> {
  const data = await requestTmmMobile<{ items: OperatorAccountLink[] }>(
    '/mobile/operator/account-link.php',
  );
  return data.items;
}

export interface FranchiseFee {
  amount: string;
  source: string;
}

export interface OwnedFranchise {
  renewalFee?: FranchiseFee | null;
  id: string;
  franchiseNumber: string;
  status: 'active' | 'suspended' | 'expired' | string;
  hasApprovalPdf: boolean;
  suspendedReason: string | null;
  issuedAt: string;
  expiresAt: string;
  isExpiringSoon: boolean;
  authorizedUnits: number;
  assignedUnits: number;
  hasActiveQr: boolean;
  qrCode: string | null;
  qrLabelPath: string | null;
  vehicleType: { code: string; name: string } | null;
  route: { code: string; name: string; origin: string | null; destination: string | null } | null;
}

export interface OwnedFranchiseDetails extends OwnedFranchise {
  vehicles: {
    assignmentId: string;
    id: string;
    plateNumber: string;
    make: string | null;
    model: string | null;
    registrationExpiry: string | null;
    status: string;
    assignedAt: string;
  }[];
  candidateVehicles: {
    id: string;
    plateNumber: string;
    make: string | null;
    model: string | null;
    registrationExpiry: string | null;
  }[];
  statusHistory: { status: 'active' | 'suspended'; reason: string | null; occurredAt: string }[];
  applicationHistory: {
    id: string;
    applicationNumber: string;
    type: string;
    status: string;
    proposedIssuedAt: string | null;
    proposedExpiresAt: string | null;
    submittedAt: string | null;
    decidedAt: string | null;
    reviewNotes?: string | null;
  }[];
}

export interface OwnedFranchiseApplication {
  id: string | null;
  applicationNumber: string;
  type: 'new' | 'renewal' | 'amendment';
  status: 'pending' | 'needs_revision' | 'approved' | 'rejected' | 'cancelled' | string;
  franchiseNumber: string | null;
  proposedIssuedAt: string | null;
  proposedExpiresAt: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  reviewNotes?: string | null;
  route: { code: string; name: string } | null;
}

export interface MyFranchiseDashboard {
  operator: { operatorNumber: string; businessName: string };
  summary: { total: number; active: number; expiringSoon: number; needsAttention: number };
  items: OwnedFranchise[];
  applications: OwnedFranchiseApplication[];
}

export async function getMyFranchises(operatorNumber: string): Promise<MyFranchiseDashboard> {
  return requestTmmMobile<MyFranchiseDashboard>(
    `/mobile/operator/franchises.php?operator_number=${encodeURIComponent(operatorNumber)}`,
  );
}

export async function getOwnedFranchise(
  operatorNumber: string,
  id: string,
): Promise<OwnedFranchiseDetails> {
  return requestTmmMobile<OwnedFranchiseDetails>(
    `/mobile/operator/franchises.php?operator_number=${encodeURIComponent(operatorNumber)}&id=${encodeURIComponent(id)}`,
  );
}

export async function assignFranchiseUnit(
  operatorNumber: string,
  franchiseId: string,
  vehicleId: string,
): Promise<void> {
  await requestTmmMobile('/mobile/operator/franchise-units.php', {
    method: 'POST',
    body: JSON.stringify({
      operator_number: operatorNumber,
      franchise_id: franchiseId,
      vehicle_id: vehicleId,
    }),
  });
}

export async function releaseFranchiseUnit(
  operatorNumber: string,
  assignmentId: string,
): Promise<void> {
  await requestTmmMobile('/mobile/operator/franchise-units.php', {
    method: 'PATCH',
    body: JSON.stringify({
      operator_number: operatorNumber,
      assignment_id: assignmentId,
    }),
  });
}

export interface FranchiseApplicationDocument {
  reviewStatus?: 'pending' | 'verified' | 'correction';
  correctionNote?: string | null;
  id: string;
  type: string;
  name: string;
  mimeType: string;
  size: number;
  referenceNumber: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface FranchiseApplicationDetails extends Omit<OwnedFranchiseApplication, 'id'> {
  replayed?: boolean;
  fee?: FranchiseFee | null;
  id: string;
  applicationType: 'new' | 'renewal';
  operatorNumber: string;
  businessName: string;
  franchiseNumber: string;
  currentExpiresAt: string | null;
  route: { code: string; name: string };
  vehicleType: { code: string; name: string };
  requestedUnits: number;
  applicantNotes: string | null;
  reviewNotes: string | null;
  documents: FranchiseApplicationDocument[];
  requiredDocuments: string[];
  missingDocuments: string[];
}

export interface FranchiseRouteChoice {
  code: string;
  name: string;
  vehicleLimit?: number | null;
  availableUnits?: number | null;
  authorizedUnits?: number;
  assignedUnits?: number;
}

export interface PassengerPolicy {
  vehicleTypeCode: string;
  vehicleTypeName: string;
  passengerLimit: number | null;
  rule: string;
  source: string;
  violation: string | null;
  penalties: {
    offense: 'fixed' | 'first' | 'second' | 'third' | 'subsequent';
    responsibleParty: 'driver' | 'operator';
    amount: string;
    source: string;
  }[];
}

export interface FranchiseReferenceData {
  fees?: Record<string, FranchiseFee>;
  passengerPolicies?: PassengerPolicy[];
  routes: FranchiseRouteChoice[];
  unavailableRoutes?: FranchiseRouteChoice[];
  proposedIssuedAt?: string;
  proposedExpiresAt?: string;
  vehicleTypes: { code: string; name: string }[];
  documentTypes: { code: string; name: string }[];
}

export async function getFranchiseReferences(
  operatorNumber: string,
  applicationId?: string,
): Promise<FranchiseReferenceData> {
  const application = applicationId ? `&application_id=${encodeURIComponent(applicationId)}` : '';
  return requestTmmMobile(
    `/mobile/operator/franchise-references.php?operator_number=${encodeURIComponent(operatorNumber)}${application}`,
  );
}

export async function getFranchiseApplication(
  id: string,
): Promise<FranchiseApplicationDetails> {
  return requestTmmMobile(
    `/mobile/operator/franchise-applications.php?id=${encodeURIComponent(id)}`,
  );
}

export async function submitFranchiseApplication(
  input: Record<string, string | number>,
  documents: Record<string, TmmMobileUploadFile>,
): Promise<FranchiseApplicationDetails> {
  const form = new FormData();
  Object.entries(input).forEach(([key, value]) => form.append(key, String(value)));
  for (const [type, file] of Object.entries(documents)) {
    await appendTmmMobileFile(form, `document_${type}`, file);
  }
  return requestTmmMobile(
    '/mobile/operator/franchise-submit.php',
    { method: 'POST', body: form },
    true,
    60_000,
  );
}

export async function updateFranchiseApplication(
  input: Record<string, unknown>,
): Promise<FranchiseApplicationDetails> {
  return requestTmmMobile('/mobile/operator/franchise-applications.php', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function changeFranchiseApplicationStatus(
  id: string,
  action: 'submit' | 'cancel',
): Promise<FranchiseApplicationDetails> {
  return requestTmmMobile('/mobile/operator/franchise-applications.php', {
    method: 'PATCH',
    body: JSON.stringify({ id, action }),
  });
}

export async function uploadFranchiseDocument(
  applicationId: string,
  documentType: string,
  file: TmmMobileUploadFile,
): Promise<void> {
  const form = new FormData();
  form.append('application_id', applicationId);
  form.append('document_type', documentType);
  await appendTmmMobileFile(form, 'document', file);
  await requestTmmMobile('/mobile/operator/franchise-documents.php', {
    method: 'POST',
    body: form,
  });
}

export async function deleteFranchiseDocument(id: string): Promise<void> {
  await requestTmmMobile('/mobile/operator/franchise-documents.php', {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });
}

export interface PuvOperatorProfile {
  operatorNumber: string;
  businessName: string;
  contactNumber: string | null;
  address: string;
  status: string;
  counts: {
    totalPuvs: number;
    activePuvs: number;
    expiringPuvs: number;
    pendingSubmissions: number;
    needsRevision: number;
  };
}

export interface PuvOwnedVehicle {
  id: string;
  plateNumber: string;
  engineNumber: string | null;
  chassisNumber: string | null;
  make: string | null;
  model: string | null;
  modelYear: number | null;
  color: string | null;
  vehicleType: { code: string | null; name: string | null };
  orCrReference: string | null;
  registrationExpiry: string | null;
  status: string;
  hasApprovalPdf: boolean;
  franchise: { number: string; status: string } | null;
  driverName: string | null;
}

export interface PuvReferenceData {
  passengerPolicies?: PassengerPolicy[];
  vehicleTypes: { code: string; name: string }[];
  documentTypes: { code: string; name: string }[];
  submissionStatuses: PuvSubmissionStatus[];
}

export interface PuvQrStatus {
  vehicleId: string;
  plateNumber: string;
  hasActiveQr: boolean;
  passesPublicVerification: boolean;
  verificationStatus:
    | 'approved'
    | 'vehicle_inactive'
    | 'registration_expired'
    | 'approval_required'
    | 'qr_unavailable';
  qrCode: string | null;
  labelPath: string | null;
}

export interface PuvSubmissionSummary {
  id: string;
  submissionNumber: string;
  type: PuvSubmissionType;
  status: PuvSubmissionStatus;
  operatorNumber: string;
  businessName: string;
  submittedAt: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PuvSubmissionDocument {
  id: string;
  type: string;
  name: string;
  mimeType: string;
  size: number;
  sha256: string;
  createdAt: string;
}

export interface PuvSubmissionDetails extends PuvSubmissionSummary {
  current: Record<string, unknown> | null;
  proposed: Record<string, unknown>;
  documents: PuvSubmissionDocument[];
  history: {
    fromStatus: PuvSubmissionStatus | null;
    toStatus: PuvSubmissionStatus;
    note: string | null;
    createdAt: string;
  }[];
}

export async function getPuvOperatorProfile(
  operatorNumber: string,
): Promise<PuvOperatorProfile> {
  return requestTmmMobile<PuvOperatorProfile>(
    `/mobile/operator/profile.php?operator_number=${encodeURIComponent(operatorNumber)}`,
  );
}

export async function getPuvReferences(): Promise<PuvReferenceData> {
  return requestTmmMobile<PuvReferenceData>('/mobile/operator/references.php');
}

export interface PuvRouteSubmission {
  id: string;
  routeCode: string;
  name: string;
  origin: string;
  destination: string;
  description: string | null;
  status: 'pending' | 'active' | 'inactive' | 'rejected';
  reviewNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getPuvRouteSubmissions(
  operatorNumber: string,
): Promise<{ items: PuvRouteSubmission[] }> {
  return requestTmmMobile(
    `/mobile/operator/routes.php?operator_number=${encodeURIComponent(operatorNumber)}`,
  );
}

export async function createPuvRouteSubmission(input: {
  operator_number: string;
  name: string;
  origin: string;
  destination: string;
  description?: string;
}): Promise<{ id: string; routeCode: string; status: 'pending' }> {
  return requestTmmMobile('/mobile/operator/routes.php', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getOwnedPuvs(
  operatorNumber: string,
  page = 1,
): Promise<{ items: PuvOwnedVehicle[] }> {
  return requestTmmMobile<{ items: PuvOwnedVehicle[] }>(
    `/mobile/operator/vehicles.php?operator_number=${encodeURIComponent(operatorNumber)}&page=${page}`,
  );
}

export async function getOwnedPuv(
  operatorNumber: string,
  id: string,
): Promise<PuvOwnedVehicle> {
  return requestTmmMobile<PuvOwnedVehicle>(
    `/mobile/operator/vehicles.php?operator_number=${encodeURIComponent(operatorNumber)}&id=${encodeURIComponent(id)}`,
  );
}

export async function getOwnedPuvQr(
  operatorNumber: string,
  id: string,
): Promise<PuvQrStatus> {
  return requestTmmMobile<PuvQrStatus>(
    `/mobile/operator/vehicle-qr.php?operator_number=${encodeURIComponent(operatorNumber)}&id=${encodeURIComponent(id)}`,
  );
}

export async function getPuvSubmission(id: string): Promise<PuvSubmissionDetails> {
  return requestTmmMobile<PuvSubmissionDetails>(
    `/mobile/operator/submissions.php?id=${encodeURIComponent(id)}`,
  );
}

export async function getPuvSubmissions(
  operatorNumber: string,
  status = 'all',
  page = 1,
  type = 'all',
): Promise<{ items: PuvSubmissionSummary[] }> {
  return requestTmmMobile<{ items: PuvSubmissionSummary[] }>(
    `/mobile/operator/submissions.php?operator_number=${encodeURIComponent(operatorNumber)}&status=${encodeURIComponent(status)}&type=${encodeURIComponent(type)}&page=${page}`,
  );
}

export async function createPuvSubmission(
  input: Record<string, unknown>,
): Promise<{ id: string; submissionNumber: string; type: PuvSubmissionType; status: 'draft' }> {
  return requestTmmMobile('/mobile/operator/submissions.php', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updatePuvSubmission(
  input: Record<string, unknown>,
): Promise<{ id: string; status: 'draft' }> {
  return requestTmmMobile('/mobile/operator/submissions.php', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function changePuvSubmissionStatus(
  id: string,
  action: 'submit' | 'cancel',
): Promise<{ id: string; status: PuvSubmissionStatus }> {
  return requestTmmMobile('/mobile/operator/submissions.php', {
    method: 'PATCH',
    body: JSON.stringify({ id, action }),
  });
}

export async function uploadPuvSubmissionDocument(
  submissionId: string,
  documentType: string,
  file: TmmMobileUploadFile,
): Promise<{ items: PuvSubmissionDocument[] }> {
  const form = new FormData();
  form.append('submission_id', submissionId);
  form.append('document_type', documentType);
  await appendTmmMobileFile(form, 'document', file);
  return requestTmmMobile('/mobile/operator/documents.php', {
    method: 'POST',
    body: form,
  });
}

export async function deletePuvSubmissionDocument(
  id: string,
): Promise<{ items: PuvSubmissionDocument[] }> {
  return requestTmmMobile('/mobile/operator/documents.php', {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });
}

export interface PuvDriver {
  id: string;
  appealStatus?: 'pending' | 'approved' | 'rejected' | null;
  appeal?: { rejectedAt: string; documents: ('driver_license' | 'government_id')[] } | null;
  name: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  mobileNumber: string | null;
  email?: string | null;
  contact?: string | null;
  licenseNumber: string;
  licenseExpiry: string;
  address: string;
  emergencyContact: string | null;
  status: 'pending' | 'active' | 'rejected' | 'inactive';
  reviewNote: string | null;
  assignment: {
    id: string;
    vehicleId: string;
    plateNumber: string;
    vehicleTypeName: string | null;
  } | null;
}

export interface PuvDriverRegistry {
  items: PuvDriver[];
  availableVehicles: {
    id: string;
    plate_number: string;
    vehicle_type_name: string | null;
    make: string | null;
    model: string | null;
  }[];
}

export async function getPuvDrivers(operatorNumber: string): Promise<PuvDriverRegistry> {
  return requestTmmMobile(
    `/mobile/operator/drivers.php?operator_number=${encodeURIComponent(operatorNumber)}`,
  );
}

export async function registerPuvDriver(
  input: Record<string, string>,
  documents: Partial<Record<'driver_license' | 'government_id', TmmMobileUploadFile>>,
): Promise<{ id: string; status: 'pending' }> {
  if (input.action !== 'appeal' && (!documents.driver_license || !documents.government_id)) {
    throw new Error('Choose the driver licence and government ID.');
  }
  const form = new FormData();
  Object.entries(input).forEach(([key, value]) => form.append(key, value));
  if (documents.driver_license) {
    await appendTmmMobileFile(form, 'driver_license', documents.driver_license);
  }
  if (documents.government_id) {
    await appendTmmMobileFile(form, 'government_id', documents.government_id);
  }
  return requestTmmMobile(
    '/mobile/operator/drivers.php',
    { method: 'POST', body: form },
    true,
    60_000,
  );
}

export async function changePuvDriverAssignment(
  input: Record<string, unknown>,
): Promise<{ id: string }> {
  return requestTmmMobile('/mobile/operator/drivers.php', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
