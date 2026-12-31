import React from 'react';
import {
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { ClarityResult } from '@/src/utils/imageCompression';
import { isIdPhotoRequirement } from '@/src/utils/idPhotoPicker';
import { ScholarshipRequiredDocument } from '../api/ScholarshipProgramApi';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface SelectedFileState {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
  documentCode?: string;
  asset?: DocumentPicker.DocumentPickerAsset;
}

export interface DocumentValidationState {
  status: 'idle' | 'validating' | 'validated';
  result?: 'MATCH' | 'MISMATCH' | 'INCONCLUSIVE';
  message?: string;
  expectedCode?: string;
  detectedCode?: string | null;
  confidence?: number;
  clarity?: ClarityResult;
}

export interface Step5DocumentUploadsProps {
  requiredDocsList: ScholarshipRequiredDocument[];
  files: Record<string, SelectedFileState | undefined>;
  docValidations: Record<string, DocumentValidationState | undefined>;
  fieldErrors?: Record<string, string | string[]>;
  onPickDocument: (doc: ScholarshipRequiredDocument) => void;
  onOpenFullGuideModal: () => void;
  videoDeclarationGuideImg: any;
  isDarkMode: boolean;
  stepNumber?: number;
  totalSteps?: number;
  insets?: { bottom: number; top: number; left: number; right: number };
  isStep3Valid?: boolean;
  onBack?: () => void;
  onNext?: () => void;
}

export function Step5DocumentUploads({
  requiredDocsList,
  files,
  docValidations,
  fieldErrors = {},
  onPickDocument,
  onOpenFullGuideModal,
  videoDeclarationGuideImg,
  isDarkMode,
  stepNumber = 3,
  totalSteps = 4,
  insets,
  isStep3Valid = true,
  onBack,
  onNext,
}: Step5DocumentUploadsProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  const totalDocs = requiredDocsList.length;
  const uploadedCount = requiredDocsList.reduce((acc, doc) => {
    const key = doc.program_document_id
      ? `doc_${doc.program_document_id}`
      : `doc_${doc.document_requirement_id}`;
    return acc + (files[key] ? 1 : 0);
  }, 0);

  return (
    <View style={{ paddingTop: 4 }}>
      {/* Screen Header + Subtle Upload Progress Pill Underneath */}
      <View style={{ marginBottom: 14 }}>
        <Text
          style={[
            styles.sectionTitle,
            resolvedDark && { color: palette.text },
            { fontSize: 17, marginBottom: 6 },
          ]}
        >
          Required Documents Upload
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <View
            style={{
              backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#334155') : '#E2E8F0',
              borderRadius: 12,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '600',
                color: resolvedDark ? palette.text : '#334155',
                fontVariant: ['tabular-nums'],
              }}
            >
              {uploadedCount} / {totalDocs} Uploaded
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B' }}>
            PDF, PNG, JPG · Max 5 MB
          </Text>
        </View>
      </View>

      {/* Single Cohesive Cards */}
      <View style={{ gap: 12 }}>
        {requiredDocsList.map((doc) => {
          const key = doc.program_document_id
            ? `doc_${doc.program_document_id}`
            : `doc_${doc.document_requirement_id}`;
          const selectedFile = files[key];
          const isVideoDoc =
            doc.document_code?.toUpperCase().includes('VIDEO') ||
            doc.document_name?.toUpperCase().includes('VIDEO');
          const isIdPhotoDoc = isIdPhotoRequirement(doc);

          const fieldError =
            fieldErrors[key] ||
            (doc.document_code ? fieldErrors[doc.document_code] : undefined) ||
            (doc.document_name ? fieldErrors[doc.document_name] : undefined);

          const errorMessage = fieldError
            ? Array.isArray(fieldError)
              ? fieldError.join(', ')
              : String(fieldError)
            : null;

          return (
            <FileUploadField
              key={key}
              variant="card"
              documentCode={doc.document_code}
              title={doc.document_name}
              description={doc.description || doc.instructions}
              required={doc.requirement_level !== 'Optional'}
              file={
                selectedFile
                  ? {
                      name: selectedFile.name,
                      size: selectedFile.size,
                      uri: selectedFile.uri,
                      mimeType: selectedFile.mimeType || selectedFile.asset?.mimeType,
                      documentCode: selectedFile.documentCode || doc.document_code,
                    }
                  : null
              }
              emptyLabel={
                isVideoDoc
                  ? 'Choose MP4, MOV, or WEBM · Max 60 MB'
                  : isIdPhotoDoc
                    ? 'Choose 1x1 ID Photo (PNG, JPG · Max 5 MB)'
                    : 'Choose PDF, PNG, or JPG · Max 5 MB'
              }
              errorText={errorMessage}
              onPress={() => onPickDocument(doc)}
              statusHint={
                !isVideoDoc && !isIdPhotoDoc && selectedFile ? (
                  <OcrValidationBadge
                    validation={docValidations[key]}
                    docCode={doc.document_code}
                    label={doc.document_name}
                    isDarkMode={isDarkMode}
                    onPickDocument={() => onPickDocument(doc)}
                  />
                ) : null
              }
            />
          );
        })}
      </View>

      {onBack && onNext ? (
        <View style={[styles.wizardNavRow, { paddingBottom: Math.max(16, (insets?.bottom ?? 0) + 8) }]}>
          <TouchableOpacity
            style={[
              styles.wizardBackBtn,
              { borderRadius: 8, height: 46 },
              resolvedDark && (isNeutralDark ? elevated : { backgroundColor: '#1E293B', borderColor: '#475569' }),
            ]}
            onPress={onBack}
            activeOpacity={0.8}
          >
            <ChevronLeft size={14} color={resolvedDark ? palette.text : '#1E293B'} />
            <Text
              style={[
                styles.wizardBackBtnText,
                { color: '#1E293B', fontWeight: '600' },
                resolvedDark && { color: palette.text },
              ]}
            >
              Back
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.wizardNextBtn,
              isNeutralDark && isStep3Valid && primaryBtn,
              { borderRadius: 8, height: 46, gap: 8 },
              !isStep3Valid && styles.wizardNextBtnDisabled,
            ]}
            onPress={onNext}
            disabled={!isStep3Valid}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.wizardNextBtnText,
                { fontWeight: '600' },
                isNeutralDark && isStep3Valid && primaryBtnText,
              ]}
            >
              Continue
            </Text>
            <ArrowRight size={16} color={isNeutralDark && isStep3Valid ? palette.accentText : '#FFFFFF'} />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}
