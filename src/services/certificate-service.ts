import { ApiClient } from './api-client';

export interface CertificateDocumentItem {
  id?: string;
  name: string;
  size?: string;
  uri?: string;
  data?: string;
}

export interface SubmitCertificatePayload {
  applicant_name: string;
  street_address: string;
  barangay: string;
  district?: string;
  contact_number?: string;
  email?: string;
  civil_status?: string;
  resident_since?: string;
  certificate_type: string;
  purpose: string;
  purpose_details?: string;
  additional_notes?: string;
  citizen_user_id?: number | null;
  uploaded_documents?: CertificateDocumentItem[];
  encoded_by?: string;
}

export interface CertificateSubmissionResponse {
  status: 'success' | 'error';
  message?: string;
  data: {
    request_id: number;
    reference_no: string;
    certificate_type: string;
    applicant_name: string;
    barangay: string;
    status: string;
    fee_amount: string;
    payment_status: string;
    submission_date: string;
    pickup_location: string;
  };
}

export class CertificateService {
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
      console.warn('[CertificateService] Could not convert doc URI to base64:', err);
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
   * Submits a Certificate & Document Request through ApiClient (citizen subsystem).
   */
  public static async submitCertificateRequest(
    payload: SubmitCertificatePayload
  ): Promise<CertificateSubmissionResponse> {
    const processedDocs: { name: string; data?: string }[] = [];
    if (payload.uploaded_documents && payload.uploaded_documents.length > 0) {
      for (const d of payload.uploaded_documents) {
        let base64Data = d.data;
        if (!base64Data && d.uri) {
          base64Data = (await this.uriToBase64(d.uri)) || undefined;
        }
        processedDocs.push({
          name: d.name || 'supporting_doc.jpg',
          data: base64Data,
        });
      }
    }

    const requestPayload = {
      ...payload,
      uploaded_documents: processedDocs,
    };

    const raw = await ApiClient.post<any>('/request-certificate.php', requestPayload, {
      subsystem: 'citizen',
      unwrapEnvelope: false,
      timeoutMs: 35000,
    });

    const json = this.normalizePayload(raw);
    if (json && json.status === 'success' && json.data) {
      return json as CertificateSubmissionResponse;
    }

    throw new Error(json?.message || 'Could not submit certificate request. Please try again.');
  }

  /**
   * Fetches certificate requests through ApiClient (citizen subsystem).
   */
  public static async getCertificateRequests(
    citizenUserId?: number | null,
    email?: string | null,
    phone?: string | null
  ): Promise<any[]> {
    if (!citizenUserId && !email && !phone) {
      return [];
    }

    const params: Record<string, string | number> = {};
    if (citizenUserId) params.citizen_user_id = citizenUserId;
    if (email) params.email = email;
    if (phone) params.phone = phone;

    try {
      const raw = await ApiClient.get<any>('/request-certificate.php', {
        subsystem: 'citizen',
        params,
        unwrapEnvelope: false,
        timeoutMs: 15000,
      });
      const json = this.normalizePayload(raw);
      if (json && json.status === 'success' && Array.isArray(json.data)) {
        return json.data;
      }
    } catch (err) {
      console.warn('[CertificateService] Error fetching certificate requests:', err);
    }

    return [];
  }
}
