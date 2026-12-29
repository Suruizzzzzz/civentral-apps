import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { validateFileSize } from './fileValidation';

export const MAX_ID_PHOTO_SIZE_MB = 5;
export const ID_PHOTO_MIN_RATIO = 0.85;
export const ID_PHOTO_MAX_RATIO = 1.15;
export const ID_PHOTO_MAX_DIMENSION = 600;
export const ID_PHOTO_JPEG_QUALITY = 0.85;

export type IdPhotoRequirementInput =
  | string
  | null
  | undefined
  | {
      document_code?: string | null;
      document_name?: string | null;
      requirement_title?: string | null;
      target_document?: {
        document_code?: string | null;
        document_name?: string | null;
      } | null;
    };

/**
 * Determine whether a document requirement or compliance item is a 1x1 ID Photo requirement.
 */
export function isIdPhotoRequirement(docOrCode: IdPhotoRequirementInput): boolean {
  if (!docOrCode) return false;
  if (typeof docOrCode === 'string') {
    const upper = docOrCode.toUpperCase();
    return upper.includes('ID_PHOTO_1X1') || upper.includes('ID_PHOTO') || upper.includes('1X1');
  }

  const candidates = [
    docOrCode.document_code,
    docOrCode.document_name,
    docOrCode.requirement_title,
    docOrCode.target_document?.document_code,
    docOrCode.target_document?.document_name,
  ];

  return candidates.some((val) => {
    const upper = String(val || '').toUpperCase();
    return upper.includes('ID_PHOTO_1X1') || upper.includes('ID_PHOTO') || upper.includes('1X1');
  });
}

export interface PickedIdPhotoResult {
  uri: string;
  name: string;
  size?: number;
  mimeType: 'image/jpeg' | 'image/png';
  width?: number;
  height?: number;
}

/**
 * Launch the square 1:1 image picker and enforce JPEG/PNG, 5 MB max size, and 1:1 aspect ratio.
 * Returns null if cancelled or validation fails (with user-friendly alert shown).
 */
export async function pickSquareIdPhoto(
  documentLabel: string = '1x1 ID Photo'
): Promise<PickedIdPhotoResult | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert(
      'Permission Required',
      'Please allow photo library access so you can select your 1x1 ID Photo.'
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.9,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const rawMime = String(asset.mimeType || '').toLowerCase();
  const uriLower = String(asset.uri || '').toLowerCase();

  let normalizedMime: 'image/jpeg' | 'image/png' | null = null;
  if (rawMime === 'image/png' || (!rawMime && uriLower.endsWith('.png'))) {
    normalizedMime = 'image/png';
  } else if (
    rawMime === 'image/jpeg' ||
    rawMime === 'image/jpg' ||
    (!rawMime && (uriLower.endsWith('.jpg') || uriLower.endsWith('.jpeg')))
  ) {
    normalizedMime = 'image/jpeg';
  }

  if (!normalizedMime) {
    Alert.alert(
      'Invalid File Format',
      `${documentLabel} must be a JPEG or PNG image (PDFs and other formats are not allowed).`
    );
    return null;
  }

  const sizeBytes = typeof asset.fileSize === 'number' ? asset.fileSize : undefined;
  const fallbackName =
    asset.fileName ||
    `id-photo-1x1.${normalizedMime === 'image/png' ? 'png' : 'jpg'}`;

  const sizeCheck = validateFileSize(
    { size: sizeBytes, name: fallbackName },
    MAX_ID_PHOTO_SIZE_MB,
    documentLabel
  );
  if (!sizeCheck.valid) {
    Alert.alert(
      'File Too Large',
      sizeCheck.errorMessage ||
        `${documentLabel} exceeds the maximum limit of ${MAX_ID_PHOTO_SIZE_MB}MB. Please choose a smaller image.`
    );
    return null;
  }

  if (
    typeof asset.width === 'number' &&
    typeof asset.height === 'number' &&
    asset.width > 0 &&
    asset.height > 0
  ) {
    const ratio = asset.width / asset.height;
    if (ratio < ID_PHOTO_MIN_RATIO || ratio > ID_PHOTO_MAX_RATIO) {
      Alert.alert(
        'Square Photo Required',
        `${documentLabel} must be a square 1:1 photo (selected image is ${asset.width}x${asset.height}px). Please crop it to a 1:1 square.`
      );
      return null;
    }
  }

  let finalUri = asset.uri;
  let finalName = fallbackName;
  let finalSize = sizeBytes;
  let finalMime: 'image/jpeg' | 'image/png' = normalizedMime;
  let finalWidth = asset.width;
  let finalHeight = asset.height;

  try {
    const actions: ImageManipulator.Action[] = [];
    if (
      typeof asset.width !== 'number' ||
      typeof asset.height !== 'number' ||
      asset.width <= 0 ||
      asset.height <= 0
    ) {
      actions.push({ resize: { width: ID_PHOTO_MAX_DIMENSION } });
    } else if (asset.width > ID_PHOTO_MAX_DIMENSION || asset.height > ID_PHOTO_MAX_DIMENSION) {
      if (asset.width >= asset.height) {
        actions.push({ resize: { width: ID_PHOTO_MAX_DIMENSION } });
      } else {
        actions.push({ resize: { height: ID_PHOTO_MAX_DIMENSION } });
      }
    }

    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      actions,
      {
        compress: ID_PHOTO_JPEG_QUALITY,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    finalUri = manipulated.uri;
    finalMime = 'image/jpeg';
    finalWidth = manipulated.width;
    finalHeight = manipulated.height;
    finalName = finalName.replace(/\.[^/.]+$/, '') + '.jpg';
    if (!finalName.toLowerCase().endsWith('.jpg')) {
      finalName = `${finalName}.jpg`;
    }

    try {
      const info = await FileSystem.getInfoAsync(manipulated.uri);
      if (info.exists && typeof (info as any).size === 'number') {
        finalSize = (info as any).size;
      }
    } catch {
      // Retain original size estimate if FileSystem size check fails
    }
  } catch (err) {
    console.warn('[pickSquareIdPhoto] Image manipulation failed, falling back to original:', err);
  }

  return {
    uri: finalUri,
    name: finalName,
    size: finalSize,
    mimeType: finalMime,
    width: finalWidth,
    height: finalHeight,
  };
}
