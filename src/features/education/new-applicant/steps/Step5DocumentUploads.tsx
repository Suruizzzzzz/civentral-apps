import React from 'react';
import {
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { ClarityResult } from '@/src/utils/imageCompression';
import { isIdPhotoRequirement } from '@/src/utils/idPhotoPicker';
import { ScholarshipRequiredDocument } from '../api/ScholarshipProgramApi';
import { styles } from '../styles/NewApplicantApplication.styles';

export interface SelectedFileState {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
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
  const totalDocs = requiredDocsList.length;
  const uploadedCount = requiredDocsList.reduce((acc, doc) => {
    const key = doc.program_document_id
      ? `doc_${doc.program_document_id}`
      : `doc_${doc.document_requirement_id}`;
    return acc + (files[key] ? 1 : 0);
  }, 0);
  const allUploaded = totalDocs > 0 && uploadedCount === totalDocs;

  return (
    <View style={{ paddingTop: 4 }}>
      <View style={styles.stepHeaderRow}>
        <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }, { marginBottom: 0 }]}>
          Required Documents Upload
        </Text>
        <View
          style={{
            backgroundColor: allUploaded
              ? isDarkMode ? '#064E3B' : '#DCFCE7'
              : isDarkMode ? '#172554' : '#EFF6FF',
            borderWidth: 1,
            borderColor: allUploaded
              ? isDarkMode ? '#059669' : '#BBF7D0'
              : isDarkMode ? '#1E3A8A' : '#BFDBFE',
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 6,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: allUploaded
                ? isDarkMode ? '#4ADE80' : '#15803D'
                : isDarkMode ? '#BFDBFE' : '#1E3A8A',
            }}
          >
            {uploadedCount} / {totalDocs} Uploaded
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B', marginBottom: 12 }}>
        PDF, PNG, JPG · Max 5 MB
      </Text>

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
          <View
            key={key}
            style={{
              marginBottom: 16,
              paddingBottom: 16,
              borderBottomWidth: 1,
              borderBottomColor: isDarkMode ? '#1E293B' : '#E2E8F0',
            }}
          >
            <FileUploadField
              title={doc.document_name}
              description={doc.description || doc.instructions}
              required={doc.requirement_level !== 'Optional'}
              file={selectedFile ? { name: selectedFile.name, size: selectedFile.size } : null}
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
                !isVideoDoc && selectedFile ? (
                  <OcrValidationBadge
                    validation={docValidations[key]}
                    label={doc.document_name}
                    isDarkMode={isDarkMode}
                    onPickDocument={() => onPickDocument(doc)}
                  />
                ) : null
              }
            />
          </View>
        );
      })}

      {onBack && onNext ? (
        <View style={[styles.wizardNavRow, { paddingBottom: Math.max(16, (insets?.bottom ?? 0) + 8) }]}>
          <TouchableOpacity
            style={[styles.wizardBackBtn, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}
            onPress={onBack}
            activeOpacity={0.8}
          >
            <IconSymbol name="chevron.left" size={14} color={isDarkMode ? '#F8FAFC' : '#475569'} />
            <Text style={[styles.wizardBackBtnText, isDarkMode && { color: '#F8FAFC' }]}>Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.wizardNextBtn,
              { gap: 8 },
              !isStep3Valid && styles.wizardNextBtnDisabled,
            ]}
            onPress={onNext}
            disabled={!isStep3Valid}
            activeOpacity={0.85}
          >
            <Text style={styles.wizardNextBtnText}>Continue</Text>
            <IconSymbol name="arrow.right" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}
