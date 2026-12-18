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
import { ScholarshipConsentModal } from "./new-applicant/components/ScholarshipConsentModal";
import { styles } from "./EducationScreen.styles";

export function EducationScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const isNavigatingRef = useRef(false);
  const [isConsentModalVisible, setIsConsentModalVisible] = useState(false);
  const [complianceCount, setComplianceCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      let isMounted = true;

      const currentUser = AuthService.getCurrentUser();
      if (currentUser.isGuest || !currentUser.citizen_user_id) {
        setComplianceCount(0);
        return;
      }

      fetchUnifiedCompliance()
        .then((res) => {
          if (isMounted) {
            setComplianceCount(res.actionableCount);
          }
        })
        .catch(() => {
          if (isMounted) {
            setComplianceCount(0);
          }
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
              backgroundColor: hasComplianceAction
                ? isDarkMode
                  ? "#451A03"
                  : "#FEF3C7"
                : isDarkMode
                  ? "#052E16"
                  : "#DCFCE7",
            },
          ]}
        >
          <IconSymbol
            name={hasComplianceAction ? "exclamationmark.triangle.fill" : "checkmark.seal.fill"}
            size={22}
            color={
              hasComplianceAction
                ? isDarkMode
                  ? "#FBBF24"
                  : "#D97706"
                : isDarkMode
                  ? "#4ADE80"
                  : "#15803D"
            }
          />
        </View>
        <Badge
          label={hasComplianceAction ? `${complianceCount} Action Required` : "All Clear"}
          variant={hasComplianceAction ? "warning" : "success"}
        />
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
              color: hasComplianceAction
                ? isDarkMode
                  ? "#FBBF24"
                  : "#D97706"
                : isDarkMode
                  ? "#4ADE80"
                  : "#15803D",
            },
          ]}
        >
          {hasComplianceAction ? "Resolve Compliance" : "View Compliance"}
        </Text>
        <IconSymbol
          name="chevron.right"
          size={14}
          color={
            hasComplianceAction
              ? isDarkMode
                ? "#FBBF24"
                : "#D97706"
              : isDarkMode
                ? "#4ADE80"
                : "#15803D"
          }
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
                <Badge label="APPLY ONLINE" variant="info" />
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
                <Badge label="FOR SCHOLARS" variant="success" />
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

            {/* CARD 4: SCHOLARSHIP GRANT (AMBER / ORANGE) */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
                },
              ]}
              onPress={() => safeNavigate("/education/grant")}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.grantIconCircle,
                    isDarkMode && styles.grantIconCircleDark,
                  ]}
                >
                  <IconSymbol
                    name="wallet.pass.fill"
                    size={22}
                    color={isDarkMode ? "#FB923C" : "#EA580C"}
                  />
                </View>
                <View
                  style={[
                    styles.grantBadge,
                    isDarkMode && styles.grantBadgeDark,
                  ]}
                >
                  <Text
                    style={[
                      styles.grantBadgeText,
                      isDarkMode && styles.grantBadgeTextDark,
                    ]}
                  >
                    GRANTS & PAYMENTS
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.grantTitle,
                  isDarkMode && styles.grantTitleDark,
                ]}
              >
                Scholarship Grant
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: "#CBD5E1" }]}
                numberOfLines={2}
              >
                Track authorized grant allocations, disbursement status, and digital QR vouchers.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: "#293548" },
                ]}
              >
                <Text
                  style={[
                    styles.grantActionText,
                    isDarkMode && styles.grantActionTextDark,
                  ]}
                >
                  View Voucher
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={isDarkMode ? "#FB923C" : "#EA580C"}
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
