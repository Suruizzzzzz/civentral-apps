import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/src/components/ui/Badge";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { useTheme } from "@/src/context/ThemeContext";
import { AuthService } from "@/src/services/auth-service";
import { fetchCitizenDashboard } from "./dashboard/api/scholarshipDashboardApi";
import { fetchCitizenGrantOverview } from "./grant/api/grantApi";
import { ScholarshipConsentModal } from "./new-applicant/components/ScholarshipConsentModal";
import { styles } from "./EducationScreen.styles";

export function EducationScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const isNavigatingRef = useRef(false);
  const [isConsentModalVisible, setIsConsentModalVisible] = useState(false);
  const [newApplicantBadgeCount, setNewApplicantBadgeCount] = useState(0);
  const [renewalBadgeCount, setRenewalBadgeCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      let isMounted = true;

      const currentUser = AuthService.getCurrentUser();
      if (currentUser.isGuest || !currentUser.citizen_user_id) {
        setNewApplicantBadgeCount(0);
        setRenewalBadgeCount(0);
        return;
      }

      Promise.allSettled([
        fetchCitizenGrantOverview(),
        fetchCitizenDashboard(),
      ]).then(([grantRes, dashRes]) => {
        if (!isMounted) return;

        const grantOverview =
          grantRes.status === "fulfilled" ? grantRes.value : null;
        const dashData = dashRes.status === "fulfilled" ? dashRes.value : null;

        const needsGrantAction = Boolean(
          grantOverview?.eligible &&
            (!grantOverview.has_existing_application ||
              grantOverview.application?.grant_status === "Draft")
        );
        const renewalStatus = (
          dashData?.renewal?.renewal_status || ""
        )
          .trim()
          .toLowerCase();
        const isRenewalGrantPath =
          renewalStatus === "approved" || renewalStatus === "completed";

        setNewApplicantBadgeCount(
          needsGrantAction && !isRenewalGrantPath ? 1 : 0
        );
        setRenewalBadgeCount(needsGrantAction && isRenewalGrantPath ? 1 : 0);
      });

      return () => {
        isMounted = false;
      };
    }, [])
  );

  const safeNavigate = (path: string) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.navigate(path as any);
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  const handleNewApplicantPress = async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      const citizenUserId = currentUser?.citizen_user_id || "guest";
      const consented = await AsyncStorage.getItem(`@scholarship_consent_${citizenUserId}`);

      if (consented === "true") {
        safeNavigate("/education/new-applicant");
      } else {
        setIsConsentModalVisible(true);
      }
    } catch (err) {
      console.warn("[EducationScreen] Error checking scholarship consent:", err);
      safeNavigate("/education/new-applicant");
    }
  };

  const handleAcceptConsent = async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      const citizenUserId = currentUser?.citizen_user_id || "guest";
      await AsyncStorage.setItem(`@scholarship_consent_${citizenUserId}`, "true");
    } catch (err) {
      console.warn("[EducationScreen] Error storing scholarship consent:", err);
    } finally {
      setIsConsentModalVisible(false);
      safeNavigate("/education/new-applicant");
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(tabs)/services' as any);
    }
  };

  const navyIconBg = isDarkMode ? "#172554" : "#EFF6FF";
  const navyAccent = isDarkMode ? "#BFDBFE" : "#1E3A8A";
  const navyBadgeStyle = isDarkMode
    ? {
        backgroundColor: "#172554",
        borderWidth: 1,
        borderColor: "#1E3A8A",
      }
    : {
        backgroundColor: "#EFF6FF",
        borderWidth: 1,
        borderColor: "#BFDBFE",
      };
  const navyBadgeTextStyle = { color: navyAccent };

  return (
    <SharedAxisZView animateOnBack>
    <View
      style={[styles.container, isDarkMode && { backgroundColor: "#0B132B" }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menuStack}>
          {/* Header Title */}
          <SeamlessBackHeader
            label="Back to Services"
            onPress={handleBack}
            title="Education & Scholarship Portal"
            subtitle="City Government educational grants, online applications, renewal & cash allowance distribution."
            containerStyle={{ marginBottom: 4 }}
          />

          {/* THE PORTAL CARDS */}
          <View style={styles.fourButtonsGrid}>
            {/* CARD 1: SCHOLARSHIP DASHBOARD */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
                },
              ]}
              onPress={() => safeNavigate("/education/dashboard")}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: navyIconBg },
                  ]}
                >
                  <IconSymbol
                    name="book.closed.fill"
                    size={22}
                    color={navyAccent}
                  />
                </View>
                <Badge
                  label="ACTIVE GRANT"
                  variant="info"
                  style={navyBadgeStyle}
                  textStyle={navyBadgeTextStyle}
                />
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                Scholarship Dashboard
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: "#CBD5E1" }]}
                numberOfLines={2}
              >
                Track active grant status, maintaining GWA records, and disbursement schedules.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: "#293548" },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: navyAccent },
                  ]}
                >
                  Open Dashboard
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={navyAccent}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 2: NEW APPLICANT */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
                },
              ]}
              onPress={handleNewApplicantPress}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: navyIconBg },
                  ]}
                >
                  <IconSymbol
                    name="doc.text.fill"
                    size={22}
                    color={navyAccent}
                  />
                </View>
                {newApplicantBadgeCount > 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: "#1E3A8A",
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: 6,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                        {newApplicantBadgeCount}
                      </Text>
                    </View>
                    <Badge
                      label={`${newApplicantBadgeCount} ACTION`}
                      variant="info"
                      style={navyBadgeStyle}
                      textStyle={navyBadgeTextStyle}
                    />
                  </View>
                ) : (
                  <Badge
                    label="APPLY ONLINE"
                    variant="info"
                    style={navyBadgeStyle}
                    textStyle={navyBadgeTextStyle}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                New Applicant
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: "#CBD5E1" }]}
                numberOfLines={2}
              >
                Apply online for Tertiary College, Senior High School, and SPED municipal grants.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: "#293548" },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: navyAccent },
                  ]}
                >
                  Start Application
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={navyAccent}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 3: SCHOLARSHIP RENEWAL */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
                },
              ]}
              onPress={() => safeNavigate("/education/renewal")}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: navyIconBg },
                  ]}
                >
                  <IconSymbol
                    name="pencil"
                    size={22}
                    color={navyAccent}
                  />
                </View>
                {renewalBadgeCount > 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: "#1E3A8A",
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: 6,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                        {renewalBadgeCount}
                      </Text>
                    </View>
                    <Badge
                      label={`${renewalBadgeCount} ACTION`}
                      variant="info"
                      style={navyBadgeStyle}
                      textStyle={navyBadgeTextStyle}
                    />
                  </View>
                ) : (
                  <Badge
                    label="FOR SCHOLARS"
                    variant="info"
                    style={navyBadgeStyle}
                    textStyle={navyBadgeTextStyle}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                Scholarship Renewal
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: "#CBD5E1" }]}
                numberOfLines={2}
              >
                Submit maintaining grade sheets and enrollment documents for the upcoming term.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: "#293548" },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: navyAccent },
                  ]}
                >
                  Submit Renewal
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={navyAccent}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <ScholarshipConsentModal
        visible={isConsentModalVisible}
        onClose={() => setIsConsentModalVisible(false)}
        onAccept={handleAcceptConsent}
      />
    </View>
    </SharedAxisZView>
  );
}
