import { CORE_API_BASE_URL } from './api-config';
import { AuthService } from './auth-service';
import { TmmSessionService } from './tmm-session-service';

export type DriverInvitationDetails = {
  account_mode: 'new' | 'existing';
  contact_type: 'email' | 'phone';
  contact: string;
  email_code_required: boolean;
  legal: { terms_version: string; privacy_version: string };
};

export class DriverInvitationRequestError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

export async function driverInvitationRequest(
  invitationId: string,
  token: string,
  action: 'inspect' | 'send_email_code' | 'complete',
  fields: Record<string, string | boolean> = {},
): Promise<DriverInvitationDetails | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const currentToken =
      AuthService.getAuthToken() || (await TmmSessionService.getRefreshToken());
    const response = await fetch(`${CORE_API_BASE_URL}/driver-invitation-claim.php`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
      },
      body: JSON.stringify({ ...fields, invitation_id: invitationId, token, action }),
    });
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object') {
      throw new Error('The verification service returned an invalid response.');
    }
    const result = payload as Record<string, unknown>;
    if (!response.ok || result.status !== 'success') {
      throw new DriverInvitationRequestError(
        typeof result.message === 'string' ? result.message : 'Could not verify this invitation.',
        typeof result.code === 'string' ? result.code : 'request_failed',
      );
    }
    if (action !== 'inspect') return null;
    const data = result.data as Partial<DriverInvitationDetails> | undefined;
    if (
      !data ||
      !['new', 'existing'].includes(data.account_mode ?? '') ||
      typeof data.contact !== 'string' ||
      !['email', 'phone'].includes(data.contact_type ?? '') ||
      typeof data.email_code_required !== 'boolean' ||
      typeof data.legal?.terms_version !== 'string' ||
      typeof data.legal?.privacy_version !== 'string'
    ) {
      throw new Error('The verification service returned incomplete invitation details.');
    }
    return data as DriverInvitationDetails;
  } catch (error) {
    if (error instanceof DriverInvitationRequestError) throw error;
    throw new Error('The invitation service could not be reached. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}
