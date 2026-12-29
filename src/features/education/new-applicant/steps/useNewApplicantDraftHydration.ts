import { Dispatch, MutableRefObject, SetStateAction, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AuthService } from '@/src/services/auth-service';
import { CitizenVerificationService, CitizenVerificationStatusType } from '@/src/services/citizenVerificationService';
import { FormDraftService } from '@/src/services/form-draft-service';
import { ProfileService } from '@/src/services/profile-service';
import {
  getPartnerSchoolsLookup,
  getScholarshipProgramDetails,
  PartnerSchoolLookupItem,
  sanitizeScholarshipProgramContent,
  ScholarshipProgram,
} from '../api/ScholarshipProgramApi';
import { fetchCitizenDashboard } from '../../dashboard/api/scholarshipDashboardApi';
import { DocumentValidationState, SelectedFileState } from './Step5DocumentUploads';
import { extractPhoneDigits, resolveProgramGwaRequirement } from './newApplicantWizardHelpers';

export interface NewApplicantDraftHydrationParams {
  params: any;
  router: ReturnType<typeof useRouter>;
  programId: number | null;
  program: ScholarshipProgram | null;
  applicationDraft: any;
  hasHydratedRef: MutableRefObject<boolean>;
  selectedProgramId: number | null;
  setSelectedProgramId: (id: number | null) => void;
  setProgram: (p: ScholarshipProgram | null) => void;
  setApplicationDraft: (d: any) => void;
  setPartnerSchools: (schools: PartnerSchoolLookupItem[]) => void;
  setIsLoading: (v: boolean) => void;
  setRefreshing: (v: boolean) => void;
  setFetchError: (err: string | null) => void;
  setVerificationStatus: (s: CitizenVerificationStatusType | null) => void;
  setCitizenVerificationData: (d: any) => void;
  setIsVerificationLoading: (v: boolean) => void;
  currentStep: 1 | 2 | 3 | 4;
  setCurrentStep: (s: 1 | 2 | 3 | 4) => void;
  email: string;
  setEmail: (v: string) => void;
  phoneDigits: string;
  setPhoneDigits: (v: string) => void;
  firstName: string;
  setFirstName: (v: string) => void;
  middleName: string;
  setMiddleName: (v: string) => void;
  noMiddleName: boolean;
  setNoMiddleName: (v: boolean) => void;
  lastName: string;
  setLastName: (v: string) => void;
  suffix: string;
  setSuffix: (v: string) => void;
  residentialAddress: string;
  setResidentialAddress: Dispatch<SetStateAction<string>>;
  institutionName: string;
  setInstitutionName: (v: string) => void;
  selectedPartnerSchoolId: number | null;
  setSelectedPartnerSchoolId: (v: number | null) => void;
  isManualSchool: boolean;
  setIsManualSchool: (v: boolean) => void;
  courseProgram: string;
  setCourseProgram: (v: string) => void;
  isManualCourse: boolean;
  setIsManualCourse: (v: boolean) => void;
  isCourseSuggestionSelected: boolean;
  setIsCourseSuggestionSelected: (v: boolean) => void;
  yearLevel: string;
  setYearLevel: (v: string) => void;
  studentIdLrn: string;
  setStudentIdLrn: (v: string) => void;
  gwa: string;
  setGwa: (v: string) => void;
  gradingScale: 'point' | 'percentage';
  setGradingScale?: (v: 'point' | 'percentage') => void;
  unitsEnrolled: string;
  setUnitsEnrolled: (v: string) => void;
  enrollmentType: string;
  setEnrollmentType: (v: string) => void;
  noFailingGradesDeclared: boolean;
  setNoFailingGradesDeclared: (v: boolean) => void;
  files: Record<string, SelectedFileState>;
  setFiles: Dispatch<SetStateAction<Record<string, SelectedFileState>>>;
  docValidations: Record<string, DocumentValidationState>;
  setDocValidations: Dispatch<SetStateAction<Record<string, DocumentValidationState>>>;
  isDeclarationChecked: boolean;
  setIsDeclarationChecked: (v: boolean) => void;
  isLoading: boolean;
  submitResult: any;
  initialParamProgramId: number | null;
  isVerifiedCitizen: boolean;
}

export function useNewApplicantDraftHydration(ctx: NewApplicantDraftHydrationParams) {
  const {
    params,
    router,
    programId,
    program,
    applicationDraft,
    hasHydratedRef,
    selectedProgramId,
    setSelectedProgramId,
    setProgram,
    setApplicationDraft,
    setPartnerSchools,
    setIsLoading,
    setRefreshing,
    setFetchError,
    setVerificationStatus,
    setCitizenVerificationData,
    setIsVerificationLoading,
    currentStep,
    setCurrentStep,
    email,
    setEmail,
    phoneDigits,
    setPhoneDigits,
    firstName,
    setFirstName,
    middleName,
    setMiddleName,
    noMiddleName,
    setNoMiddleName,
    lastName,
    setLastName,
    suffix,
    setSuffix,
    residentialAddress,
    setResidentialAddress,
    institutionName,
    setInstitutionName,
    selectedPartnerSchoolId,
    setSelectedPartnerSchoolId,
    setIsManualSchool,
    courseProgram,
    setCourseProgram,
    setIsManualCourse,
    isCourseSuggestionSelected,
    setIsCourseSuggestionSelected,
    yearLevel,
    setYearLevel,
    studentIdLrn,
    setStudentIdLrn,
    gwa,
    setGwa,
    gradingScale,
    setGradingScale,
    unitsEnrolled,
    setUnitsEnrolled,
    enrollmentType,
    setEnrollmentType,
    noFailingGradesDeclared,
    setNoFailingGradesDeclared,
    files,
    setFiles,
    docValidations,
    setDocValidations,
    isDeclarationChecked,
    setIsDeclarationChecked,
    initialParamProgramId,
    isVerifiedCitizen,
  } = ctx;


  const loadVerificationStatus = useCallback(async (): Promise<{ isVerified: boolean; address?: string }> => {
    try {
      setIsVerificationLoading(true);
      const currentUser = AuthService.getCurrentUser();
      const citizenUserId = currentUser?.citizen_user_id;
      const citizenEmail = currentUser?.email;

      if (!citizenUserId && !citizenEmail) {
        setIsVerificationLoading(false);
        return { isVerified: false };
      }

      const res = await CitizenVerificationService.getVerificationStatus(
        citizenUserId || undefined,
        citizenEmail || undefined
      );
      if (res && res.status === 'success') {
        const vStatus = res.verification_status || (res.is_verified ? 'Approved' : 'Not_Submitted');
        setVerificationStatus(vStatus);
        setCitizenVerificationData({
          ...(res.data || {}),
          ...res,
        });

        if (vStatus === 'Approved') {
          const vData = res.data || res;
          if (vData.first_name) setFirstName(vData.first_name);
          if (vData.middle_name) {
            setMiddleName(vData.middle_name);
            setNoMiddleName(false);
          } else {
            setMiddleName('');
            setNoMiddleName(true);
          }
          if (vData.last_name) setLastName(vData.last_name);
          if (vData.suffix) setSuffix(vData.suffix);
          if (vData.email) setEmail(vData.email);
          const vPhone = vData.contact_number || vData.phone_number || vData.phone;
          if (vPhone) setPhoneDigits(extractPhoneDigits(vPhone));

          const addressParts = [
            vData.street_address,
            vData.barangay
              ? vData.barangay.toLowerCase().startsWith('barangay')
                ? vData.barangay
                : `Barangay ${vData.barangay}`
              : '',
            vData.district
              ? (/^district\b/i.test(String(vData.district).trim())
                  ? String(vData.district).trim()
                  : `District ${String(vData.district).trim()}`)
              : '',
            vData.city || process.env.EXPO_PUBLIC_CITY_NAME || 'Civentral City',
          ].filter(Boolean);
          const fullAddress = addressParts.length > 0 ? addressParts.join(', ') : (vData.street_address || vData.barangay || '');
          if (fullAddress) {
            setResidentialAddress(fullAddress);
            return { isVerified: true, address: fullAddress };
          }
          return { isVerified: true };
        }
      }
      return { isVerified: false };
    } catch (err) {
      console.warn('[NewApplicantApplicationScreen] Verification status lookup error:', err);
      return { isVerified: false };
    } finally {
      setIsVerificationLoading(false);
    }
  }, [
    setCitizenVerificationData,
    setEmail,
    setFirstName,
    setIsVerificationLoading,
    setLastName,
    setMiddleName,
    setNoMiddleName,
    setPhoneDigits,
    setResidentialAddress,
    setSuffix,
    setVerificationStatus,
  ]);

  const periodIdParam = params?.period_id;

  const loadData = useCallback(async () => {
    const targetProgramId = programId;

    if (!targetProgramId) {
      setFetchError('No scholarship program selected.');
      setIsLoading(false);
      return;
    }

    try {
      setFetchError(null);
      const [data, schools, vResult] = await Promise.all([
        getScholarshipProgramDetails(
          targetProgramId,
          periodIdParam ? { period_id: periodIdParam } : undefined
        ),
        getPartnerSchoolsLookup(targetProgramId),
        loadVerificationStatus(),
      ]);
      setPartnerSchools(schools);
      if (!data) {
        setFetchError('Scholarship program not found.');
      } else {
        const sanitized = sanitizeScholarshipProgramContent(data);
        setProgram(sanitized);
        if (sanitized?.program_id) {
          setSelectedProgramId(Number(sanitized.program_id));
        }
        const gwaReq = resolveProgramGwaRequirement(sanitized);
        if (gwaReq && setGradingScale) {
          setGradingScale(gwaReq.scale);
        }

        // Re-hydrate draft if available for this citizen & program
        const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
        if (!activeUserId || !targetProgramId || hasHydratedRef.current) {
          hasHydratedRef.current = true;
          return;
        }

        try {
          const draft = await FormDraftService.loadDraft<{
            currentStep?: 1 | 2 | 3 | 4;
            email?: string;
            phoneDigits?: string;
            firstName?: string;
            middleName?: string;
            noMiddleName?: boolean;
            lastName?: string;
            suffix?: string;
            institutionName: string;
            selectedPartnerSchoolId: number | null;
            courseProgram: string;
            isCourseSuggestionSelected: boolean;
            yearLevel: string;
            studentIdLrn?: string;
            gwa?: string;
            gradingScale?: 'point' | 'percentage';
            unitsEnrolled?: string;
            enrollmentType?: string;
            noFailingGradesDeclared?: boolean;
            isDeclarationChecked?: boolean;
            residentialAddress: string;
            files: Record<string, SelectedFileState>;
            docValidations: Record<string, DocumentValidationState>;
          }>('new_applicant', activeUserId, targetProgramId);

          if (!draft) return;

          setApplicationDraft(draft);
          if (draft.currentStep && [1, 2, 3].includes(draft.currentStep)) {
            setCurrentStep(draft.currentStep as 1 | 2 | 3);
          }
          if (!vResult?.isVerified) {
            if (draft.email) setEmail(draft.email);
            if (draft.phoneDigits) setPhoneDigits(draft.phoneDigits);
            if (draft.firstName) setFirstName(draft.firstName);
            if (draft.middleName !== undefined) setMiddleName(draft.middleName);
            if (draft.noMiddleName !== undefined) setNoMiddleName(draft.noMiddleName);
            if (draft.lastName) setLastName(draft.lastName);
            if (draft.suffix !== undefined) setSuffix(draft.suffix);
            if (draft.residentialAddress) setResidentialAddress(draft.residentialAddress);
          }
          if (draft.institutionName) {
            setInstitutionName(draft.institutionName);
            const hasPartnerId = draft.selectedPartnerSchoolId !== undefined && draft.selectedPartnerSchoolId !== null;
            if (hasPartnerId) setSelectedPartnerSchoolId(draft.selectedPartnerSchoolId);
            setIsManualSchool(!hasPartnerId);
          }
          if (draft.courseProgram) {
            setCourseProgram(draft.courseProgram);
            if (draft.isCourseSuggestionSelected !== undefined) {
              setIsCourseSuggestionSelected(draft.isCourseSuggestionSelected);
              setIsManualCourse(!draft.isCourseSuggestionSelected);
            }
          }
          if (draft.yearLevel) setYearLevel(draft.yearLevel);
          if (draft.studentIdLrn !== undefined) setStudentIdLrn(draft.studentIdLrn);
          if (draft.gwa !== undefined) setGwa(draft.gwa);
          if (
            !gwaReq &&
            setGradingScale &&
            (draft.gradingScale === 'point' || draft.gradingScale === 'percentage')
          ) {
            setGradingScale(draft.gradingScale);
          }
          if (draft.unitsEnrolled !== undefined) setUnitsEnrolled(draft.unitsEnrolled);
          if (draft.enrollmentType) setEnrollmentType(draft.enrollmentType);
          if (draft.noFailingGradesDeclared !== undefined) {
            setNoFailingGradesDeclared(Boolean(draft.noFailingGradesDeclared));
          }
          if (draft.isDeclarationChecked !== undefined) {
            setIsDeclarationChecked(Boolean(draft.isDeclarationChecked));
          }

          if (!draft.files || typeof draft.files !== 'object') return;
          const restoredFiles: Record<string, SelectedFileState> = {};
          const restoredValidations: Record<string, DocumentValidationState> = {};

          for (const [key, fileState] of Object.entries(draft.files)) {
            if (!fileState?.uri) continue;
            const exists = await FormDraftService.verifyFileExists(fileState.uri);
            if (!exists) continue;
            restoredFiles[key] = fileState;
            if (draft.docValidations?.[key]) {
              restoredValidations[key] = draft.docValidations[key];
            }
          }
          setFiles(restoredFiles);
          setDocValidations(restoredValidations);
        } catch (draftErr) {
          console.warn('[NewApplicantApplicationScreen] Draft restoration error:', draftErr);
        } finally {
          hasHydratedRef.current = true;
        }
      }
    } catch (err: any) {
      console.error('[NewApplicantApplicationScreen] fetch error:', err);
      setFetchError('Unable to load scholarship details.');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [
    programId,
    loadVerificationStatus,
    periodIdParam,
    hasHydratedRef,
    setApplicationDraft,
    setCourseProgram,
    setCurrentStep,
    setDocValidations,
    setEmail,
    setFetchError,
    setFiles,
    setFirstName,
    setInstitutionName,
    setIsCourseSuggestionSelected,
    setIsLoading,
    setIsManualCourse,
    setIsManualSchool,
    setLastName,
    setMiddleName,
    setNoMiddleName,
    setPartnerSchools,
    setPhoneDigits,
    setProgram,
    setGradingScale,
    setGwa,
    setStudentIdLrn,
    setUnitsEnrolled,
    setEnrollmentType,
    setNoFailingGradesDeclared,
    setIsDeclarationChecked,
    setRefreshing,
    setResidentialAddress,
    setSelectedPartnerSchoolId,
    setSelectedProgramId,
    setSuffix,
    setYearLevel,
  ]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadVerificationStatus();
    }, [loadVerificationStatus])
  );

  // Proactive Active Application Guard on Screen Entry
  useEffect(() => {
    let isCancelled = false;

    async function checkActiveApplication() {
      try {
        const dash = await fetchCitizenDashboard();
        if (isCancelled || !dash) return;

        const isScholarActive =
          dash.state === 'ACTIVE_SCHOLAR' ||
          dash.state === 'ACTIVE_GRANT' ||
          dash.state === 'SCHOLAR_WITHOUT_GRANT' ||
          (dash.scholar && (dash.scholar.scholar_status === 'Active' || dash.scholar.scholar_status === 'Enrolled'));

        if (isScholarActive) {
          Alert.alert(
            'Already an Active Scholar',
            'Citizens with an active scholarship are not eligible for new applications.',
            [
              {
                text: 'Go to Dashboard',
                onPress: () => router.replace('/education/dashboard' as any),
              },
            ]
          );
          return;
        }

        const existingApp = dash.application;
        const isAppInProgressState = dash.state === 'APPLICATION_IN_PROGRESS';

        if (existingApp || isAppInProgressState) {
          const appStatus = existingApp?.application_status || 'In Progress';
          const isTerminalStatus = [
            'Rejected',
            'Disapproved',
            'Withdrawn',
            'Cancelled',
          ].includes(appStatus);

          if (!isTerminalStatus) {
            const appliedProgramName = dash.scholarship?.program_name;
            const msg = appliedProgramName
              ? `You have an active application (${dash.application?.application_code || appStatus}) under "${appliedProgramName}". Citizens may only have one active application.`
              : `You already have an active application with status "${appStatus}". Citizens may only have one active application.`;

            Alert.alert('Active Application Exists', msg, [
              {
                text: 'Go to Dashboard',
                onPress: () => router.replace('/education/dashboard' as any),
              },
            ]);
          }
        }
      } catch (err) {
        console.warn('[NewApplicantApplicationScreen] Active application check failed:', err);
      }
    }

    checkActiveApplication();

    return () => {
      isCancelled = true;
    };
  }, [router]);

  // Pre-fill Residential Address from Citizen Profile
  useEffect(() => {
    let isMounted = true;

    async function prefillAddressFromProfile() {
      try {
        const currentUser = AuthService.getCurrentUser();
        const activeUserId = currentUser?.citizen_user_id;
        const activeEmail = currentUser?.email;
        const activePhone = currentUser?.phone;
        const cachedUser = currentUser?.user;

        let candidateAddress = typeof cachedUser?.address === 'string' ? cachedUser.address.trim() : '';
        let candidateBarangay = typeof cachedUser?.barangay === 'string' ? cachedUser.barangay.trim() : '';
        let candidateCity = typeof cachedUser?.city === 'string' ? cachedUser.city.trim() : '';

        if (!candidateAddress && !currentUser?.isGuest) {
          const profileRes = await ProfileService.getProfile(
            activeEmail || undefined,
            activeUserId || undefined,
            activePhone || undefined
          );
          if (profileRes.status === 'success' && profileRes.data) {
            if (typeof profileRes.data.address === 'string') {
              candidateAddress = profileRes.data.address.trim();
            }
            if (!candidateBarangay && typeof profileRes.data.barangay === 'string') {
              candidateBarangay = profileRes.data.barangay.trim();
            }
            if (!candidateCity && typeof profileRes.data.city === 'string') {
              candidateCity = profileRes.data.city.trim();
            }
          }
        }

        if (!isMounted || isVerifiedCitizen) return;

        setResidentialAddress((prev) => {
          if (isVerifiedCitizen || (prev && prev.trim().length > 0)) {
            return prev;
          }
          if (candidateAddress) {
            return candidateAddress;
          }
          if (candidateBarangay) {
            const cityPart = candidateCity ? `, ${candidateCity}` : '';
            return `Barangay ${candidateBarangay}${cityPart}`;
          }
          return prev;
        });
      } catch (err) {
        console.warn('[NewApplicantApplicationScreen] Could not pre-fill address:', err);
      }
    }

    prefillAddressFromProfile();

    return () => {
      isMounted = false;
    };
  }, [isVerifiedCitizen, setResidentialAddress]);

  // Auto-save form draft to local storage (debounced by 500ms)
  useEffect(() => {
    const activeProgramId =
      selectedProgramId ||
      program?.program_id ||
      (program as any)?.id ||
      initialParamProgramId ||
      applicationDraft?.program_id ||
      programId;

    if (!hasHydratedRef.current || !activeProgramId) return;
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    if (!activeUserId) return;

    const hasData =
      email.trim().length > 0 ||
      phoneDigits.trim().length > 0 ||
      firstName.trim().length > 0 ||
      lastName.trim().length > 0 ||
      institutionName.trim().length > 0 ||
      courseProgram.trim().length > 0 ||
      yearLevel.trim().length > 0 ||
      studentIdLrn.trim().length > 0 ||
      gwa.trim().length > 0 ||
      unitsEnrolled.trim().length > 0 ||
      noFailingGradesDeclared ||
      isDeclarationChecked ||
      residentialAddress.trim().length > 0 ||
      selectedPartnerSchoolId !== null ||
      Object.keys(files).length > 0;

    if (!hasData) return;

    const timer = setTimeout(() => {
      FormDraftService.saveDraft('new_applicant', activeUserId, activeProgramId, {
        program_id: activeProgramId,
        currentStep,
        email,
        phoneDigits,
        firstName,
        middleName,
        noMiddleName,
        lastName,
        suffix,
        institutionName,
        selectedPartnerSchoolId,
        courseProgram,
        isCourseSuggestionSelected,
        yearLevel,
        studentIdLrn,
        gwa,
        gradingScale,
        unitsEnrolled,
        enrollmentType,
        noFailingGradesDeclared,
        isDeclarationChecked,
        residentialAddress,
        files,
        docValidations,
      }).catch((err) => {
        console.warn('[NewApplicantApplicationScreen] Draft save error:', err);
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [
    currentStep,
    email,
    phoneDigits,
    firstName,
    middleName,
    noMiddleName,
    lastName,
    suffix,
    institutionName,
    selectedPartnerSchoolId,
    courseProgram,
    isCourseSuggestionSelected,
    yearLevel,
    studentIdLrn,
    gwa,
    gradingScale,
    unitsEnrolled,
    enrollmentType,
    noFailingGradesDeclared,
    isDeclarationChecked,
    residentialAddress,
    files,
    docValidations,
    programId,
    selectedProgramId,
    program,
    initialParamProgramId,
    applicationDraft?.program_id,
    hasHydratedRef,
  ]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData, setRefreshing]);

  return {
    loadVerificationStatus,
    loadData,
    onRefresh,
  };
}
