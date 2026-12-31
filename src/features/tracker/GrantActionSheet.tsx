import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import * as DocumentPicker from 'expo-document-picker';
import { EdgeInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { useTheme } from '@/src/context/ThemeContext';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import {
  CitizenGrantOverviewData,
  createGrantApplication,
  submitGrantApplication,
  uploadGrantDocument,
} from '@/src/features/education/grant/api/grantApi';
import { validateFileSize } from '@/src/utils/fileValidation';
import { compressImageIfNeeded } from '@/src/utils/imageCompression';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { formatDate } from '@/src/utils';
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
  const { isNeutralDark, palette } = useTheme();
  const [corFile, setCorFile] = useState<PickedDoc | null>(null);
  const [soaFile, setSoaFile] = useState<PickedDoc | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const isPickingRef = useRef(false);
  const { showDialog, dialogProps } = useAppDialog();

  useEffect(() => {
    if (visible) {
      setCorFile(null);
      setSoaFile(null);
      setIsSubmittedSuccess(false);
    }
  }, [visible]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: visible && !isSubmittedSuccess,
    onClose,
  });

  if ((!isMounted && !dialogProps.visible) || !grantOverview) {
    return null;
  }

  const app = grantOverview.application || null;
  const grantStatus = app?.grant_status || 'Not Started';
  const isForCompliance = grantStatus === 'For Compliance';
  const rawInstType =
    app?.institution_type ||
    grantOverview.institution?.institution_type ||
    (grantOverview.scholar as any)?.institution_type ||
    (grantOverview.scholar as any)?.school_type;
  const isPrivateSchool = String(rawInstType || '').trim().toLowerCase() === 'private';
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
    if (isPickingRef.current || isSubmitting) return;
    isPickingRef.current = true;
    setIsPicking(true);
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
          showDialog({
            title: 'File Too Large',
            message: check.errorMessage || 'Maximum file size is 5 MB.',
            tone: 'warning',
            centered: true,
          });
          return;
        }
      }

      const compressed = await compressImageIfNeeded({
        uri: asset.uri,
        name: asset.name || `${docType.toLowerCase()}_${Date.now()}.pdf`,
        size: asset.size,
        mimeType: asset.mimeType || 'application/pdf',
      });

      const picked: PickedDoc = {
        uri: compressed.uri,
        name: compressed.name,
        size: compressed.size,
        mimeType: compressed.mimeType,
      };

      if (docType === 'COR') setCorFile(picked);
      else setSoaFile(picked);
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('different document picking in progress')) {
        return;
      }
      showDialog({
        title: 'Unable to Open File Picker',
        message: 'Please wait for the current file selection to finish, then try again.',
        tone: 'danger',
        icon: 'triangle-alert',
        centered: true,
      });
    } finally {
      isPickingRef.current = false;
      setIsPicking(false);
    }
  };

  const hasCorReady = Boolean(corFile || (existingCor && existingCor.review_status !== 'Invalid' && existingCor.review_status !== 'Needs Replacement'));
  const hasSoaReady =
    !isPrivateSchool ||
    Boolean(soaFile || (existingSoa && existingSoa.review_status !== 'Invalid' && existingSoa.review_status !== 'Needs Replacement'));
  const canSubmit = isForCompliance
    ? Boolean(corFile || (isPrivateSchool && soaFile))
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

      let updatedApp: any = null;

      if (corFile) {
        updatedApp = await uploadGrantDocument(
          targetAppId,
          'COR',
          corFile.uri,
          corFile.name,
          corFile.mimeType || 'application/pdf'
        );
      }

      if (isPrivateSchool && soaFile) {
        updatedApp = await uploadGrantDocument(
          targetAppId,
          'SOA',
          soaFile.uri,
          soaFile.name,
          soaFile.mimeType || 'application/pdf'
        );
      }

      if (!isForCompliance) {
        updatedApp = await submitGrantApplication(targetAppId);
      }

      const submittedDocs = isForCompliance
        ? [corFile ? 'COR' : null, isPrivateSchool && soaFile ? 'SOA' : null]
            .filter(Boolean)
            .join(', ') || 'Updated Documents'
        : [hasCorReady ? 'COR' : null, isPrivateSchool && hasSoaReady ? 'SOA' : null]
            .filter(Boolean)
            .join(', ') || 'COR';

      const activeCycleSummary =
        updatedApp?.academic_year && updatedApp?.academic_term
          ? `AY ${updatedApp.academic_year} · ${updatedApp.academic_term}`
          : periodLabel;

      const submittedDateLabel =
        formatDate(updatedApp?.submitted_at || new Date().toISOString()) ||
        formatDate(new Date().toISOString()) ||
        'Today';

      // Refresh parent Transactions immediately and dismiss underlying ACTION NEEDED sheet
      setIsSubmittedSuccess(true);
      onSubmitted();

      showDialog({
        title: isForCompliance ? 'Grant Documents Updated' : 'Grant Requirements Submitted',
        message: isForCompliance
          ? 'Your updated grant document(s) have been received.'
          : 'Your scholarship grant requirements have been received.',
        tone: 'success',
        centered: true,
        dismissable: false,
        summaryRows: [
          { label: 'Submitted Docs', value: submittedDocs },
          { label: 'Academic Cycle', value: activeCycleSummary },
          { label: 'Submitted On', value: submittedDateLabel },
        ],
        nextStepNote: 'Queued for coordinator verification. Track updates in Transactions → In Progress.',
        primaryAction: {
          label: 'Done',
          onPress: () => {
            setIsSubmittedSuccess(false);
            onSubmitted();
            onClose();
          },
        },
      });
    } catch (err: any) {
      showDialog({
        title: 'Submission Failed',
        message: sanitizeErrorMessage(err?.message, 'Unable to submit grant requirements. Please try again.'),
        tone: 'danger',
        centered: true,
      });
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
    const displayFile = picked
      ? {
          name: picked.name,
          size: picked.size,
          uri: picked.uri,
          mimeType: picked.mimeType,
          documentCode: docType,
        }
      : existing && !needsReplace
      ? {
          name: existing.file_name,
          size: existing.file_size,
          mimeType: existing.mime_type,
          uri: existing.previewUri || existing.preview_uri || existing.file_url || undefined,
          documentCode: existing.document_type || docType,
        }
      : null;

    return (
      <FileUploadField
        title={title}
        documentCode={docType}
        required
        file={displayFile}
        errorText={needsReplace && !picked ? `Replacement needed (${existing?.file_name || 'previous file'})` : null}
        disabled={isSubmitting || isPicking}
        onPress={() => handlePickDoc(docType)}
        onRemove={
          picked
            ? () => {
                if (docType === 'COR') setCorFile(null);
                else setSoaFile(null);
              }
            : undefined
        }
      />
    );
  };

  return (
    <>
      {isMounted && !isSubmittedSuccess ? (
        <Modal
          visible={true}
          transparent
          animationType="none"
          onRequestClose={() => animateClose()}
        >
          <View style={[trackerStyles.sheetOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.68)' }]} accessibilityViewIsModal={true}>
        <Animated.View style={[trackerStyles.sheetBackdrop, { opacity: backdropOpacity }]}>
          <Pressable style={{ flex: 1 }} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            trackerStyles.sheetCard,
            isDarkMode && trackerStyles.darkSheetCard,
            isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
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
                  isNeutralDark && { backgroundColor: palette.border },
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
                    isNeutralDark && { color: palette.text },
                  ]}
                >
                  Scholarship Grant Requirements
                </Text>
                <Text
                  style={[
                    trackerStyles.sheetMetaText,
                    isDarkMode && trackerStyles.darkSheetMetaText,
                    isNeutralDark && { color: palette.textSecondary },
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
                  isNeutralDark && { backgroundColor: palette.bg },
                ]}
                onPress={() => animateClose()}
                hitSlop={8}
                accessibilityLabel="Close grant requirements"
              >
                <X
                  size={16}
                  color={isDarkMode ? palette.textSecondary : '#475569'}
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
                  {isPrivateSchool
                    ? 'Upload your Certificate of Registration (COR) and Statement of Account (SOA) to start your scholarship grant payout.'
                    : 'Upload your Certificate of Registration (COR) to start your scholarship grant payout.'}
                </Text>
              </View>
            )}

            {needsInstitutionSelection ? (
              <View
                style={[
                  localStyles.checklistCard,
                  isDarkMode && localStyles.checklistCardDark,
                  isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                ]}
              >
                <Text
                  style={[
                    localStyles.checklistHeading,
                    isDarkMode && localStyles.checklistHeadingDark,
                    isNeutralDark && { color: palette.text },
                    { marginBottom: 6 },
                  ]}
                >
                  Partner School Selection Required
                </Text>
                <Text
                  style={[
                    localStyles.fileStatusText,
                    isDarkMode && localStyles.fileStatusTextDark,
                    isNeutralDark && { color: palette.textMuted },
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
                  isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                ]}
              >
                <View style={localStyles.checklistHeader}>
                  <Text
                    style={[
                      localStyles.checklistHeading,
                      isDarkMode && localStyles.checklistHeadingDark,
                      isNeutralDark && { color: palette.text },
                    ]}
                  >
                    Required Documents
                  </Text>
                  <Text
                    style={[
                      localStyles.checklistFormatHint,
                      isDarkMode && localStyles.checklistFormatHintDark,
                      isNeutralDark && { color: palette.textMuted },
                    ]}
                  >
                    PDF, PNG, JPG · Max 5 MB
                  </Text>
                </View>

                {renderDocRow('COR', 'Certificate of Registration (COR)', corFile, existingCor)}
                {isPrivateSchool ? (
                  <>
                    <View
                      style={[
                        localStyles.rowDivider,
                        isDarkMode && localStyles.rowDividerDark,
                        isNeutralDark && { backgroundColor: palette.divider },
                      ]}
                    />
                    {renderDocRow('SOA', 'Statement of Account (SOA)', soaFile, existingSoa)}
                  </>
                ) : null}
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
                isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
              ]}
              onPress={() => animateClose()}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  trackerStyles.sheetSecondaryBtnText,
                  isDarkMode && trackerStyles.darkSheetSecondaryBtnText,
                  isNeutralDark && { color: palette.textSecondary },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
        </Modal>
      ) : null}
      <AppDialog {...dialogProps} />
    </>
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
