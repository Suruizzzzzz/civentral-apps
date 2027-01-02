import { ChevronRight, FileText, Lock, TriangleAlert } from "lucide-react-native";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safeGoBack } from "@/src/utils";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { usePressLock } from "@/src/hooks/usePressLock";
import {
  CitizenRenewalOverview,
  fetchCitizenRenewalOverview,
  RENEWAL_WITHDRAWAL_REASONS,
  withdrawCitizenRenewal,
} from "./api/renewalApi";
import { WithdrawApplicationModal } from "../new-applicant/components/WithdrawApplicationModal";
import { RenewalApplicationBottomSheet } from "./components/RenewalApplicationBottomSheet";
import { RenewalStatusBottomSheet } from "./components/RenewalStatusBottomSheet";
import { useEducationTheme } from "../styles/common.styles";
import { styles } from "./styles/ScholarshipRenewal.styles";

export function ScholarshipRenewalScreen() {
  const router = useRouter();
  const {
    isDarkMode,
    isNeutralDark,
    palette,
    bg,
    card,
    primaryBtn,
    primaryBtnText,
    iconTile,
    badge,
    badgeText,
  } = useEducationTheme();
  const insets = useSafeAreaInsets();
  const { runWithLock } = usePressLock();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CitizenRenewalOverview | null>(null);
  const [showApplySheet, setShowApplySheet] = useState<boolean>(false);
  const [showStatusSheet, setShowStatusSheet] = useState<boolean>(false);
  const [isWithdrawModalVisible, setIsWithdrawModalVisible] = useState<boolean>(false);
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);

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

  const isRenewalAvailable = data?.state === "RENEWAL_AVAILABLE";

  const handleViewRenewalPress = () => {
    if (isRenewalAvailable) {
      setShowApplySheet(true);
      return;
    }
    if (shouldOpenStatusSheet) {
      setShowStatusSheet(true);
      return;
    }
    runWithLock(() => router.push("/education/renewal/application" as any));
  };

  const handleOpenWithdrawFromSheet = () => {
    setShowStatusSheet(false);
    setIsWithdrawModalVisible(true);
  };

  const handleConfirmWithdrawal = async (renId: number | string, reason: string) => {
    const idToWithdraw = Number(renId) || data?.renewal?.renewal_id;
    if (!idToWithdraw) return;

    try {
      setIsWithdrawing(true);
      await withdrawCitizenRenewal(idToWithdraw, reason);
      setIsWithdrawModalVisible(false);
      Alert.alert(
        "Renewal Withdrawn",
        "Your scholarship renewal has been withdrawn successfully.",
        [{ text: "OK", onPress: () => void loadData() }]
      );
    } catch (err: any) {
      Alert.alert(
        "Unable to Withdraw Renewal",
        err?.message || "Renewal has already progressed beyond the withdrawal boundary and can no longer be withdrawn."
      );
    } finally {
      setIsWithdrawing(false);
    }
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
      style={bg}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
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
                isDarkMode && card,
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
            isDarkMode && card,
          ]}
        >
          <TriangleAlert
            size={36}
            color="#EF4444"
          />
          <Text style={styles.errorTitle}>Unable to Load Renewal</Text>
          <Text style={[styles.errorText, isDarkMode && { color: palette.textSecondary }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, isDarkMode && primaryBtn]}
            onPress={loadData}
          >
            <Text style={[styles.retryBtnText, isNeutralDark && primaryBtnText]}>Retry</Text>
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
              backgroundColor: palette.accentSurface,
              borderWidth: isNeutralDark ? 1 : 0,
              borderColor: palette.accentBorder,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Lock
              size={24}
              color={palette.accent}
            />
          </View>

          <Text
            style={{
              fontSize: 19,
              fontWeight: "700",
              color: palette.text,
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
              color: palette.textMuted,
              textAlign: "center",
              maxWidth: 290,
              marginBottom: 22,
            }}
          >
            Scholarship renewal is exclusively available to verified scholars. Apply for a scholarship first to unlock semestral renewals.
          </Text>

          <TouchableOpacity
            style={[
              {
                height: 48,
                borderRadius: 12,
                paddingHorizontal: 24,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              },
              primaryBtn,
            ]}
            onPress={() =>
              runWithLock(() =>
                router.push("/education/new-applicant/browse-scholarships" as any)
              )
            }
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Browse Available Scholarships"
          >
            <Text style={[{ fontSize: 14, fontWeight: "700" }, primaryBtnText]}>
              Browse Available Scholarships
            </Text>
            <ChevronRight size={14} color={palette.accentText} />
          </TouchableOpacity>
        </View>
      ) : data ? (
        <>
          {/* PRIMARY CARD 1: RENEWAL APPLICATION */}
          <View
            style={[
              styles.card,
              isDarkMode && card,
            ]}
          >
            {/* Top Row: 40x40 Icon Badge + Title + Status Pill */}
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <View
                  style={[
                    styles.iconBadge,
                    isDarkMode && iconTile,
                  ]}
                >
                  <FileText
                    size={20}
                    color={palette.accent}
                  />
                </View>
                <Text
                  style={[styles.cardTitle, isDarkMode && { color: palette.text }]}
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
                    isDarkMode && (isNeutralDark ? badge : { backgroundColor: "#1E3A8A" }),
                  ]}
                >
                  <Text style={[styles.recBadgeText, isNeutralDark && badgeText]}>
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
                    isDarkMode && {
                      backgroundColor: isNeutralDark ? palette.surfaceAlt : "#1E293B",
                      borderColor: isNeutralDark ? palette.border : "#334155",
                    },
                  ]}
                >
                  <Text style={[styles.neutralBadgeText, isDarkMode && { color: palette.textMuted }]}>
                    Not a Scholar
                  </Text>
                </View>
              )}
            </View>

            {/* Body */}
            <Text
              style={[styles.cardSub, { marginBottom: 12 }, isDarkMode && { color: palette.textSecondary }]}
              numberOfLines={2}
            >
              {data.state === "NOT_A_SCHOLAR"
                ? "Scholarship renewal is exclusively available to verified scholars."
                : "Submit enrollment and grade requirements for the upcoming term."}
            </Text>

            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: isDarkMode ? (isNeutralDark ? palette.divider : "#293548") : "#F1F5F9",
                paddingTop: 10,
                marginBottom: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: palette.textMuted }}>
                Period
              </Text>
              <Text
                style={{ fontSize: 12, fontWeight: "600", color: isDarkMode ? palette.textSecondary : "#334155" }}
                numberOfLines={1}
              >
                {periodMeta}
              </Text>
            </View>

              <TouchableOpacity
                style={[
                  styles.primaryActionBtn,
                  isDarkMode && primaryBtn,
                ]}
                onPress={handleViewRenewalPress}
                activeOpacity={0.8}
              >
                <Text style={[styles.primaryActionBtnText, isNeutralDark && primaryBtnText]}>
                  {isRenewalAvailable
                    ? "Submit Requirements →"
                    : "View Renewal Application →"}
                </Text>
              </TouchableOpacity>
          </View>
        </>
      ) : null}
    </ScrollView>
    <RenewalApplicationBottomSheet
      visible={showApplySheet}
      overview={data}
      isDarkMode={isDarkMode}
      onClose={() => setShowApplySheet(false)}
      onSubmitted={() => {
        void loadData();
      }}
    />
    <RenewalStatusBottomSheet
      visible={showStatusSheet}
      overview={data}
      isDarkMode={isDarkMode}
      onClose={() => setShowStatusSheet(false)}
      onWithdrawPress={handleOpenWithdrawFromSheet}
    />
    <WithdrawApplicationModal
      visible={isWithdrawModalVisible}
      onClose={() => {
        if (!isWithdrawing) setIsWithdrawModalVisible(false);
      }}
      onConfirmWithdraw={handleConfirmWithdrawal}
      applicationTitle={data?.program?.program_name || data?.renewal?.renewal_code}
      applicationId={data?.renewal?.renewal_id}
      isSubmitting={isWithdrawing}
      isDarkMode={isDarkMode}
      title="Withdraw Renewal?"
      description="Are you sure you want to withdraw this renewal application? This action cannot be undone. If the renewal window is still open, you may submit a new renewal application."
      reasons={RENEWAL_WITHDRAWAL_REASONS}
      keepLabel="Keep Renewal"
      confirmLabel="Withdraw Renewal"
    />
    </SharedAxisZView>
  );
}
