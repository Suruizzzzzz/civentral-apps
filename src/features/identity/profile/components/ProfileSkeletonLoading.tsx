import React from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

const ACCOUNT_ROW_WIDTHS = [
  { label: 118, value: 58 },
  { label: 86, value: 148 },
  { label: 92, value: 108 },
];

const CIVIC_ROW_WIDTHS = [
  { label: 82, value: 112 },
  { label: 124, value: 96 },
  { label: 66, value: 118 },
  { label: 114, value: 170 },
];

export function ProfileSkeletonLoading({ isDarkMode }: { isDarkMode: boolean }) {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette } = useTheme();

  return (
    <View
      style={[styles.container, isDarkMode && { backgroundColor: palette.bg }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.profileScrollContent,
          { paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* A. Centered Curved Top Hero & Overlapping Avatar */}
        <View style={styles.curvedHeroWrapper}>
          <View style={styles.curvedBackdropBox}>
            <Svg
              width="100%"
              height={86}
              viewBox="0 0 360 86"
              preserveAspectRatio="none"
            >
              <Path
                d="M 0,0 L 360,0 L 360,52 Q 180,94 0,52 Z"
                fill={isDarkMode ? "#172554" : "#EFF6FF"}
              />
              <Path
                d="M 0,52 Q 180,94 360,52"
                stroke={isDarkMode ? "#1E3A8A" : "#BFDBFE"}
                strokeWidth={1.2}
                fill="none"
              />
            </Svg>
          </View>

          <View style={styles.avatarOuterWrapper}>
            <View
              style={[
                styles.heroAvatarCircle,
                isDarkMode && styles.heroAvatarCircleDark,
                isNeutralDark && { borderColor: palette.bg },
              ]}
            >
              <Skeleton
                width={84}
                height={84}
                borderRadius={42}
                backgroundColor="rgba(255,255,255,0.20)"
              />
            </View>
          </View>

          <View style={styles.heroIdentityBlock}>
            <Skeleton width={168} height={22} borderRadius={6} />
            <Skeleton
              width={118}
              height={14}
              borderRadius={5}
              style={{ marginTop: 6 }}
            />
            <View style={styles.heroStatusLocationRow}>
              <Skeleton width={128} height={24} borderRadius={999} />
              <Skeleton width={116} height={14} borderRadius={5} />
            </View>
          </View>
        </View>

        <View style={styles.dossierBodyStack}>
          {/* Group 1: Digital Resident ID Card Skeleton */}
          <View
            style={[
              styles.verifiedCredentialCard,
              isDarkMode && styles.verifiedCredentialCardDark,
            ]}
          >
            <View style={styles.credentialTopRow}>
              <View style={{ flex: 1, gap: 6 }}>
                <Skeleton
                  width={116}
                  height={11}
                  borderRadius={4}
                  backgroundColor="rgba(255,255,255,0.22)"
                />
                <Skeleton
                  width={176}
                  height={16}
                  borderRadius={5}
                  backgroundColor="rgba(255,255,255,0.28)"
                />
              </View>
              <View style={[styles.credentialMetaRight, { gap: 5 }]}>
                <Skeleton
                  width={78}
                  height={11}
                  borderRadius={4}
                  backgroundColor="rgba(255,255,255,0.22)"
                />
                <Skeleton
                  width={42}
                  height={14}
                  borderRadius={4}
                  backgroundColor="rgba(255,255,255,0.28)"
                />
              </View>
            </View>

            <Skeleton
              width="100%"
              height={42}
              borderRadius={12}
              backgroundColor="rgba(255,255,255,0.24)"
            />
          </View>

          {/* Group 2: Account & Contact Skeleton */}
          <View
            style={[
              styles.dossierCard,
              isDarkMode && styles.dossierCardDark,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={{ paddingTop: 10, paddingBottom: 4 }}>
              <Skeleton width={112} height={11} borderRadius={4} />
            </View>

            {ACCOUNT_ROW_WIDTHS.map((row, idx) => (
              <View
                key={idx}
                style={[
                  styles.dossierRow,
                  idx < ACCOUNT_ROW_WIDTHS.length - 1 && styles.dossierRowDivider,
                  idx < ACCOUNT_ROW_WIDTHS.length - 1 &&
                    isDarkMode &&
                    styles.dossierRowDividerDark,
                  idx < ACCOUNT_ROW_WIDTHS.length - 1 &&
                    isNeutralDark && { borderBottomColor: palette.divider },
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Skeleton width={16} height={16} borderRadius={4} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Skeleton width={row.label} height={13} borderRadius={5} />
                  <Skeleton width={row.value} height={13} borderRadius={5} />
                </View>
              </View>
            ))}
          </View>

          {/* Group 3: Civic Residency & Identity Skeleton */}
          <View
            style={[
              styles.dossierCard,
              isDarkMode && styles.dossierCardDark,
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={{ paddingTop: 10, paddingBottom: 4 }}>
              <Skeleton width={148} height={11} borderRadius={4} />
            </View>

            {CIVIC_ROW_WIDTHS.map((row, idx) => (
              <View
                key={idx}
                style={[
                  styles.dossierRow,
                  idx < CIVIC_ROW_WIDTHS.length - 1 && styles.dossierRowDivider,
                  idx < CIVIC_ROW_WIDTHS.length - 1 &&
                    isDarkMode &&
                    styles.dossierRowDividerDark,
                  idx < CIVIC_ROW_WIDTHS.length - 1 &&
                    isNeutralDark && { borderBottomColor: palette.divider },
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Skeleton width={16} height={16} borderRadius={4} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Skeleton width={row.label} height={13} borderRadius={5} />
                  <Skeleton width={row.value} height={13} borderRadius={5} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
