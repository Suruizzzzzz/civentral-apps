import { formatDate } from '@/utils/dateUtils';
import { useRouter } from 'expo-router';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowDownToLine, CircleCheck, Clock, FileText } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { InAppDocumentViewerModal } from '@/src/components/document-viewer/InAppDocumentViewerModal';
import { useEducationTheme } from '../styles/common.styles';
import { sanitizeErrorMessage } from '@/src/utils';
import { isIdPhotoRequirement } from '@/src/utils/idPhotoPicker';
import { useComplianceForm } from './hooks/useComplianceForm';

export function NewApplicantComplianceScreen() {
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const insets = useSafeAreaInsets();

  const {
    isLoading,
    setIsLoading,
    refreshing,
    error,
    complianceData,
    selectedFiles,
    isSubmittingCompId,
    actionLoadingDocKey,
    viewerModalVisible,
    setViewerModalVisible,
    viewerLocalUri,
    viewerFilename,
    viewerMimeType,
    viewerTitle,
    viewerRefNumber,
    viewerStatus,
    viewerDate,
    loadComplianceData,
    onRefresh,
    handlePickDocument,
    handleOriginalDocAction,
    handleSubmitReplacement,
    isVideoRequirement,
  } = useComplianceForm();

  const requests = complianceData?.compliance_requests || [];

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 12) + 108 },
      ]}
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: palette.bg }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accentFill]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to New Applicant"
        onPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/education/new-applicant' as any);
          }
        }}
        title="Application Compliance"
        subtitle="Submit document corrections requested by the Scholarship Secretariat."
        containerStyle={{ marginBottom: 20 }}
      />

      {/* ERROR STATE */}
      {error ? (
        <View style={[styles.card, isDarkMode && card, { borderColor: '#EF4444', borderWidth: 1, padding: 16 }]}>
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            Unable to load compliance requests.
          </Text>
          <Text style={{ color: isDarkMode ? palette.textMuted : '#64748B', fontSize: 13, marginBottom: 12 }}>
            {sanitizeErrorMessage(error, 'Unable to load application compliance requests.')}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: 8,
              alignSelf: 'flex-start',
            }}
            onPress={() => {
              setIsLoading(true);
              loadComplianceData();
            }}
          >
            <Text style={{ color: palette.accentText, fontWeight: '600' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={{ gap: 16 }}>
          {[0, 1].map((idx) => (
            <View
              key={idx}
              style={[
                styles.card,
                isDarkMode && card,
                { gap: 12 },
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <View style={{ gap: 6, flex: 1 }}>
                  <Skeleton width="72%" height={16} borderRadius={5} />
                  <Skeleton width="48%" height={12} borderRadius={5} />
                </View>
                <Skeleton width={82} height={22} borderRadius={6} />
              </View>
              <Skeleton width="100%" height={44} borderRadius={10} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                <Skeleton width="52%" height={13} borderRadius={5} />
                <Skeleton width={88} height={34} borderRadius={8} />
              </View>
              <Skeleton width="100%" height={44} borderRadius={10} />
            </View>
          ))}
        </View>
      ) : requests.length === 0 ? (
        <View
          style={[
            styles.card,
            isDarkMode && card,
            { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20 },
          ]}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: isDarkMode ? '#064E3B' : '#DCFCE7',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
              <CircleCheck
                size={32}
                color={isDarkMode ? '#34D399' : '#16A34A'}
              />
          </View>
          <Text style={[styles.emptyTitle, isDarkMode && { color: palette.text }]}>
            No Compliance Required
          </Text>
          <Text style={[styles.emptySub, isDarkMode && { color: palette.textMuted }]}>
            Your scholarship application has no outstanding document correction requests.
          </Text>
        </View>
      ) : (
        requests.map((item) => {
          const isSubmitted = item.status === 'Submitted';
          const isPending = item.status === 'Pending' || item.status === 'Overdue';
          const pickedFile = selectedFiles[item.compliance_id];
          const isSubmitting = isSubmittingCompId === item.compliance_id;
          const targetDoc = item.target_document;
          const replDoc = item.replacement_document;

          return (
            <View
              key={item.compliance_id}
              style={[styles.card, isDarkMode && card]}
            >
              {/* STATUS BADGE */}
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.reqTitle, isDarkMode && { color: palette.text }]}>
                    {(item.target_document && item.target_document.document_name) ? item.target_document.document_name : (item.requirement_title && !item.requirement_title.startsWith('Replacement:') && !item.requirement_title.match(/\.(png|jpg|jpeg|pdf|mp4|mov|webm|avi)$/i)) ? item.requirement_title : (isVideoRequirement(item) ? 'Video Replacement Request' : 'Document Replacement Request')}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: isDarkMode ? palette.textMuted : '#64748B', marginTop: 2 }}>
                    Type: {item.compliance_type === 'Document Replacement' ? 'Replacement Required' : item.compliance_type}
                  </Text>
                  <Text style={[styles.codeText, isDarkMode && { color: palette.textMuted }]}>
                    Ref Code: {item.compliance_code}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: isSubmitted
                        ? isDarkMode
                          ? '#052E16'
                          : '#DCFCE7'
                        : item.status === 'Overdue'
                          ? isDarkMode
                            ? '#450A0A'
                            : '#FEE2E2'
                          : isDarkMode
                            ? '#451A03'
                            : '#FEF3C7',
                      borderWidth: isDarkMode ? 1 : 0,
                      borderColor: isSubmitted
                        ? '#15803D'
                        : item.status === 'Overdue'
                          ? '#B91C1C'
                          : '#B45309',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: isSubmitted
                          ? isDarkMode
                            ? '#4ADE80'
                            : '#16A34A'
                          : item.status === 'Overdue'
                            ? isDarkMode
                              ? '#FCA5A5'
                              : '#DC2626'
                            : isDarkMode
                              ? '#FDE68A'
                              : '#D97706',
                      },
                    ]}
                  >
                    {isSubmitted ? 'Awaiting Review' : item.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* INSTRUCTIONS BOX */}
              {item.instructions ? (
                <View
                  style={[
                    styles.instructionsBox,
                    isDarkMode && { backgroundColor: '#451A03', borderColor: '#B45309' },
                  ]}
                >
                  <Text
                    style={[
                      styles.instructionsHeader,
                      isDarkMode && { color: '#FDE68A' },
                    ]}
                  >
                    Coordinator Remarks / Instructions:
                  </Text>
                  <Text
                    style={[
                      styles.instructionsText,
                      isDarkMode && { color: '#FEF3C7' },
                    ]}
                  >
                    {item.instructions}
                  </Text>
                </View>
              ) : null}

              {/* DUE DATE */}
              {item.due_at ? (
                <View style={styles.infoRow}>
                  <Clock size={14} color="#D97706" />
                  <Text style={[styles.infoText, isDarkMode && { color: '#CBD5E1' }]}>
                    Deadline: {formatDate(item.due_at, '—')}
                  </Text>
                </View>
              ) : null}

              {/* ORIGINAL SUBMITTED DOCUMENT */}
              {targetDoc ? (
                <View style={[styles.docBox, isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#111827', borderColor: '#374151' })]}>
                  <Text style={[styles.docBoxTitle, isDarkMode && { color: palette.text }]}>
                    Original Submitted File
                  </Text>
                  <Text style={[styles.docBoxSub, isDarkMode && { color: palette.textMuted }]}>
                    {targetDoc.original_filename} ({(targetDoc.file_size / 1024).toFixed(0)} KB)
                  </Text>

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                    <TouchableOpacity
                      style={[styles.docActionBtn, isNeutralDark && primaryBtn]}
                      disabled={Boolean(actionLoadingDocKey)}
                      onPress={() => handleOriginalDocAction(targetDoc.application_document_id, targetDoc.original_filename, 'view')}
                      activeOpacity={0.8}
                    >
                      {actionLoadingDocKey === `orig_${targetDoc.application_document_id}_view` ? (
                        <ActivityIndicator size="small" color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                      ) : (
                        <FileText size={14} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                      )}
                      <Text style={[styles.docActionText, isNeutralDark && primaryBtnText]}>View Original</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.docActionBtn, { backgroundColor: '#475569' }]}
                      disabled={Boolean(actionLoadingDocKey)}
                      onPress={() => handleOriginalDocAction(targetDoc.application_document_id, targetDoc.original_filename, 'download')}
                      activeOpacity={0.8}
                    >
                      {actionLoadingDocKey === `orig_${targetDoc.application_document_id}_download` ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <ArrowDownToLine size={14} color="#FFFFFF" />
                      )}
                      <Text style={styles.docActionText}>Download Original</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}

              {/* REPLACEMENT DOCUMENT FORM OR SUBMITTED STATE */}
              {isSubmitted ? (
                <View style={styles.submittedBanner}>
                  <CircleCheck size={20} color="#16A34A" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.submittedBannerTitle}>Replacement Submitted — Awaiting Review</Text>
                    <Text style={styles.submittedBannerSub}>
                      Your replacement document has been submitted and is currently being validated by the Secretariat.
                    </Text>
                    {replDoc ? (
                      <Text style={styles.submittedFileMeta}>
                        File: {replDoc.replacement_filename} • Submitted: {formatDate(replDoc.submitted_at, '—')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ) : isPending ? (
                <View style={{ marginTop: 14 }}>
                  <FileUploadField
                    variant="plain"
                    documentCode={item.target_document?.document_code}
                    title={
                      isVideoRequirement(item)
                        ? 'Upload Video Replacement'
                        : isIdPhotoRequirement(item)
                          ? 'Upload 1x1 ID Photo Replacement'
                          : 'Upload Document Replacement'
                    }
                    description={
                      isVideoRequirement(item)
                        ? 'MP4, MOV, WEBM up to 60MB'
                        : isIdPhotoRequirement(item)
                          ? 'PNG, JPG up to 5MB (1:1 square)'
                          : 'PDF, PNG, JPG up to 10MB'
                    }
                    required
                    file={
                      pickedFile
                        ? {
                            name: pickedFile.name,
                            size: pickedFile.size,
                            uri: pickedFile.uri,
                            mimeType: pickedFile.mimeType,
                            documentCode:
                              pickedFile.documentCode || item.target_document?.document_code,
                          }
                        : null
                    }
                    emptyLabel={
                      isVideoRequirement(item)
                        ? 'Select replacement video'
                        : isIdPhotoRequirement(item)
                          ? 'Select 1x1 ID photo'
                          : 'Select replacement file'
                    }
                    onPress={() => handlePickDocument(item)}
                  />

                  <TouchableOpacity
                    style={[
                      styles.submitBtn,
                      isNeutralDark && primaryBtn,
                      (!pickedFile || isSubmitting) && styles.submitBtnDisabled,
                    ]}
                    disabled={!pickedFile || isSubmitting}
                    onPress={() => handleSubmitReplacement(item)}
                    activeOpacity={0.8}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color={isNeutralDark && pickedFile ? palette.accentText : '#FFFFFF'} />
                    ) : (
                      <CircleCheck size={16} color={isNeutralDark && pickedFile ? palette.accentText : '#FFFFFF'} />
                    )}
                    <Text style={[styles.submitBtnText, isNeutralDark && pickedFile && !isSubmitting && primaryBtnText]}>
                      {isSubmitting ? 'Submitting Replacement...' : 'Submit Replacement'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          );
        })
      )}
      {/* IN-APP DOCUMENT VIEWER MODAL */}
      <InAppDocumentViewerModal
        visible={viewerModalVisible}
        onClose={() => setViewerModalVisible(false)}
        localUri={viewerLocalUri}
        filename={viewerFilename}
        mimeType={viewerMimeType}
        documentTitle={viewerTitle}
        referenceNumber={viewerRefNumber}
        statusBadge={viewerStatus}
        date={viewerDate}
      />
    </ScrollView>
    </SharedAxisZView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  backIcon: {
    transform: [{ rotate: '180deg' }],
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  screenSub: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  reqTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  codeText: {
    fontSize: 12,
    color: '#64748B',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  instructionsBox: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  instructionsHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 13,
    color: '#78350F',
    lineHeight: 18,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 13,
    color: '#475569',
  },
  docBox: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  docBoxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  docBoxSub: {
    fontSize: 12,
    color: '#64748B',
  },
  docActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E3A8A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  docActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  submittedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  submittedBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 2,
  },
  submittedBannerSub: {
    fontSize: 12,
    color: '#15803D',
    lineHeight: 16,
  },
  submittedFileMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#166534',
    marginTop: 6,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  pickerBtnActive: {
    borderColor: '#1E3A8A',
    backgroundColor: '#EFF6FF',
  },
  pickerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  fileMetaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  fileMetaName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  fileMetaSize: {
    fontSize: 11,
    color: '#15803D',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1E3A8A',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  submitBtnDisabled: {
    backgroundColor: '#94A3B8',
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
});
