import React from 'react';
import { ActivityIndicator, Modal, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { styles } from './styles/RenewalCompliance.styles';
import { useRenewalCompliance } from './useRenewalCompliance';

export function RenewalComplianceScreen() {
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
    formatFileSize,
  } = useRenewalCompliance();

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? '#38BDF8' : '#0284C7'}
          colors={['#0284C7']}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <IconSymbol
          name="chevron.right"
          size={16}
          color={isDarkMode ? '#34D399' : '#16A34A'}
          style={styles.backIcon}
        />
        <Text style={[styles.backText, isDarkMode && { color: '#34D399' }]}>
          Back to Overview
        </Text>
      </TouchableOpacity>

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.title, isDarkMode && { color: '#F8FAFC' }]}>
          Renewal Required Action
        </Text>
        <Text style={[styles.subtitle, isDarkMode && { color: '#94A3B8' }]}>
          Provide the requested compliance information or replacement documents.
        </Text>
      </View>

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
              isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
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
              <IconSymbol
                name="checkmark.circle.fill"
                size={32}
                color={isDarkMode ? '#34D399' : '#16A34A'}
              />
            </View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A', marginTop: 10, marginBottom: 4 }}>
              No Compliance Action Required
            </Text>
            <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B', textAlign: 'center', marginBottom: 20 }}>
              Your scholarship renewal has no outstanding compliance requests.
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: isDarkMode ? '#059669' : '#16A34A', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }}
              onPress={() => router.replace('/education/renewal' as any)}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Return to Overview</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ACTUAL API / NETWORK ERROR — keep genuine error treatment */
          <View
            style={[
              styles.instructionCard,
              { borderColor: '#EF4444', borderWidth: 1, padding: 16 },
              isDarkMode && { backgroundColor: '#1E293B', borderColor: '#991B1B' },
            ]}
          >
            <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              Unable to load compliance details.
            </Text>
            <Text style={{ color: isDarkMode ? '#94A3B8' : '#64748B', fontSize: 13, marginBottom: 12 }}>
              {fetchError}
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#0284C7', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, alignSelf: 'flex-start' }}
              onPress={() => {
                setLoading(true);
                loadData();
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        )
      ) : submitSuccess ? (
        /* SUCCESS SCREEN STATE */
        <View style={[styles.instructionCard, { alignItems: 'center', paddingVertical: 32 }, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
          <IconSymbol name="checkmark.circle.fill" size={56} color="#16A34A" />
          <Text style={[styles.title, { fontSize: 20, marginTop: 16, textAlign: 'center' }, isDarkMode && { color: '#F8FAFC' }]}>
            Response Submitted
          </Text>
          <Text style={[styles.subtitle, { textAlign: 'center', marginTop: 6, paddingHorizontal: 16 }, isDarkMode && { color: '#94A3B8' }]}>
            Your renewal response has been submitted successfully.
          </Text>
          <TouchableOpacity
            style={[styles.submitBtn, { marginTop: 24, paddingHorizontal: 32 }]}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={styles.submitBtnText}>Return to Renewal Overview</Text>
          </TouchableOpacity>
        </View>
      ) : isNoActionRequired ? (
        /* SUCCESSFUL HTTP 200 EMPTY STATE */
        <View
          style={[
            styles.instructionCard,
            isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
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
            <IconSymbol
              name="checkmark.circle.fill"
              size={32}
              color={isDarkMode ? '#34D399' : '#16A34A'}
            />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: isDarkMode ? '#F8FAFC' : '#0F172A', marginTop: 10, marginBottom: 4 }}>
            No Compliance Action Required
          </Text>
          <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B', textAlign: 'center', marginBottom: 20 }}>
            Your scholarship renewal has no outstanding compliance requests.
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: isDarkMode ? '#059669' : '#16A34A', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }}
            onPress={() => router.replace('/education/renewal' as any)}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Return to Overview</Text>
          </TouchableOpacity>
        </View>
      ) : details ? (
        <>
          {/* CURRENT RENEWAL STATUS CARD */}
          <View style={[styles.statusCard, isDarkMode && { backgroundColor: '#1E1B4B', borderColor: '#3730A3' }]}>
            <View style={styles.statusHeader}>
              <IconSymbol name="exclamationmark.circle.fill" size={24} color={details.renewal_status === 'Returned' ? '#DC2626' : '#D97706'} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusTitle, isDarkMode && { color: '#F8FAFC' }]}>
                  Status: {details.renewal_status}
                </Text>
                <Text style={[styles.statusCode, isDarkMode && { color: '#C084FC' }]}>
                  Renewal Code: {details.renewal_code}
                </Text>
              </View>
            </View>
          </View>

          {/* SUBMIT ERROR BANNER */}
          {submitError && (
            <View style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <IconSymbol name="exclamationmark.triangle.fill" size={20} color="#DC2626" />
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
            <View key={req.renewal_compliance_id} style={[styles.instructionCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
              <View style={styles.reqTypeBadge}>
                <Text style={styles.reqTypeText}>{req.request_type}</Text>
              </View>
              <Text style={[styles.instructionText, isDarkMode && { color: '#F8FAFC' }]}>
                {req.instructions}
              </Text>
            </View>
          ))}

          {/* SSC RETURN CONTEXT */}
          {details.ssc_return_context && (
            <View style={[styles.instructionCard, { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }, isDarkMode && { backgroundColor: '#451A1A', borderColor: '#991B1B' }]}>
              <View style={[styles.reqTypeBadge, { backgroundColor: '#FEE2E2' }]}>
                <Text style={[styles.reqTypeText, { color: '#DC2626' }]}>Committee Return Instructions</Text>
              </View>
              {details.ssc_return_context.return_reason ? (
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#991B1B', marginBottom: 4 }}>
                  Reason: {details.ssc_return_context.return_reason}
                </Text>
              ) : null}
              <Text style={[styles.instructionText, { color: '#7F1D1D' }, isDarkMode && { color: '#FCA5A5' }]}>
                {details.ssc_return_context.return_instructions || 'Please review your renewal documents and provide updated clarification.'}
              </Text>
            </View>
          )}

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

              {/* COR REPLACEMENT CARD */}
              {isCorRequested && (
                <View style={[styles.docCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                  <View style={styles.docHeader}>
                    <View style={styles.docBadge}>
                      <Text style={styles.docBadgeText}>COR</Text>
                    </View>
                    <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]}>
                      Certificate of Registration (Replacement Required)
                    </Text>
                  </View>

                  <View style={[styles.currentFileBox, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                    <Text style={styles.currentFileLabel}>Status: Needs Replacement • PDF, PNG, JPG up to 10MB</Text>
                  </View>

                  <View style={[
                    styles.fileStatusBox,
                    files.cor ? styles.fileStatusSelected : styles.fileStatusUnselected,
                    isDarkMode && !files.cor && { backgroundColor: '#0F172A', borderColor: '#334155' },
                    isDarkMode && files.cor && { backgroundColor: '#064E3B', borderColor: '#059669' },
                  ]}>
                    <View style={styles.fileInfo}>
                      <Text style={[styles.fileName, isDarkMode && { color: '#F8FAFC' }]} numberOfLines={1}>
                        {files.cor ? files.cor.name : 'Choose replacement COR file (PDF, PNG, JPG up to 10MB)'}
                      </Text>
                      {files.cor?.size ? (
                        <Text style={[styles.fileSize, isDarkMode && { color: '#A7F3D0' }]}>
                          {formatFileSize(files.cor.size)}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={styles.pickBtn}
                      onPress={() => handlePickDocument('cor')}
                      activeOpacity={0.8}
                    >
                      <IconSymbol name={files.cor ? 'arrow.triangle.2.circlepath' : 'doc.badge.plus'} size={14} color="#FFFFFF" />
                      <Text style={styles.pickBtnText}>
                        {files.cor ? 'Replace' : 'Choose File'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* COG REPLACEMENT CARD */}
              {isCogRequested && (
                <View style={[styles.docCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                  <View style={styles.docHeader}>
                    <View style={styles.docBadge}>
                      <Text style={styles.docBadgeText}>COG</Text>
                    </View>
                    <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]}>
                      Certificate of Grades (Replacement Required)
                    </Text>
                  </View>

                  <View style={[styles.currentFileBox, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                    <Text style={styles.currentFileLabel}>Status: Needs Replacement • PDF, PNG, JPG up to 10MB</Text>
                  </View>

                  <View style={[
                    styles.fileStatusBox,
                    files.cog ? styles.fileStatusSelected : styles.fileStatusUnselected,
                    isDarkMode && !files.cog && { backgroundColor: '#0F172A', borderColor: '#334155' },
                    isDarkMode && files.cog && { backgroundColor: '#064E3B', borderColor: '#059669' },
                  ]}>
                    <View style={styles.fileInfo}>
                      <Text style={[styles.fileName, isDarkMode && { color: '#F8FAFC' }]} numberOfLines={1}>
                        {files.cog ? files.cog.name : 'Choose replacement COG file (PDF, PNG, JPG up to 10MB)'}
                      </Text>
                      {files.cog?.size ? (
                        <Text style={[styles.fileSize, isDarkMode && { color: '#A7F3D0' }]}>
                          {formatFileSize(files.cog.size)}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={styles.pickBtn}
                      onPress={() => handlePickDocument('cog')}
                      activeOpacity={0.8}
                    >
                      <IconSymbol name={files.cog ? 'arrow.triangle.2.circlepath' : 'doc.badge.plus'} size={14} color="#FFFFFF" />
                      <Text style={styles.pickBtnText}>
                        {files.cog ? 'Replace' : 'Choose File'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* SOA REPLACEMENT CARD */}
              {isSoaRequested && (
                <View style={[styles.docCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                  <View style={styles.docHeader}>
                    <View style={styles.docBadge}>
                      <Text style={styles.docBadgeText}>SOA</Text>
                    </View>
                    <Text style={[styles.docTitle, isDarkMode && { color: '#F8FAFC' }]}>
                      Statement of Account (Replacement Required)
                    </Text>
                  </View>

                  <View style={[styles.currentFileBox, isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' }]}>
                    <Text style={styles.currentFileLabel}>Status: Needs Replacement • PDF, PNG, JPG up to 10MB</Text>
                  </View>

                  <View style={[
                    styles.fileStatusBox,
                    files.soa ? styles.fileStatusSelected : styles.fileStatusUnselected,
                    isDarkMode && !files.soa && { backgroundColor: '#0F172A', borderColor: '#334155' },
                    isDarkMode && files.soa && { backgroundColor: '#064E3B', borderColor: '#059669' },
                  ]}>
                    <View style={styles.fileInfo}>
                      <Text style={[styles.fileName, isDarkMode && { color: '#F8FAFC' }]} numberOfLines={1}>
                        {files.soa ? files.soa.name : 'Choose replacement SOA file (PDF, PNG, JPG up to 10MB)'}
                      </Text>
                      {files.soa?.size ? (
                        <Text style={[styles.fileSize, isDarkMode && { color: '#A7F3D0' }]}>
                          {formatFileSize(files.soa.size)}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={styles.pickBtn}
                      onPress={() => handlePickDocument('soa')}
                      activeOpacity={0.8}
                    >
                      <IconSymbol name={files.soa ? 'arrow.triangle.2.circlepath' : 'doc.badge.plus'} size={14} color="#FFFFFF" />
                      <Text style={styles.pickBtnText}>
                        {files.soa ? 'Replace' : 'Choose File'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </>
          )}

          {/* CLARIFICATION TEXT INPUT SECTION */}
          {isClarificationRequired && (
            <View style={[styles.textAreaCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
              <Text style={[styles.inputLabel, isDarkMode && { color: '#F8FAFC' }]}>
                Your Response / Clarification
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' },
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
          <View style={[styles.reviewCard, isDarkMode && { backgroundColor: '#1E1B4B', borderColor: '#3730A3' }]}>
            <Text style={[styles.reviewTitle, isDarkMode && { color: '#C084FC' }]}>
              Submission Summary
            </Text>

            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, isDarkMode && { color: '#E0E7FF' }]}>Replacement Documents</Text>
              <Text style={[styles.reviewStatusText, { color: isFormValid ? '#16A34A' : '#DC2626' }]}>
                {isCorRequested || isCogRequested || isSoaRequested
                  ? `${[files.cor ? 'COR' : null, files.cog ? 'COG' : null, files.soa ? 'SOA' : null].filter(Boolean).join(', ') || 'None selected'}`
                  : 'Not Required'}
              </Text>
            </View>

            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, isDarkMode && { color: '#E0E7FF' }]}>Clarification Text</Text>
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
              (!isFormValid || submitting) && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmitPress}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <>
                <ActivityIndicator color="#FFFFFF" size="small" />
                <Text style={styles.submitBtnText}>Submitting Response...</Text>
              </>
            ) : (
              <Text style={styles.submitBtnText}>Submit Response</Text>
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
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDarkMode && { backgroundColor: '#1E293B' }]}>
            <Text style={[styles.modalTitle, isDarkMode && { color: '#F8FAFC' }]}>
              Submit Response?
            </Text>
            <Text style={[styles.modalMessage, isDarkMode && { color: '#CBD5E1' }]}>
              Your response will be sent for renewal review.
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
                  Submit Response
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

