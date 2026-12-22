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
  CitizenGrantOverviewData,
  createGrantApplication,
  submitGrantApplication,
  uploadGrantDocument,
} from '@/src/features/education/grant/api/grantApi';
import { validateFileSize } from '@/src/utils/fileValidation';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { styles as trackerStyles } from './styles/TrackerScreen.styles';

interface PickedDoc {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

export interface GrantActionSheetProps {
  visible: boolean;
  grantOverview: CitizenGrantOverviewData | null;
  isDarkMode: boolean;
  insets: EdgeInsets;
  onClose: () => void;
  onSubmitted: () => void;
  onFallbackToFullApplication: () => void;
}

export function GrantActionSheet({
  visible,
  grantOverview,
  isDarkMode,
  insets,
  onClose,
  onSubmitted,
  onFallbackToFullApplication,
}: GrantActionSheetProps) {
  const [corFile, setCorFile] = useState<PickedDoc | null>(null);
  const [soaFile, setSoaFile] = useState<PickedDoc | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setCorFile(null);
      setSoaFile(null);
    }
  }, [visible]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible,
    onClose,
  });

  if (!isMounted || !grantOverview) {
    return null;
  }

  const app = grantOverview.application || null;
  const grantStatus = app?.grant_status || 'Not Started';
  const isForCompliance = grantStatus === 'For Compliance';
  const needsInstitutionSelection =
    !grantOverview.has_existing_application && grantOverview.institution_resolved === false;

  const existingDocs = app?.documents || [];
  const existingCor = existingDocs.find(
    (d) => d.document_type === 'COR' && d.submission_status !== 'Removed'
  );
  const existingSoa = existingDocs.find(
    (d) => d.document_type === 'SOA' && d.submission_status !== 'Removed'
  );

  const complianceRemarks =
    app?.hold_explanation ||
    existingDocs
      .filter((d) => d.review_remarks)
      .map((d) => `${d.document_type}: ${d.review_remarks}`)
      .join(' · ') ||
    null;

  const periodLabel = app
    ? `AY ${app.academic_year} · ${app.academic_term}`
    : grantOverview.current_academic_period
    ? `AY ${grantOverview.current_academic_period.academic_year} · ${grantOverview.current_academic_period.term}`
    : 'Current Academic Period';

  const handlePickDoc = async (docType: 'COR' | 'SOA') => {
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

      const picked: PickedDoc = {
        uri: asset.uri,
        name: asset.name || `${docType.toLowerCase()}_${Date.now()}.pdf`,
        size: asset.size,
        mimeType: asset.mimeType || 'application/pdf',
      };

      if (docType === 'COR') setCorFile(picked);
      else setSoaFile(picked);
    } catch (err: any) {
      Alert.alert('Picker Error', sanitizeErrorMessage(err?.message, 'Unable to select document.'));
    }
  };

  const hasCorReady = Boolean(corFile || (existingCor && existingCor.review_status !== 'Invalid' && existingCor.review_status !== 'Needs Replacement'));
  const hasSoaReady = Boolean(soaFile || (existingSoa && existingSoa.review_status !== 'Invalid' && existingSoa.review_status !== 'Needs Replacement'));
  const canSubmit = isForCompliance
    ? Boolean(corFile || soaFile)
    : Boolean(hasCorReady && hasSoaReady && !needsInstitutionSelection);

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    try {
      let targetAppId = app?.grant_application_id;

      if (!targetAppId) {
        const created = await createGrantApplication(grantOverview.institution?.partner_school_id);
        targetAppId = created.grant_application_id;
      }

      if (corFile) {
        await uploadGrantDocument(
          targetAppId,
          'COR',
          corFile.uri,
          corFile.name,
          corFile.mimeType || 'application/pdf'
        );
      }

      if (soaFile) {
        await uploadGrantDocument(
          targetAppId,
          'SOA',
          soaFile.uri,
          soaFile.name,
          soaFile.mimeType || 'application/pdf'
        );
      }

      if (!isForCompliance) {
        await submitGrantApplication(targetAppId);
      }

      Alert.alert(
        isForCompliance ? 'Grant Documents Updated' : 'Grant Requirements Submitted',
        isForCompliance
          ? 'Your updated grant document(s) have been uploaded for review.'
          : 'Your scholarship grant requirements (COR & SOA) have been submitted for review.',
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
        'Submission Failed',
        sanitizeErrorMessage(err?.message, 'Unable to submit grant requirements. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderDocRow = (
    docType: 'COR' | 'SOA',
    title: string,
    picked: PickedDoc | null,
    existing?: typeof existingCor
  ) => {
    const needsReplace =
      existing?.review_status === 'Invalid' || existing?.review_status === 'Needs Replacement';
    const statusText = picked
      ? picked.name
      : needsReplace
      ? `Replacement needed (${existing?.file_name || 'previous file'})`
      : existing
      ? `Uploaded: ${existing.file_name}`
      : 'Not selected';

    return (
      <View style={localStyles.docRow}>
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
              style={[localStyles.docTitle, isDarkMode && localStyles.docTitleDark]}
            >
              {title}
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
              picked && {
                color: isDarkMode ? '#4ADE80' : '#15803D',
                fontWeight: '600',
              },
              !picked && needsReplace && {
                color: isDarkMode ? '#F87171' : '#B91C1C',
                fontWeight: '600',
              },
            ]}
          >
            {statusText}
          </Text>
        </View>

        <TouchableOpacity
          style={localStyles.selectBtn}
          onPress={() => handlePickDoc(docType)}
          activeOpacity={0.85}
        >
          <Text style={localStyles.selectBtnText}>
            {picked ? 'Change' : 'Select'}
          </Text>
        </TouchableOpacity>
      </View>
    );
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
                  Scholarship Grant Requirements
                </Text>
                <Text
                  style={[
                    trackerStyles.sheetMetaText,
                    isDarkMode && trackerStyles.darkSheetMetaText,
                  ]}
                >
                  {app?.grant_application_code ? `${app.grant_application_code} · ` : ''}
                  {periodLabel}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  trackerStyles.sheetCloseBtn,
                  isDarkMode && trackerStyles.darkSheetCloseBtn,
                ]}
                onPress={() => animateClose()}
                hitSlop={8}
                accessibilityLabel="Close grant requirements"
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
            {isForCompliance && complianceRemarks ? (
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
                  Reason / Compliance Note
                </Text>
                <Text
                  style={[
                    localStyles.reasonCalloutText,
                    isDarkMode && localStyles.reasonCalloutTextDark,
                  ]}
                >
                  {complianceRemarks}
                </Text>
              </View>
            ) : (
              <View
                style={[
                  localStyles.infoCallout,
                  isDarkMode && localStyles.infoCalloutDark,
                ]}
              >
                <Text
                  style={[
                    localStyles.infoCalloutText,
                    isDarkMode && localStyles.infoCalloutTextDark,
                  ]}
                >
                  Upload your Certificate of Registration (COR) and Statement of Account (SOA) to start your scholarship grant payout.
                </Text>
              </View>
            )}

            {needsInstitutionSelection ? (
              <View
                style={[
                  localStyles.checklistCard,
                  isDarkMode && localStyles.checklistCardDark,
                ]}
              >
                <Text
                  style={[
                    localStyles.checklistHeading,
                    isDarkMode && localStyles.checklistHeadingDark,
                    { marginBottom: 6 },
                  ]}
                >
                  Partner School Selection Required
                </Text>
                <Text
                  style={[
                    localStyles.fileStatusText,
                    isDarkMode && localStyles.fileStatusTextDark,
                    { marginBottom: 12, lineHeight: 18 },
                  ]}
                >
                  Your school could not be auto-matched. Open the Grant Application form to pick your partner school before uploading documents.
                </Text>
                <TouchableOpacity
                  style={localStyles.submitBtn}
                  onPress={() => {
                    animateClose(() => onFallbackToFullApplication());
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={localStyles.submitBtnText}>Select Partner School & Continue</Text>
                </TouchableOpacity>
              </View>
            ) : (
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
                    Required Documents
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

                {renderDocRow('COR', 'Certificate of Registration (COR)', corFile, existingCor)}
                <View
                  style={[
                    localStyles.rowDivider,
                    isDarkMode && localStyles.rowDividerDark,
                  ]}
                />
                {renderDocRow('SOA', 'Statement of Account (SOA)', soaFile, existingSoa)}
              </View>
            )}
          </ScrollView>

          <View style={localStyles.footerStack}>
            {!needsInstitutionSelection ? (
              <TouchableOpacity
                style={[
                  localStyles.submitBtn,
                  (!canSubmit || isSubmitting) && localStyles.submitBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!canSubmit || isSubmitting}
                activeOpacity={0.85}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={localStyles.submitBtnText}>
                    Submit Grant Requirements
                  </Text>
                )}
              </TouchableOpacity>
            ) : null}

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
  infoCallout: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  infoCalloutDark: {
    backgroundColor: '#172554',
    borderColor: '#1E3A8A',
  },
  infoCalloutText: {
    fontSize: 13,
    color: '#1E3A8A',
    lineHeight: 18,
  },
  infoCalloutTextDark: {
    color: '#BFDBFE',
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
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  rowDividerDark: {
    backgroundColor: '#3A506B',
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
