import { useFocusEffect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { validateFileSize } from '@/src/utils/fileValidation';
import { compressImageIfNeeded, isImageFile } from '@/src/utils/imageCompression';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { FormDraftService } from '@/src/services/form-draft-service';
import {
  CitizenComplianceDetailsData,
  fetchCitizenRenewalCompliance,
  submitCitizenComplianceResponse,
} from './api/renewalApi';
import { SelectedFileState } from './useRenewalApplication';

export function useRenewalCompliance() {
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [details, setDetails] = useState<CitizenComplianceDetailsData | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [clarificationText, setClarificationText] = useState<string>('');
  const [files, setFiles] = useState<{
    cor: SelectedFileState | null;
    cog: SelectedFileState | null;
    soa: SelectedFileState | null;
  }>({
    cor: null,
    cog: null,
    soa: null,
  });

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const hasHydratedRef = useRef<boolean>(false);

  const restoreComplianceDraft = useCallback(async (data: CitizenComplianceDetailsData) => {
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    const renewalId = data.renewal_id || 'current';
    if (!activeUserId || hasHydratedRef.current) {
      hasHydratedRef.current = true;
      return;
    }

    try {
      const draft = await FormDraftService.loadDraft<{
        clarificationText: string;
        files: {
          cor: SelectedFileState | null;
          cog: SelectedFileState | null;
          soa: SelectedFileState | null;
        };
      }>('renewal_compliance', activeUserId, renewalId);

      if (!draft) return;
      if (typeof draft.clarificationText === 'string') {
        setClarificationText(draft.clarificationText);
      }
      if (!draft.files) return;

      const restoredFiles: {
        cor: SelectedFileState | null;
        cog: SelectedFileState | null;
        soa: SelectedFileState | null;
      } = { cor: null, cog: null, soa: null };

      for (const docType of ['cor', 'cog', 'soa'] as const) {
        const f = draft.files[docType];
        if (!f?.uri) continue;
        const exists = await FormDraftService.verifyFileExists(f.uri);
        if (exists) {
          restoredFiles[docType] = f;
        }
      }
      setFiles(restoredFiles);
    } catch (draftErr) {
      console.warn('[RenewalComplianceScreen] Draft restoration error:', draftErr);
    } finally {
      hasHydratedRef.current = true;
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      setFetchError(null);
      const data = await fetchCitizenRenewalCompliance();
      setDetails(data);
      await restoreComplianceDraft(data);
    } catch (err: any) {
      console.warn('[RenewalComplianceScreen] fetch error:', err);
      setFetchError(err?.message || 'No active compliance action required for your scholarship renewal.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [restoreComplianceDraft]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Check if response represents a non-actionable / empty compliance state
  const isNoActionRequired = Boolean(
    !details ||
    details.renewal_id === null ||
    (
      (!details.unresolved_compliance_requests || details.unresolved_compliance_requests.length === 0) &&
      (!details.documents_needing_replacement || details.documents_needing_replacement.length === 0) &&
      !details.ssc_return_context
    )
  );

  // Fallback for previous 403 error strings if cached or served by older proxy
  const isNonActionableError = Boolean(
    fetchError &&
    (
      fetchError.toLowerCase().includes('no active compliance') ||
      fetchError.toLowerCase().includes('does not have an active scholar record') ||
      fetchError.toLowerCase().includes('no scholarship renewal record found')
    )
  );

  // Auto-save renewal compliance draft to local storage (debounced by 500ms)
  useEffect(() => {
    if (!hasHydratedRef.current || !details?.renewal_id || isNoActionRequired) return;
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    if (!activeUserId) return;

    const renewalId = details.renewal_id;
    const hasData =
      clarificationText.trim().length > 0 ||
      files.cor !== null ||
      files.cog !== null ||
      files.soa !== null;

    if (!hasData) return;

    const timer = setTimeout(() => {
      FormDraftService.saveDraft('renewal_compliance', activeUserId, renewalId, {
        clarificationText,
        files,
      }).catch((err) => {
        console.warn('[RenewalComplianceScreen] Draft save error:', err);
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [clarificationText, files, details?.renewal_id, isNoActionRequired]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handlePickDocument = async (docType: 'cor' | 'cog' | 'soa') => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];

        // Guard for non-image files (PDFs) that exceed 10 MB limit
        if (!isImageFile(asset)) {
          if (typeof asset.size === 'number' && asset.size > 10 * 1024 * 1024) {
            Alert.alert(
              'File Too Large',
              'Selected file exceeds the maximum 10MB limit. Please choose a smaller document.'
            );
            return;
          }
        }

        // Auto-compress image if exceeding 1.5MB (or undefined size)
        let processedAsset = asset;
        if (isImageFile(asset)) {
          processedAsset = await compressImageIfNeeded(asset);
        }

        // 10MB file size limit validation using shared utility (LOW-03)
        const validation = validateFileSize(processedAsset, 10, docType.toUpperCase());
        if (!validation.valid) {
          Alert.alert(
            'File Too Large',
            validation.errorMessage || `The selected ${docType.toUpperCase()} file exceeds the maximum limit of 10MB. Please choose a smaller document.`
          );
          return;
        }

        setFiles((prev) => ({
          ...prev,
          [docType]: {
            name: processedAsset.name,
            size: processedAsset.size,
            uri: processedAsset.uri,
            mimeType: processedAsset.mimeType,
          },
        }));
      }
    } catch (err) {
      console.warn('[RenewalComplianceScreen] document picker error:', err);
      Alert.alert('Error', 'Unable to pick replacement document.');
    }
  };

  // Determine what inputs are required
  const requestedDocTypes: Record<string, boolean> = {};
  if (details && !isNoActionRequired) {
    for (const req of details.unresolved_compliance_requests || []) {
      if (req.request_type === 'Document Replacement' && req.affected_document) {
        requestedDocTypes[req.affected_document.document_type] = true;
      }
    }
    for (const d of details.documents_needing_replacement || []) {
      requestedDocTypes[d.document_type] = true;
    }
  }

  const isCorRequested = Boolean(requestedDocTypes['COR'] || requestedDocTypes['ENROLLMENT_PROOF']);
  const isCogRequested = Boolean(requestedDocTypes['COG'] || requestedDocTypes['ACADEMIC_RECORD']);
  const isSoaRequested = Boolean(requestedDocTypes['SOA']);

  const isClarificationRequired = Boolean(
    !isNoActionRequired &&
    (details?.ssc_return_context ||
      details?.unresolved_compliance_requests?.some((r) =>
        ['Academic Clarification', 'Information Clarification', 'Other'].includes(r.request_type)
      ))
  );

  const isFormValid = Boolean(
    (!isCorRequested || files.cor) &&
    (!isCogRequested || files.cog) &&
    (!isSoaRequested || files.soa) &&
    (!isClarificationRequired || clarificationText.trim().length > 0)
  );

  const sanitizeUri = (uri: string) => {
    return Platform.OS === 'android' ? uri : uri.replace('file://', '');
  };

  const handleSubmitPress = () => {
    const missingDocs: string[] = [];
    if (isCorRequested && !files.cor) {
      missingDocs.push('Certificate of Registration (COR)');
    }
    if (isCogRequested && !files.cog) {
      missingDocs.push('Certificate of Grades (COG)');
    }
    if (isSoaRequested && !files.soa) {
      missingDocs.push('Statement of Account (SOA)');
    }
    if (isClarificationRequired && clarificationText.trim().length === 0) {
      missingDocs.push('Response / Clarification text');
    }

    if (missingDocs.length > 0) {
      Alert.alert(
        'All Required Documents Needed',
        `Please attach all requested replacement documents before submitting your compliance package.\n\nMissing:\n• ${missingDocs.join('\n• ')}`
      );
      return;
    }

    setSubmitError(null);
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    try {
      setSubmitting(true);
      setShowConfirmModal(false);
      setSubmitError(null);

      const formData = new FormData();

      if (clarificationText.trim() !== '') {
        formData.append('clarification_response', clarificationText.trim());
      }

      if (files.cor) {
        const corCompressed = await compressImageIfNeeded(files.cor);
        const corName = corCompressed.name || `enrollment_proof_${Date.now()}.pdf`;
        const corType = corCompressed.mimeType || (corCompressed as any).type || 'application/pdf';
        const corPayload = {
          uri: sanitizeUri(corCompressed.uri),
          name: corName,
          type: corType,
        } as any;
        formData.append('enrollment_proof', corPayload);
        formData.append('cor', corPayload);
      }

      if (files.cog) {
        const cogCompressed = await compressImageIfNeeded(files.cog);
        const cogName = cogCompressed.name || `academic_record_${Date.now()}.pdf`;
        const cogType = cogCompressed.mimeType || (cogCompressed as any).type || 'application/pdf';
        const cogPayload = {
          uri: sanitizeUri(cogCompressed.uri),
          name: cogName,
          type: cogType,
        } as any;
        formData.append('academic_record', cogPayload);
        formData.append('cog', cogPayload);
      }

      if (files.soa) {
        const soaCompressed = await compressImageIfNeeded(files.soa);
        const soaName = soaCompressed.name || `soa_${Date.now()}.pdf`;
        const soaType = soaCompressed.mimeType || (soaCompressed as any).type || 'application/pdf';
        formData.append('soa', {
          uri: sanitizeUri(soaCompressed.uri),
          name: soaName,
          type: soaType,
        } as any);
      }

      await submitCitizenComplianceResponse(formData);

      // Clear draft on successful submission
      const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
      const completedRenewalId = details?.renewal_id;
      if (activeUserId && completedRenewalId) {
        await FormDraftService.clearDraft('renewal_compliance', activeUserId, completedRenewalId).catch(() => {});
      }

      setSubmitSuccess(true);
    } catch (err: any) {
      console.warn('[RenewalComplianceScreen] submit error:', err);
      const isRateLimited =
        err?.status === 429 ||
        err?.statusCode === 429 ||
        /429|too many requests|rate limit/i.test(err?.message || '');

      if (isRateLimited) {
        Alert.alert(
          'Submission Rate Limit',
          "You've made multiple submission attempts. Please wait 60 seconds before trying again."
        );
        setSubmitError("You've made multiple submission attempts. Please wait 60 seconds before trying again.");
      } else {
        const message = err?.message || 'Failed to submit compliance response. Please try again.';
        Alert.alert('Submission Failed', message);
        setSubmitError(message);
      }
    } finally {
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


  return {
    router,
    isDarkMode,
    loading,
    setLoading,
    refreshing,
    details,
    fetchError,
    clarificationText,
    setClarificationText,
    files,
    showConfirmModal,
    setShowConfirmModal,
    submitting,
    submitError,
    submitSuccess,
    loadData,
    isNoActionRequired,
    isNonActionableError,
    onRefresh,
    handlePickDocument,
    isCorRequested,
    isCogRequested,
    isSoaRequested,
    isClarificationRequired,
    isFormValid,
    handleSubmitPress,
    handleConfirmSubmit,
    formatFileSize,
  };
}
