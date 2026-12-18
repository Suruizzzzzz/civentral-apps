import React from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { Badge } from "@/src/components/ui/Badge";
import { OfficialCitizenCard } from "../../components/OfficialCitizenCard";
import { styles } from "../../styles/ProfileScreen.styles";

export interface CitizenQrModalProps {
  visible: boolean;
  onClose: () => void;
  isCitizenApproved: boolean;
  isGuestMode: boolean;
  effectiveCitizenIdNumber: string;
  verificationData?: any;
  userProfile: {
    fullName?: string;
    [key: string]: any;
  };
  isDarkMode: boolean;
}

export function CitizenQrModal(props: CitizenQrModalProps) {
  if (!props.visible) {
    return null;
  }
  return <CitizenQrModalContent {...props} />;
}

function CitizenQrModalContent({
  visible,
  onClose,
  isCitizenApproved,
  isGuestMode,
  effectiveCitizenIdNumber,
  verificationData,
  userProfile,
  isDarkMode,
}: CitizenQrModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalOverlay,
          isCitizenApproved && { padding: 12 },
        ]}
      >
        <View
          style={[
            styles.qrModalContainer,
            isCitizenApproved && { padding: 16, maxHeight: "90%" },
            isDarkMode && {
              backgroundColor: "#1C2541",
              borderColor: "#3A506B",
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.qrModalHeader}>
            <Text
              style={[
                styles.qrModalTitle,
                isDarkMode && { color: "#F8FAFC" },
              ]}
            >
              {isCitizenApproved ? "Official Digital Citizen ID" : "Civentral Resident Pass"}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              style={[
                styles.closeBtn,
                isDarkMode && { backgroundColor: "#0B132B" },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text
                style={[
                  styles.closeBtnText,
                  isDarkMode && { color: "#F8FAFC" },
                ]}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          {isCitizenApproved ? (
            <ScrollView
              style={{ width: "100%" }}
              contentContainerStyle={{ paddingBottom: 4 }}
              showsVerticalScrollIndicator={false}
            >
              <OfficialCitizenCard
                first_name={verificationData?.first_name || userProfile.first_name}
                middle_name={verificationData?.middle_name || userProfile.middle_name}
                last_name={verificationData?.last_name || userProfile.last_name}
                suffix={verificationData?.suffix || userProfile.suffix}
                birth_date={verificationData?.birth_date || userProfile.birthDate}
                civil_status={verificationData?.civil_status || userProfile.civilStatus}
                sex={verificationData?.sex || "Male"}
                street_address={verificationData?.street_address || userProfile.address}
                barangay={verificationData?.barangay || userProfile.barangay}
                district={verificationData?.district || "District 1"}
                citizen_id_number={effectiveCitizenIdNumber}
                photo_1x1_url={verificationData?.photo_1x1_url || userProfile?.photo_1x1_url}
                signature_photo_url={
                  verificationData?.signature_photo_url ||
                  verificationData?.signature_url ||
                  verificationData?.signature_path ||
                  (userProfile as any)?.signature_photo_url
                }
                qr_token={verificationData?.qr_code_token || verificationData?.qr_token}
                reviewed_at={verificationData?.reviewed_at}
                submitted_at={verificationData?.submitted_at}
                valid_until={verificationData?.valid_until}
                is_pwd={!!(verificationData?.is_pwd || verificationData?.pwd)}
                is_non_resident={
                  !!(verificationData?.is_non_resident || verificationData?.non_resident)
                }
                is_solo_parent={
                  !!(verificationData?.is_solo_parent || verificationData?.solo_parent)
                }
                sector_id_number={verificationData?.sector_id_number || null}
                blood_type={verificationData?.blood_type}
                emergency_contact={verificationData?.emergency_contact}
                showStatusBanner={false}
                showPrintActions={true}
              />
            </ScrollView>
          ) : (
            <>
              <View
                style={[
                  styles.qrCodeBox,
                  {
                    backgroundColor: "#FFFFFF",
                    padding: 16,
                    borderRadius: 20,
                    alignItems: "center",
                    justifyContent: "center",
                  },
                ]}
              >
                <QRCode
                  value={
                    verificationData?.qr_code_token
                      ? `CIVENTRAL:ID:${effectiveCitizenIdNumber}|TOKEN:${verificationData.qr_code_token}`
                      : `CIVENTRAL:CITIZEN_ID:${effectiveCitizenIdNumber}`
                  }
                  size={180}
                  backgroundColor="#FFFFFF"
                  color="#0F172A"
                />
              </View>

              <Text
                style={[styles.qrCitizenName, isDarkMode && { color: "#F8FAFC" }]}
              >
                {userProfile.fullName || "Citizen Resident"}
              </Text>
              <Text
                style={[styles.qrCitizenId, isDarkMode && { color: "#38BDF8" }]}
              >
                {effectiveCitizenIdNumber}
              </Text>
              <View style={styles.qrBadgeWrapper}>
                <Badge
                  label={
                    isGuestMode
                      ? "GUEST PASS • CIVENTRAL CITY"
                      : "ACTIVE RESIDENT • CIVENTRAL CITY"
                  }
                  variant={isGuestMode ? "neutral" : "info"}
                  style={{
                    alignSelf: "center",
                  }}
                  textStyle={{
                    textAlign: "center",
                  }}
                />
              </View>

              <Text
                style={[styles.qrInstruction, isDarkMode && { color: "#CBD5E1" }]}
              >
                Scan this QR code at City Hall entry points, Barangay Health
                Centers, or Civic Service counters to verify your citizen profile.
              </Text>
            </>
          )}

          <TouchableOpacity
            style={[
              styles.qrCloseActionBtn,
              isCitizenApproved && { marginTop: 12 },
            ]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.qrCloseActionText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
