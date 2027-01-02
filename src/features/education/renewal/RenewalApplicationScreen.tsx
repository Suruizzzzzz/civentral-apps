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
import { AppIcon } from '@/src/components/ui/AppIcon';
import { BookOpen, ChevronRight, CircleCheck, Info, TriangleAlert } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { WithdrawApplicationModal } from '../new-applicant/components/WithdrawApplicationModal';
import { RENEWAL_WITHDRAWAL_REASONS } from './api/renewalApi';
import { useEducationTheme } from '../styles/common.styles';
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
    isNeutralDark,
    palette,
    bg,
    card,
    primaryBtn,
    primaryBtnText,
    iconTile,
    badge,
    badgeText,
  } = useEducationTheme();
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
    canApply,
    isWithdrawModalVisible,
    setIsWithdrawModalVisible,
    isWithdrawing,
    canWithdraw,
    isWithdrawn,
    handleConfirmWithdrawal,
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
      style={isNeutralDark ? bg : { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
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
        <View
          style={[
            styles.card,
            { alignItems: 'center', padding: 24 },
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
          ]}
        >
          <TriangleAlert size={36} color="#EF4444" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#EF4444', marginTop: 8 }}>
            Unable to Load Form
          </Text>
          <Text style={{ fontSize: 13, color: palette.textMuted, textAlign: 'center', marginTop: 4, marginBottom: 16 }}>
            {fetchError}
          </Text>
          <TouchableOpacity
            style={[{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 }, primaryBtn]}
            onPress={loadData}
          >
            <Text style={[{ fontWeight: '700' }, primaryBtnText]}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : submitSuccess ? (
        /* SUCCESS SCREEN STATE */
        <View
          style={[
            styles.card,
            { alignItems: 'center', paddingVertical: 36 },
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
          ]}
        >
          <CircleCheck size={56} color="#16A34A" />
          <Text style={[styles.programTitle, { fontSize: 22, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: palette.text }]}>
            Renewal Submitted
          </Text>
          <Text style={[styles.sectionDescription, { textAlign: 'center', marginTop: 6, paddingHorizontal: 16 }, isDarkMode && { color: palette.textMuted }]}>
            Your scholarship renewal application has been submitted successfully and is now queued for coordinator review.
          </Text>
          <TouchableOpacity
            style={[styles.submitBtn, primaryBtn, { marginTop: 24, paddingHorizontal: 28 }]}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={[styles.submitBtnText, primaryBtnText]}>Return to Scholarship Renewal</Text>
          </TouchableOpacity>
        </View>
      ) : overview?.state === 'NOT_A_SCHOLAR' ? (
        /* NON-SCHOLAR EMPTY STATE GUARD */
        <View
          style={[
            styles.card,
            { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 },
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
          ]}
        >
          <Info size={52} color="#64748B" />
          <Text style={[styles.programTitle, { fontSize: 20, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: palette.text }]}>
            Scholarship Renewal Restricted
          </Text>
          <Text style={[styles.sectionDescription, { textAlign: 'center', marginTop: 8, paddingHorizontal: 8, lineHeight: 20 }, isDarkMode && { color: palette.textMuted }]}>
            Renewal is exclusively available to verified scholars enrolled in active municipal education programs. If you believe this is an error, please coordinate with your scholarship administrator or explore new scholarship opportunities.
          </Text>
          <View style={{ width: '100%', gap: 10, marginTop: 24 }}>
            <TouchableOpacity
              style={[styles.submitBtn, primaryBtn]}
              onPress={() => router.replace('/(tabs)/education' as any)}
            >
              <Text style={[styles.submitBtnText, primaryBtnText]}>Return to Education Hub</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceAlt : '#334155') : '#E2E8F0' }]}
              onPress={() => router.replace('/education/renewal' as any)}
            >
              <Text style={[styles.submitBtnText, { color: isDarkMode ? palette.text : '#1E293B' }]}>
                Back to Renewal Overview
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          {/* 1. COMPACT RENEWAL IDENTITY CARD */}
          <View
            style={[
              styles.card,
              isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
            ]}
          >
            <View style={styles.headerMainRow}>
              {/* Left Column: Status Badge, Category, Program Title, Academic Period */}
              <View style={styles.headerTextCol}>
                <View style={styles.headerBadgeWrap}>
                  <Badge
                    label={canApply && !overview?.renewal ? 'OPEN' : getHeaderBadgeText()}
                    variant={canApply && !overview?.renewal ? 'info' : getStatusBadgeVariant(getHeaderBadgeText())}
                    style={
                      canApply && !overview?.renewal
                        ? badge
                        : undefined
                    }
                    textStyle={
                      canApply && !overview?.renewal
                        ? badgeText
                        : undefined
                    }
                  />
                  {overview?.program?.category_name && (
                    <Badge variant="neutral" label={overview.program.category_name} />
                  )}
                </View>
                <Text
                  style={[styles.headerProgramTitle, isDarkMode && { color: palette.text }]}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {overview?.program?.program_name || 'Academic Scholarship'}
                </Text>
                <Text
                  style={[styles.headerAcademicPeriod, isDarkMode && { color: palette.textSecondary }]}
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
                      color: palette.textMuted,
                      marginTop: 2,
                    }}
                    numberOfLines={1}
                  >
                    Window: {formatDate(overview.renewal_period.opening_date)} – {formatDate(overview.renewal_period.closing_date)}
                  </Text>
                ) : null}
              </View>

              {/* Right Column: Icon Tile */}
              <View style={[styles.headerArtworkBox, isDarkMode && iconTile]}>
                <BookOpen
                  size={22}
                  color={palette.accent}
                />
              </View>
            </View>

            {/* Secondary Metadata: Program Code & Scholar Code */}
            {(overview?.program?.program_code || overview?.scholar?.scholar_code) && (
              <View style={[styles.headerMetaDividerRow, isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#334155' }]}>
                {overview?.program?.program_code ? (
                  <Text style={[styles.headerMetaText, isDarkMode && { color: palette.textMuted }]}>
                    Program: <Text style={{ fontWeight: '600', color: isDarkMode ? palette.textSecondary : '#334155' }}>{overview.program.program_code}</Text>
                  </Text>
                ) : null}
                {overview?.scholar?.scholar_code ? (
                  <Text style={[styles.headerMetaText, isDarkMode && { color: palette.textMuted }]}>
                    Scholar: <Text style={{ fontWeight: '600', color: isDarkMode ? palette.textSecondary : '#334155' }}>{overview.scholar.scholar_code}</Text>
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
                  <AppIcon name={statusConfig.icon} size={18} color={statusConfig.color} />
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
                    <ChevronRight size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>

              {(overview?.renewal || overview?.renewal_period || overview?.upcoming_renewal_period) && (
                <View style={[styles.card, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' })]}>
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

              {/* VOLUNTARY WITHDRAWAL SECTION */}
              {overview?.state === 'RENEWAL_EXISTS' && canWithdraw && (
                <View
                  style={[
                    styles.withdrawCard,
                    isDarkMode && {
                      backgroundColor: isNeutralDark ? card.backgroundColor : '#1E293B',
                      borderColor: '#F43F5E',
                    },
                  ]}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <Text style={styles.withdrawTitle}>Voluntary Withdrawal</Text>
                    <Badge label="Active Renewal" variant="warning" />
                  </View>
                  <Text
                    style={[
                      styles.withdrawSub,
                      isDarkMode && { color: palette.textSecondary },
                    ]}
                  >
                    Submitted the wrong documents or need to pause your renewal? You may voluntarily withdraw this renewal before endorsement for certificate issuance.
                  </Text>
                  <TouchableOpacity
                    style={styles.withdrawBtn}
                    onPress={() => setIsWithdrawModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.withdrawBtnText}>Withdraw Renewal</Text>
                  </TouchableOpacity>
                </View>
              )}

              {isWithdrawn && (
                <View
                  style={[
                    styles.withdrawnCard,
                    isDarkMode && (isNeutralDark ? card : {
                      backgroundColor: '#1E293B',
                      borderColor: '#475569',
                    }),
                  ]}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <Text
                      style={[
                        styles.sectionTitle,
                        isDarkMode && { color: '#CBD5E1' },
                      ]}
                    >
                      Renewal Withdrawn
                    </Text>
                    <Badge label="Withdrawn" variant="neutral" />
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      color: isDarkMode ? '#94A3B8' : '#64748B',
                      lineHeight: 18,
                    }}
                  >
                    This scholarship renewal has been voluntarily withdrawn. If the renewal period is still open, you may submit a new renewal application.
                  </Text>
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
                  <TriangleAlert size={20} color="#DC2626" />
                  <Text style={[styles.noticeText, { color: '#991B1B' }]}>
                    {submitError}
                  </Text>
                  {isFormComplete && !submitting ? (
                    <TouchableOpacity
                      onPress={() => void handleConfirmSubmit()}
                      activeOpacity={0.8}
                      style={[
                        {
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 8,
                        },
                        primaryBtn,
                      ]}
                    >
                      <Text style={[{ fontSize: 12, fontWeight: '700' }, primaryBtnText]}>
                        Retry
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}

              {/* Standalone Renewal Document Cards */}
              <View style={{ marginBottom: 20 }}>
                <View style={{ marginBottom: 12, paddingHorizontal: 2 }}>
                  <Text style={[styles.sectionTitle, { fontSize: 17, marginBottom: 6 }, isDarkMode && { color: '#F8FAFC' }]}>
                    Renewal Document Checklist
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    {(() => {
                      const uploadedCount = (files.cor ? 1 : 0) + (files.cog ? 1 : 0);
                      return (
                        <View
                          style={{
                            backgroundColor: isDarkMode ? '#334155' : '#E2E8F0',
                            borderRadius: 12,
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '600',
                              color: isDarkMode ? '#F1F5F9' : '#334155',
                              fontVariant: ['tabular-nums'],
                            }}
                          >
                            {uploadedCount} / 2 Uploaded
                          </Text>
                        </View>
                      );
                    })()}
                    <Text style={[styles.sectionDescription, { marginBottom: 0, fontSize: 12 }, isDarkMode && { color: '#94A3B8' }]}>
                      PDF, PNG, JPG · Max 5 MB
                    </Text>
                  </View>
                </View>

                <View style={{ gap: 12 }}>
                  {/* 1. PROOF OF ENROLLMENT (COR) */}
                  <FileUploadField
                    variant="card"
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
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cor}
                        hasFile={Boolean(files.cor)}
                        docCode="COR"
                        label="Proof of Enrollment (COR)"
                        isDarkMode={isDarkMode}
                      />
                    }
                  />

                  {/* 2. ACADEMIC RECORD (COG) */}
                  <FileUploadField
                    variant="card"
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
                    statusHint={
                      <OcrValidationBadge
                        validation={docValidations.cog}
                        hasFile={Boolean(files.cog)}
                        docCode="COG"
                        label="Academic Record (COG)"
                        isDarkMode={isDarkMode}
                      />
                    }
                  />
                </View>
              </View>

              {/* Apply for Renewal Button */}
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  primaryBtn,
                  { marginTop: 4 },
                  (!isFormComplete || submitting) && {
                    backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceAlt : '#1E293B') : '#E2E8F0',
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
                    <ActivityIndicator color={palette.accentText} size="small" />
                    <Text style={[styles.submitBtnText, primaryBtnText]}>Submitting Application...</Text>
                  </>
                ) : (
                  <>
                    <Text
                      style={[
                        styles.submitBtnText,
                        primaryBtnText,
                        (!isFormComplete || submitting) && { color: isDarkMode ? palette.textMuted : '#64748B' },
                      ]}
                    >
                      Apply for Renewal
                    </Text>
                    <ChevronRight
                      size={16}
                      color={!isFormComplete || submitting ? (isDarkMode ? palette.textMuted : '#64748B') : palette.accentText}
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
      <AppDialog {...dialogProps} />
      <WithdrawApplicationModal
        visible={isWithdrawModalVisible}
        onClose={() => {
          if (!isWithdrawing) setIsWithdrawModalVisible(false);
        }}
        onConfirmWithdraw={handleConfirmWithdrawal}
        applicationTitle={overview?.program?.program_name || overview?.renewal?.renewal_code}
        applicationId={overview?.renewal?.renewal_id}
        isSubmitting={isWithdrawing}
        isDarkMode={isDarkMode}
        title="Withdraw Renewal?"
        description="Are you sure you want to withdraw this renewal application? This action cannot be undone. If the renewal window is still open, you may submit a new renewal application."
        reasons={RENEWAL_WITHDRAWAL_REASONS}
        keepLabel="Keep Renewal"
        confirmLabel="Withdraw Renewal"
      />
    </ScrollView>
    </SharedAxisZView>
  );
}

