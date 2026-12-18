import { formatCurrency } from "@/src/utils";
import { formatDate } from "@/utils/dateUtils";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";

import { Badge } from "@/src/components/ui/Badge";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import { AuthService } from "@/src/services/auth-service";
import {
  CitizenVerificationService,
  CitizenVerificationStatusType,
} from "@/src/services/citizenVerificationService";
import { isApprovedVerificationStatus } from "@/src/features/identity/verification/VerificationStatusGuards";
import {
  CitizenDashboardData,
  fetchCitizenDashboard,
} from "../dashboard/api/scholarshipDashboardApi";
import {
  getScholarshipProgramDetails,
  sanitizeScholarshipProgramContent,
  ScholarshipProgram,
} from "./api/ScholarshipProgramApi";
import { styles } from "./styles/ScholarshipDetails.styles";

interface ApplyCTAState {
  canApply: boolean;
  requiresVerification?: boolean;
  buttonText: string;
  noticeText: string | null;
  isLoadingState?: boolean;
}

function getVerificationBlockedNotice(status: CitizenVerificationStatusType | null): string {
  switch (status) {
    case "Pending":
    case "Under_Review":
      return "Your citizen verification is currently under review. Verified resident status is required before applying for a scholarship.";
    case "Returned_For_Correction":
      return "Your citizen verification requires corrections. Complete verification before applying for a scholarship.";
    case "Rejected":
      return "Your citizen verification was rejected. Please submit a valid verification request before applying for a scholarship.";
    default:
      return "Verified resident status is required before applying for a scholarship. Verify your account to continue.";
  }
}

function computeApplyCTAState(
  program: ScholarshipProgram | null,
  dashboardData: CitizenDashboardData | null,
  isLoading: boolean,
  isLoadingDashboard: boolean,
  dashboardError: boolean = false,
  verificationStatus: CitizenVerificationStatusType | null = null,
  isLoadingVerification: boolean = false,
): ApplyCTAState {
  if (isLoading || isLoadingDashboard || isLoadingVerification) {
    return {
      canApply: false,
      buttonText: "Checking Eligibility...",
      noticeText: null,
      isLoadingState: true,
    };
  }

  if (dashboardError) {
    return {
      canApply: false,
      buttonText: "Unable to Check Eligibility",
      noticeText:
        "Could not verify existing applications. Please check your connection and pull down to refresh.",
    };
  }

  if (!program) {
    return {
      canApply: false,
      buttonText: "Program Unavailable",
      noticeText: "This scholarship program cannot be loaded.",
    };
  }

  // 1. Program Status Check
  if (program.program_status !== "Active") {
    return {
      canApply: false,
      buttonText: "Program Inactive",
      noticeText: "This scholarship program is currently not active.",
    };
  }

  // 2. Active Scholar Check (using actual scholar status / dashboard state)
  const isScholarActive =
    dashboardData?.state === "ACTIVE_SCHOLAR" ||
    dashboardData?.state === "ACTIVE_GRANT" ||
    dashboardData?.state === "SCHOLAR_WITHOUT_GRANT" ||
    (dashboardData?.scholar &&
      (dashboardData.scholar.scholar_status === "Active" ||
        dashboardData.scholar.scholar_status === "Enrolled"));

  if (isScholarActive) {
    return {
      canApply: false,
      buttonText: "Already an Active Scholar",
      noticeText:
        "Citizens with an active scholarship are not eligible for new applications.",
    };
  }

  // 3. Application In Progress / Duplicate Application Check
  const existingApp = dashboardData?.application;
  const isAppInProgressState =
    dashboardData?.state === "APPLICATION_IN_PROGRESS";

  if (existingApp || isAppInProgressState) {
    const appStatus = existingApp?.application_status || "In Progress";
    // Terminal statuses that do NOT block:

    const isTerminalStatus = [
      "Rejected",
      "Disapproved",
      "Withdrawn",
      "Cancelled",
    ].includes(appStatus);

    if (!isTerminalStatus) {
      const appliedProgramName = dashboardData?.scholarship?.program_name;
      const isOtherProgram = dashboardData?.scholarship?.program_id !== program.program_id;
      return {
        canApply: false,
        buttonText: `Already Applied (${appStatus})`,
        noticeText: isOtherProgram
          ? `You have an active application (${dashboardData?.application?.application_code}) under "${appliedProgramName}". Citizens may only have one active application.`
          : `You already have an active application with status "${appStatus}".`,
      };
    }
  }

  // 4. Application Period Check
  const period =
    program.application_period ||
    (program.application_periods && program.application_periods[0]);


  if (!period) {
    return {
      canApply: false,
      buttonText: "No Active Application Period",
      noticeText:
        "There is currently no application period scheduled for this program.",
    };
  }

  // Authoritative backend status check first
  const periodStatus = (period.status || "").toLowerCase();

  if (periodStatus === "closed") {
    return {
      canApply: false,
      buttonText: "Application Period Closed",
      noticeText: "The application period for this scholarship has closed.",
    };
  }

  if (periodStatus === "scheduled" || periodStatus === "upcoming") {
    return {
      canApply: false,
      buttonText: "Application Opening Soon",
      noticeText: `Opening Date: ${formatDate(period.opening_date, "TBA")}`,
    };
  }

  // Fallback to client-side date window check if status is open or not explicitly set
  if (period.opening_date && period.closing_date) {
    const now = new Date();
    const openDate = new Date(`${period.opening_date}T00:00:00`);
    const closeDate = new Date(`${period.closing_date}T23:59:59`);

    if (now < openDate) {
      return {
        canApply: false,
        buttonText: "Application Opening Soon",
        noticeText: `Opening Date: ${formatDate(period.opening_date, "—")}`,
      };
    }

    if (now > closeDate) {
      return {
        canApply: false,
        buttonText: "Application Period Closed",
        noticeText: `The application period ended on ${formatDate(period.closing_date, "—")}.`,
      };
    }
  }

  // 5. Verified Resident Requirement Gate
  if (!isApprovedVerificationStatus(verificationStatus)) {
    return {
      canApply: false,
      requiresVerification: true,
      buttonText: "Verify Account to Apply",
      noticeText: getVerificationBlockedNotice(verificationStatus),
    };
  }

  // Open & Allowed!
  return {
    canApply: true,
    buttonText: "Apply for Scholarship",
    noticeText: "Application period is currently open.",
  };
}

export function ScholarshipDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    program_id?: string;
    period_id?: string;
    source?: string;
  }>();
  const programId = params.program_id ? parseInt(params.program_id, 10) : null;
  const periodId = params.period_id ? String(params.period_id).trim() : undefined;
  const isDashboardSource = params.source === "dashboard";

  const { isDarkMode } = useTheme();

  const [program, setProgram] = useState<ScholarshipProgram | null>(null);
  const [dashboardData, setDashboardData] =
    useState<CitizenDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState(false);
  const [verificationStatus, setVerificationStatus] =
    useState<CitizenVerificationStatusType | null>(null);
  const [isLoadingVerification, setIsLoadingVerification] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVerification = useCallback(async () => {
    try {
      setIsLoadingVerification(true);
      const user = AuthService.getCurrentUser();
      const res = await CitizenVerificationService.getVerificationStatus(
        user?.citizen_user_id,
        user?.email,
      );
      setVerificationStatus(
        res?.verification_status || (res?.is_verified ? "Approved" : "Not_Submitted"),
      );
    } catch {
      setVerificationStatus("Not_Submitted");
    } finally {
      setIsLoadingVerification(false);
    }
  }, []);

  const loadDetails = useCallback(async () => {
    if (!programId) {
      setError("No scholarship program selected.");
      setIsLoading(false);
      setIsLoadingDashboard(false);
      setIsLoadingVerification(false);
      return;
    }

    loadVerification();

    try {
      setError(null);
      const data = await getScholarshipProgramDetails(
        programId,
        periodId ? { period_id: periodId } : undefined
      );
      if (!data) {
        setError("Scholarship program not found.");
      } else {
        setProgram(sanitizeScholarshipProgramContent(data));
      }
    } catch (err: any) {
      console.error("[ScholarshipDetailsScreen] fetch error:", err);
      setError("Unable to load scholarship details.");
    } finally {
      setIsLoading(false);
    }

    try {
      setDashboardError(false);
      const dash = await fetchCitizenDashboard();
      setDashboardData(dash);
    } catch (dashErr) {
      console.warn(
        "[ScholarshipDetailsScreen] dashboard fetch error:",
        dashErr,
      );
      setDashboardError(true);
    } finally {
      setIsLoadingDashboard(false);
      setRefreshing(false);
    }
  }, [programId, periodId, loadVerification]);

  useEffect(() => {
    void Promise.resolve().then(() => loadDetails());
  }, [loadDetails]);

  useFocusEffect(
    useCallback(() => {
      loadVerification();
    }, [loadVerification]),
  );

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setIsLoadingDashboard(true);
    loadDetails();
  }, [loadDetails]);

  const ctaState = computeApplyCTAState(
    program,
    dashboardData,
    isLoading,
    isLoadingDashboard,
    dashboardError,
    verificationStatus,
    isLoadingVerification,
  );

  const handleVerifyPress = () => {
    router.push("/(auth)/verify-citizen" as any);
  };

  const handleApplyPress = () => {
    if (!programId) return;
    router.push({
      pathname: "/education/new-applicant/application" as any,
      params: {
        program_id: String(programId),
        ...(periodId ? { period_id: periodId } : {}),
      },
    });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? "#0B132B" : "#F8FAFC",
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? "#38BDF8" : "#0284C7"}
          colors={["#0284C7"]}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.backIconCircle,
            isDarkMode && {
              backgroundColor: "#1C2541",
              borderColor: "#3A506B",
            },
          ]}
        >
          <IconSymbol
            name="chevron.left"
            size={18}
            color={isDarkMode ? "#38BDF8" : "#0284C7"}
          />
        </View>
        <Text style={[styles.backText, isDarkMode && { color: "#38BDF8" }]}>
          {isDashboardSource ? "Back to Dashboard" : "Back"}
        </Text>
      </TouchableOpacity>

      {/* ERROR STATE */}
      {error ? (
        <View
          style={[
            styles.sectionCard,
            { borderColor: "#EF4444", borderWidth: 1, padding: 16 },
          ]}
        >
          <Text
            style={{
              color: "#EF4444",
              fontSize: 16,
              fontWeight: "600",
              marginBottom: 8,
            }}
          >
            {error}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: "#0284C7",
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: 8,
              alignSelf: "flex-start",
            }}
            onPress={() => {
              setIsLoading(true);
              setIsLoadingDashboard(true);
              loadDetails();
            }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isLoading ? (
        <View style={{ gap: 16 }}>
          <Skeleton height={140} borderRadius={16} />
          <Skeleton height={200} borderRadius={16} />
          <Skeleton height={160} borderRadius={16} />
        </View>
      ) : program ? (
        <>
          {/* HEADER CARD */}
          <View
            style={[
              styles.headerCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <View style={styles.badgeRow}>
              <Badge
                variant="info"
                label={program.category_name || "General"}
              />
              <Badge
                variant={
                  program.program_status === "Active" ? "success" : "neutral"
                }
                label={program.program_status}
              />
            </View>

            <Text
              style={[styles.programTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              {program.program_name}
            </Text>
            <Text
              style={[styles.programCode, isDarkMode && { color: "#94A3B8" }]}
            >
              Program Code: {program.program_code}
            </Text>
          </View>

          {/* SCHOLARSHIP STATUS TIMELINE (FOR DASHBOARD VIEW) */}
          {isDashboardSource &&
          dashboardData?.process_timeline &&
          dashboardData.process_timeline.length > 0 ? (
            <View
              style={[
                styles.sectionCard,
                isDarkMode && {
                  backgroundColor: "#1E293B",
                  borderColor: "#334155",
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && { color: "#F8FAFC", marginBottom: 12 },
                ]}
              >
                Scholarship Status & Timeline
              </Text>
              <View>
                {dashboardData.process_timeline.map((item, idx) => (
                  <View
                    key={item.key || idx}
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      marginBottom: 12,
                    }}
                  >
                    <View
                      style={{
                        alignItems: "center",
                        width: 28,
                        marginRight: 8,
                      }}
                    >
                      <View
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 11,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: item.is_completed
                            ? "#DCFCE7"
                            : item.is_current
                              ? "#FEF3C7"
                              : "#F1F5F9",
                        }}
                      >
                        <IconSymbol
                          name={
                            item.is_completed
                              ? "checkmark.circle.fill"
                              : item.is_current
                                ? "clock.fill"
                                : "circle"
                          }
                          size={14}
                          color={
                            item.is_completed
                              ? "#16A34A"
                              : item.is_current
                                ? "#D97706"
                                : "#94A3B8"
                          }
                        />
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "700",
                          color: isDarkMode ? "#F8FAFC" : "#0F172A",
                        }}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: item.is_completed
                            ? "#16A34A"
                            : item.is_current
                              ? "#D97706"
                              : "#94A3B8",
                          marginTop: 2,
                        }}
                      >
                        {item.date
                          ? formatDate(item.date)
                          : item.is_completed
                            ? "Completed"
                            : "Pending"}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* 1. OVERVIEW */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              1. Overview
            </Text>
            <Text
              style={[styles.description, isDarkMode && { color: "#94A3B8" }]}
            >
              {program.description ||
                "No detailed overview description available for this program."}
            </Text>
          </View>

          {/* 2. ELIGIBILITY REQUIREMENTS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              2. Eligibility Requirements
            </Text>

            {program.eligibility_requirements &&
            program.eligibility_requirements.length > 0 ? (
              program.eligibility_requirements.map((req: any, idx: number) => (
                <View key={req.eligibility_id || idx} style={styles.listItem}>
                  <IconSymbol
                    name="checkmark.circle.fill"
                    size={18}
                    color="#16A34A"
                  />
                  <View style={styles.listContent}>
                    <Text
                      style={[
                        styles.listTitle,
                        isDarkMode && { color: "#F8FAFC" },
                      ]}
                    >
                      {req.criteria_name}
                    </Text>
                    <Text
                      style={[
                        styles.listSub,
                        isDarkMode && { color: "#94A3B8" },
                      ]}
                    >
                      Requirement:{" "}
                      {req.display_requirement || req.condition_value}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: "#94A3B8" }]}
              >
                No specific eligibility criteria configured.
              </Text>
            )}
          </View>

          {/* 3. REQUIRED DOCUMENTS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              3. Required Documents
            </Text>

            {program.required_documents &&
            program.required_documents.length > 0 ? (
              program.required_documents.map((doc: any, idx: number) => (
                <View
                  key={doc.document_requirement_id || idx}
                  style={styles.listItem}
                >
                  <IconSymbol name="doc.text.fill" size={18} color="#0284C7" />
                  <View style={styles.listContent}>
                    <Text
                      style={[
                        styles.listTitle,
                        isDarkMode && { color: "#F8FAFC" },
                      ]}
                    >
                      {doc.document_name} ({doc.requirement_level})
                    </Text>
                    {doc.description ? (
                      <Text
                        style={[
                          styles.listSub,
                          isDarkMode && { color: "#94A3B8" },
                        ]}
                      >
                        {doc.description}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: "#94A3B8" }]}
              >
                No mandatory document uploads specified.
              </Text>
            )}
          </View>

          {/* 4. APPLICATION SCHEDULE */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              4. Application Schedule
            </Text>

            {program.application_period ? (
              <View style={styles.applyContainer}>
                <Text
                  style={[styles.listTitle, isDarkMode && { color: "#F8FAFC" }]}
                >
                  AY {program.application_period.academic_year} —{" "}
                  {program.application_period.term}
                </Text>
                <Text
                  style={[styles.listSub, isDarkMode && { color: "#94A3B8" }]}
                >
                  Opening Date:{" "}
                  {formatDate(program.application_period.opening_date, "—")}
                </Text>
                <Text
                  style={[styles.listSub, isDarkMode && { color: "#94A3B8" }]}
                >
                  Closing Date:{" "}
                  {formatDate(program.application_period.closing_date, "—")}
                </Text>
              </View>
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: "#94A3B8" }]}
              >
                No active application period currently scheduled for this
                program.
              </Text>
            )}
          </View>

          {/* 5. PROGRAM BENEFITS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && {
                backgroundColor: "#1E293B",
                borderColor: "#334155",
              },
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: "#F8FAFC" }]}
            >
              5. Program Benefits
            </Text>

            {program.benefits && program.benefits.length > 0 ? (
              program.benefits.map((b: any, idx: number) => (
                <View key={b.benefit_type_id || idx} style={styles.listItem}>
                  <View style={styles.listContent}>
                    <Text
                      style={[
                        styles.listTitle,
                        isDarkMode && { color: "#F8FAFC" },
                      ]}
                    >
                      {b.benefit_name}
                    </Text>
                    <Text
                      style={[
                        styles.listSub,
                        isDarkMode && { color: "#94A3B8" },
                      ]}
                    >
                      {formatCurrency(b.amount)} ({b.amount_basis})
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: "#94A3B8" }]}
              >
                No specific financial benefit amounts configured.
              </Text>
            )}
          </View>

          {/* 6. BOTTOM CTA CONTAINER */}
          {!isDashboardSource ? (
            <View
              style={[
                styles.sectionCard,
                styles.applyContainer,
                isDarkMode && {
                  backgroundColor: "#1E293B",
                  borderColor: "#334155",
                },
              ]}
            >
              {ctaState.canApply ? (
                <TouchableOpacity
                  style={[
                    styles.activeApplyBtn,
                    isDarkMode && { backgroundColor: "#38BDF8" },
                  ]}
                  onPress={handleApplyPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.activeApplyText}>
                    {ctaState.buttonText}
                  </Text>
                </TouchableOpacity>
              ) : ctaState.requiresVerification ? (
                <TouchableOpacity
                  style={[
                    styles.activeApplyBtn,
                    { backgroundColor: "#D97706", flexDirection: "row", gap: 8 },
                    isDarkMode && { backgroundColor: "#B45309" },
                  ]}
                  onPress={handleVerifyPress}
                  activeOpacity={0.8}
                >
                  <IconSymbol name="checkmark.shield.fill" size={18} color="#FFFFFF" />
                  <Text style={styles.activeApplyText}>
                    {ctaState.buttonText}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.disabledApplyBtn}
                  disabled={true}
                  activeOpacity={1}
                >
                  {ctaState.isLoadingState ? (
                    <ActivityIndicator color="#64748B" size="small" />
                  ) : (
                    <Text style={styles.disabledApplyText}>
                      {ctaState.buttonText}
                    </Text>
                  )}
                </TouchableOpacity>
              )}

              {ctaState.noticeText ? (
                <Text
                  style={[
                    styles.applyNotice,
                    isDarkMode && { color: "#94A3B8" },
                  ]}
                >
                  {ctaState.noticeText}
                </Text>
              ) : null}
            </View>
          ) : (
            <View
              style={[
                styles.sectionCard,
                { alignItems: "center", padding: 16 },
                isDarkMode && {
                  backgroundColor: "#1E293B",
                  borderColor: "#334155",
                },
              ]}
            >
              <Badge variant="success" label="Active Scholar" />
              <Text
                style={{
                  fontSize: 13,
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  marginTop: 6,
                  textAlign: "center",
                }}
              >
                You are currently viewing details for your active scholarship
                program.
              </Text>
            </View>
          )}
        </>
      ) : null}
    </ScrollView>
  );
}
