import React from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { X } from "lucide-react-native";
import QRCode from "react-native-qrcode-svg";
import { Badge } from "@/src/components/ui/Badge";
import { useTheme } from "@/src/context/ThemeContext";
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
  const { isNeutralDark, palette } = useTheme();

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
          isNeutralDark && { backgroundColor: "rgba(0, 0, 0, 0.72)" },
          isCitizenApproved && { padding: 12 },
        ]}
      >
        <View
          style={[
            styles.qrModalContainer,
            isCitizenApproved && { padding: 16, maxHeight: "90%" },
            isDarkMode && {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.qrModalHeader}>
            <Text
              style={[
                styles.qrModalTitle,
                isDarkMode && { color: palette.text },
              ]}
            >
              {isCitizenApproved ? "Official Digital Citizen ID" : "Civentral Resident Pass"}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              style={[
                styles.closeBtn,
                isDarkMode && { backgroundColor: palette.bg },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color={isDarkMode ? palette.text : "#475569"} />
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
                style={[styles.qrCitizenName, isDarkMode && { color: palette.text }]}
              >
                {userProfile.fullName || "Citizen Resident"}
              </Text>
              <Text
                style={[styles.qrCitizenId, isDarkMode && { color: isNeutralDark ? palette.accent : "#38BDF8" }]}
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
                  style={[
                    { alignSelf: "center" },
                    isNeutralDark &&
                      !isGuestMode && {
                        backgroundColor: palette.accentSurface,
                        borderWidth: 1,
                        borderColor: palette.accentBorder,
                      },
                  ]}
                  textStyle={[
                    { textAlign: "center" },
                    isNeutralDark && !isGuestMode && { color: palette.accent },
                  ]}
                />
              </View>

              <Text
                style={[styles.qrInstruction, isDarkMode && { color: palette.textSecondary }]}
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
              isNeutralDark && { backgroundColor: palette.accentFill },
            ]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={[styles.qrCloseActionText, isNeutralDark && { color: palette.accentText }]}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
