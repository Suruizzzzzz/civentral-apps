import React from "react";
import { StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import {
  Bell,
  Check,
  ChevronRight,
  Fingerprint,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  MoonStar,
  Phone,
  Shield,
  ShieldCheck,
  Star,
  Sun,
  TriangleAlert,
} from "lucide-react-native";
import {
  ThemeMode,
  ThemePalette,
  ThemePalettes,
} from "@/src/constants/theme";
import { styles } from "../../styles/ProfileScreen.styles";

const THEME_OPTIONS: {
  mode: ThemeMode;
  label: string;
  description: string;
  swatchBg: string;
  swatchSurface: string;
  swatchBorder: string;
  swatchAccent: string;
}[] = [
  {
    mode: "light",
    label: "White Default",
    description: "Bright light",
    swatchBg: "#F8FAFC",
    swatchSurface: "#FFFFFF",
    swatchBorder: "#CBD5E1",
    swatchAccent: "#1E3A8A",
  },
  {
    mode: "blue-dark",
    label: "Blue Dark",
    description: "Navy slate",
    swatchBg: "#0B132B",
    swatchSurface: "#1C2541",
    swatchBorder: "#3A506B",
    swatchAccent: "#BFDBFE",
  },
  {
    mode: "neutral-dark",
    label: "Neutral Slate",
    description: "Charcoal matte",
    swatchBg: "#121316",
    swatchSurface: "#1C1E22",
    swatchBorder: "#2E323B",
    swatchAccent: "#FFFFFF",
  },
];

export interface ProfileSettingsTabProps {
  isDarkMode: boolean;
  setIsDarkMode?: (val: boolean) => void;
  themeMode?: ThemeMode;
  setThemeMode?: (mode: ThemeMode) => void;
  palette?: ThemePalette;
  biometricsEnabled: boolean;
  setBiometricsEnabled: (val: boolean) => void;
  pushNotificationsEnabled: boolean;
  setPushNotificationsEnabled: (val: boolean) => void;
  sosAlertsEnabled: boolean;
  setSosAlertsEnabled: (val: boolean) => void;
  onOpenChangePassword: () => void;
  onOpenTwoFactor?: () => void;
  onOpenVerifyPhone?: () => void;
  onOpenVerifyEmail?: () => void;
  onOpenPublicSurveys?: () => void;
  onOpenCommunityFeedback?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenPrivacyErasure?: () => void;
  onSignOut: () => void;
  isGuestMode: boolean;
  isTwoFactorEnabled?: boolean;
}

export function ProfileSettingsTab({
  isDarkMode,
  setIsDarkMode,
  themeMode,
  setThemeMode,
  palette,
  biometricsEnabled,
  setBiometricsEnabled,
  pushNotificationsEnabled,
  setPushNotificationsEnabled,
  sosAlertsEnabled,
  setSosAlertsEnabled,
  onOpenChangePassword,
  onOpenTwoFactor,
  onOpenVerifyPhone,
  onOpenVerifyEmail,
  onOpenPublicSurveys,
  onOpenCommunityFeedback,
  onOpenPrivacyPolicy,
  onOpenPrivacyErasure,
  onSignOut,
  isGuestMode,
  isTwoFactorEnabled = false,
}: ProfileSettingsTabProps) {
  const activeMode: ThemeMode = themeMode ?? (isDarkMode ? "blue-dark" : "light");
  const activePalette = palette ?? ThemePalettes[activeMode];
  const isNeutralDark = activeMode === "neutral-dark";

  const cardSurface = isNeutralDark ? "#181A1F" : activePalette.surface;
  const cardBorder = isNeutralDark ? "#262930" : activePalette.border;
  const mutedDescColor = isNeutralDark ? "#A1A1AA" : activePalette.textMuted;
  const rowDividerColor = isNeutralDark ? "#262930" : activePalette.divider;

  const sectionCardStyle = [
    styles.card,
    {
      backgroundColor: cardSurface,
      borderColor: cardBorder,
    },
    isNeutralDark && localThemeStyles.neutralCard,
  ];

  const handleSelectTheme = (mode: ThemeMode) => {
    if (setThemeMode) {
      setThemeMode(mode);
      return;
    }
    setIsDarkMode?.(mode !== "light");
  };

  const activeThemeSummary =
    activeMode === "neutral-dark"
      ? "Matte charcoal theme active for Civentral"
      : activeMode === "blue-dark"
        ? "Deep navy dark theme active for Civentral"
        : "Bright modern light theme active for Civentral";

  const inactiveTrack = isNeutralDark
    ? "#2E323B"
    : isDarkMode
      ? activePalette.border
      : "#CBD5E1";
  const activeSwitchTrack = isNeutralDark ? "#FFFFFF" : "#1E3A8A";
  const switchThumbActive = isNeutralDark ? "#121316" : "#FFFFFF";
  const switchThumbInactive = isNeutralDark ? "#D4D4D8" : "#FFFFFF";

  return (
    <View style={styles.sectionStack}>
      {/* App Appearance & Theme */}
      <View style={sectionCardStyle}>
        <Text
          style={[
            styles.cardSectionTitle,
            { color: activePalette.text },
          ]}
        >
          Appearance & Theme
        </Text>

        <View style={localThemeStyles.headerSummaryRow}>
          {activeMode === "light" ? (
            <Sun size={18} color={activePalette.accent} style={{ marginRight: 10 }} />
          ) : (
            <MoonStar size={18} color={activePalette.accent} style={{ marginRight: 10 }} />
          )}
          <Text style={[styles.settingSub, { color: mutedDescColor, flex: 1, marginTop: 0 }]}>
            {activeThemeSummary}
          </Text>
        </View>

        <View style={localThemeStyles.optionsRow} accessibilityRole="radiogroup" accessibilityLabel="App theme">
          {THEME_OPTIONS.map((option) => {
            const isSelected = activeMode === option.mode;
            const highlightColor = activePalette.accent;
            const optionCardBg = isNeutralDark
              ? isSelected
                ? "#22252B"
                : "#14161A"
              : isSelected
                ? activePalette.accentSurface
                : activePalette.surfaceAlt;
            const optionBorderColor = isNeutralDark
              ? isSelected
                ? "rgba(255, 255, 255, 0.85)"
                : "#262930"
              : isSelected
                ? highlightColor
                : activePalette.border;

            return (
              <TouchableOpacity
                key={option.mode}
                style={[
                  localThemeStyles.optionCard,
                  {
                    backgroundColor: optionCardBg,
                    borderColor: optionBorderColor,
                    borderWidth: isNeutralDark ? 1 : 1.5,
                  },
                ]}
                onPress={() => handleSelectTheme(option.mode)}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${option.label}: ${option.description}`}
              >
                <View style={localThemeStyles.optionTopRow}>
                  <View
                    style={[
                      localThemeStyles.swatchChip,
                      {
                        backgroundColor: option.swatchBg,
                        borderColor: option.swatchBorder,
                      },
                    ]}
                  >
                    <View
                      style={[
                        localThemeStyles.swatchPreviewBar,
                        { backgroundColor: option.swatchSurface },
                      ]}
                    />
                    <View
                      style={[
                        localThemeStyles.swatchAccentPill,
                        { backgroundColor: option.swatchAccent },
                      ]}
                    />
                  </View>
                  {isSelected ? (
                    isNeutralDark ? (
                      <Text style={localThemeStyles.activeQuietLabel}>Active</Text>
                    ) : (
                      <View
                        style={[
                          localThemeStyles.checkBadge,
                          { backgroundColor: activePalette.accentFill },
                        ]}
                      >
                        <Check size={11} color={activePalette.accentText} strokeWidth={3} />
                      </View>
                    )
                  ) : null}
                </View>

                <View>
                  <Text
                    style={[
                      localThemeStyles.optionLabel,
                      {
                        color: isSelected
                          ? isNeutralDark
                            ? "#FFFFFF"
                            : highlightColor
                          : activePalette.text,
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      localThemeStyles.optionSub,
                      { color: mutedDescColor },
                    ]}
                    numberOfLines={2}
                  >
                    {option.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Account & Security */}
      <View style={[...sectionCardStyle, localThemeStyles.listCard]}>
        <Text
          style={[
            styles.cardSectionTitle,
            localThemeStyles.listCardTitle,
            { color: activePalette.text },
          ]}
        >
          Security & Biometrics
        </Text>

        <View style={[styles.settingRow, localThemeStyles.rowPadding]}>
          <View style={styles.settingTextStack}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Fingerprint
                size={18}
                color={activePalette.accent}
                style={{ marginRight: 10 }}
              />
              <Text
                style={[
                  styles.settingLabel,
                  { color: activePalette.text },
                ]}
              >
                Biometric Sign-In
              </Text>
            </View>
            <Text
              style={[
                styles.settingSub,
                localThemeStyles.indentedSub,
                { color: mutedDescColor },
              ]}
            >
              Use Fingerprint or Face ID for fast login
            </Text>
          </View>
          <Switch
            value={biometricsEnabled}
            onValueChange={setBiometricsEnabled}
            trackColor={{
              false: inactiveTrack,
              true: activeSwitchTrack,
            }}
            thumbColor={biometricsEnabled ? switchThumbActive : switchThumbInactive}
            ios_backgroundColor={inactiveTrack}
          />
        </View>

        <View
          style={[
            localThemeStyles.indentedDivider,
            { backgroundColor: rowDividerColor },
          ]}
        />

        <TouchableOpacity
          style={[styles.settingActionRow, localThemeStyles.rowPadding]}
          onPress={onOpenChangePassword}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeftIcon}>
            <Lock
              size={18}
              color={activePalette.accent}
            />
            <Text
              style={[
                styles.settingActionText,
                { color: activePalette.text },
              ]}
            >
              Change Account Password
            </Text>
          </View>
          <ChevronRight
            size={18}
            color={mutedDescColor}
          />
        </TouchableOpacity>

        {onOpenTwoFactor ? (
          <>
            <View
              style={[
                localThemeStyles.indentedDivider,
                { backgroundColor: rowDividerColor },
              ]}
            />
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenTwoFactor}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeftIcon}>
                <ShieldCheck
                  size={18}
                  color={activePalette.accent}
                />
                <Text
                  style={[
                    styles.settingActionText,
                    { color: activePalette.text },
                  ]}
                >
                  Two-Factor Authentication (2FA)
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {!isGuestMode && isTwoFactorEnabled ? (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: isDarkMode ? "#4ADE80" : "#16A34A",
                    }}
                  >
                    Active
                  </Text>
                ) : null}
                <ChevronRight
                  size={18}
                  color={mutedDescColor}
                />
              </View>
            </TouchableOpacity>
          </>
        ) : null}

        {onOpenVerifyPhone ? (
          <>
            <View
              style={[
                localThemeStyles.indentedDivider,
                { backgroundColor: rowDividerColor },
              ]}
            />
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenVerifyPhone}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeftIcon}>
                <Phone
                  size={18}
                  color={activePalette.accent}
                />
                <Text
                  style={[
                    styles.settingActionText,
                    { color: activePalette.text },
                  ]}
                >
                  Verify Phone Number
                </Text>
              </View>
              <ChevronRight
                size={18}
                color={mutedDescColor}
              />
            </TouchableOpacity>
          </>
        ) : null}

        {onOpenVerifyEmail ? (
          <>
            <View
              style={[
                localThemeStyles.indentedDivider,
                { backgroundColor: rowDividerColor },
              ]}
            />
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenVerifyEmail}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeftIcon}>
                <Mail
                  size={18}
                  color={activePalette.accent}
                />
                <Text
                  style={[
                    styles.settingActionText,
                    { color: activePalette.text },
                  ]}
                >
                  Verify Email Address
                </Text>
              </View>
              <ChevronRight
                size={18}
                color={mutedDescColor}
              />
            </TouchableOpacity>
          </>
        ) : null}
      </View>

      {/* Notifications */}
      <View style={[...sectionCardStyle, localThemeStyles.listCard]}>
        <Text
          style={[
            styles.cardSectionTitle,
            localThemeStyles.listCardTitle,
            { color: activePalette.text },
          ]}
        >
          Notifications & Alerts
        </Text>

        <View style={[styles.settingRow, localThemeStyles.rowPadding]}>
          <View style={styles.settingTextStack}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Bell
                size={18}
                color={activePalette.accent}
                style={{ marginRight: 10 }}
              />
              <Text
                style={[
                  styles.settingLabel,
                  { color: activePalette.text },
                ]}
              >
                City Push Notifications
              </Text>
            </View>
            <Text
              style={[
                styles.settingSub,
                localThemeStyles.indentedSub,
                { color: mutedDescColor },
              ]}
            >
              Receive updates on civic services & announcements
            </Text>
          </View>
          <Switch
            value={pushNotificationsEnabled}
            onValueChange={setPushNotificationsEnabled}
            trackColor={{
              false: inactiveTrack,
              true: activeSwitchTrack,
            }}
            thumbColor={pushNotificationsEnabled ? switchThumbActive : switchThumbInactive}
            ios_backgroundColor={inactiveTrack}
          />
        </View>

        <View
          style={[
            localThemeStyles.indentedDivider,
            { backgroundColor: rowDividerColor },
          ]}
        />

        <View style={[styles.settingRow, localThemeStyles.rowPadding]}>
          <View style={styles.settingTextStack}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TriangleAlert
                size={18}
                color="#EF4444"
                style={{ marginRight: 10 }}
              />
              <Text
                style={[
                  styles.settingLabel,
                  { color: activePalette.text },
                ]}
              >
                Emergency SOS Broadcasts
              </Text>
            </View>
            <Text
              style={[
                styles.settingSub,
                localThemeStyles.indentedSub,
                { color: mutedDescColor },
              ]}
            >
              Receive real-time disaster & emergency warnings
            </Text>
          </View>
          <Switch
            value={sosAlertsEnabled}
            onValueChange={setSosAlertsEnabled}
            trackColor={{
              false: inactiveTrack,
              true: "#DC2626",
            }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={inactiveTrack}
          />
        </View>
      </View>

      {/* Civic Participation */}
      {onOpenPublicSurveys || onOpenCommunityFeedback ? (
        <View style={[...sectionCardStyle, localThemeStyles.listCard]}>
          <Text
            style={[
              styles.cardSectionTitle,
              localThemeStyles.listCardTitle,
              { color: activePalette.text },
            ]}
          >
            Civic Participation
          </Text>

          {onOpenPublicSurveys ? (
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenPublicSurveys}
              activeOpacity={0.7}
            >
              <View style={styles.settingTextStack}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <MessageSquare
                    size={18}
                    color={activePalette.accent}
                    style={{ marginRight: 10 }}
                  />
                  <Text
                    style={[
                      styles.settingActionText,
                      { color: activePalette.text },
                    ]}
                  >
                    Public Surveys &amp; Consultations
                  </Text>
                </View>
                <Text
                  style={[
                    styles.settingSub,
                    localThemeStyles.indentedSub,
                    { color: mutedDescColor },
                  ]}
                >
                  Participate in active municipal surveys, civic consultations &amp; polls
                </Text>
              </View>
              <ChevronRight size={18} color={mutedDescColor} />
            </TouchableOpacity>
          ) : null}

          {onOpenPublicSurveys && onOpenCommunityFeedback ? (
            <View
              style={[
                localThemeStyles.indentedDivider,
                { backgroundColor: rowDividerColor },
              ]}
            />
          ) : null}

          {onOpenCommunityFeedback ? (
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenCommunityFeedback}
              activeOpacity={0.7}
            >
              <View style={styles.settingTextStack}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Star
                    size={18}
                    color={activePalette.accent}
                    style={{ marginRight: 10 }}
                  />
                  <Text
                    style={[
                      styles.settingActionText,
                      { color: activePalette.text },
                    ]}
                  >
                    Community Feedback &amp; Rating
                  </Text>
                </View>
                <Text
                  style={[
                    styles.settingSub,
                    localThemeStyles.indentedSub,
                    { color: mutedDescColor },
                  ]}
                >
                  Rate city service transactions &amp; share suggestions with offices
                </Text>
              </View>
              <ChevronRight size={18} color={mutedDescColor} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* App Info & Legal */}
      <View style={[...sectionCardStyle, localThemeStyles.listCard]}>
        <Text
          style={[
            styles.cardSectionTitle,
            localThemeStyles.listCardTitle,
            { color: activePalette.text },
          ]}
        >
          Support &amp; About
        </Text>

        <TouchableOpacity
          style={[styles.settingActionRow, localThemeStyles.rowPadding]}
          onPress={onOpenPrivacyPolicy}
          disabled={!onOpenPrivacyPolicy}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeftIcon}>
            <Shield
              size={18}
              color={isDarkMode ? activePalette.accent : "#64748B"}
            />
            <Text
              style={[
                styles.settingActionText,
                { color: activePalette.text },
              ]}
            >
              Privacy &amp; Data Protection Policy
            </Text>
          </View>
          <ChevronRight size={18} color={mutedDescColor} />
        </TouchableOpacity>

        {!isGuestMode && onOpenPrivacyErasure ? (
          <>
            <View
              style={[
                localThemeStyles.indentedDivider,
                { backgroundColor: rowDividerColor },
              ]}
            />
            <TouchableOpacity
              style={[styles.settingActionRow, localThemeStyles.rowPadding]}
              onPress={onOpenPrivacyErasure}
              activeOpacity={0.7}
            >
              <View style={styles.settingLeftIcon}>
                <TriangleAlert
                  size={18}
                  color="#DC2626"
                />
                <Text
                  style={[
                    styles.settingActionText,
                    { color: isDarkMode ? "#FCA5A5" : "#DC2626" },
                  ]}
                >
                  Request Data Deletion / Account Erasure
                </Text>
              </View>
              <ChevronRight
                size={18}
                color={isDarkMode ? "#FCA5A5" : "#DC2626"}
              />
            </TouchableOpacity>
          </>
        ) : null}

        <View
          style={[
            localThemeStyles.indentedDivider,
            { backgroundColor: rowDividerColor },
          ]}
        />

        <View style={[styles.versionRow, localThemeStyles.rowPadding]}>
          <Text
            style={[
              styles.versionLabel,
              { color: mutedDescColor },
            ]}
          >
            Civentral Citizen App
          </Text>
          <Text
            style={[
              styles.versionValue,
              { color: activePalette.text },
            ]}
          >
            v2.4.1 (Build 2026)
          </Text>
        </View>
      </View>

      {/* Sign Out / Exit Guest Mode Button */}
      <TouchableOpacity
        style={[
          styles.signOutBtn,
          isNeutralDark && {
            backgroundColor: "rgba(220, 38, 38, 0.10)",
            borderColor: "rgba(239, 68, 68, 0.35)",
          },
        ]}
        onPress={onSignOut}
        activeOpacity={0.85}
      >
        <LogOut
          size={20}
          color="#EF4444"
        />
        <Text style={styles.signOutBtnText}>
          {isGuestMode
            ? "Exit Guest Mode / Sign In"
            : "Log Out of Civentral"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const localThemeStyles = StyleSheet.create({
  neutralCard: {
    shadowOpacity: 0,
    elevation: 0,
  },
  listCard: {
    paddingBottom: 4,
  },
  listCardTitle: {
    marginBottom: 4,
  },
  headerSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  rowPadding: {
    paddingVertical: 14,
  },
  indentedSub: {
    marginLeft: 28,
    marginTop: 3,
    fontSize: 11.5,
    lineHeight: 16,
  },
  indentedDivider: {
    height: 1,
    marginLeft: 28,
  },
  optionsRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "stretch",
  },
  optionCard: {
    flex: 1,
    minHeight: 106,
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  optionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  swatchChip: {
    width: 34,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: "space-between",
    padding: 3,
    overflow: "hidden",
  },
  swatchPreviewBar: {
    width: "100%",
    height: 7,
    borderRadius: 2.5,
  },
  swatchAccentPill: {
    width: 12,
    height: 3.5,
    borderRadius: 2,
    alignSelf: "flex-end",
  },
  activeQuietLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.85)",
    letterSpacing: 0.2,
  },
  checkBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLabel: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 15,
    marginBottom: 2,
  },
  optionSub: {
    fontSize: 10.5,
    fontWeight: "500",
    lineHeight: 13,
  },
});
