import React from 'react';
import { Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { AppDialogConfig } from '@/src/components/ui/AppDialog';
import { useRouter } from 'expo-router';
import { AuthService } from '@/src/services/auth-service';
import { FormDraftService } from '@/src/services/form-draft-service';
import { isApiValidationError } from '@/src/services/api-client';
import {
  ScholarshipProgram,
  ScholarshipRequiredDocument,
  submitNewScholarshipApplication,
  SubmitApplicationResult,
} from '../api/ScholarshipProgramApi';
import { SelectedFileState } from './Step5DocumentUploads';
import { parseCandidateId } from './newApplicantWizardHelpers';

export interface SubmitWizardContext {
  isVerifiedCitizen: boolean;
  router: ReturnType<typeof useRouter>;
  submitLockRef: React.MutableRefObject<boolean>;
  program: ScholarshipProgram | null;
  selectedProgramId: number | null;
  params: any;
  applicationDraft: any;
  programId: number | null;
  institutionName: string;
  selectedPartnerSchoolId: number | null;
  courseProgram: string;
  yearLevel: string;
  studentIdLrn?: string;
  gwa?: string;
  gradingScale?: 'point' | 'percentage';
  unitsEnrolled?: string;
  enrollmentType?: string;
  noFailingGradesDeclared?: boolean;
  isDeclarationChecked?: boolean;
  residentialAddress: string;
  citizenVerificationData: any;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  email: string;
  phoneDigits: string;
  requiredDocsList: ScholarshipRequiredDocument[];
  files: Record<string, SelectedFileState>;
  loadVerificationStatus: () => Promise<{ isVerified: boolean; address?: string }>;
  setIsSubmitting: (v: boolean) => void;
  setIsSlowConnection: (v: boolean) => void;
  setUploadProgress?: (v: number | null) => void;
  setSubmitError: (v: string | null) => void;
  setFieldErrors: (v: Record<string, string[]>) => void;
  setSubmitResult: (v: SubmitApplicationResult | null) => void;
  showDialog?: (config: AppDialogConfig) => void;
}

export async function submitWizardApplication(ctx: SubmitWizardContext): Promise<void> {
  const {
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
  } = ctx;
    if (!isVerifiedCitizen) {
      if (showDialog) {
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
      } else {
        Alert.alert(
          'Verification Required',
          'Verified resident status is required before applying for a scholarship.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Verify Account',
              onPress: () => router.push('/(auth)/verify-citizen' as any),
            },
          ]
        );
      }
      return;
    }

    if (submitLockRef.current) return;
    submitLockRef.current = true;
    const selectedProgram = program;
    const resolvedProgramId =
      selectedProgramId ||
      selectedProgram?.program_id ||
      (selectedProgram as any)?.id ||
      parseCandidateId(params?.programId) ||
      parseCandidateId(params?.program_id) ||
      parseCandidateId(params?.id) ||
      parseCandidateId(params?.selectedProgramId) ||
      parseCandidateId(params?.program?.program_id) ||
      parseCandidateId(params?.program?.id) ||
      parseCandidateId(params?.program) ||
      applicationDraft?.program_id ||
      programId;

    if (!resolvedProgramId || isNaN(Number(resolvedProgramId)) || Number(resolvedProgramId) <= 0) {
      submitLockRef.current = false;
      setSubmitError('Invalid or missing scholarship program ID.');
      return;
    }

    try {
      const netState = await NetInfo.fetch();
      if (netState.isConnected === false) {
        submitLockRef.current = false;
        setSubmitError(
          'No internet connection. Your draft and documents are saved — please try again when signal returns.'
        );
        return;
      }
    } catch {
      // Proceed cleanly if NetInfo fails unexpectedly
    }

    let slowTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      setIsSubmitting(true);
      setIsSlowConnection(false);
      setUploadProgress?.(0);
      setSubmitError(null);
      setFieldErrors({});
      slowTimer = setTimeout(() => {
        setIsSlowConnection(true);
      }, 8000);

      const formData = new FormData();
      formData.append('program_id', String(resolvedProgramId));
      formData.append('institution_name', institutionName.trim());
      if (selectedPartnerSchoolId !== null) {
        formData.append('institution_id', String(selectedPartnerSchoolId));
        formData.append('partner_school_id', String(selectedPartnerSchoolId));
      }
      if (courseProgram.trim()) formData.append('course_program', courseProgram.trim());
      if (yearLevel.trim()) formData.append('year_level', yearLevel.trim());
      if (studentIdLrn && studentIdLrn.trim()) formData.append('student_id_lrn', studentIdLrn.trim());
      if (gwa && gwa.trim()) formData.append('gwa', gwa.trim());
      if (gradingScale) formData.append('grading_scale', gradingScale);
      if (unitsEnrolled && unitsEnrolled.trim()) formData.append('units_enrolled', unitsEnrolled.trim());
      if (enrollmentType && enrollmentType.trim()) formData.append('enrollment_type', enrollmentType.trim());
      if (noFailingGradesDeclared !== undefined) {
        formData.append('no_failing_grades_declared', noFailingGradesDeclared ? '1' : '0');
      }
      formData.append('declaration_accepted', isDeclarationChecked ? '1' : '0');
      formData.append('residential_address', residentialAddress.trim());

      // Fast-Track Verified Citizen Snapshot
      if (isVerifiedCitizen) {
        formData.append('is_citizen_verified', '1');
        if (citizenVerificationData?.citizen_id_number) {
          formData.append('citizen_id_number', String(citizenVerificationData.citizen_id_number).trim());
        }
        formData.append('verified_address_snapshot', residentialAddress.trim());
      } else {
        formData.append('is_citizen_verified', '0');
      }

      // Exact applicant personal name and contact payload
      const fullComputedName = [firstName.trim(), middleName.trim(), lastName.trim(), suffix.trim()].filter(Boolean).join(' ');
      formData.append('first_name', firstName.trim());
      if (middleName.trim()) formData.append('middle_name', middleName.trim());
      formData.append('last_name', lastName.trim());
      if (suffix.trim()) formData.append('suffix', suffix.trim());
      formData.append('full_name', fullComputedName);
      if (email.trim()) formData.append('email', email.trim());
      const normalizedPhone = phoneDigits.trim() ? `+63${phoneDigits.trim()}` : '';
      if (normalizedPhone) formData.append('mobile_number', normalizedPhone);

      // Append uploaded documents
      requiredDocsList.forEach((doc) => {
        const key = doc.program_document_id
          ? `doc_${doc.program_document_id}`
          : `doc_${doc.document_requirement_id}`;
        const fileState = files[key];

        if (fileState) {
          const fileUri = fileState.uri || fileState.asset?.uri;
          const mimeType = fileState.mimeType || fileState.asset?.mimeType || 'application/pdf';
          const isPng = mimeType.toLowerCase().includes('png');
          const isPdf = mimeType.toLowerCase().includes('pdf');
          const fallbackExt = isPdf ? 'pdf' : (isPng ? 'png' : 'jpg');
          const rawName = fileState.name || fileState.asset?.name;
          const safeName = rawName && rawName.includes('.')
            ? rawName
            : `doc_${Date.now()}.${fallbackExt}`;

          formData.append(key, {
            uri: fileUri,
            name: safeName,
            type: mimeType,
          } as any);
        }
      });

      const result = await submitNewScholarshipApplication(formData, resolvedProgramId, {
        onUploadProgress: (pct) => {
          setUploadProgress?.(pct);
        },
      });

      // Clear draft on successful submission
      const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
      if (activeUserId && resolvedProgramId) {
        await FormDraftService.clearDraft('new_applicant', activeUserId, Number(resolvedProgramId)).catch(() => {});
      }

      setSubmitResult(result);
    } catch (err: any) {
      console.error('[NewApplicantApplicationScreen] Submission error:', err);
      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        setSubmitError(`Please check the highlighted fields: ${topErrors}`);
      } else {
        const errMsg = err?.message || 'Failed to submit scholarship application.';
        if (
          err?.statusCode === 403 ||
          err?.code === 'CITIZEN_NOT_VERIFIED' ||
          errMsg.includes('CITIZEN_NOT_VERIFIED') ||
          errMsg.includes('Verified resident status is required')
        ) {
          loadVerificationStatus();
          setSubmitError('Verified resident status is required before applying for a scholarship.');
          if (showDialog) {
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
          } else {
            Alert.alert(
              'Verification Required',
              'Verified resident status is required before applying for a scholarship.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Verify Account',
                  onPress: () => router.push('/(auth)/verify-citizen' as any),
                },
              ]
            );
          }
        } else if (
          errMsg.includes('ACTIVE_APPLICATION_EXISTS') ||
          errMsg.includes('already have an active application') ||
          errMsg.includes('Citizens may only have one active application')
        ) {
          if (showDialog) {
            showDialog({
              title: 'Active Application Exists',
              message: 'You already have an active scholarship application. Citizens may only have one active application at a time.',
              tone: 'info',
              primaryAction: {
                label: 'Go to Dashboard',
                onPress: () => router.replace('/education/dashboard' as any),
              },
            });
          } else {
            Alert.alert(
              'Active Application Exists',
              'You already have an active scholarship application. Citizens may only have one active application at a time.',
              [
                {
                  text: 'Go to Dashboard',
                  onPress: () => router.replace('/education/dashboard' as any),
                },
              ]
            );
          }
        } else {
          const lowerErr = errMsg.toLowerCase();
          const isTimeoutOrNetwork =
            err?.name === 'AbortError' ||
            lowerErr.includes('timeout') ||
            lowerErr.includes('timed out') ||
            lowerErr.includes('aborted') ||
            lowerErr.includes('network') ||
            lowerErr.includes('failed to fetch');

          setSubmitError(
            isTimeoutOrNetwork
              ? 'Upload timed out or connection dropped. Your attached files are still saved—tap Submit Application to retry.'
              : errMsg
          );
        }
      }
    } finally {
      if (slowTimer) {
        clearTimeout(slowTimer);
      }
      submitLockRef.current = false;
      setIsSubmitting(false);
      setIsSlowConnection(false);
      setUploadProgress?.(null);
    }
}
