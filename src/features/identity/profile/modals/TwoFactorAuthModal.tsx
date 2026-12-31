import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ShieldHalf, X } from "lucide-react-native";
import { AuthService } from "@/src/services/auth-service";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

export interface TwoFactorAuthModalProps {
  visible: boolean;
  onClose: () => void;
  isEnabled: boolean;
  onToggle2FA: (enabled: boolean) => Promise<void> | void;
  isDarkMode: boolean;
  userEmail?: string;
  isGuestMode?: boolean;
}

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 1) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx);
  return `${local.slice(0, 2)}${"*".repeat(Math.max(2, local.length - 2))}${domain}`;
}

export function TwoFactorAuthModal({
  visible,
  onClose,
  isEnabled,
  onToggle2FA,
  isDarkMode,
  userEmail,
  isGuestMode,
}: TwoFactorAuthModalProps) {
  const { isNeutralDark, palette } = useTheme();
  const session = AuthService.getCurrentUser();
  const resolvedGuest = Boolean(isGuestMode || AuthService.isGuestMode() || !session.citizen_user_id);
  const resolvedEmail = (userEmail || session.email || "").trim();

  const [enabledState, setEnabledState] = useState(isEnabled);
  const [authCode, setAuthCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncKey = `${visible}:${isEnabled}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (visible) {
      setEnabledState(isEnabled);
      setAuthCode("");
      setCodeSent(false);
      setStatusMsg(null);
      setErrorMsg(null);
    }
  }

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleSendOtpCode = async () => {
    if (resolvedGuest || !resolvedEmail) {
      setErrorMsg("Sign in with a verified citizen account email before enabling 2FA.");
      return;
    }
    if (isSendingCode || cooldownSeconds > 0) return;

    setErrorMsg(null);
    setStatusMsg(null);
    setIsSendingCode(true);
    try {
      const res = await AuthService.resendOtp(resolvedEmail, "Login");
      if (res.status === "success") {
        setCodeSent(true);
        setCooldownSeconds(60);
        setStatusMsg(
          res.message ||
            `A 6-digit verification code was sent to ${maskEmail(resolvedEmail)}.`,
        );
      } else {
        setErrorMsg(res.message || "Unable to send verification code.");
      }
    } catch (error: any) {
      setErrorMsg(error?.message || "Network error sending verification code.");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleToggle = async (val: boolean) => {
    if (isSaving || isSendingCode) return;

    if (resolvedGuest || !resolvedEmail) {
      setEnabledState(false);
      setErrorMsg("Guest sessions cannot enable Two-Factor Authentication. Please sign in first.");
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setEnabledState(val);

    if (!val && isEnabled) {
      setIsSaving(true);
      try {
        await AuthService.setTwoFactorEnabled(false);
        await onToggle2FA(false);
        onClose();
      } catch (error: any) {
        setEnabledState(true);
        setErrorMsg(error?.message || "Failed to disable Two-Factor Authentication.");
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleConfirmEnable = async () => {
    if (resolvedGuest || !resolvedEmail) {
      setErrorMsg("Please sign in with a registered email account to enable 2FA.");
      return;
    }

    const sanitizedCode = authCode.replace(/\D/g, "").trim();
    if (sanitizedCode.length !== 6) {
      setErrorMsg("Please enter the 6-digit OTP code sent to your registered email.");
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setIsSaving(true);
    try {
      const verifyRes = await AuthService.verifyOtp(resolvedEmail, sanitizedCode, "Login");
      if (verifyRes.status !== "success") {
        setErrorMsg(
          verifyRes.message || "Incorrect or expired verification code. Please try again.",
        );
        return;
      }

      const persisted = await AuthService.setTwoFactorEnabled(true);
      if (!persisted) {
        setErrorMsg("Unable to save 2FA security preference for this session.");
        return;
      }

      await onToggle2FA(true);
      setCodeSent(false);
      setAuthCode("");
      setStatusMsg("Email OTP Two-Factor Authentication is now active on your account.");
    } catch (error: any) {
      setErrorMsg(error?.message || "Verification failed. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const showSetupStep = !resolvedGuest && Boolean(resolvedEmail) && enabledState && !isEnabled;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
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
                    backgroundColor: isDarkMode ? "#064E3B" : "#DCFCE7",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ShieldHalf size={18} color="#16A34A" />
                </View>
                <Text
                  style={[
                    styles.modalHeaderTitle,
                    { marginBottom: 0 },
                    isDarkMode && { color: "#F8FAFC" },
                  ]}
                >
                  Two-Factor Authentication
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={isSaving}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close two-factor authentication modal"
                accessibilityState={{ disabled: isSaving }}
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
              Protect your Civentral citizen identity with Email One-Time Passcodes (OTP) verified by our security server.
            </Text>

            {resolvedGuest || !resolvedEmail ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#FEF2F2",
                    borderColor: isDarkMode ? "#7F1D1D" : "#FECACA",
                    marginTop: 12,
                    padding: 14,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: isDarkMode ? "#FCA5A5" : "#B91C1C",
                    marginBottom: 4,
                  }}
                >
                  Verified Account Required
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: isDarkMode ? "#CBD5E1" : "#7F1D1D",
                  }}
                >
                  Sign in with your registered Civentral citizen account to configure Email OTP Two-Factor Authentication.
                </Text>
              </View>
            ) : null}

            {/* Toggle Switch */}
            <View
              style={[
                styles.settingRow,
                {
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#F8FAFC",
                  padding: 14,
                  borderRadius: 12,
                  marginVertical: 12,
                },
              ]}
            >
              <View style={styles.settingTextStack}>
                <Text
                  style={[
                    styles.settingLabel,
                    isDarkMode && { color: "#F8FAFC" },
                  ]}
                >
                  Email OTP Verification
                </Text>
                <Text
                  style={[
                    styles.settingSub,
                    isDarkMode && { color: "#94A3B8" },
                  ]}
                >
                  {isEnabled
                    ? `Active (${maskEmail(resolvedEmail)})`
                    : enabledState
                      ? "Pending email OTP verification"
                      : "Disabled"}
                </Text>
              </View>
              {isSaving && !showSetupStep ? (
                <ActivityIndicator color="#16A34A" size="small" />
              ) : (
                <Switch
                  value={enabledState}
                  onValueChange={handleToggle}
                  disabled={resolvedGuest || !resolvedEmail || isSaving || isSendingCode}
                  accessibilityRole="switch"
                  accessibilityLabel="Enable Email OTP Two-Factor Authentication"
                  accessibilityState={{
                    checked: enabledState,
                    disabled: resolvedGuest || !resolvedEmail || isSaving || isSendingCode,
                  }}
                  trackColor={{
                    false: isDarkMode ? "#334155" : "#CBD5E1",
                    true: "#16A34A",
                  }}
                  thumbColor="#FFFFFF"
                />
              )}
            </View>

            {/* Backend Email OTP Verification Setup */}
            {showSetupStep ? (
              <View style={{ gap: 12, marginTop: 4 }}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#F0F9FF",
                      borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#3A506B") : "#BAE6FD",
                      padding: 12,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: isDarkMode ? palette.textMuted : "#0369A1",
                      marginBottom: 4,
                    }}
                  >
                    Step 1: Send a 6-digit verification code to your registered email
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: isDarkMode ? palette.text : "#0F172A",
                      marginBottom: 10,
                    }}
                  >
                    {maskEmail(resolvedEmail)}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.modalSaveBtn,
                      {
                        marginTop: 0,
                        backgroundColor:
                          cooldownSeconds > 0 || isSendingCode
                            ? "#64748B"
                            : isNeutralDark
                              ? palette.accentFill
                              : "#1E3A8A",
                      },
                    ]}
                    onPress={handleSendOtpCode}
                    disabled={isSendingCode || cooldownSeconds > 0}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={
                      cooldownSeconds > 0
                        ? `Resend verification code available in ${cooldownSeconds} seconds`
                        : codeSent
                          ? "Resend verification code"
                          : "Send verification code"
                    }
                    accessibilityState={{
                      disabled: isSendingCode || cooldownSeconds > 0,
                      busy: isSendingCode,
                    }}
                  >
                    {isSendingCode ? (
                      <ActivityIndicator
                        color={isNeutralDark && cooldownSeconds === 0 ? palette.accentText : "#FFFFFF"}
                        size="small"
                      />
                    ) : (
                      <Text
                        style={[
                          styles.modalSaveText,
                          isNeutralDark && !(cooldownSeconds > 0) && { color: palette.accentText },
                        ]}
                      >
                        {cooldownSeconds > 0
                          ? `Resend Code (${cooldownSeconds}s)`
                          : codeSent
                            ? "Resend Verification Code"
                            : "Send Verification Code"}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                <Text
                  style={[
                    styles.inputLabel,
                    { marginTop: 2 },
                    isDarkMode && { color: palette.textSecondary },
                  ]}
                >
                  Step 2: Enter the 6-Digit Email Code
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      letterSpacing: 6,
                      fontSize: 18,
                      textAlign: "center",
                      fontWeight: "700",
                    },
                    isDarkMode && {
                      backgroundColor: isNeutralDark ? palette.bg : "#0F172A",
                      borderColor: isNeutralDark ? palette.border : "#3A506B",
                      color: palette.text,
                    },
                  ]}
                  placeholder="------"
                  placeholderTextColor={isDarkMode ? "#64748B" : "#94A3B8"}
                  value={authCode}
                  onChangeText={(text) => setAuthCode(text.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  maxLength={6}
                  editable={!isSaving}
                  accessibilityLabel="6-digit email verification code"
                />

                {statusMsg ? (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: isDarkMode ? "#4ADE80" : "#15803D",
                    }}
                  >
                    {statusMsg}
                  </Text>
                ) : null}

                {errorMsg ? (
                  <Text style={styles.changePasswordErrorText}>{errorMsg}</Text>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.modalSaveBtn,
                    isNeutralDark && { backgroundColor: palette.accentFill },
                    (authCode.length !== 6 || !codeSent || isSaving) &&
                      styles.modalSaveBtnDisabled,
                  ]}
                  onPress={handleConfirmEnable}
                  disabled={isSaving || !codeSent || authCode.length !== 6}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Verify and enable two-factor authentication"
                  accessibilityState={{
                    disabled: isSaving || !codeSent || authCode.length !== 6,
                    busy: isSaving,
                  }}
                >
                  {isSaving ? (
                    <ActivityIndicator color={isNeutralDark ? palette.accentText : "#FFFFFF"} size="small" />
                  ) : (
                    <Text style={[styles.modalSaveText, isNeutralDark && { color: palette.accentText }]}>
                      Verify & Enable 2-Factor Authentication
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {statusMsg ? (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: isDarkMode ? "#4ADE80" : "#15803D",
                      marginTop: 4,
                    }}
                  >
                    {statusMsg}
                  </Text>
                ) : null}
                {errorMsg ? (
                  <Text style={[styles.changePasswordErrorText, { marginTop: 4 }]}>
                    {errorMsg}
                  </Text>
                ) : null}
              </>
            )}

            {/* Active State Confirmation */}
            {enabledState && isEnabled && !resolvedGuest ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#ECFDF5",
                    borderColor: isDarkMode ? "#065F46" : "#A7F3D0",
                    marginTop: 8,
                    padding: 14,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: isDarkMode ? "#6EE7B7" : "#065F46",
                    marginBottom: 4,
                  }}
                >
                  Email OTP 2FA Enabled
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: isDarkMode ? "#CBD5E1" : "#047857",
                  }}
                >
                  Your security preference is saved on this device and synced to your session ({maskEmail(resolvedEmail)}). Toggle the switch above anytime to disable it.
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.qrCloseActionBtn,
                { marginTop: 16 },
                isNeutralDark && { backgroundColor: palette.accentFill },
              ]}
              onPress={onClose}
              disabled={isSaving}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Done"
              accessibilityState={{ disabled: isSaving }}
            >
              <Text style={[styles.qrCloseActionText, isNeutralDark && { color: palette.accentText }]}>Done</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
