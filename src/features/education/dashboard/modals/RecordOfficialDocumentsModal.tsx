import React from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowDownCircle, Eye } from 'lucide-react-native';
import { DialogCard } from '@/src/components/ui/DialogCard';
import { styles } from '../styles/ScholarshipDashboard.styles';
import { useEducationTheme } from '../../styles/common.styles';
import { CitizenOfficialDocumentItem } from '../api/citizenDocumentApi';

export interface ModalDocItem {
  key: string;
  type: 'SCHOLARSHIP_CERTIFICATE' | 'SCHOLARSHIP_CONTRACT' | 'SWORN_UNDERTAKING' | 'RENEWAL_CERTIFICATE';
  title: string;
  status: string;
  date: string;
  documentNumber: string;
  rawDoc?: CitizenOfficialDocumentItem;
}

export interface RecordOfficialDocumentsModalProps {
  visible: boolean;
  onClose: () => void;
  officialDocs?: ModalDocItem[];
  isDarkMode: boolean;
  selectedRecord?: {
    academicPeriod?: string;
    recordType?: string;
    rawId?: number;
  } | null;
  actionLoadingKey?: string | null;
  onDocAction?: (doc: ModalDocItem, mode: 'view' | 'download') => void;
  onDownloadDocument?: (doc: ModalDocItem) => void;
  onViewDocument?: (doc: ModalDocItem) => void;
}

export function RecordOfficialDocumentsModal({
  visible,
  onClose,
  officialDocs = [],
  isDarkMode: propDark,
  selectedRecord,
  actionLoadingKey,
  onDocAction,
  onDownloadDocument,
  onViewDocument,
}: RecordOfficialDocumentsModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const handleAction = (doc: ModalDocItem, mode: 'view' | 'download') => {
    if (onDocAction) {
      onDocAction(doc, mode);
    } else if (mode === 'view' && onViewDocument) {
      onViewDocument(doc);
    } else if (mode === 'download' && onDownloadDocument) {
      onDownloadDocument(doc);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
        <DialogCard
          style={[
            styles.modalContainer,
            isDarkMode && card,
          ]}
        >
          {/* Modal Header identifying selected record */}
          <View
            style={[
              styles.modalHeader,
              isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                isDarkMode && { color: isNeutralDark ? palette.accent : '#C084FC' },
              ]}
            >
              Official Documents
            </Text>
            {selectedRecord ? (
              <View>
                <Text
                  style={[
                    styles.modalSubtitle,
                    isDarkMode && { color: palette.textSecondary },
                  ]}
                >
                  {selectedRecord.academicPeriod}
                </Text>
                <Text
                  style={[
                    styles.modalRecordType,
                    isDarkMode && { color: palette.textMuted },
                  ]}
                >
                  {selectedRecord.recordType}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Modal Body: Documents list (ONLY official documents) */}
          <ScrollView style={styles.modalBody}>
            {officialDocs.map((doc, idx) => {
              const isLast = idx === officialDocs.length - 1;
              const isViewLoading = actionLoadingKey === `${doc.key}_view`;
              const isDlLoading = actionLoadingKey === `${doc.key}_download`;

              return (
                <View
                  key={doc.key}
                  style={[
                    styles.modalDocItem,
                    isLast && styles.modalDocItemLast,
                    isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
                  ]}
                >
                  <Text
                    style={[
                      styles.modalDocTitle,
                      isDarkMode && { color: palette.text },
                    ]}
                  >
                    {doc.title}
                  </Text>
                  <Text
                    style={[
                      styles.modalDocMeta,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    {doc.status} • {doc.date}
                  </Text>

                  <View style={styles.modalDocActionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.modalBtnPrimary,
                        isDarkMode && primaryBtn,
                      ]}
                      onPress={() => handleAction(doc, 'view')}
                      disabled={Boolean(actionLoadingKey)}
                      activeOpacity={0.8}
                    >
                      {isViewLoading ? (
                        <ActivityIndicator size="small" color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                      ) : (
                        <Eye
                          size={12}
                          color={isNeutralDark ? palette.accentText : '#FFFFFF'}
                        />
                      )}
                      <Text style={[styles.modalBtnPrimaryText, isNeutralDark && primaryBtnText]}>
                        {isViewLoading ? 'Opening...' : 'View'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.modalBtnOutline,
                        isDarkMode && { borderColor: isNeutralDark ? palette.border : '#475569' },
                      ]}
                      onPress={() => handleAction(doc, 'download')}
                      disabled={Boolean(actionLoadingKey)}
                      activeOpacity={0.8}
                    >
                      {isDlLoading ? (
                        <ActivityIndicator
                          size="small"
                          color={isDarkMode ? palette.text : '#0F172A'}
                        />
                      ) : (
                        <ArrowDownCircle
                          size={12}
                          color={isDarkMode ? palette.text : '#0F172A'}
                        />
                      )}
                      <Text
                        style={[
                          styles.modalBtnOutlineText,
                          isDarkMode && { color: palette.text },
                        ]}
                      >
                        {isDlLoading ? 'Saving...' : 'Download'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Modal Footer */}
          <View
            style={[
              styles.modalFooter,
              isDarkMode && { borderTopColor: isNeutralDark ? palette.divider : '#293548' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.modalCloseBtn,
                isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#111827' }),
              ]}
              onPress={onClose}
            >
              <Text
                style={[
                  styles.modalCloseBtnText,
                  isDarkMode && { color: palette.textSecondary },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </DialogCard>
      </View>
    </Modal>
  );
}
