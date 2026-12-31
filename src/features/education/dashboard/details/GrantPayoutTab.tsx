import React from "react";
import {
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { AlertCircle, Check, ChevronRight, QrCode } from "lucide-react-native";
import { Badge } from "@/src/components/ui/Badge";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { formatDate } from "@/src/utils";
import { CitizenGrantOverviewData } from "../../grant/api/grantApi";
import {
  CitizenGrantReleaseComponent,
  CitizenGrantReleaseItem,
} from "../../grant/api/grantReleaseApi";
import { styles } from "../styles/CitizenScholarshipDetail.styles";
import { useEducationTheme } from "../../styles/common.styles";

import { getGrantBadgeConfig, getGrantTimelineItems } from "./grantPayoutHelpers";
import { GrantReleaseBreakdownCard } from "./GrantReleaseBreakdownCard";
export interface GrantPayoutTabProps {
  grantOverview: CitizenGrantOverviewData | null;
  grantOverviewLoading?: boolean;
  grantOverviewError?: string | null;
  matchedRelease?: CitizenGrantReleaseItem;
  releaseComponents: CitizenGrantReleaseComponent[];
  effectiveGrantStatus: string;
  releaseAuthorized: number;
  releaseReleased: number;
  releaseRemaining: number;
  isExplicitRelease: boolean;
  targetCleanCode?: string;
  recordReference?: string;
  recordPeriod?: string;
  grantReqText?: string;
  scholarshipProgramName?: string;
  isDarkMode: boolean;
  onOpenVoucher: () => void;
  onOpenApplication?: () => void;
  onRetryGrantOverview?: () => void;
  viewMode?: "overview" | "status" | "full";
}

export function GrantPayoutTab({
  grantOverview,
  grantOverviewLoading = false,
  grantOverviewError = null,
  matchedRelease,
  releaseComponents,
  effectiveGrantStatus,
  releaseAuthorized,
  releaseReleased,
  releaseRemaining,
  isExplicitRelease,
  recordReference = "—",
  recordPeriod = "—",
  grantReqText = "—",
  scholarshipProgramName = "Academic Scholarship",
  isDarkMode: propDark,
  onOpenVoucher,
  onOpenApplication,
  onRetryGrantOverview,
  viewMode = "full",
}: GrantPayoutTabProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const grantApp = grantOverview?.application;
  const isGrantTerminal =
    isExplicitRelease ||
    effectiveGrantStatus === "Completed" ||
    effectiveGrantStatus === "Released" ||
    effectiveGrantStatus === "Disbursed" ||
    effectiveGrantStatus === "Paid" ||
    grantApp?.grant_status === "Completed" ||
    grantApp?.grant_status === "Released" ||
    grantApp?.grant_status === "Disbursed" ||
    grantApp?.grant_status === "Paid";

  const showOverview = viewMode === "overview" || viewMode === "full";
  const showStatus = viewMode === "status" || viewMode === "full";

  const grantBadge = getGrantBadgeConfig(effectiveGrantStatus);
  const grantTimelineSteps = getGrantTimelineItems(grantApp?.grant_status);

  return (
    <View style={{ gap: 16 }}>
      {/* 1. GRANT OVERVIEW CARD */}
      {showOverview && (
        <View
          style={[
            styles.sectionCard,
            isDarkMode && card,
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
            }}
          >
            <Text
              style={[
                styles.sectionTitle,
                isDarkMode && { color: "#F8FAFC" },
                { marginBottom: 0 },
              ]}
            >
              GRANT DETAILS
            </Text>
            <Badge label={grantBadge.label} variant={grantBadge.variant} />
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Program Name
              </Text>
              <Text
                style={[styles.infoValue, isDarkMode && { color: "#F8FAFC" }]}
              >
                {scholarshipProgramName}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Grant Reference
              </Text>
              <Text style={[styles.infoValue, { color: isNeutralDark ? palette.accent : "#0284C7" }]}>
                {recordReference}
              </Text>
            </View>

            <View style={styles.infoRowStacked}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Partner Institution
              </Text>
              <Text
                style={[
                  styles.infoValueStacked,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                {matchedRelease?.components?.find((c) => c.institutional_payment?.partner_school_name)
                  ?.institutional_payment?.partner_school_name ||
                  grantApp?.institution_name ||
                  "City Partner Educational Institution"}{" "}
                ({grantApp?.institution_type || "Accredited"} Institution)
              </Text>
            </View>

            <View style={styles.infoRowStacked}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Academic Period
              </Text>
              <Text
                style={[
                  styles.infoValueStacked,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                {recordPeriod}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Grant Status
              </Text>
              <Text style={[styles.infoValue, { color: "#16A34A" }]}>
                {effectiveGrantStatus}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                Requirements
              </Text>
              <Text
                style={[styles.infoValue, isDarkMode && { color: "#F8FAFC" }]}
              >
                {isExplicitRelease
                  ? "Grant Payroll & Disbursement Schedule"
                  : grantReqText}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, isDarkMode && { color: "#94A3B8" }]}>
                {isExplicitRelease ? "Disbursed Date" : "Submitted Date"}
              </Text>
              <Text
                style={[styles.infoValue, isDarkMode && { color: "#F8FAFC" }]}
              >
                {isExplicitRelease
                  ? formatDate(
                      matchedRelease?.components?.[0]?.released_at || grantApp?.submitted_at,
                      "—"
                    )
                  : formatDate(grantApp?.submitted_at, "—")}
              </Text>
            </View>
          </View>

          {/* VIEW FULL GRANT APPLICATION (NON-TERMINAL ONLY) */}
          {!isGrantTerminal && onOpenApplication && (
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                {
                  backgroundColor: isNeutralDark ? primaryBtn.backgroundColor : "#1E3A8A",
                  shadowColor: isNeutralDark ? "#000000" : "#1E3A8A",
                },
              ]}
              onPress={onOpenApplication}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="View Full Grant Application"
            >
              <Text style={[styles.primaryActionBtnText, isNeutralDark && primaryBtnText]}>
                VIEW FULL GRANT APPLICATION
              </Text>
              <ChevronRight size={16} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <GrantReleaseBreakdownCard
        isDarkMode={isDarkMode}
        showOverview={showOverview}
        isGrantTerminal={isGrantTerminal}
        effectiveGrantStatus={effectiveGrantStatus}
        onOpenVoucher={onOpenVoucher}
        matchedRelease={matchedRelease}
        releaseComponents={releaseComponents}
        releaseAuthorized={releaseAuthorized}
        releaseReleased={releaseReleased}
        releaseRemaining={releaseRemaining}
        isExplicitRelease={isExplicitRelease}
        recordPeriod={recordPeriod}
      />
      {/* 3. GRANT APPLICATION LIFECYCLE TIMELINE (STATUS MODE) */}
      {showStatus && (
        <View
          style={[
            styles.sectionCard,
            isDarkMode && card,
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text
              style={[
                styles.sectionTitle,
                isDarkMode && { color: "#F8FAFC" },
                { marginBottom: 0 },
              ]}
            >
              Current Scholarship Grant
            </Text>
            {grantBadge.label ? (
              <Badge label={grantBadge.label} variant={grantBadge.variant} />
            ) : null}
          </View>

          {grantOverviewLoading ? (
            <View style={{ paddingVertical: 8, gap: 8 }}>
              <Skeleton height={20} borderRadius={6} width="65%" />
              <Skeleton height={14} borderRadius={4} width="85%" />
              <Skeleton height={80} borderRadius={12} width="100%" />
            </View>
          ) : grantOverviewError ? (
            <View style={{ paddingVertical: 6 }}>
              <Text
                style={{
                  color: "#EF4444",
                  fontSize: 13,
                  fontWeight: "600",
                  marginBottom: 8,
                }}
              >
                Unable to load current grant status.
              </Text>
              {onRetryGrantOverview && (
                <TouchableOpacity
                  style={{
                    backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#F1F5F9",
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    alignSelf: "flex-start",
                    borderWidth: 1,
                    borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#334155") : "#CBD5E1",
                  }}
                  onPress={onRetryGrantOverview}
                >
                  <Text
                    style={{
                      color: isDarkMode ? "#F8FAFC" : "#334155",
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    Retry
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : !grantApp ? (
            <View style={{ gap: 8 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: isDarkMode ? "#F8FAFC" : "#0F172A",
                }}
              >
                No Grant Application Yet
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  lineHeight: 18,
                }}
              >
                You have not submitted a scholarship grant application for the
                current academic period.
              </Text>
              {onOpenApplication && (
                <TouchableOpacity
                  style={[
                    styles.primaryActionBtn,
                    {
                      backgroundColor: isNeutralDark ? primaryBtn.backgroundColor : "#1E3A8A",
                      shadowColor: isNeutralDark ? "#000000" : "#1E3A8A",
                      marginTop: 12,
                    },
                  ]}
                  onPress={onOpenApplication}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.primaryActionBtnText, isNeutralDark && primaryBtnText]}>
                    APPLY FOR SCHOLARSHIP GRANT
                  </Text>
                  <ChevronRight size={16} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              {/* Grant Timeline */}
              <View style={{ marginTop: 12 }}>
                {grantTimelineSteps.map((step, idx) => {
                  const isLast = idx === grantTimelineSteps.length - 1;
                  return (
                    <View key={step.title} style={styles.timelineItemRow}>
                      <View style={styles.timelineLeftColumn}>
                        <View
                          style={[
                            styles.timelineIconCircle,
                            step.isCompleted && {
                              backgroundColor: "#16A34A",
                              borderColor: "#16A34A",
                            },
                            step.isCurrent && {
                              backgroundColor: isNeutralDark
                                ? palette.accentSurface
                                : isDarkMode
                                  ? "#2E1065"
                                  : "#FAF5FF",
                              borderColor: isNeutralDark
                                ? palette.accent
                                : isDarkMode
                                  ? "#C084FC"
                                  : "#7E22CE",
                              borderWidth: 2,
                            },
                            step.isWarning && {
                              backgroundColor: "#FEF2F2",
                              borderColor: "#DC2626",
                              borderWidth: 2,
                            },
                          ]}
                        >
                          {step.isCompleted ? (
                            <Check
                              size={12}
                              color="#FFFFFF"
                            />
                          ) : step.isWarning ? (
                            <AlertCircle
                              size={12}
                              color="#DC2626"
                            />
                          ) : step.isCurrent ? (
                            <View
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: isNeutralDark ? palette.accent : "#7E22CE",
                              }}
                            />
                          ) : (
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "700",
                                color: isDarkMode ? "#64748B" : "#94A3B8",
                              }}
                            >
                              {idx + 1}
                            </Text>
                          )}
                        </View>
                        {!isLast && (
                          <View
                            style={[
                              styles.timelineConnectorLine,
                              step.isCompleted && {
                                backgroundColor: "#16A34A",
                              },
                            ]}
                          />
                        )}
                      </View>

                      <View
                        style={[
                          styles.timelineContentCard,
                          step.isCurrent && {
                            backgroundColor: isNeutralDark
                              ? elevated.backgroundColor
                              : isDarkMode
                                ? "#1E1B4B"
                                : "#F5F3FF",
                            borderColor: isNeutralDark
                              ? palette.accentBorder
                              : isDarkMode
                                ? "#4338CA"
                                : "#DDD6FE",
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <View style={styles.timelineContentHeader}>
                          <Text
                            style={[
                              styles.timelineTitle,
                              isDarkMode && { color: "#F8FAFC" },
                            ]}
                          >
                            {step.title}
                          </Text>
                          <Badge
                            label={step.statusLabel}
                            variant={
                              step.isCompleted
                                ? "success"
                                : step.isCurrent
                                  ? "info"
                                  : step.isWarning
                                    ? "warning"
                                    : "neutral"
                            }
                          />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* QR Voucher Shortcut Card */}
              <View
                style={{
                  marginTop: 16,
                  padding: 14,
                  borderRadius: 12,
                  backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : "#0F172A") : "#F8FAFC",
                  borderWidth: 1,
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#334155") : "#E2E8F0",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <QrCode size={18} color={isNeutralDark ? palette.accent : "#EA580C"} />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: isDarkMode ? palette.text : "#0F172A",
                    }}
                  >
                    Disbursement Claim Voucher
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    color: isDarkMode ? palette.textSecondary : "#475569",
                    lineHeight: 17,
                    marginBottom: 10,
                  }}
                >
                  Official digital intake pass for in-person grant disbursements.
                </Text>
                <TouchableOpacity
                  style={[
                    styles.primaryActionBtn,
                    {
                      backgroundColor: isNeutralDark ? primaryBtn.backgroundColor : "#1E3A8A",
                      shadowColor: isNeutralDark ? "#000000" : "#1E3A8A",
                      paddingVertical: 10,
                    },
                  ]}
                  onPress={onOpenVoucher}
                  activeOpacity={0.8}
                >
                  <QrCode size={14} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
                  <Text style={[styles.primaryActionBtnText, { fontSize: 13 }, isNeutralDark && primaryBtnText]}>
                    Open QR Claim Voucher
                  </Text>
                  <ChevronRight size={14} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}
    </View>
  );
}
