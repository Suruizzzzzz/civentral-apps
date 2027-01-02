import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CircleCheck, Info, TriangleAlert } from 'lucide-react-native';
import { ClarityResult } from '@/src/utils/imageCompression';

export interface OcrValidationState {
  status: 'idle' | 'checking' | 'validating' | 'validated' | 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE' | 'error';
  result?: 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE';
  detected_type?: string;
  detectedCode?: string | null;
  expectedCode?: string;
  confidence?: number;
  message?: string;
  advisoryReason?: string;
  clarity?: ClarityResult;
}

export interface OcrValidationBadgeProps {
  validation?: OcrValidationState | null;
  label?: string;
  docCode?: string | null;
  expectedLabel?: string;
  hasFile?: boolean;
  isDarkMode?: boolean;
  compact?: boolean;
  inconclusiveHelper?: string;
  onPickDocument?: () => void;
}

function resolveVerifiedBannerText(
  validation: OcrValidationState,
  docCode?: string | null,
  targetLabel?: string
): string {
  const candidates = [
    validation.detectedCode,
    validation.detected_type,
    validation.expectedCode,
    docCode,
  ]
    .filter(Boolean)
    .map((c) => String(c).toUpperCase().trim());

  const has = (tokens: string[]) => candidates.some((c) => tokens.includes(c));

  if (has(['ACADEMIC_DISTINCTION_PROOF'])) {
    return 'Verified • Academic Distinction confirmed';
  }
  if (has(['ENROLLMENT_PROOF', 'COR'])) {
    return 'Verified • Certificate of Registration (COR) matched';
  }
  if (has(['COG', 'ACADEMIC_RECORD', 'FORM_137_138'])) {
    return 'Verified • Certificate of Grades matched';
  }
  if (has(['TOR'])) {
    return 'Verified • Transcript of Records matched';
  }
  if (has(['SOA', 'STATEMENT_OF_ACCOUNT'])) {
    return 'Verified • Statement of Account matched';
  }
  if (has(['SCHOOL_ID', 'BOUNDED_ID'])) {
    return 'Verified • School ID matched';
  }
  if (has(['CIVENTRAL_CITIZEN_ID'])) {
    return 'Verified • Citizen ID matched';
  }
  if (has(['BARANGAY_RESIDENCY'])) {
    return 'Verified • Barangay Residency confirmed';
  }
  if (has(['FINANCIAL_VULNERABILITY_PROOF', 'INDIGENCY', 'BARANGAY_INDIGENCY', 'INCOME_FINANCIAL_PROOF'])) {
    return 'Verified • Financial document confirmed';
  }
  if (has(['EMPLOYMENT_PROOF'])) {
    return 'Verified • Employment proof confirmed';
  }
  if (has(['HEAD_RECOMMENDATION'])) {
    return 'Verified • Endorsement confirmed';
  }
  if (has(['DUTIES_RESPONSIBILITIES_PROOF'])) {
    return 'Verified • Duties document confirmed';
  }
  if (has(['COURSE_TRAINING_CURRICULUM'])) {
    return 'Verified • Curriculum matched';
  }
  if (has(['SPORTS_ARTS_PROOF'])) {
    return 'Verified • Achievement proof confirmed';
  }
  if (has(['LEADERSHIP_PROOF'])) {
    return 'Verified • Leadership proof confirmed';
  }
  if (has(['SPECIALIZED_TRACK_PROOF'])) {
    return 'Verified • Track certification confirmed';
  }
  if (has(['ID_PHOTO_1X1'])) {
    return 'Verified • 1x1 ID photo confirmed';
  }

  return targetLabel ? `Verified • ${targetLabel} matched` : 'Verified • Document matched';
}

function resolveAdvisoryBannerText(
  validation: OcrValidationState,
  isMismatch: boolean,
  docCode?: string | null
): string {
  const raw = (validation.advisoryReason || validation.message || '')
    .replace(/\s+/g, ' ')
    .replace(/^(?:Possible Mismatch|Inconclusive)\s*[•:\-]\s*/i, '')
    .trim();

  if (isMismatch) {
    if (raw) {
      return `Possible Mismatch • ${raw}`;
    }
    if (validation.detectedCode) {
      const target = validation.expectedCode || docCode || 'expected document';
      return `Possible Mismatch • Detected ${validation.detectedCode} instead of ${target}`;
    }
    return 'Possible Mismatch • Please check file';
  }

  if (raw) {
    return `Inconclusive • ${raw}`;
  }
  return 'Inconclusive • Reviewing manually';
}

export function OcrValidationBadge({
  validation,
  label,
  docCode,
  expectedLabel,
  hasFile,
  isDarkMode = false,
  inconclusiveHelper,
}: OcrValidationBadgeProps) {
  if (hasFile !== undefined && !hasFile) return null;
  if (!validation || validation.status === 'idle') return null;

  const targetLabel = label || expectedLabel;
  const isChecking = validation.status === 'checking' || validation.status === 'validating';
  const isMatch = validation.status === 'MATCH' || (validation.status === 'validated' && validation.result === 'MATCH');
  const isMismatch = validation.status === 'MISMATCH' || (validation.status === 'validated' && validation.result === 'MISMATCH');
  const isInconclusive =
    validation.status === 'INCONCLUSIVE' ||
    validation.status === 'error' ||
    (validation.status === 'validated' && validation.result === 'INCONCLUSIVE');

  if (isChecking) {
    return (
      <View
        style={[
          styles.banner,
          styles.checkingBox,
          isDarkMode && { backgroundColor: '#0F243A', borderColor: '#1E3A8A' },
        ]}
      >
        <ActivityIndicator size="small" color={isDarkMode ? '#60A5FA' : '#1E3A8A'} />
        <Text
          numberOfLines={1}
          style={[styles.checkingText, isDarkMode && { color: '#93C5FD' }]}
        >
          Checking document...
        </Text>
      </View>
    );
  }

  if (isMatch) {
    const matchText = resolveVerifiedBannerText(validation, docCode, targetLabel);

    return (
      <View
        style={[
          styles.banner,
          styles.matchBox,
          isDarkMode && { backgroundColor: '#052E16', borderColor: '#15803D' },
        ]}
      >
        <CircleCheck
          size={15}
          color={isDarkMode ? '#4ADE80' : '#2E7D32'}
        />
        <Text
          style={[styles.matchText, isDarkMode && { color: '#86EFAC' }]}
        >
          {matchText}
        </Text>
      </View>
    );
  }

  if (isMismatch || isInconclusive) {
    const advisoryText = resolveAdvisoryBannerText(validation, isMismatch, docCode);
    const showHelper = !isMismatch && Boolean(inconclusiveHelper);

    return (
      <View
        style={[
          styles.banner,
          styles.advisoryBox,
          showHelper && styles.bannerMultiline,
          isDarkMode && { backgroundColor: '#451A03', borderColor: '#B45309' },
        ]}
      >
        <View style={showHelper ? styles.iconTopAlign : undefined}>
          {isMismatch ? (
            <TriangleAlert
              size={15}
              color={isDarkMode ? '#FBBF24' : '#E65100'}
            />
          ) : (
            <Info
              size={15}
              color={isDarkMode ? '#FBBF24' : '#E65100'}
            />
          )}
        </View>
        <View style={styles.advisoryTextCol}>
          <Text
            style={[styles.advisoryText, isDarkMode && { color: '#FDE68A' }]}
          >
            {advisoryText}
          </Text>
          {showHelper ? (
            <Text
              style={[
                styles.advisoryHelperText,
                isDarkMode && { color: '#FCD34D' },
              ]}
            >
              {inconclusiveHelper}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  banner: {
    marginTop: 8,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerMultiline: {
    alignItems: 'flex-start',
  },
  iconTopAlign: {
    paddingTop: 2,
  },
  advisoryTextCol: {
    flex: 1,
    gap: 2,
  },
  checkingBox: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  checkingText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  matchBox: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  matchText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#2E7D32',
    lineHeight: 17,
  },
  advisoryBox: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FFE0B2',
  },
  advisoryText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#E65100',
    lineHeight: 17,
  },
  advisoryHelperText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#B45309',
    lineHeight: 15,
  },
});
