import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Shield, ShieldCheck, User, Users } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';

export interface AuthGateModalProps {
  visible: boolean;
  title?: string;
  message?: string;
  onClose: () => void;
  onSignIn?: () => void;
  onRegister?: () => void;
}

export function AuthGateModal({
  visible,
  title = 'Sign In Required',
  message = 'This municipal e-service is only accessible to registered Civentral City citizens. Please sign in to continue.',
  onClose,
  onSignIn,
  onRegister,
}: AuthGateModalProps) {
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const handleSignIn = () => {
    onClose();
    if (onSignIn) {
      onSignIn();
    } else {
      router.push('/(auth)/login' as any);
    }
  };

  const handleRegister = () => {
    onClose();
    if (onRegister) {
      onRegister();
    } else {
      router.push('/(auth)/register' as any);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.authGateOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
        <View
          style={[
            styles.authGateCard,
            isDarkMode && {
              backgroundColor: isNeutralDark ? palette.surface : '#1C2541',
              borderColor: isNeutralDark ? palette.border : '#3A506B',
              borderWidth: 1,
            },
          ]}
        >
          {/* Icon Ring */}
          <View
            style={[
              styles.authGateIconRing,
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.accentSurface : '#0F2942',
                borderColor: isNeutralDark ? palette.accentBorder : '#1E3A8A',
              },
            ]}
          >
            <ShieldCheck
              size={34}
              color={isDarkMode ? (isNeutralDark ? palette.accent : '#38BDF8') : '#165B7E'}
            />
          </View>

          {/* Title & Subtitle */}
          <Text style={[styles.authGateTitle, isDarkMode && { color: palette.text }]}>
            {title}
          </Text>
          <Text style={[styles.authGateSub, isDarkMode && { color: palette.textSecondary }]}>
            {message}
          </Text>

          {/* Divider with city branding */}
          <View style={styles.authGateBrandRow}>
            <View
              style={[
                styles.authGateBrandLine,
                isDarkMode && { backgroundColor: isNeutralDark ? palette.divider : '#3A506B' },
              ]}
            />
            <Text
              style={[
                styles.authGateBrandText,
                isDarkMode && { color: palette.textMuted },
              ]}
            >
              CIVENTRAL CITY GOVERNMENT
            </Text>
            <View
              style={[
                styles.authGateBrandLine,
                isDarkMode && { backgroundColor: isNeutralDark ? palette.divider : '#3A506B' },
              ]}
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.authGateActions}>
            <TouchableOpacity
              style={[
                styles.authGateLoginBtn,
                isNeutralDark && { backgroundColor: palette.accentFill },
              ]}
              onPress={handleSignIn}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Sign in to your account"
            >
              <User size={16} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
              <Text style={[styles.authGateLoginText, isNeutralDark && { color: palette.accentText }]}>
                Sign In to My Account
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.authGateRegisterBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.surfaceElevated : '#172554',
                  borderColor: isNeutralDark ? palette.accentBorder : '#1E3A8A',
                },
              ]}
              onPress={handleRegister}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Create a citizen account"
            >
              <Users
                size={16}
                color={isDarkMode ? palette.accent : '#1E3A8A'}
              />
              <Text
                style={[
                  styles.authGateRegisterText,
                  isDarkMode && { color: palette.accent },
                ]}
              >
                Create a Citizen Account
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.authGateCancelBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.surfaceElevated : '#334155',
                  borderColor: isNeutralDark ? palette.border : '#475569',
                },
              ]}
              onPress={onClose}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Continue browsing as guest"
            >
              <Text
                style={[
                  styles.authGateCancelText,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Continue Browsing as Guest
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer Security Badge */}
          <View style={styles.authGateFooter}>
            <Shield size={11} color="#94A3B8" />
            <Text
              style={[
                styles.authGateFooterText,
                isDarkMode && { color: '#94A3B8' },
              ]}
            >
              {'  '}Protected by Civentral City E-Governance Portal
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  authGateOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 20, 40, 0.65)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  authGateCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
    alignItems: 'center',
  },
  authGateIconRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  authGateTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  authGateSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  authGateBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
    gap: 8,
  },
  authGateBrandLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  authGateBrandText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1,
  },
  authGateActions: {
    width: '100%',
    gap: 10,
    marginBottom: 20,
  },
  authGateLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 14,
    paddingVertical: 15,
    gap: 8,
  },
  authGateLoginText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  authGateRegisterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
  },
  authGateRegisterText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  authGateCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  authGateCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'underline',
  },
  authGateFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authGateFooterText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
