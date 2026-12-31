import React, { useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Badge } from "@/src/components/ui/Badge";
import { MapPin, QrCode } from "lucide-react-native";
import { useTheme } from "@/src/context/ThemeContext";
import { CitizenProfileData } from "@/src/services/profile-service";
import { styles } from "../../styles/ProfileScreen.styles";

export interface ProfileHeaderCardProps {
  userProfile: CitizenProfileData | {
    fullName?: string;
    initials?: string;
    barangay?: string;
    status?: string;
    memberSince?: string;
    [key: string]: any;
  };
  effectiveCitizenIdNumber: string;
  verifiedPhotoUrl: string | null;
  isGuestMode: boolean;
  verificationStatus: string;
  onOpenQr: () => void;
  onNavigateVerify: () => void;
  isDarkMode: boolean;
}

export function ProfileHeaderCard({
  userProfile,
  effectiveCitizenIdNumber,
  verifiedPhotoUrl,
  isGuestMode,
  verificationStatus,
  onOpenQr,
  onNavigateVerify,
  isDarkMode,
}: ProfileHeaderCardProps) {
  const [avatarPhotoError, setAvatarPhotoError] = useState(false);
  const { palette } = useTheme();

  return (
    <View
      style={[
        styles.headerCard,
        isDarkMode && {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.avatarRow}>
        <View style={styles.avatarCircle}>
          {verifiedPhotoUrl && !avatarPhotoError ? (
            <Image
              source={{ uri: verifiedPhotoUrl }}
              style={{ width: 60, height: 60, borderRadius: 30 }}
              resizeMode="cover"
              onError={() => setAvatarPhotoError(true)}
            />
          ) : (
            <Text style={styles.avatarText}>
              {userProfile.initials || (isGuestMode ? "GR" : "...")}
            </Text>
          )}
          <View
            style={[
              styles.onlineBadgeDot,
              isGuestMode && styles.guestBadgeDot,
            ]}
          />
        </View>
        <View style={styles.headerInfo}>
          <View style={styles.nameRow}>
            <Text
              style={[
                styles.userNameText,
                isDarkMode && { color: palette.text },
              ]}
            >
              {userProfile.fullName || "Loading Profile..."}
            </Text>
          </View>
          {effectiveCitizenIdNumber ? (
            <Text
              style={[
                styles.citizenIdText,
                isDarkMode && { color: palette.textMuted },
              ]}
            >
              ID: {effectiveCitizenIdNumber}
            </Text>
          ) : null}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 2,
            }}
          >
            <MapPin
              size={12}
              color="#176B87"
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.barangayText,
                isDarkMode && { color: palette.textSecondary },
              ]}
            >
              {userProfile.barangay
                ? `${userProfile.barangay}, Civentral City`
                : "Civentral City Resident"}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.qrHeaderBtn,
            isDarkMode && {
              backgroundColor: "#172554",
              borderColor: "#1E3A8A",
            },
          ]}
          onPress={onOpenQr}
          activeOpacity={0.8}
        >
          <QrCode size={24} color={isDarkMode ? "#BFDBFE" : "#1E3A8A"} />
          <Text style={[styles.qrBtnLabel, isDarkMode && { color: "#BFDBFE" }]}>QR ID</Text>
        </TouchableOpacity>
      </View>

      {/* Status Badges */}
      <View style={styles.badgesRow}>
        <Badge
          label={
            isGuestMode
              ? "GUEST USER"
              : `${(userProfile.status || "Active").toUpperCase()} RESIDENT`
          }
          variant={isGuestMode ? "neutral" : "success"}
        />
        {!isGuestMode && (
          <TouchableOpacity
            onPress={onNavigateVerify}
            activeOpacity={0.7}
          >
            <Badge
              label={
                verificationStatus === "Approved"
                  ? "CITIZEN VERIFIED"
                  : verificationStatus === "Pending" || verificationStatus === "Under_Review"
                  ? "VERIFICATION PENDING"
                  : verificationStatus === "Returned_For_Correction"
                  ? "REWORK REQUIRED"
                  : verificationStatus === "Rejected"
                  ? "VERIFICATION REJECTED"
                  : "GET VERIFIED"
              }
              variant={
                verificationStatus === "Approved"
                  ? "success"
                  : verificationStatus === "Pending" || verificationStatus === "Under_Review"
                  ? "warning"
                  : verificationStatus === "Returned_For_Correction" || verificationStatus === "Rejected"
                  ? "danger"
                  : "info"
              }
            />
          </TouchableOpacity>
        )}
        <Badge
          label={
            isGuestMode
              ? "TEMPORARY SESSION"
              : userProfile.memberSince
                ? `MEMBER SINCE ${userProfile.memberSince.toUpperCase()}`
                : "REGISTERED CITIZEN"
          }
          variant="neutral"
        />
      </View>
    </View>
  );
}
