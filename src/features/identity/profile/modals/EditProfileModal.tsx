import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { DialogCard } from "@/src/components/ui/DialogCard";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

export interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  initialPhone: string;
  initialEmail: string;
  initialAddress: string;
  onSave: (data: { phone: string; email: string; address: string }) => Promise<void> | void;
  isSaving: boolean;
  isDarkMode: boolean;
}

export function EditProfileModal({
  visible,
  onClose,
  initialPhone,
  initialEmail,
  initialAddress,
  onSave,
  isSaving,
  isDarkMode,
}: EditProfileModalProps) {
  const { isNeutralDark, palette } = useTheme();
  const [editPhone, setEditPhone] = useState(initialPhone);
  const [editEmail, setEditEmail] = useState(initialEmail);
  const [editAddress, setEditAddress] = useState(initialAddress);

  const syncKey = `${visible}:${initialPhone}:${initialEmail}:${initialAddress}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (visible) {
      setEditPhone(initialPhone);
      setEditEmail(initialEmail);
      setEditAddress(initialAddress);
    }
  }

  const handleSave = () => {
    onSave({
      phone: editPhone,
      email: editEmail,
      address: editAddress,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
        <DialogCard
          style={[
            styles.editModalContainer,
            isDarkMode && {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: 1,
            },
          ]}
        >
          <Text
            style={[
              styles.modalHeaderTitle,
              isDarkMode && { color: palette.text },
            ]}
          >
            Update Contact Details
          </Text>
          <Text
            style={[
              styles.modalHeaderSub,
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            Ensure your email, mobile number, and address are up to date.
          </Text>

          <Text
            style={[styles.inputLabel, isDarkMode && { color: palette.textSecondary }]}
          >
            Mobile Number
          </Text>
          <TextInput
            style={[
              styles.modalInput,
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.bg : "#0F172A",
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="e.g. +63 917 123 4567"
            placeholderTextColor={isDarkMode ? (isNeutralDark ? palette.textMuted : "#64748B") : "#94A3B8"}
            value={editPhone}
            onChangeText={setEditPhone}
            keyboardType="phone-pad"
          />

          <Text
            style={[
              styles.inputLabel,
              { marginTop: 12 },
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            Email Address
          </Text>
          <TextInput
            style={[
              styles.modalInput,
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.bg : "#0F172A",
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="Enter email"
            placeholderTextColor={isDarkMode ? (isNeutralDark ? palette.textMuted : "#64748B") : "#94A3B8"}
            value={editEmail}
            onChangeText={setEditEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text
            style={[
              styles.inputLabel,
              { marginTop: 12 },
              isDarkMode && { color: palette.textSecondary },
            ]}
          >
            Registered Address
          </Text>
          <TextInput
            style={[
              styles.modalInput,
              { height: 60 },
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.bg : "#0F172A",
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="Enter complete residential address"
            placeholderTextColor={isDarkMode ? (isNeutralDark ? palette.textMuted : "#64748B") : "#94A3B8"}
            value={editAddress}
            onChangeText={setEditAddress}
            multiline
          />

          <View style={styles.modalActionsRow}>
            <TouchableOpacity
              style={[
                styles.modalCancelBtn,
                isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceElevated : "#334155", borderColor: palette.border },
              ]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.modalCancelText,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalSaveBtn}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.85}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.modalSaveText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </DialogCard>
      </View>
    </Modal>
  );
}
