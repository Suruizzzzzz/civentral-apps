import { Ionicons } from "@expo/vector-icons";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safeGoBack } from "@/src/utils";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import { usePressLock } from "@/src/hooks/usePressLock";
import {
  CitizenRenewalOverview,
  fetchCitizenRenewalOverview,
} from "./api/renewalApi";
import { RenewalStatusBottomSheet } from "./components/RenewalStatusBottomSheet";
import { styles } from "./styles/ScholarshipRenewal.styles";

export function ScholarshipRenewalScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { runWithLock } = usePressLock();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CitizenRenewalOverview | null>(null);
  const [showStatusSheet, setShowStatusSheet] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const overview = await fetchCitizenRenewalOverview();
      setData(overview);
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

  const isNotScholar = !loading && data?.state === "NOT_A_SCHOLAR";

  const needsDocumentAction = Boolean(
    data?.renewal?.citizen_action_required ||
      data?.renewal?.renewal_status === "For Compliance" ||
      data?.renewal?.renewal_status === "Returned"
  );
  const shouldOpenStatusSheet =
    data?.state === "RENEWAL_EXISTS" &&
    Boolean(data?.renewal) &&
    !needsDocumentAction;

  const handleViewRenewalPress = () => {
    if (shouldOpenStatusSheet) {
      setShowStatusSheet(true);
      return;
    }
    runWithLock(() => router.push("/education/renewal/application" as any));
  };

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        {
          flexGrow: 1,
          paddingBottom: isNotScholar
            ? Math.max(insets.bottom + 72, 80)
            : Math.max(insets.bottom + 124, 136),
        },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? "#0B132B" : "#F8FAFC",
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? "#BFDBFE" : "#1E3A8A"}
          colors={["#1E3A8A"]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Education Hub"
        onPress={() => safeGoBack(router, "/education")}
        title={isNotScholar ? undefined : "Scholarship Renewal"}
        subtitle={
          isNotScholar
            ? undefined
            : "Manage semestral renewal and document compliance."
        }
        containerStyle={{ marginBottom: 16 }}
      />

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
            style={[styles.retryBtn, isDarkMode && { backgroundColor: "#1E3A8A" }]}
            onPress={loadData}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : data && data.state === "NOT_A_SCHOLAR" ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingBottom: 24,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: isDarkMode ? "#172554" : "#EFF6FF",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <IconSymbol
              name="lock.fill"
              size={24}
              color={isDarkMode ? "#BFDBFE" : "#1E3A8A"}
            />
          </View>

          <Text
            style={{
              fontSize: 19,
              fontWeight: "700",
              color: isDarkMode ? "#F8FAFC" : "#0F172A",
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            Scholars Only
          </Text>

          <Text
            style={{
              fontSize: 14,
              lineHeight: 21,
              color: isDarkMode ? "#94A3B8" : "#64748B",
              textAlign: "center",
              maxWidth: 290,
              marginBottom: 22,
            }}
          >
            Scholarship renewal is exclusively available to verified scholars. Apply for a scholarship first to unlock semestral renewals.
          </Text>

          <TouchableOpacity
            style={{
              backgroundColor: "#1E3A8A",
              height: 48,
              borderRadius: 12,
              paddingHorizontal: 24,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
            onPress={() =>
              runWithLock(() =>
                router.push("/education/new-applicant/browse-scholarships" as any)
              )
            }
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Browse Available Scholarships"
          >
            <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "700" }}>
              Browse Available Scholarships
            </Text>
            <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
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
                    isDarkMode && { backgroundColor: "#172554", borderColor: "#1E3A8A" },
                  ]}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color={isDarkMode ? "#BFDBFE" : "#1E3A8A"}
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
                    isDarkMode && { backgroundColor: "#1E3A8A" },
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
              style={[styles.cardSub, { marginBottom: 12 }, isDarkMode && { color: "#CBD5E1" }]}
              numberOfLines={2}
            >
              {data.state === "NOT_A_SCHOLAR"
                ? "Scholarship renewal is exclusively available to verified scholars."
                : "Submit enrollment and grade requirements for the upcoming term."}
            </Text>

            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? "#293548" : "#F1F5F9",
                paddingTop: 10,
                marginBottom: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: isDarkMode ? "#94A3B8" : "#64748B" }}>
                Period
              </Text>
              <Text
                style={{ fontSize: 12, fontWeight: "600", color: isDarkMode ? "#E2E8F0" : "#334155" }}
                numberOfLines={1}
              >
                {periodMeta}
              </Text>
            </View>

              <TouchableOpacity
                style={[
                  styles.primaryActionBtn,
                  isDarkMode && { backgroundColor: "#1E3A8A" },
                ]}
                onPress={handleViewRenewalPress}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionBtnText}>View Renewal Application →</Text>
              </TouchableOpacity>
          </View>
        </>
      ) : null}
    </ScrollView>
    <RenewalStatusBottomSheet
      visible={showStatusSheet}
      overview={data}
      isDarkMode={isDarkMode}
      onClose={() => setShowStatusSheet(false)}
    />
    </SharedAxisZView>
  );
}
