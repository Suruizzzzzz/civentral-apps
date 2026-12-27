import { Platform } from 'react-native';
import { ApiClient } from '@/src/services/api-client';

export interface TargetDocumentItem {
  application_document_id: number;
  program_document_id: number;
  document_code: string;
  document_name: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  submission_status: string;
  validation_result: string;
  review_remarks?: string | null;
}

export interface ReplacementDocumentItem {
  replacement_document_id: number;
  replacement_filename: string;
  mime_type: string;
  file_size: number;
  submission_status: string;
  submitted_at: string;
}

export interface ApplicationComplianceItem {
  compliance_id: number;
  compliance_code: string;
  application_id: number;
  requirement_title: string;
  compliance_type: string;
  instructions?: string | null;
  requested_at: string;
  due_at?: string | null;
  status: 'Pending' | 'Overdue' | 'Submitted' | 'Complied' | string;
  complied_at?: string | null;
  target_document?: TargetDocumentItem | null;
  replacement_document?: ReplacementDocumentItem | null;
}

export interface ApplicationComplianceSummary {
  actionable_count: number;
  awaiting_review_count: number;
  resolved_count: number;
  cancelled_count: number;
  total_history_count: number;
}

export interface ApplicationComplianceData {
  application_id: number | null;
  application_code: string | null;
  application_status: string | null;
  summary?: ApplicationComplianceSummary;
  compliance_requests: ApplicationComplianceItem[];
}

export interface ApplicationComplianceResponse {
  status: 'success' | 'error';
  message: string;
  data: ApplicationComplianceData | null;
}

// GET /education/citizen/application-compliance - FETCH APPLICATION COMPLIANCE
export async function fetchApplicationCompliance(): Promise<ApplicationComplianceData> {
  const data = await ApiClient.get<ApplicationComplianceData>('/education/citizen/application-compliance', {
    subsystem: 'education',
  });
  if (!data) {
    throw new Error('Unable to retrieve application compliance.');
  }
  return data;
}

// POST /education/citizen/application-compliance/submit - SUBMIT COMPLIANCE REPLACEMENT FILE
export async function submitApplicationComplianceReplacement(
  complianceId: number,
  file: { uri: string; name: string; type: string },
  targetDocumentId?: number | null
): Promise<ApplicationComplianceData> {
  const sanitizedUri = Platform.OS === 'android'
    ? file.uri
    : file.uri.replace('file://', '');

  const formData = new FormData();
  formData.append('compliance_id', String(complianceId));
  if (targetDocumentId) {
    formData.append('target_document_id', String(targetDocumentId));
  }
  formData.append('replacement_file', {
    uri: sanitizedUri,
    name: file.name || `replacement_${Date.now()}.jpg`,
    type: file.type || 'application/octet-stream',
  } as any);

  return await ApiClient.post<ApplicationComplianceData>(
    '/education/citizen/application-compliance/submit',
    formData,
    {
      subsystem: 'education',
      headers: { Accept: 'application/json' },
      timeoutMs: 35000,
    }
  );
}
