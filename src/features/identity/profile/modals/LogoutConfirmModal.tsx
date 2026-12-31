import React from "react";
import {
  ActivityIndicator,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LogOut, Shield } from "lucide-react-native";
import { DialogCard } from "@/src/components/ui/DialogCard";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

export interface LogoutConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoggingOut: boolean;
  userProfile: {
    initials?: string;
    fullName?: string;
    citizenId?: string;
    [key: string]: any;
  };
  isDarkMode: boolean;
}

export function LogoutConfirmModal({
  visible,
  onClose,
  onConfirm,
  isLoggingOut,
  userProfile,
  isDarkMode,
}: LogoutConfirmModalProps) {
  const { isNeutralDark, palette } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.logoutOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
        <DialogCard
          style={[
            styles.logoutCard,
            isDarkMode && {
              backgroundColor: isNeutralDark ? palette.surface : "#1C2541",
              borderColor: isNeutralDark ? palette.border : "#3A506B",
              borderWidth: 1,
            },
          ]}
        >
          {/* Warning Icon Ring */}
          <View
            style={[
              styles.logoutIconRing,
              isDarkMode && { backgroundColor: "#451A03" },
            ]}
          >
            <LogOut
              size={32}
              color="#EF4444"
            />
          </View>

          {/* Header Text */}
          <Text
            style={[styles.logoutTitle, isDarkMode && { color: "#F8FAFC" }]}
          >
            Sign Out of Civentral?
          </Text>
          <Text
            style={[
              styles.logoutSubtitle,
              isDarkMode && { color: "#CBD5E1" },
            ]}
          >
            You are about to leave your secure citizen session. You will need
            to sign in again to access your government services.
          </Text>

          {/* Citizen Info Preview Strip */}
          <View
            style={[
              styles.logoutCitizenStrip,
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.surfaceElevated : "#0B132B",
                borderColor: isNeutralDark ? palette.border : "#3A506B",
              },
            ]}
          >
            <View style={[styles.logoutCitizenAvatar, isNeutralDark && { backgroundColor: palette.accentFill }]}>
              <Text style={[styles.logoutCitizenAvatarText, isNeutralDark && { color: palette.accentText }]}>
                {userProfile.initials || "CR"}
              </Text>
            </View>
            <View style={styles.logoutCitizenInfo}>
              <Text
                style={[
                  styles.logoutCitizenName,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                {userProfile.fullName || "Citizen Resident"}
              </Text>
              <Text
                style={[
                  styles.logoutCitizenId,
                  isDarkMode && { color: "#94A3B8" },
                ]}
              >
                {userProfile.citizenId || "CIVENTRAL CITY RESIDENT"}
              </Text>
            </View>
            <View style={styles.logoutActiveBadge}>
              <View style={styles.logoutActiveDot} />
              <Text style={styles.logoutActiveLabel}>ACTIVE</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.logoutActionsCol}>
            <TouchableOpacity
              style={[
                styles.logoutConfirmBtn,
                isLoggingOut && { opacity: 0.8 },
              ]}
              onPress={onConfirm}
              disabled={isLoggingOut}
              activeOpacity={0.88}
            >
              {isLoggingOut ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <LogOut
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.logoutConfirmText}>
                    Yes, Sign Me Out
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.logoutCancelBtn,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.surfaceElevated : "#334155",
                  borderColor: isNeutralDark ? palette.border : "#475569",
                },
              ]}
              onPress={onClose}
              disabled={isLoggingOut}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.logoutCancelText,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                Keep Me Signed In
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer Security Notice */}
          <View style={styles.logoutFooterNote}>
            <Shield size={12} color="#94A3B8" />
            <Text
              style={[
                styles.logoutFooterText,
                isDarkMode && { color: "#94A3B8" },
              ]}
            >
              {" "}
              Secured by Civentral City E-Governance Portal
            </Text>
          </View>
        </DialogCard>
      </View>
    </Modal>
  );
}
