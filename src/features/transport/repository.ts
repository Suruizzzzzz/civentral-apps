import {
  appendTmmMobileFile,
  getPuvDriverTicket,
  getPuvViolation,
  requestTmmMobile,
  TMM_MOBILE_API_BASE_URL,
  TmmMobileAuthenticationError,
} from '@/src/services/tmm-mobile-api';
import {
  ContestStatus,
  ContestSubmission,
  DriverDashboard,
  DriverLink,
  DriverLinkSubmission,
  DriverTicketDetail,
  DriverTicketSummary,
  HearingRescheduleRequest,
  HearingRescheduleRequestSubmission,
  TicketServiceContext,
  TransportNotification,
  TransportRepository,
} from './types';

export { TmmMobileAuthenticationError as TransportAuthenticationError };

class ApiTransportRepository implements TransportRepository {
  private request<T>(path: string, init: RequestInit = {}): Promise<T> {
    return requestTmmMobile<T>(path, init);
  }

  getDriverLink(): Promise<DriverLink> {
    return this.request<DriverLink>('/mobile/driver/link.php');
  }

  async submitDriverLink(input: DriverLinkSubmission): Promise<DriverLink> {
    const body = new FormData();
    body.append('license_number', input.licenseNumber);
    body.append('license_expiry', input.licenseExpiry);
    body.append('plate_number', input.plateNumber);
    await appendTmmMobileFile(body, 'license_evidence', {
      uri: input.evidenceUri,
      name: input.evidenceName,
      type: input.evidenceMimeType,
    });
    await appendTmmMobileFile(body, 'orcr_evidence', {
      uri: input.orcrEvidenceUri,
      name: input.orcrEvidenceName,
      type: input.orcrEvidenceMimeType,
    });
    return requestTmmMobile<DriverLink>(
      '/mobile/driver/link-requests.php',
      { method: 'POST', body },
      true,
      60_000,
    );
  }

  getDashboard(): Promise<DriverDashboard> {
    return this.request<DriverDashboard>('/mobile/driver/dashboard.php');
  }

  getTickets(): Promise<DriverTicketSummary[]> {
    return this.request<DriverTicketSummary[]>('/mobile/driver/violations.php');
  }

  getTicket(
    ticketId: string,
    context: TicketServiceContext = {},
  ): Promise<DriverTicketDetail> {
    if (context.service === 'puv_driver') return getPuvDriverTicket(ticketId);
    if (context.service === 'operator') {
      return getPuvViolation(context.operatorNumber || '', ticketId);
    }
    return this.request<DriverTicketDetail>(
      `/mobile/driver/tickets.php?id=${encodeURIComponent(ticketId)}`,
    );
  }

  async submitContest(input: ContestSubmission): Promise<ContestStatus> {
    const body = new FormData();
    body.append('ticket_id', input.ticketId);
    body.append('service', input.service || 'private_driver');
    if (input.operatorNumber !== undefined) {
      body.append('operator_number', input.operatorNumber);
    }
    body.append('subject', input.subject);
    body.append('details', input.details);
    if (input.evidence) {
      await appendTmmMobileFile(body, 'evidence', {
        uri: input.evidence.uri,
        name: input.evidence.name,
        type: input.evidence.mimeType,
      });
    }
    return this.request<ContestStatus>('/mobile/driver/contests.php', {
      method: 'POST',
      body,
    });
  }

  requestHearingReschedule(
    input: HearingRescheduleRequestSubmission,
  ): Promise<HearingRescheduleRequest> {
    return this.request<HearingRescheduleRequest>(
      '/mobile/driver/hearing-reschedule-requests.php',
      {
        method: 'POST',
        body: JSON.stringify({
          ticket_id: input.ticketId,
          service: input.service || 'private_driver',
          operator_number: input.operatorNumber,
          preferred_hearing_at: input.preferredHearingAt,
          reason: input.reason,
        }),
      },
    );
  }

  getNotifications(): Promise<TransportNotification[]> {
    return this.request<TransportNotification[]>('/mobile/driver/notifications.php');
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    await this.request<{ id: string }>('/mobile/driver/notifications.php', {
      method: 'POST',
      body: JSON.stringify({ notification_id: notificationId }),
    });
  }
}

export const transportRepository: TransportRepository = new ApiTransportRepository();

export const transportRuntime = {
  isMock: false,
  apiBaseUrl: TMM_MOBILE_API_BASE_URL,
};
