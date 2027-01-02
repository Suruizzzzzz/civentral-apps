import { ApiClient } from './api-client';

export interface IdApplicationRecord {
  id: number;
  reference_no: string;
  citizen_user_id?: number | null;
  id_category: 'citizen_id' | 'barangay_id' | 'solo_parent_id' | 'pwd_id' | 'senior_citizen_id' | string;
  id_title: string;
  application_type: 'New Application' | 'Renewal' | 'Replacement' | string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  gender: string;
  birthdate?: string | null;
  civil_status: string;
  contact_number: string;
  email?: string | null;
  street_address: string;
  barangay: string;
  district?: string;
  resident_since?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
  signature_url?: string | null;
  e_signature_name?: string | null;
  signature_mode?: 'upload' | 'esignature' | string | null;
  issuing_bureau: string;
  claim_office: string;
  estimated_turnaround: string;
  primary_doc_name?: string | null;
  primary_doc_url?: string | null;
  photo_2x2_url?: string | null;
  support_doc_name?: string | null;
  support_doc_url?: string | null;
  status:
    | 'Pending Review'
    | 'Under Review'
    | 'Processing & Verification'
    | 'Approved'
    | 'Ready to Print'
    | 'Ready for Release'
    | 'Claimed'
    | 'Completed'
    | 'Rejected'
    | string;
  review_notes?: string | null;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  released_by?: string | null;
  released_at?: string | null;
  created_at: string;
  updated_at?: string;
  validity_years?: number | null;
  valid_until?: string | null;
}

export interface SubmitIdApplicationPayload {
  reference_no?: string;
  id_category: string;
  id_title: string;
  application_type: 'New Application' | 'Renewal' | 'Replacement' | string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  gender: string;
  birthdate?: string;
  civil_status: string;
  contact_number: string;
  email?: string;
  street_address: string;
  barangay: string;
  district?: string;
  resident_since?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relation?: string | null;
  signature_url?: string | null;
  e_signature_name?: string | null;
  signature_mode?: 'upload' | 'esignature' | string | null;
  issuing_bureau: string;
  primary_doc_name?: string;
  primary_doc_url?: string | null;
  photo_2x2_url?: string | null;
  claim_office: string;
  estimated_turnaround: string;
  citizen_user_id?: number | null;
}

export interface SubmitIdApplicationResponse {
  success: boolean;
  code?: string;
  data?: {
    id?: number;
    reference_no?: string;
    claim_office?: string;
    estimated_turnaround?: string;
    status?: string;
  };
  message?: string;
  valid_until?: string;
  renewal_opens_at?: string;
}

export const CIVENTRAL_ID_ISSUANCE_DEFAULTS = {
  idCategory: 'citizen_id',
  idTitle: 'Civentral Citizen Unified ID Card',
  issuingBureau: 'Civentral Civil Registry & Identity Management Bureau',
  claimOffice: 'Civentral City Hall - Civil Registry Release Window 6',
  estimatedTurnaround: '3 to 5 Business Days',
} as const;

export class IdIssuanceService {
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
      return null;
    }
  }

  private static normalizePayload(raw: unknown): any {
    if (typeof raw === 'string') {
      return this.parseJsonSafely(raw);
    }
    return raw;
  }

  private static async uriToBase64(uri: string): Promise<string | null> {
    if (!uri) return null;
    if (/^data:image\//i.test(uri)) return uri;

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
      console.warn('[IdIssuanceService] Could not convert asset URI to base64:', err);
      return null;
    }
  }

  /**
   * Fetches ID issuance requests by citizen_user_id, email, or reference_no
   * through ApiClient (citizen subsystem).
   */
  public static async getMyApplications(
    userId?: number | null,
    email?: string | null,
    referenceNo?: string | null
  ): Promise<IdApplicationRecord[]> {
    const cleanEmail = email?.trim() || '';
    const cleanRef = referenceNo?.trim() || '';
    const validUserId = userId && userId > 0 ? userId : null;

    if (!validUserId && !cleanEmail && !cleanRef) {
      return [];
    }

    const params: Record<string, string | number> = {};
    if (cleanRef) {
      params.reference_no = cleanRef;
    } else {
      if (validUserId) params.citizen_user_id = validUserId;
      if (cleanEmail) {
        params.email = cleanEmail;
        params.citizen_email = cleanEmail;
      }
    }

    try {
      const raw = await ApiClient.get<any>('/submit-id-application.php', {
        subsystem: 'citizen',
        params,
        unwrapEnvelope: false,
        timeoutMs: 12000,
      });

      const json = this.normalizePayload(raw);
      if (json && json.status === 'success' && Array.isArray(json.data)) {
        return json.data as IdApplicationRecord[];
      }
    } catch (err) {
      console.warn('[IdIssuanceService] Failed to fetch ID applications:', err);
    }

    return [];
  }

  /**
   * Submits a secondary physical ID issuance / renewal / replacement request
   * through ApiClient (citizen subsystem).
   */
  public static async submitApplication(
    payload: SubmitIdApplicationPayload
  ): Promise<SubmitIdApplicationResponse> {
    const processedPayload: SubmitIdApplicationPayload = { ...payload };

    if (
      payload.photo_2x2_url &&
      !/^data:image\//i.test(payload.photo_2x2_url) &&
      !/^https?:\/\//i.test(payload.photo_2x2_url)
    ) {
      const b64 = await this.uriToBase64(payload.photo_2x2_url);
      if (b64) processedPayload.photo_2x2_url = b64;
    }

    if (
      payload.primary_doc_url &&
      !/^data:image\//i.test(payload.primary_doc_url) &&
      !/^https?:\/\//i.test(payload.primary_doc_url)
    ) {
      const b64 = await this.uriToBase64(payload.primary_doc_url);
      if (b64) processedPayload.primary_doc_url = b64;
    }

    if (
      payload.signature_url &&
      !/^data:image\//i.test(payload.signature_url) &&
      !/^https?:\/\//i.test(payload.signature_url)
    ) {
      const b64 = await this.uriToBase64(payload.signature_url);
      if (b64) processedPayload.signature_url = b64;
    }

    try {
      const res: Response = await ApiClient.post('/submit-id-application.php', processedPayload, {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        rawResponse: true,
        timeoutMs: 35000,
      });

      const responseText = await res.text().catch(() => '');
      const json = this.normalizePayload(responseText);

      if (res.ok && json && (json.status === 'success' || json.success === true)) {
        return {
          success: true,
          data: json.data || json,
          message: json.message,
        };
      }

      return {
        success: false,
        code: json?.code,
        valid_until: json?.valid_until,
        renewal_opens_at: json?.renewal_opens_at,
        message:
          json?.message ||
          `Unable to submit physical ID request (HTTP ${res.status}).`,
      };
    } catch (err: any) {
      const errData = err?.data;
      return {
        success: false,
        code: errData?.code,
        valid_until: errData?.valid_until,
        renewal_opens_at: errData?.renewal_opens_at,
        message: err?.message || 'Unable to submit physical ID request. Please try again.',
      };
    }
  }
}
