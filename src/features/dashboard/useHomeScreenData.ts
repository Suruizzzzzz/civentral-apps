import React, { useEffect, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/context/ThemeContext";
import type { AppIconName } from "@/src/components/ui/AppIcon";
import { AuthService } from "@/src/services/auth-service";
import { checkAndNotifyStatusTransitions } from "@/src/services/status-notification-service";
import {
  CitizenProfileData,
  ProfileService,
} from "@/src/services/profile-service";
import { CivicApiService, SummaryCounts } from "@/src/services/api-client";
import { CACHE_KEYS, getCachedData, setCachedData } from "@/src/utils/offlineCache";

export interface AnnouncementItem {
  id: string;
  category: "EMERGENCY ADVISORY" | "COMMUNITY BROADCAST" | "CIVIC NOTICE";
  badgeVariant: "danger" | "info" | "success";
  title: string;
  date: string;
  summary: string;
  fullBody: string;
  department: string;
}

export interface ActivityItem {
  id: string;
  serviceTitle: string;
  status: "Under Review" | "Approved" | "Completed" | "Processing";
  updatedAt: string;
  domainId: string;
}

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ANC-101",
    category: "EMERGENCY ADVISORY",
    badgeVariant: "danger",
    title: "Typhoon Weather Advisory #2 - DRRM Command Center",
    date: "July 27, 2026 - 10 mins ago",
    summary:
      "Civentral DRRM Command Center issued heavy rainfall alert for Barangay Central. Emergency response teams deployed.",
    fullBody:
      `The Civentral Disaster Risk Reduction and Management (DRRM) Office has raised Alert Level 2 due to heavy monsoon rains. Emergency evacuation shelters at Barangay Covered Courts are open. For emergency rescue, tap the SOS button or call hotline ${process.env.EXPO_PUBLIC_HOTLINE_NUMBER || "(02) 8000-0000"}.`,
    department: "Civentral DRRM Command Center",
  },
  {
    id: "ANC-102",
    category: "COMMUNITY BROADCAST",
    badgeVariant: "info",
    title: "Free Mobile Health Vaccination Clinic in Barangay 171",
    date: "July 26, 2026 - 1 day ago",
    summary:
      "Free health checkups, dental services, and childhood vaccinations scheduled at Barangay 171 Covered Court this Friday.",
    fullBody:
      "The City Health Department invites all residents of Barangay 171 to the free Mobile Health Caravan on Friday from 8:00 AM to 4:00 PM. Free services include general consultations, blood pressure checks, pediatric checkups, and flu vaccinations.",
    department: "City Health Department",
  },
  {
    id: "ANC-103",
    category: "CIVIC NOTICE",
    badgeVariant: "success",
    title: "Online Business Permit Renewal Fast-Track Portal Open",
    date: "July 25, 2026 - 2 days ago",
    summary:
      "Civentral City Treasury launches instant digital clearance processing for Q3 business permit renewals.",
    fullBody:
      "Business owners can now apply for, renew, and pay Q3 business permits completely online via Civentral. Approved e-permits with official QR verification will be issued within 24 hours of payment clearance.",
    department: "Business Permits and Licensing Office (BPLO)",
  },
];


export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function getActivityIcon(domainId: string): AppIconName {
  switch (domainId) {
    case "business":
      return "briefcase";
    case "treasury":
      return "credit-card";
    case "education":
      return "book-open";
    case "health":
      return "stethoscope";
    default:
      return "id-card";
  }
}

export function useHomeScreenData() {
  const router = useRouter();
  const { themeMode, isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    isGuest?: string;
    email?: string;
    citizenUserId?: string;
  }>();

  const session = AuthService.getCurrentUser();
  const activeEmail = session.isGuest ? "" : params.email || session.email || "";
  const activeUserId = session.isGuest
    ? undefined
    : params.citizenUserId
    ? parseInt(params.citizenUserId, 10)
    : session.citizen_user_id || undefined;
  const isGuestMode =
    session.isGuest ||
    params.isGuest === "true" ||
    (!activeEmail && !activeUserId);

  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(!isGuestMode);
  const [userProfile, setUserProfile] = useState<CitizenProfileData>({
    citizen_user_id: activeUserId || 0,
    first_name: isGuestMode ? "Guest" : "",
    middle_name: "",
    last_name: isGuestMode ? "Resident" : "",
    suffix: "",
    fullName: isGuestMode ? "Guest Resident" : "Active Citizen",
    initials: isGuestMode ? "GR" : "AC",
    email: activeEmail || (isGuestMode ? "guest@civentral.gov.ph" : ""),
    phone: "",
    address: "",
    city: "Caloocan City",
    barangay: "",
    birthDate: "",
    civilStatus: "Registered Resident",
    citizenId: activeUserId
      ? `CIV-2026-${String(activeUserId).padStart(5, "0")}`
      : isGuestMode
        ? "CIV-GUEST-2026"
        : "CIV-2026-00001",
    status: isGuestMode ? "Guest" : "Active",
    isVerified: false,
    registryCompleted: true,
    biometricEnabled: false,
    memberSince: "2026",
    lastLogin: isGuestMode ? "Current Session (Guest Mode)" : "Just Now",
  });

  const initialIsVerified =
    Number(session.user?.is_citizen_verified) === 1 ||
    session.user?.verification_status === 'Approved';
  const [verificationData, setVerificationData] = useState<{
    status: 'Not_Submitted' | 'Pending' | 'Under_Review' | 'Returned_For_Correction' | 'Approved' | 'Rejected';
    citizen_id_number?: string;
    qr_code_token?: string;
    qr_token?: string;
    admin_action_notes?: string;
    rejection_reason?: string;
  }>({
    status: initialIsVerified ? 'Approved' : ((session.user?.verification_status as any) || 'Not_Submitted'),
    citizen_id_number: session.user?.citizen_id_number,
    qr_code_token: (session.user as any)?.qr_code_token,
    qr_token: (session.user as any)?.qr_token,
  });

  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null);
  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [underDevModal, setUnderDevModal] = useState<{ visible: boolean; serviceName: string }>({
    visible: false,
    serviceName: '',
  });
  const [isAuthGateVisible, setIsAuthGateVisible] = useState(false);
  const [authGateContent, setAuthGateContent] = useState<{ title?: string; message?: string }>({});

  const handleDigitalIdPress = () => {
    if (isGuestMode) {
      setAuthGateContent({
        title: 'Sign In Required',
        message:
          'You must be signed in with a registered Civentral account to verify your citizenship and obtain an official Digital Resident ID.',
      });
      setIsAuthGateVisible(true);
      return;
    }
    router.push('/(auth)/verify-citizen');
  };

  const handleVerifyPress = handleDigitalIdPress;

  const handleEducationPress = () => {
    if (isGuestMode) {
      setAuthGateContent({
        title: 'Sign In Required',
        message:
          'Education assistance and scholarship programs are only accessible to registered Civentral City citizens. Please sign in to continue.',
      });
      setIsAuthGateVisible(true);
      return;
    }
    router.push('/education' as any);
  };

  const [summaryCounts, setSummaryCounts] = useState<SummaryCounts | null>(null);
  const [isSummaryError, setIsSummaryError] = useState(false);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  const loadProfile = async () => {
    if (isGuestMode) return;
    const emailToUse = activeEmail || userProfile.email;
    const res = await ProfileService.getProfile(
      emailToUse,
      activeUserId || userProfile.citizen_user_id,
    );
    if (res.status === "success" && res.data) {
      const data = res.data;
      setCachedData(CACHE_KEYS.CITIZEN_PROFILE, data);
      const isVerifiedCitizen =
        Number((data as any).is_citizen_verified) === 1 ||
        (data as any).verification_status === 'Approved';
      setUserProfile((prev) => ({
        ...prev,
        ...data,
        status: data.status || "Active",
        isVerified: isVerifiedCitizen || prev.isVerified,
        citizenId: (data as any).citizen_id_number || prev.citizenId,
      }));
      if (isVerifiedCitizen) {
        setVerificationData((prev) => ({
          ...prev,
          status: 'Approved',
          citizen_id_number: (data as any).citizen_id_number || prev.citizen_id_number,
        }));
      }
      AuthService.setCurrentUser({
        email: data.email || activeEmail,
        citizen_user_id: data.citizen_user_id || activeUserId,
        user: data,
      });
    }

    try {
      const verifRes = await ProfileService.getVerificationStatus(
        activeUserId || userProfile.citizen_user_id,
        emailToUse
      );
      if (verifRes && verifRes.verification_status) {
        const combinedVData: any = {
          ...((verifRes as any)?.data || {}),
          ...verifRes,
        };
        setCachedData(CACHE_KEYS.VERIFICATION_DATA, combinedVData);
        void checkAndNotifyStatusTransitions({ verificationResult: verifRes });
        setVerificationData({
          status: combinedVData.verification_status,
          citizen_id_number: combinedVData.citizen_id_number,
          qr_code_token: combinedVData.qr_code_token || combinedVData.qr_token,
          qr_token: combinedVData.qr_token || combinedVData.qr_code_token,
          admin_action_notes: combinedVData.admin_action_notes,
          rejection_reason: combinedVData.rejection_reason,
        });
        if (combinedVData.citizen_id_number) {
          setUserProfile((prev) => ({
            ...prev,
            citizenId: combinedVData.citizen_id_number || prev.citizenId,
            isVerified: combinedVData.verification_status === 'Approved',
          }));
        } else {
          setUserProfile((prev) => ({
            ...prev,
            isVerified: combinedVData.verification_status === 'Approved',
          }));
        }
      }
    } catch (e) {
      console.warn('Error loading verification status:', e);
    }
  };

  const loadDashboardMetrics = async () => {
    if (isGuestMode) {
      setSummaryCounts({ active_requests_count: 0, ready_documents_count: 0, grant_release_count: 0 });
      setIsSummaryError(false);
      setRecentActivity([]);
      setIsOfflineFallback(false);
      return;
    }

    let networkCountsSuccess = false;
    let networkItemsSuccess = false;

    try {
      const counts = await CivicApiService.getCitizenSummaryCounts();
      if (counts !== null) {
        setSummaryCounts(counts);
        setIsSummaryError(false);
        setCachedData(CACHE_KEYS.DASHBOARD_COUNTS, counts);
        networkCountsSuccess = true;
      } else {
        const cachedCounts = await getCachedData<SummaryCounts>(CACHE_KEYS.DASHBOARD_COUNTS);
        if (cachedCounts?.data) {
          setSummaryCounts(cachedCounts.data);
          setIsSummaryError(false);
        } else {
          setIsSummaryError(true);
        }
      }
    } catch {
      const cachedCounts = await getCachedData<SummaryCounts>(CACHE_KEYS.DASHBOARD_COUNTS);
      if (cachedCounts?.data) {
        setSummaryCounts(cachedCounts.data);
        setIsSummaryError(false);
      } else {
        setIsSummaryError(true);
      }
    }

    try {
      const items = await CivicApiService.getTrackedItems();
      if (items && items.length > 0) {
        const filteredItems = items.filter((item) => {
          const t = (item.type || '').toLowerCase();
          const title = (item.serviceTitle || '').toLowerCase();
          return (
            t !== 'scholarship grant' &&
            !title.includes('financial assistance & grant')
          );
        });
        const mapped: ActivityItem[] = filteredItems.slice(0, 3).map((item) => ({
          id: item.id,
          serviceTitle: item.serviceTitle,
          status: (item.displayStatus as any) || 'Processing',
          updatedAt: item.updatedAt ? item.updatedAt.split(' ')[0] : 'Recently',
          domainId: 'education',
        }));
        setRecentActivity(mapped);
        setCachedData(CACHE_KEYS.RECENT_ACTIVITY, mapped);
        networkItemsSuccess = true;
      } else if (items !== null) {
        setRecentActivity([]);
        setCachedData(CACHE_KEYS.RECENT_ACTIVITY, []);
        networkItemsSuccess = true;
      } else {
        const cachedActivity = await getCachedData<ActivityItem[]>(CACHE_KEYS.RECENT_ACTIVITY);
        if (cachedActivity?.data) {
          setRecentActivity(cachedActivity.data);
        } else {
          setRecentActivity([]);
        }
      }
    } catch {
      const cachedActivity = await getCachedData<ActivityItem[]>(CACHE_KEYS.RECENT_ACTIVITY);
      if (cachedActivity?.data) {
        setRecentActivity(cachedActivity.data);
      } else {
        setRecentActivity([]);
      }
    }

    // Set offline indicator if network fetch failed
    if (!networkCountsSuccess || !networkItemsSuccess) {
      setIsOfflineFallback(true);
    } else {
      setIsOfflineFallback(false);
    }
  };

  useEffect(() => {
    async function initData() {
      if (isGuestMode) {
        AuthService.setGuestMode(true);
        setIsLoadingProfile(false);
        return;
      }
      if (activeUserId || activeEmail) {
        AuthService.setCurrentUser({
          email: activeEmail,
          citizen_user_id: activeUserId,
        });
      }

      // Fast stale-while-revalidate initial hydration from offline cache
      try {
        const [cachedCounts, cachedActivity, cachedProfile, cachedVerif] = await Promise.all([
          getCachedData<SummaryCounts>(CACHE_KEYS.DASHBOARD_COUNTS),
          getCachedData<ActivityItem[]>(CACHE_KEYS.RECENT_ACTIVITY),
          getCachedData<CitizenProfileData>(CACHE_KEYS.CITIZEN_PROFILE),
          getCachedData<any>(CACHE_KEYS.VERIFICATION_DATA),
        ]);
        if (cachedCounts?.data) setSummaryCounts(cachedCounts.data);
        if (cachedActivity?.data) setRecentActivity(cachedActivity.data);
        if (cachedProfile?.data) setUserProfile((prev) => ({ ...prev, ...cachedProfile.data }));
        if (cachedVerif?.data) {
          const normalizedCachedVerif = {
            ...(cachedVerif.data?.data || {}),
            ...cachedVerif.data,
          };
          setVerificationData((prev) => ({
            ...prev,
            status: normalizedCachedVerif.verification_status || prev.status,
            citizen_id_number: normalizedCachedVerif.citizen_id_number || prev.citizen_id_number,
            qr_code_token: normalizedCachedVerif.qr_code_token || normalizedCachedVerif.qr_token || prev.qr_code_token,
            qr_token: normalizedCachedVerif.qr_token || normalizedCachedVerif.qr_code_token || prev.qr_token,
            admin_action_notes: normalizedCachedVerif.admin_action_notes || prev.admin_action_notes,
            rejection_reason: normalizedCachedVerif.rejection_reason || prev.rejection_reason,
          }));
        }
      } catch (err) { console.warn("[HandledFallback]", err); }

      setIsLoadingProfile(true);
      await Promise.all([loadProfile(), loadDashboardMetrics()]);
      setIsLoadingProfile(false);
    }
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuestMode, activeEmail, activeUserId]);

  useFocusEffect(
    React.useCallback(() => {
      if (!isGuestMode) {
        loadProfile();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isGuestMode, activeEmail, activeUserId])
  );

  const handleRefresh = async () => {
    if (isGuestMode) return;
    setIsRefreshing(true);
    await Promise.all([loadProfile(), loadDashboardMetrics()]);
    setIsRefreshing(false);
  };

  const firstName =
    userProfile.first_name ||
    (userProfile.fullName ? userProfile.fullName.split(" ")[0] : "Citizen");

  const locationLabel = userProfile.barangay
    ? `${userProfile.barangay}, Civentral City`
    : "Civentral City Resident";

  const dm = isDarkMode;
  const C = {
    bg: dm ? palette.bg : "#F6F8FA",
    surface: palette.surface,
    border: dm ? palette.border : "#E5E7EB",
    textPrimary: dm ? palette.text : "#111827",
    textSecondary: dm ? palette.textMuted : "#667085",
    blue: palette.accent,
    blueLight: palette.accentSurface,
  };


  return {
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
  };
}
