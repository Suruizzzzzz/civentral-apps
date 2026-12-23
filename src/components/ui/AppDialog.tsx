import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import { usePressLock } from '@/src/hooks/usePressLock';

export type AppDialogTone = 'info' | 'warning' | 'danger' | 'success';

export interface AppDialogAction {
  label: string;
  onPress?: () => void | Promise<void>;
  variant?: 'primary' | 'secondary' | 'danger';
}

export interface AppDialogProps {
  visible: boolean;
  title: string;
  message: string;
  tone?: AppDialogTone;
  icon?: React.ComponentProps<typeof IconSymbol>['name'];
  centered?: boolean;
  metaChip?: string;
  primaryAction?: AppDialogAction;
  secondaryAction?: AppDialogAction;
  onDismiss?: () => void;
  dismissable?: boolean;
}

export interface AppDialogConfig {
  title: string;
  message: string;
  tone?: AppDialogTone;
  icon?: React.ComponentProps<typeof IconSymbol>['name'];
  centered?: boolean;
  metaChip?: string;
  primaryAction?: AppDialogAction;
  secondaryAction?: AppDialogAction;
  dismissable?: boolean;
}

const DEFAULT_TONE_ICON: Record<AppDialogTone, React.ComponentProps<typeof IconSymbol>['name']> = {
  info: 'info.circle.fill',
  warning: 'exclamationmark.triangle.fill',
  danger: 'exclamationmark.circle.fill',
  success: 'checkmark.circle.fill',
};

export function AppDialog({
  visible,
  title,
  message,
  tone = 'info',
  icon,
  centered = true,
  metaChip,
  primaryAction,
  secondaryAction,
  onDismiss,
  dismissable = true,
}: AppDialogProps) {
  const { isDarkMode } = useTheme();
  const { runWithLock } = usePressLock(450);

  if (!visible) return null;

  const tonePalette = (() => {
    switch (tone) {
      case 'danger':
        return {
          bg: isDarkMode ? 'rgba(220, 38, 38, 0.18)' : '#FEE2E2',
          fg: isDarkMode ? '#FCA5A5' : '#DC2626',
          ring: isDarkMode ? 'rgba(220, 38, 38, 0.35)' : '#FECACA',
        };
      case 'warning':
        return {
          bg: isDarkMode ? 'rgba(217, 119, 6, 0.18)' : '#FEF3C7',
          fg: isDarkMode ? '#FCD34D' : '#B45309',
          ring: isDarkMode ? 'rgba(217, 119, 6, 0.35)' : '#FDE68A',
        };
      case 'success':
        return {
          bg: isDarkMode ? 'rgba(5, 150, 105, 0.18)' : '#ECFDF5',
          fg: isDarkMode ? '#34D399' : '#059669',
          ring: isDarkMode ? 'rgba(16, 185, 129, 0.35)' : '#D1FAE5',
        };
      case 'info':
      default:
        return {
          bg: isDarkMode ? '#172554' : '#EFF6FF',
          fg: isDarkMode ? '#BFDBFE' : '#1E3A8A',
          ring: isDarkMode ? 'rgba(30, 58, 138, 0.45)' : '#DBEAFE',
        };
    }
  })();

  const resolvedIcon = icon ?? DEFAULT_TONE_ICON[tone];
  const resolvedPrimary: AppDialogAction = primaryAction ?? { label: 'Got it' };

  const handleAction = (action?: AppDialogAction) => {
    runWithLock(() => {
      onDismiss?.();
      return action?.onPress?.();
    });
  };

  const primaryBg =
    resolvedPrimary.variant === 'danger'
      ? '#DC2626'
      : '#1E3A8A';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (dismissable) onDismiss?.();
      }}
    >
      <View style={[styles.overlay, centered && styles.overlayCentered]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (dismissable) onDismiss?.();
          }}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            centered && styles.cardCentered,
            {
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              borderColor: isDarkMode ? '#1E293B' : '#E2E8F0',
            },
          ]}
        >
          <View
            style={[
              styles.iconBadge,
              centered && styles.iconBadgeCentered,
              {
                backgroundColor: tonePalette.bg,
                borderColor: centered ? (tonePalette as any).ring || 'transparent' : 'transparent',
                borderWidth: centered && (tonePalette as any).ring ? 3 : 0,
              },
            ]}
          >
            <IconSymbol name={resolvedIcon} size={centered ? 28 : 20} color={tonePalette.fg} />
          </View>

          <Text
            style={[
              styles.title,
              centered && styles.titleCentered,
              { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
            ]}
          >
            {title}
          </Text>

          <Text
            style={[
              styles.message,
              centered && styles.messageCentered,
              { color: isDarkMode ? '#94A3B8' : '#475569' },
              centered && metaChip ? { marginBottom: 14 } : null,
            ]}
          >
            {message}
          </Text>

          {metaChip ? (
            <View
              style={[
                styles.metaChip,
                {
                  backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC',
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                },
                centered && { alignSelf: 'center' },
              ]}
            >
              <Text
                style={[styles.metaChipText, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {metaChip}
              </Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            {secondaryAction ? (
              <TouchableOpacity
                style={[
                  styles.button,
                  centered && styles.buttonCentered,
                  styles.secondaryButton,
                  {
                    backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                    borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => handleAction(secondaryAction)}
              >
                <Text
                  style={[
                    styles.secondaryButtonText,
                    { color: isDarkMode ? '#E2E8F0' : '#334155' },
                  ]}
                  numberOfLines={1}
                >
                  {secondaryAction.label}
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[
                styles.button,
                centered && styles.buttonCentered,
                styles.primaryButton,
                { backgroundColor: primaryBg },
                !secondaryAction && styles.fullWidthButton,
              ]}
              activeOpacity={0.85}
              onPress={() => handleAction(resolvedPrimary)}
            >
              <Text style={styles.primaryButtonText} numberOfLines={1}>
                {resolvedPrimary.label}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function useAppDialog() {
  const [config, setConfig] = useState<AppDialogConfig | null>(null);

  const showDialog = useCallback((next: AppDialogConfig) => {
    setConfig(next);
  }, []);

  const hideDialog = useCallback(() => {
    setConfig(null);
  }, []);

  const dialogProps: AppDialogProps = {
    visible: config !== null,
    title: config?.title ?? '',
    message: config?.message ?? '',
    tone: config?.tone,
    icon: config?.icon,
    centered: config?.centered,
    metaChip: config?.metaChip,
    primaryAction: config?.primaryAction,
    secondaryAction: config?.secondaryAction,
    dismissable: config?.dismissable ?? true,
    onDismiss: hideDialog,
  };

  return {
    showDialog,
    hideDialog,
    dialogProps,
  };
}

type GlobalDialogListener = (next: AppDialogConfig | null) => void;
const globalDialogListeners = new Set<GlobalDialogListener>();

export function showAppDialog(config: AppDialogConfig): void {
  globalDialogListeners.forEach((listener) => {
    try {
      listener(config);
    } catch {
      // Ignore listener errors
    }
  });
}

export function AppDialogHost() {
  const { showDialog, hideDialog, dialogProps } = useAppDialog();

  useEffect(() => {
    const listener: GlobalDialogListener = (next) => {
      if (next) showDialog(next);
      else hideDialog();
    };
    globalDialogListeners.add(listener);
    return () => {
      globalDialogListeners.delete(listener);
    };
  }, [hideDialog, showDialog]);

  return <AppDialog {...dialogProps} />;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  overlayCentered: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  cardCentered: {
    borderRadius: 24,
    padding: 24,
    shadowOpacity: 0,
    elevation: 0,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconBadgeCentered: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    marginBottom: 6,
  },
  titleCentered: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 20,
  },
  messageCentered: {
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  metaChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 20,
    maxWidth: '100%',
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  button: {
    height: 44,
    borderRadius: 10,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCentered: {
    height: 48,
    borderRadius: 12,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
  },
  primaryButton: {
    flex: 1,
  },
  fullWidthButton: {
    flex: 1,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
