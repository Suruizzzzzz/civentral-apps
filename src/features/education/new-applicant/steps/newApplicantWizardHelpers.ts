import React from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { AppDialogConfig } from '@/src/components/ui/AppDialog';
import { isIdPhotoRequirement } from '@/src/utils/idPhotoPicker';
import { pickAndValidateDocument } from '../../shared/useDocumentPickAndValidate';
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

    const picked = await pickAndValidateDocument({
      allowedTypes,
      maxLimitMb,
      docLabel: doc.document_name,
      isVideo,
      isIdPhoto,
      idPhotoLabel: doc.document_name || '1x1 ID Photo',
      pickerErrorTitle: 'Error',
      pickerErrorMessage: 'Unable to pick document. Please try again.',
      onNotify: ({ title, message, tone, primaryLabel }) =>
        notify(title, message, tone || 'warning', primaryLabel || 'Got it'),
    });

    if (picked) {
      const processedAsset: DocumentPicker.DocumentPickerAsset = picked.file.asset || {
        uri: picked.file.uri,
        name: picked.file.name,
        size: picked.file.size,
        mimeType: picked.file.mimeType,
        lastModified: Date.now(),
      };
      const clarityResult = picked.clarity;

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
}
