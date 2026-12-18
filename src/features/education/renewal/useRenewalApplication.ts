import * as DocumentPicker from 'expo-document-picker';
import { validateFileSize } from '@/src/utils/fileValidation';
import {
  compressImageIfNeeded,
  isImageFile,
  validateDocumentClarity,
  ClarityResult,
} from '@/src/utils/imageCompression';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/context/ThemeContext';
import { isApiValidationError } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import { FormDraftService } from '@/src/services/form-draft-service';
import {
  CitizenRenewalOverview,
  fetchCitizenRenewalOverview,
  submitCitizenRenewal,
  validateCitizenRenewalDocument,
} from './api/renewalApi';

export interface SelectedFileState {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
}

type DocumentValidationStatus = 'idle' | 'checking' | 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE' | 'error';

interface DocumentValidationState {
  status: DocumentValidationStatus;
  result?: 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE';
  detectedCode?: string | null;
  expectedCode?: string;
  message?: string;
  clarity?: ClarityResult;
}

export function getRequirementDisplayName(doc: { code: string; name?: string }): string {
  if (doc.name && doc.name !== doc.code) return doc.name;
  switch (doc.code.toUpperCase()) {
    case 'ENROLLMENT_PROOF':
    case 'COR':
      return 'Proof of Enrollment';
    case 'ACADEMIC_RECORD':
    case 'COG':
      return 'Academic Record';
    case 'SOA':
      return 'Statement of Account';
    case 'APPEAL_FORM':
      return 'Appeal / Justification Form';
    case 'LOA_DOCUMENT':
      return 'Leave of Absence (LOA) Clearance';
    default:
      return doc.name || doc.code;
  }
}

export function getRequirementDescription(doc: { code: string; description?: string }): string {
  if (doc.description) return doc.description;
  switch (doc.code.toUpperCase()) {
    case 'ENROLLMENT_PROOF':
    case 'COR':
      return 'Official Certificate of Registration (COR), Registration Form, or official enrollment document for the upcoming academic period.';
    case 'ACADEMIC_RECORD':
    case 'COG':
      return 'Official Certificate of Grades, Transcript of Records, or Form 137/138 confirming maintaining general weighted average.';
    case 'SOA':
      return 'Assessment slip or breakdown of tuition/school fees (optional for municipal scholars; not mandatory).';
    case 'APPEAL_FORM':
      return 'Formal written appeal letter or academic retention appeal document.';
    case 'LOA_DOCUMENT':
      return 'Approved Leave of Absence clearance or official resumption permit.';
    default:
      return 'Official documentation supporting your scholarship renewal.';
  }
}

export function getRequirementLevel(doc: { code: string; requirement_level?: string }): 'Required' | 'Conditional' | 'Optional' {
  if (doc.requirement_level) {
    const level = doc.requirement_level.trim().toLowerCase();
    if (level === 'required') return 'Required';
    if (level === 'conditional') return 'Conditional';
    if (level === 'optional') return 'Optional';
  }
  const code = doc.code.toUpperCase();
  if (code === 'SOA') return 'Optional';
  if (code === 'APPEAL_FORM' || code === 'LOA_DOCUMENT') return 'Conditional';
  return 'Required';
}

export function useRenewalApplication() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [overview, setOverview] = useState<CitizenRenewalOverview | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [files, setFiles] = useState<{
    cor: SelectedFileState | null;
    cog: SelectedFileState | null;
    soa: SelectedFileState | null;
  }>({
    cor: null,
    cog: null,
    soa: null,
  });

  const [docValidations, setDocValidations] = useState<{
    cor: DocumentValidationState;
    cog: DocumentValidationState;
    soa: DocumentValidationState;
  }>({
    cor: { status: 'idle' },
    cog: { status: 'idle' },
    soa: { status: 'idle' },
  });

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const hasHydratedRef = useRef<boolean>(false);
  const submitLockRef = useRef<boolean>(false);

  const restoreRenewalDraft = useCallback(async (data: CitizenRenewalOverview) => {
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    const renewalPeriodId = data.renewal_period?.renewal_period_id || 'current';
    if (!activeUserId || data.state !== 'RENEWAL_AVAILABLE' || hasHydratedRef.current) {
      hasHydratedRef.current = true;
      return;
    }

    try {
      const draft = await FormDraftService.loadDraft<{
        files: {
          cor: SelectedFileState | null;
          cog: SelectedFileState | null;
          soa: SelectedFileState | null;
        };
        docValidations: {
          cor: DocumentValidationState;
          cog: DocumentValidationState;
          soa: DocumentValidationState;
        };
      }>('renewal', activeUserId, renewalPeriodId);

      if (!draft?.files) return;

      const restoredFiles: {
        cor: SelectedFileState | null;
        cog: SelectedFileState | null;
        soa: SelectedFileState | null;
      } = { cor: null, cog: null, soa: null };
      const restoredValidations: {
        cor: DocumentValidationState;
        cog: DocumentValidationState;
        soa: DocumentValidationState;
      } = {
        cor: { status: 'idle' },
        cog: { status: 'idle' },
        soa: { status: 'idle' },
      };

      for (const docType of ['cor', 'cog', 'soa'] as const) {
        const f = draft.files[docType];
        if (!f?.uri) continue;
        const exists = await FormDraftService.verifyFileExists(f.uri);
        if (!exists) continue;
        restoredFiles[docType] = f;
        if (draft.docValidations?.[docType]) {
          restoredValidations[docType] = draft.docValidations[docType];
        }
      }
      setFiles(restoredFiles);
      setDocValidations(restoredValidations);
    } catch (draftErr) {
      console.warn('[RenewalApplicationScreen] Draft restoration error:', draftErr);
    } finally {
      hasHydratedRef.current = true;
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      setFetchError(null);
      const data = await fetchCitizenRenewalOverview();
      setOverview(data);
      await restoreRenewalDraft(data);
    } catch (err: any) {
      console.error('[RenewalApplicationScreen] loadData error:', err);
      setFetchError(sanitizeErrorMessage(err?.message, 'Unable to load renewal requirements.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [restoreRenewalDraft]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  // Auto-save draft on file selection changes
  useEffect(() => {
    if (!hasHydratedRef.current || !overview || overview.state !== 'RENEWAL_AVAILABLE') {
      return;
    }
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    const renewalPeriodId = overview.renewal_period?.renewal_period_id || 'current';
    if (!activeUserId) return;

    const hasAnyFile = files.cor !== null || files.cog !== null || files.soa !== null;
    if (hasAnyFile) {
      FormDraftService.saveDraft('renewal', activeUserId, renewalPeriodId, {
        files,
        docValidations,
      }).catch((saveErr) => {
        console.warn('[RenewalApplicationScreen] Failed to save draft:', saveErr);
      });
    }
  }, [files, docValidations, overview]);

  const handlePickDocument = async (docType: 'cor' | 'cog' | 'soa') => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];

      // Validate file size (<= 10MB)
      const sizeValidation = validateFileSize(asset, 10, docType.toUpperCase());
      if (!sizeValidation.valid) {
        Alert.alert('File Too Large', sizeValidation.errorMessage || 'The selected file exceeds the 10MB limit.');
        return;
      }

      // Auto-compress image (downscale to max 1600px width, 0.75 quality) & assess document clarity
      let processedAsset = asset;
      let clarityResult: ClarityResult | undefined;

      if (isImageFile(asset)) {
        const compressed = await compressImageIfNeeded(asset);
        processedAsset = {
          ...asset,
          uri: compressed.uri,
          name: compressed.name,
          size: compressed.size,
          mimeType: compressed.mimeType,
        };

        // Assess document clarity via edge-contrast & entropy gradient variance
        clarityResult = await validateDocumentClarity(processedAsset.uri);
        if (clarityResult.isBlurry) {
          Alert.alert(
            'Document May Be Blurry',
            `${clarityResult.recommendation}\n\nClarity Score: ${clarityResult.score}% (${clarityResult.rating}). Clear documents ensure faster automatic verification.`,
            [{ text: 'Proceed Anyway', style: 'default' }]
          );
        }
      }

      const selectedFile: SelectedFileState = {
        name: processedAsset.name,
        size: processedAsset.size,
        uri: processedAsset.uri,
        mimeType: processedAsset.mimeType || undefined,
      };

      setFiles((prev) => ({
        ...prev,
        [docType]: selectedFile,
      }));

      // Trigger OCR Pre-Validation
      runDocumentPreValidation(docType, processedAsset, clarityResult);
    } catch (err: any) {
      console.error('[RenewalApplicationScreen] File pick error:', err);
      Alert.alert('File Selection Failed', sanitizeErrorMessage(err?.message, 'Could not select the specified file.'));
    }
  };

  const runDocumentPreValidation = async (
    docType: 'cor' | 'cog' | 'soa',
    asset: DocumentPicker.DocumentPickerAsset,
    clarity?: ClarityResult
  ) => {
    const expectedCodeMap: Record<string, string> = {
      cor: 'COR',
      cog: 'COG',
      soa: 'SOA',
    };
    const expectedCode = expectedCodeMap[docType];

    setDocValidations((prev) => ({
      ...prev,
      [docType]: {
        status: 'checking',
        expectedCode,
        clarity,
      },
    }));

    try {
      const validationResponse = await validateCitizenRenewalDocument(asset, expectedCode);

      if (validationResponse && validationResponse.result) {
        setDocValidations((prev) => ({
          ...prev,
          [docType]: {
            status: validationResponse.result,
            result: validationResponse.result,
            detectedCode: validationResponse.detected_document_code,
            expectedCode: validationResponse.expected_document_code,
            message: validationResponse.message,
            clarity,
          },
        }));
      } else {
        setDocValidations((prev) => ({
          ...prev,
          [docType]: {
            status: 'INCONCLUSIVE',
            result: 'INCONCLUSIVE',
            expectedCode,
            clarity,
          },
        }));
      }
    } catch (ocrErr: any) {
      console.warn(`[RenewalApplicationScreen] OCR validation non-blocking warning for ${docType}:`, ocrErr);
      setDocValidations((prev) => ({
        ...prev,
        [docType]: {
          status: 'error',
          expectedCode,
          message: ocrErr?.message || 'Automatic document check unavailable.',
          clarity,
        },
      }));
    }
  };

  const isFormComplete = Boolean(files.cor && files.cog);

  const handleSubmitPress = () => {
    if (!isFormComplete) {
      Alert.alert('Missing Documents', 'Please select both your Proof of Enrollment (COR) and Academic Record (COG) before applying.');
      return;
    }

    const hasMismatch = docValidations.cor.status === 'MISMATCH' || docValidations.cog.status === 'MISMATCH';
    if (hasMismatch) {
      Alert.alert(
        'Document Type Advisory',
        'One or more uploaded documents appear to differ from what is expected. You can still submit your renewal, but your application may be delayed or returned if the documents are incorrect.\n\nDo you want to proceed?',
        [
          { text: 'Review Files', style: 'cancel' },
          { text: 'Proceed', onPress: () => setShowConfirmModal(true) },
        ]
      );
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setShowConfirmModal(false);
    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();

      if (files.cor) {
        formData.append('cor', {
          uri: files.cor.uri,
          name: files.cor.name,
          type: files.cor.mimeType || 'application/pdf',
        } as any);
        formData.append('enrollment_proof', {
          uri: files.cor.uri,
          name: files.cor.name,
          type: files.cor.mimeType || 'application/pdf',
        } as any);
      }

      if (files.cog) {
        formData.append('cog', {
          uri: files.cog.uri,
          name: files.cog.name,
          type: files.cog.mimeType || 'application/pdf',
        } as any);
        formData.append('academic_record', {
          uri: files.cog.uri,
          name: files.cog.name,
          type: files.cog.mimeType || 'application/pdf',
        } as any);
      }

      if (files.soa) {
        formData.append('soa', {
          uri: files.soa.uri,
          name: files.soa.name,
          type: files.soa.mimeType || 'application/pdf',
        } as any);
      }

      await submitCitizenRenewal(formData);

      // Clear draft upon successful submission
      const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
      const renewalPeriodId = overview?.renewal_period?.renewal_period_id || 'current';
      if (activeUserId) {
        await FormDraftService.clearDraft('renewal', activeUserId, renewalPeriodId).catch(() => {});
      }

      setSubmitSuccess(true);
    } catch (err: any) {
      console.error('[RenewalApplicationScreen] submit error:', err);
      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        setSubmitError(`Please check the highlighted fields: ${topErrors}`);
      } else {
        setSubmitError(sanitizeErrorMessage(err?.message, 'Failed to submit scholarship renewal. Please check your network and try again.'));
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    const kb = bytes / 1024;
    return `${kb.toFixed(0)} KB`;
  };

  const canApply = overview?.state === 'RENEWAL_AVAILABLE';

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/education/renewal' as any);
    }
  };

  const getStatusConfig = () => {
    const renewalStatus = overview?.renewal?.renewal_status;
    const citizenActionRequired = overview?.renewal?.citizen_action_required;

    if (overview?.state === 'RENEWAL_EXISTS') {
      switch (renewalStatus) {
        case 'Completed':
          return {
            icon: 'checkmark.circle.fill',
            color: '#16A34A',
            bgLight: '#F0FDF4',
            bgDark: '#052E16',
            borderLight: '#BBF7D0',
            borderDark: '#166534',
            title: 'Renewal Completed',
            description: 'Your scholarship renewal application has been completed. No further submission is required.',
          };
        case 'For Certificate':
        case 'Recommended for Continuation':
          return {
            icon: 'doc.badge.arrow.up.fill',
            color: '#16A34A',
            bgLight: '#F0FDF4',
            bgDark: '#052E16',
            borderLight: '#BBF7D0',
            borderDark: '#166534',
            title: 'Approved — For Certificate',
            description: 'Your renewal has been approved by the coordinator and is awaiting official certificate issuance.',
          };
        case 'For Compliance':
        case 'Returned':
          return {
            icon: 'exclamationmark.triangle.fill',
            color: '#D97706',
            bgLight: '#FFFBEB',
            bgDark: '#451A03',
            borderLight: '#FDE68A',
            borderDark: '#B45309',
            title: 'Action Required',
            description: citizenActionRequired
              ? 'Document corrections or replacements have been requested for your renewal. Please resolve this through Renewal Compliance.'
              : 'Document corrections may be requested for your renewal. Please check Renewal Compliance.',
          };
        case 'Under Review':
        case 'For Evaluation':
          return {
            icon: 'clock.fill',
            color: '#0284C7',
            bgLight: '#F0F9FF',
            bgDark: '#082F49',
            borderLight: '#BAE6FD',
            borderDark: '#0369A1',
            title: 'Under Review',
            description: 'Your renewal application and academic records are undergoing evaluation by the scholarship committee.',
          };
        case 'Submitted':
        default:
          if (citizenActionRequired) {
            return {
              icon: 'exclamationmark.triangle.fill',
              color: '#D97706',
              bgLight: '#FFFBEB',
              bgDark: '#451A03',
              borderLight: '#FDE68A',
              borderDark: '#B45309',
              title: 'Action Required',
              description: 'Document corrections or replacements have been requested for your renewal. Please resolve this through Renewal Compliance.',
            };
          }
          return {
            icon: 'checkmark.seal.fill',
            color: '#0284C7',
            bgLight: '#F0F9FF',
            bgDark: '#082F49',
            borderLight: '#BAE6FD',
            borderDark: '#0369A1',
            title: 'Application Submitted',
            description: 'Your renewal application has been submitted and is currently queued for coordinator verification.',
          };
      }
    }

    if (overview?.state === 'GRANT_IN_PROGRESS') {
      return {
        icon: 'clock.badge.checkmark.fill',
        color: '#0284C7',
        bgLight: '#F0F9FF',
        bgDark: '#082F49',
        borderLight: '#BAE6FD',
        borderDark: '#0369A1',
        title: 'Grant Disbursement In Progress',
        description: overview?.ineligibility_reason || 'Your scholarship grant for the current academic period is currently being processed for disbursement. Scholarship renewal for the next cycle will open once disbursement is completed.',
      };
    }

    if (overview?.state === 'RENEWAL_AVAILABLE') {
      return {
        icon: 'pencil.circle.fill',
        color: '#15803D',
        bgLight: '#F0FDF4',
        bgDark: '#052E16',
        borderLight: '#BBF7D0',
        borderDark: '#166534',
        title: 'Renewal Application Open',
        description: 'The renewal intake window is active. Please upload your required enrollment and academic records to submit for review.',
      };
    }

    if (overview?.state === 'RENEWAL_NOT_OPEN') {
      return {
        icon: 'clock.fill',
        color: '#D97706',
        bgLight: '#FFFBEB',
        bgDark: '#451A03',
        borderLight: '#FDE68A',
        borderDark: '#B45309',
        title: 'Renewal Period Closed',
        description: 'The official scholarship renewal period is not currently open. Please monitor announcements from the Education Department.',
      };
    }

    if (overview?.state === 'SCHOLAR_INACTIVE') {
      return {
        icon: 'xmark.circle.fill',
        color: '#DC2626',
        bgLight: '#FEF2F2',
        bgDark: '#450A0A',
        borderLight: '#FCA5A5',
        borderDark: '#991B1B',
        title: 'Scholar Account Inactive',
        description: 'Your scholar account is currently marked as inactive. Renewal submissions are restricted.',
      };
    }

    return {
      icon: 'info.circle.fill',
      color: '#2563EB',
      bgLight: '#EFF6FF',
      bgDark: '#0F243A',
      borderLight: '#BFDBFE',
      borderDark: '#1E40AF',
      title: 'Municipal Scholars Only',
      description: 'Scholarship renewal is available exclusively for active municipal scholars.',
    };
  };

  const getHeaderBadgeText = () => {
    if (overview?.renewal?.renewal_status) {
      return overview.renewal.renewal_status;
    }
    if (overview?.state === 'GRANT_IN_PROGRESS') {
      return 'Grant In Progress';
    }
    if (overview?.state === 'RENEWAL_AVAILABLE') {
      return 'Open for Application';
    }
    if (overview?.state === 'RENEWAL_NOT_OPEN') {
      return 'Window Closed';
    }
    if (overview?.state === 'SCHOLAR_INACTIVE') {
      return 'Scholar Inactive';
    }
    return overview?.scholar?.scholar_status || 'Scholarship';
  };

  const currentPeriod = overview?.current_academic_period || overview?.renewal_period;
  const periodText = currentPeriod
    ? `${currentPeriod.academic_year} • ${currentPeriod.term}`
    : 'Current Academic Period';
  const statusConfig = getStatusConfig();


  return {
    router,
    isDarkMode,
    insets,
    loading,
    setLoading,
    refreshing,
    overview,
    fetchError,
    files,
    docValidations,
    showConfirmModal,
    setShowConfirmModal,
    submitting,
    submitError,
    fieldErrors,
    submitSuccess,
    loadData,
    onRefresh,
    handlePickDocument,
    isFormComplete,
    handleSubmitPress,
    handleConfirmSubmit,
    formatFileSize,
    canApply,
    handleGoBack,
    getHeaderBadgeText,
    currentPeriod,
    periodText,
    statusConfig,
  };
}
