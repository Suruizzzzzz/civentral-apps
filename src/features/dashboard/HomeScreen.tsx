import { AppIcon, type AppIconName } from "@/src/components/ui/AppIcon";
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  CircleCheck,
  Clock,
  CreditCard,
  FileText,
  IdCard,
  ScanQrCode,
  Search,
  Stethoscope,
} from "lucide-react-native";
import { getStatusColor } from "@/src/utils";
import React from "react";
import {
  ImageBackground,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { styles } from "./styles/HomeScreen.styles";
import { UnderDevelopmentModal } from "@/src/components/common/UnderDevelopmentModal";
import { AuthGateModal } from "@/src/components/common/AuthGateModal";
import { OfflineNotice } from "@/src/components/common/OfflineNotice";
import { HomeScreenSkeleton } from "./HomeScreenSkeleton";
import { HomeScreenModals } from "./HomeScreenModals";
import {
  AnnouncementItem,
  INITIAL_ANNOUNCEMENTS,
  getGreeting,
  getActivityIcon,
  useHomeScreenData,
} from "./useHomeScreenData";

export type { AnnouncementItem };

type VerificationUiEntry = {
  pillarBadgeBg: { light: string; dark: string };
  pillarBadgeColor: string | { light: string; dark: string };
  pillarStatusLabel: string;
  bannerBg?: string | { light: string; dark: string };
  iconName?: AppIconName;
  bannerTitle?: string;
  bannerSub?: string;
  buttonText?: string;
};

const VERIFICATION_UI_MAP: Record<string, VerificationUiEntry> = {
  Approved: {
    pillarBadgeBg: { light: '#DCFCE7', dark: '#052818' },
    pillarBadgeColor: '#16A34A',
    pillarStatusLabel: 'Active',
  },
  Pending: {
    pillarBadgeBg: { light: '#FEF3C7', dark: '#291D07' },
    pillarBadgeColor: '#D97706',
    pillarStatusLabel: 'Pending',
    bannerBg: '#D97706',
    iconName: 'clock',
    bannerTitle: 'Verification Under Review',
    bannerSub: 'City Civil Registry staff are verifying your documents. Tap to check status.',
    buttonText: 'Check Status',
  },
  Returned_For_Correction: {
    pillarBadgeBg: { light: '#FFEDD5', dark: '#301306' },
    pillarBadgeColor: '#EA580C',
    pillarStatusLabel: 'Action',
    bannerBg: '#EA580C',
    iconName: 'triangle-alert',
    bannerTitle: 'Action Required: Rework Requested',
    bannerSub: 'Admin requested corrections on your verification documents. Tap to review & resubmit.',
    buttonText: 'Review Now',
  },
  Rejected: {
    pillarBadgeBg: { light: '#FEE2E2', dark: '#300808' },
    pillarBadgeColor: '#DC2626',
    pillarStatusLabel: 'Declined',
    bannerBg: '#DC2626',
    iconName: 'circle-x',
    bannerTitle: 'Application Declined',
    bannerSub: 'Tap to review administrative reason and resubmit your verification.',
    buttonText: 'Review',
  },
  Default: {
    pillarBadgeBg: { light: '#DBEAFE', dark: '#1E3A8A' },
    pillarBadgeColor: { light: '#1E3A8A', dark: '#BFDBFE' },
    pillarStatusLabel: 'Get ID',
    bannerBg: { light: '#1E3A8A', dark: '#172554' },
    iconName: 'badge-check',
    bannerTitle: 'Verify Your Citizenship',
    bannerSub: 'Complete identity verification to access official Digital Resident IDs, scholarship releases, and municipal services.',
    buttonText: 'Verify Now',
  },
};

const pickThemeColor = (val: string | { light: string; dark: string }, dm: boolean): string =>
  typeof val === 'string' ? val : dm ? val.dark : val.light;

export function HomeScreen() {
  const {
    router,
    themeMode,
    isDarkMode,
    isNeutralDark,
    palette,
    insets,
    session,
    isGuestMode,
    searchQuery,
    setSearchQuery,
    isRefreshing,
    isLoadingProfile,
    userProfile,
    verificationData,
    selectedAnnouncement,
    setSelectedAnnouncement,
    isQrModalVisible,
    setIsQrModalVisible,
    underDevModal,
    setUnderDevModal,
    isAuthGateVisible,
    setIsAuthGateVisible,
    authGateContent,
    handleDigitalIdPress,
    handleVerifyPress,
    handleEducationPress,
    summaryCounts,
    isSummaryError,
    recentActivity,
    isOfflineFallback,
    handleRefresh,
    firstName,
    locationLabel,
    dm,
    C,
  } = useHomeScreenData();

  if (isLoadingProfile) {
    return <HomeScreenSkeleton />;
  }

  const isCitizenVerified =
    verificationData.status === 'Approved' ||
    userProfile.isVerified ||
    Number(session.user?.is_citizen_verified) === 1;
  const verificationKey = isCitizenVerified
    ? 'Approved'
    : verificationData.status === 'Under_Review'
      ? 'Pending'
      : verificationData.status && verificationData.status in VERIFICATION_UI_MAP
        ? verificationData.status
        : 'Default';
  const verificationUi = VERIFICATION_UI_MAP[verificationKey] ?? VERIFICATION_UI_MAP.Default;
  const pillarBadgeBg =
    (verificationKey === 'Default' || verificationKey === 'Approved') && isNeutralDark
      ? palette.surface
      : pickThemeColor(verificationUi.pillarBadgeBg, dm);
  const pillarBadgeColor =
    (verificationKey === 'Default' || verificationKey === 'Approved') && isNeutralDark
      ? palette.accent
      : pickThemeColor(verificationUi.pillarBadgeColor, dm);
  const isDefaultNeutralBanner = verificationKey === 'Default' && isNeutralDark;
  const resolvedBannerBg = isDefaultNeutralBanner
    ? palette.surface
    : pickThemeColor(verificationUi.bannerBg || VERIFICATION_UI_MAP.Default.bannerBg!, dm);

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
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
              tintColor={C.blue}
            />
          ) : undefined
        }
      >
        {/* TOP HERO BANNER WITH EDGE-TO-EDGE CITYHALL BACKGROUND */}
        <View style={styles.heroContainer}>
          <ImageBackground
            source={
              themeMode === 'neutral-dark'
                ? require("@/assets/images/cityhall-softdark.jpeg")
                : themeMode === 'blue-dark' || isDarkMode
                  ? require("@/assets/images/cityhall-dark.png")
                  : require("@/assets/images/cityhall.png")
            }
            style={styles.heroBackground}
            imageStyle={styles.heroImageStyle}
            resizeMode="cover"
          >
            <View style={styles.heroOverlay}>
              <Text style={[styles.heroGreetingText, { color: dm ? palette.text : "#1E293B" }]}>
                {getGreeting()}, {firstName} 👋
              </Text>
              <Text style={[styles.heroSubText, { color: dm ? palette.textSecondary : "#64748B" }]}>
                {locationLabel}
              </Text>
            </View>
          </ImageBackground>
        </View>

        {/* MAIN PADDED CONTAINER WITH OVERLAY CIVIC ACTIVITY CARD */}
        <View style={styles.bodyContent}>
          {/* OFFLINE NOTICE BANNER */}
          <OfflineNotice
            visible={isOfflineFallback}
            onRetry={handleRefresh}
            isRetrying={isRefreshing}
            style={{ marginHorizontal: 0, marginBottom: 12 }}
          />

          {/* CIVIC ACTIVITY CARD (MATCHING USER MOCKUP EXACTLY) */}
          <View
            style={[
              styles.civicCard,
              { backgroundColor: C.surface, borderColor: C.border },
            ]}
          >
            <View style={styles.civicCardHeader}>
              <Text style={[styles.civicCardTitle, { color: C.textPrimary }]}>
                My Civic Activity
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/tracker")}
                style={styles.viewAllRow}
                activeOpacity={0.7}
              >
                <Text style={[styles.viewAllText, { color: C.blue }]}>
                  View all
                </Text>
                <ChevronRight size={14} color={C.blue} />
              </TouchableOpacity>
            </View>

            {/* 4 ROUNDED PILLAR CARDS */}
            <View style={styles.pillarGrid}>
              {/* PILLAR 1: Total Requests */}
              <TouchableOpacity
                style={[
                  styles.pillarCard,
                  {
                    backgroundColor: palette.accentSurface,
                    borderWidth: 1,
                    borderColor: dm
                      ? isNeutralDark
                        ? palette.accentBorder
                        : '#1E3A8A'
                      : palette.accentBorder,
                  },
                ]}
                onPress={() => router.push("/(tabs)/tracker")}
                activeOpacity={0.8}
              >
                <View style={[styles.pillarIconBadge, { backgroundColor: palette.accentFill }]}>
                  <FileText size={20} color={palette.accentText} />
                </View>
                <Text style={[styles.pillarValue, { color: C.textPrimary }]}>
                  {summaryCounts !== null
                    ? summaryCounts.active_requests_count +
                      summaryCounts.ready_documents_count +
                      summaryCounts.grant_release_count
                    : isSummaryError
                      ? "--"
                      : "..."}
                </Text>
                <Text style={[styles.pillarLabel, { color: C.textSecondary }]}>
                  Total{"\n"}Requests
                </Text>
              </TouchableOpacity>

              {/* PILLAR 2: In Review */}
              <TouchableOpacity
                style={[
                  styles.pillarCard,
                  {
                    backgroundColor: isNeutralDark
                      ? palette.accentSurface
                      : dm
                        ? "#291D07"
                        : "#FFFBEB",
                  },
                  isNeutralDark && {
                    borderWidth: 1,
                    borderColor: palette.accentBorder,
                  },
                ]}
                onPress={() => router.push("/(tabs)/tracker")}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.pillarIconBadge,
                    { backgroundColor: isNeutralDark ? palette.accentFill : "#D97706" },
                  ]}
                >
                  <Clock size={20} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
                </View>
                <Text style={[styles.pillarValue, { color: C.textPrimary }]}>
                  {summaryCounts !== null ? summaryCounts.active_requests_count : (isSummaryError ? "--" : "...")}
                </Text>
                <Text style={[styles.pillarLabel, { color: C.textSecondary }]}>
                  In{"\n"}Review
                </Text>
              </TouchableOpacity>

              {/* PILLAR 3: Completed Services */}
              <TouchableOpacity
                style={[
                  styles.pillarCard,
                  {
                    backgroundColor: isNeutralDark
                      ? palette.accentSurface
                      : dm
                        ? "#052818"
                        : "#ECFDF5",
                  },
                  isNeutralDark && {
                    borderWidth: 1,
                    borderColor: palette.accentBorder,
                  },
                ]}
                onPress={() => router.push("/(tabs)/tracker")}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.pillarIconBadge,
                    {
                      backgroundColor: isNeutralDark ? palette.accentFill : "#16A34A",
                      borderRadius: 20,
                    },
                  ]}
                >
                  <CircleCheck size={20} color={isNeutralDark ? palette.accentText : "#FFFFFF"} />
                </View>
                <Text style={[styles.pillarValue, { color: C.textPrimary }]}>
                  {summaryCounts !== null
                    ? summaryCounts.ready_documents_count + summaryCounts.grant_release_count
                    : isSummaryError
                      ? "--"
                      : "..."}
                </Text>
                <Text style={[styles.pillarLabel, { color: C.textSecondary }]}>
                  Completed{"\n"}Services
                </Text>
              </TouchableOpacity>

              {/* PILLAR 4: Digital Resident ID */}
              <TouchableOpacity
                style={[
                  styles.pillarCard,
                  {
                    backgroundColor: palette.accentSurface,
                    borderWidth: 1,
                    borderColor: dm
                      ? isNeutralDark
                        ? palette.accentBorder
                        : '#1E3A8A'
                      : palette.accentBorder,
                  },
                ]}
                onPress={handleVerifyPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Digital Resident ID: ${verificationUi.pillarStatusLabel}`}
              >
                <View style={[styles.pillarIconBadge, { backgroundColor: palette.accentFill }]}>
                  <IdCard size={20} color={palette.accentText} />
                </View>
                <View
                  style={[
                    {
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 8,
                      backgroundColor: pillarBadgeBg,
                      marginBottom: 4,
                    },
                    (verificationKey === 'Approved' || verificationKey === 'Default') &&
                      isNeutralDark && {
                        borderWidth: 1,
                        borderColor: palette.accentBorder,
                      },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: pillarBadgeColor,
                      textAlign: 'center',
                    }}
                    numberOfLines={1}
                  >
                    {verificationUi.pillarStatusLabel}
                  </Text>
                </View>
                <Text style={[styles.pillarLabel, { color: C.textSecondary }]}>
                  Digital{'\n'}Resident ID
                </Text>
              </TouchableOpacity>
            </View>

            {/* BOTTOM PAGINATION INDICATOR BAR */}
            <View style={styles.paginationRow}>
              <View style={[styles.paginationPillActive, { backgroundColor: palette.accent }]} />
              <View
                style={[
                  styles.paginationPill,
                  { backgroundColor: dm ? (isNeutralDark ? palette.border : '#334155') : '#E2E8F0' },
                ]}
              />
            </View>
          </View>

          {/* DYNAMIC CITIZEN VERIFICATION ONBOARDING BANNER */}
          {!isCitizenVerified && (
            <TouchableOpacity
              style={[
                styles.registerNowBanner,
                { backgroundColor: resolvedBannerBg },
                isDefaultNeutralBanner && { borderWidth: 1, borderColor: palette.accentBorder },
              ]}
              onPress={handleVerifyPress}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={verificationUi.bannerTitle}
            >
              <View style={styles.registerNowBannerLeft}>
                <View
                  style={[
                    styles.registerNowIconBox,
                    isDefaultNeutralBanner && { backgroundColor: palette.accentSurface },
                  ]}
                >
                  <AppIcon name={verificationUi.iconName || 'badge-check'} size={20} color="#FFFFFF" />
                </View>
                <View style={styles.registerNowTextBlock}>
                  <Text style={styles.registerNowBannerText}>
                    {verificationUi.bannerTitle}
                  </Text>
                  <Text style={styles.registerNowBannerSub} numberOfLines={2}>
                    {verificationUi.bannerSub}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.registerNowBtn,
                  isDefaultNeutralBanner && { backgroundColor: palette.accentFill },
                ]}
              >
                <Text
                  style={[
                    styles.registerNowBtnText,
                    isDefaultNeutralBanner && { color: palette.accentText },
                  ]}
                >
                  {verificationUi.buttonText}
                </Text>
                <ChevronRight
                  size={12}
                  color={isDefaultNeutralBanner ? palette.accentText : "#FFFFFF"}
                />
              </View>
            </TouchableOpacity>
          )}

          {/* SEARCH BAR CONTAINER */}
          <View
            style={[
              styles.searchBar,
              { backgroundColor: C.surface, borderColor: C.border },
            ]}
          >
            <Search
              size={20}
              color={C.textSecondary}
            />
            <TextInput
              style={[styles.searchInput, { color: C.textPrimary }]}
              placeholder="Search services, permits, announcements..."
              placeholderTextColor={C.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearchQuery("")}
                style={styles.clearBtn}
              >
                <Text style={[styles.clearText, { color: C.textSecondary }]}>
                  x
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => setIsQrModalVisible(true)}
                style={styles.scanBtn}
                activeOpacity={0.7}
              >
                <ScanQrCode
                  size={20}
                  color={palette.accent}
                />
              </TouchableOpacity>
            )}
          </View>

        {/* SECTION 4: SERVICE LAUNCHER */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>
              City Services
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/services")}>
              <Text style={[styles.sectionLink, { color: C.blue }]}>
                View all
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.serviceGrid}>
            <TouchableOpacity
              style={[
                styles.serviceItem,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={handleDigitalIdPress}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.serviceIconBox,
                  { backgroundColor: C.blueLight },
                ]}
              >
                <IdCard
                  size={20}
                  color={C.blue}
                />
              </View>
              <View style={styles.serviceTextBlock}>
                <Text
                  style={[styles.serviceItemTitle, { color: C.textPrimary }]}
                  numberOfLines={1}
                >
                  ID Issuance
                </Text>
                <Text
                  style={[styles.serviceItemSub, { color: C.textSecondary }]}
                  numberOfLines={1}
                >
                  Documents and ID
                </Text>
              </View>
              <ChevronRight
                size={14}
                color={C.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.serviceItem,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={() => setUnderDevModal({ visible: true, serviceName: "Business Permit" })}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.serviceIconBox,
                  { backgroundColor: C.blueLight },
                ]}
              >
                <Briefcase size={20} color={C.blue} />
              </View>
              <View style={styles.serviceTextBlock}>
                <Text
                  style={[styles.serviceItemTitle, { color: C.textPrimary }]}
                  numberOfLines={1}
                >
                  Business Permit
                </Text>
                <Text
                  style={[styles.serviceItemSub, { color: C.textSecondary }]}
                  numberOfLines={1}
                >
                  Apply and renew
                </Text>
              </View>
              <ChevronRight
                size={14}
                color={C.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.serviceItem,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={() => setUnderDevModal({ visible: true, serviceName: "Real Property Tax" })}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.serviceIconBox,
                  { backgroundColor: C.blueLight },
                ]}
              >
                <CreditCard size={20} color={C.blue} />
              </View>
              <View style={styles.serviceTextBlock}>
                <Text
                  style={[styles.serviceItemTitle, { color: C.textPrimary }]}
                  numberOfLines={1}
                >
                  Real Property Tax
                </Text>
                <Text
                  style={[styles.serviceItemSub, { color: C.textSecondary }]}
                  numberOfLines={1}
                >
                  View and pay
                </Text>
              </View>
              <ChevronRight
                size={14}
                color={C.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.serviceItem,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={handleEducationPress}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.serviceIconBox,
                  { backgroundColor: C.blueLight },
                ]}
              >
                <BookOpen size={20} color={C.blue} />
              </View>
              <View style={styles.serviceTextBlock}>
                <Text
                  style={[styles.serviceItemTitle, { color: C.textPrimary }]}
                  numberOfLines={1}
                >
                  Education and Scholarship
                </Text>
                <Text
                  style={[styles.serviceItemSub, { color: C.textSecondary }]}
                  numberOfLines={1}
                >
                  Programs and grants
                </Text>
              </View>
              <ChevronRight
                size={14}
                color={C.textSecondary}
              />
            </TouchableOpacity>
          </View>
          <View style={[styles.shortcutRow, { backgroundColor: C.surface, borderColor: C.border }]}>
            <TouchableOpacity
              style={styles.shortcutItem}
              onPress={() => setUnderDevModal({ visible: true, serviceName: "Health and Medical Clinic Services" })}
              activeOpacity={0.8}
            >
              <Stethoscope size={15} color={C.blue} />
              <Text style={[styles.shortcutText, { color: C.textPrimary }]}>
                Health and Medical
              </Text>
            </TouchableOpacity>
            <View
              style={[styles.shortcutDivider, { backgroundColor: C.border }]}
            />
            <TouchableOpacity
              style={styles.shortcutItem}
              onPress={() => router.push("/(tabs)/services")}
              activeOpacity={0.8}
            >
              <Text style={[styles.shortcutText, { color: C.blue }]}>
                More City Services
              </Text>
              <ChevronRight size={14} color={C.blue} />
            </TouchableOpacity>
          </View>
        </View>

        {/* SECTION 5: MY ACTIVITY */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>
              My Activity
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/tracker")}>
              <Text style={[styles.sectionLink, { color: C.blue }]}>
                View all
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={[
              styles.activityCard,
              { backgroundColor: C.surface, borderColor: C.border },
            ]}
          >
            {recentActivity.length > 0 ? (
              recentActivity.map((item, index) => {
                const statusColor = getStatusColor(item.status);
                const isLast = index === recentActivity.length - 1;
                return (
                  <View key={item.id}>
                    <TouchableOpacity
                      style={styles.activityRow}
                      onPress={() => router.push("/(tabs)/tracker")}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.activityIconBox,
                          { backgroundColor: C.blueLight },
                        ]}
                      >
                        <AppIcon
                          name={getActivityIcon(item.domainId)}
                          size={16}
                          color={C.blue}
                        />
                      </View>
                      <View style={styles.activityInfo}>
                        <Text
                          style={[styles.activityTitle, { color: C.textPrimary }]}
                          numberOfLines={1}
                        >
                          {item.serviceTitle}
                        </Text>
                        <Text
                          style={[
                            styles.activityMeta,
                            { color: C.textSecondary },
                          ]}
                        >
                          Updated {item.updatedAt}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusColor.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: statusColor.text },
                          ]}
                        >
                          {item.status}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    {!isLast && (
                      <View
                        style={[styles.rowDivider, { backgroundColor: C.border }]}
                      />
                    )}
                  </View>
                );
              })
            ) : (
              <View style={{ padding: 20, alignItems: "center" }}>
                <Text style={{ color: C.textSecondary, fontSize: 13 }}>
                  No recent scholarship activity.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* SECTION 6: CITY UPDATES */}
        <View style={[styles.sectionBlock, styles.lastSection]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>
              City Updates
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/notifications")}
            >
              <Text style={[styles.sectionLink, { color: C.blue }]}>
                See all
              </Text>
            </TouchableOpacity>
          </View>
          {INITIAL_ANNOUNCEMENTS[0] && (
            <TouchableOpacity
              style={[
                styles.featuredCard,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={() => setSelectedAnnouncement(INITIAL_ANNOUNCEMENTS[0])}
              activeOpacity={0.85}
            >
              <View style={styles.featuredAccent} />
              <View style={styles.featuredContent}>
                <View style={styles.featuredTopRow}>
                  <View style={styles.emergencyBadge}>
                    <Text style={styles.emergencyBadgeText}>EMERGENCY</Text>
                  </View>
                  <Text
                    style={[styles.featuredDate, { color: C.textSecondary }]}
                  >
                    10 mins ago
                  </Text>
                </View>
                <Text
                  style={[styles.featuredTitle, { color: C.textPrimary }]}
                  numberOfLines={2}
                >
                  {INITIAL_ANNOUNCEMENTS[0].title}
                </Text>
                <Text
                  style={[styles.featuredSummary, { color: C.textSecondary }]}
                  numberOfLines={2}
                >
                  {INITIAL_ANNOUNCEMENTS[0].summary}
                </Text>
                <View style={[styles.featuredFooter, { borderTopColor: C.border }]}>
                  <Text
                    style={[styles.featuredDept, { color: C.textSecondary }]}
                  >
                    {INITIAL_ANNOUNCEMENTS[0].department}
                  </Text>
                  <View style={styles.readRow}>
                    <Text style={[styles.readText, { color: C.blue }]}>
                      Read advisory
                    </Text>
                    <ChevronRight size={13} color={C.blue} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
          {INITIAL_ANNOUNCEMENTS[1] && (
            <TouchableOpacity
              style={[
                styles.secondaryRow,
                { backgroundColor: C.surface, borderColor: C.border },
              ]}
              onPress={() => setSelectedAnnouncement(INITIAL_ANNOUNCEMENTS[1])}
              activeOpacity={0.85}
            >
              <View style={styles.secondaryLeft}>
                <Text style={[styles.secondaryCategory, { color: C.blue }]}>
                  CITY ANNOUNCEMENT
                </Text>
                <Text
                  style={[styles.secondaryTitle, { color: C.textPrimary }]}
                  numberOfLines={1}
                >
                  {INITIAL_ANNOUNCEMENTS[1].title}
                </Text>
                <Text
                  style={[styles.secondaryDate, { color: C.textSecondary }]}
                >
                  {INITIAL_ANNOUNCEMENTS[1].date}
                </Text>
              </View>
              <ChevronRight
                size={16}
                color={C.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>
        </View>
      </ScrollView>


      <HomeScreenModals
        C={C}
        dm={dm}
        isGuestMode={isGuestMode}
        userProfile={userProfile}
        verificationData={verificationData}
        isQrModalVisible={isQrModalVisible}
        setIsQrModalVisible={setIsQrModalVisible}
        selectedAnnouncement={selectedAnnouncement}
        setSelectedAnnouncement={setSelectedAnnouncement}
      />

      {/* Reusable Under Development Modal */}
      <UnderDevelopmentModal
        visible={underDevModal.visible}
        serviceName={underDevModal.serviceName}
        onClose={() => setUnderDevModal({ visible: false, serviceName: "" })}
      />

      {/* Reusable Auth Gate Modal for Guests */}
      <AuthGateModal
        visible={isAuthGateVisible}
        title={authGateContent.title}
        message={authGateContent.message}
        onClose={() => setIsAuthGateVisible(false)}
      />
    </View>
  );
}

