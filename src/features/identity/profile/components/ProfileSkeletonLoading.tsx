import React, { useEffect, useState } from "react";
import { Animated, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "../../styles/ProfileScreen.styles";

function SkeletonItem({
  width,
  height,
  borderRadius = 8,
  backgroundColor,
  style,
}: {
  width?: number | string;
  height: number;
  borderRadius?: number;
  backgroundColor?: string;
  style?: any;
}) {
  const { isDarkMode } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.35));

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  const baseColor = backgroundColor || (isDarkMode ? "#2A3656" : "#E2E8F0");

  return (
    <Animated.View
      style={[
        {
          width: width ?? "100%",
          height,
          borderRadius,
          backgroundColor: baseColor,
          opacity,
        },
        style,
      ]}
    />
  );
}

const INFO_ROW_WIDTHS = [
  { label: 74, value: 142 },
  { label: 78, value: 126 },
  { label: 96, value: 158 },
  { label: 102, value: 118 },
  { label: 86, value: 108 },
  { label: 118, value: 112 },
  { label: 68, value: 114 },
];

export function ProfileSkeletonLoading({ isDarkMode }: { isDarkMode: boolean }) {
  const insets = useSafeAreaInsets();
  const dividerColor = isDarkMode ? "#2D3B5E" : "#E2E8F0";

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
      >
        {/* Civentral Pass Hero Card Skeleton (~195px) */}
        <View
          style={[
            styles.residentPassCard,
            isDarkMode && styles.residentPassCardDark,
            { minHeight: 195 },
          ]}
        >
          <View style={styles.passTopRow}>
            <SkeletonItem
              width={106}
              height={11}
              borderRadius={4}
              backgroundColor="rgba(255,255,255,0.22)"
            />
            <SkeletonItem
              width={118}
              height={22}
              borderRadius={6}
              backgroundColor="rgba(255,255,255,0.28)"
            />
          </View>

          <View style={styles.passIdentityRow}>
            <SkeletonItem
              width={64}
              height={64}
              borderRadius={32}
              backgroundColor="rgba(255,255,255,0.22)"
            />
            <View style={{ flex: 1, gap: 7 }}>
              <SkeletonItem
                width="74%"
                height={20}
                borderRadius={6}
                backgroundColor="rgba(255,255,255,0.28)"
              />
              <SkeletonItem
                width="48%"
                height={13}
                borderRadius={5}
                backgroundColor="rgba(255,255,255,0.2)"
              />
              <SkeletonItem
                width="62%"
                height={12}
                borderRadius={5}
                backgroundColor="rgba(255,255,255,0.18)"
              />
            </View>
          </View>

          <View style={styles.passFooterRow}>
            <View style={{ gap: 5 }}>
              <SkeletonItem
                width={76}
                height={10}
                borderRadius={4}
                backgroundColor="rgba(255,255,255,0.2)"
              />
              <SkeletonItem
                width={94}
                height={13}
                borderRadius={4}
                backgroundColor="rgba(255,255,255,0.25)"
              />
            </View>
            <SkeletonItem
              width={108}
              height={34}
              borderRadius={10}
              backgroundColor="rgba(255,255,255,0.28)"
            />
          </View>
        </View>

        {/* Personal & Address Info Card Skeleton (7 compact rows + 1 stacked address row) */}
        <View
          style={[
            styles.infoCard,
            isDarkMode && {
              backgroundColor: "#1C2541",
              borderColor: "#2D3B5E",
            },
          ]}
        >
          <View style={styles.infoCardHeader}>
            <SkeletonItem width={165} height={18} borderRadius={6} />
            <SkeletonItem width={78} height={14} borderRadius={5} />
          </View>

          <View style={styles.kvList}>
            {INFO_ROW_WIDTHS.map((row, index) => (
              <View
                key={index}
                style={[
                  styles.kvRow,
                  styles.kvRowDivider,
                  { borderBottomColor: dividerColor },
                ]}
              >
                <SkeletonItem width={row.label} height={13} borderRadius={5} />
                <SkeletonItem width={row.value} height={13} borderRadius={5} />
              </View>
            ))}

            {/* Stacked Full-Width Residential Address Row */}
            <View style={styles.kvStackedRow}>
              <SkeletonItem width={120} height={12} borderRadius={5} />
              <SkeletonItem width="94%" height={14} borderRadius={5} />
              <SkeletonItem width="64%" height={14} borderRadius={5} />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
