import { Search, Sparkles } from "lucide-react-native";
import { SharedAxisZView } from "@/src/components/motion/SharedAxisZView";
import { SeamlessBackHeader } from "@/src/components/common/SeamlessBackHeader";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safeGoBack } from "@/src/utils";
import { Skeleton } from "@/src/components/ui/Skeleton";

import { useEducationTheme } from "../styles/common.styles";
import { styles } from "./styles/NewApplicant.styles";

const videoLight = require("@/assets/images/video-light-robot.mp4");
const videoDark = require("@/assets/images/video-dark-robot.mp4");
const videoSoftDark = require("@/assets/images/video-dark-robot-softdark.mp4");

export function NewApplicantScreen() {
  const router = useRouter();
  const {
    themeMode,
    isDarkMode,
    isNeutralDark,
    palette,
    bg,
    card,
    primaryBtn,
    primaryBtnText,
    outlineBtn,
    outlineBtnText,
    iconTile,
    badge,
    badgeText,
  } = useEducationTheme();
  const insets = useSafeAreaInsets();

  const robotPlayer = useVideoPlayer(
    themeMode === "neutral-dark"
      ? videoSoftDark
      : themeMode === "blue-dark" || isDarkMode
        ? videoDark
        : videoLight,
    (player) => {
      player.loop = true;
      player.muted = true;
      player.play();
    }
  );

  const [isLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 300);
  }, []);

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={bg}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Education Hub"
        onPress={() => safeGoBack(router, "/education")}
      />

      {/* SKELETON LOADING OR CONTENT */}
      {isLoading ? (
        <View style={{ gap: 16 }}>
          {/* HEADER SKELETON */}
          <View
            style={[
              styles.headerCard,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#01091D",
                      borderColor: "#0D213F",
                    }),
            ]}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Skeleton
                width={180}
                height={26}
                borderRadius={8}
                style={{ marginBottom: 8 }}
              />
              <Skeleton width="90%" height={16} borderRadius={4} />
            </View>
            <Skeleton width={110} height={90} borderRadius={16} />
          </View>

          {/* CARD 1 SKELETON */}
          <View
            style={[
              styles.card,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#031731",
                      borderColor: "#0E2D56",
                    }),
            ]}
          >
            <View style={styles.cardMainRow}>
              <Skeleton width={95} height={95} borderRadius={16} />
              <View style={{ flex: 1 }}>
                <Skeleton
                  width={90}
                  height={20}
                  borderRadius={10}
                  style={{ marginBottom: 8 }}
                />
                <Skeleton
                  width={150}
                  height={20}
                  borderRadius={6}
                  style={{ marginBottom: 6 }}
                />
                <Skeleton width="90%" height={14} borderRadius={4} />
              </View>
            </View>
            <View style={{ gap: 10, marginTop: 12 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Skeleton width={120} height={24} borderRadius={12} />
                <Skeleton width={90} height={24} borderRadius={12} />
              </View>
              <Skeleton width="100%" height={40} borderRadius={20} />
            </View>
          </View>

          {/* CARD 2 SKELETON */}
          <View
            style={[
              styles.card,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#03132A",
                      borderColor: "#0B264A",
                    }),
            ]}
          >
            <View style={styles.cardMainRow}>
              <Skeleton width={95} height={95} borderRadius={16} />
              <View style={{ flex: 1 }}>
                <Skeleton
                  width={140}
                  height={20}
                  borderRadius={6}
                  style={{ marginBottom: 6 }}
                />
                <Skeleton width="90%" height={14} borderRadius={4} />
              </View>
            </View>
            <View style={{ gap: 10, marginTop: 12 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Skeleton width={100} height={24} borderRadius={12} />
                <Skeleton width={110} height={24} borderRadius={12} />
              </View>
              <Skeleton width="100%" height={40} borderRadius={20} />
            </View>
          </View>


          {/* CARD 3 SKELETON: COMPLIANCE */}
          <View
            style={[
              styles.card,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#071D37",
                      borderColor: "#0F3866",
                    }),
            ]}
          >
            <View style={styles.cardMainRow}>
              <Skeleton width={95} height={95} borderRadius={16} />
              <View style={{ flex: 1 }}>
                <Skeleton
                  width={150}
                  height={20}
                  borderRadius={6}
                  style={{ marginBottom: 6 }}
                />
                <Skeleton width="90%" height={14} borderRadius={4} />
              </View>
            </View>
            <View style={{ gap: 10, marginTop: 12 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Skeleton width={120} height={24} borderRadius={12} />
                <Skeleton width={90} height={24} borderRadius={12} />
              </View>
              <Skeleton width="100%" height={40} borderRadius={20} />
            </View>
          </View>
        </View>
      ) : (
        <>
          {/* HERO HEADER CARD (ROBOT ARTWORK) */}
          <View
            style={[
              styles.headerCard,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#01091D",
                      borderColor: "#0D213F",
                    }),
            ]}
          >
            <View style={styles.headerContent}>
              <Text
                style={[styles.headerTitle, isDarkMode && { color: palette.text }]}
              >
                New Scholarship Application
              </Text>
              <Text
                style={[styles.headerSub, isDarkMode && { color: palette.textSecondary }]}
              >
                How would you like to find a scholarship?
              </Text>
            </View>

            <VideoView
              player={robotPlayer}
              style={styles.robotArtwork}
              contentFit="contain"
              nativeControls={false}
            />
          </View>

          {/* CARD 1: SCHOLARSHIP MATCHING */}
          <View
            style={[
              styles.optionCard,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#031731",
                      borderColor: "#0E2D56",
                    }),
            ]}
          >
            <View style={styles.optionCardTopRow}>
              <View
                style={[
                  styles.optionIconBadgeBlue,
                  isDarkMode &&
                    (isNeutralDark
                      ? iconTile
                      : { backgroundColor: "#1E3A8A", borderColor: "#1E3A8A" }),
                ]}
              >
                <Sparkles
                  size={20}
                  color={palette.accent}
                />
              </View>

              <View
                style={[
                  styles.optionRecTag,
                  isDarkMode && (isNeutralDark ? badge : { backgroundColor: "#1E3A8A" }),
                ]}
              >
                <Text style={[styles.optionRecTagText, isNeutralDark && badgeText]}>
                  RECOMMENDED
                </Text>
              </View>
            </View>

            <Text style={[styles.optionCardTitle, isDarkMode && { color: palette.text }]}>
              Scholarship Matching
            </Text>

            <Text style={[styles.optionCardDesc, isDarkMode && { color: palette.textSecondary }]}>
              Answer a few questions to match with eligible programs.
            </Text>

            <TouchableOpacity
              style={[
                styles.optionPrimaryBtn,
                isDarkMode && primaryBtn,
              ]}
              onPress={() => router.push('/education/new-applicant/matching' as any)}
              activeOpacity={0.8}
            >
              <Text style={[styles.optionPrimaryBtnText, isNeutralDark && primaryBtnText]}>
                Start Matching →
              </Text>
            </TouchableOpacity>
          </View>

          {/* CARD 2: BROWSE SCHOLARSHIPS */}
          <View
            style={[
              styles.optionCard,
              isDarkMode &&
                (isNeutralDark
                  ? card
                  : {
                      backgroundColor: "#03132A",
                      borderColor: "#0B264A",
                    }),
            ]}
          >
            <View style={styles.optionCardTopRow}>
              <View
                style={[
                  styles.optionIconBadgeTeal,
                  isDarkMode &&
                    (isNeutralDark
                      ? iconTile
                      : { backgroundColor: "#0C4A6E", borderColor: "#1E3A8A" }),
                ]}
              >
                <Search
                  size={20}
                  color={palette.accent}
                />
              </View>
            </View>

            <Text style={[styles.optionCardTitle, isDarkMode && { color: palette.text }]}>
              Browse Scholarships
            </Text>

            <Text style={[styles.optionCardDesc, isDarkMode && { color: palette.textSecondary }]}>
              Explore all open city scholarship programs directly.
            </Text>

            <TouchableOpacity
              style={[
                styles.optionSecondaryBtn,
                isDarkMode && outlineBtn,
              ]}
              onPress={() => router.push('/education/new-applicant/browse-scholarships' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionSecondaryBtnText,
                  isDarkMode && outlineBtnText,
                ]}
              >
                Explore Programs →
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
    </SharedAxisZView>
  );
}
