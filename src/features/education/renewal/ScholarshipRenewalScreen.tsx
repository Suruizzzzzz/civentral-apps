import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import {
  CitizenRenewalOverview,
  fetchCitizenRenewalOverview,
  CitizenComplianceDetailsData,
  fetchCitizenRenewalCompliance,
} from "./api/renewalApi";
import { styles } from "./styles/ScholarshipRenewal.styles";

export function ScholarshipRenewalScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CitizenRenewalOverview | null>(null);
  const [complianceDetails, setComplianceDetails] = useState<CitizenComplianceDetailsData | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [overview, compliance] = await Promise.all([
        fetchCitizenRenewalOverview(),
        fetchCitizenRenewalCompliance().catch(() => null),
      ]);
      setData(overview);
      setComplianceDetails(compliance);
    } catch (err: any) {
      console.error("[ScholarshipRenewalScreen] fetch error:", err);
      setError(
        err?.message || "Unable to retrieve scholarship renewal status.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const unresolvedComplianceCount = complianceDetails?.unresolved_compliance_requests?.length ?? 0;

  // Gate compliance actionability strictly according to renewal state and actionability
  const hasActionableCompliance = Boolean(
    data &&
    data.state !== "NOT_A_SCHOLAR" &&
    data.state !== "SCHOLAR_INACTIVE" &&
    data.renewal &&
    data.renewal.citizen_action_required
  );

  const formatCompactTerm = (term?: string | null) => {
    if (!term) return "";
    const lower = term.trim().toLowerCase();
    if (lower.includes("whole academic year") || lower.includes("full academic year")) {
      return "Full Year";
    }
    return term.trim();
  };

  const periodMeta = data?.current_academic_period
    ? [
        data.current_academic_period.academic_year
          ? (data.current_academic_period.academic_year.startsWith("AY")
              ? data.current_academic_period.academic_year
              : `AY ${data.current_academic_period.academic_year}`)
          : null,
        formatCompactTerm(data.current_academic_period.term),
      ]
        .filter(Boolean)
        .join(" • ")
    : "Next Period";

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? "#0B132B" : "#F8FAFC",
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? "#10B981" : "#059669"}
          colors={["#059669"]}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.backIconCircle,
            isDarkMode && { backgroundColor: "#064E3B", borderColor: "#065F46" },
          ]}
        >
          <IconSymbol
            name="chevron.left"
            size={16}
            color={isDarkMode ? "#34D399" : "#059669"}
          />
        </View>
        <Text style={[styles.backText, isDarkMode && { color: "#34D399" }]}>
          Back to Education Hub
        </Text>
      </TouchableOpacity>

      {/* CLEAN TYPOGRAPHIC HEADER */}
      <View style={styles.headerBlock} accessible={true} accessibilityRole="header">
        <Text style={[styles.headerTitle, isDarkMode && { color: "#F8FAFC" }]}>
          Scholarship Renewal
        </Text>
        <Text
          style={[styles.headerSubtitle, isDarkMode && { color: "#94A3B8" }]}
          numberOfLines={1}
        >
          Manage semestral renewal and document compliance.
        </Text>
      </View>

      {/* LOADING STATE */}
      {loading ? (
        <View style={{ gap: 14 }}>
          {[0, 1].map((idx) => (
            <View
              key={idx}
              style={[
                styles.card,
                isDarkMode && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
                },
                { gap: 14 },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleGroup}>
                  <Skeleton width={40} height={40} borderRadius={12} />
                  <Skeleton width={144} height={16} borderRadius={5} />
                </View>
                <Skeleton width={88} height={22} borderRadius={6} />
              </View>
              <Skeleton width="86%" height={13} borderRadius={5} />
              <Skeleton width="100%" height={42} borderRadius={10} />
            </View>
          ))}
        </View>
      ) : error ? (
        /* ERROR STATE */
        <View
          style={[
            styles.centerContainer,
            isDarkMode && { backgroundColor: "#1C2541", borderColor: "#3A506B" },
          ]}
        >
          <IconSymbol
            name="exclamationmark.triangle.fill"
            size={36}
            color="#EF4444"
          />
          <Text style={styles.errorTitle}>Unable to Load Renewal</Text>
          <Text style={[styles.errorText, isDarkMode && { color: "#CBD5E1" }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, isDarkMode && { backgroundColor: "#10B981" }]}
            onPress={loadData}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : data ? (
        <>
          {/* PRIMARY CARD 1: RENEWAL APPLICATION */}
          <View
            style={[
              styles.card,
              isDarkMode && {
                backgroundColor: "#1C2541",
                borderColor: "#3A506B",
              },
            ]}
          >
            {/* Top Row: 40x40 Icon Badge + Title + Status Pill */}
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <View
                  style={[
                    styles.iconBadge,
                    isDarkMode && { backgroundColor: "#064E3B", borderColor: "#065F46" },
                  ]}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color={isDarkMode ? "#10B981" : "#059669"}
                  />
                </View>
                <Text
                  style={[styles.cardTitle, isDarkMode && { color: "#F8FAFC" }]}
                  numberOfLines={1}
                >
                  Renewal Application
                </Text>
              </View>

              {data.state === "RENEWAL_AVAILABLE" ? (
                <View
                  style={[
                    styles.successBadge,
                    isDarkMode && { backgroundColor: "#064E3B", borderColor: "#065F46" },
                  ]}
                >
                  <Text style={[styles.successBadgeText, isDarkMode && { color: "#34D399" }]}>
                    Renewal Available
                  </Text>
                </View>
              ) : data.state === "RENEWAL_EXISTS" ? (
                <View
                  style={[
                    styles.recBadge,
                    isDarkMode && { backgroundColor: "#10B981" },
                  ]}
                >
                  <Text style={styles.recBadgeText}>
                    {data.renewal?.renewal_status === "Completed"
                      ? "Completed"
                      : data.renewal?.renewal_status === "For Certificate"
                        ? "For Certificate"
                        : data.renewal?.renewal_status || "Submitted"}
                  </Text>
                </View>
              ) : data.state === "RENEWAL_NOT_OPEN" ? (
                <View
                  style={[
                    styles.warningBadge,
                    isDarkMode && { backgroundColor: "#78350F", borderColor: "#92400E" },
                  ]}
                >
                  <Text style={[styles.warningBadgeText, isDarkMode && { color: "#FDE68A" }]}>
                    Window Closed
                  </Text>
                </View>
              ) : data.state === "SCHOLAR_INACTIVE" ? (
                <View
                  style={[
                    styles.warningBadge,
                    isDarkMode && { backgroundColor: "#7F1D1D", borderColor: "#991B1B" },
                  ]}
                >
                  <Text style={[styles.warningBadgeText, isDarkMode && { color: "#FCA5A5" }]}>
                    Scholar Inactive
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.neutralBadge,
                    isDarkMode && { backgroundColor: "#1E293B", borderColor: "#334155" },
                  ]}
                >
                  <Text style={[styles.neutralBadgeText, isDarkMode && { color: "#94A3B8" }]}>
                    Not a Scholar
                  </Text>
                </View>
              )}
            </View>

            {/* Body */}
            <Text
              style={[styles.cardSub, isDarkMode && { color: "#CBD5E1" }]}
              numberOfLines={2}
            >
              {data.state === "NOT_A_SCHOLAR"
                ? "Scholarship renewal is exclusively available to verified scholars."
                : "Submit enrollment and grade requirements for the upcoming term."}
            </Text>

            <Text
              style={[styles.cardMetaLine, isDarkMode && { color: "#94A3B8" }]}
              numberOfLines={1}
            >
              {periodMeta}
            </Text>

            {/* Action Button */}
            {data.state === "NOT_A_SCHOLAR" ? (
              <View
                style={[
                  styles.primaryActionBtn,
                  {
                    backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                    borderColor: isDarkMode ? "#334155" : "#CBD5E1",
                    borderWidth: 1,
                    opacity: 0.85,
                  },
                ]}
              >
                <IconSymbol name="lock.fill" size={13} color={isDarkMode ? "#94A3B8" : "#64748B"} />
                <Text style={[styles.primaryActionBtnText, { color: isDarkMode ? "#94A3B8" : "#64748B" }]}>
                  Renewal Restricted (Scholars Only)
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.primaryActionBtn,
                  isDarkMode && { backgroundColor: "#10B981" },
                ]}
                onPress={() => router.push("/education/renewal/application" as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionBtnText}>View Renewal Application →</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* SECONDARY CARD 2: COMPLIANCE */}
          <View
            style={[
              styles.card,
              isDarkMode && {
                backgroundColor: "#1C2541",
                borderColor: "#3A506B",
              },
            ]}
          >
            {/* Top Row: 40x40 Icon Badge + Title + Status Pill */}
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <View
                  style={[
                    styles.iconBadge,
                    hasActionableCompliance && styles.iconBadgeWarning,
                    isDarkMode && (hasActionableCompliance
                      ? { backgroundColor: "#451A03", borderColor: "#92400E" }
                      : { backgroundColor: "#064E3B", borderColor: "#065F46" }),
                  ]}
                >
                  <Ionicons
                    name={hasActionableCompliance ? "alert-circle-outline" : "shield-checkmark-outline"}
                    size={20}
                    color={
                      hasActionableCompliance
                        ? (isDarkMode ? "#FBBF24" : "#D97706")
                        : (isDarkMode ? "#10B981" : "#059669")
                    }
                  />
                </View>
                <Text
                  style={[styles.cardTitle, isDarkMode && { color: "#F8FAFC" }]}
                  numberOfLines={1}
                >
                  Compliance
                </Text>
              </View>

              {hasActionableCompliance ? (
                <View
                  style={[
                    styles.warningBadge,
                    isDarkMode && { backgroundColor: "#78350F", borderColor: "#92400E" },
                  ]}
                >
                  <Text
                    style={[
                      styles.warningBadgeText,
                      isDarkMode && { color: "#FDE68A" },
                    ]}
                  >
                    {unresolvedComplianceCount > 0
                      ? `${unresolvedComplianceCount} Action Required`
                      : "Action Required"}
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.successBadge,
                    isDarkMode && { backgroundColor: "#064E3B", borderColor: "#065F46" },
                  ]}
                >
                  <Text
                    style={[
                      styles.successBadgeText,
                      isDarkMode && { color: "#34D399" },
                    ]}
                  >
                    All Clear
                  </Text>
                </View>
              )}
            </View>

            {/* Body */}
            <Text
              style={[
                styles.cardSub,
                !hasActionableCompliance && { marginBottom: 0 },
                isDarkMode && { color: "#CBD5E1" },
              ]}
              numberOfLines={2}
            >
              {hasActionableCompliance
                ? `You have ${unresolvedComplianceCount > 0 ? unresolvedComplianceCount : 1} pending document correction${unresolvedComplianceCount > 1 ? "s" : ""} to submit.`
                : "No pending document corrections required."}
            </Text>

            {hasActionableCompliance ? (
              <>
                <View style={[styles.cardDivider, isDarkMode && { backgroundColor: "#293548" }]} />
                <TouchableOpacity
                  style={styles.reviewLinkRow}
                  onPress={() => router.push("/education/renewal/compliance" as any)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.reviewLinkText,
                      isDarkMode && { color: "#34D399" },
                    ]}
                  >
                    Review Compliance →
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}
