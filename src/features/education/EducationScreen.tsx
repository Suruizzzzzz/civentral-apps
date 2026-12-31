import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/src/components/ui/Badge";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { BookOpen, ChevronRight, FileText, Pencil } from "lucide-react-native";
import { useTheme } from "@/src/context/ThemeContext";
import { AuthService } from "@/src/services/auth-service";
import { ScholarshipConsentModal } from "./new-applicant/components/ScholarshipConsentModal";
import { styles } from "./EducationScreen.styles";

export function EducationScreen() {
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const isNavigatingRef = useRef(false);
  const [isConsentModalVisible, setIsConsentModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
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

  const accentIconBg = palette.accentSurface;
  const accentColor = palette.accent;
  const accentBadgeStyle = isDarkMode
    ? {
        backgroundColor: palette.accentSurface,
        borderWidth: 1,
        borderColor: isNeutralDark ? palette.accentBorder : "#1E3A8A",
      }
    : {
        backgroundColor: palette.accentSurface,
        borderWidth: 1,
        borderColor: palette.accentBorder,
      };
  const accentBadgeTextStyle = { color: accentColor };

  return (
    <SharedAxisZView animateOnBack>
    <View
      style={[styles.container, isDarkMode && { backgroundColor: palette.bg }]}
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
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={() => safeNavigate("/education/dashboard")}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: accentIconBg },
                  ]}
                >
                  <BookOpen
                    size={22}
                    color={accentColor}
                  />
                </View>
                <Badge
                  label="ACTIVE GRANT"
                  variant="info"
                  style={accentBadgeStyle}
                  textStyle={accentBadgeTextStyle}
                />
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Scholarship Dashboard
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: palette.textSecondary }]}
                numberOfLines={2}
              >
                Track active grant status, maintaining GWA records, and disbursement schedules.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: palette.divider },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: accentColor },
                  ]}
                >
                  Open Dashboard
                </Text>
                <ChevronRight
                  size={14}
                  color={accentColor}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 2: NEW APPLICANT */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={handleNewApplicantPress}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: accentIconBg },
                  ]}
                >
                  <FileText
                    size={22}
                    color={accentColor}
                  />
                </View>
                <Badge
                  label="APPLY ONLINE"
                  variant="info"
                  style={accentBadgeStyle}
                  textStyle={accentBadgeTextStyle}
                />
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                New Applicant
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: palette.textSecondary }]}
                numberOfLines={2}
              >
                Apply online for Tertiary College, Senior High School, and SPED municipal grants.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: palette.divider },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: accentColor },
                  ]}
                >
                  Start Application
                </Text>
                <ChevronRight
                  size={14}
                  color={accentColor}
                />
              </View>
            </TouchableOpacity>

            {/* CARD 3: SCHOLARSHIP RENEWAL */}
            <TouchableOpacity
              style={[
                styles.hubCardButton,
                isDarkMode && {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={() => safeNavigate("/education/renewal")}
              activeOpacity={0.85}
            >
              <View style={styles.hubCardHeader}>
                <View
                  style={[
                    styles.hubIconCircle,
                    { backgroundColor: accentIconBg },
                  ]}
                >
                  <Pencil
                    size={22}
                    color={accentColor}
                  />
                </View>
                <Badge
                  label="FOR SCHOLARS"
                  variant="info"
                  style={accentBadgeStyle}
                  textStyle={accentBadgeTextStyle}
                />
              </View>
              <Text
                style={[
                  styles.hubCardTitle,
                  isDarkMode && { color: palette.text },
                ]}
              >
                Scholarship Renewal
              </Text>
              <Text
                style={[styles.hubCardSub, isDarkMode && { color: palette.textSecondary }]}
                numberOfLines={2}
              >
                Submit maintaining grade sheets and enrollment documents for the upcoming term.
              </Text>
              <View
                style={[
                  styles.hubCardFooter,
                  isDarkMode && { borderColor: palette.divider },
                ]}
              >
                <Text
                  style={[
                    styles.hubCardActionText,
                    { color: accentColor },
                  ]}
                >
                  Submit Renewal
                </Text>
                <ChevronRight
                  size={14}
                  color={accentColor}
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
