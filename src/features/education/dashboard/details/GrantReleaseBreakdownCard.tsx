import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Badge } from '@/src/components/ui/Badge';
import { ChevronRight } from 'lucide-react-native';
import { formatCurrency } from '@/src/utils';
import {
  CitizenGrantReleaseComponent,
  CitizenGrantReleaseItem,
} from '../../grant/api/grantReleaseApi';
import { styles } from '../styles/CitizenScholarshipDetail.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface GrantReleaseBreakdownCardProps {
  isDarkMode: boolean;
  showOverview: boolean;
  isGrantTerminal: boolean;
  effectiveGrantStatus: string;
  onOpenVoucher: () => void;
  matchedRelease?: CitizenGrantReleaseItem;
  releaseComponents: CitizenGrantReleaseComponent[];
  releaseAuthorized: number;
  releaseReleased: number;
  releaseRemaining: number;
  isExplicitRelease: boolean;
  recordPeriod?: string;
}

export function GrantReleaseBreakdownCard({
  isDarkMode: propDark,
  showOverview,
  isGrantTerminal,
  effectiveGrantStatus,
  onOpenVoucher,
  matchedRelease,
  releaseComponents,
  releaseAuthorized,
  releaseReleased,
  releaseRemaining,
  isExplicitRelease,
  recordPeriod,
}: GrantReleaseBreakdownCardProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <>
      {showOverview && isGrantTerminal && (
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
              GRANT RELEASE
            </Text>
            <Badge
              label={effectiveGrantStatus || "Completed"}
              variant="success"
            />
          </View>

          {/* Financial Totals Row */}
          <View
            style={{
              backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : "#0F172A") : "#F8FAFC",
              borderRadius: 14,
              padding: 14,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#334155") : "#E2E8F0",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  textTransform: "uppercase",
                }}
              >
                Authorized
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: isDarkMode ? "#F8FAFC" : "#0F172A",
                  marginTop: 4,
                }}
              >
                {formatCurrency(releaseAuthorized)}
              </Text>
            </View>
            <View
              style={{
                width: 1,
                height: 30,
                backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
              }}
            />
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  textTransform: "uppercase",
                }}
              >
                Released
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: "#16A34A",
                  marginTop: 4,
                }}
              >
                {formatCurrency(releaseReleased)}
              </Text>
            </View>
            <View
              style={{
                width: 1,
                height: 30,
                backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
              }}
            />
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  textTransform: "uppercase",
                }}
              >
                Remaining
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: isDarkMode ? "#FB923C" : "#EA580C",
                  marginTop: 4,
                }}
              >
                {formatCurrency(releaseRemaining)}
              </Text>
            </View>
          </View>

          {/* Release Code Header */}
          {matchedRelease && (
            <View style={{ marginBottom: 12 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: isDarkMode ? "#F8FAFC" : "#0F172A",
                }}
              >
                AY {matchedRelease.academic_year} • {matchedRelease.academic_term}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  color: isDarkMode ? "#94A3B8" : "#64748B",
                  marginTop: 2,
                }}
              >
                Release Code:{" "}
                {matchedRelease.release_code ||
                  (matchedRelease.grant_release_id
                    ? `REL-${matchedRelease.grant_release_id}`
                    : "—")}
                {matchedRelease.grant_release_id
                  ? ` (ID: #${matchedRelease.grant_release_id})`
                  : ""}
              </Text>
            </View>
          )}

          {/* Components Breakdown */}
          {releaseComponents.length > 0 ? (
            <View style={{ gap: 10 }}>
              {releaseComponents.map((comp) => {
                const isF2F = comp.release_method === "Face-to-Face";
                const f2f = comp.f2f_schedule;
                const inst = comp.institutional_payment;

                return (
                  <View
                    key={comp.component_id}
                    style={{
                      padding: 12,
                      backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : "#0F172A") : "#F8FAFC",
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: isDarkMode ? (isNeutralDark ? palette.border : "#334155") : "#E2E8F0",
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Badge
                          label={comp.component_type}
                          variant={
                            comp.component_type === "Stipend"
                              ? "success"
                              : "info"
                          }
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            color: isDarkMode ? "#CBD5E1" : "#64748B",
                          }}
                        >
                          {comp.release_method}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "800",
                          color: isDarkMode ? "#FB923C" : "#EA580C",
                        }}
                      >
                        {formatCurrency(comp.amount)}
                      </Text>
                    </View>

                    {/* F2F Schedule info */}
                    {isF2F && f2f && (
                      <View
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: isDarkMode ? "#334155" : "#E2E8F0",
                          gap: 3,
                        }}
                      >
                        {f2f.venue_name ? (
                          <Text
                            style={{
                              fontSize: 11.5,
                              color: isDarkMode ? "#CBD5E1" : "#334155",
                            }}
                          >
                            <Text style={{ fontWeight: "700" }}>Venue: </Text>
                            {f2f.venue_name}
                          </Text>
                        ) : null}
                        {f2f.release_date ? (
                          <Text
                            style={{
                              fontSize: 11.5,
                              color: isDarkMode ? "#CBD5E1" : "#334155",
                            }}
                          >
                            <Text style={{ fontWeight: "700" }}>Schedule: </Text>
                            {f2f.release_date}{" "}
                            {f2f.start_time
                              ? `(${f2f.start_time} - ${f2f.end_time || ""})`
                              : ""}
                          </Text>
                        ) : null}
                        {f2f.claim_reference ? (
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#EA580C",
                              fontWeight: "700",
                              marginTop: 2,
                            }}
                          >
                            Claim Ref: {f2f.claim_reference}
                          </Text>
                        ) : null}
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginTop: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              color: isDarkMode ? "#94A3B8" : "#64748B",
                            }}
                          >
                            Claim Status
                          </Text>
                          <Badge
                            label={f2f.claim_status || "Released"}
                            variant={
                              f2f.claim_status === "Ready for Claim"
                                ? "info"
                                : "success"
                            }
                          />
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.primaryActionBtn,
                            {
                              backgroundColor: isNeutralDark ? primaryBtn.backgroundColor : "#1E3A8A",
                              shadowColor: isNeutralDark ? "#000000" : "#1E3A8A",
                              marginTop: 10,
                              paddingVertical: 10,
                            },
                          ]}
                          onPress={onOpenVoucher}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.primaryActionBtnText,
                              { fontSize: 13 },
                              isNeutralDark && primaryBtnText,
                            ]}
                          >
                            VIEW CLAIM VOUCHER
                          </Text>
                          <ChevronRight
                            size={14}
                            color={isNeutralDark ? palette.accentText : "#FFFFFF"}
                          />
                        </TouchableOpacity>
                      </View>
                    )}

                    {/* Institutional info */}
                    {!isF2F && inst && (
                      <View
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: isDarkMode ? "#334155" : "#E2E8F0",
                          gap: 3,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            color: isDarkMode ? "#CBD5E1" : "#334155",
                          }}
                        >
                          <Text style={{ fontWeight: "700" }}>Partner School: </Text>
                          {inst.partner_school_name}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginTop: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              color: isDarkMode ? "#94A3B8" : "#64748B",
                            }}
                          >
                            Payment Status
                          </Text>
                          <Badge
                            label={inst.institutional_status || "Released"}
                            variant="success"
                          />
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      )}
    </>
  );
}
