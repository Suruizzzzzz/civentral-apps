import React from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { AppDialogConfig } from '@/src/components/ui/AppDialog';
import { validateFileSize } from '@/src/utils/fileValidation';
import { isIdPhotoRequirement, pickSquareIdPhoto } from '@/src/utils/idPhotoPicker';
import {
  compressImageIfNeeded,
  isImageFile,
  validateDocumentClarity,
  ClarityResult,
} from '@/src/utils/imageCompression';
import {
  ScholarshipProgram,
  ScholarshipRequiredDocument,
  validateCitizenDocument,
} from '../api/ScholarshipProgramApi';
import { SelectedFileState, DocumentValidationState } from './Step5DocumentUploads';

export const SUFFIX_OPTIONS = ['None', 'Jr.', 'Sr.', 'II', 'III', 'IV', 'V'];

export const extractPhoneDigits = (raw?: string | null): string => {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  const clean = digits.startsWith('63') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : digits;
  return clean.slice(0, 10);
};

export const formatPhoneNumber = (val: string): string => {
  if (!val) return '';
  if (val.length <= 3) return val;
  if (val.length <= 6) return `${val.slice(0, 3)} ${val.slice(3)}`;
  return `${val.slice(0, 3)} ${val.slice(3, 6)} ${val.slice(6, 10)}`;
};

export const parseCandidateId = (val: any): number | null => {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return !isNaN(val) && val > 0 ? val : null;
  if (Array.isArray(val)) return parseCandidateId(val[0]);
  if (typeof val === 'string') {
    const parsed = parseInt(val, 10);
    return !isNaN(parsed) && parsed > 0 ? parsed : null;
  }
  if (typeof val === 'object') {
    return parseCandidateId(val.program_id ?? val.id ?? val.programId);
  }
  return null;
};

export interface PickWizardDocumentContext {
  programId: number | null;
  program: ScholarshipProgram | null;
  docValidations: Record<string, DocumentValidationState>;
  setDocValidations: React.Dispatch<React.SetStateAction<Record<string, DocumentValidationState>>>;
  setFiles: React.Dispatch<React.SetStateAction<Record<string, SelectedFileState>>>;
  clearFieldError: (key: string) => void;
  showDialog?: (config: AppDialogConfig) => void;
}

export async function pickWizardDocument(
  doc: ScholarshipRequiredDocument,
  ctx: PickWizardDocumentContext
): Promise<void> {
  const { programId, program, docValidations, setDocValidations, setFiles, showDialog } = ctx;
  const notify = (title: string, message: string, tone: 'info' | 'warning' | 'danger' = 'warning', primaryLabel = 'Got it') => {
    if (showDialog) {
      showDialog({ title, message, tone, primaryAction: { label: primaryLabel } });
    } else {
      Alert.alert(title, message);
    }
  };
    const code = (doc.document_code || '').toUpperCase();
    const name = (doc.document_name || '').toUpperCase();
    const isVideo = code.includes('VIDEO') || name.includes('VIDEO');
    const isIdPhoto = isIdPhotoRequirement(doc);

    const docKey = doc.program_document_id
      ? `doc_${doc.program_document_id}`
      : `doc_${doc.document_requirement_id}`;

    if (docValidations[docKey]?.status === 'validating') {
      return;
    }

    const allowedTypes = isVideo
      ? ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/*']
      : ['application/pdf', 'image/jpeg', 'image/png'];

    const maxLimitMb = isVideo ? 60 : 10;

    try {
      let pickedAsset: DocumentPicker.DocumentPickerAsset | null = null;

      if (isIdPhoto) {
        const photo = await pickSquareIdPhoto(doc.document_name || '1x1 ID Photo');
        if (!photo) return;
        pickedAsset = {
          uri: photo.uri,
          name: photo.name,
          size: photo.size,
          mimeType: photo.mimeType,
          lastModified: Date.now(),
        };
      } else {
        const res = await DocumentPicker.getDocumentAsync({
          type: allowedTypes,
          copyToCacheDirectory: true,
        });
        if (!res.canceled && res.assets && res.assets.length > 0) {
          pickedAsset = res.assets[0];
        }
      }

      if (pickedAsset) {
        const asset = pickedAsset;

        if (!isIdPhoto) {
          const validation = validateFileSize(asset, maxLimitMb, doc.document_name);
          if (!validation.valid) {
            notify('File Too Large', validation.errorMessage || `The selected ${doc.document_name} file exceeds the maximum limit of ${maxLimitMb}MB. Please choose a smaller file.`, 'warning');
            return;
          }
        }

        let processedAsset = asset;
        let clarityResult: ClarityResult | undefined;

        if (!isVideo && !isIdPhoto && isImageFile(asset)) {
          const compressed = await compressImageIfNeeded(asset);
          processedAsset = {
            ...asset,
            uri: compressed.uri,
            name: compressed.name,
            size: compressed.size,
            mimeType: compressed.mimeType,
          };

          clarityResult = await validateDocumentClarity(processedAsset.uri);
          if (clarityResult.isBlurry) {
            notify(
              'Document May Be Blurry',
              `${clarityResult.recommendation}\n\nClarity Score: ${clarityResult.score}% (${clarityResult.rating}). Clear documents ensure faster automatic verification.`,
              'warning',
              'Proceed Anyway'
            );
          }
        }

        setDocValidations((prev) => {
          const next = { ...prev };
          delete next[docKey];
          return next;
        });

        setFiles((prev) => ({
          ...prev,
          [docKey]: {
            name: processedAsset.name,
            size: processedAsset.size,
            uri: processedAsset.uri,
            mimeType: processedAsset.mimeType,
            asset: processedAsset,
          },
        }));

        if (isVideo) {
          return;
        }

        setDocValidations((prev) => ({
          ...prev,
          [docKey]: {
            status: 'validating',
            clarity: clarityResult,
          },
        }));

        const programDocId = doc.program_document_id || doc.document_requirement_id || 0;
        const currentProgramId = programId || program?.program_id || 0;

        if (!programDocId || !currentProgramId) {
          setDocValidations((prev) => ({
            ...prev,
            [docKey]: {
              status: 'validated',
              result: 'INCONCLUSIVE',
              message: 'Automatic verification is unavailable. Your document can still be reviewed manually.',
              clarity: clarityResult,
            },
          }));
          return;
        }

        try {
          const validationResult = await validateCitizenDocument(
            processedAsset,
            programDocId,
            currentProgramId
          );

          if (validationResult) {
            setDocValidations((prev) => ({
              ...prev,
              [docKey]: {
                status: 'validated',
                result: validationResult.result,
                message: validationResult.message,
                expectedCode: validationResult.expected_document_code,
                detectedCode: validationResult.detected_document_code,
                confidence: validationResult.confidence,
                clarity: clarityResult,
              },
            }));
          } else {
            setDocValidations((prev) => ({
              ...prev,
              [docKey]: {
                status: 'validated',
                result: 'INCONCLUSIVE',
                message: 'Automatic verification is unavailable. Your document can still be reviewed manually.',
                clarity: clarityResult,
              },
            }));
          }
        } catch (validationErr) {
          console.error('[NewApplicantApplicationScreen] OCR validation error:', validationErr);
          setDocValidations((prev) => ({
            ...prev,
            [docKey]: {
              status: 'validated',
              result: 'INCONCLUSIVE',
              message: 'Automatic verification is unavailable. Your document can still be reviewed manually.',
              clarity: clarityResult,
            },
          }));
        }
      }
    } catch (err) {
      console.error('[NewApplicantApplicationScreen] document picker error:', err);
      notify('Error', 'Unable to pick document. Please try again.', 'danger');
    }
}
