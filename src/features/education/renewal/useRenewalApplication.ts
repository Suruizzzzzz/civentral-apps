import type * as DocumentPicker from 'expo-document-picker';
import { useDocumentPickAndValidate } from '../shared/useDocumentPickAndValidate';
import { ClarityResult } from '@/src/utils/imageCompression';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { safeGoBack } from '@/src/utils';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDialog } from '@/src/components/ui/AppDialog';
import { useTheme } from '@/src/context/ThemeContext';
import { isApiValidationError } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import { FormDraftService } from '@/src/services/form-draft-service';
import { useScholarshipStore } from '@/src/store';
import { refreshActionNeededBadgeCount } from '@/src/utils/trackerBadge';
import {
  CitizenRenewalOverview,
  fetchCitizenRenewalOverview,
  RENEWAL_WITHDRAWABLE_STATUSES,
  submitCitizenRenewal,
  validateCitizenRenewalDocument,
  withdrawCitizenRenewal,
} from './api/renewalApi';

export interface SelectedFileState {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
  documentCode?: string;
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

export interface UseRenewalApplicationOptions {
  externalOverview?: CitizenRenewalOverview | null;
  sheetVisible?: boolean;
  onSubmitted?: () => void;
}

export function useRenewalApplication(options?: UseRenewalApplicationOptions) {
  const hasExternalOverview = options?.externalOverview !== undefined;
  const externalOverview = options?.externalOverview ?? null;
  const sheetVisible = options?.sheetVisible ?? true;
  const onSubmitted = options?.onSubmitted;
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState<boolean>(!hasExternalOverview);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [overview, setOverview] = useState<CitizenRenewalOverview | null>(externalOverview);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [files, setFiles] = useState<{
    cor: SelectedFileState | null;
    cog: SelectedFileState | null;
  }>({
    cor: null,
    cog: null,
  });

  const [docValidations, setDocValidations] = useState<{
    cor: DocumentValidationState;
    cog: DocumentValidationState;
  }>({
    cor: { status: 'idle' },
    cog: { status: 'idle' },
  });

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const { showDialog, dialogProps } = useAppDialog();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitProgress, setSubmitProgress] = useState<number>(0);
  const [submitStage, setSubmitStage] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [isWithdrawModalVisible, setIsWithdrawModalVisible] = useState<boolean>(false);
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);
  const hasHydratedRef = useRef<boolean>(false);
  const submitLockRef = useRef<boolean>(false);
  const { pickingSlot, pickDocument } = useDocumentPickAndValidate<'cor' | 'cog'>();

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
      } = { cor: null, cog: null };
      const restoredValidations: {
        cor: DocumentValidationState;
        cog: DocumentValidationState;
      } = {
        cor: { status: 'idle' },
        cog: { status: 'idle' },
      };

      for (const docType of ['cor', 'cog'] as const) {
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
    if (hasExternalOverview) {
      setOverview(externalOverview);
      setLoading(false);
      if (sheetVisible && externalOverview) {
        hasHydratedRef.current = false;
        void restoreRenewalDraft(externalOverview);
      }
      return;
    }
    loadData();
  }, [hasExternalOverview, externalOverview, sheetVisible, loadData, restoreRenewalDraft]);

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

    const hasAnyFile = files.cor !== null || files.cog !== null;
    if (hasAnyFile) {
      FormDraftService.saveDraft('renewal', activeUserId, renewalPeriodId, {
        files,
        docValidations,
      }).catch((saveErr) => {
        console.warn('[RenewalApplicationScreen] Failed to save draft:', saveErr);
      });
    } else {
      FormDraftService.clearDraft('renewal', activeUserId, renewalPeriodId).catch(() => {});
    }
  }, [files, docValidations, overview]);

  const handlePickDocument = async (docType: 'cor' | 'cog') => {
    const picked = await pickDocument(
      docType,
      {
        allowedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxLimitMb: 5,
        docLabel: docType.toUpperCase(),
        pickerErrorTitle: 'File Selection Failed',
        pickerErrorMessage: 'Could not select the specified file.',
        onNotify: ({ title, message, tone, primaryLabel }) =>
          showDialog({
            title,
            message,
            tone,
            ...(primaryLabel ? { primaryAction: { label: primaryLabel } } : {}),
          }),
      },
      docValidations[docType].status === 'checking' || submitting
    );

    if (!picked) return;

    const selectedFile: SelectedFileState = {
      name: picked.file.name,
      size: picked.file.size,
      uri: picked.file.uri,
      mimeType: picked.file.mimeType || undefined,
      documentCode: docType.toUpperCase(),
    };

    setFiles((prev) => ({
      ...prev,
      [docType]: selectedFile,
    }));

    // Trigger OCR Pre-Validation
    runDocumentPreValidation(
      docType,
      picked.file.asset || {
        uri: picked.file.uri,
        name: picked.file.name,
        size: picked.file.size,
        mimeType: picked.file.mimeType,
        lastModified: Date.now(),
      },
      picked.clarity
    );
  };

  const runDocumentPreValidation = async (
    docType: 'cor' | 'cog',
    asset: DocumentPicker.DocumentPickerAsset,
    clarity?: ClarityResult
  ) => {
    const expectedCodeMap: Record<string, string> = {
      cor: 'COR',
      cog: 'COG',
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

  const handleRemoveDocument = useCallback((docType: 'cor' | 'cog') => {
    if (submitting || docValidations[docType].status === 'checking') return;
    setFiles((prev) => ({
      ...prev,
      [docType]: null,
    }));
    setDocValidations((prev) => ({
      ...prev,
      [docType]: { status: 'idle' },
    }));
  }, [submitting, docValidations]);

  const resetSubmissionState = useCallback(() => {
    setSubmitSuccess(false);
    setSubmitError(null);
    setSubmitProgress(0);
    setSubmitStage('');
    setFiles({ cor: null, cog: null });
    setDocValidations({
      cor: { status: 'idle' },
      cog: { status: 'idle' },
    });
  }, []);

  const isFormComplete = Boolean(files.cor && files.cog);

  const handleSubmitPress = () => {
    if (!isFormComplete) {
      showDialog({
        title: 'Missing Documents',
        message: 'Please select both your Proof of Enrollment (COR) and Academic Record (COG) before applying.',
        tone: 'warning',
      });
      return;
    }

    const hasMismatch = docValidations.cor.status === 'MISMATCH' || docValidations.cog.status === 'MISMATCH';
    if (hasMismatch) {
      showDialog({
        title: 'Document Type Advisory',
        message: 'One or more uploaded documents appear to differ from what is expected. You can still submit your renewal, but your application may be delayed or returned if the documents are incorrect.\n\nDo you want to proceed?',
        tone: 'warning',
        secondaryAction: { label: 'Review Files' },
        primaryAction: {
          label: 'Proceed',
          onPress: () => setShowConfirmModal(true),
        },
      });
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    if (submitLockRef.current || !files.cor || !files.cog) return;
    submitLockRef.current = true;
    setShowConfirmModal(false);
    setSubmitting(true);
    setSubmitProgress(8);
    setSubmitStage('Uploading & verifying...');
    setSubmitError(null);

    try {
      const [corExists, cogExists] = await Promise.all([
        FormDraftService.verifyFileExists(files.cor.uri),
        FormDraftService.verifyFileExists(files.cog.uri),
      ]);
      if (!corExists || !cogExists) {
        const missingLabel =
          !corExists && !cogExists
            ? 'Proof of Enrollment (COR) and Academic Record (COG)'
            : !corExists
              ? 'Proof of Enrollment (COR)'
              : 'Academic Record (COG)';
        setSubmitError(
          `Your selected ${missingLabel} file is no longer accessible. Please re-select it and try again.`
        );
        return;
      }

      await submitCitizenRenewal(
        [
          {
            fieldName: 'enrollment_proof',
            uri: files.cor.uri,
            name: files.cor.name || 'enrollment_proof',
            mimeType: files.cor.mimeType,
          },
          {
            fieldName: 'academic_record',
            uri: files.cog.uri,
            name: files.cog.name || 'academic_record',
            mimeType: files.cog.mimeType,
          },
        ],
        (pct) => {
          const clamped = Math.min(100, Math.max(0, Math.round(pct)));
          const mapped = 12 + Math.round((clamped / 100) * 76);
          setSubmitProgress(mapped);
          if (clamped >= 90) {
            setSubmitStage('Submitting renewal...');
          } else {
            setSubmitStage('Uploading & verifying...');
          }
        }
      );
      setSubmitProgress(100);
      setSubmitStage('Submitting renewal...');
      useScholarshipStore.getState().invalidate();
      void refreshActionNeededBadgeCount();

      // Clear draft upon successful submission
      const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
      const renewalPeriodId = overview?.renewal_period?.renewal_period_id || 'current';
      if (activeUserId) {
        await FormDraftService.clearDraft('renewal', activeUserId, renewalPeriodId).catch(() => {});
      }

      setSubmitSuccess(true);
      onSubmitted?.();
    } catch (err: any) {
      console.error('[RenewalApplicationScreen] submit error:', err);
      const rawMsg = String(err?.message || '');
      const isTimeout = err?.name === 'AbortError' || /timed?\s*out/i.test(rawMsg);

      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        setSubmitError(
          topErrors
            ? `Please check the highlighted fields: ${topErrors}`
            : sanitizeErrorMessage(err.message, 'Submitted renewal details are invalid.')
        );
      } else if (isTimeout) {
        const timeoutMsg = 'Submission timed out while uploading your documents. Please check your connection and try again.';
        setSubmitError(timeoutMsg);
        showDialog({
          title: 'Submission Timed Out',
          message: `${timeoutMsg}\n\nYour selected files are still attached.`,
          tone: 'warning',
          secondaryAction: { label: 'Dismiss' },
          primaryAction: {
            label: 'Retry',
            onPress: () => {
              void handleConfirmSubmit();
            },
          },
        });
      } else if (/already exists/i.test(rawMsg)) {
        const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
        const renewalPeriodId = overview?.renewal_period?.renewal_period_id || 'current';
        if (activeUserId) {
          await FormDraftService.clearDraft('renewal', activeUserId, renewalPeriodId).catch(() => {});
        }
        await loadData();
        showDialog({
          title: 'Renewal Already Submitted',
          message: 'Your scholarship renewal application was already received and is now queued for review.',
          tone: 'info',
        });
      } else {
        setSubmitError(sanitizeErrorMessage(err?.message, 'Failed to submit scholarship renewal. Please check your network and try again.'));
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
      setSubmitProgress(0);
      setSubmitStage('');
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

  const canWithdraw = Boolean(
    overview?.state === 'RENEWAL_EXISTS' &&
      overview?.renewal?.renewal_status &&
      (RENEWAL_WITHDRAWABLE_STATUSES as readonly string[]).includes(overview.renewal.renewal_status)
  );
  const isWithdrawn = overview?.renewal?.renewal_status === 'Withdrawn';

  const handleConfirmWithdrawal = async (renId: number | string, reason: string) => {
    const idToWithdraw = Number(renId) || overview?.renewal?.renewal_id;
    if (!idToWithdraw) return;

    try {
      setIsWithdrawing(true);
      await withdrawCitizenRenewal(idToWithdraw, reason);
      useScholarshipStore.getState().invalidate();
      void useScholarshipStore.getState().fetchDashboard(true);
      setIsWithdrawModalVisible(false);
      Alert.alert(
        'Renewal Withdrawn',
        'Your scholarship renewal has been withdrawn successfully.',
        [{ text: 'OK', onPress: () => void loadData() }]
      );
    } catch (err: any) {
      Alert.alert(
        'Unable to Withdraw Renewal',
        err?.message || 'Renewal has already progressed beyond the withdrawal boundary and can no longer be withdrawn.'
      );
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleGoBack = () => {
    safeGoBack(router, '/education/renewal');
  };

  const getStatusConfig = () => {
    const renewalStatus = overview?.renewal?.renewal_status;
    const citizenActionRequired = overview?.renewal?.citizen_action_required;

    if (overview?.state === 'RENEWAL_EXISTS') {
      switch (renewalStatus) {
        case 'Completed':
          return {
            icon: 'circle-check',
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
            icon: 'file-up',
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
            icon: 'triangle-alert',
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
            icon: 'clock',
            color: isNeutralDark ? palette.accent : '#0284C7',
            bgLight: '#F0F9FF',
            bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
            borderLight: '#BAE6FD',
            borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
            title: 'Under Review',
            description: 'Your renewal application and academic records are undergoing evaluation by the scholarship committee.',
          };
        case 'Submitted':
        default:
          if (citizenActionRequired) {
            return {
              icon: 'triangle-alert',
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
            icon: 'badge-check',
            color: isNeutralDark ? palette.accent : '#0284C7',
            bgLight: '#F0F9FF',
            bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
            borderLight: '#BAE6FD',
            borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
            title: 'Application Submitted',
            description: 'Your renewal application has been submitted and is currently queued for coordinator verification.',
          };
      }
    }

    if (overview?.state === 'GRANT_IN_PROGRESS') {
      return {
        icon: 'clock',
        color: isNeutralDark ? palette.accent : '#0284C7',
        bgLight: '#F0F9FF',
        bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
        borderLight: '#BAE6FD',
        borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
        title: 'Grant Disbursement In Progress',
        description: overview?.ineligibility_reason || 'Your scholarship grant for the current academic period is currently being processed for disbursement. Scholarship renewal for the next cycle will open once disbursement is completed.',
      };
    }

    if (overview?.state === 'RENEWAL_AVAILABLE') {
      return {
        icon: 'pencil',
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
        icon: 'clock',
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
        icon: 'circle-x',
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
      icon: 'info',
      color: isNeutralDark ? palette.accent : '#2563EB',
      bgLight: '#EFF6FF',
      bgDark: isNeutralDark ? palette.accentSurface : '#0F243A',
      borderLight: '#BFDBFE',
      borderDark: isNeutralDark ? palette.accentBorder : '#1E40AF',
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
    submitProgress,
    submitStage,
    pickingSlot,
    submitError,
    fieldErrors,
    submitSuccess,
    loadData,
    onRefresh,
    handlePickDocument,
    handleRemoveDocument,
    resetSubmissionState,
    isFormComplete,
    handleSubmitPress,
    handleConfirmSubmit,
    formatFileSize,
    canApply,
    isWithdrawModalVisible,
    setIsWithdrawModalVisible,
    isWithdrawing,
    canWithdraw,
    isWithdrawn,
    handleConfirmWithdrawal,
    handleGoBack,
    getHeaderBadgeText,
    currentPeriod,
    periodText,
    statusConfig,
    dialogProps,
  };
}
