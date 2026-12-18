import React from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { IconSymbol } from "@/src/components/ui/icon-symbol";
import { Badge } from "@/src/components/ui/Badge";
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
  return (
    <>
      {/* MODAL 1: QR PASS */}
      <Modal
        visible={isQrModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsQrModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.qrModalContainer,
              dm && {
                backgroundColor: "#1C2541",
                borderColor: "#3A506B",
                borderWidth: 1,
              },
            ]}
          >
            <View style={styles.qrModalHeader}>
              <Text style={[styles.qrModalTitle, dm && { color: "#F8FAFC" }]}>
                Civentral Resident Pass
              </Text>
              <TouchableOpacity
                onPress={() => setIsQrModalVisible(false)}
                style={[
                  styles.modalCloseBtn,
                  dm && { backgroundColor: "#0B132B" },
                ]}
              >
                <Text
                  style={[styles.modalCloseText, dm && { color: "#F8FAFC" }]}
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
              <IconSymbol name="qrcode" size={180} color="#0F172A" />
            </View>
            <Text style={[styles.qrCitizenName, dm && { color: "#F8FAFC" }]}>
              {userProfile.fullName || "Citizen Resident"}
            </Text>
            <Text style={[styles.qrCitizenId, dm && { color: "#38BDF8" }]}>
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
                style={{
                  alignSelf: "center",
                }}
                textStyle={{
                  textAlign: "center",
                }}
              />
            </View>
            <Text
              style={[styles.qrInstructionText, dm && { color: "#CBD5E1" }]}
            >
              Scan this QR code at City Hall entry checkpoints, Barangay Health
              Centers, or Civic Service counters.
            </Text>
            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={() => setIsQrModalVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryModalBtnText}>Close Digital Pass</Text>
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
        <View style={styles.modalOverlay}>
          {selectedAnnouncement ? (
            <View
              style={[
                styles.announcementModalContainer,
                dm && {
                  backgroundColor: "#1C2541",
                  borderColor: "#3A506B",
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
                    dm && { backgroundColor: "#0B132B" },
                  ]}
                >
                  <Text
                    style={[styles.modalCloseText, dm && { color: "#F8FAFC" }]}
                  >
                    x
                  </Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 380, marginVertical: 12 }}>
                <Text
                  style={[styles.ancModalTitle, dm && { color: "#F8FAFC" }]}
                >
                  {selectedAnnouncement.title}
                </Text>
                <Text style={[styles.ancModalDate, dm && { color: "#94A3B8" }]}>
                  {selectedAnnouncement.date}
                </Text>
                <Text style={[styles.ancModalDept, dm && { color: "#38BDF8" }]}>
                  Issued by: {selectedAnnouncement.department}
                </Text>
                <View
                  style={[
                    styles.ancModalDivider,
                    dm && { backgroundColor: "#3A506B" },
                  ]}
                />
                <Text style={[styles.ancModalBody, dm && { color: "#CBD5E1" }]}>
                  {selectedAnnouncement.fullBody}
                </Text>
              </ScrollView>
              <TouchableOpacity
                style={styles.primaryModalBtn}
                onPress={() => setSelectedAnnouncement(null)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryModalBtnText}>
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
