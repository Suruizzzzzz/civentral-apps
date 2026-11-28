import type * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';

import {
  getEducationAuthHeaders,
  handleEducationResponse,
  ApiValidationError,
} from '@/src/services/education-auth-helper';
import { enforceHttpsUrl, fetchWithTimeoutAndRetry } from '@/src/services/api-client';

export const EDUCATION_API_BASE_URL =
  process.env.EXPO_PUBLIC_EDUCATION_API_BASE_URL ||
  'https://api.civentral.tech/api/v1';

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

export async function fetchScholarshipCategories(): Promise<ScholarshipCategory[]> {
  const res = await fetchWithTimeoutAndRetry(
    `${EDUCATION_API_BASE_URL}/scholarship-categories`,
    { method: 'GET' },
    { timeoutMs: 20000, maxRetries: 2 }
  );
  const json = await res.json();
  return json.data || [];
}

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

  const queryParts: string[] = [];
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    queryParts.push(`category_id=${encodeURIComponent(String(categoryId))}`);
  }
  if (periodId !== undefined && periodId !== null && periodId !== '') {
    queryParts.push(`period_id=${encodeURIComponent(String(periodId))}`);
  }
  if (limit !== undefined && limit !== null && !isNaN(Number(limit))) {
    queryParts.push(`limit=${encodeURIComponent(String(limit))}`);
  }
  const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

  // Support primary /education/programs and fallback /scholarship-programs routes
  const candidateUrls = [
    `${EDUCATION_API_BASE_URL}/scholarship-programs${queryString}`,
    `${EDUCATION_API_BASE_URL}/education/programs${queryString}`,
  ];

  let lastRes: Response | null = null;
  for (const url of candidateUrls) {
    try {
      const res = await fetchWithTimeoutAndRetry(url, { method: 'GET' }, { timeoutMs: 20000, maxRetries: 2 });
      if (res.ok) {
        const json = await res.json();
        const list: ScholarshipProgram[] = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json.data?.programs)
            ? json.data.programs
            : [];
        return list.map(sanitizeScholarshipProgramContent);
      }
      lastRes = res;
      if (res.status !== 404) {
        break;
      }
    } catch (err) {
      console.warn(`[ScholarshipProgramApi] fetch error from ${url}:`, err);
    }
  }

  if (lastRes) {
    try {
      const json = await lastRes.json();
      const list: ScholarshipProgram[] = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.data?.programs)
          ? json.data.programs
          : [];
      return list.map(sanitizeScholarshipProgramContent);
    } catch {
      return [];
    }
  }

  return [];
}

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

  const query = periodId !== undefined && periodId !== null && periodId !== ''
    ? `?period_id=${encodeURIComponent(String(periodId))}`
    : '';

  const candidateUrls = [
    `${EDUCATION_API_BASE_URL}/scholarship-programs/${programId}${query}`,
    `${EDUCATION_API_BASE_URL}/education/programs/${programId}${query}`,
  ];

  for (const url of candidateUrls) {
    try {
      const res = await fetchWithTimeoutAndRetry(url, { method: 'GET' }, { timeoutMs: 20000, maxRetries: 2 });
      if (res.ok) {
        const json = await res.json();
        const program: ScholarshipProgram | null = json.data || null;
        return program ? sanitizeScholarshipProgramContent(program) : null;
      }
      if (res.status !== 404) {
        break;
      }
    } catch (e) {
      console.warn(`[ScholarshipProgramApi] GET Program Detail error from ${url}:`, e);
    }
  }
  return null;
}

export async function fetchPublicMatchingQuestions(
  educationLevel: string,
  options?: { period_id?: number | string } | number | string
): Promise<MatchingQuestion[]> {
  const encoded = encodeURIComponent(educationLevel);
  let periodId: number | string | undefined;
  if (typeof options === 'number' || typeof options === 'string') {
    periodId = options;
  } else if (options && typeof options === 'object') {
    periodId = options.period_id;
  }
  const periodParam = periodId !== undefined && periodId !== null && periodId !== ''
    ? `&period_id=${encodeURIComponent(String(periodId))}`
    : '';

  const res = await fetchWithTimeoutAndRetry(
    `${EDUCATION_API_BASE_URL}/scholarship-matching/questions?education_level=${encoded}${periodParam}`,
    { method: 'GET' },
    { timeoutMs: 20000, maxRetries: 2 }
  );
  const json = await res.json();
  return json.data || [];
}

export interface FetchMatchingEducationLevelsOptions {
  period_id?: number | string;
}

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

    const query = periodId !== undefined && periodId !== null && periodId !== ''
      ? `?period_id=${encodeURIComponent(String(periodId))}`
      : '';

    const res = await fetchWithTimeoutAndRetry(
      `${EDUCATION_API_BASE_URL}/scholarship-matching/programs${query}`,
      { method: 'GET' },
      { timeoutMs: 20000, maxRetries: 2 }
    );
    const json = await res.json();
    if (json.status === 'success' && Array.isArray(json.data?.programs)) {
      const levelsSet = new Set<string>();
      json.data.programs.forEach((prog: any) => {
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

  const res = await fetchWithTimeoutAndRetry(
    `${EDUCATION_API_BASE_URL}/scholarship-matching/pre-screen${periodParam}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    { timeoutMs: 20000, maxRetries: 0 }
  );
  const json = await res.json();
  return json.data;
}

export async function submitNewScholarshipApplication(
  formData: FormData,
  programId?: number | string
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

  console.log('[ScholarshipApi] Submitting application for program:', finalId);

  // Append program_id to URL query string as a secondary defense safety net
  const postUrl = `${EDUCATION_API_BASE_URL}/scholarship-applications/citizen/submit?program_id=${finalId}`;

  const headers = await getEducationAuthHeaders({
    Accept: 'application/json',
  });
  // Ensure Content-Type is NEVER manually set so fetch generates the multipart boundary automatically
  delete (headers as any)['Content-Type'];
  delete (headers as any)['content-type'];

  try {
    const res = await fetchWithTimeoutAndRetry(
      enforceHttpsUrl(postUrl),
      {
        method: 'POST',
        headers,
        body: formData,
      },
      { timeoutMs: 35000, maxRetries: 0 }
    );

    if (res.status === 401 || res.status === 429) {
      await handleEducationResponse(res);
    }

    const responseText = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(responseText);
    } catch {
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

export async function getPartnerSchoolsLookup(
  programId?: number | null
): Promise<PartnerSchoolLookupItem[]> {
  const query = programId ? "?program_id=" + programId : "";
  const url = EDUCATION_API_BASE_URL + "/grants/lookups/partner-schools" + query;
  const headers = await getEducationAuthHeaders({
    Accept: 'application/json',
  });
  try {
    const res = await fetchWithTimeoutAndRetry(url, { method: 'GET', headers }, { timeoutMs: 20000, maxRetries: 2 });
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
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


export async function validateCitizenDocument(
  fileAsset: DocumentPicker.DocumentPickerAsset,
  programDocumentId: number,
  programId: number
): Promise<DocumentValidationResult | null> {
  const postUrl = `${EDUCATION_API_BASE_URL}/scholarship-applications/citizen/validate-document`;

  try {
    const headers = await getEducationAuthHeaders({
      Accept: 'application/json',
    });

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

    const res = await fetchWithTimeoutAndRetry(
      enforceHttpsUrl(postUrl),
      {
        method: 'POST',
        headers,
        body: formData,
      },
      { timeoutMs: 35000, maxRetries: 0 }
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
          } catch {}
        }
      }
    }

    if (!res.ok) {
      const err = json?.message || rawText;
      console.log('[Document Validation HTTP Error]:', res.status, err);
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
