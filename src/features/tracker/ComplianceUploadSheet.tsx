import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { EdgeInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import {
  ApplicationComplianceItem,
  submitApplicationComplianceReplacement,
} from '@/src/features/education/compliance/api/newApplicantComplianceApi';
import { validateFileSize } from '@/src/utils/fileValidation';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { MergedTrackedItem } from './TrackerDetailSheet';
import { styles as trackerStyles } from './styles/TrackerScreen.styles';

interface SelectedFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

export interface ComplianceUploadSheetProps {
  selectedItem: MergedTrackedItem | null;
  complianceRequest?: ApplicationComplianceItem | null;
  reasonText?: string | null;
  isDarkMode: boolean;
  insets: EdgeInsets;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ComplianceUploadSheet({
  selectedItem,
  complianceRequest,
  reasonText,
  isDarkMode,
  insets,
  onClose,
  onSubmitted,
}: ComplianceUploadSheetProps) {
  const [cachedItem, setCachedItem] = useState<MergedTrackedItem | null>(selectedItem);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (selectedItem) {
      setCachedItem(selectedItem);
      setSelectedFile(null);
    }
  }, [selectedItem]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: selectedItem !== null,
    onClose,
  });

  if (!isMounted || !cachedItem) {
    return null;
  }

  const displayItem = selectedItem || cachedItem;
  const refCode =
    complianceRequest?.compliance_code ||
    displayItem.details?.reference_number ||
    displayItem.code ||
    displayItem.id;
  const title = complianceRequest?.requirement_title || displayItem.serviceTitle;
  const docTitle =
    complianceRequest?.target_document?.document_name ||
    complianceRequest?.requirement_title ||
    'Supporting Compliance Document';
  const resolvedReason =
    complianceRequest?.instructions ||
    complianceRequest?.target_document?.review_remarks ||
    reasonText ||
    'Please upload a clear replacement document to proceed with your request.';

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const asset = result.assets[0];
      if (asset.size) {
        const check = validateFileSize({ size: asset.size, name: asset.name }, 5);
        if (!check.valid) {
          Alert.alert('File Too Large', check.errorMessage || 'Maximum file size is 5 MB.');
          return;
        }
      }

      setSelectedFile({
        uri: asset.uri,
        name: asset.name || `compliance_${Date.now()}.pdf`,
        size: asset.size,
        mimeType: asset.mimeType || 'application/pdf',
      });
    } catch (err: any) {
      Alert.alert('Picker Error', sanitizeErrorMessage(err?.message, 'Unable to select document.'));
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || isSubmitting) return;

    setIsSubmitting(true);
    try {
      if (complianceRequest?.compliance_id) {
        await submitApplicationComplianceReplacement(
          complianceRequest.compliance_id,
          {
            uri: selectedFile.uri,
            name: selectedFile.name,
            type: selectedFile.mimeType || 'application/octet-stream',
          },
          complianceRequest.target_document?.application_document_id
        );
      }

      Alert.alert(
        'Document Submitted',
        'Your compliance document has been uploaded for review.',
        [
          {
            text: 'OK',
            onPress: () => {
              onSubmitted();
              animateClose();
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Upload Failed',
        sanitizeErrorMessage(err?.message, 'Unable to submit document. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View style={trackerStyles.sheetOverlay} accessibilityViewIsModal={true}>
        <Animated.View style={[trackerStyles.sheetBackdrop, { opacity: backdropOpacity }]}>
          <Pressable style={{ flex: 1 }} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            trackerStyles.sheetCard,
            isDarkMode && trackerStyles.darkSheetCard,
            { paddingBottom: Math.max(insets.bottom + 12, 20), transform: [{ translateY }] },
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panHandlers}>
            <View style={{ paddingTop: 10, paddingBottom: 6 }}>
              <View
                style={[
                  trackerStyles.sheetHandle,
                  { marginBottom: 0 },
                  isDarkMode && trackerStyles.darkSheetHandle,
                ]}
              />
            </View>

            <View style={[trackerStyles.sheetHeaderRow, { marginBottom: 10 }]}>
              <View style={trackerStyles.sheetHeaderTextCol}>
                <View
                  style={[
                    localStyles.actionPill,
                    isDarkMode && localStyles.actionPillDark,
                  ]}
                >
                  <Text
                    style={[
                      localStyles.actionPillText,
                      isDarkMode && localStyles.actionPillTextDark,
                    ]}
                  >
                    ACTION NEEDED
                  </Text>
                </View>

                <Text
                  style={[
                    trackerStyles.sheetTitleText,
                    isDarkMode && trackerStyles.darkSheetTitleText,
                  ]}
                >
                  {title}
                </Text>
                <Text
                  style={[
                    trackerStyles.sheetMetaText,
                    isDarkMode && trackerStyles.darkSheetMetaText,
                  ]}
                >
                  Ref: {refCode}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  trackerStyles.sheetCloseBtn,
                  isDarkMode && trackerStyles.darkSheetCloseBtn,
                ]}
                onPress={() => animateClose()}
                hitSlop={8}
                accessibilityLabel="Close compliance upload"
              >
                <IconSymbol
                  name="xmark"
                  size={16}
                  color={isDarkMode ? '#CBD5E1' : '#475569'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 12 }}
          >
            {/* Reason / Required Document Note */}
            <View
              style={[
                localStyles.reasonCallout,
                isDarkMode && localStyles.reasonCalloutDark,
              ]}
            >
              <Text
                style={[
                  localStyles.reasonCalloutLabel,
                  isDarkMode && localStyles.reasonCalloutLabelDark,
                ]}
              >
                Reason / Required Note
              </Text>
              <Text
                style={[
                  localStyles.reasonCalloutText,
                  isDarkMode && localStyles.reasonCalloutTextDark,
                ]}
              >
                {resolvedReason}
              </Text>
            </View>

            {/* Standardized Document Checklist Row */}
            <View
              style={[
                localStyles.checklistCard,
                isDarkMode && localStyles.checklistCardDark,
              ]}
            >
              <View style={localStyles.checklistHeader}>
                <Text
                  style={[
                    localStyles.checklistHeading,
                    isDarkMode && localStyles.checklistHeadingDark,
                  ]}
                >
                  Compliance Document
                </Text>
                <Text
                  style={[
                    localStyles.checklistFormatHint,
                    isDarkMode && localStyles.checklistFormatHintDark,
                  ]}
                >
                  PDF, PNG, JPG · Max 5 MB
                </Text>
              </View>

              <View style={localStyles.checklistRow}>
                <View
                  style={[
                    localStyles.docIconTile,
                    isDarkMode && localStyles.docIconTileDark,
                  ]}
                >
                  <IconSymbol
                    name="doc.text.fill"
                    size={18}
                    color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                  />
                </View>

                <View style={localStyles.docInfoCol}>
                  <View style={localStyles.docTitleRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        localStyles.docTitle,
                        isDarkMode && localStyles.docTitleDark,
                      ]}
                    >
                      {docTitle}
                    </Text>
                    <View
                      style={[
                        localStyles.requiredPill,
                        isDarkMode && localStyles.requiredPillDark,
                      ]}
                    >
                      <Text
                        style={[
                          localStyles.requiredPillText,
                          isDarkMode && localStyles.requiredPillTextDark,
                        ]}
                      >
                        REQUIRED
                      </Text>
                    </View>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[
                      localStyles.fileStatusText,
                      isDarkMode && localStyles.fileStatusTextDark,
                      selectedFile && {
                        color: isDarkMode ? '#4ADE80' : '#15803D',
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {selectedFile ? selectedFile.name : 'Not selected'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={localStyles.selectBtn}
                  onPress={handlePickDocument}
                  activeOpacity={0.85}
                >
                  <Text style={localStyles.selectBtnText}>
                    {selectedFile ? 'Change' : 'Select'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={localStyles.footerStack}>
            <TouchableOpacity
              style={[
                localStyles.submitBtn,
                (!selectedFile || isSubmitting) && localStyles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!selectedFile || isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={localStyles.submitBtnText}>Submit Document</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                trackerStyles.sheetSecondaryBtn,
                isDarkMode && trackerStyles.darkSheetSecondaryBtn,
              ]}
              onPress={() => animateClose()}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  trackerStyles.sheetSecondaryBtnText,
                  isDarkMode && trackerStyles.darkSheetSecondaryBtnText,
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const localStyles = StyleSheet.create({
  actionPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
  },
  actionPillDark: {
    backgroundColor: '#3B1D28',
    borderColor: '#991B1B',
  },
  actionPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 0.4,
  },
  actionPillTextDark: {
    color: '#F87171',
  },
  reasonCallout: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  reasonCalloutDark: {
    backgroundColor: '#2B1620',
    borderColor: '#7F1D1D',
  },
  reasonCalloutLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  reasonCalloutLabelDark: {
    color: '#FCA5A5',
  },
  reasonCalloutText: {
    fontSize: 13,
    color: '#7F1D1D',
    lineHeight: 18,
  },
  reasonCalloutTextDark: {
    color: '#FECACA',
  },
  checklistCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
  },
  checklistCardDark: {
    backgroundColor: '#0F2942',
    borderColor: '#3A506B',
  },
  checklistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  checklistHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  checklistHeadingDark: {
    color: '#F8FAFC',
  },
  checklistFormatHint: {
    fontSize: 11.5,
    color: '#64748B',
  },
  checklistFormatHintDark: {
    color: '#94A3B8',
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  docIconTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docIconTileDark: {
    backgroundColor: '#172554',
  },
  docInfoCol: {
    flex: 1,
    gap: 3,
  },
  docTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  docTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  docTitleDark: {
    color: '#F8FAFC',
  },
  requiredPill: {
    backgroundColor: '#F1F5F9',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  requiredPillDark: {
    backgroundColor: '#1E293B',
  },
  requiredPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#475569',
  },
  requiredPillTextDark: {
    color: '#CBD5E1',
  },
  fileStatusText: {
    fontSize: 12,
    color: '#64748B',
  },
  fileStatusTextDark: {
    color: '#94A3B8',
  },
  selectBtn: {
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footerStack: {
    gap: 8,
    paddingTop: 8,
  },
  submitBtn: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
