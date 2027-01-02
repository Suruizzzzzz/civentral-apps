import React, { useEffect, useState } from "react";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { useTheme } from "@/src/context/ThemeContext";
import { AuthService } from "@/src/services/auth-service";
import {
  getStatusNotificationsEnabled,
  setStatusNotificationsEnabled,
} from "@/src/services/status-notification-service";
import { useAuthStore } from "@/src/store";
import { PrivacyPolicyModal } from "@/src/components/PrivacyPolicyModal";
import { useProfileData } from "@/src/features/identity/profile/hooks";
import { ProfileSettingsTab } from "@/src/features/identity/profile/components";
import {
  ChangePasswordModal,
  EmailVerificationModal,
  LogoutConfirmModal,
  LogoutLoadingModal,
  PhoneVerificationModal,
  PrivacyErasureModal,
  SuccessToastModal,
  TwoFactorAuthModal,
} from "@/src/features/identity/profile/modals";

/**
 * Dedicated Settings screen migrated from ProfileScreen's Settings tab.
 * Houses Appearance & Theme, Security & Biometrics, Notifications & Alerts,
 * Support & About, and Logout controls.
 */
export function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode, isNeutralDark, themeMode, setThemeMode, palette } = useTheme();

  const { isGuestMode, userProfile, setUserProfile } = useProfileData({});

  const [biometricsEnabled, setBiometricsEnabled] = useState(
    userProfile.biometricEnabled,
  );
  const [pushNotificationsEnabled, setPushNotificationsEnabled] =
    useState(true);

  useEffect(() => {
    let active = true;
    getStatusNotificationsEnabled().then((enabled) => {
      if (active) setPushNotificationsEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleTogglePushNotifications = (enabled: boolean) => {
    setPushNotificationsEnabled(enabled);
    void setStatusNotificationsEnabled(enabled);
  };
  const [sosAlertsEnabled, setSosAlertsEnabled] = useState(true);
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(() =>
    AuthService.isTwoFactorEnabled(),
  );

  useEffect(() => {
    let mounted = true;
    const syncTwoFactor = async () => {
      if (isGuestMode) {
        if (mounted) setIsTwoFactorEnabled(false);
        return;
      }
      const pref = await AuthService.loadTwoFactorPreference(
        userProfile.citizen_user_id || undefined,
      );
      if (mounted) {
        setIsTwoFactorEnabled(pref);
      }
    };
    syncTwoFactor();
    return () => {
      mounted = false;
    };
  }, [isGuestMode, userProfile.citizen_user_id]);

  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);
  const [isChangePasswordModalVisible, setIsChangePasswordModalVisible] =
    useState(false);
  const [isPhoneModalVisible, setIsPhoneModalVisible] = useState(false);
  const [isEmailModalVisible, setIsEmailModalVisible] = useState(false);
  const [isTwoFactorModalVisible, setIsTwoFactorModalVisible] = useState(false);
  const [isPrivacyPolicyModalVisible, setIsPrivacyPolicyModalVisible] =
    useState(false);
  const [isPrivacyErasureModalVisible, setIsPrivacyErasureModalVisible] =
    useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [isSuccessToastVisible, setIsSuccessToastVisible] = useState(false);
  const [successToastTitle, setSuccessToastTitle] =
    useState("Settings Updated");
  const [successToastMessage, setSuccessToastMessage] = useState(
    "Your changes have been saved successfully.",
  );

  const showSuccessToast = (title: string, message: string) => {
    setSuccessToastTitle(title);
    setSuccessToastMessage(message);
    setIsSuccessToastVisible(true);
    setTimeout(() => {
      setIsSuccessToastVisible(false);
    }, 2500);
  };

  const handleSignOut = async () => {
    if (isGuestMode) {
      setIsLoggingOut(true);
      await new Promise((resolve) => setTimeout(resolve, 600));
      await useAuthStore.getState().logout();
      await AuthService.clearSession();
      setIsLoggingOut(false);
      router.replace("/(auth)");
      return;
    }
    setIsLogoutModalVisible(true);
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    await AuthService.logout();
    await useAuthStore.getState().logout();
    setIsLoggingOut(false);
    setIsLogoutModalVisible(false);
    router.replace("/(auth)");
  };

  const handlePrivacyErasureSuccess = async () => {
    setIsPrivacyErasureModalVisible(false);
    setIsLoggingOut(true);
    await AuthService.logout();
    await useAuthStore.getState().logout();
    setIsLoggingOut(false);
    router.replace("/(auth)");
  };

  const accentColor = palette.accent;
  const headerBorderColor = isNeutralDark ? "#262930" : palette.divider;
  const headerSubColor = isNeutralDark ? "#A1A1AA" : palette.textMuted;

  return (
    <SharedAxisZView animateOnBack>
    <View
      style={[
        localStyles.container,
        { backgroundColor: palette.bg },
      ]}
    >
      {/* Top Navigation & Typographic Header (single clean back/header stack, no floating gear overlay) */}
      <View
        style={[
          localStyles.topHeader,
          { paddingTop: Math.max(insets.top + 8, 16) },
          {
            backgroundColor: palette.bg,
            borderBottomColor: headerBorderColor,
          },
        ]}
      >
        <View style={localStyles.topNavRow}>
          <TouchableOpacity
            style={localStyles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <ChevronLeft size={18} color={accentColor} />
            <Text style={[localStyles.backText, { color: accentColor }]}>
              Back
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: headerBorderColor,
            marginTop: 4,
            marginBottom: 12,
          }}
        />

        <Text
          style={[
            localStyles.headerTitle,
            { color: palette.text },
          ]}
        >
          Settings
        </Text>
        <Text
          style={[
            localStyles.headerSubtitle,
            { color: headerSubColor },
          ]}
        >
          Manage appearance, account security, and preferences.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom + 40, 60),
        }}
        showsVerticalScrollIndicator={false}
      >
        <ProfileSettingsTab
          isDarkMode={isDarkMode}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          palette={palette}
          biometricsEnabled={biometricsEnabled}
          setBiometricsEnabled={setBiometricsEnabled}
          pushNotificationsEnabled={pushNotificationsEnabled}
          setPushNotificationsEnabled={handleTogglePushNotifications}
          sosAlertsEnabled={sosAlertsEnabled}
          setSosAlertsEnabled={setSosAlertsEnabled}
          onOpenChangePassword={() => setIsChangePasswordModalVisible(true)}
          onOpenTwoFactor={() => setIsTwoFactorModalVisible(true)}
          onOpenVerifyPhone={() => setIsPhoneModalVisible(true)}
          onOpenVerifyEmail={() => setIsEmailModalVisible(true)}
          onOpenPublicSurveys={() => router.push("/public-surveys" as any)}
          onOpenCommunityFeedback={() =>
            router.push("/community-feedback" as any)
          }
          onOpenPrivacyPolicy={() => setIsPrivacyPolicyModalVisible(true)}
          onOpenPrivacyErasure={() => setIsPrivacyErasureModalVisible(true)}
          onSignOut={handleSignOut}
          isGuestMode={isGuestMode}
          isTwoFactorEnabled={isTwoFactorEnabled}
        />
      </ScrollView>

      {/* Account Security & Logout Modals */}
      <LogoutConfirmModal
        visible={isLogoutModalVisible}
        onClose={() => setIsLogoutModalVisible(false)}
        onConfirm={handleConfirmLogout}
        isLoggingOut={isLoggingOut}
        userProfile={userProfile}
        isDarkMode={isDarkMode}
      />

      <ChangePasswordModal
        visible={isChangePasswordModalVisible}
        onClose={() => setIsChangePasswordModalVisible(false)}
        onSuccess={(msg) =>
          showSuccessToast(
            "Password Updated",
            msg || "Your account password has been changed successfully.",
          )
        }
        userProfile={userProfile}
        isDarkMode={isDarkMode}
      />

      <PhoneVerificationModal
        visible={isPhoneModalVisible}
        onClose={() => setIsPhoneModalVisible(false)}
        currentPhone={userProfile.phone || ""}
        onVerified={(verifiedPhone) => {
          setUserProfile((prev) => ({ ...prev, phone: verifiedPhone }));
          showSuccessToast(
            "Phone Verified",
            "Your mobile number has been verified.",
          );
        }}
        isDarkMode={isDarkMode}
      />

      <EmailVerificationModal
        visible={isEmailModalVisible}
        onClose={() => setIsEmailModalVisible(false)}
        currentEmail={userProfile.email || ""}
        onVerified={(verifiedEmail) => {
          setUserProfile((prev) => ({ ...prev, email: verifiedEmail }));
          showSuccessToast(
            "Email Verified",
            "Your email address has been verified.",
          );
        }}
        isDarkMode={isDarkMode}
      />

      <TwoFactorAuthModal
        visible={isTwoFactorModalVisible}
        onClose={() => setIsTwoFactorModalVisible(false)}
        isEnabled={isTwoFactorEnabled}
        userEmail={userProfile.email}
        isGuestMode={isGuestMode}
        onToggle2FA={async (enabled) => {
          await AuthService.setTwoFactorEnabled(enabled);
          setIsTwoFactorEnabled(enabled);
          showSuccessToast(
            enabled ? "2FA Enabled" : "2FA Disabled",
            enabled
              ? "Email OTP two-factor authentication is now active on your account."
              : "Two-factor authentication has been disabled.",
          );
        }}
        isDarkMode={isDarkMode}
      />

      <SuccessToastModal
        visible={isSuccessToastVisible}
        title={successToastTitle}
        message={successToastMessage}
        onClose={() => setIsSuccessToastVisible(false)}
      />

      <PrivacyPolicyModal
        visible={isPrivacyPolicyModalVisible}
        initialTab="privacy"
        onClose={() => setIsPrivacyPolicyModalVisible(false)}
      />

      <PrivacyErasureModal
        visible={isPrivacyErasureModalVisible}
        onClose={() => setIsPrivacyErasureModalVisible(false)}
        onErasureSuccess={handlePrivacyErasureSuccess}
        isDarkMode={isDarkMode}
        isGuestMode={isGuestMode}
      />

      <LogoutLoadingModal visible={isLoggingOut} isDarkMode={isDarkMode} />
    </View>
    </SharedAxisZView>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  topNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: 4,
    marginBottom: 6,
    gap: 2,
  },
  backText: {
    fontSize: 15,
    fontWeight: "600",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13.5,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 19,
    paddingRight: 12,
  },
});
