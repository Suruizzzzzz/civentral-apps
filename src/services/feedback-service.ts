import { ApiClient } from './api-client';

export const MUNICIPAL_SERVICES = [
  'Education & Scholarship Portal',
  'ID Issuance Application',
  'Certificate & Document Requests',
  'Report a Concern / Grievance',
  'Business Permit & Licensing (BPLO)',
  'Real Property Tax (RPT)',
  'Health & Medical Clinic Services',
  'Social Welfare & Relief Aid',
  'Zoning & Housing Clearance',
  'Transport & Mobility Services',
  'Public Facilities & Reservations',
  'General City Hall & Customer Assistance',
  'Other Municipal Service',
] as const;

export const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'] as const;

export interface FeedbackAttachmentPayload {
  name: string;
  size: string;
  data?: string;
}

export interface SubmitFeedbackPayload {
  serviceName: string;
  referenceNumber: string;
  overallRating: number;
  qualityRating: number;
  staffRating: number;
  comments: string;
  citizenName: string;
  citizenEmail: string;
  citizenBarangay: string;
  attachment: FeedbackAttachmentPayload | null;
}

export interface FeedbackSubmissionResult {
  referenceNumber: string;
  submissionDate: string;
  serviceName: string;
  overallRating: number;
}

export class FeedbackService {
  private static parseJsonSafely(text: string): any {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  private static normalizePayload(raw: unknown): any {
    if (typeof raw === 'string') {
      return this.parseJsonSafely(raw);
    }
    return raw;
  }

  /**
   * Submits citizen community feedback through ApiClient (citizen subsystem).
   */
  public static async submitCommunityFeedback(
    payload: SubmitFeedbackPayload
  ): Promise<FeedbackSubmissionResult> {
    const raw = await ApiClient.post<any>('/submit-community-feedback.php', payload, {
      subsystem: 'citizen',
      unwrapEnvelope: false,
      timeoutMs: 35000,
    });

    const json = this.normalizePayload(raw);
    if (json && (json.status === 'success' || json.success === true) && json.data) {
      const data = json.data;
      return {
        referenceNumber: data.referenceNumber || data.reference_number || 'Logged',
        submissionDate: data.submissionDate || data.submission_date || new Date().toLocaleString(),
        serviceName: data.serviceName || payload.serviceName,
        overallRating: Number(data.overallRating || payload.overallRating),
      };
    }

    throw new Error(json?.message || 'Unable to submit feedback. Please try again.');
  }
}
