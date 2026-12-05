import React, { useEffect, useRef, useState } from "react";
import {
  Clipboard,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/context/ThemeContext";
import { OfflineNotice } from "@/src/components/common/OfflineNotice";
import { formatDate } from "@/src/utils";
import { resolveCitizenCategory } from "./components/OfficialCitizenCard";
import { ProfileSkeletonLoading } from "./profile/components";
import { useProfileData } from "./profile/hooks";
import { CitizenQrModal, EditProfileModal } from "./profile/modals";
import { styles } from "./styles/ProfileScreen.styles";

function sanitizeCityBranding(value: string): string {
  return value
    .replace(/\bCaloocan\s+City\b/gi, "Civentral City")
    .replace(/\bCaloocan\b/gi, "Civentral");
}

function normalizeDistrictAndAddress(value: string): string {
  return sanitizeCityBranding(value)
    .replace(/\bDistrict\s+District\b/gi, "District")
    .replace(/\bBarangay\s+Barangay\b/gi, "Barangay")
    .trim();
}

function formatPassLocation(
  barangay: string,
  district: string,
  city: string,
): string {
  const cleanBrgy = sanitizeCityBranding(barangay.trim());
  const brgyPart = cleanBrgy
    ? /^barangay\b/i.test(cleanBrgy) || /^brgy\.?\b/i.test(cleanBrgy)
      ? cleanBrgy
      : `Brgy. ${cleanBrgy}`
    : "";
  const cleanDistrict = sanitizeCityBranding(district.trim()).replace(
    /^District\s+District\b/i,
    "District",
  );
  const districtPart = cleanDistrict
    ? /^district\b/i.test(cleanDistrict)
      ? cleanDistrict
      : `District ${cleanDistrict}`
    : "";

  const cleanCity = sanitizeCityBranding(city.trim());
  const parts = [brgyPart, districtPart, cleanCity].filter(Boolean);
  return parts.length > 0
    ? parts.join(" • ")
    : `${cleanCity || "Civentral City"} Resident`;
}

function getHeroStatusBadgeConfig(params: {
  isVerified: boolean;
  isGuestMode: boolean;
  isUnderReview: boolean;
  isReturned: boolean;
  isRejected: boolean;
  isDarkMode: boolean;
}) {
  const {
    isVerified,
    isGuestMode,
    isUnderReview,
    isReturned,
    isRejected,
    isDarkMode,
  } = params;

  if (isVerified) {
    return {
      label: "VERIFIED RESIDENT",
      bg: isDarkMode ? "#064E3B" : "#DCFCE7",
      border: isDarkMode ? "#059669" : "#BBF7D0",
      text: isDarkMode ? "#4ADE80" : "#15803D",
      icon: "checkmark-circle" as const,
    };
  }
  if (isGuestMode) {
    return {
      label: "GUEST SESSION",
      bg: isDarkMode ? "#1C2541" : "#F1F5F9",
      border: isDarkMode ? "#3A506B" : "#CBD5E1",
      text: isDarkMode ? "#94A3B8" : "#475569",
      icon: "person-outline" as const,
    };
  }
  if (isReturned) {
    return {
      label: "ACTION REQUIRED",
      bg: isDarkMode ? "rgba(234, 88, 12, 0.2)" : "#FFEDD5",
      border: isDarkMode ? "#EA580C" : "#FED7AA",
      text: isDarkMode ? "#FDBA74" : "#C2410C",
      icon: "alert-circle-outline" as const,
    };
  }
  if (isRejected) {
    return {
      label: "VERIFICATION REJECTED",
      bg: isDarkMode ? "#3B1D28" : "#FEE2E2",
      border: isDarkMode ? "#991B1B" : "#FECACA",
      text: isDarkMode ? "#F87171" : "#B91C1C",
      icon: "close-circle-outline" as const,
    };
  }
  if (isUnderReview) {
    return {
      label: "UNDER REVIEW",
      bg: isDarkMode ? "rgba(217, 119, 6, 0.2)" : "#FEF3C7",
      border: isDarkMode ? "#B45309" : "#FDE68A",
      text: isDarkMode ? "#FBBF24" : "#B45309",
      icon: "time-outline" as const,
    };
  }
  return {
    label: "UNVERIFIED",
    bg: isDarkMode ? "#1C2541" : "#F1F5F9",
    border: isDarkMode ? "#3A506B" : "#CBD5E1",
    text: isDarkMode ? "#CBD5E1" : "#475569",
    icon: "shield-outline" as const,
  };
}

/**
 * Centered curved-header Citizen Profile & Identity screen.
 * Settings live in the dedicated Settings screen accessed via the header gear icon.
 */
export function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    isGuest?: string;
    email?: string;
    phone?: string;
    citizenUserId?: string;
    openDigitalId?: string;
  }>();

  const {
    isGuestMode,
    isLoadingApi,
    isRefreshing,
    isSavingProfile,
    isOffline,
    userProfile,
    verificationStatus,
    verificationData,
    isCitizenApproved,
    effectiveCitizenIdNumber,
    verifiedPhotoUrl,
    verifiedMunicipalAddress,
    handleRefresh,
    handleSaveProfile,
  } = useProfileData(params);

  const { isDarkMode } = useTheme();
  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [isEditProfileModalVisible, setIsEditProfileModalVisible] =
    useState(false);
  const [avatarPhotoError, setAvatarPhotoError] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAvatarPhotoError(false);
  }, [verifiedPhotoUrl]);

  useEffect(() => {
    if (params.openDigitalId === "true") {
      setIsQrModalVisible(true);
      router.setParams({ openDigitalId: undefined });
    }
  }, [params.openDigitalId, router]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (isLoadingApi) {
    return <ProfileSkeletonLoading isDarkMode={isDarkMode} />;
  }

  const isVerified = isCitizenApproved;
  const isUnderReview =
    verificationStatus === "Pending" || verificationStatus === "Under_Review";
  const isReturned = verificationStatus === "Returned_For_Correction";
  const isRejected = verificationStatus === "Rejected";

  const displayName =
    verificationData?.full_name ||
    userProfile.fullName ||
    (isGuestMode ? "Guest Resident" : "Civentral Resident");

  const displayBarangay =
    verificationData?.barangay || userProfile.barangay || "";
  const displayDistrict = verificationData?.district || "";
  const displayCity = sanitizeCityBranding(
    userProfile.city || "Civentral City",
  );
  const passLocation = formatPassLocation(
    displayBarangay,
    displayDistrict,
    displayCity,
  );

  const rawAddress =
    verifiedMunicipalAddress ||
    verificationData?.street_address ||
    userProfile.address ||
    "";
  const displayAddress = rawAddress
    ? normalizeDistrictAndAddress(rawAddress)
    : "Not set";

  const rawDob = verificationData?.birth_date || userProfile.birthDate || "";
  const displayDob = rawDob ? formatDate(rawDob, rawDob) : "Not set";

  const genderCivilParts = [
    verificationData?.sex,
    verificationData?.civil_status || userProfile.civilStatus,
  ].filter(Boolean);
  const displayGenderCivil =
    genderCivilParts.length > 0 ? genderCivilParts.join(" • ") : "Not set";

  const displayId = effectiveCitizenIdNumber || userProfile.citizenId || "";
  const statusBadge = getHeroStatusBadgeConfig({
    isVerified,
    isGuestMode,
    isUnderReview,
    isReturned,
    isRejected,
    isDarkMode,
  });

  const citizenCategory = isVerified
    ? resolveCitizenCategory(
        rawDob || null,
        Boolean(verificationData?.is_pwd || verificationData?.pwd),
        Boolean(
          verificationData?.is_non_resident || verificationData?.non_resident,
        ),
      )
    : null;

  const cleanBrgyLabel = displayBarangay
    ? /^barangay\b/i.test(displayBarangay.trim()) ||
      /^brgy\.?\b/i.test(displayBarangay.trim())
      ? sanitizeCityBranding(displayBarangay.trim())
      : `Brgy. ${sanitizeCityBranding(displayBarangay.trim())}`
    : displayCity;

  const handleOpenVerification = () => {
    if (isGuestMode) {
      router.push("/(auth)" as any);
      return;
    }
    router.push("/(auth)/verify-citizen" as any);
  };

  const handleCopyCitizenId = () => {
    if (!displayId) return;
    Clipboard.setString(displayId);
    setCopiedId(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(false), 1800);
  };

  const unverifiedActionCopy = isGuestMode
    ? {
        icon: "person-circle-outline" as const,
        title: "Sign In for Official Citizen Services",
        description:
          "Sign in or register an account to verify your residency and unlock your Digital Resident QR ID.",
        ctaLabel: "Sign In to Continue →",
      }
    : isReturned
      ? {
          icon: "alert-circle-outline" as const,
          title: "Corrections Needed on Verification",
          description:
            verificationData?.admin_action_notes ||
            "Civil Registry requested document updates. Review remarks and resubmit.",
          ctaLabel: "Resubmit Documents →",
        }
      : isRejected
        ? {
            icon: "close-circle-outline" as const,
            title: "Verification Not Approved",
            description:
              verificationData?.rejection_reason ||
              "Your previous verification was not approved. Review the details and re-apply.",
            ctaLabel: "Review & Re-apply →",
          }
        : isUnderReview
          ? {
              icon: "time-outline" as const,
              title: "Identity Verification Under Review",
              description:
                "City Civil Registry officers are reviewing your submitted identification and residency records.",
              ctaLabel: "Check Verification Status →",
            }
          : {
              icon: "shield-checkmark-outline" as const,
              title: "Verify Your Resident Identity",
              description:
                "Verify once with a valid government ID to unlock your official QR Pass and municipal grants.",
              ctaLabel: "Verify Identity to Unlock QR →",
            };

  const iconTint = isDarkMode ? "#38BDF8" : "#176B87";

  return (
    <View
      style={[styles.container, isDarkMode && { backgroundColor: "#0B132B" }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.profileScrollContent,
          { paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          !isGuestMode ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={isDarkMode ? "#38BDF8" : "#176B87"}
            />
          ) : undefined
        }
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
                fill={isDarkMode ? "#1C2541" : "#EBF5FB"}
              />
              <Path
                d="M 0,52 Q 180,94 360,52"
                stroke={isDarkMode ? "#2D3B5E" : "#D3E7F4"}
                strokeWidth={1.2}
                fill="none"
              />
            </Svg>
          </View>

          <TouchableOpacity
            style={styles.avatarOuterWrapper}
            onPress={() => {
              if (!isGuestMode) setIsEditProfileModalVisible(true);
            }}
            disabled={isGuestMode}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={
              isGuestMode ? "Resident avatar" : "Edit profile information"
            }
          >
            <View
              style={[
                styles.heroAvatarCircle,
                isDarkMode && styles.heroAvatarCircleDark,
              ]}
            >
              {isVerified && verifiedPhotoUrl && !avatarPhotoError ? (
                <Image
                  source={{ uri: verifiedPhotoUrl }}
                  style={styles.heroAvatarImage}
                  resizeMode="cover"
                  onError={() => setAvatarPhotoError(true)}
                />
              ) : (
                <Text style={styles.heroAvatarInitials}>
                  {userProfile.initials || (isGuestMode ? "GR" : "C")}
                </Text>
              )}
            </View>

            {!isGuestMode ? (
              <View
                style={[
                  styles.avatarEditBadge,
                  isDarkMode && styles.avatarEditBadgeDark,
                ]}
              >
                <Ionicons
                  name="pencil"
                  size={13}
                  color={isDarkMode ? "#0B132B" : "#FFFFFF"}
                />
              </View>
            ) : null}
          </TouchableOpacity>

          <View style={styles.heroIdentityBlock}>
            <Text
              style={[
                styles.heroDisplayName,
                isDarkMode && styles.heroDisplayNameDark,
              ]}
              numberOfLines={2}
            >
              {displayName}
            </Text>

            {userProfile.email || displayId ? (
              <View style={styles.heroContactSubRow}>
                {userProfile.email ? (
                  <Text
                    style={[
                      styles.heroContactText,
                      isDarkMode && styles.heroContactTextDark,
                    ]}
                    numberOfLines={1}
                  >
                    {userProfile.email}
                  </Text>
                ) : null}
                {userProfile.email && displayId ? (
                  <Text
                    style={[
                      styles.heroContactText,
                      isDarkMode && styles.heroContactTextDark,
                    ]}
                  >
                    |
                  </Text>
                ) : null}
                {displayId ? (
                  <TouchableOpacity
                    style={styles.heroCopyChip}
                    onPress={handleCopyCitizenId}
                    activeOpacity={0.65}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy ID ${displayId}`}
                  >
                    <Text
                      style={[
                        styles.heroCopyIdText,
                        isDarkMode && styles.heroCopyIdTextDark,
                        copiedId && {
                          color: isDarkMode ? "#4ADE80" : "#15803D",
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {copiedId ? "Copied" : displayId}
                    </Text>
                    <Ionicons
                      name={copiedId ? "checkmark" : "copy-outline"}
                      size={12}
                      color={
                        copiedId
                          ? isDarkMode
                            ? "#4ADE80"
                            : "#15803D"
                          : iconTint
                      }
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            <View style={styles.heroStatusLocationRow}>
              <View
                style={[
                  styles.heroStatusPill,
                  {
                    backgroundColor: statusBadge.bg,
                    borderColor: statusBadge.border,
                  },
                ]}
              >
                <Ionicons
                  name={statusBadge.icon}
                  size={12}
                  color={statusBadge.text}
                />
                <Text
                  style={[
                    styles.heroStatusPillText,
                    { color: statusBadge.text },
                  ]}
                >
                  {statusBadge.label}
                </Text>
              </View>

              {isVerified ? (
                <View style={styles.heroLocationChip}>
                  <Ionicons
                    name="location-outline"
                    size={13}
                    color={isDarkMode ? "#94A3B8" : "#64748B"}
                  />
                  <Text
                    style={[
                      styles.heroLocationText,
                      isDarkMode && styles.heroLocationTextDark,
                    ]}
                    numberOfLines={1}
                  >
                    {passLocation}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.dossierBodyStack}>
          <OfflineNotice
            visible={isOffline && !isGuestMode}
            onRetry={handleRefresh}
            isRetrying={isRefreshing}
            style={{ marginBottom: 0 }}
          />

          {/* Group 1: Primary Credential / Verification Action Card */}
          {isVerified ? (
            <View
              style={[
                styles.verifiedCredentialCard,
                isDarkMode && styles.verifiedCredentialCardDark,
              ]}
            >
              <View style={styles.credentialTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.credentialEyebrow}>
                    DIGITAL RESIDENT ID
                  </Text>
                  <Text style={styles.credentialTitle} numberOfLines={1}>
                    {citizenCategory?.title || "RESIDENT"} • {cleanBrgyLabel}
                  </Text>
                </View>

                <View style={styles.credentialMetaRight}>
                  <Text style={styles.credentialEyebrow}>MEMBER SINCE</Text>
                  <Text style={styles.credentialMetaValue}>
                    {userProfile.memberSince || "2026"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.credentialQrCtaBtn,
                  isDarkMode && styles.credentialQrCtaBtnDark,
                ]}
                onPress={() => setIsQrModalVisible(true)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Open Digital ID and QR"
              >
                <Ionicons
                  name="qr-code-outline"
                  size={17}
                  color={isDarkMode ? "#0B132B" : "#0F4C64"}
                />
                <Text
                  style={[
                    styles.credentialQrCtaText,
                    isDarkMode && styles.credentialQrCtaTextDark,
                  ]}
                >
                  Open Digital ID & QR →
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={[
                styles.verifyActionCard,
                isDarkMode && styles.verifyActionCardDark,
                isReturned && { borderColor: "#EA580C" },
                isRejected && {
                  borderColor: isDarkMode ? "#991B1B" : "#FCA5A5",
                },
              ]}
            >
              <View style={styles.verifyActionHeader}>
                <View
                  style={[
                    styles.verifyActionIconBox,
                    isDarkMode && styles.verifyActionIconBoxDark,
                    isReturned && {
                      backgroundColor: isDarkMode
                        ? "rgba(234, 88, 12, 0.2)"
                        : "#FFEDD5",
                    },
                    isRejected && {
                      backgroundColor: isDarkMode ? "#3B1D28" : "#FEE2E2",
                    },
                    isUnderReview && {
                      backgroundColor: isDarkMode
                        ? "rgba(217, 119, 6, 0.2)"
                        : "#FEF3C7",
                    },
                  ]}
                >
                  <Ionicons
                    name={unverifiedActionCopy.icon}
                    size={20}
                    color={
                      isReturned
                        ? "#EA580C"
                        : isRejected
                          ? isDarkMode
                            ? "#F87171"
                            : "#DC2626"
                          : isUnderReview
                            ? isDarkMode
                              ? "#FBBF24"
                              : "#D97706"
                            : iconTint
                    }
                  />
                </View>

                <View style={styles.verifyActionTextCol}>
                  <Text
                    style={[
                      styles.verifyActionTitle,
                      isDarkMode && styles.verifyActionTitleDark,
                    ]}
                  >
                    {unverifiedActionCopy.title}
                  </Text>
                  <Text
                    style={[
                      styles.verifyActionSub,
                      isDarkMode && styles.verifyActionSubDark,
                    ]}
                  >
                    {unverifiedActionCopy.description}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.verifyActionCtaBtn,
                  isDarkMode && styles.verifyActionCtaBtnDark,
                  isReturned && { backgroundColor: "#EA580C" },
                  isRejected && { backgroundColor: "#DC2626" },
                ]}
                onPress={handleOpenVerification}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={unverifiedActionCopy.ctaLabel}
              >
                <Text style={styles.verifyActionCtaText}>
                  {unverifiedActionCopy.ctaLabel}
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.verifyPerksLine,
                  isDarkMode && styles.verifyPerksLineDark,
                ]}
              >
                Digital QR ID • Verified Profile • Grants
              </Text>
            </View>
          )}

          {/* Group 2: Account & Contact */}
          <View
            style={[
              styles.dossierCard,
              isDarkMode && styles.dossierCardDark,
            ]}
          >
            <Text
              style={[
                styles.dossierSectionLabel,
                isDarkMode && styles.dossierSectionLabelDark,
              ]}
            >
              Account & Contact
            </Text>

            {!isGuestMode ? (
              <TouchableOpacity
                style={[
                  styles.dossierRow,
                  styles.dossierRowDivider,
                  isDarkMode && styles.dossierRowDividerDark,
                ]}
                onPress={() => setIsEditProfileModalVisible(true)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Edit Profile Information"
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Ionicons name="create-outline" size={16} color={iconTint} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierActionLabel,
                      isDarkMode && styles.dossierActionLabelDark,
                    ]}
                  >
                    Edit Profile Information
                  </Text>
                  <View style={styles.dossierActionRight}>
                    <Text
                      style={[
                        styles.dossierActionHint,
                        isDarkMode && styles.dossierActionHintDark,
                      ]}
                    >
                      Update
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={iconTint}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            ) : null}

            <View
              style={[
                styles.dossierRow,
                styles.dossierRowDivider,
                isDarkMode && styles.dossierRowDividerDark,
              ]}
            >
              <View
                style={[
                  styles.dossierRowIconBox,
                  isDarkMode && styles.dossierRowIconBoxDark,
                ]}
              >
                <Ionicons name="mail-outline" size={16} color={iconTint} />
              </View>
              <View style={styles.dossierRowContent}>
                <Text
                  style={[
                    styles.dossierRowLabel,
                    isDarkMode && styles.dossierRowLabelDark,
                  ]}
                >
                  Email Address
                </Text>
                <Text
                  style={[
                    styles.dossierRowValue,
                    isDarkMode && styles.dossierRowValueDark,
                  ]}
                  numberOfLines={1}
                >
                  {userProfile.email || "Not set"}
                </Text>
              </View>
            </View>

            <View style={styles.dossierRow}>
              <View
                style={[
                  styles.dossierRowIconBox,
                  isDarkMode && styles.dossierRowIconBoxDark,
                ]}
              >
                <Ionicons name="call-outline" size={16} color={iconTint} />
              </View>
              <View style={styles.dossierRowContent}>
                <Text
                  style={[
                    styles.dossierRowLabel,
                    isDarkMode && styles.dossierRowLabelDark,
                  ]}
                >
                  Mobile Number
                </Text>
                <Text
                  style={[
                    styles.dossierRowValue,
                    isDarkMode && styles.dossierRowValueDark,
                  ]}
                  numberOfLines={1}
                >
                  {userProfile.phone || "Not provided"}
                </Text>
              </View>
            </View>
          </View>

          {/* Group 3: Civic Residency & Identity (Verified Residents Only) */}
          {isVerified ? (
            <View
              style={[
                styles.dossierCard,
                isDarkMode && styles.dossierCardDark,
              ]}
            >
              <Text
                style={[
                  styles.dossierSectionLabel,
                  isDarkMode && styles.dossierSectionLabelDark,
                ]}
              >
                Civic Residency & Identity
              </Text>

              <View
                style={[
                  styles.dossierRow,
                  styles.dossierRowDivider,
                  isDarkMode && styles.dossierRowDividerDark,
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                    ]}
                  >
                    Date of Birth
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                    ]}
                  >
                    {displayDob}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.dossierRow,
                  styles.dossierRowDivider,
                  isDarkMode && styles.dossierRowDividerDark,
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Ionicons name="person-outline" size={16} color={iconTint} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                    ]}
                  >
                    Gender & Civil Status
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                    ]}
                  >
                    {displayGenderCivil}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.dossierRow,
                  styles.dossierRowDivider,
                  isDarkMode && styles.dossierRowDividerDark,
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Ionicons
                    name="business-outline"
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                    ]}
                  >
                    Barangay
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                    ]}
                  >
                    {displayBarangay
                      ? sanitizeCityBranding(displayBarangay)
                      : "Not set"}
                  </Text>
                </View>
              </View>

              <View style={[styles.dossierRow, styles.dossierRowTopAligned]}>
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                  ]}
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContentStacked}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                    ]}
                  >
                    Residential Address
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValueStacked,
                      isDarkMode && styles.dossierRowValueDark,
                    ]}
                  >
                    {displayAddress}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Extracted Modals */}
      <CitizenQrModal
        visible={isQrModalVisible}
        onClose={() => setIsQrModalVisible(false)}
        isCitizenApproved={isCitizenApproved}
        isGuestMode={isGuestMode}
        effectiveCitizenIdNumber={effectiveCitizenIdNumber}
        verificationData={verificationData}
        userProfile={userProfile}
        isDarkMode={isDarkMode}
      />

      <EditProfileModal
        visible={isEditProfileModalVisible}
        onClose={() => setIsEditProfileModalVisible(false)}
        initialPhone={userProfile.phone || ""}
        initialEmail={userProfile.email || ""}
        initialAddress={userProfile.address || ""}
        onSave={(data) =>
          handleSaveProfile(data, () => setIsEditProfileModalVisible(false))
        }
        isSaving={isSavingProfile}
        isDarkMode={isDarkMode}
      />
    </View>
  );
}
