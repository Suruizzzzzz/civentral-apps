import { ApiClient } from './api-client';

export const CONCERN_CATEGORIES = [
  'Road & Infrastructure',
  'Garbage & Waste',
  'Flooding & Drainage',
  'Streetlights',
  'Public Transportation & Traffic',
  'Scholarship & Education',
  'Business Permits & Licensing',
  'Social Services & Welfare',
  'Urban Planning, Zoning & Housing',
  'Taxes, Fees & Treasury',
  'Public Safety',
  'Environment',
  'IT & Mobile App Support',
  'Government Service',
  'Other',
] as const;

export type ConcernCategory = (typeof CONCERN_CATEGORIES)[number];

export interface ConcernPhotoItem {
  id?: string;
  name: string;
  size?: string;
  uri?: string;
  data?: string;
}

export interface SubmitConcernPayload {
  title: string;
  description: string;
  category: string;
  sub_category?: string;
  location: string;
  barangay: string;
  district?: string;
  gps_coordinates?: string | null;
  citizen_user_id?: number | null;
  citizen_name?: string;
  citizen_phone?: string;
  citizen_email?: string;
  is_anonymous?: boolean;
  photos?: ConcernPhotoItem[];
}

export interface ConcernSubmissionResponse {
  status: 'success' | 'error';
  message?: string;
  ticket_number: string;
  concern_id?: number;
  data: {
    ticket_number: string;
    title: string;
    category: string;
    status: string;
    priority: string;
    detected_category: string;
    recommended_department: string;
    confidence_score: string;
    similar_concerns: string;
    submission_date: string;
  };
}

export interface SubmitResolutionFeedbackPayload {
  serviceName: string;
  referenceNumber: string;
  overallRating: number;
  qualityRating: number;
  staffRating: number;
  comments: string;
  citizenName: string;
  citizenEmail: string;
  citizenBarangay: string;
}

export class ConcernService {
  /**
   * Converts a local image URI (blob: or file:) into a base64 Data URL for JSON upload.
   */
  private static async uriToBase64(uri: string): Promise<string | null> {
    if (!uri) return null;
    if (uri.startsWith('data:image')) return uri;

    try {
      const res = await fetch(uri);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(typeof reader.result === 'string' ? reader.result : '');
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.warn('[ConcernService] Could not convert photo URI to base64:', err);
      return null;
    }
  }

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
   * Submits a citizen grievance concern through ApiClient (citizen subsystem).
   */
  public static async submitConcern(
    payload: SubmitConcernPayload
  ): Promise<ConcernSubmissionResponse> {
    const processedPhotos: { name: string; data?: string }[] = [];
    if (payload.photos && payload.photos.length > 0) {
      for (const p of payload.photos) {
        let base64Data = p.data;
        if (!base64Data && p.uri) {
          base64Data = (await this.uriToBase64(p.uri)) || undefined;
        }
        processedPhotos.push({
          name: p.name || 'evidence_photo.jpg',
          data: base64Data,
        });
      }
    }

    const requestPayload = {
      ...payload,
      photos: processedPhotos,
    };

    const raw = await ApiClient.post<any>('/submit-concern.php', requestPayload, {
      subsystem: 'citizen',
      unwrapEnvelope: false,
      timeoutMs: 35000,
    });

    const json = this.normalizePayload(raw);
    if (json && (json.status === 'success' || json.ticket_number || json.data?.ticket_number)) {
      return json as ConcernSubmissionResponse;
    }

    throw new Error(json?.message || 'Unable to submit your concern. Please try again.');
  }

  /**
   * Fetches citizen grievance reports through ApiClient (citizen subsystem).
   */
  public static async getMyReports(
    citizenUserId?: number | null,
    citizenEmail?: string | null,
    citizenPhone?: string | null
  ): Promise<any[]> {
    if (!citizenUserId && !citizenEmail && !citizenPhone) {
      return [];
    }

    const params: Record<string, string | number> = {};
    if (citizenUserId) params.citizen_user_id = citizenUserId;
    if (citizenEmail) params.citizen_email = citizenEmail;
    if (citizenPhone) params.citizen_phone = citizenPhone;

    try {
      const raw = await ApiClient.get<any>('/submit-concern.php', {
        subsystem: 'citizen',
        params,
        unwrapEnvelope: false,
        timeoutMs: 15000,
      });
      const json = this.normalizePayload(raw);
      if (json && json.status === 'success' && Array.isArray(json.recent_submissions)) {
        return json.recent_submissions;
      }
    } catch (err) {
      console.warn('[ConcernService] Failed to fetch citizen reports:', err);
    }

    return [];
  }

  /**
   * Submits resolution satisfaction feedback through ApiClient (citizen subsystem).
   */
  public static async submitResolutionFeedback(
    payload: SubmitResolutionFeedbackPayload
  ): Promise<boolean> {
    try {
      const raw = await ApiClient.post<any>('/submit-community-feedback.php', payload, {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        timeoutMs: 15000,
      });
      const json = this.normalizePayload(raw);
      return Boolean(json && (json.status === 'success' || json.success === true));
    } catch (err) {
      console.warn('[ConcernService] Resolution feedback submission error:', err);
      return false;
    }
  }
}
