import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  validateFileSize,
  DEFAULT_MAX_DOC_SIZE_MB,
  MAX_VIDEO_SIZE_MB,
} from '@/src/utils/fileValidation';
import {
  compressImageIfNeeded,
  isImageFile,
  validateDocumentClarity,
} from '@/src/utils/imageCompression';
import { isIdPhotoRequirement, pickSquareIdPhoto } from '@/src/utils/idPhotoPicker';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { AuthService } from '@/src/services/auth-service';
import { FormDraftService } from '@/src/services/form-draft-service';
import {
  downloadOrViewCitizenDocument,
  getMimeType,
} from '../../dashboard/api/citizenDocumentApi';
import {
  ApplicationComplianceData,
  ApplicationComplianceItem,
  fetchApplicationCompliance,
  submitApplicationComplianceReplacement,
} from '../api/newApplicantComplianceApi';

export interface SelectedComplianceFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

/**
 * Detect whether a compliance item targets a video requirement (e.g. Athletic/Arts audition or video declaration).
 */
export const isVideoRequirement = (item: ApplicationComplianceItem): boolean => {
  const targetDoc = item.target_document;
  const docCode = targetDoc?.document_code?.toUpperCase() || '';
  const docName = targetDoc?.document_name?.toUpperCase() || '';
  const reqTitle = item.requirement_title?.toUpperCase() || '';

  return (
    docCode.includes('VIDEO') ||
    docName.includes('VIDEO') ||
    reqTitle.includes('VIDEO')
  );
};

export function useComplianceForm() {
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [complianceData, setComplianceData] = useState<ApplicationComplianceData | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Record<number, SelectedComplianceFile>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [isSubmittingCompId, setIsSubmittingCompId] = useState<number | null>(null);
  const [actionLoadingDocKey, setActionLoadingDocKey] = useState<string | null>(null);

  // In-App Document Viewer state
  const [viewerModalVisible, setViewerModalVisible] = useState(false);
  const [viewerLocalUri, setViewerLocalUri] = useState<string | null>(null);
  const [viewerFilename, setViewerFilename] = useState('');
  const [viewerMimeType, setViewerMimeType] = useState('application/pdf');
  const [viewerTitle, setViewerTitle] = useState('');
  const [viewerRefNumber, setViewerRefNumber] = useState('');
  const [viewerStatus, setViewerStatus] = useState('');
  const [viewerDate, setViewerDate] = useState('');
  const hasHydratedRef = useRef<boolean>(false);

  const loadComplianceData = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchApplicationCompliance();
      setComplianceData(data);

      // Re-hydrate draft if available for this citizen & application_id
      const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
      const appId = data.application_id || 'current';
      if (activeUserId && !hasHydratedRef.current) {
        try {
          const draft = await FormDraftService.loadDraft<{
            selectedFiles: Record<number, SelectedComplianceFile>;
            notes?: Record<number, string>;
          }>('new_applicant_compliance', activeUserId, appId);

          if (draft && draft.selectedFiles && typeof draft.selectedFiles === 'object') {
            const restored: Record<number, SelectedComplianceFile> = {};
            for (const [compIdStr, file] of Object.entries(draft.selectedFiles)) {
              const compId = Number(compIdStr);
              if (file?.uri) {
                const exists = await FormDraftService.verifyFileExists(file.uri);
                if (exists) {
                  restored[compId] = file;
                }
              }
            }
            setSelectedFiles(restored);
            if (draft.notes) {
              setNotes(draft.notes);
            }
          }
        } catch (draftErr) {
          console.warn('[useComplianceForm] Draft restoration error:', draftErr);
        } finally {
          hasHydratedRef.current = true;
        }
      } else {
        hasHydratedRef.current = true;
      }
    } catch (err: any) {
      console.warn('[useComplianceForm] fetch error:', err);
      setError(sanitizeErrorMessage(err?.message, 'Unable to load application compliance requests.'));
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadComplianceData();
    }, [loadComplianceData])
  );

  // Auto-save compliance replacement draft to local storage (debounced by 500ms)
  useEffect(() => {
    if (!hasHydratedRef.current || !complianceData?.application_id) return;
    const activeUserId = AuthService.getCurrentUser()?.citizen_user_id;
    const appId = complianceData.application_id;
    if (!activeUserId || !appId) return;

    const hasFiles = Object.keys(selectedFiles).length > 0;
    if (!hasFiles) {
      FormDraftService.clearDraft('new_applicant_compliance', activeUserId, appId).catch(() => {});
      return;
    }

    const timer = setTimeout(() => {
      FormDraftService.saveDraft('new_applicant_compliance', activeUserId, appId, {
        selectedFiles,
        notes,
      }).catch((err) => {
        console.warn('[useComplianceForm] Draft save error:', err);
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [selectedFiles, notes, complianceData?.application_id]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadComplianceData();
  }, [loadComplianceData]);

  const handlePickDocument = async (item: ApplicationComplianceItem) => {
    const isVideo = isVideoRequirement(item);
    const isIdPhoto = isIdPhotoRequirement(item);
    const allowedTypes = isVideo
      ? ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/*']
      : ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    const maxLimitMb = isVideo ? MAX_VIDEO_SIZE_MB : DEFAULT_MAX_DOC_SIZE_MB;
    const docLabel = isVideo ? 'video replacement' : isIdPhoto ? '1x1 ID Photo' : 'replacement';

    try {
      if (isIdPhoto) {
        const photo = await pickSquareIdPhoto(item.target_document?.document_name || '1x1 ID Photo');
        if (!photo) return;
        setSelectedFiles((prev) => ({
          ...prev,
          [item.compliance_id]: {
            uri: photo.uri,
            name: photo.name,
            size: photo.size,
            mimeType: photo.mimeType,
          },
        }));
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: allowedTypes,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];

        // Guard for non-image files (PDFs) that exceed 10 MB limit
        if (!isVideo && !isImageFile(file)) {
          if (typeof file.size === 'number' && file.size > maxLimitMb * 1024 * 1024) {
            showAppDialog({
              title: 'File Too Large',
              message: 'Selected file exceeds the maximum 10MB limit. Please choose a smaller document.',
              tone: 'warning',
            });
            return;
          }
        }

        // Auto-compress image if exceeding 1.5MB (or undefined size)
        let processedFile = file;
        if (!isVideo && isImageFile(file)) {
          processedFile = await compressImageIfNeeded(file);

          // Assess document clarity via edge-contrast & entropy gradient variance
          const clarityResult = await validateDocumentClarity(processedFile.uri);
          if (clarityResult.isBlurry) {
            showAppDialog({
              title: 'Document May Be Blurry',
              message: `${clarityResult.recommendation}\n\nClarity Score: ${clarityResult.score}% (${clarityResult.rating}). Clear documents ensure faster automatic verification.`,
              tone: 'warning',
              primaryAction: { label: 'Proceed Anyway' },
            });
          }
        }

        // 10MB (docs) / 20MB (video) file size limit validation using shared utility
        const validation = validateFileSize(processedFile, maxLimitMb, docLabel);
        if (!validation.valid) {
          showAppDialog({
            title: 'File Too Large',
            message:
              validation.errorMessage ||
              `The selected ${docLabel} file exceeds the maximum limit of ${maxLimitMb}MB. Please choose a smaller file.`,
            tone: 'warning',
          });
          return;
        }

        setSelectedFiles((prev) => ({
          ...prev,
          [item.compliance_id]: {
            uri: processedFile.uri,
            name: processedFile.name,
            size: processedFile.size,
            mimeType: processedFile.mimeType || (isVideo ? 'video/mp4' : 'application/octet-stream'),
          },
        }));
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('different document picking in progress')) {
        return;
      }
      console.warn('[useComplianceForm] document picker error:', err);
      showAppDialog({
        title: 'Unable to Open File Picker',
        message: 'Please wait for the current file selection to finish, then try again.',
        tone: 'danger',
        icon: 'exclamationmark.triangle.fill',
      });
    }
  };

  const handleOriginalDocAction = async (
    docId: number,
    filename: string,
    mode: 'view' | 'download'
  ) => {
    const docKey = `orig_${docId}_${mode}`;
    setActionLoadingDocKey(docKey);
    try {
      const result = await downloadOrViewCitizenDocument('application', docId, filename, mode);
      if (mode === 'view' && result?.localUri) {
        setViewerLocalUri(result.localUri);
        setViewerFilename(result.filename);
        setViewerMimeType(result.mimeType || getMimeType(result.filename));
        setViewerTitle(filename || 'Original Submitted Document');
        setViewerRefNumber(`#${docId}`);
        setViewerStatus('Original Submission');
        setViewerDate('');
        setViewerModalVisible(true);
        return;
      }
    } catch (err: any) {
      console.warn('[handleOriginalDocAction] error:', err);
      showAppDialog({
        title: 'Unable to Process Document',
        message: sanitizeErrorMessage(err?.message, 'Please check your connection and try again.'),
        tone: 'danger',
      });
    } finally {
      setActionLoadingDocKey(null);
    }
  };

  const handleSubmitReplacement = async (item: ApplicationComplianceItem) => {
    const picked = selectedFiles[item.compliance_id];
    if (!picked) {
      showAppDialog({
        title: 'File Required',
        message: 'Please select a replacement file before submitting.',
        tone: 'warning',
      });
      return;
    }

    setIsSubmittingCompId(item.compliance_id);
    try {
      const targetDocId = item.target_document?.application_document_id || null;
      const fileToUpload =
        !isVideoRequirement(item) && isImageFile(picked)
          ? await compressImageIfNeeded(picked)
          : picked;

      const updatedData = await submitApplicationComplianceReplacement(
        item.compliance_id,
        {
          uri: fileToUpload.uri,
          name: fileToUpload.name,
          type: fileToUpload.mimeType || (isVideoRequirement(item) ? 'video/mp4' : 'application/pdf'),
        },
        targetDocId
      );

      setSelectedFiles((prev) => {
        const copy = { ...prev };
        delete copy[item.compliance_id];
        return copy;
      });

      setComplianceData(updatedData);
      showAppDialog({
        title: 'Replacement Submitted',
        message: 'Your replacement document has been submitted and is awaiting review.',
        tone: 'success',
        primaryAction: { label: 'Done' },
      });
    } catch (err: any) {
      console.warn('[handleSubmitReplacement] error:', err);
      const isRateLimited =
        err?.status === 429 ||
        err?.statusCode === 429 ||
        /429|too many requests|rate limit/i.test(err?.message || '');

      if (isRateLimited) {
        showAppDialog({
          title: 'Submission Rate Limit',
          message: "You've made multiple submission attempts. Please wait 60 seconds before trying again.",
          tone: 'warning',
        });
      } else {
        showAppDialog({
          title: 'Submission Failed',
          message: sanitizeErrorMessage(err?.message, 'Unable to submit replacement document. Please try again.'),
          tone: 'danger',
        });
      }
    } finally {
      setIsSubmittingCompId(null);
    }
  };

  const handleNoteChange = (complianceId: number, noteText: string) => {
    setNotes((prev) => ({
      ...prev,
      [complianceId]: noteText,
    }));
  };

  return {
    isLoading,
    setIsLoading,
    refreshing,
    error,
    complianceData,
    selectedFiles,
    setSelectedFiles,
    notes,
    handleNoteChange,
    isSubmittingCompId,
    actionLoadingDocKey,
    viewerModalVisible,
    setViewerModalVisible,
    viewerLocalUri,
    viewerFilename,
    viewerMimeType,
    viewerTitle,
    viewerRefNumber,
    viewerStatus,
    viewerDate,
    loadComplianceData,
    onRefresh,
    handlePickDocument,
    handleOriginalDocAction,
    handleSubmitReplacement,
    isVideoRequirement,
  };
}
