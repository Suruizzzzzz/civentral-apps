import { formatDate } from '@/utils/dateUtils';
import React from 'react';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Badge } from '@/src/components/ui/Badge';
import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { getStatusBadgeVariant } from '@/src/utils/statusTheme';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { styles } from './styles/RenewalApplication.styles';
import {
  SelectedFileState,
  useRenewalApplication,
} from './useRenewalApplication';

export type { SelectedFileState };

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

interface RenewalBackButtonProps {
  onPress: () => void;
  isDarkMode: boolean;
}

function RenewalBackButton({ onPress }: RenewalBackButtonProps) {
  return (
    <SeamlessBackHeader
      label="Back to Scholarship Renewal"
      onPress={onPress}
    />
  );
}


export function RenewalApplicationScreen() {
  const {
    router,
    isDarkMode,
    insets,
    loading,
    refreshing,
    overview,
    fetchError,
    files,
    docValidations,
    showConfirmModal,
    setShowConfirmModal,
    submitting,
    submitError,
    submitSuccess,
    loadData,
    onRefresh,
    handlePickDocument,
    isFormComplete,
    handleSubmitPress,
    handleConfirmSubmit,
    formatFileSize,
    canApply,
    handleGoBack,
    getHeaderBadgeText,
    periodText,
    statusConfig,
  } = useRenewalApplication();

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
          colors={['#1E3A8A']}
        />
      }
    >
      <RenewalBackButton onPress={handleGoBack} isDarkMode={isDarkMode} />

      {/* SKELETON OR CONTENT */}
      {loading ? (
        <View style={{ gap: 14 }}>
          <Skeleton height={140} borderRadius={16} />
          <Skeleton height={100} borderRadius={16} />
          <Skeleton height={180} borderRadius={16} />
        </View>
      ) : fetchError ? (
        <View style={[styles.card, { alignItems: 'center', padding: 24 }, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
          <IconSymbol name="exclamationmark.triangle.fill" size={36} color="#EF4444" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#EF4444', marginTop: 8 }}>
            Unable to Load Form
          </Text>
          <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B', textAlign: 'center', marginTop: 4, marginBottom: 16 }}>
            {fetchError}
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#1E3A8A', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 }}
            onPress={loadData}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : submitSuccess ? (
        /* SUCCESS SCREEN STATE */
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 36 }, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
          <IconSymbol name="checkmark.circle.fill" size={56} color="#16A34A" />
          <Text style={[styles.programTitle, { fontSize: 22, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: '#F8FAFC' }]}>
            Renewal Submitted
          </Text>
          <Text style={[styles.sectionDescription, { textAlign: 'center', marginTop: 6, paddingHorizontal: 16 }, isDarkMode && { color: '#94A3B8' }]}>
            Your scholarship renewal application has been submitted successfully and is now queued for coordinator review.
          </Text>
          <TouchableOpacity
            style={[styles.submitBtn, { marginTop: 24, paddingHorizontal: 28 }]}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={styles.submitBtnText}>Return to Scholarship Renewal</Text>
          </TouchableOpacity>
        </View>
      ) : overview?.state === 'NOT_A_SCHOLAR' ? (
        /* NON-SCHOLAR EMPTY STATE GUARD */
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
          <IconSymbol name="info.circle.fill" size={52} color="#64748B" />
          <Text style={[styles.programTitle, { fontSize: 20, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: '#F8FAFC' }]}>
            Scholarship Renewal Restricted
          </Text>
          <Text style={[styles.sectionDescription, { textAlign: 'center', marginTop: 8, paddingHorizontal: 8, lineHeight: 20 }, isDarkMode && { color: '#94A3B8' }]}>
            Renewal is exclusively available to verified scholars enrolled in active municipal education programs. If you believe this is an error, please coordinate with your scholarship administrator or explore new scholarship opportunities.
          </Text>
          <View style={{ width: '100%', gap: 10, marginTop: 24 }}>
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: '#1E3A8A' }]}
              onPress={() => router.replace('/(tabs)/education' as any)}
            >
              <Text style={styles.submitBtnText}>Return to Education Hub</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: isDarkMode ? '#334155' : '#E2E8F0' }]}
              onPress={() => router.replace('/education/renewal' as any)}
            >
              <Text style={[styles.submitBtnText, { color: isDarkMode ? '#F8FAFC' : '#1E293B' }]}>
                Back to Renewal Overview
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          {/* 1. COMPACT RENEWAL IDENTITY CARD */}
          <View style={[styles.card, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
            <View style={styles.headerMainRow}>
              {/* Left Column: Status Badge, Category, Program Title, Academic Period */}
              <View style={styles.headerTextCol}>
                <View style={styles.headerBadgeWrap}>
                  <Badge
                    label={canApply && !overview?.renewal ? 'OPEN' : getHeaderBadgeText()}
                    variant={canApply && !overview?.renewal ? 'info' : getStatusBadgeVariant(getHeaderBadgeText())}
                    style={
                      canApply && !overview?.renewal
                        ? isDarkMode
                          ? { backgroundColor: '#172554', borderWidth: 1, borderColor: '#1E3A8A' }
                          : { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' }
                        : undefined
                    }
                    textStyle={
                      canApply && !overview?.renewal
                        ? { color: isDarkMode ? '#BFDBFE' : '#1E3A8A' }
                        : undefined
                    }
                  />
                  {overview?.program?.category_name && (
                    <Badge variant="neutral" label={overview.program.category_name} />
                  )}
                </View>
                <Text
                  style={[styles.headerProgramTitle, isDarkMode && { color: '#F8FAFC' }]}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {overview?.program?.program_name || 'Academic Scholarship'}
                </Text>
                <Text
                  style={[styles.headerAcademicPeriod, isDarkMode && { color: '#CBD5E1' }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {formatCompactRenewalPeriod(periodText)}
                </Text>
                {overview?.renewal_period ? (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '500',
                      color: isDarkMode ? '#94A3B8' : '#64748B',
                      marginTop: 2,
                    }}
                    numberOfLines={1}
                  >
                    Window: {formatDate(overview.renewal_period.opening_date)} – {formatDate(overview.renewal_period.closing_date)}
                  </Text>
                ) : null}
              </View>

              {/* Right Column: Royal Navy Blue Icon Tile */}
              <View style={[styles.headerArtworkBox, isDarkMode && styles.headerArtworkBoxDark]}>
                <IconSymbol
                  name="book.closed.fill"
                  size={22}
                  color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                />
              </View>
            </View>

            {/* Secondary Metadata: Program Code & Scholar Code */}
            {(overview?.program?.program_code || overview?.scholar?.scholar_code) && (
              <View style={[styles.headerMetaDividerRow, isDarkMode && { borderTopColor: '#334155' }]}>
                {overview?.program?.program_code ? (
                  <Text style={[styles.headerMetaText, isDarkMode && { color: '#94A3B8' }]}>
                    Program: <Text style={{ fontWeight: '600', color: isDarkMode ? '#CBD5E1' : '#334155' }}>{overview.program.program_code}</Text>
                  </Text>
                ) : null}
                {overview?.scholar?.scholar_code ? (
                  <Text style={[styles.headerMetaText, isDarkMode && { color: '#94A3B8' }]}>
                    Scholar: <Text style={{ fontWeight: '600', color: isDarkMode ? '#CBD5E1' : '#334155' }}>{overview.scholar.scholar_code}</Text>
                  </Text>
                ) : null}
              </View>
            )}
          </View>

          {/* 2. STATUS HERO + DETAILS (ONLY WHEN RENEWAL EXISTS OR WINDOW CLOSED) */}
          {!(canApply && !overview?.renewal) ? (
            <>
              <View
                style={[
                  styles.card,
                  styles.statusHeroCard,
                  {
                    backgroundColor: isDarkMode ? statusConfig.bgDark : statusConfig.bgLight,
                    borderColor: isDarkMode ? statusConfig.borderDark : statusConfig.borderLight,
                  },
                ]}
              >
                <View style={styles.statusHeroHeader}>
                  <IconSymbol name={statusConfig.icon as any} size={18} color={statusConfig.color} />
                  <Text style={[styles.statusHeroTitle, isDarkMode && { color: '#F8FAFC' }]}>
                    {statusConfig.title}
                  </Text>
                </View>
                <Text style={[styles.statusHeroDesc, isDarkMode && { color: '#CBD5E1' }]}>
                  {statusConfig.description}
                </Text>

                {overview?.renewal?.submitted_at && (
                  <Text style={[styles.statusHeroMeta, isDarkMode && { color: '#94A3B8' }]}>
                    Submitted {formatDate(overview.renewal.submitted_at)}
                  </Text>
                )}

                {(overview?.renewal?.citizen_action_required || overview?.renewal?.renewal_status === 'For Compliance' || overview?.renewal?.renewal_status === 'Returned') && (
                  <TouchableOpacity
                    style={styles.complianceActionBtn}
                    onPress={() => router.push('/education/renewal/compliance' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.complianceActionBtnText}>Open Renewal Compliance</Text>
                    <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>

              {(overview?.renewal || overview?.renewal_period || overview?.upcoming_renewal_period) && (
                <View style={[styles.card, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.cardSectionLabel, isDarkMode && { color: '#94A3B8' }]}>
                      RENEWAL DETAILS
                    </Text>
                  </View>

                  {overview?.renewal?.renewal_code && (
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Renewal Code</Text>
                      <Text style={[styles.detailCodeValue, isDarkMode && { color: '#4ADE80' }]}>
                        {overview.renewal.renewal_code}
                      </Text>
                    </View>
                  )}

                  {overview?.renewal?.renewal_status && (
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Renewal Status</Text>
                      <Text style={[styles.detailValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {overview.renewal.renewal_status}
                      </Text>
                    </View>
                  )}

                  {overview?.renewal?.submitted_at && (
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Submitted On</Text>
                      <Text style={[styles.detailValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {formatDate(overview.renewal.submitted_at)}
                      </Text>
                    </View>
                  )}

                  {overview?.renewal_period ? (
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Renewal Window</Text>
                      <Text style={[styles.detailValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {formatDate(overview.renewal_period.opening_date)} – {formatDate(overview.renewal_period.closing_date)}
                      </Text>
                    </View>
                  ) : overview?.upcoming_renewal_period ? (
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Upcoming Window</Text>
                      <Text style={[styles.detailValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {formatDate(overview.upcoming_renewal_period.opening_date)} – {formatDate(overview.upcoming_renewal_period.closing_date)}
                      </Text>
                    </View>
                  ) : null}

                  {overview?.renewal?.certificate && (
                    <>
                      <View style={styles.detailRow}>
                        <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Certificate No.</Text>
                        <Text style={[styles.detailValue, isDarkMode && { color: '#F8FAFC' }]}>
                          {overview.renewal.certificate.certificate_number}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={[styles.detailLabel, isDarkMode && { color: '#94A3B8' }]}>Certificate Status</Text>
                        <Text style={[styles.detailValue, { color: '#16A34A' }, isDarkMode && { color: '#4ADE80' }]}>
                          {overview.renewal.certificate.certificate_status}
                        </Text>
                      </View>
                    </>
                  )}
                </View>
              )}
            </>
          ) : null}

          {/* 4. ACTIVE SUBMISSION WORKFLOW: RENEWAL_AVAILABLE ONLY */}
          {canApply && (
            <>
              {/* SUBMIT ERROR BANNER */}
              {submitError && (
                <View style={[styles.noticeBox, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
                  <IconSymbol name="exclamationmark.triangle.fill" size={20} color="#DC2626" />
                  <Text style={[styles.noticeText, { color: '#991B1B' }]}>
                    {submitError}
                  </Text>
                </View>
              )}

              {/* Unified Renewal Document Checklist Card */}
              <View style={[styles.card, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                  <Text style={[styles.sectionTitle, { marginBottom: 0 }, isDarkMode && { color: '#F8FAFC' }]}>
                    Renewal Document Checklist
                  </Text>
                  {(() => {
                    const uploadedCount = (files.cor ? 1 : 0) + (files.cog ? 1 : 0);
                    const allUploaded = uploadedCount === 2;
                    return (
                      <View
                        style={{
                          backgroundColor: allUploaded
                            ? (isDarkMode ? '#064E3B' : '#DCFCE7')
                            : (isDarkMode ? '#172554' : '#EFF6FF'),
                          borderWidth: 1,
                          borderColor: allUploaded
                            ? (isDarkMode ? '#059669' : '#BBF7D0')
                            : (isDarkMode ? '#1E3A8A' : '#BFDBFE'),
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
                              ? (isDarkMode ? '#4ADE80' : '#15803D')
                              : (isDarkMode ? '#BFDBFE' : '#1E3A8A'),
                          }}
                        >
                          {uploadedCount} / 2 Uploaded
                        </Text>
                      </View>
                    );
                  })()}
                </View>
                <Text style={[styles.sectionDescription, { marginBottom: 4 }, isDarkMode && { color: '#94A3B8' }]}>
                  PDF, PNG, JPG · Max 5 MB
                </Text>

                {/* 1. PROOF OF ENROLLMENT (COR) */}
                <View style={{ paddingVertical: 14 }}>
                  <View style={styles.docHeader}>
                    <View style={styles.docHeaderLeft}>
                      <View style={[styles.docIconWrapper, isDarkMode && { backgroundColor: '#172554', borderColor: '#1E3A8A' }]}>
                        <IconSymbol name="doc.text.fill" size={16} color={isDarkMode ? '#BFDBFE' : '#1E3A8A'} />
                      </View>
                      <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]}>
                        Proof of Enrollment
                      </Text>
                    </View>
                    <View style={[styles.docCodeBadge, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                      <Text style={[styles.docCodeText, isDarkMode && { color: '#94A3B8' }]}>REQUIRED</Text>
                    </View>
                  </View>
                  <Text style={[styles.docDesc, isDarkMode && { color: '#94A3B8' }]}>
                    Certificate of Registration (COR) for the upcoming term.
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <View style={styles.fileInfo}>
                      <Text
                        style={[
                          styles.fileName,
                          { color: files.cor ? (isDarkMode ? '#4ADE80' : '#15803D') : (isDarkMode ? '#94A3B8' : '#64748B') },
                        ]}
                        numberOfLines={1}
                      >
                        {files.cor ? files.cor.name : 'Not selected'}
                      </Text>
                      {files.cor?.size ? (
                        <Text style={[styles.fileSize, isDarkMode && { color: '#A7F3D0' }]}>
                          {formatFileSize(files.cor.size)}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={[
                        files.cor ? styles.replaceBtn : styles.pickBtn,
                        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
                        isDarkMode && files.cor && { backgroundColor: '#064E3B', borderColor: '#059669' },
                      ]}
                      onPress={() => handlePickDocument('cor')}
                      activeOpacity={0.8}
                    >
                      <IconSymbol
                        name={files.cor ? 'arrow.triangle.2.circlepath' : 'doc.badge.plus'}
                        size={14}
                        color={files.cor ? (isDarkMode ? '#4ADE80' : '#15803D') : '#FFFFFF'}
                      />
                      <Text style={[files.cor ? styles.replaceBtnText : styles.pickBtnText, isDarkMode && files.cor && { color: '#4ADE80' }]}>
                        {files.cor ? 'Replace' : 'Select'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <OcrValidationBadge
                    validation={docValidations.cor}
                    hasFile={Boolean(files.cor)}
                    label="Proof of Enrollment (COR)"
                    isDarkMode={isDarkMode}
                  />
                </View>

                {/* 2. ACADEMIC RECORD (COG) */}
                <View style={{ paddingVertical: 14, borderTopWidth: 1, borderTopColor: isDarkMode ? '#334155' : '#E2E8F0' }}>
                  <View style={styles.docHeader}>
                    <View style={styles.docHeaderLeft}>
                      <View style={[styles.docIconWrapper, isDarkMode && { backgroundColor: '#172554', borderColor: '#1E3A8A' }]}>
                        <IconSymbol name="chart.bar.fill" size={16} color={isDarkMode ? '#BFDBFE' : '#1E3A8A'} />
                      </View>
                      <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]}>
                        Academic Record
                      </Text>
                    </View>
                    <View style={[styles.docCodeBadge, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                      <Text style={[styles.docCodeText, isDarkMode && { color: '#94A3B8' }]}>REQUIRED</Text>
                    </View>
                  </View>
                  <Text style={[styles.docDesc, isDarkMode && { color: '#94A3B8' }]}>
                    Certificate of Grades (COG) or official transcript.
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <View style={styles.fileInfo}>
                      <Text
                        style={[
                          styles.fileName,
                          { color: files.cog ? (isDarkMode ? '#4ADE80' : '#15803D') : (isDarkMode ? '#94A3B8' : '#64748B') },
                        ]}
                        numberOfLines={1}
                      >
                        {files.cog ? files.cog.name : 'Not selected'}
                      </Text>
                      {files.cog?.size ? (
                        <Text style={[styles.fileSize, isDarkMode && { color: '#A7F3D0' }]}>
                          {formatFileSize(files.cog.size)}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={[
                        files.cog ? styles.replaceBtn : styles.pickBtn,
                        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
                        isDarkMode && files.cog && { backgroundColor: '#064E3B', borderColor: '#059669' },
                      ]}
                      onPress={() => handlePickDocument('cog')}
                      activeOpacity={0.8}
                    >
                      <IconSymbol
                        name={files.cog ? 'arrow.triangle.2.circlepath' : 'doc.badge.plus'}
                        size={14}
                        color={files.cog ? (isDarkMode ? '#4ADE80' : '#15803D') : '#FFFFFF'}
                      />
                      <Text style={[files.cog ? styles.replaceBtnText : styles.pickBtnText, isDarkMode && files.cog && { color: '#4ADE80' }]}>
                        {files.cog ? 'Replace' : 'Select'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <OcrValidationBadge
                    validation={docValidations.cog}
                    hasFile={Boolean(files.cog)}
                    label="Academic Record (COG)"
                    isDarkMode={isDarkMode}
                  />
                </View>
              </View>

              {/* Apply for Renewal Button */}
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!isFormComplete || submitting) && {
                    backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0',
                    shadowOpacity: 0,
                    elevation: 0,
                  },
                ]}
                onPress={handleSubmitPress}
                disabled={!isFormComplete || submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <>
                    <ActivityIndicator color="#FFFFFF" size="small" />
                    <Text style={styles.submitBtnText}>Submitting Application...</Text>
                  </>
                ) : (
                  <>
                    <Text
                      style={[
                        styles.submitBtnText,
                        (!isFormComplete || submitting) && { color: isDarkMode ? '#94A3B8' : '#64748B' },
                      ]}
                    >
                      Apply for Renewal
                    </Text>
                    <IconSymbol
                      name="chevron.right"
                      size={16}
                      color={!isFormComplete || submitting ? (isDarkMode ? '#94A3B8' : '#64748B') : '#FFFFFF'}
                    />
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </>
      )}

      {/* CONFIRMATION MODAL */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDarkMode && { backgroundColor: '#1E293B' }]}>
            <Text style={[styles.modalTitle, isDarkMode && { color: '#F8FAFC' }]}>
              Apply for Renewal?
            </Text>
            <Text style={[styles.modalMessage, isDarkMode && { color: '#CBD5E1' }]}>
              Please confirm that the uploaded Proof of Enrollment and Academic Record are accurate. After submission, your application will be reviewed by the scholarship coordinator.
            </Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, isDarkMode && { borderColor: '#475569' }]}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={[styles.modalCancelText, isDarkMode && { color: '#94A3B8' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmSubmit}
              >
                <Text style={styles.modalConfirmText}>
                  Confirm & Apply
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
    </SharedAxisZView>
  );
}

