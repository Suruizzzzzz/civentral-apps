import React from 'react';
import { Text, View } from 'react-native';
import { Check, CheckCircle2, CircleUser, X } from 'lucide-react-native';
import { Badge } from '@/src/components/ui/Badge';
import { styles } from '../styles/CitizenScholarshipDetail.styles';
import { useEducationTheme } from '../../styles/common.styles';
import { ProgressStage } from './detailHelpers';

export interface ApplicationTimelineSectionProps {
  scholarshipStages: ProgressStage[];
  isDarkMode: boolean;
  application?: any;
}

export function ApplicationTimelineSection({
  scholarshipStages,
  isDarkMode: propDark,
  application,
}: ApplicationTimelineSectionProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <>
        <View style={{ marginTop: 4 }}>
          {scholarshipStages.map((stg, idx) => {
            const isLast = idx === scholarshipStages.length - 1;
            const isCompleted = stg.state === "completed";
            const isStopped = stg.state === "stopped";
            const isCurrent = stg.state === "current";
            const isNotReached = stg.state === "not_reached";

            return (
              <View key={stg.id} style={styles.timelineItemRow}>
                {/* Left column: Node and connector line */}
                <View style={styles.timelineLeftColumn}>
                  <View
                    style={[
                      styles.timelineIconCircle,
                      isStopped && {
                        backgroundColor: isDarkMode
                          ? "#3B1D28"
                          : "#FFF5F5",
                        borderColor: isDarkMode
                          ? "#EF4444"
                          : "#DC2626",
                        borderWidth: 2,
                      },
                      isCompleted && {
                        backgroundColor: "#16A34A",
                        borderColor: "#16A34A",
                      },
                      isCurrent && {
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
                      isNotReached && {
                        backgroundColor: isDarkMode
                          ? isNeutralDark
                            ? palette.bg
                            : "#111827"
                          : "#F8FAFC",
                        borderColor: isDarkMode
                          ? isNeutralDark
                            ? palette.border
                            : "#374151"
                          : "#E2E8F0",
                      },
                    ]}
                  >
                    {isStopped ? (
                      <X
                        size={12}
                        color="#DC2626"
                      />
                    ) : isCompleted ? (
                      <Check
                        size={12}
                        color="#FFFFFF"
                      />
                    ) : isCurrent ? (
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
                        {stg.stageNumber}
                      </Text>
                    )}
                  </View>
                  {!isLast && (
                    <View
                      style={[
                        styles.timelineConnectorLine,
                        isCompleted && { backgroundColor: "#16A34A" },
                        isStopped && {
                          backgroundColor: isDarkMode
                            ? "#991B1B"
                            : "#FCA5A5",
                        },
                        isNotReached && isDarkMode && {
                          backgroundColor: isNeutralDark ? palette.divider : "#374151",
                        },
                      ]}
                    />
                  )}
                </View>

                {/* Right column: Content box */}
                <View
                  style={[
                    styles.timelineContentCard,
                    isStopped && {
                      backgroundColor: isDarkMode
                        ? "#2D141E"
                        : "#FFF1F2",
                      borderColor: isDarkMode
                        ? "#991B1B"
                        : "#FECDD3",
                      borderWidth: 1,
                    },
                    isCurrent && {
                      backgroundColor: isNeutralDark
                        ? palette.surfaceElevated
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
                    isNotReached && { opacity: 0.7 },
                  ]}
                >
                  <View style={styles.timelineContentHeader}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text
                        style={[
                          styles.timelineCategory,
                          isDarkMode && { color: palette.textMuted },
                          isStopped && {
                            color: isDarkMode ? "#FCA5A5" : "#991B1B",
                          },
                          isCurrent && {
                            color: isNeutralDark ? palette.accent : isDarkMode ? "#A5B4FC" : "#6366F1",
                          },
                        ]}
                      >
                        {stg.stageBadge} • {stg.stageCategory}
                      </Text>
                      <Text
                        style={[
                          styles.timelineTitle,
                          isDarkMode && { color: "#F8FAFC" },
                          isStopped && {
                            color: isDarkMode ? "#FCA5A5" : "#991B1B",
                          },
                        ]}
                      >
                        {stg.title}
                      </Text>
                    </View>
                    <Badge
                      label={stg.statusLabel || ""}
                      variant={
                        isStopped
                          ? "danger"
                          : isCompleted
                            ? "success"
                            : isCurrent
                              ? "info"
                              : "neutral"
                      }
                    />
                  </View>

                  <Text
                    style={[
                      styles.timelineDesc,
                      isDarkMode && { color: "#CBD5E1" },
                    ]}
                  >
                    {stg.description}
                  </Text>

                  {/* Stopping / Disapproval Reason Callout Box */}
                  {isStopped && (stg.reason || stg.remarks) && (
                    <View
                      style={{
                        marginTop: 10,
                        padding: 10,
                        backgroundColor: isDarkMode
                          ? "#3B1D28"
                          : "#FEE2E2",
                        borderRadius: 8,
                        borderLeftWidth: 3,
                        borderLeftColor: "#DC2626",
                      }}
                    >
                      {stg.reason ? (
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "700",
                            color: isDarkMode ? "#FCA5A5" : "#991B1B",
                            marginBottom: 2,
                          }}
                        >
                          Disapproval Reason: {stg.reason}
                        </Text>
                      ) : null}
                      {stg.remarks ? (
                        <Text
                          style={{
                            fontSize: 11.5,
                            color: isDarkMode ? "#F87171" : "#B91C1C",
                            lineHeight: 16,
                          }}
                        >
                          {stg.remarks}
                          {application?.decided_by?.full_name
                            ? ` by ${application.decided_by.full_name}`
                            : ""}
                        </Text>
                      ) : null}
                    </View>
                  )}

                  {/* Completed Date Tag */}
                  {isCompleted && stg.date ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        marginTop: 8,
                      }}
                    >
                      <CheckCircle2
                        size={12}
                        color={isDarkMode ? "#4ADE80" : "#16A34A"}
                      />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "600",
                          color: isDarkMode ? "#4ADE80" : "#16A34A",
                        }}
                      >
                        Completed • {stg.date}
                      </Text>
                    </View>
                  ) : null}

                  {/* Evaluated by metadata tag */}
                  {!isNotReached && stg.evaluatorName ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        marginTop: 6,
                      }}
                    >
                      <CircleUser
                        size={13}
                        color={isDarkMode ? "#C084FC" : "#7E22CE"}
                      />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "600",
                          color: isDarkMode ? "#C084FC" : "#7E22CE",
                        }}
                      >
                        Evaluated by: {stg.evaluatorName}
                      </Text>
                    </View>
                  ) : null}

                  {/* Not Reached Note */}
                  {isNotReached && stg.subtitle ? (
                    <Text
                      style={{
                        fontSize: 11,
                        fontStyle: "italic",
                        color: isDarkMode ? "#64748B" : "#94A3B8",
                        marginTop: 6,
                      }}
                    >
                      {stg.subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
    </>
  );
}
