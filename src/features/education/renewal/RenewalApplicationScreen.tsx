import { formatDate } from '@/utils/dateUtils';
import React from 'react';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppDialog } from '@/src/components/ui/AppDialog';
import { Badge } from '@/src/components/ui/Badge';
import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { getStatusBadgeVariant } from '@/src/utils/statusTheme';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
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
    pickingSlot,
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
    dialogProps,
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
        { paddingBottom: Math.max(insets.bottom + 168, 180) },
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
                <View style={[styles.noticeBox, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', justifyContent: 'space-between' }]}>
                  <IconSymbol name="exclamationmark.triangle.fill" size={20} color="#DC2626" />
                  <Text style={[styles.noticeText, { color: '#991B1B' }]}>
                    {submitError}
                  </Text>
                  {isFormComplete && !submitting ? (
                    <TouchableOpacity
                      onPress={() => void handleConfirmSubmit()}
                      activeOpacity={0.8}
                      style={{
                        backgroundColor: '#1E3A8A',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                        Retry
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}

              {/* Unified Renewal Document Checklist Card */}
              <View style={[styles.card, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                <Text style={[styles.sectionTitle, { marginBottom: 6 }, isDarkMode && { color: '#F8FAFC' }]}>
                  Renewal Document Checklist
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4, paddingRight: 36 }}>
                  {(() => {
                    const uploadedCount = (files.cor ? 1 : 0) + (files.cog ? 1 : 0);
                    const mismatchCount =
                      (files.cor && docValidations.cor.status === 'MISMATCH' ? 1 : 0) +
                      (files.cog && docValidations.cog.status === 'MISMATCH' ? 1 : 0);
                    const checkingCount =
                      (files.cor && docValidations.cor.status === 'checking' ? 1 : 0) +
                      (files.cog && docValidations.cog.status === 'checking' ? 1 : 0);
                    const hasMismatch = mismatchCount > 0;
                    const allVerifiedClean = uploadedCount === 2 && !hasMismatch && checkingCount === 0;

                    const summaryLabel = hasMismatch
                      ? `${uploadedCount} uploaded · ${mismatchCount} ${mismatchCount === 1 ? 'mismatch' : 'mismatches'}`
                      : checkingCount > 0
                        ? `${uploadedCount} / 2 uploaded · Verifying`
                        : `${uploadedCount} / 2 Uploaded`;

                    const badgeBg = hasMismatch
                      ? (isDarkMode ? '#451A03' : '#FFFBEB')
                      : allVerifiedClean
                        ? (isDarkMode ? '#064E3B' : '#DCFCE7')
                        : (isDarkMode ? '#172554' : '#EFF6FF');
                    const badgeBorder = hasMismatch
                      ? (isDarkMode ? '#B45309' : '#FDE68A')
                      : allVerifiedClean
                        ? (isDarkMode ? '#059669' : '#BBF7D0')
                        : (isDarkMode ? '#1E3A8A' : '#BFDBFE');
                    const badgeText = hasMismatch
                      ? (isDarkMode ? '#FDE68A' : '#B45309')
                      : allVerifiedClean
                        ? (isDarkMode ? '#4ADE80' : '#15803D')
                        : (isDarkMode ? '#BFDBFE' : '#1E3A8A');

                    return (
                      <View
                        style={{
                          backgroundColor: badgeBg,
                          borderWidth: 1,
                          borderColor: badgeBorder,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: badgeText,
                          }}
                        >
                          {summaryLabel}
                        </Text>
                      </View>
                    );
                  })()}
                  <Text style={[styles.sectionDescription, { marginBottom: 0, fontSize: 12 }, isDarkMode && { color: '#94A3B8' }]}>
                    PDF, PNG, JPG · Max 5 MB
                  </Text>
                </View>

                {/* 1. PROOF OF ENROLLMENT (COR) */}
                <View style={{ paddingVertical: 10 }}>
                  <FileUploadField
                    title="Proof of Enrollment"
                    description="Certificate of Registration (COR)"
                    emptyLabel="Select COR"
                    required
                    file={files.cor ? { name: files.cor.name, size: files.cor.size } : null}
                    disabled={Boolean(pickingSlot) || docValidations.cor.status === 'checking' || submitting}
                    onPress={() => handlePickDocument('cor')}
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cor}
                        hasFile={Boolean(files.cor)}
                        label="Proof of Enrollment (COR)"
                        isDarkMode={isDarkMode}
                        compact
                      />
                    }
                  />
                </View>

                {/* 2. ACADEMIC RECORD (COG) */}
                <View style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: isDarkMode ? '#334155' : '#E2E8F0' }}>
                  <FileUploadField
                    title="Academic Record"
                    description="Certificate of Grades (COG) or TOR"
                    emptyLabel="Select COG"
                    required
                    file={files.cog ? { name: files.cog.name, size: files.cog.size } : null}
                    disabled={Boolean(pickingSlot) || docValidations.cog.status === 'checking' || submitting}
                    onPress={() => handlePickDocument('cog')}
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cog}
                        hasFile={Boolean(files.cog)}
                        label="Academic Record (COG)"
                        isDarkMode={isDarkMode}
                        compact
                      />
                    }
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

      {/* CONFIRMATION DIALOG */}
      <AppDialog
        visible={showConfirmModal}
        title="Apply for Renewal?"
        message="Please confirm that the uploaded Proof of Enrollment and Academic Record are accurate. After submission, your application will be reviewed by the scholarship coordinator."
        tone="info"
        icon="doc.text.fill"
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
      <AppDialog {...dialogProps} />
    </ScrollView>
    </SharedAxisZView>
  );
}

