import { ChevronRight, TriangleAlert, X } from 'lucide-react-native';
import React from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { AppDialog } from '@/src/components/ui/AppDialog';
import { Badge } from '@/src/components/ui/Badge';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { formatDate } from '@/utils/dateUtils';
import { useEducationTheme } from '../../styles/common.styles';
import type { CitizenRenewalOverview } from '../api/renewalApi';
import { useRenewalApplication } from '../useRenewalApplication';

export interface RenewalApplicationBottomSheetProps {
  visible: boolean;
  overview: CitizenRenewalOverview | null;
  isDarkMode: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

function formatCompactRenewalPeriod(rawPeriod?: string | null): string {
  if (!rawPeriod) return '';
  const cleaned = rawPeriod
    .replace(/\bA\.?Y\.?\s*/gi, '')
    .replace(/\bSemester\b/gi, 'Sem')
    .replace(/(\d{4})\s*-\s*(\d{4})/g, '$1–$2')
    .trim();

  const parts = cleaned
    .split(/\s*[•·—]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 2) {
    const [first, second] = parts;
    if (/^\d{4}–\d{4}$/.test(first)) {
      return `${second} ${first}`;
    }
    return `${first} ${second}`;
  }
  return cleaned;
}

export function RenewalApplicationBottomSheet({
  visible,
  overview,
  isDarkMode,
  onClose,
  onSubmitted,
}: RenewalApplicationBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const {
    isNeutralDark,
    palette,
    card,
    primaryBtn,
    primaryBtnText,
    badge,
    badgeText,
  } = useEducationTheme();

  const {
    files,
    docValidations,
    showConfirmModal,
    setShowConfirmModal,
    submitting,
    submitProgress,
    submitStage,
    pickingSlot,
    submitError,
    submitSuccess,
    handlePickDocument,
    handleRemoveDocument,
    resetSubmissionState,
    isFormComplete,
    handleSubmitPress,
    handleConfirmSubmit,
    dialogProps,
    periodText,
  } = useRenewalApplication({
    externalOverview: overview,
    sheetVisible: visible,
    onSubmitted,
  });

  const handleCloseAttempt = () => {
    if (submitting) return;
    onClose();
  };

  const sheetOpen = visible && !submitSuccess;

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: sheetOpen,
    onClose: handleCloseAttempt,
  });

  const handleDismissSuccess = () => {
    resetSubmissionState();
    onSubmitted?.();
    onClose();
  };

  if (!isMounted && !submitSuccess && !dialogProps.visible && !showConfirmModal) {
    return null;
  }

  const uploadedCount = (files.cor ? 1 : 0) + (files.cog ? 1 : 0);
  const programName = overview?.program?.program_name || 'Academic Scholarship';
  const categoryName = overview?.program?.category_name;
  const compactPeriod = formatCompactRenewalPeriod(periodText);
  const windowLabel = overview?.renewal_period
    ? `Window: ${formatDate(overview.renewal_period.opening_date)} – ${formatDate(overview.renewal_period.closing_date)}`
    : null;

  return (
    <>
      {isMounted && !submitSuccess ? (
        <Modal
          visible={isMounted}
          transparent
          animationType="none"
          statusBarTranslucent
          onRequestClose={() => {
            if (!submitting) animateClose();
          }}
        >
          <View style={sheetStyles.overlay} accessibilityViewIsModal={true}>
            <Animated.View
              style={[
                sheetStyles.backdrop,
                { opacity: backdropOpacity },
                isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
              ]}
            >
              <Pressable
                style={sheetStyles.backdropTap}
                onPress={() => {
                  if (!submitting) animateClose();
                }}
              />
            </Animated.View>

            <Animated.View
              style={[
                sheetStyles.sheet,
                {
                  paddingBottom: Math.max(insets.bottom + 18, 26),
                  transform: [{ translateY }],
                },
                isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
              ]}
            >
              {/* Drag Handle + Program Identity Header */}
              <View {...panHandlers}>
                <View style={sheetStyles.handleRow}>
                  <View
                    style={[
                      sheetStyles.handleBar,
                      isDarkMode && { backgroundColor: isNeutralDark ? palette.border : '#475569' },
                    ]}
                  />
                </View>

                <View
                  style={[
                    sheetStyles.header,
                    isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#334155' },
                  ]}
                >
                  <View style={sheetStyles.headerMainRow}>
                    <View style={sheetStyles.headerTextCol}>
                      <View style={sheetStyles.badgeRow}>
                        <Badge
                          label="OPEN"
                          variant="info"
                          style={badge}
                          textStyle={badgeText}
                        />
                        {categoryName ? (
                          <Badge label={categoryName} variant="neutral" />
                        ) : null}
                      </View>
                      <Text
                        style={[sheetStyles.title, isDarkMode && { color: palette.text }]}
                        numberOfLines={2}
                        ellipsizeMode="tail"
                      >
                        {programName}
                      </Text>
                      <Text
                        style={[sheetStyles.metaPrimary, isDarkMode && { color: palette.textSecondary }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {compactPeriod}
                      </Text>
                      {windowLabel ? (
                        <Text
                          style={[sheetStyles.metaSecondary, { color: palette.textMuted }]}
                          numberOfLines={1}
                        >
                          {windowLabel}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={[
                        sheetStyles.closeIconBtn,
                        isDarkMode && { backgroundColor: palette.bg },
                        submitting && { opacity: 0.45 },
                      ]}
                      onPress={() => {
                        if (!submitting) animateClose();
                      }}
                      disabled={submitting}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel="Close renewal checklist"
                    >
                      <X
                        size={17}
                        color={isDarkMode ? palette.textSecondary : '#475569'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Scrollable Document Checklist */}
              <ScrollView
                style={sheetStyles.scroll}
                contentContainerStyle={sheetStyles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {submitError ? (
                  <View
                    style={[
                      sheetStyles.errorBanner,
                      isDarkMode && { backgroundColor: '#2B1620', borderColor: '#7F1D1D' },
                    ]}
                  >
                    <TriangleAlert size={18} color={isDarkMode ? '#F87171' : '#DC2626'} />
                    <Text
                      style={[
                        sheetStyles.errorBannerText,
                        isDarkMode && { color: '#FECACA' },
                      ]}
                    >
                      {submitError}
                    </Text>
                    {isFormComplete && !submitting ? (
                      <TouchableOpacity
                        onPress={() => void handleConfirmSubmit()}
                        activeOpacity={0.8}
                        style={[sheetStyles.retryPill, primaryBtn]}
                      >
                        <Text style={[sheetStyles.retryPillText, primaryBtnText]}>
                          Retry
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}

                {/* Checklist Heading & Counter */}
                <View style={sheetStyles.checklistHeader}>
                  <Text style={[sheetStyles.checklistTitle, isDarkMode && { color: palette.text }]}>
                    Renewal Document Checklist
                  </Text>
                  <View style={sheetStyles.checklistMetaRow}>
                    <View
                      style={[
                        sheetStyles.counterPill,
                        isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceAlt : '#334155' },
                      ]}
                    >
                      <Text
                        style={[
                          sheetStyles.counterPillText,
                          isDarkMode && { color: isNeutralDark ? palette.text : '#F1F5F9' },
                        ]}
                      >
                        {uploadedCount} / 2 Uploaded
                      </Text>
                    </View>
                    <Text style={[sheetStyles.formatHint, { color: palette.textMuted }]}>
                      PDF, PNG, JPG · Max 5 MB
                    </Text>
                  </View>
                </View>

                <View style={{ gap: 12 }}>
                  {/* 1. PROOF OF ENROLLMENT (COR) */}
                  <FileUploadField
                    variant="card"
                    flatCard
                    documentCode="COR"
                    title="Proof of Enrollment"
                    description="Certificate of Registration (COR)"
                    emptyLabel="Select COR"
                    required
                    file={
                      files.cor
                        ? {
                            name: files.cor.name,
                            size: files.cor.size,
                            uri: files.cor.uri,
                            mimeType: files.cor.mimeType,
                            documentCode: files.cor.documentCode || 'COR',
                          }
                        : null
                    }
                    disabled={Boolean(pickingSlot) || docValidations.cor.status === 'checking' || submitting}
                    onPress={() => handlePickDocument('cor')}
                    onRemove={
                      files.cor && !submitting && docValidations.cor.status !== 'checking'
                        ? () => handleRemoveDocument('cor')
                        : undefined
                    }
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cor}
                        hasFile={Boolean(files.cor)}
                        docCode="COR"
                        label="Proof of Enrollment (COR)"
                        isDarkMode={isDarkMode}
                        inconclusiveHelper="Manual review will not block submission once all required files are attached."
                      />
                    }
                  />

                  {/* 2. ACADEMIC RECORD (COG) */}
                  <FileUploadField
                    variant="card"
                    flatCard
                    documentCode="COG"
                    title="Academic Record"
                    description="Certificate of Grades (COG) or TOR"
                    emptyLabel="Select COG"
                    required
                    file={
                      files.cog
                        ? {
                            name: files.cog.name,
                            size: files.cog.size,
                            uri: files.cog.uri,
                            mimeType: files.cog.mimeType,
                            documentCode: files.cog.documentCode || 'COG',
                          }
                        : null
                    }
                    disabled={Boolean(pickingSlot) || docValidations.cog.status === 'checking' || submitting}
                    onPress={() => handlePickDocument('cog')}
                    onRemove={
                      files.cog && !submitting && docValidations.cog.status !== 'checking'
                        ? () => handleRemoveDocument('cog')
                        : undefined
                    }
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cog}
                        hasFile={Boolean(files.cog)}
                        docCode="COG"
                        label="Academic Record (COG)"
                        isDarkMode={isDarkMode}
                        inconclusiveHelper="Manual review will not block submission once all required files are attached."
                      />
                    }
                  />
                </View>
              </ScrollView>

              {/* Sticky Footer Action */}
              <View
                style={[
                  sheetStyles.footer,
                  isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#334155' },
                ]}
              >
                {(() => {
                  const progressPct = Math.min(100, Math.max(0, Math.round(submitProgress)));
                  const trackColor = isNeutralDark
                    ? '#27272A'
                    : isDarkMode
                      ? '#1E293B'
                      : '#475569';
                  const fillColor = isNeutralDark
                    ? '#52525B'
                    : isDarkMode
                      ? '#2563EB'
                      : '#1E3A8A';
                  const idleLabel = submitError && isFormComplete ? 'Retry Submission' : 'Apply for Renewal';

                  return (
                    <TouchableOpacity
                      style={[
                        sheetStyles.submitBtn,
                        primaryBtn,
                        !isFormComplete && !submitting && {
                          backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceAlt : '#0F172A') : '#E2E8F0',
                          borderWidth: 1,
                          borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#334155') : '#CBD5E1',
                          shadowOpacity: 0,
                          elevation: 0,
                        },
                        submitting && {
                          backgroundColor: trackColor,
                          borderWidth: isDarkMode ? 1 : 0,
                          borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#334155') : undefined,
                          shadowOpacity: 0,
                          elevation: 0,
                        },
                      ]}
                      onPress={handleSubmitPress}
                      disabled={!isFormComplete || submitting}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={idleLabel}
                    >
                      {submitting ? (
                        <View
                          pointerEvents="none"
                          style={[
                            sheetStyles.submitProgressFill,
                            {
                              width: `${progressPct}%`,
                              backgroundColor: fillColor,
                            },
                          ]}
                        />
                      ) : null}

                      {submitting ? (
                        <View style={sheetStyles.submitContentLayer}>
                          <ActivityIndicator color="#FFFFFF" size="small" />
                          <Text
                            style={[
                              sheetStyles.submitBtnText,
                              {
                                color: '#FFFFFF',
                                fontVariant: ['tabular-nums'],
                              },
                            ]}
                          >
                            {submitStage || 'Uploading & verifying...'} {progressPct}%
                          </Text>
                        </View>
                      ) : (
                        <View style={sheetStyles.submitContentLayer}>
                          <Text
                            style={[
                              sheetStyles.submitBtnText,
                              primaryBtnText,
                              !isFormComplete && { color: isDarkMode ? palette.textMuted : '#64748B' },
                            ]}
                          >
                            {idleLabel}
                          </Text>
                          <ChevronRight
                            size={16}
                            color={!isFormComplete ? (isDarkMode ? palette.textMuted : '#64748B') : palette.accentText}
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })()}
              </View>
            </Animated.View>
          </View>
        </Modal>
      ) : null}

      {/* Confirmation, Validation & Success Dialogs (rendered outside Modal so they stack on top) */}
      <AppDialog
        visible={showConfirmModal}
        title="Apply for Renewal?"
        message="Please confirm that the uploaded Proof of Enrollment and Academic Record are accurate. After submission, your application will be reviewed by the scholarship coordinator."
        tone="info"
        icon="file-text"
        secondaryAction={{
          label: 'Cancel',
          onPress: () => setShowConfirmModal(false),
        }}
        primaryAction={{
          label: 'Confirm & Apply',
          onPress: () => {
            setShowConfirmModal(false);
            void handleConfirmSubmit();
          },
        }}
        onDismiss={() => setShowConfirmModal(false)}
      />

      <AppDialog
        visible={submitSuccess}
        title="Renewal Submitted"
        message="Your scholarship renewal application has been submitted successfully and is now queued for coordinator review."
        tone="success"
        centered
        dismissable={false}
        summaryRows={[
          { label: 'Submitted Docs', value: 'COR, COG' },
          { label: 'Period', value: compactPeriod || periodText },
        ]}
        primaryAction={{
          label: 'Done',
          onPress: handleDismissSuccess,
        }}
      />

      <AppDialog {...dialogProps} />
    </>
  );
}

const sheetStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: '86%',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
    lineHeight: 23,
  },
  metaPrimary: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  metaSecondary: {
    fontSize: 12,
    fontWeight: '500',
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#991B1B',
    lineHeight: 17,
  },
  retryPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  checklistHeader: {
    gap: 6,
  },
  checklistTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  checklistMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  counterPill: {
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  counterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    fontVariant: ['tabular-nums'],
  },
  formatHint: {
    fontSize: 12,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  submitBtn: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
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
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
