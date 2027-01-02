import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FilePlus, FileText, X } from 'lucide-react-native';
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import { useTheme } from '@/src/context/ThemeContext';

export interface FileUploadFieldFile {
  name?: string;
  fileName?: string;
  file_name?: string;
  size?: number;
  file_size?: number;
  mimeType?: string;
  mime_type?: string;
  type?: string;
  uri?: string;
  previewUri?: string;
  preview_uri?: string;
  documentCode?: string;
  document_code?: string;
}

export interface FileUploadFieldProps {
  title: string;
  description?: string | null;
  required?: boolean;
  file?: FileUploadFieldFile | null;
  documentCode?: string | null;
  emptyLabel?: string;
  errorText?: string | null;
  statusHint?: React.ReactNode;
  disabled?: boolean;
  variant?: 'plain' | 'card';
  flatCard?: boolean;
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

type FileCategory = 'pdf' | 'image' | 'spreadsheet' | 'document' | 'video' | 'default';

function resolveFileCategory(
  file?: FileUploadFieldFile | null,
  fallbackDocCode?: string | null
): FileCategory {
  if (!file) return 'default';

  const mime = (file.mimeType || file.mime_type || file.type || '').toLowerCase().trim();
  if (mime && mime !== 'application/octet-stream') {
    if (mime === 'application/pdf' || mime.includes('/pdf') || mime === 'pdf') {
      return 'pdf';
    }
    if (mime.startsWith('image/')) {
      return 'image';
    }
    if (
      mime === 'text/csv' ||
      mime.includes('spreadsheet') ||
      mime.includes('excel') ||
      mime.includes('csv')
    ) {
      return 'spreadsheet';
    }
    if (
      mime === 'text/plain' ||
      mime.includes('wordprocessingml') ||
      mime.includes('msword') ||
      mime.startsWith('text/')
    ) {
      return 'document';
    }
    if (mime.startsWith('video/')) {
      return 'video';
    }
  }

  const lowerName = (file.name || file.fileName || file.file_name || '').toLowerCase().trim();
  const extMatch = /\.([a-z0-9]+)$/i.exec(lowerName);
  const ext = extMatch ? extMatch[1] : '';

  if (ext === 'pdf') return 'pdf';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif'].includes(ext)) return 'image';
  if (['csv', 'xls', 'xlsx'].includes(ext)) return 'spreadsheet';
  if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) return 'document';
  if (['mp4', 'mov', 'webm', 'avi', 'mkv'].includes(ext)) return 'video';

  const docCode = (file.documentCode || file.document_code || fallbackDocCode || '').toUpperCase().trim();
  if (docCode) {
    if (docCode.includes('ID_PHOTO') || docCode.includes('1X1') || docCode.includes('PHOTO') || docCode.includes('SELFIE')) {
      return 'image';
    }
    if (docCode.includes('VIDEO')) {
      return 'video';
    }
    return 'document';
  }

  return 'default';
}

function isRenderableImageUri(uri: string): boolean {
  if (!uri) return false;
  return (
    uri.startsWith('file://') ||
    uri.startsWith('content://') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:image/') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library://') ||
    uri.startsWith('/')
  );
}

function getFileVisualConfig(
  file: FileUploadFieldFile | null | undefined,
  isDarkMode: boolean,
  fallbackDocCode?: string | null
): {
  category: FileCategory;
  iconName: AppIconName;
  bgColor: string;
  iconColor: string;
} {
  const category = resolveFileCategory(file, fallbackDocCode);

  switch (category) {
    case 'pdf':
      return {
        category,
        iconName: 'file-text',
        bgColor: isDarkMode ? '#172554' : '#EFF6FF',
        iconColor: isDarkMode ? '#93C5FD' : '#1E3A8A',
      };
    case 'image':
      return {
        category,
        iconName: 'image',
        bgColor: isDarkMode ? '#083344' : '#F0FDFA',
        iconColor: isDarkMode ? '#67E8F9' : '#176B87',
      };
    case 'spreadsheet':
      return {
        category,
        iconName: 'file-spreadsheet',
        bgColor: isDarkMode ? '#1E293B' : '#F1F5F9',
        iconColor: isDarkMode ? '#CBD5E1' : '#475569',
      };
    case 'document':
      return {
        category,
        iconName: 'file-text',
        bgColor: isDarkMode ? '#1E293B' : '#F1F5F9',
        iconColor: isDarkMode ? '#CBD5E1' : '#475569',
      };
    case 'video':
      return {
        category,
        iconName: 'file-video',
        bgColor: isDarkMode ? '#1E293B' : '#F1F5F9',
        iconColor: isDarkMode ? '#CBD5E1' : '#475569',
      };
    default:
      return {
        category,
        iconName: 'file',
        bgColor: isDarkMode ? '#1E293B' : '#F1F5F9',
        iconColor: isDarkMode ? '#CBD5E1' : '#475569',
      };
  }
}

export function FileUploadField({
  title,
  description,
  required = true,
  file,
  documentCode,
  emptyLabel = 'Choose PDF, PNG, or JPG · Max 5 MB',
  errorText,
  statusHint,
  disabled = false,
  variant = 'plain',
  flatCard = false,
  onPress,
  onRemove,
}: FileUploadFieldProps) {
  const { isDarkMode } = useTheme();
  const displayName = file?.name || file?.fileName || file?.file_name || 'Attached File';
  const sizeLabel = formatFileSize(file?.size ?? file?.file_size);
  const previewUri = (file?.previewUri || file?.preview_uri || file?.uri || '').trim();
  const fileVisual = getFileVisualConfig(file, isDarkMode, documentCode);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const showImageThumbnail =
    fileVisual.category === 'image' && isRenderableImageUri(previewUri) && failedUri !== previewUri;

  return (
    <View
      style={[
        styles.wrapper,
        variant === 'card' && [
          styles.cardContainer,
          isDarkMode && styles.cardContainerDark,
          flatCard && styles.cardContainerFlat,
        ],
      ]}
    >
      {/* Uniform Header Row */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconBox,
            isDarkMode && styles.iconBoxDark,
          ]}
        >
          <FileText
            size={15}
            color={isDarkMode ? '#93C5FD' : '#1E3A8A'}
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

      {/* Scannable Helper Subtitle */}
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

      {/* Compact Inset File Row OR Dashed Empty Picker */}
      {file ? (
        <View
          style={[
            styles.uploadedInsetRow,
            isDarkMode && styles.uploadedInsetRowDark,
            Boolean(errorText) && styles.errorBorder,
          ]}
        >
          <View style={styles.uploadedInfo}>
            {showImageThumbnail ? (
              <Image
                source={{ uri: previewUri }}
                style={[styles.thumbnailPreview, isDarkMode && styles.thumbnailPreviewDark]}
                resizeMode="cover"
                onError={() => setFailedUri(previewUri)}
              />
            ) : (
              <View
                style={[
                  styles.fileTypeIconWrap,
                  { backgroundColor: fileVisual.bgColor },
                ]}
              >
                <AppIcon
                  name={fileVisual.iconName}
                  size={15}
                  color={fileVisual.iconColor}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[
                  styles.uploadedName,
                  isDarkMode && styles.uploadedNameDark,
                ]}
              >
                {displayName}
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
                <X
                  size={13}
                  color={isDarkMode ? '#CBD5E1' : '#64748B'}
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
          <FilePlus
            size={16}
            color={isDarkMode ? '#93C5FD' : '#1E3A8A'}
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
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContainerDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    shadowOpacity: 0.2,
  },
  cardContainerFlat: {
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconBoxDark: {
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
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexShrink: 0,
  },
  badgeDark: {
    backgroundColor: '#334155',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  badgeTextDark: {
    color: '#CBD5E1',
  },
  description: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  descriptionDark: {
    color: '#94A3B8',
  },
  dropBox: {
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  dropBoxDark: {
    borderColor: '#475569',
    backgroundColor: '#0F172A',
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
    color: '#93C5FD',
  },
  uploadedInsetRow: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  uploadedInsetRowDark: {
    borderColor: '#334155',
    backgroundColor: '#0F172A',
  },
  uploadedInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fileTypeIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbnailPreview: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
    flexShrink: 0,
  },
  thumbnailPreviewDark: {
    borderColor: '#334155',
    backgroundColor: '#1E293B',
  },
  uploadedName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  uploadedNameDark: {
    color: '#F8FAFC',
  },
  uploadedSize: {
    fontSize: 11.5,
    color: '#64748B',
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
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#1E3A8A',
    borderRadius: 6,
    paddingHorizontal: 11,
  },
  replaceBtnDark: {
    backgroundColor: 'transparent',
    borderColor: '#60A5FA',
  },
  replaceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A8A',
    lineHeight: 15,
  },
  replaceBtnTextDark: {
    color: '#93C5FD',
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnDark: {
    borderColor: '#334155',
    backgroundColor: '#1E293B',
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
