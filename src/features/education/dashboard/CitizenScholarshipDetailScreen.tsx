import React, { useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { ChevronLeft } from "lucide-react-native";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useEducationTheme } from "../styles/common.styles";
import { formatDate, safeGoBack, sanitizeErrorMessage } from "@/src/utils";
import {
  formatGrantTimeWindow,
  GrantClaimVoucherData,
  GrantClaimVoucherSheet,
} from "../grant/components/GrantClaimVoucherSheet";
import { styles } from "./styles/CitizenScholarshipDetail.styles";

import {
  computeRecordMetadata,
  resolveMatchedRelease,
  useScholarshipDetailData,
} from "./details";

interface SpecRowItem {
  label: string;
  value: string;
  isMono?: boolean;
}

export function CitizenScholarshipDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    recordType?: "Application" | "Grant" | "Renewal";
    recordId?: string;
    code?: string;
    id?: string;
    release_code?: string;
    grant_release_id?: string;
    academicPeriod?: string;
    status?: string;
  }>();

  const activeRecordType: "Application" | "Grant" | "Renewal" =
    params.recordType === "Grant" || params.recordType === "Renewal"
      ? params.recordType
      : "Application";

  const { isDarkMode, isNeutralDark, palette, card, primaryBtn, primaryBtnText, badge, badgeText } =
    useEducationTheme();
  const insets = useSafeAreaInsets();

  const {
    isLoading,
    setIsLoading,
    refreshing,
    error,
    dashboardData,
    renewalOverview,
    grantOverview,
    grantReleases,
    loadAllData,
    onRefresh,
  } = useScholarshipDetailData();

  const scholar = dashboardData?.scholar;
  const scholarship = dashboardData?.scholarship;
  const academicPeriod = dashboardData?.academic_period;
  const application = dashboardData?.application;

  const renewalItem = renewalOverview?.renewal;
  const grantApp = grantOverview?.application;

  const {
    matchedRelease,
    targetCleanCode,
    isExplicitRelease,
  } = useMemo(
    () => resolveMatchedRelease(grantReleases, params),
    [grantReleases, params]
  );

  const effectiveReleaseStatus =
    matchedRelease?.release_status || (isExplicitRelease ? (params.status || "Completed") : null);

  const effectiveGrantStatus = isExplicitRelease
    ? (effectiveReleaseStatus || "Completed")
    : (grantApp?.grant_status || params.status || "Draft");

  const renewalPeriodStr = renewalOverview?.renewal_period
    ? `AY ${renewalOverview.renewal_period.academic_year} — ${renewalOverview.renewal_period.term}`
    : renewalOverview?.current_academic_period
      ? `AY ${renewalOverview.current_academic_period.academic_year} — ${renewalOverview.current_academic_period.term}`
      : "—";

  const {
    recordBadgeConfig,
    recordReference,
    recordPeriod,
  } = useMemo(
    () =>
      computeRecordMetadata({
        activeRecordType,
        application,
        scholar,
        scholarship,
        academicPeriod,
        params,
        effectiveGrantStatus,
        isExplicitRelease,
        matchedRelease,
        targetCleanCode,
        grantApp,
        renewalItem,
        renewalPeriodStr,
      }),
    [
      activeRecordType,
      application,
      scholar,
      scholarship,
      academicPeriod,
      params,
      effectiveGrantStatus,
      isExplicitRelease,
      matchedRelease,
      targetCleanCode,
      grantApp,
      renewalItem,
      renewalPeriodStr,
    ]
  );

  const isApplicationDisapproved = Boolean(
    !scholar &&
      (application?.application_status === "Disapproved" ||
        application?.application_status?.toLowerCase() === "rejected")
  );

  const specRows: SpecRowItem[] = useMemo(() => {
    if (activeRecordType === "Grant") {
      const partnerName =
        matchedRelease?.components?.find((c) => c.institutional_payment?.partner_school_name)
          ?.institutional_payment?.partner_school_name ||
        grantApp?.institution_name ||
        "City Partner Educational Institution";
      const dateStr = isExplicitRelease
        ? formatDate(
            matchedRelease?.components?.[0]?.released_at || grantApp?.submitted_at,
            "—"
          )
        : formatDate(grantApp?.submitted_at, "—");

      return [
        { label: "Program Name", value: scholarship?.program_name || "Academic Scholarship" },
        { label: "Grant Reference", value: recordReference, isMono: true },
        { label: "Partner Institution", value: partnerName },
        { label: "Academic Period", value: recordPeriod },
        { label: "Grant Status", value: effectiveGrantStatus },
        { label: isExplicitRelease ? "Disbursed Date" : "Submitted Date", value: dateStr },
      ];
    }

    if (activeRecordType === "Renewal") {
      return [
        { label: "Program Name", value: scholarship?.program_name || "Academic Scholarship" },
        { label: "Renewal Reference", value: renewalItem?.renewal_code || recordReference, isMono: true },
        { label: "Academic Period", value: recordPeriod },
        { label: "Renewal Status", value: renewalItem?.renewal_status || params.status || "Active" },
        { label: "Submitted Date", value: formatDate(renewalItem?.submitted_at, "—") },
      ];
    }

    return [
      { label: "Program Name", value: scholarship?.program_name || "Academic Scholarship" },
      { label: "Program Code", value: scholarship?.program_code || "—", isMono: true },
      {
        label: scholar ? "Scholar Status" : "Application Status",
        value: isApplicationDisapproved
          ? "Disapproved"
          : scholar?.scholar_status || application?.application_status || "Active",
      },
      {
        label: scholar ? "Scholar Code" : "Application Code",
        value: scholar?.scholar_code || application?.application_code || recordReference || "—",
        isMono: true,
      },
      {
        label: "Academic Period",
        value: academicPeriod
          ? `${academicPeriod.academic_year || "AY 2026-2027"} (${academicPeriod.term || "Whole Academic Year"})`
          : recordPeriod,
      },
      {
        label: "Education Category",
        value: scholarship?.category_name || "Senior High School / Tertiary",
      },
      {
        label: "Date Admitted",
        value: scholar?.admitted_at
          ? formatDate(scholar.admitted_at, "—")
          : isApplicationDisapproved
            ? "Not Admitted (Disapproved)"
            : "Pending Admission",
      },
    ];
  }, [
    activeRecordType,
    scholarship,
    scholar,
    application,
    academicPeriod,
    recordReference,
    recordPeriod,
    isApplicationDisapproved,
    matchedRelease,
    grantApp,
    isExplicitRelease,
    effectiveGrantStatus,
    renewalItem,
    params.status,
  ]);

  const eyebrowLabel =
    activeRecordType === "Grant"
      ? "GRANT RECORD"
      : activeRecordType === "Renewal"
        ? "RENEWAL RECORD"
        : "SCHOLARSHIP RECORD";

  const summarySubtitle = [scholarship?.category_name, recordPeriod]
    .filter(Boolean)
    .join(" • ");

  const [activeVoucher, setActiveVoucher] = useState<GrantClaimVoucherData | null>(null);

  const f2fComponent =
    activeRecordType === "Grant"
      ? matchedRelease?.components?.find(
          (c) => c.release_method === "Face-to-Face" && c.f2f_schedule
        )
      : undefined;
  const hasF2FVoucher = Boolean(f2fComponent);

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: palette.bg,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isNeutralDark ? palette.accent : isDarkMode ? "#A78BFA" : "#7C3AED"}
          colors={[isNeutralDark ? palette.accentFill : "#7C3AED"]}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => safeGoBack(router, "/education/dashboard")}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft
          size={16}
          color={palette.accent}
        />
        <Text style={[styles.backText, isDarkMode && { color: palette.accent }]}>
          Back
        </Text>
      </TouchableOpacity>

      {/* ERROR STATE */}
      {error ? (
        <View
          style={[
            styles.specCard,
            {
              borderColor: "#EF4444",
              padding: 16,
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : "#18181B") : "#FEF2F2",
            },
          ]}
        >
          <Text
            style={{
              color: "#EF4444",
              fontSize: 15,
              fontWeight: "600",
              marginBottom: 6,
            }}
          >
            Unable to load scholarship details.
          </Text>
          <Text
            style={{
              color: isDarkMode ? palette.textMuted : "#475569",
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            {sanitizeErrorMessage(error, "Unable to load scholarship details.")}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 8,
              alignSelf: "flex-start",
            }}
            onPress={() => {
              setIsLoading(true);
              loadAllData();
            }}
          >
            <Text style={{ color: palette.accentText, fontWeight: "700", fontSize: 12 }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={{ gap: 16 }}>
          {/* Clean Editorial Header Skeleton */}
          <View style={styles.headerBlock}>
            <View style={styles.headerEyebrowRow}>
              <Skeleton width={114} height={11} borderRadius={4} />
              <Skeleton width={98} height={20} borderRadius={6} />
            </View>
            <Skeleton width="78%" height={24} borderRadius={6} />
            <Skeleton width="58%" height={14} borderRadius={5} />
          </View>

          {/* Single Scholarship Overview Key-Value Specification Card Skeleton */}
          <View
            style={[
              styles.specCard,
              isDarkMode && (isNeutralDark ? card : { backgroundColor: "#18181B", borderColor: "#27272A" }),
              { padding: 16, gap: 12 },
            ]}
          >
            <Skeleton width={156} height={16} borderRadius={5} />
            {[
              { label: 94, value: 132 },
              { label: 86, value: 118 },
              { label: 108, value: 144 },
              { label: 78, value: 112 },
              { label: 96, value: 126 },
              { label: 88, value: 104 },
            ].map((row, idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingVertical: 10,
                  borderTopWidth: 1,
                  borderTopColor: isDarkMode ? (isNeutralDark ? palette.divider : "#27272A") : "#E2E8F0",
                }}
              >
                <Skeleton width={row.label} height={13} borderRadius={4} />
                <Skeleton width={row.value} height={13} borderRadius={4} />
              </View>
            ))}
          </View>
        </View>
      ) : (
        <>
          {/* TOP SUMMARY HEADER */}
          <View style={styles.headerBlock}>
            <View style={styles.headerEyebrowRow}>
              <Text
                style={[
                  styles.headerEyebrow,
                  isDarkMode && { color: isNeutralDark ? palette.accent : "#A78BFA" },
                ]}
              >
                {eyebrowLabel}
              </Text>
              <View
                style={[
                  styles.headerStatusBadge,
                  isDarkMode &&
                    (isNeutralDark ? badge : { backgroundColor: "#2E1065", borderColor: "#5B21B6" }),
                ]}
              >
                <Text
                  style={[
                    styles.headerStatusBadgeText,
                    isDarkMode &&
                      (isNeutralDark ? badgeText : { color: "#A78BFA" }),
                  ]}
                >
                  {recordBadgeConfig.label.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={[styles.headerTitle, isDarkMode && { color: palette.text }]}>
              {scholarship?.program_name || "Academic Scholarship Program"}
            </Text>
            {summarySubtitle ? (
              <Text style={[styles.headerSub, isDarkMode && { color: palette.textMuted }]}>
                {summarySubtitle}
              </Text>
            ) : null}
          </View>

          {/* EDITORIAL KEY-VALUE SPECIFICATION CARD */}
          <View
            style={[
              styles.specCard,
              isDarkMode && card,
            ]}
          >
            {specRows.map((row, index) => {
              const isLast = index === specRows.length - 1;
              return (
                <View
                  key={row.label}
                  style={[
                    styles.specRow,
                    isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : "#293548" },
                    isLast && styles.specRowLast,
                  ]}
                >
                  <Text style={[styles.specLabel, isDarkMode && { color: palette.textMuted }]}>
                    {row.label}
                  </Text>
                  <Text
                    style={[
                      styles.specValue,
                      isDarkMode && { color: palette.text },
                      row.isMono && [
                        styles.specValueMono,
                        { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", fontSize: 13 },
                      ],
                    ]}
                  >
                    {row.value}
                  </Text>
                </View>
              );
            })}
          </View>

          {hasF2FVoucher ? (
            <TouchableOpacity
              style={[
                styles.specActionBtn,
                isDarkMode && primaryBtn,
              ]}
              onPress={() => {
                if (!f2fComponent?.f2f_schedule || !matchedRelease) return;
                const sched = f2fComponent.f2f_schedule;
                const qrVal =
                  sched.qr_claim_payload ||
                  sched.claim_reference ||
                  matchedRelease.release_code;
                setActiveVoucher({
                  qrValue: String(qrVal),
                  claimRef: sched.claim_reference || null,
                  releaseCode: matchedRelease.release_code || null,
                  claimStatus:
                    sched.claim_status || f2fComponent.component_status || null,
                  isReleased:
                    sched.claim_status === "Released" ||
                    f2fComponent.component_status === "Released",
                  amount: f2fComponent.amount ?? null,
                  venueName: sched.venue_name || null,
                  venueAddress: sched.complete_address || null,
                  releaseDate: sched.release_date || null,
                  timeWindow: formatGrantTimeWindow(
                    sched.start_time,
                    sched.end_time
                  ),
                });
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="View Claim Voucher"
            >
              <Text style={[styles.specActionBtnText, isNeutralDark && primaryBtnText]}>
                View Claim Voucher
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}

      <GrantClaimVoucherSheet
        visible={activeVoucher !== null}
        voucher={activeVoucher}
        isDarkMode={isDarkMode}
        onClose={() => setActiveVoucher(null)}
      />
    </ScrollView>
    </SharedAxisZView>
  );
}
