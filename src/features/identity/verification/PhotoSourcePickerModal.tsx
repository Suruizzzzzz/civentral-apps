import React from 'react';
import {
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, ChevronRight, Image as ImageIcon, X } from 'lucide-react-native';
import { modalBackdrop } from '@/src/styles';
import { useTheme } from '@/src/context/ThemeContext';
import { styles } from '../styles/VerifyCitizenScreen.styles';

export type PhotoPickerTarget = 'id' | 'idBack' | 'selfie' | 'photo1x1' | 'signature';

export interface PhotoSourcePickerModalProps {
  visible: boolean;
  onClose: () => void;
  target: PhotoPickerTarget;
  onTakePhoto: () => void;
  onPickFromGallery: () => void;
  isDarkMode: boolean;
}

export function PhotoSourcePickerModal({
  visible,
  onClose,
  target,
  onTakePhoto,
  onPickFromGallery,
  isDarkMode,
}: PhotoSourcePickerModalProps) {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={[
          modalBackdrop,
          styles.pickerModalOverlay,
          isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
        ]}
      >
        <View
          style={[
            styles.pickerModalContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            isDarkMode && { backgroundColor: isNeutralDark ? palette.surface : '#1C2541' },
          ]}
        >
          <View style={styles.pickerModalHeader}>
            <Text style={[styles.pickerModalTitle, isDarkMode && { color: '#FFFFFF' }]}>
              {target === 'id'
                ? 'Attach Front of ID Photo'
                : target === 'idBack'
                ? 'Attach Back of ID Photo'
                : target === 'selfie'
                ? 'Facial Liveness Selfie'
                : target === 'photo1x1'
                ? 'Official 1x1 ID Photo'
                : 'Digital Applicant Signature'}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={20} color={isDarkMode ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.pickerModalSubtitle, isDarkMode && { color: '#94A3B8' }]}>
            {target === 'id'
              ? 'Select how you want to upload the front of your government-issued ID'
              : target === 'idBack'
              ? 'Select how you want to upload the back of your ID (barcode / address)'
              : target === 'selfie'
              ? 'Take a clear selfie to match your registered face biometrics'
              : target === 'photo1x1'
              ? 'Capture or select a 1:1 square photo with plain white background'
              : 'Capture or select a photo of your handwritten signature on clean white paper'}
          </Text>

          <View style={styles.pickerOptionsList}>
            {/* Option 1: Take Photo with Camera */}
            <TouchableOpacity
              style={[
                styles.pickerOptionBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.surfaceElevated : '#152238',
                  borderColor: isNeutralDark ? palette.border : '#3A506B',
                },
              ]}
              onPress={onTakePhoto}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.pickerOptionIconBox,
                  isDarkMode && { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                ]}
              >
                <Camera
                  size={22}
                  color={isDarkMode ? (isNeutralDark ? palette.accentText : '#FFFFFF') : '#1E3A8A'}
                />
              </View>
              <View style={styles.pickerOptionTextCol}>
                <Text style={[styles.pickerOptionLabel, isDarkMode && { color: palette.text }]}>
                  Take Photo with Camera
                </Text>
                <Text style={[styles.pickerOptionDesc, isDarkMode && { color: palette.textMuted }]}>
                  Use your device camera to take a new picture
                </Text>
              </View>
              <ChevronRight size={18} color={isDarkMode ? palette.textMuted : '#94A3B8'} />
            </TouchableOpacity>

            {/* Option 2: Upload from Photo Gallery */}
            <TouchableOpacity
              style={[
                styles.pickerOptionBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.surfaceElevated : '#152238',
                  borderColor: isNeutralDark ? palette.border : '#3A506B',
                },
              ]}
              onPress={onPickFromGallery}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.pickerOptionIconBox,
                  isDarkMode && { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                ]}
              >
                <ImageIcon
                  size={22}
                  color={isDarkMode ? (isNeutralDark ? palette.accentText : '#FFFFFF') : '#1E3A8A'}
                />
              </View>
              <View style={styles.pickerOptionTextCol}>
                <Text style={[styles.pickerOptionLabel, isDarkMode && { color: palette.text }]}>
                  Choose from Photo Gallery
                </Text>
                <Text style={[styles.pickerOptionDesc, isDarkMode && { color: palette.textMuted }]}>
                  Select an existing photo from your albums
                </Text>
              </View>
              <ChevronRight size={18} color={isDarkMode ? palette.textMuted : '#94A3B8'} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.pickerCancelBtn,
              isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceElevated : '#152238' },
            ]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={[styles.pickerCancelText, isDarkMode && { color: palette.textSecondary }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
