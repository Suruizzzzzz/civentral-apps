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
    <View style={[styles.sectionCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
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

        return (
          <View
            key={key}
            style={[
              styles.docItemCard,
              isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' },
              Boolean(fieldError) && { borderColor: '#EF4444', borderWidth: 1.5 },
            ]}
          >
            <View style={styles.docHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: isDarkMode ? '#172554' : '#EFF6FF',
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#1E3A8A' : '#BFDBFE',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconSymbol
                    name={isVideoDoc ? 'video.fill' : isIdPhotoDoc ? 'person.crop.square' : 'doc.text.fill'}
                    size={14}
                    color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                  />
                </View>
                <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]} numberOfLines={1}>
                  {doc.document_name}
                </Text>
              </View>
              {selectedFile ? (
                <Badge variant="success" label="Attached" />
              ) : (
                <View
                  style={{
                    backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: isDarkMode ? '#94A3B8' : '#475569', letterSpacing: 0.3 }}>
                    REQUIRED
                  </Text>
                </View>
              )}
            </View>

            {doc.description ? (
              <Text style={[styles.docInstructions, isDarkMode && { color: '#94A3B8' }]}>
                {doc.description}
              </Text>
            ) : doc.instructions ? (
              <Text style={[styles.docInstructions, isDarkMode && { color: '#94A3B8' }]}>
                {doc.instructions}
              </Text>
            ) : null}

            {fieldError ? (
              <View
                style={{
                  backgroundColor: isDarkMode ? '#450A0A' : '#FEF2F2',
                  borderColor: isDarkMode ? '#991B1B' : '#F87171',
                  borderWidth: 1,
                  borderRadius: 6,
                  padding: 8,
                  marginTop: 6,
                  marginBottom: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <IconSymbol name="exclamationmark.circle.fill" size={14} color="#EF4444" />
                <Text style={{ fontSize: 12, color: isDarkMode ? '#FCA5A5' : '#B91C1C', flex: 1 }}>
                  {Array.isArray(fieldError) ? fieldError.join(', ') : fieldError}
                </Text>
              </View>
            ) : null}

            {isVideoDoc ? (
              <View style={[styles.videoGuideCard, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#1E3A8A' }]}>
                <View style={styles.videoGuideHeader}>
                  <IconSymbol name="info.circle.fill" size={16} color={isDarkMode ? '#BFDBFE' : '#1E3A8A'} />
                  <Text style={[styles.videoGuideTitle, isDarkMode && { color: '#BFDBFE' }]}>
                    Video Declaration Guide
                  </Text>
                </View>

                <Text style={[styles.videoGuideSubtitle, isDarkMode && { color: '#94A3B8' }]}>
                  Use the guide below as your script when recording your video declaration.
                </Text>

                <View style={[styles.videoGuideImageWrapper, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                  <Image
                    source={videoDeclarationGuideImg}
                    style={styles.videoGuideImage}
                    resizeMode="contain"
                  />
                </View>

                <TouchableOpacity
                  style={styles.viewFullGuideBtn}
                  onPress={onOpenFullGuideModal}
                  activeOpacity={0.8}
                >
                  <IconSymbol name="eye.fill" size={14} color="#FFFFFF" />
                  <Text style={styles.viewFullGuideBtnText}>View Full Guide</Text>
                </TouchableOpacity>

                <Text style={[styles.videoGuideFooter, isDarkMode && { color: '#CBD5E1' }]}>
                  Record your video clearly, show your valid ID when instructed, and upload the completed recording below.
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.uploadBox,
                selectedFile && styles.uploadBoxSuccess,
                isDarkMode && !selectedFile && { backgroundColor: '#1E293B', borderColor: '#1E3A8A' },
              ]}
              onPress={() => onPickDocument(doc)}
              activeOpacity={0.75}
            >
              {isIdPhotoDoc && selectedFile?.uri ? (
                <Image
                  source={{ uri: selectedFile.uri }}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 6,
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#BFDBFE' : '#16A34A',
                    backgroundColor: '#FFFFFF',
                  }}
                  resizeMode="cover"
                />
              ) : (
                <IconSymbol
                  name={
                    selectedFile
                      ? 'checkmark.circle.fill'
                      : isVideoDoc
                        ? 'video.fill'
                        : isIdPhotoDoc
                          ? 'person.crop.square'
                          : 'doc.badge.plus'
                  }
                  size={18}
                  color={selectedFile ? '#16A34A' : '#1E3A8A'}
                />
              )}
              <Text style={[styles.uploadText, selectedFile && styles.fileNameText]}>
                {selectedFile
                  ? selectedFile.name
                  : isVideoDoc
                    ? `Select ${doc.document_name} (MP4, MOV, WEBM up to 60MB)`
                    : isIdPhotoDoc
                      ? 'Select 1x1 ID Photo (PNG, JPG up to 5MB)'
                      : `Select ${doc.document_name} (PDF, PNG, JPG up to 5MB)`}
              </Text>
            </TouchableOpacity>

            {/* OCR Document Validation Feedback (non-video documents only) */}
            {!isVideoDoc && selectedFile ? (
              <OcrValidationBadge
                validation={docValidations[key]}
                label={doc.document_name}
                isDarkMode={isDarkMode}
                onPickDocument={() => onPickDocument(doc)}
              />
            ) : null}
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
              !isStep3Valid && styles.wizardNextBtnDisabled,
            ]}
            onPress={onNext}
            disabled={!isStep3Valid}
            activeOpacity={0.85}
          >
            <Text style={styles.wizardNextBtnText}>Next: Final Verification →</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}
