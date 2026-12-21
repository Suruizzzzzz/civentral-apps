import React from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { formatDate, formatCurrency, getStatusBadgeVariant } from '@/src/utils';
import { Badge } from '@/src/components/ui/Badge';
import { OcrValidationBadge } from '@/src/components/common/OcrValidationBadge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import QRCode from 'react-native-qrcode-svg';
import { styles } from './styles/ScholarshipGrant.styles';
import { GrantApplicationModals } from './GrantApplicationModals';
import { useGrantApplication } from './useGrantApplication';

const scholarshipBg = require('@/assets/images/scholarship-bg.png');

interface GrantScreenBackButtonProps {
  onPress: () => void;
  isDarkMode: boolean;
  label: string;
}

function GrantScreenBackButton({ onPress, isDarkMode, label }: GrantScreenBackButtonProps) {
  return (
    <TouchableOpacity
      style={styles.backBtn}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <IconSymbol
        name="chevron.left"
        size={16}
        color={isDarkMode ? '#FB923C' : '#EA580C'}
      />
      <Text style={[styles.backText, { color: isDarkMode ? '#FB923C' : '#EA580C' }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function GrantApplicationScreen() {
  const {
    router,
    insets,
    isDarkMode,
    loading,
    refreshing,
    submitting,
    isAutoStarting,
    pickingDoc,
    uploadingDoc,
    docValidations,
    overview,
    application,
    confirmModalVisible,
    setConfirmModalVisible,
    successModalVisible,
    setSuccessModalVisible,
    confirmModalAnim,
    successModalAnim,
    submittedResult,
    fieldErrors,
    previewQrData,
    setPreviewQrData,
    handleGoBack,
    onRefresh,
    handleCreateApplication,
    handlePickAndUploadDocument,
    handleSubmitApplication,
    handleConfirmSubmit,
    currentPeriod,
    scholar,
    canStartGrantApplication,
    isDraft,
    grantStatusText,
    activeInstType,
    docs,
    corDoc,
    soaDoc,
    institutionDisplayName,
    instBadgeLabel,
    instBadgeVariant,
    isTuitionOnHold,
    holdExplanation,
    isComplianceRequired,
    actualEntitlement,
    currentPeriodReleases,
    totalAuthorized,
    totalReleased,
    totalRemaining,
    showGrantReleaseSection,
    isReadyForClaim,
    statusConfig,
  } = useGrantApplication();

  const backLabel = router.canGoBack() ? 'Back' : 'Back to Scholarship Grant';

  if (loading) {
    return (
      <View style={[styles.container, isDarkMode && { backgroundColor: '#0F172A' }]}>
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 124, 140) }]}>
          <GrantScreenBackButton onPress={handleGoBack} isDarkMode={isDarkMode} label={backLabel} />
          <Skeleton height={140} borderRadius={16} />
          <View style={{ height: 16 }} />
          <Skeleton height={100} borderRadius={16} />
          <View style={{ height: 16 }} />
          <Skeleton height={180} borderRadius={16} />
        </ScrollView>
      </View>
    );
  }

  const isUploadReady = Boolean(corDoc) && (activeInstType !== 'Private' || Boolean(soaDoc));
  const isAnyDocBusy = Boolean(pickingDoc || uploadingDoc);

  return (
    <View style={[styles.container, isDarkMode && { backgroundColor: '#0F172A' }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 124, 140) },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <GrantScreenBackButton onPress={handleGoBack} isDarkMode={isDarkMode} label={backLabel} />

        {/* ============================================================== */}
        {/* 1. COMPACT SCHOLAR SUMMARY CARD                                */}
        {/* ============================================================== */}
        <View
          style={[
            styles.card,
            {
              padding: 16,
              marginBottom: 18,
              borderRadius: 16,
              backgroundColor: isDarkMode ? '#1A202C' : '#FFFFFF',
            },
            isDarkMode && { borderColor: '#334155' },
          ]}
        >
          {/* SECTION 1: GRANT IDENTITY & CONTEXT HEADER */}
          <View style={styles.headerMainRow}>
            <View style={styles.headerTextCol}>
              <View style={styles.headerBadgeWrap}>
                <Badge label={grantStatusText} variant={getStatusBadgeVariant(grantStatusText)} />
              </View>
              <Text
                style={[
                  styles.headerProgramTitle,
                  isDarkMode && { color: '#F8FAFC' },
                ]}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {scholar?.program_name || 'Academic Scholarship'}
              </Text>
              <Text
                style={[
                  styles.headerAcademicPeriod,
                  isDarkMode && { color: '#CBD5E1' },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {currentPeriod ? `${currentPeriod.academic_year} • ${currentPeriod.term}` : 'Current Academic Period'}
              </Text>
            </View>

            {/* Right Column: Toga Artwork inside Orange-tinted Container */}
            <View
              style={[
                styles.headerTogaBox,
                isDarkMode && styles.headerTogaBoxDark,
              ]}
            >
              <Image
                source={scholarshipBg}
                style={styles.headerTogaImage}
                resizeMode="contain"
              />
            </View>
          </View>

          {(application?.grant_application_code || scholar?.scholar_code) && (
            <View
              style={[
                styles.headerMetaDividerRow,
                isDarkMode && { borderTopColor: '#334155' },
              ]}
            >
              <Text
                style={[
                  styles.headerMetaCode,
                  { color: isDarkMode ? '#CBD5E1' : '#475569', fontWeight: '600', fontSize: 12 },
                ]}
                numberOfLines={1}
              >
                {[application?.grant_application_code, scholar?.scholar_code]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          )}

          {application && isDraft ? null : (
            <View
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? '#334155' : '#E2E8F0',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <IconSymbol name={statusConfig.icon as any} size={16} color={statusConfig.color} />
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                  {statusConfig.title}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: isDarkMode ? '#CBD5E1' : '#475569', lineHeight: 18 }}>
                {statusConfig.desc}
              </Text>

              {application?.submitted_at && (
                <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 6 }}>
                  Submitted {formatDate(application.submitted_at)}
                </Text>
              )}

              {!application && canStartGrantApplication && (
                isAutoStarting ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      marginTop: 12,
                      paddingVertical: 11,
                      paddingHorizontal: 14,
                      borderRadius: 10,
                      backgroundColor: isDarkMode ? '#0F172A' : '#FFF7ED',
                      borderWidth: 1,
                      borderColor: isDarkMode ? '#334155' : '#FED7AA',
                    }}
                  >
                    <ActivityIndicator color="#EA580C" size="small" />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: isDarkMode ? '#FDBA74' : '#9A3412',
                      }}
                    >
                      Preparing your document upload...
                    </Text>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: '#EA580C', marginTop: 12, paddingVertical: 11, borderRadius: 10 },
                        submitting && styles.primaryBtnDisabled,
                      ]}
                      onPress={() => handleCreateApplication()}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <>
                          <IconSymbol name="doc.badge.plus" size={18} color="#FFFFFF" />
                          <Text style={styles.primaryBtnText}>Start Grant Application</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    {!overview?.institution_resolved && (
                      <Text style={{ fontSize: 11.5, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 8, lineHeight: 16 }}>
                        Starting your draft will unlock your COR & SOA upload slots and check your school verification status.
                      </Text>
                    )}
                  </>
                )
              )}

              {!application && !canStartGrantApplication && overview?.reason && (
                <Text style={{ fontSize: 12, color: isDarkMode ? '#FBBF24' : '#B45309', marginTop: 8, lineHeight: 17 }}>
                  {overview.reason}
                </Text>
              )}

              {isComplianceRequired && (
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: '#EA580C', marginTop: 12, paddingVertical: 11, borderRadius: 10 }]}
                  onPress={() => router.push('/education/grant/compliance' as any)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryBtnText}>Open Grant Compliance</Text>
                  <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* SECTION 2: EDUCATIONAL INSTITUTION (COMPACT SINGLE-ROW STRIP) */}
          {(Boolean(application) || Boolean(overview?.institution)) && (
            <View
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? '#334155' : '#E2E8F0',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }} numberOfLines={2}>
                    {institutionDisplayName}
                  </Text>
                </View>
                <Badge label={instBadgeLabel} variant={instBadgeVariant} />
              </View>

              {isTuitionOnHold && (
                <View style={{ marginTop: 8, backgroundColor: isDarkMode ? '#451A03' : '#FFFBEB', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: isDarkMode ? '#B45309' : '#FDE68A' }}>
                  <Text style={{ fontSize: 11, color: isDarkMode ? '#FDE68A' : '#B45309', fontWeight: '600', lineHeight: 15 }}>
                    {holdExplanation}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* SECTION 3: SUBMITTED DOCUMENTS (NON-DRAFT) */}
          {!isDraft && application ? (
            <View
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? '#334155' : '#E2E8F0',
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: isDarkMode ? '#94A3B8' : '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                Submitted Documents
              </Text>

              {docs.length === 0 ? (
                <Text style={{ fontSize: 12.5, color: '#64748B' }}>No documents on file.</Text>
              ) : (
                <View>
                  {docs.map((doc, idx) => (
                    <View
                      key={doc.grant_document_id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 10,
                        borderTopWidth: idx === 0 ? 0 : 1,
                        borderTopColor: isDarkMode ? '#334155' : '#F1F5F9',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, marginRight: 8 }}>
                        <IconSymbol name="doc.text.fill" size={18} color={isDarkMode ? '#FB923C' : '#EA580C'} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                            {doc.document_type === 'COR' ? 'Certificate of Registration (COR)' : 'Statement of Account (SOA)'}
                          </Text>
                          <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 2 }} numberOfLines={1}>
                            {doc.file_name}
                          </Text>
                        </View>
                      </View>
                      <Badge
                        label={doc.review_status}
                        variant={
                          doc.review_status === 'Valid'
                            ? 'success'
                            : doc.review_status === 'Needs Replacement' || doc.review_status === 'Invalid'
                            ? 'warning'
                            : 'info'
                        }
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </View>

        {/* ============================================================== */}
        {/* 2. REQUIRED DOCUMENTS SECTION (OUTSIDE CARD, CLEAN ROWS)       */}
        {/* ============================================================== */}
        {application && isDraft ? (
          <View style={{ marginBottom: 18 }}>
            <View style={{ marginBottom: 12, paddingHorizontal: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                Required Documents
              </Text>
              <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 2 }}>
                PDF, PNG, JPG · Max 10MB
              </Text>
            </View>

            <View style={{ gap: 10 }}>
              {/* COR Row */}
              <View
                style={{
                  backgroundColor: isDarkMode ? '#1A202C' : '#FFFFFF',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  padding: 14,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: corDoc
                        ? isDarkMode ? 'rgba(22, 163, 74, 0.18)' : '#DCFCE7'
                        : isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#FFF7ED',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconSymbol
                      name={corDoc ? 'checkmark.circle.fill' : 'doc.text.fill'}
                      size={18}
                      color={corDoc ? (isDarkMode ? '#4ADE80' : '#15803D') : (isDarkMode ? '#FB923C' : '#EA580C')}
                    />
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={{ fontSize: 13.5, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                      numberOfLines={1}
                    >
                      Certificate of Registration (COR)
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: corDoc
                          ? isDarkMode ? '#4ADE80' : '#15803D'
                          : isDarkMode ? '#94A3B8' : '#64748B',
                        marginTop: 2,
                      }}
                      numberOfLines={1}
                    >
                      {corDoc ? `✓ ${corDoc.file_name}` : 'Not uploaded yet'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                      backgroundColor: corDoc
                        ? isDarkMode ? '#0F172A' : '#F8FAFC'
                        : isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#FFF7ED',
                      borderWidth: 1,
                      borderColor: corDoc
                        ? isDarkMode ? '#334155' : '#E2E8F0'
                        : isDarkMode ? 'rgba(251, 146, 60, 0.4)' : '#FDBA74',
                    }}
                    onPress={() => handlePickAndUploadDocument('COR')}
                    disabled={isAnyDocBusy}
                    activeOpacity={0.75}
                  >
                    {uploadingDoc === 'COR' ? (
                      <ActivityIndicator size="small" color={isDarkMode ? '#FB923C' : '#EA580C'} />
                    ) : (
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '700',
                          color: corDoc
                            ? isDarkMode ? '#CBD5E1' : '#334155'
                            : isDarkMode ? '#FB923C' : '#EA580C',
                        }}
                      >
                        {corDoc ? 'Replace' : 'Upload'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                <OcrValidationBadge
                  validation={docValidations.COR}
                  label="Certificate of Registration (COR)"
                  isDarkMode={isDarkMode}
                />
                {(fieldErrors.cor || fieldErrors.cor_document) ? (
                  <Text style={{ color: '#EF4444', fontSize: 12, marginTop: 6 }}>
                    {(fieldErrors.cor || fieldErrors.cor_document)?.[0]}
                  </Text>
                ) : null}
              </View>

              {/* SOA Row (Private) */}
              {activeInstType === 'Private' && (
                <View
                  style={{
                    backgroundColor: isDarkMode ? '#1A202C' : '#FFFFFF',
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                    padding: 14,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        backgroundColor: soaDoc
                          ? isDarkMode ? 'rgba(22, 163, 74, 0.18)' : '#DCFCE7'
                          : isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#FFF7ED',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <IconSymbol
                        name={soaDoc ? 'checkmark.circle.fill' : 'doc.text.fill'}
                        size={18}
                        color={soaDoc ? (isDarkMode ? '#4ADE80' : '#15803D') : (isDarkMode ? '#FB923C' : '#EA580C')}
                      />
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={{ fontSize: 13.5, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                        numberOfLines={1}
                      >
                        Statement of Account (SOA)
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: soaDoc
                            ? isDarkMode ? '#4ADE80' : '#15803D'
                            : isDarkMode ? '#94A3B8' : '#64748B',
                          marginTop: 2,
                        }}
                        numberOfLines={1}
                      >
                        {soaDoc ? `✓ ${soaDoc.file_name}` : 'Not uploaded yet'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: soaDoc
                          ? isDarkMode ? '#0F172A' : '#F8FAFC'
                          : isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#FFF7ED',
                        borderWidth: 1,
                        borderColor: soaDoc
                          ? isDarkMode ? '#334155' : '#E2E8F0'
                          : isDarkMode ? 'rgba(251, 146, 60, 0.4)' : '#FDBA74',
                      }}
                      onPress={() => handlePickAndUploadDocument('SOA')}
                      disabled={isAnyDocBusy}
                      activeOpacity={0.75}
                    >
                      {uploadingDoc === 'SOA' ? (
                        <ActivityIndicator size="small" color={isDarkMode ? '#FB923C' : '#EA580C'} />
                      ) : (
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '700',
                            color: soaDoc
                              ? isDarkMode ? '#CBD5E1' : '#334155'
                              : isDarkMode ? '#FB923C' : '#EA580C',
                          }}
                        >
                          {soaDoc ? 'Replace' : 'Upload'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>

                  <OcrValidationBadge
                    validation={docValidations.SOA}
                    label="Statement of Account (SOA)"
                    isDarkMode={isDarkMode}
                  />
                  {(fieldErrors.soa || fieldErrors.soa_document) ? (
                    <Text style={{ color: '#EF4444', fontSize: 12, marginTop: 6 }}>
                      {(fieldErrors.soa || fieldErrors.soa_document)?.[0]}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>

            {/* Primary CTA Grounded Right Below */}
            <View style={{ marginTop: 20 }}>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: '#EA580C', borderRadius: 12 },
                  (!isUploadReady || submitting) && styles.primaryBtnDisabled,
                ]}
                onPress={handleSubmitApplication}
                disabled={!isUploadReady || submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={styles.primaryBtnText}>Submit Grant Application</Text>
                    <IconSymbol name="paperplane.fill" size={16} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* ============================================================== */}
        {/* 5. COMBINED GRANT RELEASE (PAYMENT + DISTRIBUTION)              */}
        {/* ============================================================== */}
        {showGrantReleaseSection && (
          <View
            style={[
              styles.card,
              { padding: 16, marginBottom: 14 },
              isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: isDarkMode ? '#94A3B8' : '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Grant Release
              </Text>
              <Badge
                label={
                  application?.grant_status === 'Disbursed' || application?.grant_status === 'Released' || application?.grant_status === 'Paid'
                    ? 'Disbursed'
                    : 'Processing'
                }
                variant={
                  application?.grant_status === 'Disbursed' || application?.grant_status === 'Released' || application?.grant_status === 'Paid'
                    ? 'success'
                    : 'info'
                }
              />
            </View>

            {/* Financial Totals Row */}
            <View
              style={[
                styles.financialCard,
                { marginBottom: 14 },
                isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' },
              ]}
            >
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Authorized</Text>
                <Text style={[styles.financialVal, isDarkMode && { color: '#F8FAFC' }]}>
                  {formatCurrency(totalAuthorized || actualEntitlement || 0)}
                </Text>
              </View>
              <View style={[styles.financialDivider, isDarkMode && { backgroundColor: '#334155' }]} />
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Released</Text>
                <Text style={[styles.financialVal, { color: '#16A34A' }]}>
                  {formatCurrency(totalReleased)}
                </Text>
              </View>
              <View style={[styles.financialDivider, isDarkMode && { backgroundColor: '#334155' }]} />
              <View style={styles.financialCol}>
                <Text style={styles.financialLabel}>Remaining</Text>
                <Text style={[styles.financialVal, { color: isDarkMode ? '#FB923C' : '#EA580C' }]}>
                  {formatCurrency(totalRemaining || (totalAuthorized - totalReleased))}
                </Text>
              </View>
            </View>

            {/* Scheduled Releases List */}
            {currentPeriodReleases.length > 0 && (
              <View style={{ gap: 10 }}>
                {currentPeriodReleases.map((rel) => (
                  <View
                    key={rel.release_code || rel.academic_year}
                    style={{
                      padding: 12,
                      backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: isDarkMode ? '#334155' : '#F1F5F9',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                        AY {rel.academic_year} • {rel.academic_term}
                      </Text>
                      <Badge
                        label={rel.release_status}
                        variant={
                          rel.release_status === 'Completed' || rel.release_status === 'Released'
                            ? 'success'
                            : rel.release_status === 'In Progress' || rel.release_status === 'Partially Released'
                            ? 'info'
                            : 'neutral'
                        }
                      />
                    </View>
                    <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B', marginBottom: 8 }}>
                      Release Code: {rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : '—')}
                    </Text>

                    {/* Components Breakdown */}
                    {(rel.components || []).map((comp) => {
                      const isF2F = comp.release_method === 'Face-to-Face';
                      const f2f = comp.f2f_schedule;
                      const inst = comp.institutional_payment;

                      return (
                        <View
                          key={comp.component_id}
                          style={{
                            padding: 10,
                            backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                            borderRadius: 8,
                            marginTop: 6,
                            borderWidth: 1,
                            borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Badge
                                label={comp.component_type}
                                variant={comp.component_type === 'Stipend' ? 'success' : 'info'}
                              />
                              <Text style={{ fontSize: 12, color: isDarkMode ? '#CBD5E1' : '#64748B' }}>
                                {comp.release_method}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: isDarkMode ? '#FB923C' : '#EA580C' }}>
                              {formatCurrency(comp.amount)}
                            </Text>
                          </View>

                          {/* F2F Schedule info */}
                          {isF2F && f2f && (() => {
                            const claimRef = f2f.claim_reference;
                            const isReady = f2f.claim_status?.toLowerCase() === 'ready for claim';
                            const qrValue = f2f.qr_claim_payload || claimRef;

                            return (
                              <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: isDarkMode ? '#334155' : '#F1F5F9', gap: 3 }}>
                                {f2f.venue_name ? (
                                  <Text style={{ fontSize: 11.5, color: isDarkMode ? '#CBD5E1' : '#334155' }}>
                                    <Text style={{ fontWeight: '700' }}>Venue: </Text>{f2f.venue_name}
                                  </Text>
                                ) : null}
                                {f2f.release_date ? (
                                  <Text style={{ fontSize: 11.5, color: isDarkMode ? '#CBD5E1' : '#334155' }}>
                                    <Text style={{ fontWeight: '700' }}>Schedule: </Text>{f2f.release_date} {f2f.start_time ? `(${f2f.start_time} - ${f2f.end_time || ''})` : ''}
                                  </Text>
                                ) : null}
                                {claimRef ? (
                                  <Text style={{ fontSize: 12, color: '#EA580C', fontWeight: '700', marginTop: 2 }}>
                                    Claim Ref: {claimRef}
                                  </Text>
                                ) : null}
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                                  <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B' }}>Claim Status</Text>
                                  <Badge
                                    label={f2f.claim_status || 'Scheduled'}
                                    variant={getStatusBadgeVariant(f2f.claim_status)}
                                  />
                                </View>

                                {/* Scannable QR Code for Ready-for-Claim F2F Grant */}
                                {isReady && qrValue ? (
                                  <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() =>
                                      setPreviewQrData({
                                        qrValue,
                                        claimRef: claimRef || qrValue,
                                        venueName: f2f.venue_name,
                                        amount: comp.amount,
                                      })
                                    }
                                    style={{
                                      backgroundColor: '#FFFFFF',
                                      padding: 12,
                                      borderRadius: 12,
                                      alignItems: 'center',
                                      marginVertical: 12,
                                      alignSelf: 'center',
                                      borderWidth: 1,
                                      borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Tap to enlarge QR Code"
                                  >
                                    <QRCode value={qrValue} size={160} />
                                    <Text
                                      style={{
                                        marginTop: 6,
                                        fontSize: 12,
                                        color: '#6B7280',
                                        fontFamily: 'monospace',
                                        fontWeight: '700',
                                      }}
                                    >
                                      {claimRef || qrValue}
                                    </Text>
                                    <View
                                      style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 4,
                                        marginTop: 6,
                                        paddingHorizontal: 8,
                                        paddingVertical: 3,
                                        backgroundColor: '#F1F5F9',
                                        borderRadius: 6,
                                      }}
                                    >
                                      <IconSymbol name="arrow.up.left.and.arrow.down.right" size={10} color="#64748B" />
                                      <Text style={{ fontSize: 10, fontWeight: '600', color: '#64748B' }}>
                                        Tap to enlarge
                                      </Text>
                                    </View>
                                  </TouchableOpacity>
                                ) : null}
                              </View>
                            );
                          })()}

                          {/* Institutional Payment Info */}
                          {!isF2F && inst && (
                            <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: isDarkMode ? '#334155' : '#F1F5F9', gap: 3 }}>
                              <Text style={{ fontSize: 11.5, color: isDarkMode ? '#CBD5E1' : '#334155' }}>
                                <Text style={{ fontWeight: '700' }}>Partner School: </Text>{inst.partner_school_name}
                              </Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                                <Text style={{ fontSize: 11, color: isDarkMode ? '#94A3B8' : '#64748B' }}>Payment Status</Text>
                                <Badge
                                  label={inst.institutional_status || 'Processing'}
                                  variant={getStatusBadgeVariant(inst.institutional_status)}
                                />
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ============================================================== */}
        {/* 6. CLAIMING GUIDELINES (PROGRESSIVE DISCLOSURE)                */}
        {/* ============================================================== */}
        {showGrantReleaseSection && (
          isReadyForClaim ? (
            <View
              style={[
                styles.card,
                { padding: 16, marginBottom: 14 },
                isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <View style={[styles.reqIconCircle, isDarkMode && { backgroundColor: '#064E3B' }]}>
                  <IconSymbol name="info.circle.fill" size={16} color="#16A34A" />
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                  Claiming Guidelines
                </Text>
              </View>

              <View style={{ gap: 8 }}>
                <View style={[styles.reqItem, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                  <IconSymbol name="checkmark.circle.fill" size={14} color="#16A34A" />
                  <Text style={[styles.reqText, isDarkMode && { color: '#CBD5E1' }]}>
                    Present your valid Student ID and one (1) Government-issued ID.
                  </Text>
                </View>
                <View style={[styles.reqItem, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                  <IconSymbol name="checkmark.circle.fill" size={14} color="#16A34A" />
                  <Text style={[styles.reqText, isDarkMode && { color: '#CBD5E1' }]}>
                    Bring your Claim Reference code or printout of this schedule.
                  </Text>
                </View>
                <View style={[styles.reqItem, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                  <IconSymbol name="checkmark.circle.fill" size={14} color="#16A34A" />
                  <Text style={[styles.reqText, isDarkMode && { color: '#CBD5E1' }]}>
                    Only the registered scholar may claim unless authorized with an SPA.
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                padding: 12,
                backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                marginBottom: 14,
              }}
            >
              <IconSymbol name="info.circle" size={15} color={isDarkMode ? '#94A3B8' : '#64748B'} />
              <Text style={{ fontSize: 11.5, color: isDarkMode ? '#94A3B8' : '#64748B', flex: 1, lineHeight: 16 }}>
                Claiming guidelines and payout venue details will appear here once your grant is released for claiming.
              </Text>
            </View>
          )
        )}
      </ScrollView>

      <GrantApplicationModals
        isDarkMode={isDarkMode}
        submitting={submitting}
        confirmModalVisible={confirmModalVisible}
        setConfirmModalVisible={setConfirmModalVisible}
        confirmModalAnim={confirmModalAnim}
        handleConfirmSubmit={handleConfirmSubmit}
        successModalVisible={successModalVisible}
        setSuccessModalVisible={setSuccessModalVisible}
        successModalAnim={successModalAnim}
        submittedResult={submittedResult}
        application={application}
        institutionDisplayName={institutionDisplayName}
        activePeriodLabel={
          currentPeriod
            ? `AY ${currentPeriod.academic_year} • ${currentPeriod.term}`
            : 'AY 2026–2027 • 1st Semester'
        }
        previewQrData={previewQrData}
        setPreviewQrData={setPreviewQrData}
      />
    </View>
  );
}

export default GrantApplicationScreen;
