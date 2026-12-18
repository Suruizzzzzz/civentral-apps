import { useState } from 'react';
import { Alert } from 'react-native';
import { CitizenDashboardData } from './api/scholarshipDashboardApi';
import {
  downloadOrViewCitizenContract,
  downloadOrViewCitizenInitialCertificate,
  downloadOrViewCitizenRenewalCertificate,
  downloadOrViewCitizenUndertaking,
} from './api/citizenDocumentApi';
import { ModalDocItem } from './modals';
import type { DashboardCertificateItem, HistoryItem } from './useScholarshipDashboardData';

export function useScholarshipDashboardDocuments({
  application,
  dashboardCertificates,
}: {
  application: CitizenDashboardData['application'] | null | undefined;
  dashboardCertificates: DashboardCertificateItem[];
}) {
  const [selectedRecordForDocs] = useState<HistoryItem | null>(null);
  const [docsModalVisible, setDocsModalVisible] = useState(false);

  // Full progress modal state
  const [progressModalVisible, setProgressModalVisible] = useState(false);

  // Feedback modal state (view/download)
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  // In-App Document Viewer state
  const [viewerModalVisible, setViewerModalVisible] = useState(false);
  const [viewerLocalUri, setViewerLocalUri] = useState<string | null>(null);
  const [viewerFilename, setViewerFilename] = useState('');
  const [viewerMimeType, setViewerMimeType] = useState('application/pdf');
  const [viewerTitle, setViewerTitle] = useState('');
  const [viewerRefNumber, setViewerRefNumber] = useState('');
  const [viewerStatus, setViewerStatus] = useState('');
  const [viewerDate, setViewerDate] = useState('');
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackBody, setFeedbackBody] = useState('');
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);

  // View / Download action handler
  const handleOfficialDocAction = async (doc: ModalDocItem, mode: 'view' | 'download') => {
    const actionKey = `${doc.key}_${mode}`;
    setActionLoadingKey(actionKey);

    const appId = application?.application_id || 1;
    const renewalId = selectedRecordForDocs?.rawId || 1;
    const docNum = doc.documentNumber;

    try {
      let result;
      if (doc.type === 'SCHOLARSHIP_CERTIFICATE') {
        result = await downloadOrViewCitizenInitialCertificate(appId, docNum, mode);
      } else if (doc.type === 'SCHOLARSHIP_CONTRACT') {
        result = await downloadOrViewCitizenContract(appId, docNum, mode);
      } else if (doc.type === 'SWORN_UNDERTAKING') {
        result = await downloadOrViewCitizenUndertaking(appId, docNum, mode);
      } else if (doc.type === 'RENEWAL_CERTIFICATE') {
        result = await downloadOrViewCitizenRenewalCertificate(renewalId, docNum, mode);
      }

      if (mode === 'view' && result?.localUri) {
        setViewerLocalUri(result.localUri);
        setViewerFilename(result.filename);
        setViewerMimeType(result.mimeType || 'application/pdf');
        setViewerTitle(doc.title);
        setViewerRefNumber(docNum);
        setViewerStatus(doc.status);
        setViewerDate(doc.date);
        setViewerModalVisible(true);
        return;
      }

      setFeedbackTitle(`Downloaded: ${doc.title}`);
      setFeedbackBody(
        `Document Title: ${doc.title}\nReference Number: ${docNum}\nStatus: ${doc.status}\nDate: ${doc.date}\n\nOfficial document ${docNum} has been saved to your local device storage.`
      );
      setFeedbackModalVisible(true);
    } catch (err: any) {
      console.error('[handleOfficialDocAction] error:', err);
      Alert.alert(
        'Unable to Process Document',
        err?.message || 'Could not fetch official document. Please check your network connection.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

  const handleOpenCertificateOneTap = async (cert: DashboardCertificateItem) => {
    setActionLoadingKey(cert.id);
    try {
      let result;
      const appId = cert.applicationId || application?.application_id || 1;
      const renId = cert.renewalId || 1;
      const docNum = cert.documentNumber;

      if (cert.type === 'SCHOLARSHIP_CERTIFICATE') {
        result = await downloadOrViewCitizenInitialCertificate(appId, docNum, 'view');
      } else if (cert.type === 'RENEWAL_CERTIFICATE') {
        result = await downloadOrViewCitizenRenewalCertificate(renId, docNum, 'view');
      } else if (cert.type === 'SWORN_UNDERTAKING') {
        result = await downloadOrViewCitizenUndertaking(appId, docNum, 'view');
      }

      if (result?.localUri) {
        setViewerLocalUri(result.localUri);
        setViewerFilename(result.filename);
        setViewerMimeType(result.mimeType || 'application/pdf');
        setViewerTitle(cert.title);
        setViewerRefNumber(cert.documentNumber);
        setViewerStatus(cert.status);
        setViewerDate(cert.date);
        setViewerModalVisible(true);
      } else {
        Alert.alert('Notice', 'Unable to load certificate preview. Please try again.');
      }
    } catch (err: any) {
      console.error('[handleOpenCertificateOneTap] error:', err);
      Alert.alert(
        'Unable to Open Certificate',
        err?.message || 'Could not load official certificate. Please check your connection.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

  return {
    selectedRecordForDocs,
    docsModalVisible,
    setDocsModalVisible,
    progressModalVisible,
    setProgressModalVisible,
    feedbackModalVisible,
    setFeedbackModalVisible,
    viewerModalVisible,
    setViewerModalVisible,
    viewerLocalUri,
    viewerFilename,
    viewerMimeType,
    viewerTitle,
    viewerRefNumber,
    viewerStatus,
    viewerDate,
    feedbackTitle,
    feedbackBody,
    actionLoadingKey,
    handleOfficialDocAction,
    handleOpenCertificateOneTap,
  };
}
