import React from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { QrCode } from "lucide-react-native";
import { Badge } from "@/src/components/ui/Badge";
import { useTheme } from "@/src/context/ThemeContext";
import { CitizenProfileData } from "@/src/services/profile-service";
import { styles } from "./styles/HomeScreen.styles";
import { AnnouncementItem } from "./useHomeScreenData";

export interface HomeScreenModalsProps {
  C: {
    bg: string;
    surface: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
    blue: string;
    blueLight: string;
  };
  dm: boolean;
  isGuestMode: boolean;
  userProfile: CitizenProfileData;
  verificationData: { citizen_id_number?: string; status?: string };
  isQrModalVisible: boolean;
  setIsQrModalVisible: (v: boolean) => void;
  selectedAnnouncement: AnnouncementItem | null;
  setSelectedAnnouncement: (v: AnnouncementItem | null) => void;
}

export function HomeScreenModals({
  C,
  dm,
  isGuestMode,
  userProfile,
  verificationData,
  isQrModalVisible,
  setIsQrModalVisible,
  selectedAnnouncement,
  setSelectedAnnouncement,
}: HomeScreenModalsProps) {
  const { isNeutralDark, palette } = useTheme();
  const accentSubtitleColor = isNeutralDark ? palette.accent : "#38BDF8";

  return (
    <>
      {/* MODAL 1: QR PASS */}
      <Modal
        visible={isQrModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsQrModalVisible(false)}
      >
        <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
          <View
            style={[
              styles.qrModalContainer,
              dm && {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                borderWidth: 1,
              },
            ]}
          >
            <View style={styles.qrModalHeader}>
              <Text style={[styles.qrModalTitle, dm && { color: palette.text }]}>
                Civentral Resident Pass
              </Text>
              <TouchableOpacity
                onPress={() => setIsQrModalVisible(false)}
                style={[
                  styles.modalCloseBtn,
                  dm && { backgroundColor: palette.bg },
                ]}
              >
                <Text
                  style={[styles.modalCloseText, dm && { color: palette.text }]}
                >
                  x
                </Text>
              </TouchableOpacity>
            </View>
            <View
              style={[
                styles.qrCodeBox,
                dm && {
                  backgroundColor: "#FFFFFF",
                  padding: 12,
                  borderRadius: 16,
                },
              ]}
            >
              <QrCode size={180} color="#0F172A" />
            </View>
            <Text style={[styles.qrCitizenName, dm && { color: palette.text }]}>
              {userProfile.fullName || "Citizen Resident"}
            </Text>
            <Text style={[styles.qrCitizenId, dm && { color: accentSubtitleColor }]}>
              {userProfile.citizenId || "CITIZEN-PASS"}
            </Text>
            <View style={styles.qrBadgeWrapper}>
              <Badge
                label={
                  userProfile.isVerified || verificationData.status === 'Approved'
                    ? "VERIFIED CITIZEN • CIVENTRAL CITY"
                    : isGuestMode
                    ? "GUEST PASS • CIVENTRAL CITY"
                    : "ACTIVE RESIDENT • CIVENTRAL CITY"
                }
                variant={
                  userProfile.isVerified || verificationData.status === 'Approved'
                    ? "success"
                    : isGuestMode
                    ? "neutral"
                    : "info"
                }
                style={[
                  { alignSelf: "center" },
                  isNeutralDark &&
                    !(userProfile.isVerified || verificationData.status === 'Approved') &&
                    !isGuestMode && {
                      backgroundColor: palette.accentSurface,
                      borderWidth: 1,
                      borderColor: palette.accentBorder,
                    },
                ]}
                textStyle={[
                  { textAlign: "center" },
                  isNeutralDark &&
                    !(userProfile.isVerified || verificationData.status === 'Approved') &&
                    !isGuestMode && {
                      color: palette.accent,
                    },
                ]}
              />
            </View>
            <Text
              style={[styles.qrInstructionText, dm && { color: palette.textSecondary }]}
            >
              Scan this QR code at City Hall entry checkpoints, Barangay Health
              Centers, or Civic Service counters.
            </Text>
            <TouchableOpacity
              style={[
                styles.primaryModalBtn,
                isNeutralDark && { backgroundColor: palette.accentFill },
              ]}
              onPress={() => setIsQrModalVisible(false)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.primaryModalBtnText,
                  isNeutralDark && { color: palette.accentText },
                ]}
              >
                Close Digital Pass
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: ANNOUNCEMENT DETAIL */}
      <Modal
        visible={selectedAnnouncement !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedAnnouncement(null)}
      >
        <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" }]}>
          {selectedAnnouncement ? (
            <View
              style={[
                styles.announcementModalContainer,
                dm && {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  borderWidth: 1,
                },
              ]}
            >
              <View style={styles.qrModalHeader}>
                <Badge
                  label={selectedAnnouncement.category}
                  variant={selectedAnnouncement.badgeVariant}
                />
                <TouchableOpacity
                  onPress={() => setSelectedAnnouncement(null)}
                  style={[
                    styles.modalCloseBtn,
                    dm && { backgroundColor: palette.bg },
                  ]}
                >
                  <Text
                    style={[styles.modalCloseText, dm && { color: palette.text }]}
                  >
                    x
                  </Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 380, marginVertical: 12 }}>
                <Text
                  style={[styles.ancModalTitle, dm && { color: palette.text }]}
                >
                  {selectedAnnouncement.title}
                </Text>
                <Text style={[styles.ancModalDate, dm && { color: palette.textMuted }]}>
                  {selectedAnnouncement.date}
                </Text>
                <Text style={[styles.ancModalDept, dm && { color: accentSubtitleColor }]}>
                  Issued by: {selectedAnnouncement.department}
                </Text>
                <View
                  style={[
                    styles.ancModalDivider,
                    dm && { backgroundColor: palette.border },
                  ]}
                />
                <Text style={[styles.ancModalBody, dm && { color: palette.textSecondary }]}>
                  {selectedAnnouncement.fullBody}
                </Text>
              </ScrollView>
              <TouchableOpacity
                style={[
                  styles.primaryModalBtn,
                  isNeutralDark && { backgroundColor: palette.accentFill },
                ]}
                onPress={() => setSelectedAnnouncement(null)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.primaryModalBtnText,
                    isNeutralDark && { color: palette.accentText },
                  ]}
                >
                  Dismiss Announcement
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}
