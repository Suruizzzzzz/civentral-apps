import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safeGoBack } from "@/src/utils";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
} from "../grant/api/grantApi";

import { styles } from "./styles/NewApplicant.styles";

const videoLight = require("@/assets/images/video-light-robot.mp4");
const videoDark = require("@/assets/images/video-dark-robot.mp4");

export function NewApplicantScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const robotPlayer = useVideoPlayer(
    isDarkMode ? videoDark : videoLight,
    (player) => {
      player.loop = true;
      player.muted = true;
      player.play();
    }
  );

  const [isLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [grantOverview, setGrantOverview] = useState<CitizenGrantOverviewData | null>(null);

  const loadGrantOverview = useCallback(async () => {
    try {
      const overview = await fetchCitizenGrantOverview();
      setGrantOverview(overview);
    } catch {
      setGrantOverview(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGrantOverview();
    }, [loadGrantOverview])
  );

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadGrantOverview();
    setRefreshing(false);
  }, [loadGrantOverview]);

  const canSubmitGrantRequirements = Boolean(
    grantOverview?.eligible &&
      (!grantOverview?.has_existing_application ||
        grantOverview?.application?.grant_status === "Draft")
  );

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom + 124, 136) },
      ]}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? "#0B132B" : "#F8FAFC",
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={isDarkMode ? "#38BDF8" : "#2563EB"}
          colors={["#2563EB"]}
        />
      }
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => safeGoBack(router, "/education")}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.backIconCircle,
            isDarkMode && { backgroundColor: "#1C2541", borderColor: "#3A506B" },
          ]}
        >
          <IconSymbol
            name="chevron.left"
            size={18}
            color={isDarkMode ? "#38BDF8" : "#0284C7"}
          />
        </View>
        <Text
          style={[
            styles.backText,
            isDarkMode && {
              color: "#38BDF8",
            },
          ]}
        >
          Back to Education Hub
        </Text>
      </TouchableOpacity>

      {/* SKELETON LOADING OR CONTENT */}
      {isLoading ? (
        <View style={{ gap: 16 }}>
          {/* HEADER SKELETON */}
          <View
            style={[
              styles.headerCard,
              isDarkMode && {
                backgroundColor: "#01091D",
                borderColor: "#0D213F",
              },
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
              isDarkMode && {
                backgroundColor: "#031731",
                borderColor: "#0E2D56",
              },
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
              isDarkMode && {
                backgroundColor: "#03132A",
                borderColor: "#0B264A",
              },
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
              isDarkMode && {
                backgroundColor: "#071D37",
                borderColor: "#0F3866",
              },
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
              isDarkMode && {
                backgroundColor: "#01091D",
                borderColor: "#0D213F",
              },
            ]}
          >
            <View style={styles.headerContent}>
              <Text
                style={[styles.headerTitle, isDarkMode && { color: "#F8FAFC" }]}
              >
                New Scholarship Application
              </Text>
              <Text
                style={[styles.headerSub, isDarkMode && { color: "#CBD5E1" }]}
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

          {/* PRIORITY CARD: SUBMIT GRANT REQUIREMENTS (APPROVED NEW APPLICANT) */}
          {canSubmitGrantRequirements ? (
            <View
              style={[
                styles.optionCard,
                {
                  borderColor: isDarkMode ? "rgba(245, 158, 11, 0.35)" : "#F59E0B",
                  backgroundColor: isDarkMode ? "#1A202C" : "#FFFFFF",
                },
              ]}
            >
              <View style={styles.optionCardTopRow}>
                <View
                  style={[
                    styles.optionIconBadgeAmber,
                    isDarkMode && {
                      backgroundColor: "rgba(245, 158, 11, 0.16)",
                      borderColor: "rgba(245, 158, 11, 0.35)",
                    },
                  ]}
                >
                  <Ionicons
                    name="document-attach-outline"
                    size={20}
                    color={isDarkMode ? "#FBBF24" : "#B45309"}
                  />
                </View>

                <View
                  style={[
                    styles.optionRecTag,
                    {
                      backgroundColor: isDarkMode
                        ? "rgba(245, 158, 11, 0.16)"
                        : "#FEF3C7",
                      borderWidth: 1,
                      borderColor: isDarkMode
                        ? "rgba(245, 158, 11, 0.35)"
                        : "#FCD34D",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionRecTagText,
                      { color: isDarkMode ? "#FBBF24" : "#B45309" },
                    ]}
                  >
                    1 ACTION REQUIRED
                  </Text>
                </View>
              </View>

              <Text style={[styles.optionCardTitle, isDarkMode && { color: "#F8FAFC" }]}>
                Submit Grant Requirements
              </Text>

              <Text style={[styles.optionCardDesc, isDarkMode && { color: "#CBD5E1" }]}>
                Your scholarship is approved. Upload your Certificate of Registration (COR) and Statement of Account (SOA) to start your grant payout.
              </Text>

              <TouchableOpacity
                style={[styles.optionPrimaryBtn, { backgroundColor: "#D97706" }]}
                onPress={() =>
                  router.push("/education/grant/application?autostart=1" as any)
                }
                activeOpacity={0.8}
              >
                <Text style={styles.optionPrimaryBtnText}>
                  Start Grant Application →
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* CARD 1: SCHOLARSHIP MATCHING */}
          <View
            style={[
              styles.optionCard,
              isDarkMode && {
                backgroundColor: "#031731",
                borderColor: "#0E2D56",
              },
            ]}
          >
            <View style={styles.optionCardTopRow}>
              <View
                style={[
                  styles.optionIconBadgeBlue,
                  isDarkMode && { backgroundColor: "#1E3A8A", borderColor: "#1D4ED8" },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={20}
                  color={isDarkMode ? "#60A5FA" : "#2563EB"}
                />
              </View>

              <View
                style={[
                  styles.optionRecTag,
                  isDarkMode && { backgroundColor: "#3B82F6" },
                ]}
              >
                <Text style={styles.optionRecTagText}>RECOMMENDED</Text>
              </View>
            </View>

            <Text style={[styles.optionCardTitle, isDarkMode && { color: "#F8FAFC" }]}>
              Scholarship Matching
            </Text>

            <Text style={[styles.optionCardDesc, isDarkMode && { color: "#CBD5E1" }]}>
              Answer a few questions to match with eligible programs.
            </Text>

            <TouchableOpacity
              style={[
                styles.optionPrimaryBtn,
                isDarkMode && { backgroundColor: "#3B82F6" },
              ]}
              onPress={() => router.push('/education/new-applicant/matching' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.optionPrimaryBtnText}>Start Matching →</Text>
            </TouchableOpacity>
          </View>

          {/* CARD 2: BROWSE SCHOLARSHIPS */}
          <View
            style={[
              styles.optionCard,
              isDarkMode && {
                backgroundColor: "#03132A",
                borderColor: "#0B264A",
              },
            ]}
          >
            <View style={styles.optionCardTopRow}>
              <View
                style={[
                  styles.optionIconBadgeTeal,
                  isDarkMode && { backgroundColor: "#0C4A6E", borderColor: "#0284C7" },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={isDarkMode ? "#38BDF8" : "#0284C7"}
                />
              </View>
            </View>

            <Text style={[styles.optionCardTitle, isDarkMode && { color: "#F8FAFC" }]}>
              Browse Scholarships
            </Text>

            <Text style={[styles.optionCardDesc, isDarkMode && { color: "#CBD5E1" }]}>
              Explore all open city scholarship programs directly.
            </Text>

            <TouchableOpacity
              style={[
                styles.optionSecondaryBtn,
                isDarkMode && {
                  backgroundColor: "#0F172A",
                  borderColor: "#38BDF8",
                },
              ]}
              onPress={() => router.push('/education/new-applicant/browse-scholarships' as any)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionSecondaryBtnText,
                  isDarkMode && { color: "#38BDF8" },
                ]}
              >
                Explore Programs →
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}
