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
import { AppIcon } from "@/src/components/ui/AppIcon";
import {
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  FilePenLine,
  Mail,
  MapPin,
  Pencil,
  Phone,
  QrCode,
  User,
} from "lucide-react-native";
import { useTheme } from "@/src/context/ThemeContext";
import { OfflineNotice } from "@/src/components/common/OfflineNotice";
import { usePressLock } from "@/src/hooks/usePressLock";
import { formatDate } from "@/src/utils";
import { resolveCitizenCategory } from "./components/OfficialCitizenCard";
import { ProfileSkeletonLoading } from "./profile/components";
import { useProfileData } from "./profile/hooks";
import { CitizenQrModal, EditProfileModal } from "./profile/modals";
import { styles } from "./styles/ProfileScreen.styles";

import { sanitizeCityBranding, normalizeDistrictAndAddress, formatPassLocation, getHeroStatusBadgeConfig } from "./profileHelpers";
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

  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const { runWithLock } = usePressLock();
  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [isEditProfileModalVisible, setIsEditProfileModalVisible] =
    useState(false);
  const [erroredPhotoUrl, setErroredPhotoUrl] = useState<string | null>(null);
  const avatarPhotoError = Boolean(verifiedPhotoUrl && erroredPhotoUrl === verifiedPhotoUrl);
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [prevOpenDigitalId, setPrevOpenDigitalId] = useState(params.openDigitalId);
  if (params.openDigitalId !== prevOpenDigitalId) {
    setPrevOpenDigitalId(params.openDigitalId);
    if (params.openDigitalId === "true") {
      setIsQrModalVisible(true);
    }
  }

  useEffect(() => {
    if (params.openDigitalId === "true") {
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
    isNeutralDark,
  });

  const citizenCategory = isVerified
    ? resolveCitizenCategory({
        birthDate: rawDob || null,
        isPwd: Boolean(verificationData?.is_pwd || verificationData?.pwd),
        isNonResident: Boolean(
          verificationData?.is_non_resident || verificationData?.non_resident,
        ),
      })
    : null;

  const cleanBrgyLabel = displayBarangay
    ? /^barangay\b/i.test(displayBarangay.trim()) ||
      /^brgy\.?\b/i.test(displayBarangay.trim())
      ? sanitizeCityBranding(displayBarangay.trim())
      : `Brgy. ${sanitizeCityBranding(displayBarangay.trim())}`
    : displayCity;

  const handleOpenVerification = () => {
    runWithLock(() => {
      if (isGuestMode) {
        router.push("/(auth)" as any);
        return;
      }
      router.push("/(auth)/verify-citizen" as any);
    });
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
        icon: "circle-user" as const,
        title: "Sign In for Official Citizen Services",
        description:
          "Sign in or register an account to verify your residency and unlock your Digital Resident QR ID.",
        ctaLabel: "Sign In to Continue →",
      }
    : isReturned
      ? {
          icon: "circle-alert" as const,
          title: "Corrections Needed on Verification",
          description:
            verificationData?.admin_action_notes ||
            "Civil Registry requested document updates. Review remarks and resubmit.",
          ctaLabel: "Resubmit Documents →",
        }
      : isRejected
        ? {
            icon: "circle-x" as const,
            title: "Verification Not Approved",
            description:
              verificationData?.rejection_reason ||
              "Your previous verification was not approved. Review the details and re-apply.",
            ctaLabel: "Review & Re-apply →",
          }
        : isUnderReview
          ? {
              icon: "clock" as const,
              title: "Identity Verification Under Review",
              description:
                "City Civil Registry officers are reviewing your submitted identification and residency records.",
              ctaLabel: "Check Verification Status →",
            }
          : {
              icon: "shield-check" as const,
              title: "Verify Your Resident Identity",
              description:
                "Verify once with a valid government ID to unlock your official QR Pass and municipal grants.",
              ctaLabel: "Verify Identity to Unlock QR →",
            };

  const iconTint = palette.accent;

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
        refreshControl={
          !isGuestMode ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={palette.accent}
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
                fill={palette.accentSurface}
              />
              <Path
                d="M 0,52 Q 180,94 360,52"
                stroke={isDarkMode ? (isNeutralDark ? palette.accentBorder : "#1E3A8A") : palette.accentBorder}
                strokeWidth={1.2}
                fill="none"
              />
            </Svg>
          </View>

          <TouchableOpacity
            style={styles.avatarOuterWrapper}
            onPress={() => {
              if (!isGuestMode) runWithLock(() => setIsEditProfileModalVisible(true));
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
                isNeutralDark && { borderColor: palette.bg, backgroundColor: palette.surfaceElevated },
              ]}
            >
              {isVerified && verifiedPhotoUrl && !avatarPhotoError ? (
                <Image
                  source={{ uri: verifiedPhotoUrl }}
                  style={styles.heroAvatarImage}
                  resizeMode="cover"
                  onError={() => setErroredPhotoUrl(verifiedPhotoUrl)}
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
                  isNeutralDark && { backgroundColor: palette.accentFill, borderColor: palette.bg },
                ]}
              >
                <Pencil
                  size={13}
                  color={isDarkMode ? (isNeutralDark ? palette.accentText : palette.bg) : "#FFFFFF"}
                />
              </View>
            ) : null}
          </TouchableOpacity>

          <View style={styles.heroIdentityBlock}>
            <Text
              style={[
                styles.heroDisplayName,
                isDarkMode && styles.heroDisplayNameDark,
                isNeutralDark && { color: palette.text },
              ]}
              numberOfLines={2}
            >
              {displayName}
            </Text>

            {displayId ? (
              <View style={styles.heroContactSubRow}>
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
                      isNeutralDark && { color: palette.accent },
                      copiedId && {
                        color: isDarkMode ? "#4ADE80" : "#15803D",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {copiedId ? "Copied" : displayId}
                  </Text>
                  {copiedId ? (
                    <Check
                      size={12}
                      color={isDarkMode ? "#4ADE80" : "#15803D"}
                    />
                  ) : (
                    <Copy
                      size={12}
                      color={iconTint}
                    />
                  )}
                </TouchableOpacity>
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
                <AppIcon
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
                  <MapPin
                    size={13}
                    color={palette.textMuted}
                  />
                  <Text
                    style={[
                      styles.heroLocationText,
                      isDarkMode && styles.heroLocationTextDark,
                      isNeutralDark && { color: palette.textMuted },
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
                isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.accentBorder },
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
                  isNeutralDark && { backgroundColor: palette.accentFill },
                ]}
                onPress={() => runWithLock(() => setIsQrModalVisible(true))}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Open Digital ID and QR"
              >
                <QrCode
                  size={17}
                  color={isDarkMode ? (isNeutralDark ? palette.accentText : palette.bg) : "#1E3A8A"}
                />
                <Text
                  style={[
                    styles.credentialQrCtaText,
                    isDarkMode && styles.credentialQrCtaTextDark,
                    isNeutralDark && { color: palette.accentText },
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
                isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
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
                    isNeutralDark && { backgroundColor: palette.accentSurface },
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
                  <AppIcon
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
                      isNeutralDark && { color: palette.text },
                    ]}
                  >
                    {unverifiedActionCopy.title}
                  </Text>
                  <Text
                    style={[
                      styles.verifyActionSub,
                      isDarkMode && styles.verifyActionSubDark,
                      isNeutralDark && { color: palette.textMuted },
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
                  isNeutralDark && { backgroundColor: palette.accentFill },
                  isReturned && { backgroundColor: "#EA580C" },
                  isRejected && { backgroundColor: "#DC2626" },
                ]}
                onPress={handleOpenVerification}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={unverifiedActionCopy.ctaLabel}
              >
                <Text
                  style={[
                    styles.verifyActionCtaText,
                    isNeutralDark && !isReturned && !isRejected && { color: palette.accentText },
                  ]}
                >
                  {unverifiedActionCopy.ctaLabel}
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.verifyPerksLine,
                  isDarkMode && styles.verifyPerksLineDark,
                  isNeutralDark && { color: palette.textMuted },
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
              isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text
              style={[
                styles.dossierSectionLabel,
                isDarkMode && styles.dossierSectionLabelDark,
                isNeutralDark && { color: palette.textMuted },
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
                  isNeutralDark && { borderBottomColor: palette.divider },
                ]}
                onPress={() => runWithLock(() => setIsEditProfileModalVisible(true))}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Edit Profile Information"
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                    isNeutralDark && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <FilePenLine size={16} color={iconTint} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierActionLabel,
                      isDarkMode && styles.dossierActionLabelDark,
                      isNeutralDark && { color: palette.text },
                    ]}
                  >
                    Edit Profile Information
                  </Text>
                  <View style={styles.dossierActionRight}>
                    <Text
                      style={[
                        styles.dossierActionHint,
                        isDarkMode && styles.dossierActionHintDark,
                        isNeutralDark && { color: palette.accent },
                      ]}
                    >
                      Update
                    </Text>
                    <ChevronRight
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
                isNeutralDark && { borderBottomColor: palette.divider },
              ]}
            >
              <View
                style={[
                  styles.dossierRowIconBox,
                  isDarkMode && styles.dossierRowIconBoxDark,
                  isNeutralDark && { backgroundColor: palette.accentSurface },
                ]}
              >
                <Mail size={16} color={iconTint} />
              </View>
              <View style={styles.dossierRowContent}>
                <Text
                  style={[
                    styles.dossierRowLabel,
                    isDarkMode && styles.dossierRowLabelDark,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Email Address
                </Text>
                <Text
                  style={[
                    styles.dossierRowValue,
                    isDarkMode && styles.dossierRowValueDark,
                    isNeutralDark && { color: palette.text },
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
                  isNeutralDark && { backgroundColor: palette.accentSurface },
                ]}
              >
                <Phone size={16} color={iconTint} />
              </View>
              <View style={styles.dossierRowContent}>
                <Text
                  style={[
                    styles.dossierRowLabel,
                    isDarkMode && styles.dossierRowLabelDark,
                    isNeutralDark && { color: palette.textMuted },
                  ]}
                >
                  Mobile Number
                </Text>
                <Text
                  style={[
                    styles.dossierRowValue,
                    isDarkMode && styles.dossierRowValueDark,
                    isNeutralDark && { color: palette.text },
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
                isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text
                style={[
                  styles.dossierSectionLabel,
                  isDarkMode && styles.dossierSectionLabelDark,
                  isNeutralDark && { color: palette.textMuted },
                ]}
              >
                Civic Residency & Identity
              </Text>

              <View
                style={[
                  styles.dossierRow,
                  styles.dossierRowDivider,
                  isDarkMode && styles.dossierRowDividerDark,
                  isNeutralDark && { borderBottomColor: palette.divider },
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                    isNeutralDark && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <Calendar
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                      isNeutralDark && { color: palette.textMuted },
                    ]}
                  >
                    Date of Birth
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                      isNeutralDark && { color: palette.text },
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
                  isNeutralDark && { borderBottomColor: palette.divider },
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                    isNeutralDark && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <User size={16} color={iconTint} />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                      isNeutralDark && { color: palette.textMuted },
                    ]}
                  >
                    Gender & Civil Status
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                      isNeutralDark && { color: palette.text },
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
                  isNeutralDark && { borderBottomColor: palette.divider },
                ]}
              >
                <View
                  style={[
                    styles.dossierRowIconBox,
                    isDarkMode && styles.dossierRowIconBoxDark,
                    isNeutralDark && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <Building2
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContent}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                      isNeutralDark && { color: palette.textMuted },
                    ]}
                  >
                    Barangay
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValue,
                      isDarkMode && styles.dossierRowValueDark,
                      isNeutralDark && { color: palette.text },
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
                    isNeutralDark && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <MapPin
                    size={16}
                    color={iconTint}
                  />
                </View>
                <View style={styles.dossierRowContentStacked}>
                  <Text
                    style={[
                      styles.dossierRowLabel,
                      isDarkMode && styles.dossierRowLabelDark,
                      isNeutralDark && { color: palette.textMuted },
                    ]}
                  >
                    Residential Address
                  </Text>
                  <Text
                    style={[
                      styles.dossierRowValueStacked,
                      isDarkMode && styles.dossierRowValueDark,
                      isNeutralDark && { color: palette.text },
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
