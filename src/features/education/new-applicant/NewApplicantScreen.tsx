import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useTheme } from "@/src/context/ThemeContext";

import { fetchApplicationCompliance, ApplicationComplianceData } from "../compliance/api/newApplicantComplianceApi";
import { styles } from "./styles/NewApplicant.styles";

const videoLight = require("@/assets/images/video-light-robot.mp4");
const videoDark = require("@/assets/images/video-dark-robot.mp4");

const complianceLight = require("@/assets/images/compliance-light.png");
const complianceDark = require("@/assets/images/compliance-dark.png");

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

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [complianceData, setComplianceData] = useState<ApplicationComplianceData | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const comp = await fetchApplicationCompliance().catch(() => null);
      setComplianceData(comp);
    } catch (err) {
      console.warn("[NewApplicantScreen] loadData error:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const appAllRequests = complianceData?.compliance_requests || [];
  const actionableRequests = appAllRequests.filter(
    (item) => item.status === "Pending" || item.status === "Overdue"
  );
  const actionableCount = actionableRequests.length;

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
        onPress={() => router.back()}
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
              <View style={styles.optionCardTitleGroup}>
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
                <Text
                  style={[styles.optionCardTitle, isDarkMode && { color: "#F8FAFC" }]}
                  numberOfLines={1}
                >
                  Use Scholarship Matching
                </Text>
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

            <Text
              style={[styles.optionCardDesc, isDarkMode && { color: "#CBD5E1" }]}
              numberOfLines={1}
            >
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
              <View style={styles.optionCardTitleGroup}>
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
                <Text
                  style={[styles.optionCardTitle, isDarkMode && { color: "#F8FAFC" }]}
                  numberOfLines={1}
                >
                  Browse Scholarships
                </Text>
              </View>
            </View>

            <Text
              style={[styles.optionCardDesc, isDarkMode && { color: "#CBD5E1" }]}
              numberOfLines={1}
            >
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

          {/* CARD 3: COMPLIANCE */}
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
              <Image
                source={isDarkMode ? complianceDark : complianceLight}
                style={styles.artworkImage}
                resizeMode="contain"
              />

              <View style={styles.cardContent}>
                <View style={styles.badgeRow}>
                  {actionableCount > 0 ? (
                    <View
                      style={[
                        styles.warningBadge,
                        isDarkMode && { backgroundColor: "#78350F" },
                      ]}
                    >
                      <IconSymbol
                        name="exclamationmark.triangle.fill"
                        size={11}
                        color={isDarkMode ? "#FDE68A" : "#B45309"}
                      />
                      <Text
                        style={[
                          styles.warningBadgeText,
                          isDarkMode && { color: "#FDE68A" },
                        ]}
                      >
                        {actionableCount} Action Required
                      </Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.neutralBadge,
                        isDarkMode && { backgroundColor: "#064E3B" },
                      ]}
                    >
                      <IconSymbol
                        name="checkmark.circle.fill"
                        size={11}
                        color={isDarkMode ? "#34D399" : "#16A34A"}
                      />
                      <Text
                        style={[
                          styles.neutralBadgeText,
                          isDarkMode && { color: "#34D399" },
                        ]}
                      >
                        All Clear
                      </Text>
                    </View>
                  )}
                </View>

                <Text
                  style={[styles.cardTitle, isDarkMode && { color: "#F8FAFC" }]}
                >
                  Compliance
                </Text>
                <Text
                  style={[styles.cardSub, isDarkMode && { color: "#CBD5E1" }]}
                >
                  {actionableCount > 0
                    ? `Action required: You have ${actionableCount} document replacement request${actionableCount > 1 ? 's' : ''} to complete.`
                    : "Your application has no outstanding requirements. Review and submit document corrections if requested for your scholarship application."}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.cardBottomRow,
                isDarkMode && { borderTopColor: "#0E2C52" },
              ]}
            >
              <View style={styles.pillGroup}>
                <View
                  style={[
                    styles.infoPill,
                    isDarkMode && { backgroundColor: "#0B2749" },
                  ]}
                >
                  <IconSymbol
                    name="doc.text.fill"
                    size={13}
                    color={isDarkMode ? "#94A3B8" : "#64748B"}
                  />
                  <Text
                    style={[
                      styles.infoPillText,
                      isDarkMode && { color: "#CBD5E1" },
                    ]}
                  >
                    Document corrections
                  </Text>
                </View>

                <View
                  style={[
                    styles.infoPill,
                    isDarkMode && { backgroundColor: "#0B2749" },
                  ]}
                >
                  <IconSymbol
                    name={actionableCount > 0 ? "clock.fill" : "checkmark.circle.fill"}
                    size={13}
                    color={actionableCount > 0 ? (isDarkMode ? "#FDE68A" : "#B45309") : (isDarkMode ? "#34D399" : "#16A34A")}
                  />
                  <Text
                    style={[
                      styles.infoPillText,
                      isDarkMode && { color: "#CBD5E1" },
                    ]}
                  >
                    {actionableCount > 0
                      ? `${actionableCount} Action required`
                      : "No pending action"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.secondaryActionBtn,
                  isDarkMode && { borderColor: "#38BDF8" },
                ]}
                onPress={() => router.push('/education/new-applicant/compliance' as any)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.secondaryActionBtnText,
                    isDarkMode && { color: "#38BDF8" },
                  ]}
                >
                  View Compliance
                </Text>
                <IconSymbol
                  name="chevron.right"
                  size={14}
                  color={isDarkMode ? "#38BDF8" : "#0284C7"}
                />
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}
