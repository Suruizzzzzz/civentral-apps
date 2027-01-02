import { Platform } from "react-native";
import type * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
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
  preview_uri?: string | null;
  previewUri?: string | null;
  file_url?: string | null;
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

function mapClientNetworkError(err: any, actionLabel: string, fallback: string): Error {
  if (err instanceof ApiValidationError) return err;
  const rawMsg = String(err?.message || "");
  if (err?.name === "AbortError" || /timed?\s*out/i.test(rawMsg)) {
    return new Error(`Request timed out while ${actionLabel}. Please check your connection and try again.`);
  }
  if (/network request failed/i.test(rawMsg)) {
    return new Error(`Network connection failed while ${actionLabel}. Please verify your connection and try again.`);
  }
  return new Error(sanitizeErrorMessage(rawMsg, fallback));
}

async function prepareReadableUploadFile(
  rawUri: string,
  rawName: string | undefined,
  rawMimeType: string | undefined,
  documentType: "COR" | "SOA"
): Promise<{ uri: string; name: string; type: string }> {
  const mime = rawMimeType || "";
  const isPng = mime.toLowerCase().includes("png");
  const isPdf = mime.toLowerCase().includes("pdf") || (rawName || "").toLowerCase().endsWith(".pdf");
  const fallbackExt = isPdf ? "pdf" : isPng ? "png" : "jpg";
  const cleanName =
    rawName && rawName.includes(".")
      ? rawName
      : `${documentType.toLowerCase()}_${Date.now()}.${fallbackExt}`;
  const resolvedType =
    mime && mime !== "application/octet-stream"
      ? mime
      : isPdf
      ? "application/pdf"
      : isPng
      ? "image/png"
      : "image/jpeg";

  let uri = String(rawUri || "").trim();
  if (!uri) {
    throw new Error(`No file path found for ${documentType}. Please re-select the file.`);
  }

  if (
    Platform.OS === "android" &&
    !uri.startsWith("file://") &&
    !uri.startsWith("content://") &&
    !uri.startsWith("http")
  ) {
    uri = `file://${uri}`;
  }

  if (Platform.OS !== "web" && (uri.startsWith("file://") || uri.startsWith("content://"))) {
    let isReadable = false;

    if (!uri.startsWith("content://")) {
      try {
        const info = await FileSystem.getInfoAsync(uri);
        isReadable = Boolean(
          info.exists && (typeof (info as any).size !== "number" || (info as any).size > 0)
        );
      } catch {
        isReadable = false;
      }
    }

    if (!isReadable && FileSystem.cacheDirectory) {
      const extFromName = cleanName.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || fallbackExt;
      const stagedUri = `${FileSystem.cacheDirectory}grant_${documentType.toLowerCase()}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}.${extFromName}`;
      try {
        await FileSystem.copyAsync({ from: uri, to: stagedUri });
        const stagedInfo = await FileSystem.getInfoAsync(stagedUri);
        if (
          stagedInfo.exists &&
          (typeof (stagedInfo as any).size !== "number" || (stagedInfo as any).size > 0)
        ) {
          uri = stagedUri;
          isReadable = true;
        }
      } catch (copyErr) {
        console.warn(`[grantApi] Failed to stage ${documentType} URI:`, copyErr);
      }
    }

    if (!isReadable) {
      throw new Error(
        `Selected ${documentType} file could not be read from device storage. Please re-select it.`
      );
    }
  }

  return {
    uri,
    name: cleanName,
    type: resolvedType,
  };
}

async function postFormDataWithTransientRetry(
  endpoint: string,
  buildFormData: () => FormData,
  options: {
    timeoutMs: number;
    onUploadProgress?: (progress: number) => void;
  }
): Promise<Response> {
  const isTransient = (err: any) => {
    const msg = String(err?.message || "");
    return (
      /network request failed/i.test(msg) ||
      err?.name === "AbortError" ||
      /timed?\s*out/i.test(msg)
    );
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res: Response = await ApiClient.post(endpoint, buildFormData(), {
        subsystem: "education",
        headers: { Accept: "application/json" },
        rawResponse: true,
        timeoutMs: options.timeoutMs,
        onUploadProgress: options.onUploadProgress,
      });

      if (attempt === 0 && (res.status === 502 || res.status === 503 || res.status === 504)) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }

      return res;
    } catch (err) {
      if (attempt === 0 && isTransient(err)) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      throw err;
    }
  }

  throw new Error("Network request failed during upload.");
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
    throw mapClientNetworkError(err, "creating grant application", "Application creation failed.");
  }
}

// POST /grants/applications/{id}/documents - UPLOAD GRANT COR/SOA DOCUMENT
export async function uploadGrantDocument(
  applicationId: number,
  documentType: "COR" | "SOA",
  fileUri: string,
  fileName: string,
  mimeType: string,
  onUploadProgress?: (progress: number) => void,
): Promise<GrantApplicationDetail> {
  const stagedFile = await prepareReadableUploadFile(fileUri, fileName, mimeType, documentType);

  const buildFormData = () => {
    const formData = new FormData();
    formData.append("document_type", documentType);
    formData.append("file", stagedFile as any);
    return formData;
  };

  let res: Response;
  try {
    res = await postFormDataWithTransientRetry(
      `/grants/applications/${applicationId}/documents`,
      buildFormData,
      {
        timeoutMs: 60000,
        onUploadProgress,
      }
    );
  } catch (err: any) {
    throw mapClientNetworkError(
      err,
      `uploading ${documentType}`,
      `Document upload failed for ${documentType}.`
    );
  }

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
    throw mapClientNetworkError(err, "submitting grant requirements", "Grant submission failed.");
  }
}

export interface DocumentValidationResult {
  result: "MATCH" | "MISMATCH" | "INCONCLUSIVE";
  expected_document_code: string;
  detected_document_code: string | null;
  message: string;
  advisory_reason?: string | null;
  context_flags?: string[];
  confidence: number;
}

// POST /grants/citizen/validate-document - VALIDATE CITIZEN GRANT DOCUMENT VIA AI
export async function validateCitizenGrantDocument(
  fileAsset: DocumentPicker.DocumentPickerAsset,
  documentType: "COR" | "SOA",
  formContext?: {
    applicant_name?: string;
    institution_name?: string;
    student_id_lrn?: string;
  }
): Promise<DocumentValidationResult | null> {
  try {
    const file = fileAsset as any;
    const stagedFile = await prepareReadableUploadFile(
      file.uri || "",
      fileAsset.name,
      fileAsset.mimeType,
      documentType
    );

    const buildFormData = () => {
      const formData = new FormData();
      formData.append("document_type", documentType);
      if (formContext?.applicant_name) {
        formData.append("applicant_name", formContext.applicant_name);
      }
      if (formContext?.institution_name) {
        formData.append("institution_name", formContext.institution_name);
      }
      if (formContext?.student_id_lrn) {
        formData.append("student_id_lrn", formContext.student_id_lrn);
      }
      formData.append("file", stagedFile as any);
      return formData;
    };

    const res: Response = await postFormDataWithTransientRetry(
      "/grants/citizen/validate-document",
      buildFormData,
      {
        timeoutMs: 90000,
      }
    );

    if (res.status === 401) {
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

    if (res.status === 429) {
      console.warn("[grantApi] validateCitizenGrantDocument HTTP 429:", json?.message || rawText);
      const rateMsg = "Too many document checks — manual review will apply.";
      return {
        result: "INCONCLUSIVE",
        expected_document_code: documentType,
        detected_document_code: null,
        message: rateMsg,
        advisory_reason: rateMsg,
        confidence: 0,
      };
    }

    if (!res.ok || !json || json.success === false || !json.validation) {
      const serverErr = sanitizeErrorMessage(
        json?.message,
        `Automatic check unavailable (HTTP ${res.status}) — manual review applies.`
      );
      console.warn("[grantApi] validateCitizenGrantDocument HTTP error:", res.status, json?.message || rawText);
      return {
        result: "INCONCLUSIVE",
        expected_document_code: documentType,
        detected_document_code: null,
        message: serverErr,
        advisory_reason: serverErr,
        confidence: 0,
      };
    }

    const val = json.validation;
    const validEnums = ["MATCH", "MISMATCH", "INCONCLUSIVE"] as const;
    const rawResult = String(val.result || "").trim().toUpperCase();
    const resultEnum = (validEnums as readonly string[]).includes(rawResult)
      ? (rawResult as "MATCH" | "MISMATCH" | "INCONCLUSIVE")
      : "INCONCLUSIVE";
    const contextFlags = Array.isArray(val.context_comparison?.context_flags)
      ? val.context_comparison.context_flags.map((f: any) => String(f))
      : [];

    return {
      result: resultEnum,
      expected_document_code: String(val.expected_document_code || documentType),
      detected_document_code: val.detected_document_code ? String(val.detected_document_code) : null,
      message: String(val.message || ""),
      advisory_reason: val.advisory_reason ? String(val.advisory_reason) : null,
      context_flags: contextFlags,
      confidence: typeof val.confidence === "number" ? val.confidence : 0,
    };
  } catch (err: any) {
    console.warn("[grantApi] validateCitizenGrantDocument error:", err);
    const rawMsg = String(err?.message || "");
    const fallbackReason =
      err?.name === "AbortError" || /timed?\s*out/i.test(rawMsg)
        ? "Document check timed out — manual review applies."
        : /network request failed/i.test(rawMsg)
        ? "Network interrupted during check — manual review applies."
        : sanitizeErrorMessage(rawMsg, "Automatic check could not complete — manual review applies.");
    return {
      result: "INCONCLUSIVE",
      expected_document_code: documentType,
      detected_document_code: null,
      message: fallbackReason,
      advisory_reason: fallbackReason,
      confidence: 0,
    };
  }
}
