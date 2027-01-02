import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { Check, TriangleAlert, X } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { OcrValidationBadge, OcrValidationState } from '@/src/components/common/OcrValidationBadge';
import { useTheme } from '@/src/context/ThemeContext';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import {
  CitizenGrantOverviewData,
  createGrantApplication,
  submitGrantApplication,
  uploadGrantDocument,
  validateCitizenGrantDocument,
} from '@/src/features/education/grant/api/grantApi';
import { validateFileSize } from '@/src/utils/fileValidation';
import { compressImageIfNeeded } from '@/src/utils/imageCompression';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { useScholarshipStore } from '@/src/store';
import { refreshActionNeededBadgeCount } from '@/src/utils/trackerBadge';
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
  const [docValidations, setDocValidations] = useState<Record<'COR' | 'SOA', OcrValidationState>>({
    COR: { status: 'idle' },
    SOA: { status: 'idle' },
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitComplete, setIsSubmitComplete] = useState(false);
  const [submitPhase, setSubmitPhase] = useState<string>('');
  const [submitProgress, setSubmitProgress] = useState<number>(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const isPickingRef = useRef(false);
  const submitLockRef = useRef(false);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [progressAnim] = useState(() => new Animated.Value(0));
  const validationSeqRef = useRef<{ COR: number; SOA: number }>({ COR: 0, SOA: 0 });
  const draftAppIdRef = useRef<number | null>(null);
  const { showDialog, dialogProps } = useAppDialog();

  const handleResetAndClose = useCallback(() => {
    if (completeTimerRef.current) {
      clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    submitLockRef.current = false;
    validationSeqRef.current.COR += 1;
    validationSeqRef.current.SOA += 1;
    draftAppIdRef.current = null;
    setCorFile(null);
    setSoaFile(null);
    setDocValidations({ COR: { status: 'idle' }, SOA: { status: 'idle' } });
    setSubmitPhase('');
    setSubmitProgress(0);
    progressAnim.setValue(0);
    setSubmitError(null);
    setIsSubmitComplete(false);
    onClose();
  }, [onClose, progressAnim]);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current) {
        clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const target = isSubmitComplete ? 100 : isSubmitting ? Math.min(100, Math.max(0, submitProgress)) : 0;
    Animated.timing(progressAnim, {
      toValue: target,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [isSubmitComplete, isSubmitting, progressAnim, submitProgress]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible,
    onClose: handleResetAndClose,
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
    if (isPickingRef.current || isSubmitting || isSubmitComplete) return;
    setSubmitError(null);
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
        mimeType:
          asset.mimeType ||
          (asset.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : undefined),
      });

      const picked: PickedDoc = {
        uri: compressed.uri,
        name: compressed.name,
        size: compressed.size,
        mimeType: compressed.mimeType,
      };

      if (docType === 'COR') setCorFile(picked);
      else setSoaFile(picked);

      // Run non-blocking advisory OCR pre-validation
      const reqSeq = ++validationSeqRef.current[docType];
      setDocValidations((prev) => ({
        ...prev,
        [docType]: { status: 'checking', expectedCode: docType },
      }));

      void (async () => {
        try {
          const validationResult = await validateCitizenGrantDocument(
            {
              uri: picked.uri,
              name: picked.name,
              size: picked.size,
              mimeType: picked.mimeType,
            } as DocumentPicker.DocumentPickerAsset,
            docType,
            {
              applicant_name: grantOverview.scholar?.scholar_name || undefined,
              institution_name:
                app?.institution_name || grantOverview.institution?.institution_name || undefined,
              student_id_lrn:
                (grantOverview.scholar as any)?.student_id_lrn ||
                (app as any)?.student_id_lrn ||
                undefined,
            }
          );
          if (validationSeqRef.current[docType] !== reqSeq) return;

          if (validationResult) {
            const specificReason =
              validationResult.advisory_reason || validationResult.message || undefined;
            setDocValidations((prev) => ({
              ...prev,
              [docType]: {
                status: validationResult.result,
                result: validationResult.result,
                detectedCode: validationResult.detected_document_code,
                expectedCode: validationResult.expected_document_code,
                confidence: validationResult.confidence,
                message: validationResult.message,
                advisoryReason: specificReason,
              },
            }));
          } else {
            const unavailableReason = 'Automatic document check unavailable — manual review applies.';
            setDocValidations((prev) => ({
              ...prev,
              [docType]: {
                status: 'INCONCLUSIVE',
                result: 'INCONCLUSIVE',
                expectedCode: docType,
                message: unavailableReason,
                advisoryReason: unavailableReason,
              },
            }));
          }
        } catch {
          if (validationSeqRef.current[docType] !== reqSeq) return;
          const errorReason = 'Automatic document check unavailable — manual review applies.';
          setDocValidations((prev) => ({
            ...prev,
            [docType]: {
              status: 'INCONCLUSIVE',
              result: 'INCONCLUSIVE',
              expectedCode: docType,
              message: errorReason,
              advisoryReason: errorReason,
            },
          }));
        }
      })();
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
    if (!canSubmit || isSubmitting || isSubmitComplete || submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitError(null);

    const existingAppId = app?.grant_application_id || draftAppIdRef.current;
    const needsCreate = !existingAppId;
    const needsCor = Boolean(corFile);
    const needsSoa = Boolean(isPrivateSchool && soaFile);
    const needsFinalize = !isForCompliance;
    const totalWeight =
      (needsCreate ? 15 : 0) +
      (needsCor ? 40 : 0) +
      (needsSoa ? 35 : 0) +
      (needsFinalize ? 15 : 0) || 100;
    let cursor = 0;
    const nextRange = (weight: number): [number, number] => {
      const start = Math.round((cursor / totalWeight) * 100);
      cursor += weight;
      const end = Math.round((cursor / totalWeight) * 100);
      return [start, end];
    };

    let currentStep = 'Preparing grant draft';
    setIsSubmitting(true);
    setSubmitPhase('Preparing submission...');
    setSubmitProgress(5);

    try {
      let targetAppId = existingAppId;

      if (!targetAppId) {
        currentStep = 'Creating grant application draft';
        const [startPct, endPct] = nextRange(15);
        setSubmitPhase('Creating draft...');
        setSubmitProgress(Math.max(8, startPct));
        const created = await createGrantApplication(grantOverview.institution?.partner_school_id);
        targetAppId = created?.grant_application_id;
        if (!targetAppId) {
          throw new Error('Server did not return a grant application ID.');
        }
        draftAppIdRef.current = targetAppId;
        setSubmitProgress(endPct);
      }

      if (corFile) {
        currentStep = 'Uploading COR';
        const [startPct, endPct] = nextRange(40);
        setSubmitPhase('Uploading COR...');
        setSubmitProgress(Math.max(startPct, 10));
        await uploadGrantDocument(
          targetAppId,
          'COR',
          corFile.uri,
          corFile.name,
          corFile.mimeType || 'image/jpeg',
          (pct) => {
            const scaled = startPct + Math.round((pct / 100) * (endPct - startPct));
            setSubmitProgress(scaled);
          }
        );
        setSubmitProgress(endPct);
      }

      if (isPrivateSchool && soaFile) {
        currentStep = 'Uploading SOA';
        const [startPct, endPct] = nextRange(35);
        setSubmitPhase('Uploading SOA...');
        setSubmitProgress(startPct);
        await uploadGrantDocument(
          targetAppId,
          'SOA',
          soaFile.uri,
          soaFile.name,
          soaFile.mimeType || 'image/jpeg',
          (pct) => {
            const scaled = startPct + Math.round((pct / 100) * (endPct - startPct));
            setSubmitProgress(scaled);
          }
        );
        setSubmitProgress(endPct);
      }

      if (!isForCompliance) {
        currentStep = 'Submitting grant requirements';
        const [startPct] = nextRange(15);
        setSubmitPhase('Submitting...');
        setSubmitProgress(Math.max(startPct, 90));
        await submitGrantApplication(targetAppId);
        setSubmitProgress(100);
      } else {
        setSubmitProgress(100);
      }

      // Transition to brief Complete state inside button, refresh stores/badge, then dismiss cleanly
      setIsSubmitting(false);
      setIsSubmitComplete(true);
      setSubmitPhase('Submitted');
      useScholarshipStore.getState().invalidate();
      void refreshActionNeededBadgeCount();
      onSubmitted();

      if (completeTimerRef.current) {
        clearTimeout(completeTimerRef.current);
      }
      completeTimerRef.current = setTimeout(() => {
        animateClose();
      }, 900);
    } catch (err: any) {
      const detail = sanitizeErrorMessage(err?.message, 'Please check your connection and try again.');
      const formattedDetail = detail.toLowerCase().includes(currentStep.toLowerCase())
        ? detail
        : `${currentStep} failed: ${detail}`;
      setIsSubmitComplete(false);
      setSubmitProgress(0);
      progressAnim.setValue(0);
      setSubmitPhase('');
      setSubmitError(formattedDetail);
    } finally {
      submitLockRef.current = false;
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

    const validation = docValidations[docType];
    const docLabel =
      docType === 'COR' ? 'Certificate of Registration (COR)' : 'Statement of Account (SOA)';

    return (
      <FileUploadField
        title={title}
        documentCode={docType}
        required
        file={displayFile}
        errorText={needsReplace && !picked ? `Replacement needed (${existing?.file_name || 'previous file'})` : null}
        statusHint={
          picked ? (
            <OcrValidationBadge
              validation={validation}
              docCode={docType}
              label={docLabel}
              hasFile={Boolean(picked)}
              isDarkMode={isDarkMode}
            />
          ) : null
        }
        disabled={isSubmitting || isPicking}
        onPress={() => handlePickDoc(docType)}
        onRemove={
          picked
            ? () => {
                validationSeqRef.current[docType] += 1;
                if (docType === 'COR') setCorFile(null);
                else setSoaFile(null);
                setDocValidations((prev) => ({
                  ...prev,
                  [docType]: { status: 'idle' },
                }));
                setSubmitError(null);
              }
            : undefined
        }
      />
    );
  };

  return (
    <>
      {isMounted ? (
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
            {submitError && !isSubmitting && !isSubmitComplete ? (
              <View
                style={[
                  localStyles.errorBanner,
                  isDarkMode && localStyles.errorBannerDark,
                  isNeutralDark && { backgroundColor: '#2B1620', borderColor: '#7F1D1D' },
                ]}
                accessibilityRole="alert"
              >
                <TriangleAlert
                  size={15}
                  color={isDarkMode ? '#FCA5A5' : '#B91C1C'}
                  style={{ marginTop: 1 }}
                />
                <Text
                  style={[
                    localStyles.errorBannerText,
                    isDarkMode && localStyles.errorBannerTextDark,
                  ]}
                >
                  {submitError}
                </Text>
              </View>
            ) : null}

            {!needsInstitutionSelection ? (() => {
              const progressPct = Math.min(100, Math.max(0, Math.round(submitProgress)));
              const trackColor = isNeutralDark
                ? '#27272A'
                : isDarkMode
                  ? '#1E293B'
                  : '#475569';
              const fillColor = isSubmitComplete
                ? (isDarkMode ? '#059669' : '#15803D')
                : isNeutralDark
                  ? '#52525B'
                  : isDarkMode
                    ? '#2563EB'
                    : '#1E3A8A';
              const fillWidth = progressAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              });
              const idleLabel = submitError && canSubmit ? 'Retry Submission' : 'Submit Grant Requirements';

              return (
                <TouchableOpacity
                  style={[
                    localStyles.submitBtn,
                    !canSubmit && !isSubmitting && !isSubmitComplete && localStyles.submitBtnDisabled,
                    isSubmitting && {
                      backgroundColor: trackColor,
                      borderWidth: isDarkMode ? 1 : 0,
                      borderColor: isNeutralDark ? palette.border : '#334155',
                    },
                    isSubmitComplete && {
                      backgroundColor: fillColor,
                    },
                  ]}
                  onPress={handleSubmit}
                  disabled={!canSubmit || isSubmitting || isSubmitComplete}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isSubmitComplete
                      ? 'Submitted'
                      : isSubmitting
                        ? `${submitPhase || 'Uploading'} ${progressPct}%`
                        : idleLabel
                  }
                >
                  {isSubmitting || isSubmitComplete ? (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        localStyles.submitProgressFill,
                        {
                          width: fillWidth,
                          backgroundColor: fillColor,
                        },
                      ]}
                    />
                  ) : null}

                  <View style={localStyles.submitContentLayer}>
                    {isSubmitComplete ? (
                      <>
                        <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
                        <Text style={localStyles.submitBtnText}>Submitted</Text>
                      </>
                    ) : isSubmitting ? (
                      <>
                        <ActivityIndicator color="#FFFFFF" size="small" />
                        <Text
                          style={[
                            localStyles.submitBtnText,
                            { fontVariant: ['tabular-nums'] },
                          ]}
                        >
                          {submitPhase || 'Uploading...'} {progressPct}%
                        </Text>
                      </>
                    ) : (
                      <Text style={localStyles.submitBtnText}>{idleLabel}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })() : null}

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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBannerDark: {
    backgroundColor: '#2B1620',
    borderColor: '#7F1D1D',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#991B1B',
    lineHeight: 17,
  },
  errorBannerTextDark: {
    color: '#FECACA',
  },
  submitBtn: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    height: 46,
    borderRadius: 12,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitProgressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  submitContentLayer: {
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
