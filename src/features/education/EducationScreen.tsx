import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/src/components/ui/Badge";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { useTheme } from "@/src/context/ThemeContext";
import { AuthService } from "@/src/services/auth-service";
import { fetchUnifiedCompliance } from "./compliance/api/unifiedComplianceApi";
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
  const [complianceCount, setComplianceCount] = useState(0);
  const [newApplicantBadgeCount, setNewApplicantBadgeCount] = useState(0);
  const [renewalBadgeCount, setRenewalBadgeCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      let isMounted = true;

      const currentUser = AuthService.getCurrentUser();
      if (currentUser.isGuest || !currentUser.citizen_user_id) {
        setComplianceCount(0);
        setNewApplicantBadgeCount(0);
        setRenewalBadgeCount(0);
        return;
      }

      Promise.allSettled([
        fetchUnifiedCompliance(),
        fetchCitizenGrantOverview(),
        fetchCitizenDashboard(),
      ]).then(([complianceRes, grantRes, dashRes]) => {
        if (!isMounted) return;

        if (complianceRes.status === "fulfilled") {
          setComplianceCount(complianceRes.value.actionableCount);
        } else {
          setComplianceCount(0);
        }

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

  const hasComplianceAction = complianceCount > 0;
  const complianceCard = (
    <TouchableOpacity
      key="compliance-card"
      style={[
        styles.hubCardButton,
        hasComplianceAction && {
          borderColor: isDarkMode ? "#D97706" : "#F59E0B",
        },
        isDarkMode && {
          backgroundColor: "#1C2541",
          borderColor: hasComplianceAction ? "#D97706" : "#3A506B",
        },
      ]}
      onPress={() => safeNavigate("/education/compliance")}
      activeOpacity={0.85}
    >
      <View style={styles.hubCardHeader}>
        <View
          style={[
            styles.hubIconCircle,
            {
              backgroundColor: isDarkMode ? "#451A03" : "#FEF3C7",
            },
          ]}
        >
          <IconSymbol
            name={hasComplianceAction ? "exclamationmark.triangle.fill" : "checkmark.seal.fill"}
            size={22}
            color={isDarkMode ? "#FBBF24" : "#B45309"}
          />
        </View>
        {hasComplianceAction ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View
              style={{
                minWidth: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: isDarkMode ? "#F59E0B" : "#D97706",
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 6,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                {complianceCount}
              </Text>
            </View>
            <Badge
              label={`${complianceCount} PENDING`}
              variant="warning"
              style={
                isDarkMode
                  ? {
                      backgroundColor: "rgba(245, 158, 11, 0.16)",
                      borderWidth: 1,
                      borderColor: "rgba(251, 191, 36, 0.35)",
                    }
                  : { backgroundColor: "#FEF3C7" }
              }
              textStyle={{ color: isDarkMode ? "#FBBF24" : "#B45309" }}
            />
          </View>
        ) : (
          <Badge
            label="All Clear"
            variant="warning"
            style={
              isDarkMode
                ? {
                    backgroundColor: "rgba(245, 158, 11, 0.16)",
                    borderWidth: 1,
                    borderColor: "rgba(251, 191, 36, 0.35)",
                  }
                : { backgroundColor: "#FEF3C7" }
            }
            textStyle={{ color: isDarkMode ? "#FBBF24" : "#B45309" }}
          />
        )}
      </View>
      <Text
        style={[
          styles.hubCardTitle,
          isDarkMode && { color: "#F8FAFC" },
        ]}
      >
        Compliance
      </Text>
      <Text
        style={[styles.hubCardSub, isDarkMode && { color: "#CBD5E1" }]}
        numberOfLines={2}
      >
        {hasComplianceAction
          ? "Upload replacement documents or resolve flagged requirements across your applications."
          : "All applications, renewals, and grants are compliant with no pending document corrections."}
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
            {
              color: isDarkMode ? "#FBBF24" : "#D97706",
            },
          ]}
        >
          {hasComplianceAction ? "Resolve Compliance" : "View Compliance"}
        </Text>
        <IconSymbol
          name="chevron.right"
          size={14}
          color={isDarkMode ? "#FBBF24" : "#D97706"}
        />
      </View>
    </TouchableOpacity>
  );

  return (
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
          <View style={styles.headerContainer}>
            <TouchableOpacity
              style={styles.simpleBackBtn}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.backIconCircle,
                  isDarkMode && { backgroundColor: "#1C2541", borderColor: "#3A506B" },
                ]}
              >
                <IconSymbol
                  name="chevron.left"
                  size={18}
                  color={isDarkMode ? "#38BDF8" : "#176B87"}
                />
              </View>
              <Text
                style={[
                  styles.simpleBackText,
                  isDarkMode && { color: "#38BDF8" },
                ]}
              >
                Back to Services
              </Text>
            </TouchableOpacity>

            <Text
              style={[styles.headerTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              Education & Scholarship Portal
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                isDarkMode && { color: "#94A3B8" },
              ]}
            >
              City Government educational grants, online applications, renewal &
              cash allowance distribution.
            </Text>
          </View>

          {/* THE PORTAL CARDS */}
          <View style={styles.fourButtonsGrid}>
            {hasComplianceAction ? complianceCard : null}
            {/* CARD 1: SCHOLARSHIP DASHBOARD (PURPLE) */}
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
                    { backgroundColor: isDarkMode ? "#3B0764" : "#F3E8FF" },
                  ]}
                >
                  <IconSymbol
                    name="book.closed.fill"
                    size={22}
                    color={isDarkMode ? "#C084FC" : "#7E22CE"}
                  />
                </View>
                <Badge label="ACTIVE GRANT" variant="success" />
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
                    isDarkMode && { color: "#C084FC" },
                  ]}
                >
                  Open Dashboard
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={isDarkMode ? "#C084FC" : "#7E22CE"}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 2: NEW APPLICANT (BLUE) */}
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
                    { backgroundColor: isDarkMode ? "#0F2942" : "#E0F2FE" },
                  ]}
                >
                  <IconSymbol
                    name="doc.text.fill"
                    size={22}
                    color={isDarkMode ? "#38BDF8" : "#0284C7"}
                  />
                </View>
                {newApplicantBadgeCount > 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: isDarkMode ? "#F59E0B" : "#D97706",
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
                      variant="warning"
                      style={
                        isDarkMode
                          ? { backgroundColor: "rgba(245, 158, 11, 0.16)" }
                          : { backgroundColor: "#FEF3C7" }
                      }
                      textStyle={{ color: isDarkMode ? "#FBBF24" : "#B45309" }}
                    />
                  </View>
                ) : (
                  <Badge label="APPLY ONLINE" variant="info" />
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
                    { color: isDarkMode ? "#38BDF8" : "#0284C7" },
                  ]}
                >
                  Start Application
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={isDarkMode ? "#38BDF8" : "#0284C7"}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 3: SCHOLARSHIP RENEWAL (GREEN) */}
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
                    { backgroundColor: isDarkMode ? "#052E16" : "#DCFCE7" },
                  ]}
                >
                  <IconSymbol
                    name="pencil"
                    size={22}
                    color={isDarkMode ? "#4ADE80" : "#15803D"}
                  />
                </View>
                {renewalBadgeCount > 0 ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: isDarkMode ? "#F59E0B" : "#D97706",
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
                      variant="warning"
                      style={
                        isDarkMode
                          ? { backgroundColor: "rgba(245, 158, 11, 0.16)" }
                          : { backgroundColor: "#FEF3C7" }
                      }
                      textStyle={{ color: isDarkMode ? "#FBBF24" : "#B45309" }}
                    />
                  </View>
                ) : (
                  <Badge label="FOR SCHOLARS" variant="success" />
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
                    { color: isDarkMode ? "#4ADE80" : "#15803D" },
                  ]}
                >
                  Submit Renewal
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={isDarkMode ? "#4ADE80" : "#15803D"}
                />
              </View>
            </TouchableOpacity>

            {!hasComplianceAction ? complianceCard : null}
          </View>
        </View>
      </ScrollView>

      <ScholarshipConsentModal
        visible={isConsentModalVisible}
        onClose={() => setIsConsentModalVisible(false)}
        onAccept={handleAcceptConsent}
      />
    </View>
  );
}
