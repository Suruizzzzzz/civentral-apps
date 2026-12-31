import { formatCurrency, safeGoBack } from "@/src/utils";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/src/components/ui/Badge";
import { Circle, CircleCheck, Clock, FileText, ShieldCheck } from "lucide-react-native";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useEducationTheme } from "../styles/common.styles";
import { AuthService } from "@/src/services/auth-service";
import {
  CitizenVerificationService,
  CitizenVerificationStatusType,
} from "@/src/services/citizenVerificationService";
import { computeApplyCTAState } from "./utils/scholarshipApplyCta";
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

  const { isDarkMode, isNeutralDark, palette, card, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const insets = useSafeAreaInsets();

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
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 12) + 108 },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: palette.bg,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accentFill]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label={isDashboardSource ? "Back to Dashboard" : "Back"}
        onPress={() => safeGoBack(router, "/education/new-applicant")}
      />

      {/* ERROR STATE */}
      {error ? (
        <View
          style={[
            styles.sectionCard,
            isDarkMode && card,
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
              backgroundColor: palette.accentFill,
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
            <Text style={{ color: palette.accentText, fontWeight: "600" }}>Retry</Text>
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
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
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
                isDarkMode &&
                  (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && { color: palette.text, marginBottom: 12 },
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
                        {item.is_completed ? (
                          <CircleCheck
                            size={14}
                            color="#16A34A"
                          />
                        ) : item.is_current ? (
                          <Clock
                            size={14}
                            color="#D97706"
                          />
                        ) : (
                          <Circle
                            size={14}
                            color="#94A3B8"
                          />
                        )}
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
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}
            >
              1. Overview
            </Text>
            <Text
              style={[styles.description, isDarkMode && { color: palette.textMuted }]}
            >
              {program.description ||
                "No detailed overview description available for this program."}
            </Text>
          </View>

          {/* 2. ELIGIBILITY REQUIREMENTS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}
            >
              2. Eligibility Requirements
            </Text>

            {program.eligibility_requirements &&
            program.eligibility_requirements.length > 0 ? (
              program.eligibility_requirements.map((req: any, idx: number) => (
                <View key={req.eligibility_id || idx} style={styles.listItem}>
                  <CircleCheck
                    size={18}
                    color="#16A34A"
                  />
                  <View style={styles.listContent}>
                    <Text
                      style={[
                        styles.listTitle,
                        isDarkMode && { color: palette.text },
                      ]}
                    >
                      {req.criteria_name}
                    </Text>
                    <Text
                      style={[
                        styles.listSub,
                        isDarkMode && { color: palette.textMuted },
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
                style={[styles.description, isDarkMode && { color: palette.textMuted }]}
              >
                No specific eligibility criteria configured.
              </Text>
            )}
          </View>

          {/* 3. REQUIRED DOCUMENTS */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}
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
                  <FileText size={18} color={palette.accent} />
                  <View style={styles.listContent}>
                    <Text
                      style={[
                        styles.listTitle,
                        isDarkMode && { color: palette.text },
                      ]}
                    >
                      {doc.document_name} ({doc.requirement_level})
                    </Text>
                    {doc.description ? (
                      <Text
                        style={[
                          styles.listSub,
                          isDarkMode && { color: palette.textMuted },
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
                style={[styles.description, isDarkMode && { color: palette.textMuted }]}
              >
                No mandatory document uploads specified.
              </Text>
            )}
          </View>

          {/* 4. APPLICATION SCHEDULE */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}
            >
              4. Application Schedule
            </Text>

            {program.application_period ? (
              <View style={styles.applyContainer}>
                <Text
                  style={[styles.listTitle, isDarkMode && { color: palette.text }]}
                >
                  AY {program.application_period.academic_year} —{" "}
                  {program.application_period.term}
                </Text>
                <Text
                  style={[styles.listSub, isDarkMode && { color: palette.textMuted }]}
                >
                  Opening Date:{" "}
                  {formatDate(program.application_period.opening_date, "—")}
                </Text>
                <Text
                  style={[styles.listSub, isDarkMode && { color: palette.textMuted }]}
                >
                  Closing Date:{" "}
                  {formatDate(program.application_period.closing_date, "—")}
                </Text>
              </View>
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: palette.textMuted }]}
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
              isDarkMode &&
                (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
            ]}
          >
            <Text
              style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}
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
                        isDarkMode && { color: palette.text },
                      ]}
                    >
                      {b.benefit_name}
                    </Text>
                    <Text
                      style={[
                        styles.listSub,
                        isDarkMode && { color: palette.textMuted },
                      ]}
                    >
                      {formatCurrency(b.amount)} ({b.amount_basis})
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text
                style={[styles.description, isDarkMode && { color: palette.textMuted }]}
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
                isDarkMode &&
                  (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
              ]}
            >
              {ctaState.canApply ? (
                <TouchableOpacity
                  style={[styles.activeApplyBtn, isNeutralDark && primaryBtn]}
                  onPress={handleApplyPress}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.activeApplyText, isNeutralDark && primaryBtnText]}>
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
                  <ShieldCheck size={18} color="#FFFFFF" />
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
                    isDarkMode && { color: palette.textMuted },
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
                isDarkMode &&
                  (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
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
