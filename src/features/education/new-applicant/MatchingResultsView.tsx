import React, { useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import {
  ArrowRight,
  CircleX,
  FileText,
  Search,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react-native';
import { CitizenVerificationStatusType } from '@/src/services/citizenVerificationService';
import { isApprovedVerificationStatus } from '@/src/features/identity/verification/VerificationStatusGuards';
import {
  CitizenDashboardData,
  fetchCitizenDashboard,
} from '../dashboard/api/scholarshipDashboardApi';
import {
  EvaluatedProgram,
  getScholarshipProgramDetails,
  PreScreenResponse,
  ScholarshipProgram,
} from './api/ScholarshipProgramApi';
import { ScholarshipDetailsSheet } from './components/ScholarshipDetailsSheet';
import { useEducationTheme } from '../styles/common.styles';
import { styles } from './styles/ScholarshipMatching.styles';

export interface MatchingResultsViewProps {
  preScreenResult: PreScreenResponse | null;
  selectedLevel: string;
  isDarkMode: boolean;
  isLoadingVerification: boolean;
  verificationStatus: CitizenVerificationStatusType | null;
  periodId?: string;
  router: ReturnType<typeof useRouter>;
  handleRetake: () => void;
}

export function MatchingResultsView({
  preScreenResult,
  selectedLevel,
  isDarkMode,
  isLoadingVerification,
  verificationStatus,
  periodId,
  router,
  handleRetake,
}: MatchingResultsViewProps) {
  const {
    isNeutralDark,
    palette,
    card,
    primaryBtn,
    primaryBtnText,
    outlineBtn,
    outlineBtnText,
    badge,
    badgeText,
  } = useEducationTheme();
  const [selectedSummaryProgram, setSelectedSummaryProgram] = useState<ScholarshipProgram | null>(null);
  const [detailProgram, setDetailProgram] = useState<ScholarshipProgram | null>(null);
  const [isLoadingSheetDetails, setIsLoadingSheetDetails] = useState(false);
  const [dashboardData, setDashboardData] = useState<CitizenDashboardData | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState(false);
  const detailsCacheRef = useRef<Record<string, ScholarshipProgram>>({});
  const sheetRequestSeqRef = useRef(0);

  const openDetailsSheet = (evaluated: EvaluatedProgram) => {
    const summary: ScholarshipProgram = {
      program_id: evaluated.program_id,
      program_code: evaluated.program_code || '',
      program_name: evaluated.program_name,
      category_id: 0,
      category_name: evaluated.category_name || selectedLevel || 'Scholarship',
      description: '',
      program_status: 'Active',
      matching_status: 'Active',
    };
    const cacheKey = `${evaluated.program_id}:${periodId || 'default'}`;
    const reqSeq = ++sheetRequestSeqRef.current;

    setSelectedSummaryProgram(summary);
    const cachedDetail = detailsCacheRef.current[cacheKey];
    setDetailProgram(cachedDetail || null);
    setIsLoadingSheetDetails(!cachedDetail);

    if (!cachedDetail) {
      getScholarshipProgramDetails(
        evaluated.program_id,
        periodId ? { period_id: periodId } : undefined
      )
        .then((data) => {
          if (data) {
            detailsCacheRef.current[cacheKey] = data;
            if (sheetRequestSeqRef.current === reqSeq) {
              setDetailProgram(data);
            }
          }
        })
        .catch((err) => {
          console.warn('[MatchingResultsView] detail fetch error:', err);
        })
        .finally(() => {
          if (sheetRequestSeqRef.current === reqSeq) {
            setIsLoadingSheetDetails(false);
          }
        });
    }

    if (dashboardData === null && !isLoadingDashboard) {
      setIsLoadingDashboard(true);
      setDashboardError(false);
      fetchCitizenDashboard()
        .then((dash) => setDashboardData(dash))
        .catch((err) => {
          console.warn('[MatchingResultsView] dashboard fetch error:', err);
          setDashboardError(true);
        })
        .finally(() => setIsLoadingDashboard(false));
    }
  };

  return (
    <View>
          {/* STEP 3: MATCH RESULTS */}
          {preScreenResult && (
            <View style={{ marginTop: 4 }}>
              {/* COMPACT 3-COLUMN METRICS SUMMARY */}
              <View
                style={{
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : "#031731") : "#FFFFFF",
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#0E2D56") : "#E2E8F0",
                  padding: 14,
                  marginBottom: 14,
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "800",
                    color: isDarkMode ? "#F8FAFC" : "#0F172A",
                    marginBottom: 10,
                  }}
                >
                  Pre-Screening Results ({selectedLevel})
                </Text>

                <View style={{ flexDirection: "row", gap: 8 }}>
                  {/* ELIGIBLE METRIC */}
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: isDarkMode ? "#063726" : "#F0FDF4",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: isDarkMode ? "#065F46" : "#DCFCE7",
                      paddingVertical: 10,
                      paddingHorizontal: 4,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: "800",
                        color: isDarkMode ? "#6EE7B7" : "#15803D",
                      }}
                    >
                      {preScreenResult.summary.eligible_count}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: isDarkMode ? "#A7F3D0" : "#166534",
                        marginTop: 2,
                      }}
                    >
                      Eligible
                    </Text>
                  </View>

                  {/* INCOMPLETE METRIC */}
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: isDarkMode ? "#2D1E06" : "#FFFBEB",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: isDarkMode ? "#78350F" : "#FEF3C7",
                      paddingVertical: 10,
                      paddingHorizontal: 4,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: "800",
                        color: isDarkMode ? "#FBBF24" : "#D97706",
                      }}
                    >
                      {preScreenResult.summary.incomplete_count}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: isDarkMode ? "#FDE68A" : "#92400E",
                        marginTop: 2,
                      }}
                    >
                      Incomplete
                    </Text>
                  </View>

                  {/* NOT ELIGIBLE METRIC */}
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: isDarkMode ? "#2D1212" : "#FEF2F2",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: isDarkMode ? "#7F1D1D" : "#FEE2E2",
                      paddingVertical: 10,
                      paddingHorizontal: 4,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 20,
                        fontWeight: "800",
                        color: isDarkMode ? "#F87171" : "#DC2626",
                      }}
                    >
                      {preScreenResult.summary.not_eligible_count}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: isDarkMode ? "#FCA5A5" : "#991B1B",
                        marginTop: 2,
                      }}
                    >
                      Not Eligible
                    </Text>
                  </View>
                </View>
              </View>

              {/* APPLICANT PROFILE CHIP BAR */}
              {preScreenResult.applicant_profile && (() => {
                const profile = preScreenResult.applicant_profile!;
                const chips: { label: string; value: string }[] = [];
                if (profile.education_level) chips.push({ label: 'Level', value: profile.education_level });
                if (profile.year_level)       chips.push({ label: 'Year', value: profile.year_level });
                if (profile.course_program)   chips.push({ label: 'Course', value: profile.course_program });
                if (profile.enrollment_status) chips.push({ label: 'Enrollment', value: profile.enrollment_status });
                if (profile.is_shs_graduate)  chips.push({ label: 'SHS Grad', value: profile.is_shs_graduate });
                if (profile.reported_gwa != null) chips.push({ label: 'GWA', value: String(profile.reported_gwa) });
                if (chips.length === 0) return null;
                return (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 14,
                      paddingHorizontal: 2,
                    }}
                  >
                    {chips.map((chip) => (
                      <View
                        key={chip.label}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: palette.accentSurface,
                          borderRadius: 20,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderWidth: 1,
                          borderColor: isDarkMode ? (isNeutralDark ? palette.accentBorder : '#1D4470') : '#BFDBFE',
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '600', color: palette.accent, marginRight: 3 }}>
                          {chip.label}:
                        </Text>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: isDarkMode ? palette.text : '#1E3A5F' }}>
                          {chip.value}
                        </Text>
                      </View>
                    ))}
                  </View>
                );
              })()}

              {/* EVALUATED PROGRAM CARDS */}
              {preScreenResult.programs.length === 0 ? (
                <View
                  style={[
                    styles.resultCard,
                    { alignItems: "center", paddingVertical: 24 },
                    isDarkMode && (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
                  ]}
                >
                  <Search size={32} color={isDarkMode ? "#64748B" : "#94A3B8"} />
                  <Text style={[styles.headerSubtitle, { marginTop: 8, textAlign: "center" }, isDarkMode && { color: "#94A3B8" }]}>
                    No scholarship programs match the specified criteria.
                  </Text>
                </View>
              ) : (
                preScreenResult.programs.map((program: EvaluatedProgram) => {
                  const isEligible = program.eligibility_status === "Eligible";
                  const isIncomplete = program.eligibility_status === "Incomplete";

                  const badgeBg = isEligible
                    ? isDarkMode ? "#063726" : "#DCFCE7"
                    : isIncomplete
                      ? isDarkMode ? "#2D1E06" : "#FEF3C7"
                      : isDarkMode ? "#2D1212" : "#FEE2E2";

                  const badgeTextColor = isEligible
                    ? isDarkMode ? "#6EE7B7" : "#15803D"
                    : isIncomplete
                      ? isDarkMode ? "#FBBF24" : "#B45309"
                      : isDarkMode ? "#F87171" : "#B91C1C";

                  const badgeBorderColor = isEligible
                    ? isDarkMode ? "#065F46" : "#86EFAC"
                    : isIncomplete
                      ? isDarkMode ? "#78350F" : "#FDE68A"
                      : isDarkMode ? "#7F1D1D" : "#FECACA";

                  const matchScoreVal = program.match_percentage ?? program.match_score;
                  const isHighMatch = matchScoreVal != null && matchScoreVal >= 80;
                  const isMedMatch = matchScoreVal != null && matchScoreVal >= 50 && matchScoreVal < 80;

                  const matchBadgeBg = isHighMatch
                    ? isDarkMode ? "#063726" : "#DCFCE7"
                    : isMedMatch
                      ? isDarkMode ? "#2D1E06" : "#FEF3C7"
                      : isDarkMode ? "#2D1212" : "#FEE2E2";

                  const matchBadgeTextColor = isHighMatch
                    ? isDarkMode ? "#6EE7B7" : "#15803D"
                    : isMedMatch
                      ? isDarkMode ? "#FBBF24" : "#B45309"
                      : isDarkMode ? "#F87171" : "#B91C1C";

                  const matchBadgeBorder = isHighMatch
                    ? isDarkMode ? "#065F46" : "#86EFAC"
                    : isMedMatch
                      ? isDarkMode ? "#78350F" : "#FDE68A"
                      : isDarkMode ? "#7F1D1D" : "#FECACA";

                  return (
                    <View
                      key={program.program_id}
                      style={[
                        styles.resultCard,
                        isDarkMode && (isNeutralDark ? card : { backgroundColor: "#1E293B", borderColor: "#334155" }),
                      ]}
                    >
                      {/* TOP ROW: CATEGORY, TITLE, MATCH % PILL & STATUS BADGE */}
                      <View style={styles.resultTop}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          {program.category_name ? (
                            <View
                              style={[
                                {
                                  alignSelf: "flex-start",
                                  backgroundColor: palette.accentSurface,
                                  paddingHorizontal: 8,
                                  paddingVertical: 2,
                                  borderRadius: 6,
                                  marginBottom: 4,
                                },
                                isNeutralDark && badge,
                              ]}
                            >
                              <Text style={[{ fontSize: 10, fontWeight: "700", color: palette.accent }, isNeutralDark && badgeText]}>
                                {program.category_name}
                              </Text>
                            </View>
                          ) : null}
                          <Text
                            style={[
                              styles.headerTitle,
                              { fontSize: 17, marginBottom: 2 },
                              isDarkMode && { color: "#F8FAFC" },
                            ]}
                          >
                            {program.program_name}
                          </Text>
                        </View>

                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                          {matchScoreVal != null && (
                            <View
                              style={{
                                backgroundColor: matchBadgeBg,
                                borderWidth: 1,
                                borderColor: matchBadgeBorder,
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 8,
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: "800", color: matchBadgeTextColor }}>
                                {`${Math.round(matchScoreVal)}% MATCH`}
                              </Text>
                            </View>
                          )}

                          <View
                            style={[
                              styles.statusBadge,
                              {
                                backgroundColor: badgeBg,
                                borderWidth: 1,
                                borderColor: badgeBorderColor,
                                borderRadius: 8,
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                              },
                            ]}
                          >
                            <Text style={[styles.statusText, { color: badgeTextColor, fontWeight: "800" }]}>
                              {program.eligibility_status.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {program.description ? (
                        <Text
                          style={[
                            styles.headerSubtitle,
                            { fontSize: 13, marginBottom: 10 },
                            isDarkMode && { color: "#94A3B8" },
                          ]}
                        >
                          {program.description}
                        </Text>
                      ) : null}

                      {/* INELIGIBILITY / INCOMPLETE SUMMARY BANNER */}
                      {(() => {
                        const unmetCriteria = (program.criteria || []).filter(
                          (c) => c.status === "Not Met" || (c as any).result === "Not Met"
                        );

                        if (!isEligible && !isIncomplete) {
                          let disqualificationReason = "";
                          if (unmetCriteria.length === 1) {
                            const u = unmetCriteria[0];
                            const req = u.requirement_display;
                            const hasReq = req && req !== "Provided" && req !== "N/A" && req !== "Required";
                            disqualificationReason = hasReq
                              ? `Disqualified: Requires ${u.label} (${req}).`
                              : `Disqualified: Requires verified ${u.label}.`;
                          } else if (unmetCriteria.length > 1) {
                            const reqParts = unmetCriteria.map((c) => {
                              const req = c.requirement_display;
                              const hasReq = req && req !== "Provided" && req !== "N/A" && req !== "Required";
                              return hasReq ? `${c.label} (${req})` : c.label;
                            });
                            disqualificationReason = `Disqualified: Unmet requirements — ${reqParts.join(", ")}.`;
                          } else {
                            disqualificationReason = "Disqualified: Mandatory criteria not satisfied.";
                          }

                          return (
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "flex-start",
                                gap: 8,
                                backgroundColor: isDarkMode ? "#2D1212" : "#FEF2F2",
                                borderWidth: 1,
                                borderColor: isDarkMode ? "#7F1D1D" : "#FECACA",
                                borderRadius: 8,
                                paddingVertical: 9,
                                paddingHorizontal: 12,
                                marginBottom: 12,
                              }}
                            >
                              <CircleX
                                size={16}
                                color={isDarkMode ? "#F87171" : "#DC2626"}
                                style={{ marginTop: 1 }}
                              />
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={{
                                    fontSize: 12,
                                    fontWeight: "700",
                                    color: isDarkMode ? "#FCA5A5" : "#991B1B",
                                    lineHeight: 17,
                                  }}
                                >
                                  {disqualificationReason}
                                </Text>
                              </View>
                            </View>
                          );
                        }

                        if (isIncomplete) {
                          const incompleteCriteria = (program.criteria || []).filter(
                            (c) => c.status === "Incomplete" || (c as any).result === "Incomplete"
                          );
                          const missingLabels = incompleteCriteria.map((c) => c.label).join(", ");
                          return (
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "flex-start",
                                gap: 8,
                                backgroundColor: isDarkMode ? "#2D1E06" : "#FFFBEB",
                                borderWidth: 1,
                                borderColor: isDarkMode ? "#78350F" : "#FDE68A",
                                borderRadius: 8,
                                paddingVertical: 9,
                                paddingHorizontal: 12,
                                marginBottom: 12,
                              }}
                            >
                              <TriangleAlert
                                size={16}
                                color={isDarkMode ? "#FBBF24" : "#D97706"}
                                style={{ marginTop: 1 }}
                              />
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={{
                                    fontSize: 12,
                                    fontWeight: "700",
                                    color: isDarkMode ? "#FDE68A" : "#92400E",
                                    lineHeight: 17,
                                  }}
                                >
                                  {`Incomplete: Verification pending for ${missingLabels || "program criteria"}.`}
                                </Text>
                              </View>
                            </View>
                          );
                        }

                        return null;
                      })()}

                      {/* ELIGIBILITY CHECK CRITERIA LIST */}
                      {program.criteria && program.criteria.length > 0 && (
                        <View style={{ marginTop: 4, marginBottom: 10 }}>
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: "800",
                              color: isDarkMode ? "#F8FAFC" : "#0F172A",
                              marginBottom: 8,
                            }}
                          >
                            Eligibility Check
                          </Text>

                          <View style={{ gap: 8 }}>
                            {program.criteria.map((crit, idx) => {
                              const isPassed = crit.status === "Passed" || (crit as any).result === "Passed";
                              const isNotMet = crit.status === "Not Met" || (crit as any).result === "Not Met";
                              const critIncomplete = crit.status === "Incomplete" || (crit as any).result === "Incomplete";

                              const iconName: AppIconName = isPassed
                                ? "circle-check"
                                : isNotMet
                                  ? "circle-x"
                                  : "triangle-alert";

                              const iconColor = isPassed
                                ? isDarkMode ? "#34D399" : "#16A34A"
                                : isNotMet
                                  ? isDarkMode ? "#F87171" : "#DC2626"
                                  : isDarkMode ? "#FBBF24" : "#D97706";

                              const containerBg = isPassed
                                ? isDarkMode ? "#042F22" : "#F0FDF4"
                                : isNotMet
                                  ? isDarkMode ? "#2D1212" : "#FEF2F2"
                                  : critIncomplete
                                    ? isDarkMode ? "#2B1D06" : "#FFFBEB"
                                    : isDarkMode ? (isNeutralDark ? palette.surfaceElevated : "#0F172A") : "#F8FAFC";

                              const borderColor = isPassed
                                ? isDarkMode ? "#065F46" : "#DCFCE7"
                                : isNotMet
                                  ? isDarkMode ? "#7F1D1D" : "#FEE2E2"
                                  : critIncomplete
                                    ? isDarkMode ? "#78350F" : "#FEF3C7"
                                    : isDarkMode ? (isNeutralDark ? palette.border : "#1E293B") : "#E2E8F0";

                              return (
                                <View
                                  key={idx}
                                  style={{
                                    backgroundColor: containerBg,
                                    borderWidth: 1,
                                    borderColor: borderColor,
                                    borderRadius: 10,
                                    paddingVertical: 8,
                                    paddingHorizontal: 10,
                                  }}
                                >
                                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                                    <AppIcon
                                      name={iconName}
                                      size={17}
                                      color={iconColor}
                                      style={{ marginTop: 1 }}
                                    />
                                    <View style={{ flex: 1 }}>
                                      <Text
                                        style={{
                                          fontSize: 13,
                                          fontWeight: "700",
                                          color: isDarkMode ? "#F8FAFC" : "#0F172A",
                                          marginBottom: 2,
                                        }}
                                      >
                                        {crit.label}
                                      </Text>

                                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 }}>
                                        <Text style={{ fontSize: 12, color: isDarkMode ? "#CBD5E1" : "#475569" }}>
                                          <Text style={{ fontWeight: "600" }}>Your answer: </Text>
                                          {crit.applicant_value || 'No response'}
                                        </Text>
                                        {crit.requirement_display &&
                                          crit.requirement_display !== "Provided" &&
                                          crit.requirement_display !== "N/A" && (
                                            <Text style={{ fontSize: 12, color: isDarkMode ? "#CBD5E1" : "#475569" }}>
                                              <Text style={{ fontWeight: "600" }}>Required: </Text>
                                              {crit.requirement_display}
                                            </Text>
                                          )}
                                      </View>

                                      {crit.message && crit.message !== "Informational question answered." && (
                                        <Text
                                          style={{
                                            fontSize: 11,
                                            color: isDarkMode ? "#94A3B8" : "#64748B",
                                            marginTop: 3,
                                            fontStyle: "italic",
                                          }}
                                        >
                                          {crit.message}
                                        </Text>
                                      )}
                                    </View>
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      )}

                      {/* PROGRAM EVALUATION SUMMARY CARD */}
                      {(() => {
                        const unmetCriteria = (program.criteria || []).filter(
                          (c) => c.status === "Not Met" || (c as any).result === "Not Met"
                        );
                        const scoreText = matchScoreVal != null ? `${Math.round(matchScoreVal)}%` : null;

                        let summaryText = "";
                        if (isEligible) {
                          summaryText = scoreText
                            ? `Applicant achieved a ${scoreText} match and satisfies all mandatory eligibility criteria for this scholarship.`
                            : "Applicant satisfies all verified eligibility criteria for this scholarship program.";
                        } else if (isIncomplete) {
                          const missingItems = (program.criteria || [])
                            .filter((c) => c.status === "Incomplete" || (c as any).result === "Incomplete")
                            .map((c) => c.label)
                            .join(", ");
                          summaryText = `Evaluation is provisional (${scoreText ? `${scoreText} match` : "incomplete"}). Verification pending for: ${missingItems || "required criteria"}.`;
                        } else {
                          const unmetLabels = unmetCriteria.map((c) => c.label).join(", ");
                          summaryText = scoreText
                            ? `Applicant achieved an evaluated score of ${scoreText}, but does not meet mandatory criteria (${unmetLabels || "unmet requirements"}). Application cannot proceed under current qualifications.`
                            : `Applicant does not meet mandatory criteria (${unmetLabels || "unmet requirements"}).`;
                        }

                        const hasRag = !!program.rag_explanation && program.rag_explanation.trim().length > 0;

                        return (
                          <View
                            style={{
                              backgroundColor: isDarkMode ? (isNeutralDark ? palette.bg : "#0F172A") : "#F8FAFC",
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: isDarkMode ? palette.border : "#E2E8F0",
                              padding: 12,
                              marginTop: 8,
                            }}
                          >
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 5 }}>
                              <FileText
                                size={14}
                                color={isDarkMode ? "#94A3B8" : "#475569"}
                              />
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: "700",
                                  color: isDarkMode ? "#E2E8F0" : "#334155",
                                }}
                              >
                                Program Evaluation Summary
                              </Text>
                            </View>

                            <Text
                              style={{
                                fontSize: 12,
                                lineHeight: 18,
                                color: isDarkMode ? "#CBD5E1" : "#475569",
                              }}
                            >
                              {summaryText}
                            </Text>

                            {hasRag && (
                              <Text
                                style={{
                                  fontSize: 11.5,
                                  lineHeight: 17,
                                  color: isDarkMode ? "#94A3B8" : "#64748B",
                                  marginTop: 6,
                                  paddingTop: 6,
                                  borderTopWidth: 1,
                                  borderTopColor: isDarkMode ? (isNeutralDark ? palette.divider : "#1E293B") : "#F1F5F9",
                                }}
                              >
                                {program.rag_explanation}
                              </Text>
                            )}
                          </View>
                        );
                      })()}

                      {/* ACTION FOOTER — Apply Now (eligible) or View Program Details (not eligible) */}
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, gap: 8 }}>
                        {/* Secondary: always show View Program Details */}
                        <TouchableOpacity
                          style={[
                            {
                              flex: 1,
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "center",
                              paddingVertical: 10,
                              paddingHorizontal: 12,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#334155") : "#CBD5E1",
                              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceAlt : "#0F172A") : "#F8FAFC",
                            },
                          ]}
                          onPress={() => openDetailsSheet(program)}
                          activeOpacity={0.75}
                          accessibilityRole="button"
                          accessibilityLabel={`View details for ${program.program_name}`}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "700", color: isDarkMode ? palette.textSecondary : "#475569" }}>
                            View Details
                          </Text>
                        </TouchableOpacity>

                        {/* Primary: Apply Now (when Verified) or Verify Account to Apply */}
                        {(program.eligibility_status === "Eligible" || (program.match_percentage != null && program.match_percentage >= 80)) && (
                          isLoadingVerification ? (
                            <View
                              style={{
                                flex: 2,
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                paddingVertical: 10,
                                paddingHorizontal: 14,
                                borderRadius: 8,
                                backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceAlt : "#1E293B") : "#CBD5E1",
                                gap: 6,
                              }}
                            >
                              <ActivityIndicator size="small" color={isDarkMode ? palette.textMuted : "#475569"} />
                            </View>
                          ) : isApprovedVerificationStatus(verificationStatus) ? (
                            <TouchableOpacity
                              style={[
                                {
                                  flex: 2,
                                  flexDirection: "row",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  paddingVertical: 10,
                                  paddingHorizontal: 14,
                                  borderRadius: 8,
                                  gap: 6,
                                },
                                primaryBtn,
                              ]}
                              onPress={() =>
                                router.push({
                                  pathname: "/education/new-applicant/application" as any,
                                  params: {
                                    program_id: String(program.program_id),
                                    program_name: program.program_name,
                                    ...(periodId ? { period_id: periodId } : {}),
                                  },
                                })
                              }
                              activeOpacity={0.8}
                            >
                              <Text style={[{ fontSize: 13, fontWeight: "800" }, primaryBtnText]}>
                                Apply Now
                              </Text>
                              <ArrowRight size={14} color={palette.accentText} />
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              style={{
                                flex: 2,
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                paddingVertical: 10,
                                paddingHorizontal: 14,
                                borderRadius: 8,
                                backgroundColor: isDarkMode ? "#B45309" : "#D97706",
                                gap: 6,
                              }}
                              onPress={() => router.push("/(auth)/verify-citizen" as any)}
                              activeOpacity={0.8}
                            >
                              <ShieldCheck size={14} color="#FFFFFF" />
                              <Text style={{ fontSize: 12.5, fontWeight: "800", color: "#FFFFFF" }}>
                                Verify Account to Apply
                              </Text>
                            </TouchableOpacity>
                          )
                        )}
                      </View>
                    </View>
                  );
                })
              )}

              {/* RETAKE QUESTIONNAIRE BUTTON */}
              <TouchableOpacity
                style={[
                  styles.retryButton,
                  {
                    alignSelf: "center",
                    marginTop: 16,
                    marginBottom: 8,
                    backgroundColor: isDarkMode ? "#072040" : "#F1F5F9",
                    borderWidth: 1,
                    borderColor: isDarkMode ? "#0E2D56" : "#CBD5E1",
                  },
                  isNeutralDark && outlineBtn,
                ]}
                onPress={handleRetake}
              >
                <Text
                  style={[
                    {
                      fontSize: 13,
                      fontWeight: "700",
                      color: isDarkMode ? "#BFDBFE" : "#334155",
                    },
                    isNeutralDark && outlineBtnText,
                  ]}
                >
                  Retake Questionnaire
                </Text>
              </TouchableOpacity>
            </View>
          )}

      <ScholarshipDetailsSheet
        visible={selectedSummaryProgram !== null}
        summaryProgram={selectedSummaryProgram}
        detailProgram={detailProgram}
        isLoadingDetails={isLoadingSheetDetails}
        dashboardData={dashboardData}
        isLoadingDashboard={isLoadingDashboard}
        dashboardError={dashboardError}
        verificationStatus={verificationStatus}
        isLoadingVerification={isLoadingVerification}
        isDarkMode={isDarkMode}
        onClose={() => setSelectedSummaryProgram(null)}
        onApplyPress={(prog, resolvedPeriodId) => {
          setSelectedSummaryProgram(null);
          router.push({
            pathname: '/education/new-applicant/application' as any,
            params: {
              program_id: String(prog.program_id),
              ...(resolvedPeriodId || periodId ? { period_id: resolvedPeriodId || periodId } : {}),
            },
          });
        }}
        onVerifyPress={() => {
          setSelectedSummaryProgram(null);
          router.push('/(auth)/verify-citizen' as any);
        }}
      />
    </View>
  );
}
