import { Ionicons } from '@expo/vector-icons';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { formatDate } from '@/utils/dateUtils';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import { useFocusEffect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { validateFileSize } from '@/src/utils/fileValidation';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useTheme } from '@/src/context/ThemeContext';
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
  GrantApplicationDetail,
  uploadGrantDocument,
} from './api/grantApi';
import { styles } from './styles/ScholarshipGrant.styles';

export default function GrantComplianceScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { showDialog, dialogProps } = useAppDialog();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<'COR' | 'SOA' | null>(null);

  const [overview, setOverview] = useState<CitizenGrantOverviewData | null>(null);
  const [application, setApplication] = useState<GrantApplicationDetail | null>(null);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/education/grant' as any);
    }
  };

  const renderBackButton = () => (
    <SeamlessBackHeader
      label="Back to Scholarship Grant"
      onPress={handleGoBack}
    />
  );

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchCitizenGrantOverview();
      setOverview(data);
      if (data.application) {
        setApplication(data.application);
      }
    } catch (err: any) {
      console.warn('[GrantComplianceScreen] load error:', err);
      showDialog({
        title: 'Error',
        message: sanitizeErrorMessage(err?.message, 'Failed to load grant compliance status.'),
        tone: 'danger',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showDialog]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handlePickAndUploadDocument = async (docType: 'COR' | 'SOA') => {
    if (!application) {
      showDialog({ title: 'Error', message: 'No grant application found.', tone: 'danger' });
      return;
    }

    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];

        // 10MB file size limit validation
        const validation = validateFileSize(asset, 10, docType);
        if (!validation.valid) {
          showDialog({
            title: 'File Too Large',
            message: validation.errorMessage || `The selected ${docType} file exceeds the maximum limit of 10MB.`,
            tone: 'warning',
          });
          return;
        }

        setUploadingDoc(docType);

        const updatedApp = await uploadGrantDocument(
          application.grant_application_id,
          docType,
          asset.uri,
          asset.name,
          asset.mimeType || 'application/octet-stream'
        );

        setApplication(updatedApp);
        showDialog({
          title: 'Replacement Submitted',
          message: `Your replacement ${docType} document has been uploaded for Secretariat review.`,
          tone: 'success',
        });
      }
    } catch (err: any) {
      console.error('[GrantComplianceScreen] Pick/Upload error:', err);
      showDialog({
        title: 'Upload Failed',
        message: sanitizeErrorMessage(err?.message, `Failed to upload replacement ${docType}.`),
        tone: 'danger',
      });
    } finally {
      setUploadingDoc(null);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, isDarkMode && { backgroundColor: '#0F172A' }]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {renderBackButton()}
          <Skeleton height={140} borderRadius={16} />
          <View style={{ height: 16 }} />
          <Skeleton height={200} borderRadius={16} />
        </ScrollView>
      </View>
    );
  }

  const docs = application?.documents || [];
  const isComplianceStatus = application?.grant_status === 'For Compliance';
  const complianceDocs = isComplianceStatus
    ? docs.filter(
        (d) => d.review_status === 'Needs Replacement' || d.review_status === 'Invalid'
      )
    : [];
  const isComplianceRequired = isComplianceStatus && complianceDocs.length > 0;
  const complianceCount = complianceDocs.length;

  return (
    <SharedAxisZView animateOnBack>
    <View style={[styles.container, isDarkMode && { backgroundColor: '#0F172A' }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {renderBackButton()}

        {/* Header Summary */}
        <View style={[styles.card, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.cardTitle, isDarkMode && { color: '#F8FAFC' }]}>
                Grant Compliance
              </Text>
              <Text style={[styles.cardSubtitle, isDarkMode && { color: '#94A3B8' }, { marginBottom: 4 }]}>
                {application?.grant_application_code
                  ? `Grant Ref: ${application.grant_application_code}`
                  : 'Document Correction & Compliance'}
              </Text>
            </View>
            <Badge
              label={isComplianceRequired ? `${complianceCount > 0 ? complianceCount + ' ' : ''}Action Required` : 'No Requests'}
              variant={isComplianceRequired ? 'warning' : 'success'}
            />
          </View>

          {overview?.scholar && (
            <Text style={{ fontSize: 12, color: isDarkMode ? '#CBD5E1' : '#64748B' }}>
              Scholar: {overview.scholar.scholar_name} ({overview.scholar.scholar_code})
            </Text>
          )}
        </View>

        {/* Contextual Status */}
        {!isComplianceRequired ? (
          /* LEGITIMATE EMPTY STATE — matches Civentral/New Applicant Compliance visual design */
          <View
            style={[
              styles.card,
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
              Your scholarship grant has no outstanding document correction requests.
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: isDarkMode ? '#C2410C' : '#EA580C', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }}
              onPress={handleGoBack}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Return to Overview</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <View
              style={[
                styles.complianceActionBox,
                isDarkMode && styles.complianceActionBoxDark,
              ]}
            >
              <View style={styles.complianceActionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <IconSymbol name="exclamationmark.triangle.fill" size={18} color="#D97706" />
                  <Text style={[styles.complianceActionTitle, isDarkMode && { color: '#FDE68A' }]}>
                    Document Correction Required
                  </Text>
                </View>
                <Badge label="Action Required" variant="warning" />
              </View>
              <Text style={[styles.complianceActionSub, isDarkMode && { color: '#FEF3C7' }]}>
                The Scholarship Secretariat has flagged requirement(s) that need correction. Please review the notes below and submit replacement document(s).
              </Text>
            </View>

            {/* List Flagged Items */}
            {complianceDocs.map((doc) => {
              const docLabel =
                doc.document_type === 'COR'
                  ? 'Certificate of Registration (COR)'
                  : 'Statement of Account (SOA)';

              return (
                <View
                  key={doc.grant_document_id}
                  style={[
                    styles.card,
                    isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={[styles.docTypeTitle, isDarkMode && { color: '#F8FAFC' }]}>
                      {docLabel}
                    </Text>
                    <Badge label={doc.review_status} variant="warning" />
                  </View>

                  <Text style={styles.docFileName}>{doc.file_name}</Text>
                  <Text style={styles.docMeta}>
                    Submitted: {formatDate(doc.submitted_at, '—')}
                  </Text>

                  {doc.review_remarks && (
                    <View
                      style={{
                        backgroundColor: isDarkMode ? '#451A03' : '#FEF2F2',
                        padding: 10,
                        borderRadius: 8,
                        marginTop: 10,
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#B45309' : '#FCA5A5',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: isDarkMode ? '#FDE68A' : '#DC2626', marginBottom: 2 }}>
                        Secretariat Remarks:
                      </Text>
                      <Text style={{ fontSize: 12, color: isDarkMode ? '#FEF08A' : '#B91C1C', lineHeight: 17 }}>
                        {doc.review_remarks}
                      </Text>
                    </View>
                  )}

                  <View style={styles.actionContainer}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[
                        styles.uploadButton,
                        uploadingDoc === doc.document_type && styles.uploadButtonDisabled,
                      ]}
                      onPress={() => handlePickAndUploadDocument(doc.document_type)}
                      disabled={uploadingDoc === doc.document_type}
                    >
                      {uploadingDoc === doc.document_type ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons name="cloud-upload-outline" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                          <Text style={styles.uploadButtonText}>Upload Replacement Document</Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <View style={styles.fileHintRow}>
                      <Ionicons name="information-circle-outline" size={13} color={isDarkMode ? '#94A3B8' : '#64748b'} />
                      <Text style={[styles.fileHintText, isDarkMode && { color: '#94A3B8' }]}>PDF, PNG, or JPG up to 10MB</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    <AppDialog {...dialogProps} />
    </View>
    </SharedAxisZView>
  );
}

export { GrantComplianceScreen };
