import React from 'react';
import { ActivityIndicator, Modal, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeGoBack } from '@/src/utils';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react-native';
import { FileUploadField } from '@/src/components/ui/FileUploadField';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useEducationTheme } from '../styles/common.styles';
import { styles } from './styles/RenewalCompliance.styles';
import { useRenewalCompliance } from './useRenewalCompliance';

export function RenewalComplianceScreen() {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette, bg, card, elevated, primaryBtn, primaryBtnText } = useEducationTheme();
  const {
    router,
    isDarkMode,
    loading,
    setLoading,
    refreshing,
    details,
    fetchError,
    clarificationText,
    setClarificationText,
    files,
    showConfirmModal,
    setShowConfirmModal,
    submitting,
    submitError,
    submitSuccess,
    loadData,
    isNoActionRequired,
    isNonActionableError,
    onRefresh,
    handlePickDocument,
    isCorRequested,
    isCogRequested,
    isSoaRequested,
    isClarificationRequired,
    isFormValid,
    handleSubmitPress,
    handleConfirmSubmit,
  } = useRenewalCompliance();

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 12) + 108 },
      ]}
      showsVerticalScrollIndicator={false}
      style={bg}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Overview"
        onPress={() => safeGoBack(router, '/education/renewal')}
        title="Renewal Required Action"
        subtitle="Provide the requested compliance information or replacement documents."
        containerStyle={{ marginBottom: 18 }}
      />

      {/* SKELETON / ERROR / SUCCESS / MAIN CONTENT */}
      {loading ? (
        <View style={{ gap: 16 }}>
          <Skeleton height={120} borderRadius={16} />
          <Skeleton height={220} borderRadius={16} />
        </View>
      ) : fetchError ? (
        isNonActionableError ? (
          /* LEGITIMATE EMPTY STATE (matches visual language) */
          <View
            style={[
              styles.instructionCard,
              isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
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
            <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text, marginTop: 10, marginBottom: 4 }}>
              No Compliance Action Required
            </Text>
            <Text style={{ fontSize: 13, color: palette.textMuted, textAlign: 'center', marginBottom: 20 }}>
              Your scholarship renewal has no outstanding compliance requests.
            </Text>
            <TouchableOpacity
              style={[{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }, primaryBtn]}
              onPress={() => router.replace('/education/renewal' as any)}
            >
              <Text style={[{ fontWeight: '700' }, primaryBtnText]}>Return to Overview</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ACTUAL API / NETWORK ERROR — keep genuine error treatment */
          <View
            style={[
              styles.instructionCard,
              { borderColor: '#EF4444', borderWidth: 1, padding: 16 },
              isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#991B1B' }),
              isNeutralDark && { borderColor: '#991B1B' },
            ]}
          >
            <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              Unable to load compliance details.
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 13, marginBottom: 12 }}>
              {fetchError}
            </Text>
            <TouchableOpacity
              style={[{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, alignSelf: 'flex-start' }, primaryBtn]}
              onPress={() => {
                setLoading(true);
                loadData();
              }}
            >
              <Text style={[{ fontWeight: '600' }, primaryBtnText]}>Retry</Text>
            </TouchableOpacity>
          </View>
        )
      ) : submitSuccess ? (
        /* SUCCESS SCREEN STATE */
        <View
          style={[
            styles.instructionCard,
            { alignItems: 'center', paddingVertical: 32 },
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
          ]}
        >
          <CircleCheck size={56} color="#16A34A" />
          <Text style={[styles.title, { fontSize: 20, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: palette.text }]}>
            Response Submitted
          </Text>
          <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 6, paddingHorizontal: 16 }, isDarkMode && { color: palette.textMuted }]}>
            Your renewal response has been submitted successfully.
          </Text>
          <TouchableOpacity
            style={[styles.submitBtn, primaryBtn, { marginTop: 24, paddingHorizontal: 32 }]}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={[styles.submitBtnText, primaryBtnText]}>Return to Renewal Overview</Text>
          </TouchableOpacity>
        </View>
      ) : isNoActionRequired ? (
        /* SUCCESSFUL HTTP 200 EMPTY STATE */
        <View
          style={[
            styles.instructionCard,
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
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
          <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text, marginTop: 10, marginBottom: 4 }}>
            No Compliance Action Required
          </Text>
          <Text style={{ fontSize: 13, color: palette.textMuted, textAlign: 'center', marginBottom: 20 }}>
            Your scholarship renewal has no outstanding compliance requests.
          </Text>
          <TouchableOpacity
            style={[{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }, primaryBtn]}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={[{ fontWeight: '700' }, primaryBtnText]}>Return to Overview</Text>
          </TouchableOpacity>
        </View>
      ) : details ? (
        <>
          {/* CURRENT RENEWAL STATUS CARD */}
          <View style={[styles.statusCard, isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#1E1B4B', borderColor: '#3730A3' })]}>
            <View style={styles.statusHeader}>
              <CircleAlert size={24} color={details.renewal_status === 'Returned' ? '#DC2626' : '#D97706'} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusTitle, isDarkMode && { color: palette.text }]}>
                  Status: {details.renewal_status}
                </Text>
                <Text style={[styles.statusCode, isDarkMode && { color: isNeutralDark ? palette.accent : '#C084FC' }]}>
                  Renewal Code: {details.renewal_code}
                </Text>
              </View>
            </View>
          </View>

          {/* SUBMIT ERROR BANNER */}
          {submitError && (
            <View style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <TriangleAlert size={20} color="#DC2626" />
              <Text style={{ flex: 1, fontSize: 13, color: '#991B1B', lineHeight: 18 }}>
                {submitError}
              </Text>
            </View>
          )}

          {/* WHAT NEEDS YOUR ATTENTION SECTION */}
          <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }]}>
            What Needs Your Attention
          </Text>

          {/* UNRESOLVED COMPLIANCE REQUESTS */}
          {details.unresolved_compliance_requests.map((req) => (
            <View
              key={req.renewal_compliance_id}
              style={[
                styles.instructionCard,
                isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
              ]}
            >
              <View style={styles.reqTypeBadge}>
                <Text style={styles.reqTypeText}>{req.request_type}</Text>
              </View>
              <Text style={[styles.instructionText, isDarkMode && { color: '#F8FAFC' }]}>
                {req.instructions}
              </Text>
            </View>
          ))}

          {/* REPLACEMENT DOCUMENTS SECTION */}
          {(isCorRequested || isCogRequested || isSoaRequested) && (
            <>
              <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }]}>
                Requested Document Replacements
              </Text>

              <View style={[
                styles.instructionCard,
                { borderColor: '#F59E0B', backgroundColor: '#FFFBEB' },
                isDarkMode && { backgroundColor: '#451A03', borderColor: '#B45309' },
              ]}>
                <View style={[styles.reqTypeBadge, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={[styles.reqTypeText, { color: '#B45309' }]}>Compliance Package Notice</Text>
                </View>
                <Text style={[styles.instructionText, { color: '#92400E' }, isDarkMode && { color: '#FDE68A' }]}>
                  Please attach all requested replacement documents before submitting. All defective requirements must be complied with together as a package.
                </Text>
              </View>

              <View style={{ gap: 12, marginBottom: 16 }}>
                {/* COR REPLACEMENT CARD */}
                {isCorRequested && (
                  <FileUploadField
                    variant="card"
                    documentCode="COR"
                    title="Certificate of Registration (COR)"
                    description="Replacement required · PDF, PNG, JPG up to 10MB"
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
                    emptyLabel="Select replacement COR"
                    onPress={() => handlePickDocument('cor')}
                  />
                )}

                {/* COG REPLACEMENT CARD */}
                {isCogRequested && (
                  <FileUploadField
                    variant="card"
                    documentCode="COG"
                    title="Certificate of Grades (COG)"
                    description="Replacement required · PDF, PNG, JPG up to 10MB"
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
                    emptyLabel="Select replacement COG"
                    onPress={() => handlePickDocument('cog')}
                  />
                )}

                {/* SOA REPLACEMENT CARD */}
                {isSoaRequested && (
                  <FileUploadField
                    variant="card"
                    documentCode="SOA"
                    title="Statement of Account (SOA)"
                    description="Replacement required · PDF, PNG, JPG up to 10MB"
                    required
                    file={
                      files.soa
                        ? {
                            name: files.soa.name,
                            size: files.soa.size,
                            uri: files.soa.uri,
                            mimeType: files.soa.mimeType,
                            documentCode: files.soa.documentCode || 'SOA',
                          }
                        : null
                    }
                    emptyLabel="Select replacement SOA"
                    onPress={() => handlePickDocument('soa')}
                  />
                )}
              </View>
            </>
          )}

          {/* CLARIFICATION TEXT INPUT SECTION */}
          {isClarificationRequired && (
            <View style={[styles.textAreaCard, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' })]}>
              <Text style={[styles.inputLabel, isDarkMode && { color: '#F8FAFC' }]}>
                Your Response / Clarification
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  isDarkMode &&
                    (isNeutralDark
                      ? { backgroundColor: palette.surfaceElevated, borderColor: palette.border, color: palette.text }
                      : { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' }),
                ]}
                placeholder="Enter details or clarification for the renewal review team..."
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                multiline
                numberOfLines={4}
                maxLength={2000}
                value={clarificationText}
                onChangeText={setClarificationText}
              />
            </View>
          )}

          {/* SUBMISSION SUMMARY CARD */}
          <View style={[styles.reviewCard, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E1B4B', borderColor: '#3730A3' })]}>
            <Text style={[styles.reviewTitle, isDarkMode && { color: isNeutralDark ? palette.text : '#C084FC' }]}>
              Submission Summary
            </Text>

            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, isDarkMode && { color: isNeutralDark ? palette.textSecondary : '#E0E7FF' }]}>Replacement Documents</Text>
              <Text style={[styles.reviewStatusText, { color: isFormValid ? '#16A34A' : '#DC2626' }]}>
                {isCorRequested || isCogRequested || isSoaRequested
                  ? `${[files.cor ? 'COR' : null, files.cog ? 'COG' : null, files.soa ? 'SOA' : null].filter(Boolean).join(', ') || 'None selected'}`
                  : 'Not Required'}
              </Text>
            </View>

            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, isDarkMode && { color: isNeutralDark ? palette.textSecondary : '#E0E7FF' }]}>Clarification Text</Text>
              <Text style={[styles.reviewStatusText, { color: !isClarificationRequired || clarificationText.trim() ? '#16A34A' : '#DC2626' }]}>
                {isClarificationRequired
                  ? clarificationText.trim()
                    ? 'Provided'
                    : 'Required'
                  : 'Not Required'}
              </Text>
            </View>
          </View>

          {/* SUBMIT RESPONSE BUTTON */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              primaryBtn,
              (!isFormValid || submitting) && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmitPress}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <>
                <ActivityIndicator color={palette.accentText} size="small" />
                <Text style={[styles.submitBtnText, primaryBtnText]}>Submitting Response...</Text>
              </>
            ) : (
              <Text style={[styles.submitBtnText, primaryBtnText]}>Submit Response</Text>
            )}
          </TouchableOpacity>
        </>
      ) : null}

      {/* CONFIRMATION MODAL */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
          <View style={[styles.modalContent, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B' })]}>
            <Text style={[styles.modalTitle, isDarkMode && { color: palette.text }]}>
              Submit Response?
            </Text>
            <Text style={[styles.modalMessage, isDarkMode && { color: palette.textSecondary }]}>
              Your response will be sent for renewal review.
            </Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, isDarkMode && { borderColor: palette.border }]}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={[styles.modalCancelText, isDarkMode && { color: palette.textMuted }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, primaryBtn]}
                onPress={handleConfirmSubmit}
              >
                <Text style={[styles.modalConfirmText, primaryBtnText]}>
                  Submit Response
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

