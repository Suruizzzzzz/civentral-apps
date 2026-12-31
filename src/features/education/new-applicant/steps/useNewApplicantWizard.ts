import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { AppDialogConfig, useAppDialog } from '@/src/components/ui/AppDialog';
import { safeGoBack } from '@/src/utils';
import { useNewApplicantDraftHydration } from './useNewApplicantDraftHydration';
import { AuthService } from '@/src/services/auth-service';
import { CitizenVerificationStatusType } from '@/src/services/citizenVerificationService';
import { isApprovedVerificationStatus } from '@/src/features/identity/verification/VerificationStatusGuards';
import {
  PartnerSchoolLookupItem,
  ScholarshipProgram,
  ScholarshipRequiredDocument,
  SubmitApplicationResult,
} from '../api/ScholarshipProgramApi';
import { COMMON_COURSE_SUGGESTIONS, CourseSuggestion } from '../constants/courseSuggestions';
import { getAvailableYearLevels, resolveEducationLevelCategory } from '../constants/yearLevelOptions';
import { SelectedFileState, DocumentValidationState } from './Step5DocumentUploads';
import {
  SUFFIX_OPTIONS,
  extractPhoneDigits,
  formatPhoneNumber,
  parseCandidateId,
  pickWizardDocument,
  validateProgramGwa,
} from './newApplicantWizardHelpers';
import { submitWizardApplication } from './newApplicantWizardSubmit';

export { SUFFIX_OPTIONS, extractPhoneDigits, formatPhoneNumber, parseCandidateId };

export function useNewApplicantWizard(params: any, router: ReturnType<typeof useRouter>) {
  const initialParamProgramId = useMemo(() => {
    return (
      parseCandidateId(params.program_id) ||
      parseCandidateId(params.programId) ||
      parseCandidateId(params.id) ||
      parseCandidateId(params.selectedProgramId) ||
      parseCandidateId(params.program)
    );
  }, [params]);

  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(initialParamProgramId);
  const [program, setProgram] = useState<ScholarshipProgram | null>(null);
  const [applicationDraft, setApplicationDraft] = useState<any>(null);

  const [prevInitialProgramId, setPrevInitialProgramId] = useState(initialParamProgramId);
  if (initialParamProgramId !== prevInitialProgramId) {
    setPrevInitialProgramId(initialParamProgramId);
    if (initialParamProgramId && initialParamProgramId !== selectedProgramId) {
      setSelectedProgramId(initialParamProgramId);
    }
  }

  const programId =
    selectedProgramId ||
    program?.program_id ||
    (program as any)?.id ||
    initialParamProgramId ||
    applicationDraft?.program_id ||
    null;

  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { showDialog, dialogProps } = useAppDialog();
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [isDeclarationChecked, setIsDeclarationChecked] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Step 1: Personal & Identity Information fields (pre-filled from session on mount)
  const initialSessionApplicant = useMemo(() => {
    const currentUser = AuthService.getCurrentUser();
    const cachedUser = currentUser?.user;
    let initFirst = cachedUser?.first_name || '';
    let initLast = cachedUser?.last_name || '';
    if (!initFirst && cachedUser?.full_name) {
      const parts = String(cachedUser.full_name).trim().split(/\s+/);
      if (parts.length === 1) {
        initFirst = parts[0];
      } else if (parts.length >= 2) {
        initFirst = parts[0];
        initLast = parts.slice(1).join(' ');
      }
    }
    return {
      email: currentUser?.email || '',
      phoneDigits: currentUser?.phone ? extractPhoneDigits(currentUser.phone) : '',
      firstName: initFirst,
      middleName: cachedUser?.middle_name || '',
      lastName: initLast,
      suffix: cachedUser?.suffix || '',
    };
  }, []);

  const [email, setEmail] = useState(initialSessionApplicant.email);
  const [phoneDigits, setPhoneDigits] = useState(initialSessionApplicant.phoneDigits);
  const [firstName, setFirstName] = useState(initialSessionApplicant.firstName);
  const [middleName, setMiddleName] = useState(initialSessionApplicant.middleName);
  const [noMiddleName, setNoMiddleName] = useState(false);
  const [lastName, setLastName] = useState(initialSessionApplicant.lastName);
  const [suffix, setSuffix] = useState(initialSessionApplicant.suffix);
  const [showSuffixModal, setShowSuffixModal] = useState(false);
  const [residentialAddress, setResidentialAddress] = useState('');

  // Step 2: Academic information fields
  const [institutionName, setInstitutionName] = useState('');
  const [partnerSchools, setPartnerSchools] = useState<PartnerSchoolLookupItem[]>([]);
  const [selectedPartnerSchoolId, setSelectedPartnerSchoolId] = useState<number | null>(null);
  const [isManualSchool, setIsManualSchool] = useState<boolean>(false);
  const [showSchoolModal, setShowSchoolModal] = useState<boolean>(false);
  const [schoolSearchQuery, setSchoolSearchQuery] = useState<string>('');
  const [courseProgram, setCourseProgram] = useState('');
  const [isManualCourse, setIsManualCourse] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [courseSearchQuery, setCourseSearchQuery] = useState<string>('');
  const [isCourseSuggestionSelected, setIsCourseSuggestionSelected] = useState(false);
  const [yearLevel, setYearLevel] = useState('');
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const [gwa, setGwa] = useState('');
  const [gradingScale, setGradingScale] = useState<'point' | 'percentage'>('point');
  const [studentIdLrn, setStudentIdLrn] = useState('');
  const [unitsEnrolled, setUnitsEnrolled] = useState('');
  const [enrollmentType, setEnrollmentType] = useState('Regular');
  const [noFailingGradesDeclared, setNoFailingGradesDeclared] = useState(false);

  // Citizen verification status & Fast-Track autofill
  const [verificationStatus, setVerificationStatus] = useState<CitizenVerificationStatusType | null>(null);
  const [citizenVerificationData, setCitizenVerificationData] = useState<any>(null);
  const [isVerificationLoading, setIsVerificationLoading] = useState<boolean>(true);
  const [isNoticeDismissed, setIsNoticeDismissed] = useState<boolean>(false);

  const isVerifiedCitizen = isApprovedVerificationStatus(verificationStatus);

  const handlePhoneChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    const clean = digits.startsWith('63') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
    setPhoneDigits(clean.slice(0, 10));
  };

  const verifiedFullName = useMemo(() => {
    if (!citizenVerificationData) {
      return AuthService.getCurrentUser()?.user?.full_name || 'Verified Citizen';
    }
    const parts = [
      citizenVerificationData.first_name,
      citizenVerificationData.middle_name,
      citizenVerificationData.last_name,
      citizenVerificationData.suffix,
    ].filter(Boolean);
    if (parts.length > 0) {
      return parts.join(' ');
    }
    return AuthService.getCurrentUser()?.user?.full_name || 'Verified Citizen';
  }, [citizenVerificationData]);

  // Dynamic file upload state mapped by document key
  const [files, setFiles] = useState<Record<string, SelectedFileState>>({});
  const [docValidations, setDocValidations] = useState<Record<string, DocumentValidationState>>({});

  const [showFullGuideModal, setShowFullGuideModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlowConnection, setIsSlowConnection] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const clearFieldError = useCallback((key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);
  const [submitResult, setSubmitResult] = useState<SubmitApplicationResult | null>(null);
  const hasHydratedRef = useRef<boolean>(false);

  const { loadVerificationStatus, loadData, onRefresh } = useNewApplicantDraftHydration({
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
    isManualSchool,
    setIsManualSchool,
    courseProgram,
    setCourseProgram,
    isManualCourse,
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
    isLoading,
    submitResult,
    initialParamProgramId,
    isVerifiedCitizen,
  });

  const handlePickDocument = (doc: ScholarshipRequiredDocument) =>
    pickWizardDocument(doc, {
      programId,
      program,
      docValidations,
      setDocValidations,
      setFiles,
      clearFieldError,
      showDialog,
    });


  const requiredDocsList: ScholarshipRequiredDocument[] = useMemo(() => {
    if (program?.required_documents && program.required_documents.length > 0) {
      return program.required_documents;
    }
    const isTertiaryAcademic = program?.program_code === 'ACADEMIC-TER-001';

    return [
      {
        document_requirement_id: 1,
        document_code: 'ACADEMIC_RECORD',
        document_name: 'Academic Record / Transcript',
        description: isTertiaryAcademic
          ? "Official Transcript of Records (TOR), Certificate of Grades, or equivalent academic record used to verify the applicant's tertiary academic performance."
          : 'Official Grades, Form 137, Form 138, or Transcript of Records.',
        requirement_level: 'Required',
        instructions: isTertiaryAcademic
          ? 'Upload your latest official Transcript of Records (TOR) or Certificate of Grades.'
          : 'Upload your latest official academic record.',
      },
      {
        document_requirement_id: 2,
        document_code: 'ENROLLMENT_PROOF',
        document_name: 'Proof of Enrollment / Acceptance',
        description: isTertiaryAcademic
          ? 'Document confirming that the applicant is currently enrolled, registered, or accepted in a college or university.'
          : 'Certificate of Registration, Enrollment Assessment, or Admission Letter.',
        requirement_level: 'Required',
        instructions: isTertiaryAcademic
          ? 'Upload document confirming current college or university enrollment or acceptance.'
          : 'Upload proof of current enrollment or admission.',
      },
    ];
  }, [program]);

  const missingDocs = requiredDocsList.filter((doc) => {
    const key = doc.program_document_id
      ? `doc_${doc.program_document_id}`
      : `doc_${doc.document_requirement_id}`;
    return !files[key];
  });

  const selectedPartnerSchool = useMemo(() => {
    if (selectedPartnerSchoolId === null) return null;
    return partnerSchools.find((s) => s.institution_id === selectedPartnerSchoolId) || null;
  }, [selectedPartnerSchoolId, partnerSchools]);

  const educationCategory = useMemo(() => resolveEducationLevelCategory(program), [program]);
  const isSeniorHighProgram = useMemo(() => {
    if (educationCategory === 'SENIOR_HIGH') return true;
    const progCode = (program?.program_code || '').toUpperCase();
    const progName = (program?.program_name || '').toUpperCase();
    return progCode.includes('SHS') || progName.includes('SENIOR HIGH');
  }, [educationCategory, program]);

  const modalFilteredPartnerSchools = useMemo(() => {
    const q = schoolSearchQuery.trim().toLowerCase();
    if (!q) return partnerSchools;
    return partnerSchools.filter(
      (s) =>
        s.institution_name.toLowerCase().includes(q) ||
        s.institution_code.toLowerCase().includes(q)
    );
  }, [schoolSearchQuery, partnerSchools]);

  const availableProgramCourses = useMemo(() => {
    if (isSeniorHighProgram) {
      return COMMON_COURSE_SUGGESTIONS.filter((c) => c.category === 'Senior High School');
    }
    return COMMON_COURSE_SUGGESTIONS.filter((c) => c.category !== 'Senior High School');
  }, [isSeniorHighProgram]);

  const modalFilteredCourses = useMemo(() => {
    const q = courseSearchQuery.trim().toLowerCase();
    if (!q) return availableProgramCourses;
    return availableProgramCourses.filter((course) => {
      const nameMatch = course.name.toLowerCase().includes(q);
      const codeMatch = course.code ? course.code.toLowerCase().includes(q) : false;
      return nameMatch || codeMatch;
    });
  }, [courseSearchQuery, availableProgramCourses]);

  const availableYearLevels = useMemo(() => getAvailableYearLevels(program), [program]);

  const handleSelectCourse = (course: CourseSuggestion) => {
    const selectedText = course.code ? `${course.name} (${course.code})` : course.name;
    setCourseProgram(selectedText);
    setIsCourseSuggestionSelected(true);
    setIsManualCourse(false);
    setShowCourseModal(false);
  };

  const gwaValidation = useMemo(
    () => validateProgramGwa(gwa, gradingScale, program),
    [gwa, gradingScale, program]
  );

  const isStep1Valid =
    firstName.trim().length >= 2 &&
    lastName.trim().length >= 2 &&
    residentialAddress.trim().length > 0 &&
    (noMiddleName || middleName.trim().length !== 1);
  const isStep2Valid =
    studentIdLrn.trim().length > 0 &&
    institutionName.trim().length > 0 &&
    yearLevel.trim().length > 0 &&
    gwaValidation.isValid;
  const isStep3Valid = missingDocs.length === 0;

  const isFormValid = isStep1Valid && isStep2Valid && isStep3Valid && isDeclarationChecked;

  // Hardware Back Button (Android): close open modals/drawers first, then step back cleanly
  useEffect(() => {
    const onBackPress = () => {
      if (showSuffixModal) {
        setShowSuffixModal(false);
        return true;
      }
      if (showSchoolModal) {
        setShowSchoolModal(false);
        return true;
      }
      if (showCourseModal) {
        setShowCourseModal(false);
        return true;
      }
      if (showFullGuideModal) {
        setShowFullGuideModal(false);
        return true;
      }
      if (isYearDropdownOpen) {
        setIsYearDropdownOpen(false);
        return true;
      }
      if (currentStep > 1) {
        setCurrentStep((prev) => ((prev - 1) as 1 | 2 | 3));
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return true;
      }
      return false;
    };

    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [currentStep, showSuffixModal, showSchoolModal, showCourseModal, showFullGuideModal, isYearDropdownOpen]);

  const handleTopBackPress = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => ((prev - 1) as 1 | 2 | 3));
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else {
      safeGoBack(router, '/education/new-applicant');
    }
  };

  const handleGoToStep = (targetStep: 1 | 2 | 3 | 4) => {
    if (targetStep === 1) {
      setCurrentStep(1);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else if (targetStep === 2) {
      if (!isStep1Valid) {
        if (firstName.trim().length < 2) {
          showDialog({ title: 'First Name Required', message: 'Please enter your First Name before proceeding.', tone: 'warning' });
          return;
        }
        if (lastName.trim().length < 2) {
          showDialog({ title: 'Last Name Required', message: 'Please enter your Last Name before proceeding.', tone: 'warning' });
          return;
        }
        if (!noMiddleName && middleName.trim().length === 1) {
          showDialog({ title: 'Invalid Middle Name', message: 'Middle Name must be at least 2 characters long, or select "I have no middle name".', tone: 'warning' });
          return;
        }
        showDialog({ title: 'Missing Address', message: 'Please provide your current Residential Address before proceeding.', tone: 'warning' });
        return;
      }
      setCurrentStep(2);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else if (targetStep === 3) {
      if (!isStep1Valid) {
        if (firstName.trim().length < 2) {
          showDialog({ title: 'First Name Required', message: 'Please enter your First Name before proceeding.', tone: 'warning' });
        } else if (lastName.trim().length < 2) {
          showDialog({ title: 'Last Name Required', message: 'Please enter your Last Name before proceeding.', tone: 'warning' });
        } else if (!noMiddleName && middleName.trim().length === 1) {
          showDialog({ title: 'Invalid Middle Name', message: 'Middle Name must be at least 2 characters long, or select "I have no middle name".', tone: 'warning' });
        } else {
          showDialog({ title: 'Missing Address', message: 'Please provide your current Residential Address before proceeding.', tone: 'warning' });
        }
        setCurrentStep(1);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      if (!isStep2Valid) {
        const academicMsg =
          studentIdLrn.trim().length === 0
            ? 'Please enter your Student ID or LRN before proceeding to documents.'
            : gwaValidation.inlineError ||
              (gwaValidation.requirement && !gwa.trim()
                ? `Please enter your GWA / Latest Grade (${gwaValidation.requirement.helperText}).`
                : 'Please enter your school and year level before proceeding to documents.');
        showDialog({
          title: gwaValidation.inlineError
            ? 'Ineligible GWA'
            : studentIdLrn.trim().length === 0
              ? 'Student ID / LRN Required'
              : 'Missing Academic Info',
          message: academicMsg,
          tone: 'warning',
        });
        setCurrentStep(2);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      setCurrentStep(3);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else if (targetStep === 4) {
      if (!isStep1Valid) {
        setCurrentStep(1);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      if (!isStep2Valid) {
        const academicMsg =
          studentIdLrn.trim().length === 0
            ? 'Please enter your Student ID or LRN before proceeding.'
            : gwaValidation.inlineError ||
              (gwaValidation.requirement && !gwa.trim()
                ? `Please enter your GWA / Latest Grade (${gwaValidation.requirement.helperText}).`
                : 'Please enter your school and year level before proceeding.');
        showDialog({
          title: gwaValidation.inlineError
            ? 'Ineligible GWA'
            : studentIdLrn.trim().length === 0
              ? 'Student ID / LRN Required'
              : 'Missing Academic Info',
          message: academicMsg,
          tone: 'warning',
        });
        setCurrentStep(2);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      if (!isStep3Valid) {
        showDialog({
          title: 'Missing Documents',
          message: 'Please attach all required documents before proceeding to final verification.',
          tone: 'warning',
          primaryAction: { label: 'Got it' },
        });
        setCurrentStep(3);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
      setCurrentStep(4);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  const handleNextFromStep1 = () => {
    if (firstName.trim().length < 2) {
      showDialog({ title: 'First Name Required', message: 'Please enter your First Name (at least 2 characters).', tone: 'warning' });
      return;
    }
    if (lastName.trim().length < 2) {
      showDialog({ title: 'Last Name Required', message: 'Please enter your Last Name (at least 2 characters).', tone: 'warning' });
      return;
    }
    if (!noMiddleName && middleName.trim().length === 1) {
      showDialog({ title: 'Invalid Middle Name', message: 'Middle Name must be at least 2 characters long, or select "I have no middle name".', tone: 'warning' });
      return;
    }
    if (residentialAddress.trim().length === 0) {
      showDialog({ title: 'Missing Address', message: 'Please enter your current Residential Address before proceeding.', tone: 'warning' });
      return;
    }
    setCurrentStep(2);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleBackToStep1 = () => {
    setCurrentStep(1);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleNextFromStep2 = () => {
    if (studentIdLrn.trim().length === 0) {
      showDialog({
        title: 'Student ID / LRN Required',
        message: 'Please enter your Student ID or Learner Reference Number (LRN) before proceeding.',
        tone: 'warning',
      });
      return;
    }
    if (institutionName.trim().length === 0) {
      showDialog({ title: 'Missing Field', message: 'Please enter your current School or Institution Name.', tone: 'warning' });
      return;
    }
    if (yearLevel.trim().length === 0) {
      showDialog({ title: 'Missing Field', message: 'Please select or enter your current Grade or Year Level.', tone: 'warning' });
      return;
    }
    if (!gwaValidation.isValid) {
      showDialog({
        title: gwaValidation.inlineError ? 'GWA Eligibility Check' : 'GWA Required',
        message:
          gwaValidation.inlineError ||
          `Please enter your GWA / Latest Grade (${gwaValidation.requirement?.helperText || ''}).`,
        tone: 'warning',
      });
      return;
    }
    setCurrentStep(3);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleBackToStep2 = () => {
    setCurrentStep(2);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleNextFromStep3 = () => {
    if (!isStep3Valid) {
      showDialog({
        title: 'Missing Documents',
        message: `Please attach all required documents before proceeding (${missingDocs.length} remaining).`,
        tone: 'warning',
        primaryAction: { label: 'Got it' },
      });
      return;
    }
    setCurrentStep(4);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleBackToStep3 = () => {
    setCurrentStep(3);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const submitLockRef = useRef(false);

  const handleSubmitPress = () => {
    if (!isVerifiedCitizen) {
      showDialog({
        title: 'Verification Required',
        message: 'Verified resident status is required before applying for a scholarship.',
        tone: 'warning',
        secondaryAction: { label: 'Cancel' },
        primaryAction: {
          label: 'Verify Account',
          onPress: () => router.push('/(auth)/verify-citizen' as any),
        },
      });
      return;
    }

    if (!isStep1Valid) {
      if (firstName.trim().length < 2) {
        showDialog({ title: 'Incomplete Profile', message: 'Please enter your First Name in Step 1 before submitting.', tone: 'warning' });
      } else if (lastName.trim().length < 2) {
        showDialog({ title: 'Incomplete Profile', message: 'Please enter your Last Name in Step 1 before submitting.', tone: 'warning' });
      } else {
        showDialog({ title: 'Missing Address', message: 'Please enter your Residential Address in Step 1 before submitting.', tone: 'warning' });
      }
      setCurrentStep(1);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    if (!isStep2Valid) {
      showDialog({ title: 'Missing Field', message: 'Please enter your school and year level.', tone: 'warning' });
      setCurrentStep(2);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    if (missingDocs.length > 0) {
      showDialog({
        title: 'Incomplete Documents',
        message: `Please upload all required documents (${missingDocs.map((d) => d.document_name).join(', ')}) before submitting.`,
        tone: 'warning',
        primaryAction: { label: 'Got it' },
      });
      return;
    }

    const checkProgramId =
      selectedProgramId ||
      program?.program_id ||
      (program as any)?.id ||
      initialParamProgramId ||
      applicationDraft?.program_id;

    if (!checkProgramId || isNaN(Number(checkProgramId)) || Number(checkProgramId) <= 0) {
      showDialog({ title: 'Missing Program', message: 'No valid scholarship program was detected. Please select a program to continue.', tone: 'warning' });
      return;
    }

    const hasMismatch = Object.values(docValidations).some(
      (v) => v?.status === 'validated' && v?.result === 'MISMATCH'
    );
    if (hasMismatch) {
      showDialog({
        title: 'Document Type Advisory',
        message: 'One or more uploaded documents appear to differ from what is expected. You can still submit your application, but manual review may delay or return it if the documents are incorrect.\n\nDo you want to proceed?',
        tone: 'warning',
        secondaryAction: { label: 'Review Files' },
        primaryAction: {
          label: 'Proceed',
          onPress: () => {
            setSubmitError(null);
            setFieldErrors({});
            void handleConfirmSubmit();
          },
        },
      });
      return;
    }

    setSubmitError(null);
    setFieldErrors({});
    void handleConfirmSubmit();
  };

  const handleConfirmSubmit = () =>
    submitWizardApplication({
      isVerifiedCitizen,
      router,
      submitLockRef,
      program,
      selectedProgramId,
      params,
      applicationDraft,
      programId,
      institutionName,
      selectedPartnerSchoolId,
      courseProgram,
      yearLevel,
      studentIdLrn,
      gwa,
      gradingScale,
      unitsEnrolled,
      enrollmentType,
      noFailingGradesDeclared,
      isDeclarationChecked,
      residentialAddress,
      citizenVerificationData,
      firstName,
      middleName,
      lastName,
      suffix,
      email,
      phoneDigits,
      requiredDocsList,
      files,
      loadVerificationStatus,
      setIsSubmitting,
      setIsSlowConnection,
      setUploadProgress,
      setSubmitError,
      setFieldErrors,
      setSubmitResult,
      showDialog,
    });


  return {
    scrollViewRef,
    currentStep,
    setCurrentStep,
    isLoading,
    setIsLoading,
    refreshing,
    fetchError,
    program,
    selectedPartnerSchool,
    email,
    setEmail,
    phoneDigits,
    handlePhoneChange,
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
    showSuffixModal,
    setShowSuffixModal,
    residentialAddress,
    setResidentialAddress,
    institutionName,
    setInstitutionName,
    isManualSchool,
    setIsManualSchool,
    showSchoolModal,
    setShowSchoolModal,
    schoolSearchQuery,
    setSchoolSearchQuery,
    partnerSchools,
    availableProgramCourses,
    modalFilteredPartnerSchools,
    selectedPartnerSchoolId,
    setSelectedPartnerSchoolId,
    courseProgram,
    setCourseProgram,
    isManualCourse,
    setIsManualCourse,
    showCourseModal,
    setShowCourseModal,
    courseSearchQuery,
    setCourseSearchQuery,
    modalFilteredCourses,
    handleSelectCourse,
    isCourseSuggestionSelected,
    isSeniorHighProgram,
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
    availableYearLevels,
    isYearDropdownOpen,
    setIsYearDropdownOpen,
    requiredDocsList,
    files,
    docValidations,
    handlePickDocument,
    isVerifiedCitizen,
    verificationStatus,
    citizenVerificationData,
    isVerificationLoading,
    isNoticeDismissed,
    setIsNoticeDismissed,
    verifiedFullName,
    gwaValidation,
    isStep2Valid,
    isStep3Valid,
    isDeclarationChecked,
    setIsDeclarationChecked,
    isFormValid,
    isSubmitting,
    isSlowConnection,
    uploadProgress,
    submitError,
    fieldErrors,
    clearFieldError,
    submitResult,
    showFullGuideModal,
    setShowFullGuideModal,
    handleTopBackPress,
    handleGoToStep,
    handleNextFromStep1,
    handleBackToStep1,
    handleNextFromStep2,
    handleBackToStep2,
    handleNextFromStep3,
    handleBackToStep3,
    handleSubmitPress,
    handleConfirmSubmit,
    loadData,
    onRefresh,
    dialogProps,
  };
}


