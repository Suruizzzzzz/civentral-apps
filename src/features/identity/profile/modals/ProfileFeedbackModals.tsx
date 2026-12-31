import React from "react";
import { ActivityIndicator, Modal, Text, View } from "react-native";
import { BadgeCheck } from "lucide-react-native";
import { DialogCard } from "@/src/components/ui/DialogCard";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

export function SuccessToastModal({
  visible,
  title,
  message,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
}) {
  const { isNeutralDark } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.successToastOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
        <DialogCard style={styles.successToastCard}>
          <View style={styles.successToastCheckCircle}>
            <BadgeCheck
              size={38}
              color="#FFFFFF"
            />
          </View>
          <Text style={styles.successToastTitle}>{title}</Text>
          <Text style={styles.successToastSub}>{message}</Text>
        </DialogCard>
      </View>
    </Modal>
  );
}

export function LogoutLoadingModal({
  visible,
  isDarkMode,
}: {
  visible: boolean;
  isDarkMode: boolean;
}) {
  const { isNeutralDark, palette } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={[styles.logoutLoadingOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
        <DialogCard
          style={[
            styles.logoutLoadingCard,
            isDarkMode && {
              backgroundColor: isNeutralDark ? palette.surface : "#1C2541",
              borderColor: isNeutralDark ? palette.border : "#3A506B",
              borderWidth: 1,
            },
          ]}
        >
          <ActivityIndicator size="large" color={isNeutralDark ? palette.accent : "#176B87"} />
          <Text
            style={[
              styles.logoutLoadingText,
              isDarkMode && { color: palette.text },
            ]}
          >
            Signing out safely...
          </Text>
          <Text
            style={[
              styles.logoutLoadingSub,
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            Clearing your active session
          </Text>
        </DialogCard>
      </View>
    </Modal>
  );
}
