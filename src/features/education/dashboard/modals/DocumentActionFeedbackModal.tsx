import React from 'react';
import {
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FileText } from 'lucide-react-native';
import { DialogCard } from '@/src/components/ui/DialogCard';
import { useEducationTheme } from '../../styles/common.styles';

export interface DocumentActionFeedbackModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  body?: string;
  feedbackData?: {
    title?: string;
    body?: string;
  };
  isDarkMode: boolean;
}

export function DocumentActionFeedbackModal({
  visible,
  onClose,
  title,
  body,
  feedbackData,
  isDarkMode: propDark,
}: DocumentActionFeedbackModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const displayTitle = feedbackData?.title || title || 'Document Notice';
  const displayBody = feedbackData?.body || body || '';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: isNeutralDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(15, 23, 42, 0.75)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        }}
      >
        <DialogCard
          style={{
            backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
            borderRadius: 16,
            padding: 20,
            width: '100%',
            maxWidth: 380,
            borderWidth: 1,
            borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <FileText
              size={20}
              color={isNeutralDark ? palette.accent : isDarkMode ? '#C084FC' : '#7E22CE'}
            />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '800',
                color: isDarkMode ? palette.text : '#0F172A',
                flex: 1,
              }}
            >
              {displayTitle}
            </Text>
          </View>

          <Text
            style={{
              fontSize: 13,
              color: isDarkMode ? palette.textSecondary : '#64748B',
              lineHeight: 19,
              marginBottom: 18,
            }}
          >
            {displayBody}
          </Text>

          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 10,
              borderRadius: 8,
              alignItems: 'center',
            }}
            onPress={onClose}
          >
            <Text style={{ color: palette.accentText, fontWeight: '700', fontSize: 13 }}>
              Close
            </Text>
          </TouchableOpacity>
        </DialogCard>
      </View>
    </Modal>
  );
}
