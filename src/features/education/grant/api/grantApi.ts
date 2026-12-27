import type * as DocumentPicker from "expo-document-picker";
import { ApiClient, ApiValidationError } from "@/src/services/api-client";
import { sanitizeErrorMessage } from "@/src/utils/errorUtils";

export interface ScholarInfo {
  scholar_id: number;
  scholar_code: string;
  citizen_user_id: number;
  program_id: number;
  program_code: string;
  program_name: string;
  scholar_name: string;
  scholar_status: string;
  has_issued_certificate?: boolean;
}

export interface AcademicPeriodInfo {
  academic_period_id: number;
  academic_year: string;
  term: string;
  status: string;
}

export interface PartnerSchoolInfo {
  partner_school_id: number;
  school_code: string;
  institution_name: string;
  institution_type: "Public" | "Private";
  city_municipality?: string | null;
  province_city?: string | null;
  complete_address?: string | null;
}

export interface GrantDocumentItem {
  grant_document_id: number;
  grant_application_id: number;
  document_type: "COR" | "SOA";
  file_name: string;
  file_path: string;
  mime_type?: string;
  file_size?: number;
  submission_status: "Submitted" | "Replacement Submitted" | "Removed";
  replaced_document_id?: number | null;
  submitted_at: string;
  review_status: "Pending" | "Valid" | "Invalid" | "Needs Replacement";
  review_remarks?: string | null;
}

export interface GrantApplicationDetail {
  grant_application_id: number;
  grant_application_code: string;
  scholar_id: number;
  scholar_code: string;
  scholar_name: string;
  academic_period_id: number;
  academic_year: string;
  academic_term: string;
  program_id: number;
  program_code: string;
  program_name: string;
  institution_id?: number | null;
  school_code?: string | null;
  institution_name?: string | null;
  institution_name_snapshot?: string | null;
  institution_type?: "Public" | "Private" | null;
  institution_verification_status?: string | null;
  grant_status: string;
  submitted_at?: string | null;
  created_at: string;
  documents?: GrantDocumentItem[];
  document_summary?: {
    institution_type: "Public" | "Private";
    required_count: number;
    submitted_count: number;
    summary_label: string;
  };

  // Phase 4D: Tuition figures & status breakdown provided by backend
  assessed_eligible_tuition?: number | null;
  program_tuition_maximum?: number | null;
  actual_tuition_grant_entitlement?: number | null;
  stipend_status?: string | null;
  tuition_status?: string | null;
  hold_explanation?: string | null;
}

export interface CitizenGrantOverviewData {
  eligible: boolean;
  reason?: string | null;
  has_existing_application?: boolean;
  application?: GrantApplicationDetail | null;
  institution_resolved?: boolean;
  institution?: PartnerSchoolInfo | null;
  scholar?: ScholarInfo | null;
  current_academic_period?: AcademicPeriodInfo | null;

  // Phase 4D: Tuition figures & component status fields at overview level
  assessed_eligible_tuition?: number | null;
  program_tuition_maximum?: number | null;
  actual_tuition_grant_entitlement?: number | null;
  stipend_status?: string | null;
  tuition_status?: string | null;
  hold_explanation?: string | null;
}

// GET /grants/citizen/overview - FETCH CITIZEN GRANT OVERVIEW
export async function fetchCitizenGrantOverview(): Promise<CitizenGrantOverviewData> {
  try {
    const data = await ApiClient.get<CitizenGrantOverviewData>("/grants/citizen/overview", {
      subsystem: "education",
      timeoutMs: 20000,
    });
    if (!data) {
      throw new Error("Unable to retrieve grant overview.");
    }
    return data;
  } catch (err: any) {
    throw new Error(sanitizeErrorMessage(err?.message, "Unable to retrieve grant overview."));
  }
}

// GET /grants/lookups/partner-schools - FETCH PARTNER SCHOOLS LOOKUP
export async function fetchPartnerSchoolsLookup(
  programId?: number,
  search?: string,
): Promise<PartnerSchoolInfo[]> {
  try {
    const params: Record<string, any> = {};
    if (programId) params.program_id = programId;
    if (search) params.search = search;

    const data = await ApiClient.get<PartnerSchoolInfo[]>("/grants/lookups/partner-schools", {
      subsystem: "education",
      params,
      timeoutMs: 20000,
    });
    return data || [];
  } catch (err: any) {
    throw new Error(sanitizeErrorMessage(err?.message, "Failed to fetch partner schools."));
  }
}

// POST /grants/applications - CREATE GRANT APPLICATION
export async function createGrantApplication(
  institutionId?: number,
): Promise<GrantApplicationDetail> {
  const bodyData: Record<string, any> = {};
  if (institutionId) {
    bodyData["institution_id"] = institutionId;
  }

  try {
    return await ApiClient.post<GrantApplicationDetail>("/grants/applications", bodyData, {
      subsystem: "education",
      timeoutMs: 20000,
    });
  } catch (err: any) {
    if (err instanceof ApiValidationError) throw err;
    throw new Error(sanitizeErrorMessage(err?.message, "Application creation failed."));
  }
}

// POST /grants/applications/{id}/documents - UPLOAD GRANT COR/SOA DOCUMENT
export async function uploadGrantDocument(
  applicationId: number,
  documentType: "COR" | "SOA",
  fileUri: string,
  fileName: string,
  mimeType: string,
): Promise<GrantApplicationDetail> {
  const formData = new FormData();
  formData.append("document_type", documentType);

  const isPng = (mimeType || '').toLowerCase().includes('png');
  const isPdf = (mimeType || '').toLowerCase().includes('pdf');
  const fallbackExt = isPdf ? 'pdf' : (isPng ? 'png' : 'jpg');
  const cleanName = (fileName && fileName.includes('.'))
    ? fileName
    : `${documentType.toLowerCase()}_${Date.now()}.${fallbackExt}`;

  formData.append("file", {
    uri: fileUri,
    name: cleanName,
    type: mimeType || (isPdf ? 'application/pdf' : (isPng ? 'image/png' : 'image/jpeg')),
  } as any);

  const res: Response = await ApiClient.post(
    `/grants/applications/${applicationId}/documents`,
    formData,
    {
      subsystem: "education",
      headers: { Accept: "application/json" },
      rawResponse: true,
      timeoutMs: 35000,
    }
  );

  if (res.status === 401) {
    throw new Error("Education service authorization failed. Please retry or verify your session.");
  }

  const rawText = await res.text();
  let json: any = null;

  if (rawText && rawText.trim().length > 0) {
    try {
      json = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          json = JSON.parse(jsonMatch[0]);
        } catch (err) { console.warn("[HandledFallback]", err); }
      }
    }
  }

  if (!res.ok || (json && json.status === "error")) {
    throw new Error(sanitizeErrorMessage(json?.message, `Document upload failed (HTTP ${res.status})`));
  }

  if (!json || !json.data) {
    throw new Error("Server returned an unexpected response format.");
  }

  return json.data;
}

// POST /grants/applications/{id}/submit - SUBMIT GRANT APPLICATION
export async function submitGrantApplication(
  applicationId: number,
): Promise<GrantApplicationDetail> {
  try {
    return await ApiClient.post<GrantApplicationDetail>(
      `/grants/applications/${applicationId}/submit`,
      undefined,
      {
        subsystem: "education",
        timeoutMs: 20000,
      }
    );
  } catch (err: any) {
    if (err instanceof ApiValidationError) throw err;
    throw new Error(sanitizeErrorMessage(err?.message, "Grant submission failed."));
  }
}

export interface DocumentValidationResult {
  result: "MATCH" | "MISMATCH" | "INCONCLUSIVE";
  expected_document_code: string;
  detected_document_code: string | null;
  message: string;
  confidence: number;
}

// POST /grants/citizen/validate-document - VALIDATE CITIZEN GRANT DOCUMENT VIA AI
export async function validateCitizenGrantDocument(
  fileAsset: DocumentPicker.DocumentPickerAsset,
  documentType: "COR" | "SOA"
): Promise<DocumentValidationResult | null> {
  try {
    const formData = new FormData();
    formData.append("document_type", documentType);

    const assetMime = fileAsset.mimeType || '';
    const isPng = assetMime.toLowerCase().includes('png');
    const isPdf = assetMime.toLowerCase().includes('pdf');
    const fallbackExt = isPdf ? 'pdf' : (isPng ? 'png' : 'jpg');
    const cleanName = (fileAsset.name && fileAsset.name.includes('.'))
      ? fileAsset.name
      : `${documentType.toLowerCase()}_${Date.now()}.${fallbackExt}`;

    formData.append("file", {
      uri: fileAsset.uri,
      name: cleanName,
      type: fileAsset.mimeType || (isPdf ? 'application/pdf' : (isPng ? 'image/png' : 'image/jpeg')),
    } as any);

    const res: Response = await ApiClient.post("/grants/citizen/validate-document", formData, {
      subsystem: "education",
      headers: { Accept: "application/json" },
      rawResponse: true,
      timeoutMs: 35000,
    });

    if (res.status === 401 || res.status === 429) {
      return null;
    }

    const rawText = await res.text();
    let json: any = null;

    if (rawText && rawText.trim().length > 0) {
      try {
        json = JSON.parse(rawText);
      } catch {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            json = JSON.parse(jsonMatch[0]);
          } catch (err) { console.warn("[HandledFallback]", err); }
        }
      }
    }

    if (!res.ok || !json || !json.success || !json.validation) {
      return null;
    }

    const val = json.validation;
    const validEnums = ["MATCH", "MISMATCH", "INCONCLUSIVE"];
    const resultEnum = validEnums.includes(val.result) ? val.result : "INCONCLUSIVE";

    return {
      result: resultEnum,
      expected_document_code: String(val.expected_document_code || documentType),
      detected_document_code: val.detected_document_code ? String(val.detected_document_code) : null,
      message: String(val.message || ""),
      confidence: typeof val.confidence === "number" ? val.confidence : 0,
    };
  } catch (err) {
    console.warn("[grantApi] validateCitizenGrantDocument error:", err);
    return null;
  }
}
