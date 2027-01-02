import type * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import { ApiClient, ApiValidationError, unpackApiResponse } from "@/src/services/api-client";
import { DocumentValidationResult } from "../../new-applicant/api/ScholarshipProgramApi";
import { sanitizeErrorMessage } from "@/src/utils/errorUtils";

export type RenewalState =
  | "NOT_A_SCHOLAR"
  | "SCHOLAR_INACTIVE"
  | "RENEWAL_NOT_OPEN"
  | "RENEWAL_AVAILABLE"
  | "RENEWAL_EXISTS"
  | "GRANT_IN_PROGRESS";

export interface ScholarInfo {
  scholar_id: number;
  scholar_code: string;
  scholar_status: string;
  admitted_at: string;
  status_reason?: string | null;
}

export interface ProgramInfo {
  program_id: number;
  program_code: string;
  program_name: string;
  category_name?: string | null;
  description?: string | null;
}

export interface AcademicPeriodInfo {
  academic_period_id: number;
  academic_year: string;
  term: string;
  start_date?: string | null;
  end_date?: string | null;
  status?: string | null;
  application_period_id?: number;
  period_code?: string;
}

export interface RenewalPeriodInfo {
  renewal_period_id: number;
  academic_period_id: number;
  opening_date: string;
  closing_date: string;
  status: string;
  academic_year: string;
  term: string;
  allow_renewal_while_grant_pending?: boolean;
}

export interface UpcomingRenewalPeriodInfo {
  renewal_period_id: number;
  opening_date: string;
  closing_date: string;
  academic_year: string;
  term: string;
}

export interface RenewalCertificateInfo {
  certificate_number: string;
  certificate_status: "For Issuance" | "Signed" | "Issued" | "Cancelled";
  prepared_at: string;
  signed_at?: string | null;
  issued_at?: string | null;
}

export interface ExistingRenewalInfo {
  renewal_id: number;
  renewal_code: string;
  renewal_status: string;
  submitted_at: string;
  withdrawn_at?: string | null;
  withdrawal_reason?: string | null;
  citizen_action_required?: boolean;
  citizen_action_type?: string | null;
  certificate?: RenewalCertificateInfo | null;
}

export interface RequiredDocumentItem {
  code: string;
  name: string;
  description: string;
}

export interface CitizenRenewalOverviewData {
  state: RenewalState;
  renewal_available: boolean;
  ineligibility_reason?: string | null;
  scholar: ScholarInfo | null;
  program: ProgramInfo | null;
  current_academic_period: AcademicPeriodInfo | null;
  renewal_period: RenewalPeriodInfo | null;
  upcoming_renewal_period: UpcomingRenewalPeriodInfo | null;
  renewal: ExistingRenewalInfo | null;
  required_documents: RequiredDocumentItem[];
}

export type CitizenRenewalOverview = CitizenRenewalOverviewData;

export interface CitizenRenewalOverviewResponse {
  status: "success" | "error";
  message: string;
  data: CitizenRenewalOverviewData | null;
}

export interface SubmitRenewalResult {
  renewal_id: number;
  renewal_code: string;
  renewal_status: string;
  submitted_at: string;
}

export interface WithdrawRenewalResult {
  renewal_id: number;
  renewal_code: string;
  renewal_status: string;
  withdrawn_at: string;
  withdrawal_reason: string;
}

export const RENEWAL_WITHDRAWABLE_STATUSES = [
  "For Review",
  "Under Review",
  "For Compliance",
  "Returned",
] as const;

export const RENEWAL_WITHDRAWAL_REASONS = [
  "Submitted wrong or incomplete documents",
  "Will file Leave of Absence / not enrolling this term",
  "No longer continuing scholarship",
  "Personal reasons",
  "Other",
];

export interface AffectedDocumentInfo {
  renewal_document_id: number;
  document_type: string;
  file_name: string;
  file_size: number;
  validation_status: string;
  review_remarks?: string | null;
}

export interface ComplianceRequestItem {
  renewal_compliance_id: number;
  compliance_code: string;
  request_type:
    | "Document Replacement"
    | "Academic Clarification"
    | "Information Clarification"
    | "Other";
  instructions: string;
  requested_at: string;
  due_at?: string | null;
  compliance_status: string;
  affected_document?: AffectedDocumentInfo | null;
}

export interface SscReturnContext {
  return_reason?: string | null;
  return_instructions?: string | null;
  returned_at?: string | null;
}

export interface CitizenComplianceDetailsData {
  renewal_id: number | null;
  renewal_code: string | null;
  renewal_status: string | null;
  scholar: ScholarInfo | null;
  program: ProgramInfo | null;
  current_academic_period?: AcademicPeriodInfo | null;
  unresolved_compliance_requests: ComplianceRequestItem[];
  ssc_return_context?: SscReturnContext | null;
  documents_needing_replacement: AffectedDocumentInfo[];
}

export interface CitizenComplianceDetailsResponse {
  status: "success" | "error";
  message: string;
  data: CitizenComplianceDetailsData | null;
}

export interface SubmitComplianceResponseResult {
  renewal_id: number;
  renewal_code: string;
  renewal_status: string;
  submitted_at: string;
}

// GET /scholarship-renewals/citizen/overview - FETCH CITIZEN RENEWAL OVERVIEW
export async function fetchCitizenRenewalOverview(): Promise<CitizenRenewalOverviewData> {
  try {
    const data = await ApiClient.get<CitizenRenewalOverviewData>("/scholarship-renewals/citizen/overview", {
      subsystem: "education",
      timeoutMs: 20000,
    });
    if (!data) {
      throw new Error("Unable to retrieve renewal overview.");
    }
    return data;
  } catch (err: any) {
    throw new Error(sanitizeErrorMessage(err?.message, "Unable to retrieve renewal overview."));
  }
}

// POST /scholarship-renewals/citizen/submit - SUBMIT CITIZEN RENEWAL
export interface RenewalUploadPart {
  fieldName: string;
  uri: string;
  name?: string;
  mimeType?: string;
}

async function prepareReadableRenewalPart(
  part: RenewalUploadPart
): Promise<{ fieldName: string; uri: string; name: string; type: string }> {
  const rawName = part.name || part.fieldName;
  const mime = part.mimeType || "";
  const lowerName = rawName.toLowerCase();
  const isPdf = mime.toLowerCase().includes("pdf") || lowerName.endsWith(".pdf");
  const isPng = mime.toLowerCase().includes("png") || lowerName.endsWith(".png");
  const fallbackExt = isPdf ? "pdf" : isPng ? "png" : "jpg";
  const cleanName = rawName.includes(".") ? rawName : `${rawName}.${fallbackExt}`;
  const resolvedType =
    mime && mime !== "application/octet-stream"
      ? mime
      : isPdf
      ? "application/pdf"
      : isPng
      ? "image/png"
      : "image/jpeg";

  let uri = String(part.uri || "").trim();
  if (!uri) {
    throw new Error(`No file path found for ${part.fieldName}. Please re-select the file.`);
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
      const stagedUri = `${FileSystem.cacheDirectory}rnw_${part.fieldName}_${Date.now()}_${Math.random()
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
        console.warn(`[renewalApi] Failed to stage ${part.fieldName} URI:`, copyErr);
      }
    }

    if (!isReadable) {
      throw new Error(
        `Selected ${part.fieldName.replace(/_/g, " ")} file could not be read from device storage. Please re-select it.`
      );
    }
  }

  return {
    fieldName: part.fieldName,
    uri,
    name: cleanName,
    type: resolvedType,
  };
}

export async function submitCitizenRenewal(
  payload: FormData | RenewalUploadPart[],
  onUploadProgress?: (progress: number) => void,
): Promise<SubmitRenewalResult> {
  const stagedParts = Array.isArray(payload)
    ? await Promise.all(payload.map((part) => prepareReadableRenewalPart(part)))
    : null;

  const buildFormData = (): FormData => {
    if (!stagedParts) return payload as FormData;
    const fd = new FormData();
    for (const part of stagedParts) {
      fd.append(part.fieldName, {
        uri: part.uri,
        name: part.name,
        type: part.type,
      } as any);
    }
    return fd;
  };

  const isTransientFailure = (err: any) => {
    const msg = String(err?.message || "");
    return (
      /network request failed/i.test(msg) ||
      err?.name === "AbortError" ||
      /timed?\s*out/i.test(msg)
    );
  };

  let lastError: any = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res: Response = await ApiClient.post(
        "/scholarship-renewals/citizen/submit",
        buildFormData(),
        {
          subsystem: "education",
          headers: { Accept: "application/json" },
          rawResponse: true,
          timeoutMs: 90000,
          onUploadProgress,
        }
      );

      if (attempt === 0 && (res.status === 502 || res.status === 503 || res.status === 504)) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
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
            } catch {
              json = null;
            }
          }
        }
      }

      if (!res.ok) {
        console.error("[renewalApi] submitCitizenRenewal HTTP error:", {
          status: res.status,
          code: json?.code,
          error: json?.error,
          message: json?.message,
          rawPreview: rawText ? rawText.slice(0, 300) : "",
        });

        const serverMsg = String(json?.message || json?.error || "").trim();
        if (
          res.status === 422 &&
          json?.errors &&
          typeof json.errors === "object" &&
          Object.keys(json.errors).length > 0
        ) {
          throw new ApiValidationError(
            sanitizeErrorMessage(serverMsg, "Submitted renewal details are invalid."),
            json.errors,
            422
          );
        }

        const safeServerMsg = sanitizeErrorMessage(serverMsg, "");
        if (safeServerMsg) {
          const codePrefix =
            json?.code && typeof json.code === "string" ? `[${json.code}] ` : "";
          throw new Error(`${codePrefix}${safeServerMsg}`);
        }
        throw new Error(`Submission failed (HTTP ${res.status}). Please try again.`);
      }

      return unpackApiResponse<SubmitRenewalResult>(json);
    } catch (err: any) {
      lastError = err;
      if (err instanceof ApiValidationError) throw err;
      if (attempt === 0 && isTransientFailure(err)) {
        console.warn("[renewalApi] Transient renewal upload drop, retrying once:", err?.message);
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      break;
    }
  }

  console.error("[renewalApi] submitCitizenRenewal failed:", {
    name: lastError?.name,
    status: lastError?.status,
    code: lastError?.code,
    message: lastError?.message,
  });

  const rawMsg = String(lastError?.message || "");
  if (lastError?.name === "AbortError" || /timed?\s*out/i.test(rawMsg)) {
    const timeoutErr = new Error(
      "Submission timed out while uploading your documents. Please check your connection and try again."
    );
    timeoutErr.name = "AbortError";
    throw timeoutErr;
  }
  if (/network request failed/i.test(rawMsg)) {
    throw new Error(
      "Network connection failed while uploading renewal documents. Check your Wi-Fi connection and server reachability, then try again."
    );
  }
  throw new Error(
    sanitizeErrorMessage(rawMsg, "Renewal submission failed. Please try again.")
  );
}

// POST /scholarship-renewals/citizen/{id}/withdraw - WITHDRAW CITIZEN RENEWAL
export async function withdrawCitizenRenewal(
  renewalId: number,
  reason: string,
): Promise<WithdrawRenewalResult> {
  try {
    return await ApiClient.post<WithdrawRenewalResult>(
      `/scholarship-renewals/citizen/${renewalId}/withdraw`,
      { reason },
      {
        subsystem: "education",
        timeoutMs: 20000,
      }
    );
  } catch (err: any) {
    if (err instanceof ApiValidationError) throw err;
    throw new Error(sanitizeErrorMessage(err?.message, "Unable to withdraw renewal."));
  }
}

// GET /scholarship-renewals/citizen/compliance - FETCH CITIZEN RENEWAL COMPLIANCE
export async function fetchCitizenRenewalCompliance(): Promise<CitizenComplianceDetailsData> {
  try {
    const data = await ApiClient.get<CitizenComplianceDetailsData>("/scholarship-renewals/citizen/compliance", {
      subsystem: "education",
      timeoutMs: 20000,
    });
    if (!data) {
      throw new Error("Unable to retrieve compliance details.");
    }
    return data;
  } catch (err: any) {
    throw new Error(sanitizeErrorMessage(err?.message, "Unable to retrieve compliance details."));
  }
}

// POST /scholarship-renewals/citizen/compliance-response - SUBMIT COMPLIANCE RESPONSE
export async function submitCitizenComplianceResponse(
  formData: FormData,
): Promise<SubmitComplianceResponseResult> {
  try {
    return await ApiClient.post<SubmitComplianceResponseResult>(
      "/scholarship-renewals/citizen/compliance-response",
      formData,
      {
        subsystem: "education",
        headers: { Accept: "application/json" },
        timeoutMs: 90000,
      }
    );
  } catch (err: any) {
    if (err instanceof ApiValidationError) throw err;
    throw new Error(sanitizeErrorMessage(err?.message, "Compliance submission failed."));
  }
}

// POST /scholarship-renewals/citizen/validate-document - VALIDATE RENEWAL DOCUMENT VIA AI
export async function validateCitizenRenewalDocument(
  fileAsset: DocumentPicker.DocumentPickerAsset,
  documentType: string
): Promise<DocumentValidationResult | null> {
  try {
    const file = fileAsset as any;
    const rawUri: string = file.uri || '';
    const cleanUri =
      Platform.OS === 'android' && rawUri && !rawUri.startsWith('file://') && !rawUri.startsWith('content://')
        ? `file://${rawUri}`
        : rawUri;

    const mimeType: string = file.type || file.mime || file.mimeType || 'application/pdf';
    const isPng = mimeType.toLowerCase().includes('png');
    const isPdf = mimeType.toLowerCase().includes('pdf');
    const fallbackExt = isPdf ? 'pdf' : isPng ? 'png' : 'jpg';

    const rawName: string = file.name || file.filename || `doc_${Date.now()}.${fallbackExt}`;
    const cleanName = rawName.includes('.') ? rawName : `${rawName}.${fallbackExt}`;

    const cleanFile = {
      uri: cleanUri,
      name: cleanName,
      type: mimeType,
    };

    const formData = new FormData();
    formData.append('document_type', documentType);
    formData.append('file', cleanFile as any);

    const res: Response = await ApiClient.post(
      "/scholarship-renewals/citizen/validate-document",
      formData,
      {
        subsystem: "education",
        headers: { Accept: "application/json" },
        rawResponse: true,
        timeoutMs: 90000,
      }
    );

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
    console.warn("[renewalApi] validateCitizenRenewalDocument error:", err);
    return null;
  }
}
