import { ApiClient } from './api-client';

export interface SurveyQuestion {
  id: string;
  title: string;
  type:
    | 'multiple_choice'
    | 'multiple_selection'
    | 'yes_no'
    | 'rating_scale'
    | 'likert_scale'
    | 'short_answer'
    | 'long_answer';
  options?: string[];
  required?: boolean;
}

export interface SurveyItem {
  id: string;
  surveyCode?: string;
  title: string;
  shortDescription: string;
  category: string;
  estimatedTime: string;
  closingDate: string;
  status: 'Open' | 'Completed' | 'Closing Soon';
  isPublicResults: boolean;
  questions: SurveyQuestion[];
}

export interface ConsultationItem {
  id: string;
  consultationCode?: string;
  title: string;
  category: string;
  closingDate: string;
  backgroundInfo: string;
  objective: string;
  participantsCount: number;
  status?: string;
}

export interface SubmitSurveyPayload {
  survey_id: string | number;
  answers: Record<string, any>;
  citizen_name?: string;
  barangay?: string;
  overall_rating?: number | null;
  commentary?: string | null;
  citizen_id?: number | null;
}

export interface SubmitConsultationPayload {
  consultation_id: string | number;
  stance: 'In Favor' | 'Neutral' | 'Against' | 'Suggested Amendments';
  commentary: string;
  citizen_name?: string;
  barangay?: string;
  citizen_id?: number | null;
}

export class SurveyService {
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
   * Fetches active surveys through ApiClient (citizen subsystem).
   */
  public static async getSurveys(): Promise<SurveyItem[]> {
    try {
      const raw = await ApiClient.get<any>('/get-surveys.php', {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        timeoutMs: 12000,
      });
      const json = this.normalizePayload(raw);
      if (json && (json.success === true || json.status === 'success') && Array.isArray(json.data)) {
        return json.data as SurveyItem[];
      }
    } catch (err) {
      console.warn('[SurveyService] Failed to load surveys:', err);
    }

    return [];
  }

  /**
   * Fetches civic public consultations through ApiClient (citizen subsystem).
   */
  public static async getConsultations(): Promise<ConsultationItem[]> {
    try {
      const raw = await ApiClient.get<any>('/get-consultations.php', {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        timeoutMs: 12000,
      });
      const json = this.normalizePayload(raw);
      if (json && (json.success === true || json.status === 'success') && Array.isArray(json.data)) {
        return json.data as ConsultationItem[];
      }
    } catch (err) {
      console.warn('[SurveyService] Failed to load consultations:', err);
    }

    return [];
  }

  /**
   * Submits survey questionnaire answers through ApiClient (citizen subsystem).
   */
  public static async submitSurveyResponse(
    payload: SubmitSurveyPayload
  ): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const raw = await ApiClient.post<any>('/submit-survey-response.php', payload, {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        timeoutMs: 35000,
      });
      const json = this.normalizePayload(raw);
      if (json && (json.success === true || json.status === 'success')) {
        return {
          success: true,
          data: json.data || json,
          message: json.message || 'Survey response recorded successfully.',
        };
      }
      return {
        success: false,
        message: json?.message || 'Unable to submit survey response.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Network timeout or connection failed.',
      };
    }
  }

  /**
   * Submits citizen opinion/position to civic public consultation through ApiClient (citizen subsystem).
   */
  public static async submitConsultationFeedback(
    payload: SubmitConsultationPayload
  ): Promise<{ success: boolean; data?: any; message?: string }> {
    try {
      const raw = await ApiClient.post<any>('/submit-consultation-feedback.php', payload, {
        subsystem: 'citizen',
        unwrapEnvelope: false,
        timeoutMs: 35000,
      });
      const json = this.normalizePayload(raw);
      if (json && (json.success === true || json.status === 'success')) {
        return {
          success: true,
          data: json.data || json,
          message: json.message || 'Consultation feedback recorded successfully.',
        };
      }
      return {
        success: false,
        message: json?.message || 'Unable to submit consultation feedback.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Network timeout or connection failed.',
      };
    }
  }
}
