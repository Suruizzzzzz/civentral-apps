import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { useDocumentPickAndValidate } from '../shared/useDocumentPickAndValidate';
import { ClarityResult } from '@/src/utils/imageCompression';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { useScholarshipStore } from '@/src/store';
import { refreshActionNeededBadgeCount } from '@/src/utils/trackerBadge';
import { safeGoBack } from '@/src/utils';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/context/ThemeContext';
import { useEducationTheme } from '../styles/common.styles';
import { isApiValidationError } from '@/src/services/api-client';
import {
  CitizenGrantOverviewData,
  createGrantApplication,
  fetchCitizenGrantOverview,
  GrantApplicationDetail,
  submitGrantApplication,
  uploadGrantDocument,
  validateCitizenGrantDocument,
} from './api/grantApi';
import {
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from './api/grantReleaseApi';

export interface DocumentOcrValidation {
  status: 'idle' | 'checking' | 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE' | 'error';
  result?: 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE';
  detectedCode?: string | null;
  expectedCode?: string;
  message?: string;
  clarity?: ClarityResult;
}

export function useGrantApplication() {
  const router = useRouter();
  const { autostart } = useLocalSearchParams<{ autostart?: string }>();
  const insets = useSafeAreaInsets();
  const { isDarkMode } = useTheme();
  const { isNeutralDark, palette } = useEducationTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isAutoStarting, setIsAutoStarting] = useState(false);
  const autoStartTriggeredRef = useRef(false);
  const submitLockRef = useRef(false);
  const { pickingSlot: pickingDoc, pickDocument } = useDocumentPickAndValidate<'COR' | 'SOA'>();
  const [uploadingDoc, setUploadingDoc] = useState<'COR' | 'SOA' | null>(null);
  const [localDocPreviews, setLocalDocPreviews] = useState<
    Partial<Record<'COR' | 'SOA', { uri: string; mimeType?: string; size?: number; name?: string }>>
  >({});
  const [docValidations, setDocValidations] = useState<Record<'COR' | 'SOA', DocumentOcrValidation>>({
    COR: { status: 'idle' },
    SOA: { status: 'idle' },
  });

  const [overview, setOverview] = useState<CitizenGrantOverviewData | null>(null);
  const [application, setApplication] = useState<GrantApplicationDetail | null>(null);
  const [grantReleases, setGrantReleases] = useState<CitizenGrantReleaseItem[]>([]);

  // Modal States
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const confirmModalAnim = useRef(new Animated.Value(0)).current;
  const successModalAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(confirmModalAnim, {
      toValue: confirmModalVisible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [confirmModalVisible, confirmModalAnim]);

  useEffect(() => {
    Animated.timing(successModalAnim, {
      toValue: successModalVisible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [successModalVisible, successModalAnim]);
  const [submittedResult, setSubmittedResult] = useState<GrantApplicationDetail | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [previewQrData, setPreviewQrData] = useState<{
    qrValue: string;
    claimRef: string;
    venueName?: string | null;
    amount?: number | null;
  } | null>(null);

  const handleGoBack = () => {
    safeGoBack(router, '/education/grant');
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [data, releases] = await Promise.all([
        fetchCitizenGrantOverview(),
        fetchCitizenGrantReleases().catch(() => []),
      ]);
      setOverview(data);
      setGrantReleases(releases);

      if (data.has_existing_application && data.application) {
        setApplication(data.application);
      } else {
        setApplication(null);
      }
    } catch (err: any) {
      console.error('[GrantApplicationScreen] Load overview error:', err);
      showAppDialog({
        title: 'Unable to Load Grant',
        message: sanitizeErrorMessage(err?.message, 'Failed to load grant application context.'),
        tone: 'danger',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  // Start / Create Draft Application
  const handleCreateApplication = useCallback(async (options?: { silent?: boolean }) => {
    try {
      setSubmitting(true);
      const app = await createGrantApplication();
      setApplication(app);
      if (!options?.silent) {
        showAppDialog({
          title: 'Application Started',
          message: 'Your grant application draft has been initiated. Please upload the required document(s).',
          tone: 'success',
        });
      }
    } catch (err: any) {
      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        showAppDialog({
          title: 'Draft Creation Incomplete',
          message: `Please check the highlighted fields: ${topErrors}`,
          tone: 'warning',
        });
      } else {
        showAppDialog({
          title: 'Unable to Start Draft',
          message: sanitizeErrorMessage(err?.message, 'Failed to create grant application draft.'),
          tone: 'danger',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }, []);

  useEffect(() => {
    if (
      autostart === '1' &&
      !loading &&
      !application &&
      Boolean(overview?.eligible) &&
      !autoStartTriggeredRef.current
    ) {
      autoStartTriggeredRef.current = true;
      setIsAutoStarting(true);
      handleCreateApplication({ silent: true }).finally(() => {
        setIsAutoStarting(false);
      });
    }
  }, [autostart, loading, application, overview?.eligible, handleCreateApplication]);

  // Upload Document (COR or SOA) with pre-submission replacement and OCR validation
  const handlePickAndUploadDocument = async (docType: 'COR' | 'SOA') => {
    if (!application) {
      showAppDialog({
        title: 'Draft Required',
        message: 'Please start the grant application draft first.',
        tone: 'warning',
      });
      return;
    }

    if (uploadingDoc !== null) {
      return;
    }

    try {
      const picked = await pickDocument(
        docType,
        {
          allowedTypes: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
          maxLimitMb: 10,
          docLabel: docType,
          pickerErrorTitle: 'Upload Failed',
          pickerErrorMessage: `Failed to upload ${docType}. Please try again.`,
        },
        uploadingDoc !== null
      );

      if (picked) {
        const processedAsset = picked.file.asset || {
          uri: picked.file.uri,
          name: picked.file.name,
          size: picked.file.size,
          mimeType: picked.file.mimeType,
          lastModified: Date.now(),
        };
        const clarityResult = picked.clarity;

        setLocalDocPreviews((prev) => ({
          ...prev,
          [docType]: {
            uri: processedAsset.uri,
            mimeType: processedAsset.mimeType,
            size: processedAsset.size,
            name: processedAsset.name,
          },
        }));

        // Reset OCR state to 'checking' immediately
        setDocValidations((prev) => ({
          ...prev,
          [docType]: {
            status: 'checking',
            expectedCode: docType,
            clarity: clarityResult,
          },
        }));

        setUploadingDoc(docType);

        // 1. Authoritative document upload to server
        try {
          const updatedApp = await uploadGrantDocument(
            application.grant_application_id,
            docType,
            processedAsset.uri,
            processedAsset.name,
            processedAsset.mimeType || 'application/octet-stream'
          );
          setApplication(updatedApp);
        } catch (uploadErr: any) {
          setDocValidations((prev) => ({
            ...prev,
            [docType]: { status: 'error', message: uploadErr.message || 'Upload failed', clarity: clarityResult },
          }));
          throw uploadErr;
        }

        // 2. OCR validation pipeline
        try {
          const validationResult = await validateCitizenGrantDocument(processedAsset, docType);
          if (validationResult) {
            setDocValidations((prev) => ({
              ...prev,
              [docType]: {
                status: validationResult.result,
                result: validationResult.result,
                detectedCode: validationResult.detected_document_code,
                expectedCode: validationResult.expected_document_code,
                message: validationResult.message,
                clarity: clarityResult,
              },
            }));
          } else {
            setDocValidations((prev) => ({
              ...prev,
              [docType]: {
                status: 'INCONCLUSIVE',
                result: 'INCONCLUSIVE',
                message: 'Automatic document check is unavailable. Manual review will apply.',
                clarity: clarityResult,
              },
            }));
          }
        } catch (ocrErr: any) {
          setDocValidations((prev) => ({
            ...prev,
            [docType]: {
              status: 'INCONCLUSIVE',
              result: 'INCONCLUSIVE',
              message: ocrErr.message || 'Automatic document check is unavailable. Manual review will apply.',
              clarity: clarityResult,
            },
          }));
        }
      }
    } catch (err: any) {
      console.error('[GrantApplicationScreen] Pick/Upload error:', err);
      showAppDialog({
        title: 'Upload Failed',
        message: sanitizeErrorMessage(err?.message, `Failed to upload ${docType}. Please try again.`),
        tone: 'danger',
      });
    } finally {
      setUploadingDoc(null);
    }
  };

  // Submit Application triggers confirmation modal
  const handleSubmitApplication = () => {
    if (!application) return;

    // Check pre-submission OCR mismatch guard: Warn citizen if mismatch is detected
    const hasMismatch = Object.values(docValidations).some((v) => v.status === 'MISMATCH');
    if (hasMismatch) {
      showAppDialog({
        title: 'Document Check Warning',
        message: 'One or more documents do not match the expected requirement. You may still proceed with submission, but Secretariat review may request replacement.',
        tone: 'warning',
        secondaryAction: { label: 'Cancel' },
        primaryAction: {
          label: 'Submit Anyway',
          onPress: () => setConfirmModalVisible(true),
        },
      });
      return;
    }

    setConfirmModalVisible(true);
  };

  const handleConfirmSubmit = async () => {
    setConfirmModalVisible(false);
    await performSubmission();
  };

  const performSubmission = async () => {
    if (!application || submitLockRef.current) return;
    submitLockRef.current = true;
    try {
      setSubmitting(true);
      const res = await submitGrantApplication(application.grant_application_id);
      setSubmittedResult(res);
      setApplication(res);
      useScholarshipStore.getState().invalidate();
      void refreshActionNeededBadgeCount();
      setSuccessModalVisible(true);
    } catch (err: any) {
      console.error('[GrantApplicationScreen] Submit error:', err);
      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        showAppDialog({
          title: 'Submission Incomplete',
          message: `Please check the highlighted fields: ${topErrors}`,
          tone: 'warning',
        });
      } else {
        showAppDialog({
          title: 'Submission Failed',
          message: sanitizeErrorMessage(err?.message, 'Failed to submit grant application.'),
          tone: 'danger',
        });
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const currentPeriod = overview?.current_academic_period;
  const scholar = overview?.scholar;
  const canStartGrantApplication = Boolean(overview?.eligible);

  // STATE GUARD: Is this an editable draft vs existing non-draft application?
  const isDraft = !application || application.grant_status === 'Draft';
  const grantStatusText =
    application?.grant_status ||
    (application as any)?.status ||
    (application as any)?.application_status ||
    'Not Started';

  const activeInstType = application?.institution_type || 'Public';
  const docs = application?.documents || [];
  const corDoc = docs.find((d) => d.document_type === 'COR' && d.submission_status !== 'Removed');
  const soaDoc = docs.find((d) => d.document_type === 'SOA' && d.submission_status !== 'Removed');

  const institutionId = application?.institution_id ?? overview?.application?.institution_id ?? overview?.institution?.partner_school_id ?? null;
  const isRegistered = institutionId !== null && institutionId !== undefined;

  const institutionDisplayName = isRegistered
    ? (application?.institution_name || overview?.institution?.institution_name || 'Registered Partner Institution')
    : (application?.institution_name_snapshot || application?.institution_name || overview?.application?.institution_name_snapshot || 'Unregistered Institution');

  const instBadgeLabel = isRegistered ? 'Verified' : 'Verification Required';
  const instBadgeVariant: 'success' | 'warning' = isRegistered ? 'success' : 'warning';

  const tuitionStatusLabel = application?.tuition_status || overview?.tuition_status || (isRegistered ? 'Ready for Processing' : 'On Hold — Institution Verification Required');
  const isTuitionOnHold = Boolean(application) && (tuitionStatusLabel.toLowerCase().includes('hold') || !isRegistered);
  const holdExplanation = application?.hold_explanation || overview?.hold_explanation || 'Institution verification is required before tuition payment can proceed, while stipend processing may continue independently where applicable.';

  const complianceDocs = docs.filter(
    (d) => d.review_status === 'Needs Replacement' || d.review_status === 'Invalid'
  );
  const isComplianceRequired = Boolean(
    application &&
    (application.grant_status === 'For Compliance' || complianceDocs.length > 0)
  );

  // Authoritative Backend Financial Figures
  const assessedTuition = application?.assessed_eligible_tuition ?? overview?.assessed_eligible_tuition;
  const programTuitionMax = application?.program_tuition_maximum ?? overview?.program_tuition_maximum;
  const actualEntitlement = application?.actual_tuition_grant_entitlement ?? overview?.actual_tuition_grant_entitlement;
  const hasTuitionFigures = assessedTuition !== undefined || programTuitionMax !== undefined || actualEntitlement !== undefined;

  // Active academic cycle resolution for strict period isolation
  const activePeriodId = application?.academic_period_id ?? overview?.current_academic_period?.academic_period_id;
  const activeYear = (application?.academic_year ?? overview?.current_academic_period?.academic_year ?? '').trim();
  const activeTerm = (application?.academic_term ?? overview?.current_academic_period?.term ?? '').trim();

  const normalizeAY = (s: string) => s.replace(/^AY\s*/i, '').trim().toLowerCase();
  const normalizeTerm = (s: string) => s.trim().toLowerCase();

  // Strictly isolate releases to the CURRENT active grant application's academic cycle
  const currentPeriodReleases = grantReleases.filter((r) => {
    // 1. Exact numeric match by academic_period_id
    if (r.academic_period_id && activePeriodId) {
      return Number(r.academic_period_id) === Number(activePeriodId);
    }
    // 2. Strict matching on BOTH academic year AND academic term
    // (Ignores previous periods, e.g. ignoring 'Whole Academic Year' when working on '1st Semester')
    if (activeYear && activeTerm && r.academic_year && r.academic_term) {
      return (
        normalizeAY(r.academic_year) === normalizeAY(activeYear) &&
        normalizeTerm(r.academic_term) === normalizeTerm(activeTerm)
      );
    }
    // 3. Fallback to is_current_period flag if active period is not resolved
    if (r.is_current_period !== undefined) {
      return Boolean(r.is_current_period);
    }
    return false;
  });

  // INTAKE / DRAFT / REVIEW STATES (HIDES GRANT RELEASE CARD)
  const isIntakeOrReviewStage =
    isDraft ||
    !application ||
    ['Draft', 'Submitted', 'For Review', 'Under Review', 'For Compliance'].includes(
      application.grant_status,
    );

  const isDisbursementStage =
    Boolean(application) &&
    ['Approved for Payroll', 'Approved', 'Processing', 'Ready for Processing', 'Disbursed', 'Released', 'Paid'].includes(
      application?.grant_status || '',
    );

  // Aggregate releases financial totals (strictly for CURRENT active cycle)
  const totalAuthorized = currentPeriodReleases.reduce((acc, r) => acc + (r.authorized_amount || 0), 0);
  const totalReleased = currentPeriodReleases.reduce((acc, r) => acc + (r.total_released_amount || 0), 0);
  const totalRemaining = currentPeriodReleases.reduce((acc, r) => acc + (r.remaining_amount || 0), 0);

  // SHOW GRANT RELEASE CARD ONLY FOR CURRENT ACTIVE GRANT IN DISBURSEMENT STAGE
  const showGrantReleaseSection =
    !isIntakeOrReviewStage &&
    isDisbursementStage &&
    currentPeriodReleases.length > 0;

  // Progressive Disclosure check for Claiming Guidelines (strictly scoped to current period releases)
  const isReadyForClaim =
    showGrantReleaseSection &&
    currentPeriodReleases.some((r) =>
      (r.components || []).some(
        (c) =>
          c.release_method === 'Face-to-Face' &&
          (c.f2f_schedule?.claim_status === 'Ready for Claim' ||
            c.f2f_schedule?.claim_status === 'Scheduled' ||
            Boolean(c.f2f_schedule?.claim_reference))
      )
    );

  // Status Presentation Configuration
  const getStatusConfig = () => {
    switch (grantStatusText) {
      case 'Approved for Payroll':
        return {
          icon: 'badge-check',
          title: 'Approved for Payroll',
          color: '#16A34A',
          bgLight: '#F0FDF4',
          bgDark: '#052E16',
          borderLight: '#BBF7D0',
          borderDark: '#166534',
          desc: 'Your grant application has been approved by the Scholarship Secretariat and is queued for payroll authorization.',
        };
      case 'Approved':
        return {
          icon: 'circle-check',
          title: 'Grant Application Approved',
          color: '#16A34A',
          bgLight: '#F0FDF4',
          bgDark: '#052E16',
          borderLight: '#BBF7D0',
          borderDark: '#166534',
          desc: 'Your grant application has been approved by the City Scholarship Secretariat.',
        };
      case 'Submitted':
      case 'Under Review':
      case 'For Review':
        return {
          icon: 'clock',
          title: 'Under Secretariat Review',
          color: isNeutralDark ? palette.accent : '#0284C7',
          bgLight: '#F0F9FF',
          bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
          borderLight: '#BAE6FD',
          borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
          desc: 'Your grant application and documents have been received and are undergoing verification.',
        };
      case 'For Compliance':
        return {
          icon: 'triangle-alert',
          title: 'Document Correction Required',
          color: '#D97706',
          bgLight: '#FFFBEB',
          bgDark: '#451A03',
          borderLight: '#FDE68A',
          borderDark: '#B45309',
          desc: 'The Secretariat has flagged requirement(s) that require replacement. Please review remarks and submit corrections in Grant Compliance.',
        };
      case 'Processing':
      case 'Ready for Processing':
        return {
          icon: 'refresh-cw',
          title: 'Processing Grant Release',
          color: isNeutralDark ? palette.accent : '#0284C7',
          bgLight: '#F0F9FF',
          bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
          borderLight: '#BAE6FD',
          borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
          desc: 'Your approved grant entitlement is currently being processed for financial release.',
        };
      case 'Disbursed':
      case 'Released':
      case 'Paid':
        return {
          icon: 'banknote',
          title: 'Grant Entitlement Released',
          color: '#16A34A',
          bgLight: '#F0FDF4',
          bgDark: '#052E16',
          borderLight: '#BBF7D0',
          borderDark: '#166534',
          desc: 'Your educational grant entitlement has been released for this academic period.',
        };
      case 'Draft':
        return {
          icon: 'file-text',
          title: 'Application Draft Initiated',
          color: '#EA580C',
          bgLight: '#FFF7ED',
          bgDark: '#431407',
          borderLight: '#FED7AA',
          borderDark: '#9A3412',
          desc: activeInstType === 'Private'
            ? 'Please upload your Statement of Account (SOA) and submit your application for review.'
            : 'No additional documents are required. Submit your stipend-only grant application for review.',
        };
      case 'Not Started':
      case '--':
        return {
          icon: 'info',
          title: 'Not Started',
          color: isNeutralDark ? palette.accent : '#0284C7',
          bgLight: '#F0F9FF',
          bgDark: isNeutralDark ? palette.accentSurface : '#082F49',
          borderLight: '#BAE6FD',
          borderDark: isNeutralDark ? palette.accentBorder : '#0369A1',
          desc: 'You have not submitted an educational grant application for the current academic period. Begin your application to confirm school enrollment and submit verification documents.',
        };
      default:
        return {
          icon: 'info',
          title: `Status: ${grantStatusText}`,
          color: isNeutralDark ? palette.textMuted : '#64748B',
          bgLight: '#F8FAFC',
          bgDark: isNeutralDark ? palette.surfaceElevated : '#1E293B',
          borderLight: '#E2E8F0',
          borderDark: isNeutralDark ? palette.border : '#334155',
          desc: `Your grant application is currently marked as ${grantStatusText}.`,
        };
    }
  };

  const statusConfig = getStatusConfig();

  return {
    router,
    insets,
    isDarkMode,
    loading,
    refreshing,
    submitting,
    isAutoStarting,
    pickingDoc,
    uploadingDoc,
    localDocPreviews,
    docValidations,
    overview,
    application,
    grantReleases,
    confirmModalVisible,
    setConfirmModalVisible,
    successModalVisible,
    setSuccessModalVisible,
    confirmModalAnim,
    successModalAnim,
    submittedResult,
    fieldErrors,
    previewQrData,
    setPreviewQrData,
    handleGoBack,
    onRefresh,
    handleCreateApplication,
    handlePickAndUploadDocument,
    handleSubmitApplication,
    handleConfirmSubmit,
    currentPeriod,
    scholar,
    canStartGrantApplication,
    isDraft,
    grantStatusText,
    activeInstType,
    docs,
    corDoc,
    soaDoc,
    isRegistered,
    institutionDisplayName,
    instBadgeLabel,
    instBadgeVariant,
    tuitionStatusLabel,
    isTuitionOnHold,
    holdExplanation,
    complianceDocs,
    isComplianceRequired,
    assessedTuition,
    programTuitionMax,
    actualEntitlement,
    hasTuitionFigures,
    currentPeriodReleases,
    isIntakeOrReviewStage,
    isDisbursementStage,
    totalAuthorized,
    totalReleased,
    totalRemaining,
    showGrantReleaseSection,
    isReadyForClaim,
    statusConfig,
  };
}
