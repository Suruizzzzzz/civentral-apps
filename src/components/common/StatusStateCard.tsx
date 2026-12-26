import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { IconSymbol, type IconSymbolName } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import {
  isAppHttpError,
  resolveErrorCatalogEntry,
  type ErrorCatalogKey,
} from '@/src/utils/errorCatalog';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';

export type StatusStateVariant =
  | 'loading'
  | 'empty'
  | 'error'
  | 'offline'
  | 401
  | 403
  | 404
  | 422
  | 429
  | 500
  | 503;

export interface StatusStateCardProps {
  state?: StatusStateVariant;
  error?: unknown;
  title?: string;
  message?: string;
  icon?: IconSymbolName;
  actionLabel?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function StatusStateCard({
  state,
  error,
  title,
  message,
  icon,
  actionLabel,
  onRetry,
  isRetrying = false,
  compact = false,
  style,
}: StatusStateCardProps) {
  const { isDarkMode } = useTheme();

  const resolvedState: StatusStateVariant = (() => {
    if (state) return state;
    if (isAppHttpError(error) && error.code in { 401: 1, 403: 1, 404: 1, 422: 1, 429: 1, 500: 1, 503: 1 }) {
      return error.code as StatusStateVariant;
    }
    const status = (error as any)?.status;
    if (typeof status === 'number' && status in { 401: 1, 403: 1, 404: 1, 422: 1, 429: 1, 500: 1, 503: 1 }) {
      return status as StatusStateVariant;
    }
    return 'error';
  })();

  const cardSurface = isDarkMode
    ? { backgroundColor: '#1E293B', borderColor: '#334155' }
    : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' };
  const titleColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const bodyColor = isDarkMode ? '#94A3B8' : '#475569';
  const iconBg = isDarkMode ? '#334155' : '#F1F5F9';

  if (resolvedState === 'loading') {
    return (
      <View
        style={[styles.card, compact && styles.cardCompact, cardSurface, style]}
        accessibilityRole="progressbar"
      >
        <ActivityIndicator
          size={compact ? 'small' : 'large'}
          color={isDarkMode ? '#93C5FD' : '#1E3A8A'}
        />
        <Text style={[styles.title, compact && styles.titleCompact, { color: titleColor }]}>
          {title || 'Loading...'}
        </Text>
        {message ? (
          <Text style={[styles.message, { color: bodyColor }]}>{message}</Text>
        ) : null}
      </View>
    );
  }

  if (resolvedState === 'empty') {
    return (
      <View style={[styles.card, compact && styles.cardCompact, cardSurface, style]}>
        <View style={[styles.iconCircle, compact && styles.iconCircleCompact, { backgroundColor: iconBg }]}>
          <IconSymbol
            name={icon || 'tray'}
            size={compact ? 18 : 22}
            color={isDarkMode ? '#94A3B8' : '#64748B'}
          />
        </View>
        <Text style={[styles.title, compact && styles.titleCompact, { color: titleColor }]}>
          {title || 'Nothing Here Yet'}
        </Text>
        <Text style={[styles.message, { color: bodyColor }]}>
          {message || 'No records are available right now.'}
        </Text>
        {onRetry ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isDarkMode ? '#1D4ED8' : '#1E3A8A' },
              isRetrying && styles.actionBtnDisabled,
            ]}
            onPress={onRetry}
            disabled={isRetrying}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.actionText}>{isRetrying ? 'Refreshing...' : (actionLabel || 'Refresh')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  const catalogKey: ErrorCatalogKey =
    resolvedState === 'offline'
      ? 'OFFLINE'
      : resolvedState === 'error'
        ? (isAppHttpError(error) ? (error.code as ErrorCatalogKey) : 500)
        : (resolvedState as ErrorCatalogKey);

  const entry = resolveErrorCatalogEntry(catalogKey);
  const rawErrMsg =
    typeof error === 'string'
      ? error
      : (error as any)?.message;

  const resolvedTitle = title || (isAppHttpError(error) ? error.title : entry.title);
  const resolvedMessage = message
    ? sanitizeErrorMessage(message, entry.message)
    : sanitizeErrorMessage(rawErrMsg, entry.message);
  const resolvedIcon = icon || entry.icon;
  const resolvedActionLabel = actionLabel || entry.actionLabel;
  const isWarningTone = catalogKey === 'OFFLINE' || catalogKey === 429 || catalogKey === 503;

  return (
    <View
      style={[styles.card, compact && styles.cardCompact, cardSurface, style]}
      accessibilityRole="alert"
    >
      <View
        style={[
          styles.iconCircle,
          compact && styles.iconCircleCompact,
          {
            backgroundColor: isWarningTone
              ? (isDarkMode ? '#451A03' : '#FEF3C7')
              : (isDarkMode ? '#3B1D28' : '#FEE2E2'),
          },
        ]}
      >
        <IconSymbol
          name={resolvedIcon}
          size={compact ? 18 : 22}
          color={isWarningTone ? (isDarkMode ? '#FBBF24' : '#D97706') : (isDarkMode ? '#F87171' : '#DC2626')}
        />
      </View>
      <Text style={[styles.title, compact && styles.titleCompact, { color: titleColor }]}>
        {resolvedTitle}
      </Text>
      <Text style={[styles.message, { color: bodyColor }]}>{resolvedMessage}</Text>
      {onRetry ? (
        <TouchableOpacity
          style={[
            styles.actionBtn,
            { backgroundColor: isDarkMode ? '#1D4ED8' : '#1E3A8A' },
            isRetrying && styles.actionBtnDisabled,
          ]}
          onPress={onRetry}
          disabled={isRetrying}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={resolvedActionLabel}
        >
          <Text style={styles.actionText}>
            {isRetrying ? 'Retrying...' : resolvedActionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  cardCompact: {
    padding: 16,
    borderRadius: 12,
    gap: 6,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconCircleCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 14,
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 4,
  },
  actionBtn: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default StatusStateCard;
