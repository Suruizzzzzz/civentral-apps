import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';

export interface FileUploadFieldFile {
  name: string;
  size?: number;
}

export interface FileUploadFieldProps {
  title: string;
  description?: string | null;
  required?: boolean;
  file?: FileUploadFieldFile | null;
  emptyLabel?: string;
  errorText?: string | null;
  statusHint?: React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
  onRemove?: () => void;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function FileUploadField({
  title,
  description,
  required = true,
  file,
  emptyLabel = 'Choose PDF, PNG, or JPG · Max 5 MB',
  errorText,
  statusHint,
  disabled = false,
  onPress,
  onRemove,
}: FileUploadFieldProps) {
  const { isDarkMode } = useTheme();
  const sizeLabel = formatFileSize(file?.size);

  return (
    <View style={styles.wrapper}>
      {/* Compact Header Row */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconCircle,
            isDarkMode && styles.iconCircleDark,
          ]}
        >
          <IconSymbol
            name="doc.text.fill"
            size={15}
            color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
          />
        </View>

        <Text
          style={[
            styles.title,
            isDarkMode && styles.titleDark,
          ]}
        >
          {title}
        </Text>

        <View
          style={[
            styles.badge,
            isDarkMode && styles.badgeDark,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              isDarkMode && styles.badgeTextDark,
            ]}
          >
            {required ? 'REQUIRED' : 'OPTIONAL'}
          </Text>
        </View>
      </View>

      {/* Optional Short Description */}
      {description ? (
        <Text
          numberOfLines={2}
          style={[
            styles.description,
            isDarkMode && styles.descriptionDark,
          ]}
        >
          {description}
        </Text>
      ) : null}

      {/* Uniform Dashed Drop/Select Box OR Uploaded Chip */}
      {file ? (
        <View
          style={[
            styles.uploadedChip,
            isDarkMode && styles.uploadedChipDark,
            Boolean(errorText) && styles.errorBorder,
          ]}
        >
          <View style={styles.uploadedInfo}>
            <IconSymbol
              name="checkmark.circle.fill"
              size={16}
              color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
            />
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={[
                  styles.uploadedName,
                  isDarkMode && styles.uploadedNameDark,
                ]}
              >
                {file.name}
              </Text>
              {sizeLabel ? (
                <Text
                  style={[
                    styles.uploadedSize,
                    isDarkMode && styles.uploadedSizeDark,
                  ]}
                >
                  {sizeLabel}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.uploadedActions}>
            <TouchableOpacity
              style={[
                styles.replaceBtn,
                isDarkMode && styles.replaceBtnDark,
              ]}
              onPress={onPress}
              disabled={disabled}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Replace ${title}`}
            >
              <Text
                style={[
                  styles.replaceBtnText,
                  isDarkMode && styles.replaceBtnTextDark,
                ]}
              >
                Replace
              </Text>
            </TouchableOpacity>

            {onRemove ? (
              <TouchableOpacity
                style={[
                  styles.removeBtn,
                  isDarkMode && styles.removeBtnDark,
                ]}
                onPress={onRemove}
                disabled={disabled}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${title}`}
              >
                <IconSymbol
                  name="xmark"
                  size={13}
                  color={isDarkMode ? '#CBD5E1' : '#475569'}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.dropBox,
            isDarkMode && styles.dropBoxDark,
            Boolean(errorText) && styles.errorBorder,
            disabled && styles.disabledBox,
          ]}
          onPress={onPress}
          disabled={disabled}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`Upload ${title}`}
        >
          <IconSymbol
            name="doc.badge.plus"
            size={16}
            color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.dropBoxText,
              isDarkMode && styles.dropBoxTextDark,
            ]}
          >
            {emptyLabel}
          </Text>
        </TouchableOpacity>
      )}

      {errorText ? (
        <Text style={styles.errorText}>{errorText}</Text>
      ) : null}

      {statusHint}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconCircleDark: {
    backgroundColor: '#172554',
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 19,
  },
  titleDark: {
    color: '#F8FAFC',
  },
  badge: {
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexShrink: 0,
  },
  badgeDark: {
    backgroundColor: '#1E293B',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.4,
  },
  badgeTextDark: {
    color: '#CBD5E1',
  },
  description: {
    fontSize: 12.5,
    color: '#64748B',
    lineHeight: 18,
  },
  descriptionDark: {
    color: '#94A3B8',
  },
  dropBox: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#93C5FD',
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  dropBoxDark: {
    borderColor: '#334155',
    backgroundColor: '#1E293B',
  },
  disabledBox: {
    opacity: 0.55,
  },
  dropBoxText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  dropBoxTextDark: {
    color: '#BFDBFE',
  },
  uploadedChip: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  uploadedChipDark: {
    borderColor: '#1E3A8A',
    backgroundColor: '#172554',
  },
  uploadedInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadedName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  uploadedNameDark: {
    color: '#F8FAFC',
  },
  uploadedSize: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 1,
  },
  uploadedSizeDark: {
    color: '#94A3B8',
  },
  uploadedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replaceBtn: {
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  replaceBtnDark: {
    backgroundColor: '#1E3A8A',
  },
  replaceBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  replaceBtnTextDark: {
    color: '#FFFFFF',
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnDark: {
    backgroundColor: '#0F172A',
  },
  errorBorder: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
  },
});
