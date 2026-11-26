import { getEducationAuthHeaders, handleEducationResponse } from '@/src/services/education-auth-helper';
import { enforceHttpsUrl, fetchWithTimeoutAndRetry } from '@/src/services/api-client';
import { EDUCATION_API_BASE_URL } from '../../new-applicant/api/ScholarshipProgramApi';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert, Platform } from 'react-native';

function getPersistentDocDir(): string {
  const base = FileSystem.documentDirectory || FileSystem.cacheDirectory || '';
  return `${base}civentral_docs/`;
}

async function ensurePersistentDocDir(): Promise<string> {
  const dir = getPersistentDocDir();
  if (!dir) return '';
  try {
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    }
  } catch {}
  return dir;
}

async function getPersistentDocUri(safeFilename: string): Promise<string> {
  const dir = await ensurePersistentDocDir();
  return `${dir}${safeFilename}`;
}

export interface CitizenApplicationDocumentItem {
  document_id: number;
  document_code: string;
  document_name: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  status: string;
  submitted_at: string;
  application_code: string;
  application_id: number;
  certificate_id?: number | null;
  certificate_number?: string | null;
  certificate_status?: string | null;
  validation_result?: string | null;
  review_remarks?: string | null;
}

export interface CitizenRenewalDocumentItem {
  renewal_document_id: number;
  document_type: 'COR' | 'COG' | 'SOA' | string;
  document_name: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  validation_status: string;
  submission_status: string;
  review_remarks?: string | null;
  submitted_at: string;
  renewal_code: string;
  renewal_period: string;
  replaced_document_id?: number | null;
}

export interface CitizenOfficialDocumentItem {
  type: 'SCHOLARSHIP_CERTIFICATE' | 'SCHOLARSHIP_CONTRACT' | 'SWORN_UNDERTAKING' | 'RENEWAL_CERTIFICATE' | string;
  id: number;
  title: string;
  document_number: string;
  status: string;
  date: string;
  period?: string;
  original_filename: string;
  mime_type: string;
}

export interface CitizenScholarshipDocumentsData {
  application_documents: CitizenApplicationDocumentItem[];
  renewal_documents: CitizenRenewalDocumentItem[];
}

export interface CitizenOfficialDocumentsData {
  initial_documents: CitizenOfficialDocumentItem[];
  renewal_documents: CitizenOfficialDocumentItem[];
}

export interface CitizenScholarshipDocumentsResponse {
  status: 'success' | 'error';
  message: string;
  data: CitizenScholarshipDocumentsData | null;
}

export interface CitizenOfficialDocumentsResponse {
  status: 'success' | 'error';
  message: string;
  data: CitizenOfficialDocumentsData | null;
}

export interface CitizenDocumentActionResult {
  success: boolean;
  localUri: string;
  filename: string;
  mimeType: string;
}

export function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return 'application/pdf';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

export async function validateFileIntegrity(localUri: string, mimeType: string): Promise<boolean> {
  try {
    const fileInfo = await FileSystem.getInfoAsync(localUri);
    if (!fileInfo.exists || !fileInfo.size) {
      return false;
    }

    const isPdf = mimeType === 'application/pdf' || localUri.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      // Real PDF must be at least 1024 bytes (1 KB)
      if (fileInfo.size < 1024) {
        console.warn(`[validateFileIntegrity] PDF too small (${fileInfo.size} bytes): ${localUri}`);
        return false;
      }
      // Check magic header %PDF-
      const header = await FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.UTF8,
        length: 5,
        position: 0,
      });
      if (!header.startsWith('%PDF-')) {
        console.warn(`[validateFileIntegrity] Corrupted PDF magic header ("${header}") in: ${localUri}`);
        return false;
      }
    } else {
      if (fileInfo.size < 100) {
        return false;
      }
    }

    return true;
  } catch (err) {
    console.warn(`[validateFileIntegrity] Error checking ${localUri}:`, err);
    return false;
  }
}

export async function invalidateDocumentCache(filename: string): Promise<void> {
  try {
    const candidates = [
      `${getPersistentDocDir()}${filename}`,
      `${FileSystem.cacheDirectory}${filename}`,
    ];
    for (const uri of candidates) {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    }
  } catch (err) {
    console.warn(`[invalidateDocumentCache] Error deleting cache for ${filename}:`, err);
  }
}

export async function fetchCitizenScholarshipDocuments(): Promise<CitizenScholarshipDocumentsData> {
  const headers = await getEducationAuthHeaders({
    'Content-Type': 'application/json',
  });

  const res = await fetchWithTimeoutAndRetry(
    `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-documents`,
    { headers },
    { timeoutMs: 20000, maxRetries: 2 }
  );

  if (res.status === 401) {
    await handleEducationResponse(res);
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch citizen documents (HTTP ${res.status})`);
  }

  const json: CitizenScholarshipDocumentsResponse = await res.json();
  if (json.status !== 'success' || !json.data) {
    throw new Error(json.message || 'Unable to retrieve citizen scholarship documents.');
  }

  return json.data;
}

export async function fetchCitizenOfficialDocuments(): Promise<CitizenOfficialDocumentsData> {
  const headers = await getEducationAuthHeaders({
    'Content-Type': 'application/json',
  });

  const res = await fetchWithTimeoutAndRetry(
    `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-official-documents`,
    { headers },
    { timeoutMs: 20000, maxRetries: 2 }
  );

  if (res.status === 401) {
    await handleEducationResponse(res);
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch official documents (HTTP ${res.status})`);
  }

  const json: CitizenOfficialDocumentsResponse = await res.json();
  if (json.status !== 'success' || !json.data) {
    throw new Error(json.message || 'Unable to retrieve official scholarship documents.');
  }

  return json.data;
}

async function downloadOrViewCachedDocument({
  fileUrl,
  safeFilename,
  mimeType,
  mode,
  label,
}: {
  fileUrl: string;
  safeFilename: string;
  mimeType: string;
  mode: 'view' | 'download';
  label: string;
}): Promise<CitizenDocumentActionResult> {
  const headers = await getEducationAuthHeaders();
  const persistentUri = await getPersistentDocUri(safeFilename);
  const hasCachedFile = await validateFileIntegrity(persistentUri, mimeType).catch(() => false);

  // Serve cached local PDF immediately in view mode so offline re-opening works
  if (mode === 'view' && hasCachedFile) {
    return {
      success: true,
      localUri: persistentUri,
      filename: safeFilename,
      mimeType,
    };
  }

  const downloadUri = `${persistentUri}.tmp`;
  let downloadResult: FileSystem.FileSystemDownloadResult;
  try {
    const safeRemoteUrl = enforceHttpsUrl(fileUrl);
    downloadResult = await Promise.race([
      FileSystem.downloadAsync(safeRemoteUrl, downloadUri, { headers }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Document download timed out.')), 35000)
      ),
    ]);
  } catch (networkErr: any) {
    await FileSystem.deleteAsync(downloadUri, { idempotent: true }).catch(() => {});
    if (hasCachedFile) {
      if (mode === 'download') {
        await handlePermanentDownload(persistentUri, safeFilename);
      }
      return {
        success: true,
        localUri: persistentUri,
        filename: safeFilename,
        mimeType,
      };
    }
    throw networkErr;
  }

  if (downloadResult.status === 401) {
    await FileSystem.deleteAsync(downloadUri, { idempotent: true }).catch(() => {});
    await handleEducationResponse(new Response(null, { status: 401 }));
  }

  if (downloadResult.status !== 200) {
    await FileSystem.deleteAsync(downloadUri, { idempotent: true }).catch(() => {});
    if (hasCachedFile) {
      return {
        success: true,
        localUri: persistentUri,
        filename: safeFilename,
        mimeType,
      };
    }
    throw new Error(`Unable to fetch ${label} (HTTP ${downloadResult.status}).`);
  }

  const isValidDownloaded = await validateFileIntegrity(downloadUri, mimeType);
  if (!isValidDownloaded) {
    await FileSystem.deleteAsync(downloadUri, { idempotent: true }).catch(() => {});
    throw new Error(`Downloaded ${label} is invalid or corrupted.`);
  }

  await FileSystem.deleteAsync(persistentUri, { idempotent: true }).catch(() => {});
  await FileSystem.moveAsync({ from: downloadUri, to: persistentUri });

  if (mode === 'download') {
    await handlePermanentDownload(persistentUri, safeFilename);
  }

  return {
    success: true,
    localUri: persistentUri,
    filename: safeFilename,
    mimeType,
  };
}

export async function downloadOrViewCitizenDocument(
  docType: 'application' | 'renewal',
  docId: number,
  originalFilename: string,
  mode: 'view' | 'download'
): Promise<CitizenDocumentActionResult> {
  const endpointPath = docType === 'application' ? 'application' : 'renewal';
  const queryParam = mode === 'download' ? '?download=1' : '';
  const fileUrl = `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-documents/${endpointPath}/${docId}/file${queryParam}`;
  const safeFilename = originalFilename
    ? originalFilename.replace(/[^a-zA-Z0-9_.-]/g, '_')
    : `document_${docId}.png`;

  return downloadOrViewCachedDocument({
    fileUrl,
    safeFilename,
    mimeType: getMimeType(safeFilename),
    mode,
    label: 'document',
  });
}

export async function downloadOrViewCitizenInitialCertificate(
  applicationId: number,
  certNumber: string,
  mode: 'view' | 'download'
): Promise<CitizenDocumentActionResult> {
  const queryParam = mode === 'download' ? '?download=1' : '';
  const fileUrl = `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-documents/initial-certificate/${applicationId}/file${queryParam}`;
  const safeFilename = certNumber
    ? `Certificate_${certNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
    : `Certificate_${applicationId}.pdf`;

  return downloadOrViewCachedDocument({
    fileUrl,
    safeFilename,
    mimeType: 'application/pdf',
    mode,
    label: 'certificate PDF',
  });
}

export async function downloadOrViewCitizenContract(
  applicationId: number,
  docNumber: string,
  mode: 'view' | 'download'
): Promise<CitizenDocumentActionResult> {
  const queryParam = mode === 'download' ? '?download=1' : '';
  const fileUrl = `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-documents/contract/${applicationId}/file${queryParam}`;
  const safeFilename = docNumber
    ? `Scholarship-Agreement-${docNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
    : `Contract_${applicationId}.pdf`;

  return downloadOrViewCachedDocument({
    fileUrl,
    safeFilename,
    mimeType: 'application/pdf',
    mode,
    label: 'contract PDF',
  });
}

export async function downloadOrViewCitizenUndertaking(
  applicationId: number,
  docNumber: string,
  mode: 'view' | 'download'
): Promise<CitizenDocumentActionResult> {
  const queryParam = mode === 'download' ? '?download=1' : '';
  const fileUrl = `${EDUCATION_API_BASE_URL}/education/citizen/scholarship-documents/undertaking/${applicationId}/file${queryParam}`;
  const safeFilename = docNumber
    ? `Sworn-Undertaking-${docNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
    : `Undertaking_${applicationId}.pdf`;

  return downloadOrViewCachedDocument({
    fileUrl,
    safeFilename,
    mimeType: 'application/pdf',
    mode,
    label: 'undertaking PDF',
  });
}

export async function downloadOrViewCitizenRenewalCertificate(
  renewalId: number,
  certNumber: string,
  mode: 'view' | 'download'
): Promise<CitizenDocumentActionResult> {
  const queryParam = mode === 'download' ? '?download=1' : '';
  const fileUrl = `${EDUCATION_API_BASE_URL}/scholarship-renewals/citizen/certificate/${renewalId}/pdf${queryParam}`;
  const safeFilename = certNumber
    ? `Renewal_Certificate_${certNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
    : `Renewal_Certificate_${renewalId}.pdf`;

  return downloadOrViewCachedDocument({
    fileUrl,
    safeFilename,
    mimeType: 'application/pdf',
    mode,
    label: 'renewal certificate PDF',
  });
}

export async function handlePermanentDownload(tempCacheUri: string, filename: string): Promise<void> {
  if (Platform.OS === 'android') {
    const { StorageAccessFramework } = FileSystem;
    try {
      const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permissions.granted) {
        const base64Data = await FileSystem.readAsStringAsync(tempCacheUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const mimeType = getMimeType(filename);
        const createdFileUri = await StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          filename,
          mimeType
        );
        await StorageAccessFramework.writeAsStringAsync(createdFileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        Alert.alert('Download Complete', 'Document downloaded successfully.');
      } else {
        Alert.alert('Download Cancelled', 'Folder permission was not granted.');
      }
    } catch (safErr: any) {
      console.warn('[handlePermanentDownload] SAF error, falling back to document directory:', safErr);
      const targetDocUri = `${FileSystem.documentDirectory}${filename}`;
      await FileSystem.copyAsync({ from: tempCacheUri, to: targetDocUri });
      Alert.alert('Download Complete', 'Document downloaded successfully.');
    }
  } else {
    const targetDocUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.copyAsync({ from: tempCacheUri, to: targetDocUri });
    Alert.alert('Download Complete', 'Document downloaded successfully.');
  }
}
