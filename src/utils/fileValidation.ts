// FILE SIZE VALIDATION (10MB STANDARD DOCS, 60MB VIDEO)

export const DEFAULT_MAX_DOC_SIZE_MB = 10;
export const MAX_VIDEO_SIZE_MB = 60;

export interface FileSizeValidationResult {
  valid: boolean;
  maxLimitMb: number;
  actualSizeBytes?: number;
  errorMessage?: string;
}

// CHECK IF PICKED FILE EXCEEDS MAX MB LIMIT
export function validateFileSize(
  file?: { size?: number; name?: string } | null,
  maxLimitMb: number = DEFAULT_MAX_DOC_SIZE_MB,
  documentLabel?: string
): FileSizeValidationResult {
  const maxSizeBytes = maxLimitMb * 1024 * 1024;
  const actualSize = file?.size;

  if (typeof actualSize === 'number' && actualSize > maxSizeBytes) {
    const label = documentLabel ? ` ${documentLabel}` : '';
    return {
      valid: false,
      maxLimitMb,
      actualSizeBytes: actualSize,
      errorMessage: `The selected${label} file exceeds the maximum limit of ${maxLimitMb}MB. Please choose a smaller file.`,
    };
  }

  return {
    valid: true,
    maxLimitMb,
    actualSizeBytes: actualSize,
  };
}
