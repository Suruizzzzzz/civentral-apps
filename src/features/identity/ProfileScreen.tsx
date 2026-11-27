import React, { useEffect, useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/src/context/ThemeContext";
import { styles } from "./styles/ProfileScreen.styles";
import { useProfileData } from "./profile/hooks";
import { ProfileSkeletonLoading } from "./profile/components";
import { CitizenQrModal, EditProfileModal } from "./profile/modals";
import { OfflineNotice } from "@/src/components/common/OfflineNotice";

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

function formatPassLocation(barangay: string, district: string, city: string): string {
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
  return parts.length > 0 ? parts.join(" • ") : `${cleanCity || "Civentral City"} Resident`;
}

const VERIFICATION_UNLOCKS: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  description: string;
}[] = [
  {
    icon: "qr-code-outline",
    title: "Official Digital Resident QR ID",
    description: "For fast city hall & barangay check-ins",
  },
  {
    icon: "home-outline",
    title: "Verified Residency & Profile",
    description: "Auto-fills address, barangay, and civil records",
  },
  {
    icon: "ribbon-outline",
    title: "Full Access to Grants & Scholarships",
    description: "Required for cash aid & scholarship disbursements",
  },
];

/**
 * Focused single-scroll Personal Identity & Resident Info screen.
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

  useEffect(() => {
    if (params.openDigitalId === "true") {
      setIsQrModalVisible(true);
      router.setParams({ openDigitalId: undefined });
    }
  }, [params.openDigitalId, router]);

  if (isLoadingApi) {
    return <ProfileSkeletonLoading isDarkMode={isDarkMode} />;
  }

  const isVerified = isCitizenApproved;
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

  const genderCivilParts = [
    verificationData?.sex,
    verificationData?.civil_status || userProfile.civilStatus,
  ].filter(Boolean);

  const verifiedInfoRows: { label: string; value: string; stacked?: boolean }[] = [
    { label: "Full Name", value: displayName },
    {
      label: "Citizen ID",
      value: effectiveCitizenIdNumber || "Pending assignment",
    },
    { label: "Email Address", value: userProfile.email || "Not set" },
    { label: "Mobile Number", value: userProfile.phone || "Not provided" },
    {
      label: "Date of Birth",
      value: verificationData?.birth_date || userProfile.birthDate || "Not set",
    },
    {
      label: "Gender / Civil Status",
      value:
        genderCivilParts.length > 0 ? genderCivilParts.join(" • ") : "Not set",
    },
    { label: "Residential Address", value: displayAddress, stacked: true },
    { label: "Barangay", value: displayBarangay || "Not set" },
  ];

  const unverifiedInfoRows: { label: string; value: string; stacked?: boolean }[] = [
    { label: "Full Name", value: displayName },
    {
      label: "Account ID",
      value: effectiveCitizenIdNumber || userProfile.citizenId || "",
    },
    { label: "Email Address", value: userProfile.email || "" },
    { label: "Mobile Number", value: userProfile.phone || "" },
  ].filter((row) => row.value.trim().length > 0);

  const infoRows = isVerified ? verifiedInfoRows : unverifiedInfoRows;

  const isUnderReview =
    verificationStatus === "Pending" || verificationStatus === "Under_Review";
  const isReturned = verificationStatus === "Returned_For_Correction";

  const handleOpenVerification = () => {
    if (isGuestMode) {
      router.push("/(auth)" as any);
      return;
    }
    router.push("/(auth)/verify-citizen" as any);
  };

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
        <OfflineNotice
          visible={isOffline && !isGuestMode}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          style={{ marginBottom: 14 }}
        />

        {/* A. Hero Resident Pass Card (Verified vs. Unverified) */}
        {isVerified ? (
          <View
            style={[
              styles.residentPassCard,
              isDarkMode && styles.residentPassCardDark,
            ]}
          >
            <View style={styles.passTopRow}>
              <Text style={styles.passEyebrow}>CIVENTRAL PASS</Text>

              <View style={styles.passStatusTag}>
                <Text style={styles.passStatusTagText}>VERIFIED RESIDENT</Text>
              </View>
            </View>

            <View style={styles.passIdentityRow}>
              <View style={styles.passAvatarRing}>
                {verifiedPhotoUrl ? (
                  <Image
                    source={{ uri: verifiedPhotoUrl }}
                    style={styles.passAvatarImage}
                  />
                ) : (
                  <Text style={styles.passAvatarInitials}>
                    {userProfile.initials || "C"}
                  </Text>
                )}
              </View>

              <View style={styles.passIdentityInfo}>
                <Text style={styles.passFullName} numberOfLines={2}>
                  {displayName}
                </Text>
                <Text style={styles.passResidentId} numberOfLines={1}>
                  {effectiveCitizenIdNumber || "Resident ID Pending"}
                </Text>
                <View style={styles.passLocationRow}>
                  <Ionicons
                    name="location-outline"
                    size={13}
                    color="rgba(255,255,255,0.78)"
                  />
                  <Text style={styles.passLocationText} numberOfLines={1}>
                    {passLocation}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.passFooterRow}>
              <View>
                <Text style={styles.passFooterLabel}>MEMBER SINCE</Text>
                <Text style={styles.passFooterValue}>
                  {userProfile.memberSince || "2026"}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.passQrBtn}
                onPress={() => setIsQrModalVisible(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="qr-code-outline" size={16} color="#0F4C64" />
                <Text style={styles.passQrBtnText}>View Digital ID & QR</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.unverifiedPassCard}>
            <View style={styles.passTopRow}>
              <Text style={styles.passEyebrow}>CIVENTRAL PASS</Text>

              <View style={styles.unverifiedPillTag}>
                <Text style={styles.unverifiedPillTagText}>
                  {isGuestMode
                    ? "GUEST USER"
                    : isReturned
                      ? "ACTION REQUIRED"
                      : isUnderReview
                        ? "UNDER REVIEW"
                        : "UNVERIFIED ACCOUNT"}
                </Text>
              </View>
            </View>

            <View style={styles.passIdentityRow}>
              <View style={styles.unverifiedAvatarRing}>
                <Text style={styles.passAvatarInitials}>
                  {userProfile.initials || "C"}
                </Text>
              </View>

              <View style={styles.passIdentityInfo}>
                <Text style={styles.passFullName} numberOfLines={2}>
                  {displayName}
                </Text>
                {effectiveCitizenIdNumber ? (
                  <Text style={styles.unverifiedAccountId} numberOfLines={1}>
                    {effectiveCitizenIdNumber}
                  </Text>
                ) : null}
                <View style={styles.passLocationRow}>
                  <Ionicons
                    name="shield-outline"
                    size={13}
                    color="#94A3B8"
                  />
                  <Text style={styles.unverifiedSubtitle} numberOfLines={1}>
                    {isGuestMode
                      ? "Guest Session"
                      : isUnderReview
                        ? "Verification Under Review"
                        : isReturned
                          ? "Resubmission Required"
                          : "Unverified Resident"}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.unverifiedFooterRow}>
              <TouchableOpacity
                style={styles.unverifiedCtaBtn}
                onPress={handleOpenVerification}
                activeOpacity={0.85}
              >
                <Text style={styles.unverifiedCtaBtnText}>
                  {isUnderReview || isReturned
                    ? "Check Verification Status →"
                    : "Verify Identity to Unlock QR →"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* B. Clean Personal & Address Information Card */}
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
            <Text
              style={[
                styles.infoCardTitle,
                isDarkMode && { color: "#F8FAFC" },
              ]}
            >
              Personal & Address Info
            </Text>

            {!isGuestMode ? (
              <TouchableOpacity
                style={styles.editProfileLink}
                onPress={() => setIsEditProfileModalVisible(true)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="create-outline"
                  size={15}
                  color={isDarkMode ? "#38BDF8" : "#176B87"}
                />
                <Text
                  style={[
                    styles.editProfileLinkText,
                    { color: isDarkMode ? "#38BDF8" : "#176B87" },
                  ]}
                >
                  Edit Profile
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.kvList}>
            {infoRows.map((row, index) => (
              <View
                key={row.label}
                style={[
                  row.stacked ? styles.kvStackedRow : styles.kvRow,
                  index < infoRows.length - 1 && [
                    styles.kvRowDivider,
                    isDarkMode && { borderBottomColor: "#2D3B5E" },
                  ],
                ]}
              >
                <Text
                  style={[
                    row.stacked ? styles.kvStackedLabel : styles.kvLabel,
                    isDarkMode && { color: "#94A3B8" },
                  ]}
                >
                  {row.label}
                </Text>
                <Text
                  style={[
                    row.stacked ? styles.kvStackedValue : styles.kvValue,
                    isDarkMode && { color: "#F8FAFC" },
                  ]}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* C. Identity Verification Checklist Card (Only When Unverified) */}
        {!isVerified ? (
          <View
            style={[
              styles.checklistCard,
              isDarkMode && {
                backgroundColor: "#1C2541",
                borderColor: "#2D3B5E",
              },
            ]}
          >
            <Text
              style={[
                styles.checklistTitle,
                isDarkMode && { color: "#F8FAFC" },
              ]}
            >
              Identity Verification Checklist
            </Text>
            <Text
              style={[
                styles.checklistSubtitle,
                isDarkMode && { color: "#94A3B8" },
              ]}
            >
              Verify once with a valid government ID to unlock full civic features:
            </Text>

            <View style={styles.checklistItems}>
              {VERIFICATION_UNLOCKS.map((item, index) => (
                <View
                  key={item.title}
                  style={[
                    styles.checklistRow,
                    index < VERIFICATION_UNLOCKS.length - 1 && [
                      styles.checklistRowDivider,
                      isDarkMode && { borderBottomColor: "#2D3B5E" },
                    ],
                  ]}
                >
                  <View
                    style={[
                      styles.checklistIconBox,
                      isDarkMode && { backgroundColor: "#13294B" },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={isDarkMode ? "#38BDF8" : "#0F5C73"}
                    />
                  </View>
                  <View style={styles.checklistTextCol}>
                    <Text
                      style={[
                        styles.checklistItemTitle,
                        isDarkMode && { color: "#F8FAFC" },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.checklistItemDesc,
                        isDarkMode && { color: "#94A3B8" },
                      ]}
                    >
                      {item.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.checklistFooter,
                isDarkMode && { borderTopColor: "#2D3B5E" },
              ]}
            >
              <TouchableOpacity
                style={styles.checklistFooterLink}
                onPress={handleOpenVerification}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text
                  style={[
                    styles.checklistFooterLinkText,
                    { color: isDarkMode ? "#38BDF8" : "#0F5C73" },
                  ]}
                >
                  {isUnderReview || isReturned
                    ? "Check Verification Status →"
                    : "Start Verification →"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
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
