import React, { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { ErrorBoundary } from './ErrorBoundary';

export interface ScreenStateWrapperProps {
  children: ReactNode;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isRetrying?: boolean;
  loadingText?: string;
  loadingComponent?: ReactNode;
  errorTitle?: string;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Standardized loading, error/retry, and render-error-boundary wrapper for feature screens.
 */
export function ScreenStateWrapper({
  children,
  isLoading = false,
  error = null,
  onRetry,
  isRetrying = false,
  loadingText = 'Loading...',
  loadingComponent,
  errorTitle = 'Unable to load data',
  retryLabel = 'Retry',
  style,
}: ScreenStateWrapperProps) {
  const { isDarkMode } = useTheme();

  if (isLoading) {
    if (loadingComponent) {
      return <>{loadingComponent}</>;
    }
    return (
      <View style={[styles.centerBox, style]}>
        <ActivityIndicator size="small" color={isDarkMode ? '#38BDF8' : '#0F766E'} />
        <Text style={[styles.loadingText, isDarkMode && styles.darkSubText]}>
          {loadingText}
        </Text>
      </View>
    );
  }

  if (error) {
    const safeMessage = sanitizeErrorMessage(
      error,
      'We could not complete your request. Please try again.'
    );

    return (
      <View
        style={[
          styles.errorCard,
          isDarkMode ? styles.darkErrorCard : styles.lightErrorCard,
          style,
        ]}
        accessibilityRole="alert"
      >
        <View style={styles.errorHeader}>
          <IconSymbol name="exclamationmark.triangle.fill" size={18} color="#EF4444" />
          <Text style={[styles.errorTitle, isDarkMode && styles.darkTitleText]}>
            {errorTitle}
          </Text>
        </View>
        <Text style={[styles.errorMessage, isDarkMode && styles.darkSubText]}>
          {safeMessage}
        </Text>
        {onRetry ? (
          <TouchableOpacity
            style={[
              styles.retryButton,
              isDarkMode ? styles.darkRetryButton : styles.lightRetryButton,
              isRetrying && styles.disabledButton,
            ]}
            onPress={onRetry}
            disabled={isRetrying}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={retryLabel}
          >
            <Text style={styles.retryText}>
              {isRetrying ? 'Retrying...' : retryLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  return (
    <ErrorBoundary title={errorTitle} onReset={onRetry}>
      {children}
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  errorCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    margin: 16,
    gap: 8,
  },
  lightErrorCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  darkErrorCard: {
    backgroundColor: '#1C2541',
    borderColor: '#7F1D1D',
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B91C1C',
  },
  darkTitleText: {
    color: '#FCA5A5',
  },
  errorMessage: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569',
  },
  darkSubText: {
    color: '#94A3B8',
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  lightRetryButton: {
    backgroundColor: '#0F766E',
  },
  darkRetryButton: {
    backgroundColor: '#0284C7',
  },
  disabledButton: {
    opacity: 0.6,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default ScreenStateWrapper;
