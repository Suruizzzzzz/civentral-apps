import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TriangleAlert, X } from "lucide-react-native";
import { ProfileService } from "@/src/services/profile-service";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

export interface PrivacyErasureModalProps {
  visible: boolean;
  onClose: () => void;
  onErasureSuccess: (erasureReference?: string) => Promise<void> | void;
  isDarkMode: boolean;
  isGuestMode?: boolean;
}

export function PrivacyErasureModal({
  visible,
  onClose,
  onErasureSuccess,
  isDarkMode,
  isGuestMode = false,
}: PrivacyErasureModalProps) {
  const { isNeutralDark, palette } = useTheme();
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setConfirmed(false);
      setIsSubmitting(false);
      setErrorMsg(null);
    }
  }

  const handleConfirmErasure = async () => {
    if (isGuestMode || !confirmed || isSubmitting) return;

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await ProfileService.requestDataErasure(
        "Citizen RA 10173 erasure request from Mobile Settings",
      );
      if (res.status !== "success") {
        setErrorMsg(
          res.message || "Unable to complete data erasure request. Please try again.",
        );
        return;
      }

      await onErasureSuccess(res.data?.erasure_reference);
    } catch (error: any) {
      setErrorMsg(
        error?.message || "Network error submitting RA 10173 data erasure request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
        <View
          style={[
            styles.changePasswordModalContainer,
            { maxHeight: "90%" },
            isDarkMode && {
              backgroundColor: isNeutralDark ? palette.surface : "#1C2541",
              borderColor: isNeutralDark ? palette.border : "#3A506B",
              borderWidth: 1,
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.changePasswordScrollContent}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: isDarkMode ? "#450A0A" : "#FEE2E2",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <TriangleAlert
                    size={18}
                    color="#DC2626"
                  />
                </View>
                <Text
                  style={[
                    styles.modalHeaderTitle,
                    { marginBottom: 0 },
                    isDarkMode && { color: "#F8FAFC" },
                  ]}
                >
                  Data Deletion (RA 10173)
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={isSubmitting}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={18} color={isDarkMode ? "#94A3B8" : "#64748B"} />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.modalHeaderSub,
                isDarkMode && { color: "#CBD5E1" },
              ]}
            >
              Under the Data Privacy Act of 2012 (RA 10173), you may request permanent anonymization of your Civentral City education and scholarship personal data.
            </Text>

            <View
              style={[
                styles.card,
                {
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#FEF2F2",
                  borderColor: isDarkMode ? "#7F1D1D" : "#FECACA",
                  marginTop: 10,
                  padding: 14,
                  gap: 6,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: isDarkMode ? "#FCA5A5" : "#991B1B",
                }}
              >
                What Happens Next
              </Text>
              <Text style={{ fontSize: 12, color: isDarkMode ? "#CBD5E1" : "#7F1D1D", lineHeight: 18 }}>
                • Personal snapshots (ID numbers, residential addresses, interview notes) and uploaded application/renewal files are permanently anonymized and purged.{"\n"}
                • Anonymized grant ledger references remain strictly for statutory COA public-fund audit compliance.{"\n"}
                • Active scholarship applications, renewals, or pending/undisbursed grant releases must be completed or withdrawn first.
              </Text>
            </View>

            <View
              style={[
                styles.settingRow,
                {
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#F8FAFC",
                  padding: 12,
                  borderRadius: 12,
                  marginVertical: 12,
                },
              ]}
            >
              <View style={styles.settingTextStack}>
                <Text
                  style={[
                    styles.settingLabel,
                    { fontSize: 13 },
                    isDarkMode && { color: "#F8FAFC" },
                  ]}
                >
                  Confirm Permanent PII Anonymization
                </Text>
                <Text
                  style={[
                    styles.settingSub,
                    isDarkMode && { color: "#94A3B8" },
                  ]}
                >
                  This clears local device caches and signs you out immediately.
                </Text>
              </View>
              <Switch
                value={confirmed}
                onValueChange={setConfirmed}
                disabled={isSubmitting || isGuestMode}
                trackColor={{
                  false: isDarkMode ? "#334155" : "#CBD5E1",
                  true: "#DC2626",
                }}
                thumbColor="#FFFFFF"
              />
            </View>

            {errorMsg ? (
              <Text style={[styles.changePasswordErrorText, { marginBottom: 10 }]}>
                {errorMsg}
              </Text>
            ) : null}

            <TouchableOpacity
              style={[
                styles.modalSaveBtn,
                { backgroundColor: "#DC2626" },
                (!confirmed || isSubmitting || isGuestMode) &&
                  styles.modalSaveBtnDisabled,
              ]}
              onPress={handleConfirmErasure}
              disabled={!confirmed || isSubmitting || isGuestMode}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.modalSaveText}>
                  Confirm Data Deletion & Sign Out
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#334155") : "#F1F5F9",
                borderWidth: 1,
                borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#475569") : "#CBD5E1",
                borderRadius: 14,
                paddingVertical: 12,
                width: "100%",
                alignItems: "center",
                marginTop: 10,
              }}
              onPress={onClose}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text
                style={{
                  color: isDarkMode ? "#F8FAFC" : "#334155",
                  fontSize: 14,
                  fontWeight: "700",
                }}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
