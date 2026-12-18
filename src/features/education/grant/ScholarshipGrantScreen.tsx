import { Badge } from "@/src/components/ui/Badge";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import { formatCurrency } from "@/src/utils";
import { sanitizeErrorMessage } from "@/src/utils/errorUtils";
import { getStatusBadgeVariant } from "@/src/utils/statusTheme";
import { Ionicons } from "@expo/vector-icons";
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
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
  GrantApplicationDetail,
} from "./api/grantApi";
import {
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from "./api/grantReleaseApi";
import { styles } from "./styles/ScholarshipGrant.styles";

interface GrantHubBackButtonProps {
  onPress: () => void;
  isDarkMode: boolean;
}

function GrantHubBackButton({ onPress, isDarkMode }: GrantHubBackButtonProps) {
  return (
    <TouchableOpacity
      style={styles.backBtn}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel="Back to Education Hub"
    >
      <IconSymbol
        name="chevron.left"
        size={16}
        color={isDarkMode ? "#FB923C" : "#EA580C"}
      />
      <Text
        style={[styles.backText, { color: isDarkMode ? "#FB923C" : "#EA580C" }]}
      >
        Back to Education Hub
      </Text>
    </TouchableOpacity>
  );
}

export default function ScholarshipGrantScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<CitizenGrantOverviewData | null>(
    null,
  );
  const [application, setApplication] = useState<GrantApplicationDetail | null>(
    null,
  );
  const [releases, setReleases] = useState<CitizenGrantReleaseItem[]>([]);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/education" as any);
    }
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [overviewRes, releasesRes] = await Promise.allSettled([
        fetchCitizenGrantOverview(),
        fetchCitizenGrantReleases(),
      ]);

      if (overviewRes.status === "fulfilled") {
        const data = overviewRes.value;
        setOverview(data);
        if (data.has_existing_application && data.application) {
          setApplication(data.application);
        } else {
          setApplication(null);
        }
      } else {
        console.error(
          "[ScholarshipGrantScreen] Overview fetch rejected:",
          overviewRes.reason,
        );
      }

      if (releasesRes.status === "fulfilled") {
        setReleases(releasesRes.value || []);
      } else {
        console.error(
          "[ScholarshipGrantScreen] Releases fetch rejected:",
          releasesRes.reason,
        );
      }
    } catch (err: any) {
      console.error("[ScholarshipGrantScreen] Load overview error:", err);
      Alert.alert(
        "Error",
        sanitizeErrorMessage(
          err?.message,
          "Failed to load grant application context.",
        ),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <View
        style={[styles.container, isDarkMode && { backgroundColor: "#0B132B" }]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 124, 136) },
          ]}
        >
          <GrantHubBackButton onPress={handleGoBack} isDarkMode={isDarkMode} />
          <View style={styles.hubHeaderBlock}>
            <Skeleton width="55%" height={24} borderRadius={7} style={{ marginBottom: 6 }} />
            <Skeleton width="82%" height={14} borderRadius={5} />
          </View>

          <View style={{ gap: 14 }}>
            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.hubCard,
                  isDarkMode && {
                    backgroundColor: "#1C2541",
                    borderColor: "#3A506B",
                  },
                  { gap: 14 },
                ]}
              >
                <View style={styles.hubCardTopRow}>
                  <View style={styles.hubCardTitleGroup}>
                    <Skeleton width={40} height={40} borderRadius={12} />
                    <Skeleton width={136} height={16} borderRadius={5} />
                  </View>
                  <Skeleton width={84} height={22} borderRadius={6} />
                </View>
                <Skeleton width="84%" height={13} borderRadius={5} />
                <Skeleton width="100%" height={42} borderRadius={10} />
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  const currentPeriod = overview?.current_academic_period;

  const grantStatusText =
    application?.grant_status ||
    (application as any)?.status ||
    (application as any)?.application_status ||
    "Not Started";

  // Contextual description for Grant Application card
  const getApplicationCardDescription = () => {
    if (!application) {
      return "Start your educational grant application for the current period.";
    }
    switch (application.grant_status) {
      case "Draft":
        return "Complete your enrollment documents and submit for review.";
      case "Submitted":
      case "Under Review":
      case "For Review":
        return "Your grant application is currently under Secretariat review.";
      case "For Compliance":
        return "Document corrections requested. Resolve via Grant Compliance.";
      case "Approved for Payroll":
      case "Approved":
        return "Approved and queued for municipal payroll release.";
      case "Paid":
      case "Released":
      case "Disbursed":
        return "Educational grant disbursed for the current period.";
      default:
        return `Grant application status: ${application.grant_status}.`;
    }
  };

  const activePeriodId =
    application?.academic_period_id ?? currentPeriod?.academic_period_id;
  const activeYear = (
    application?.academic_year ??
    currentPeriod?.academic_year ??
    ""
  ).trim();
  const activeTerm = (
    application?.academic_term ??
    currentPeriod?.term ??
    ""
  ).trim();

  const normalizeAY = (s: string) =>
    s.replace(/^AY\s*/i, "").trim().toLowerCase();
  const normalizeTerm = (s: string) => s.trim().toLowerCase();

  const isIntakeOrReviewStage =
    !application ||
    [
      "Draft",
      "Submitted",
      "For Review",
      "Under Review",
      "For Compliance",
    ].includes(application.grant_status);

  const isDisbursementStage =
    Boolean(application) &&
    [
      "Approved for Payroll",
      "Approved",
      "Processing",
      "Ready for Processing",
      "Disbursed",
      "Released",
      "Paid",
    ].includes(application?.grant_status || "");

  const currentPeriodReleases = releases.filter((r) => {
    if (r.academic_period_id && activePeriodId) {
      return Number(r.academic_period_id) === Number(activePeriodId);
    }
    if (activeYear && activeTerm && r.academic_year && r.academic_term) {
      return (
        normalizeAY(r.academic_year) === normalizeAY(activeYear) &&
        normalizeTerm(r.academic_term) === normalizeTerm(activeTerm)
      );
    }
    if (r.is_current_period !== undefined) {
      return Boolean(r.is_current_period);
    }
    return false;
  });

  const f2fItem =
    !isIntakeOrReviewStage && isDisbursementStage
      ? currentPeriodReleases
          .flatMap((r) =>
            r.components.map((c) => ({ release: r, component: c })),
          )
          .find((x) => x.component.release_method === "Face-to-Face")
      : undefined;

  const hasF2FVoucher = Boolean(f2fItem);
  const f2fSchedule = f2fItem?.component.f2f_schedule;
  const isVoucherClaimed =
    f2fSchedule?.claim_status === "Released" ||
    f2fItem?.component.component_status === "Released";

  const handleOpenVoucher = () => {
    const navParams = f2fItem
      ? {
          release_code: f2fItem.release.release_code,
          grant_release_id: f2fItem.release.grant_release_id
            ? String(f2fItem.release.grant_release_id)
            : undefined,
          component_id: String(f2fItem.component.component_id),
        }
      : undefined;
    try {
      router.push({ pathname: "/education/grant/voucher", params: navParams } as any);
    } catch {
      router.navigate({ pathname: "/education/grant/voucher", params: navParams } as any);
    }
  };

  const handleOpenApplication = () => {
    try {
      router.push("/education/grant/application" as any);
    } catch {
      router.navigate("/education/grant/application" as any);
    }
  };

  const formatCompactTerm = (term?: string | null) => {
    if (!term) return "";
    const lower = term.trim().toLowerCase();
    if (lower.includes("whole academic year") || lower.includes("full academic year")) {
      return "Full Year";
    }
    return term.trim();
  };

  const grantPeriodMeta = currentPeriod
    ? [
        currentPeriod.academic_year
          ? (currentPeriod.academic_year.startsWith("AY")
              ? currentPeriod.academic_year
              : `AY ${currentPeriod.academic_year}`)
          : null,
        formatCompactTerm(currentPeriod.term),
      ]
        .filter(Boolean)
        .join(" • ")
    : "Current Period";
  const grantDocReqMeta = application
    ? application.institution_type === "Private"
      ? "COR + SOA"
      : "COR"
    : null;

  const voucherMetaParts = [
    f2fItem?.component?.amount
      ? formatCurrency(f2fItem.component.amount)
      : null,
    f2fSchedule?.claim_reference || null,
  ].filter(Boolean);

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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? "#FB923C" : "#EA580C"}
            colors={["#EA580C"]}
          />
        }
      >
        <GrantHubBackButton onPress={handleGoBack} isDarkMode={isDarkMode} />

        {/* CLEAN TYPOGRAPHIC HEADER */}
        <View style={styles.hubHeaderBlock} accessible={true} accessibilityRole="header">
          <Text style={[styles.hubHeaderTitle, isDarkMode && { color: "#F8FAFC" }]}>
            Scholarship Grant
          </Text>
          <Text
            style={[styles.hubHeaderSubtitle, isDarkMode && { color: "#94A3B8" }]}
            numberOfLines={1}
          >
            Track grant approval, compliance, and claim vouchers.
          </Text>
        </View>

        {/* CARD 1: GRANT APPLICATION */}
        <TouchableOpacity
          style={[
            styles.hubCard,
            isDarkMode && {
              backgroundColor: "#1C2541",
              borderColor: "#3A506B",
            },
          ]}
          onPress={handleOpenApplication}
          activeOpacity={0.85}
        >
          <View style={styles.hubCardTopRow}>
            <View style={styles.hubCardTitleGroup}>
              <View
                style={[
                  styles.hubIconBadge,
                  isDarkMode && { backgroundColor: "#431407", borderColor: "#7C2D12" },
                ]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={isDarkMode ? "#FB923C" : "#EA580C"}
                />
              </View>
              <Text
                style={[styles.hubCardTitle, isDarkMode && { color: "#F8FAFC" }]}
                numberOfLines={1}
              >
                Grant Application
              </Text>
            </View>
            <Badge
              label={grantStatusText}
              variant={getStatusBadgeVariant(grantStatusText)}
            />
          </View>

          <Text
            style={[styles.hubCardDesc, isDarkMode && { color: "#CBD5E1" }]}
            numberOfLines={2}
          >
            {getApplicationCardDescription()}
          </Text>

          <Text
            style={[styles.hubMetaLine, isDarkMode && { color: "#94A3B8" }]}
            numberOfLines={1}
          >
            {[grantPeriodMeta, grantDocReqMeta].filter(Boolean).join(" • ")}
          </Text>

          <View
            style={[
              styles.hubActionBtn,
              isDarkMode && { backgroundColor: "#D97706" },
            ]}
          >
            <Text style={styles.hubActionBtnText}>View Grant Application →</Text>
          </View>
        </TouchableOpacity>

        {/* CARD 2: DISBURSEMENT CLAIM VOUCHER */}
        <TouchableOpacity
          style={[
            styles.hubCard,
            isDarkMode && {
              backgroundColor: "#1C2541",
              borderColor: "#3A506B",
            },
          ]}
          onPress={handleOpenVoucher}
          disabled={!hasF2FVoucher}
          activeOpacity={hasF2FVoucher ? 0.85 : 1}
        >
          <View style={styles.hubCardTopRow}>
            <View style={styles.hubCardTitleGroup}>
              <View
                style={[
                  styles.hubIconBadge,
                  styles.hubIconBadgeAmber,
                  isDarkMode && { backgroundColor: "#451A03", borderColor: "#92400E" },
                ]}
              >
                <Ionicons
                  name="qr-code-outline"
                  size={20}
                  color={isDarkMode ? "#FBBF24" : "#D97706"}
                />
              </View>
              <Text
                style={[styles.hubCardTitle, isDarkMode && { color: "#F8FAFC" }]}
                numberOfLines={1}
              >
                Claim Voucher
              </Text>
            </View>

            {isVoucherClaimed ? (
              <Badge label="CLAIMED" variant="neutral" />
            ) : f2fSchedule?.claim_status === "Ready for Claim" ? (
              <Badge label="READY FOR CLAIM" variant="success" />
            ) : hasF2FVoucher ? (
              <Badge label="SCHEDULED" variant="warning" />
            ) : (
              <Badge label="LOCKED" variant="neutral" />
            )}
          </View>

          <Text
            style={[styles.hubCardDesc, isDarkMode && { color: "#CBD5E1" }]}
            numberOfLines={2}
          >
            {hasF2FVoucher
              ? isVoucherClaimed
                ? "View your official disbursement voucher and payout receipt."
                : "Present your digital QR voucher and student ID at the claim window."
              : "Digital QR voucher unlocks once payroll is approved."}
          </Text>

          <Text
            style={[styles.hubMetaLine, isDarkMode && { color: "#94A3B8" }]}
            numberOfLines={1}
          >
            {voucherMetaParts.length > 0
              ? voucherMetaParts.join(" • ")
              : `${grantPeriodMeta} • Digital QR Voucher`}
          </Text>

          <View
            style={[
              styles.hubActionBtn,
              hasF2FVoucher
                ? [styles.hubActionBtnAmber, isDarkMode && { backgroundColor: "#D97706" }]
                : [
                    styles.hubActionBtnDisabled,
                    isDarkMode && { backgroundColor: "#0F172A", borderColor: "#334155" },
                  ],
            ]}
          >
            <Text
              style={
                hasF2FVoucher
                  ? styles.hubActionBtnText
                  : [styles.hubActionBtnTextDisabled, isDarkMode && { color: "#94A3B8" }]
              }
            >
              {hasF2FVoucher ? "Open Claim Voucher →" : "Available Upon Payroll Approval"}
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export { ScholarshipGrantScreen };

