export type DriverLinkStatus = 'not_linked' | 'pending' | 'approved' | 'rejected';
export type TicketStatus =
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'contested'
  | 'overdue'
  | 'voided';

export interface DriverLink {
  status: DriverLinkStatus;
  requestId?: string;
  driverName?: string;
  licenseNumberMasked?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface DriverDashboard {
  driverName: string;
  licenseNumberMasked: string;
  vehicleType?: string | { code?: string; name?: string };
  link: DriverLink;
  counts: {
    activeTickets: number;
    overdueTickets: number;
    openContests: number;
    pendingPayments: number;
  };
  recentTickets: DriverTicketSummary[];
}

export interface DriverTicketSummary {
  id: string;
  ticketNumber: string;
  uovrNumber?: string;
  violationName: string;
  plateNumber: string;
  occurredAt: string;
  penaltyAmount: number;
  dueAt?: string;
  status: TicketStatus;
}

export interface TicketTimelineItem {
  id: string;
  title: string;
  detail: string;
  occurredAt: string;
  complete: boolean;
  eventType?: string;
}

export interface TicketEvidence {
  id: string;
  type: 'original_frame' | 'vehicle_crop' | 'plate_crop' | 'video_clip' | 'review_snapshot';
  label: string;
  capturedAt: string;
  mediaUrl?: string;
}

export interface PaymentOrder {
  orderNumber: string;
  assessedAmount: number;
  status: 'issued' | 'presented_to_treasury' | 'verified' | 'cancelled';
  officialReceiptNumber?: string;
  verifiedAt?: string;
}

export interface ContestStatus {
  id: string;
  referenceNumber: string;
  status: 'submitted' | 'under_review' | 'hearing_scheduled' | 'resolved' | 'rejected' | 'withdrawn';
  hearingAt?: string;
  hearingLocation?: string;
  hearingInstructions?: string;
  hearingOfficerName?: string;
  rescheduleReason?: string;
  rescheduleRequest?: HearingRescheduleRequest | null;
  decision?: 'upheld' | 'voided' | 'amended';
  decisionNotes?: string;
  assessmentPending?: boolean;
}

export interface HearingRescheduleRequest {
  id: string;
  reason: string;
  preferredHearingAt?: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  reviewNote?: string | null;
  reviewedAt?: string | null;
  requestedAt: string;
}

export interface DriverTicketDetail extends DriverTicketSummary {
  debtor?: { type: 'operator' | 'puv_driver'; name: string; number: string } | null;
  vehicleType?: string | { code?: string; name?: string } | null;
  location: string;
  sourceType: 'cctv_detection' | 'officer_apprehension';
  legalSource: string;
  issuedAt: string;
  description: string;
  evidence: TicketEvidence[];
  timeline: TicketTimelineItem[];
  paymentOrder?: PaymentOrder;
  contest?: ContestStatus;
  allowedActions: ('pay' | 'contest' | 'view_payment' | 'view_contest')[];
}

export interface DriverLinkSubmission {
  licenseNumber: string;
  licenseExpiry: string;
  plateNumber: string;
  evidenceUri: string;
  evidenceName: string;
  evidenceMimeType: string;
  orcrEvidenceUri: string;
  orcrEvidenceName: string;
  orcrEvidenceMimeType: string;
}

export interface TicketServiceContext {
  service?: 'private_driver' | 'operator' | 'puv_driver';
  operatorNumber?: string;
}

export interface ContestSubmission extends TicketServiceContext {
  ticketId: string;
  subject: string;
  details: string;
  evidence?: {
    uri: string;
    name: string;
    mimeType: string;
  };
}

export interface HearingRescheduleRequestSubmission extends TicketServiceContext {
  ticketId: string;
  preferredHearingAt: string;
  reason: string;
}

export interface TransportNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  eventType?: string;
  ticketId?: string;
  puvDriverTicketId?: string;
  puvDriverService?: boolean;
  complaintId?: string;
  puvSubmissionId?: string;
  puvTicketId?: string;
  puvVehicleId?: string;
  puvOperatorNumber?: string;
  franchiseApplicationId?: string;
  franchiseOperatorNumber?: string;
  franchiseId?: string;
}

export interface TransportRepository {
  getDriverLink(): Promise<DriverLink>;
  submitDriverLink(input: DriverLinkSubmission): Promise<DriverLink>;
  getDashboard(): Promise<DriverDashboard>;
  getTickets(): Promise<DriverTicketSummary[]>;
  getTicket(ticketId: string, context?: TicketServiceContext): Promise<DriverTicketDetail>;
  submitContest(input: ContestSubmission): Promise<ContestStatus>;
  requestHearingReschedule(input: HearingRescheduleRequestSubmission): Promise<HearingRescheduleRequest>;
  getNotifications(): Promise<TransportNotification[]>;
  markNotificationRead(notificationId: string): Promise<void>;
}
