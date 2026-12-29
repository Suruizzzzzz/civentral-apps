import type * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

import {
  handleEducationResponse,
  ApiValidationError,
} from '@/src/services/education-auth-helper';
import {
  ApiClient,
  EDUCATION_API_BASE_URL as CLIENT_EDUCATION_API_BASE_URL,
} from '@/src/services/api-client';

export const EDUCATION_API_BASE_URL = CLIENT_EDUCATION_API_BASE_URL;

export interface ScholarshipCategory {
  category_id: number;
  category_code: string;
  category_name: string;
  display_order: number;
  program_count: number;
}

export interface ApplicationPeriod {
  application_period_id: number;
  period_code: string;
  academic_year: string;
  term: string;
  opening_date: string;
  closing_date: string;
  maximum_slots?: number | null;
  status: string;
}

export interface ScholarshipBenefit {
  benefit_type_id: number;
  benefit_code: string;
  benefit_name: string;
  amount: number;
  amount_basis: string;
  calculation_method: string;
}

export interface ScholarshipEligibilityRequirement {
  eligibility_id: number;
  criteria_code: string;
  criteria_name: string;
  criteria_type: string;
  description: string;
  condition_operator: string;
  condition_value: string;
  display_requirement: string;
  is_required: boolean;
}

export interface ScholarshipRequiredDocument {
  document_requirement_id: number;
  program_document_id?: number;
  document_code: string;
  document_name: string;
  description: string;
  requirement_level: string;
  instructions: string;
}

export interface ScholarshipProgram {
  program_id: number;
  program_code: string;
  program_name: string;
  category_id: number;
  category_name: string;
  description: string;
  program_status: string;
  matching_status: string;
  eligibility_requirement_count?: number;
  required_document_count?: number;
  application_period?: ApplicationPeriod | null;
  application_periods?: ApplicationPeriod[];
  eligibility_requirements?: ScholarshipEligibilityRequirement[];
  required_documents?: ScholarshipRequiredDocument[];
  benefits?: ScholarshipBenefit[];
}

export interface MatchingOption {
  option_id: number;
  option_value: string;
  option_label: string;
  display_order: number;
}

export interface ProgramMapping {
  program_id: number;
  question_role: 'Eligibility' | 'Supporting';
  program_eligibility_id?: number | null;
}

export interface MatchingQuestion {
  question_id: number;
  question_key: string;
  question_text: string;
  question_type: 'SingleSelect' | 'Number' | 'YesNo' | 'Text';
  helper_text?: string | null;
  resolved_display_order: number;
  display_order: number;
  options: MatchingOption[];
  program_mappings: ProgramMapping[];
}


export interface ApplicantProfile {
  education_level?: string | null;
  course_program?: string | null;
  year_level?: string | null;
  enrollment_status?: string | null;
  is_shs_graduate?: string | null;
  reported_gwa?: string | number | null;
}

export interface CriterionItem {
  question_key: string;
  label: string;
  applicant_value: string;
  requirement_display: string;
  requirement: string;
  status: 'Passed' | 'Not Met' | 'Incomplete' | 'Configuration Error';
  result?: 'Passed' | 'Not Met' | 'Incomplete' | 'Configuration Error';
  message: string;
}

export interface EvaluatedProgram {
  rank: number;
  is_top_match: boolean;
  program_id: number;
  program_code: string;
  program_name: string;
  category_name?: string;
  description: string;
  match_score: number | null;
  match_percentage: number | null;
  score_status: string;
  eligibility_status: 'Eligible' | 'Not Eligible' | 'Incomplete' | 'Configuration Error';
  availability_status: string;
  criteria: CriterionItem[];
  rag_explanation?: string;
  current_application_period?: ApplicationPeriod | null;
}

export interface PreScreenSummary {
  total_programs: number;
  eligible_count: number;
  incomplete_count: number;
  not_eligible_count: number;
  configuration_error_count: number;
}

export interface PreScreenResponse {
  applicant_profile?: ApplicantProfile;
  summary: PreScreenSummary;
  programs: EvaluatedProgram[];
}

export function sanitizeScholarshipProgramContent(program: ScholarshipProgram): ScholarshipProgram {
  if (!program) return program;

  // Program-specific rule: apply overrides specifically to ACADEMIC-TER-001
  if (program.program_code !== 'ACADEMIC-TER-001') {
    return program;
  }

  return {
    ...program,
    required_documents: program.required_documents?.map((doc) => {
      const code = (doc.document_code || '').toUpperCase();
      const name = (doc.document_name || '').toUpperCase();

      if (code === 'ACADEMIC_RECORD' || name.includes('ACADEMIC RECORD')) {
        return {
          ...doc,
          description:
            "Official Transcript of Records (TOR), Certificate of Grades, or equivalent academic record used to verify the applicant's tertiary academic performance.",
          instructions:
            doc.instructions && !doc.instructions.toLowerCase().includes('form 137')
              ? doc.instructions
              : "Submit Official Transcript of Records (TOR), Certificate of Grades, or equivalent academic record.",
        };
      }

      if (
        code === 'ENROLLMENT_PROOF' ||
        name.includes('ENROLLMENT') ||
        name.includes('REGISTRATION')
      ) {
        return {
          ...doc,
          description:
            "Document confirming that the applicant is currently enrolled, registered, or accepted in a college or university.",
          instructions:
            doc.instructions && !doc.instructions.toLowerCase().includes('senior high')
              ? doc.instructions
              : "Submit proof of current college or university enrollment, registration, or acceptance.",
        };
      }

      return doc;
    }),
  };
}

export interface FetchScholarshipProgramsOptions {
  period_id?: number | string;
  limit?: number;
  category_id?: number | string;
  categoryId?: number | string;
}

// GET /scholarship-categories - FETCH SCHOLARSHIP CATEGORIES
export async function fetchScholarshipCategories(): Promise<ScholarshipCategory[]> {
  const data = await ApiClient.get<ScholarshipCategory[]>('/scholarship-categories', {
    subsystem: 'education',
    skipAuth: true,
    timeoutMs: 20000,
  });
  return Array.isArray(data) ? data : [];
}

// GET /scholarship-programs - FETCH PUBLIC SCHOLARSHIP PROGRAMS
export async function fetchScholarshipPrograms(
  optionsOrCategoryId?: FetchScholarshipProgramsOptions | number
): Promise<ScholarshipProgram[]> {
  let periodId: number | string | undefined;
  let categoryId: number | string | undefined;
  let limit: number | undefined;

  if (typeof optionsOrCategoryId === 'number' || typeof optionsOrCategoryId === 'string') {
    categoryId = optionsOrCategoryId;
  } else if (optionsOrCategoryId && typeof optionsOrCategoryId === 'object') {
    periodId = optionsOrCategoryId.period_id;
    categoryId = optionsOrCategoryId.category_id ?? optionsOrCategoryId.categoryId;
    limit = optionsOrCategoryId.limit;
  }

  const params: Record<string, any> = {};
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    params.category_id = categoryId;
  }
  if (periodId !== undefined && periodId !== null && periodId !== '') {
    params.period_id = periodId;
  }
  if (limit !== undefined && limit !== null && !isNaN(Number(limit))) {
    params.limit = limit;
  }

  try {
    const data = await ApiClient.get<any>('/scholarship-programs', {
      subsystem: 'education',
      skipAuth: true,
      params,
      timeoutMs: 20000,
    });
    const list: ScholarshipProgram[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.programs)
        ? data.programs
        : [];
    return list.map(sanitizeScholarshipProgramContent);
  } catch (err) {
    console.warn('[ScholarshipProgramApi] fetch error from /scholarship-programs:', err);
    return [];
  }
}

// GET /scholarship-programs/{id} - FETCH SCHOLARSHIP PROGRAM DETAIL
export async function getScholarshipProgramDetails(
  programId: number,
  options?: { period_id?: number | string } | number | string
): Promise<ScholarshipProgram | null> {
  let periodId: number | string | undefined;
  if (typeof options === 'number' || typeof options === 'string') {
    periodId = options;
  } else if (options && typeof options === 'object') {
    periodId = options.period_id;
  }

  try {
    const program = await ApiClient.get<ScholarshipProgram | null>(`/scholarship-programs/${programId}`, {
      subsystem: 'education',
      skipAuth: true,
      params: periodId !== undefined && periodId !== null && periodId !== '' ? { period_id: periodId } : undefined,
      timeoutMs: 20000,
    });
    return program ? sanitizeScholarshipProgramContent(program) : null;
  } catch (e) {
    console.warn(`[ScholarshipProgramApi] GET Program Detail error for program ${programId}:`, e);
  }
  return null;
}

// GET /scholarship-matching/questions - FETCH PUBLIC MATCHING QUESTIONS
export async function fetchPublicMatchingQuestions(
  educationLevel: string,
  options?: { period_id?: number | string } | number | string
): Promise<MatchingQuestion[]> {
  let periodId: number | string | undefined;
  if (typeof options === 'number' || typeof options === 'string') {
    periodId = options;
  } else if (options && typeof options === 'object') {
    periodId = options.period_id;
  }
  const params: Record<string, any> = { education_level: educationLevel };
  if (periodId !== undefined && periodId !== null && periodId !== '') {
    params.period_id = periodId;
  }

  const data = await ApiClient.get<MatchingQuestion[]>('/scholarship-matching/questions', {
    subsystem: 'education',
    skipAuth: true,
    params,
    timeoutMs: 20000,
  });
  return Array.isArray(data) ? data : [];
}

export interface FetchMatchingEducationLevelsOptions {
  period_id?: number | string;
}

// GET /scholarship-matching/programs - FETCH MATCHING EDUCATION LEVELS
export async function fetchMatchingEducationLevels(
  options?: FetchMatchingEducationLevelsOptions | number | string
): Promise<string[]> {
  try {
    let periodId: number | string | undefined;
    if (typeof options === 'number' || typeof options === 'string') {
      periodId = options;
    } else if (options && typeof options === 'object') {
      periodId = options.period_id;
    }

    const data = await ApiClient.get<any>('/scholarship-matching/programs', {
      subsystem: 'education',
      skipAuth: true,
      params: periodId !== undefined && periodId !== null && periodId !== '' ? { period_id: periodId } : undefined,
      timeoutMs: 20000,
    });
    if (Array.isArray(data?.programs)) {
      const levelsSet = new Set<string>();
      data.programs.forEach((prog: any) => {
        const isProgramActive = prog.program_status === 'Active';
        const isMatchingActive = prog.matching_status === 'Active';
        const hasQuestions = (prog.matching_question_count || 0) > 0;

        if (isProgramActive && isMatchingActive && hasQuestions) {
          if (Array.isArray(prog.education_levels) && prog.education_levels.length > 0) {
            prog.education_levels.forEach((lvl: any) => {
              if (lvl.level_name) levelsSet.add(lvl.level_name);
            });
          } else if (prog.category?.category_name) {
            levelsSet.add(prog.category.category_name);
          }
        }
      });
      if (levelsSet.size > 0) {
        return Array.from(levelsSet);
      }
    }
  } catch (err) {
    console.error('[ScholarshipProgramApi] fetchMatchingEducationLevels error:', err);
  }
  return ['Senior High School', 'Tertiary', 'Continuing Education/Vocational', 'Postgraduate'];
}

export interface DocumentValidationResult {
  result: 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE';
  expected_document_code: string;
  detected_document_code: string | null;
  message: string;
  confidence: number;
}

export interface ValidateDocumentResponse {
  success: boolean;
  validation: DocumentValidationResult;
}

export interface SubmitApplicationResult {
  application_id: number;
  application_code: string;
  application_status: string;
  submitted_at: string;
  program_name: string;
  academic_year: string;
  term: string;
}

// POST /scholarship-matching/pre-screen - SUBMIT PRE-SCREEN MATCHING
export async function submitPreScreen(
  educationLevel: string,
  answers: Record<string, string | null>,
  options?: { period_id?: number | string } | number | string
): Promise<PreScreenResponse> {
  let periodId: number | string | undefined;
  if (typeof options === 'number' || typeof options === 'string') {
    periodId = options;
  } else if (options && typeof options === 'object') {
    periodId = options.period_id;
  }
  const periodParam = periodId !== undefined && periodId !== null && periodId !== ''
    ? `?period_id=${encodeURIComponent(String(periodId))}`
    : '';

  const payload: any = { education_level: educationLevel, answers };
  if (periodId !== undefined && periodId !== null && periodId !== '') {
    payload.period_id = periodId;
  }

  return await ApiClient.post<PreScreenResponse>(
    `/scholarship-matching/pre-screen${periodParam}`,
    payload,
    { subsystem: 'education', skipAuth: true, timeoutMs: 20000 }
  );
}

// POST /scholarship-applications/citizen/submit - SUBMIT NEW APPLICATION
export async function submitNewScholarshipApplication(
  formData: FormData,
  programId?: number | string,
  options?: { onUploadProgress?: (progress: number) => void }
): Promise<SubmitApplicationResult> {
  // 1. Resolve numeric ID across all sources
  let finalId: number | null = null;

  if (programId && !isNaN(Number(programId)) && Number(programId) > 0) {
    finalId = Number(programId);
  }

  // 2. Check _parts if not found in arg
  if (!finalId && (formData as any)?._parts) {
    const parts = (formData as any)._parts;
    for (const part of parts) {
      if (part[0] === 'program_id' && part[1] && !isNaN(Number(part[1])) && Number(part[1]) > 0) {
        finalId = Number(part[1]);
        break;
      }
    }
  }

  // 3. Validation: Require a valid program ID
  if (!finalId || isNaN(finalId) || finalId <= 0) {
    throw new Error('A valid scholarship program ID is required to complete submission.');
  }

  // 4. Force ensure it is in FormData as a clean string
  if ((formData as any)?._parts) {
    // Remove any dirty or null entries
    (formData as any)._parts = (formData as any)._parts.filter((p: any) => p[0] !== 'program_id');
    (formData as any)._parts.push(['program_id', String(finalId)]);
  } else {
    formData.append('program_id', String(finalId));
  }

  const submitEndpoint = `/scholarship-applications/citizen/submit?program_id=${finalId}`;

  try {
    const res: Response = await ApiClient.post(submitEndpoint, formData, {
      subsystem: 'education',
      timeoutMs: 180000,
      rawResponse: true,
      onUploadProgress: options?.onUploadProgress,
    });

    if (res.status === 401 || res.status === 429) {
      await handleEducationResponse(res);
    }

    const responseText = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(responseText);
    } catch {
      if (__DEV__) {
        console.warn(
          `[ScholarshipApi] Non-JSON response (${res.status}) from ${submitEndpoint}:`,
          responseText.slice(0, 300)
        );
      }
      if (res.status === 403) {
        throw new Error(
          'Submission was blocked by the server (HTTP 403). Please verify your connection/backend URL or try a smaller file.'
        );
      }
      throw new Error(`Server returned non-JSON response (${res.status}).`);
    }
    if (res.status === 422 || (data && data.errors && res.status >= 400)) {
      const message = data?.message || 'The submitted application has validation errors.';
      const errors = data?.errors || {};
      throw new ApiValidationError(message, errors, 422);
    }

    if (!res.ok) {
      console.error('[ScholarshipApi] Backend submission error:', data?.message || res.status);
      const err: any = new Error(`[Backend ${res.status}] ${data?.message || 'Submission failed'}`);
      err.statusCode = res.status;
      err.code = data?.code;
      err.verification_status = data?.verification_status;
      throw err;
    }

    if (!data || !data.data) {
      throw new Error('Server returned an unexpected response format.');
    }

    return data.data;
  } catch (err: any) {
    throw err;
  }
}

export interface PartnerSchoolLookupItem {
  institution_id: number;
  institution_name: string;
  institution_code: string;
  institution_type: string;
  city_municipality?: string | null;
  province_city?: string | null;
  complete_address?: string | null;
  school_status?: string;
}

// GET /grants/lookups/partner-schools - FETCH PARTNER SCHOOLS LOOKUP
export async function getPartnerSchoolsLookup(
  programId?: number | null
): Promise<PartnerSchoolLookupItem[]> {
  try {
    const list = await ApiClient.get<any[]>('/grants/lookups/partner-schools', {
      subsystem: 'education',
      params: programId ? { program_id: programId } : undefined,
      timeoutMs: 20000,
    });
    if (!Array.isArray(list)) return [];
    return list.map((item: any) => ({
      institution_id: Number(item.institution_id ?? item.partner_school_id),
      institution_name: String(item.institution_name ?? ''),
      institution_code: String(item.institution_code ?? item.school_code ?? ''),
      institution_type: String(item.institution_type ?? ''),
      city_municipality: item.city_municipality ?? null,
      province_city: item.province_city ?? null,
      complete_address: item.complete_address ?? null,
      school_status: item.school_status ?? 'Active',
    }));
  } catch (err) {
    console.error('[ScholarshipProgramApi] getPartnerSchoolsLookup error:', err);
    return [];
  }
}

// POST /scholarship-applications/citizen/validate-document - VALIDATE APPLICATION DOCUMENT VIA AI
export async function validateCitizenDocument(
  fileAsset: DocumentPicker.DocumentPickerAsset,
  programDocumentId: number,
  programId: number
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
    const fallbackExt = isPdf ? 'pdf' : (isPng ? 'png' : 'jpg');

    const rawName: string = file.name || file.filename || `document_${Date.now()}.${fallbackExt}`;
    const cleanName = rawName.includes('.') ? rawName : `${rawName}.${fallbackExt}`;

    const cleanFile = {
      uri: cleanUri,
      name: cleanName,
      type: mimeType,
    };

    const formData = new FormData();
    formData.append('file', cleanFile as any);
    formData.append('program_id', String(programId));
    formData.append('program_document_id', String(programDocumentId));

    const res: Response = await ApiClient.post(
      '/scholarship-applications/citizen/validate-document',
      formData,
      {
        subsystem: 'education',
        timeoutMs: 90000,
        rawResponse: true,
      }
    );

    if (res.status === 401 || res.status === 429) {
      await handleEducationResponse(res);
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

    if (!res.ok) {
      const err = json?.message || rawText;
      console.warn('[Document Validation HTTP Error]:', res.status, err);
      console.warn(`[OCR Validation Failed] HTTP ${res.status}:`, err);
      return null;
    }

    if (!json || !json.success || !json.validation) {
      console.warn('[OCR Validation Failed] Missing or invalid validation payload:', rawText);
      return null;
    }

    const val = json.validation;
    const validEnums = ['MATCH', 'MISMATCH', 'INCONCLUSIVE'];
    const resultEnum = validEnums.includes(val.result) ? val.result : 'INCONCLUSIVE';

    return {
      result: resultEnum,
      expected_document_code: String(val.expected_document_code || ''),
      detected_document_code: val.detected_document_code ? String(val.detected_document_code) : null,
      message: String(val.message || ''),
      confidence: typeof val.confidence === 'number' ? val.confidence : 0,
    };
  } catch (err) {
    console.warn('[ScholarshipProgramApi] validateCitizenDocument error:', err);
    return null;
  }
}
