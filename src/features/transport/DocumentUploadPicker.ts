import * as DocumentPicker from 'expo-document-picker';

export interface UploadAsset {
  uri: string;
  fileName: string;
  mimeType: string;
  size?: number;
}

export type UploadPickerResult =
  | { canceled: true; assets: null }
  | { canceled: false; assets: UploadAsset[] };

const DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024;

export async function pickTransportDocument(
  identificationOnly = false,
): Promise<UploadPickerResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: identificationOnly ? DOCUMENT_MIME_TYPES.slice(0, 3) : DOCUMENT_MIME_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return { canceled: true, assets: null };
  const asset = result.assets[0];
  if (!asset) return { canceled: true, assets: null };
  if (typeof asset.size === 'number' && asset.size > MAX_DOCUMENT_BYTES) {
    throw new Error('Choose a document no larger than 8 MB.');
  }
  return {
    canceled: false,
    assets: [
      {
        uri: asset.uri,
        fileName: asset.name,
        mimeType: asset.mimeType || 'application/octet-stream',
        size: asset.size,
      },
    ],
  };
}
