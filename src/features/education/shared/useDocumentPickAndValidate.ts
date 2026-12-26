import { useCallback, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { DEFAULT_MAX_DOC_SIZE_MB, validateFileSize } from '@/src/utils/fileValidation';
import { pickSquareIdPhoto } from '@/src/utils/idPhotoPicker';
import {
  ClarityResult,
  compressImageIfNeeded,
  isImageFile,
  validateDocumentClarity,
} from '@/src/utils/imageCompression';

export interface PickedDocumentFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
  asset?: DocumentPicker.DocumentPickerAsset;
}

export interface PickValidateNotifyPayload {
  title: string;
  message: string;
  tone?: 'info' | 'warning' | 'danger';
  primaryLabel?: string;
}

export interface PickAndValidateOptions {
  allowedTypes?: string[];
  maxLimitMb?: number;
  docLabel?: string;
  isVideo?: boolean;
  isIdPhoto?: boolean;
  idPhotoLabel?: string;
  compressImages?: boolean;
  checkClarity?: boolean;
  fallbackMimeType?: string;
  pickerErrorTitle?: string;
  pickerErrorMessage?: string;
  onNotify?: (payload: PickValidateNotifyPayload) => void;
}

export interface PickAndValidateResult {
  file: PickedDocumentFile;
  clarity?: ClarityResult;
}

function defaultNotify(payload: PickValidateNotifyPayload): void {
  showAppDialog({
    title: payload.title,
    message: payload.message,
    tone: payload.tone || 'warning',
    ...(payload.primaryLabel ? { primaryAction: { label: payload.primaryLabel } } : {}),
  });
}

export function isDuplicatePickerError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return msg.includes('different document picking in progress');
}

/**
 * Shared DocumentPicker + image compression + clarity + size validation helper.
 * Safe for both hooks and standalone async handlers.
 */
export async function pickAndValidateDocument(
  options: PickAndValidateOptions = {}
): Promise<PickAndValidateResult | null> {
  const {
    allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'],
    maxLimitMb = DEFAULT_MAX_DOC_SIZE_MB,
    docLabel = 'document',
    isVideo = false,
    isIdPhoto = false,
    idPhotoLabel,
    compressImages = true,
    checkClarity = true,
    fallbackMimeType,
    pickerErrorTitle = 'File Selection Failed',
    pickerErrorMessage = 'Could not select the specified file.',
    onNotify = defaultNotify,
  } = options;

  try {
    let pickedAsset: DocumentPicker.DocumentPickerAsset | null = null;

    if (isIdPhoto) {
      const photo = await pickSquareIdPhoto(idPhotoLabel || docLabel || '1x1 ID Photo');
      if (!photo) return null;
      return {
        file: {
          uri: photo.uri,
          name: photo.name,
          size: photo.size,
          mimeType: photo.mimeType,
          asset: {
            uri: photo.uri,
            name: photo.name,
            size: photo.size,
            mimeType: photo.mimeType,
            lastModified: Date.now(),
          },
        },
      };
    }

    const res = await DocumentPicker.getDocumentAsync({
      type: allowedTypes,
      copyToCacheDirectory: true,
    });

    if (res.canceled || !res.assets || res.assets.length === 0) {
      return null;
    }

    pickedAsset = res.assets[0];

    // Pre-compress guard for oversized non-image documents (e.g. PDFs / videos)
    if ((isVideo || !isImageFile(pickedAsset)) && typeof pickedAsset.size === 'number') {
      if (pickedAsset.size > maxLimitMb * 1024 * 1024) {
        const preValidation = validateFileSize(pickedAsset, maxLimitMb, docLabel);
        onNotify({
          title: 'File Too Large',
          message:
            preValidation.errorMessage ||
            `Selected ${docLabel} exceeds the maximum limit of ${maxLimitMb}MB. Please choose a smaller file.`,
          tone: 'warning',
        });
        return null;
      }
    }

    let processedAsset = pickedAsset;
    let clarity: ClarityResult | undefined;

    if (!isVideo && compressImages && isImageFile(pickedAsset)) {
      const compressed = await compressImageIfNeeded(pickedAsset);
      processedAsset = {
        ...pickedAsset,
        uri: compressed.uri,
        name: compressed.name,
        size: compressed.size,
        mimeType: compressed.mimeType,
      };

      if (checkClarity) {
        clarity = await validateDocumentClarity(processedAsset.uri);
        if (clarity.isBlurry) {
          onNotify({
            title: 'Document May Be Blurry',
            message: `${clarity.recommendation}\n\nClarity Score: ${clarity.score}% (${clarity.rating}). Clear documents ensure faster automatic verification.`,
            tone: 'warning',
            primaryLabel: 'Proceed Anyway',
          });
        }
      }
    }

    const sizeValidation = validateFileSize(processedAsset, maxLimitMb, docLabel);
    if (!sizeValidation.valid) {
      onNotify({
        title: 'File Too Large',
        message:
          sizeValidation.errorMessage ||
          `The selected ${docLabel} file exceeds the maximum limit of ${maxLimitMb}MB. Please choose a smaller file.`,
        tone: 'warning',
      });
      return null;
    }

    return {
      file: {
        uri: processedAsset.uri,
        name: processedAsset.name,
        size: processedAsset.size,
        mimeType:
          processedAsset.mimeType ||
          fallbackMimeType ||
          (isVideo ? 'video/mp4' : undefined),
        asset: processedAsset,
      },
      clarity,
    };
  } catch (err: any) {
    if (isDuplicatePickerError(err)) {
      return null;
    }
    console.warn('[pickAndValidateDocument] picker error:', err);
    onNotify({
      title: pickerErrorTitle,
      message: sanitizeErrorMessage(err?.message, pickerErrorMessage),
      tone: 'danger',
    });
    return null;
  }
}

/**
 * React hook wrapping `pickAndValidateDocument` with an in-flight lock (`isPickingRef`)
 * and active slot state (`pickingSlot`) to prevent double-tap picker rejections.
 */
export function useDocumentPickAndValidate<TSlot extends string = string>() {
  const isPickingRef = useRef<boolean>(false);
  const [pickingSlot, setPickingSlot] = useState<TSlot | null>(null);

  const pickDocument = useCallback(
    async (
      slotKey: TSlot,
      options: PickAndValidateOptions = {},
      blocked?: boolean
    ): Promise<PickAndValidateResult | null> => {
      if (isPickingRef.current || blocked) {
        return null;
      }
      isPickingRef.current = true;
      setPickingSlot(slotKey);
      try {
        return await pickAndValidateDocument(options);
      } finally {
        isPickingRef.current = false;
        setPickingSlot(null);
      }
    },
    []
  );

  return {
    isPickingRef,
    pickingSlot,
    pickDocument,
  };
}
