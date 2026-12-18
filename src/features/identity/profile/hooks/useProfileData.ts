import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { useNetworkRecovery } from "@/src/hooks/useNetworkRecovery";
import { AuthService } from "@/src/services/auth-service";
import {
  CitizenProfileData,
  ProfileService,
} from "@/src/services/profile-service";
import { CACHE_KEYS, getCachedData, setCachedData } from "@/src/utils/offlineCache";
import { resolveCardAssetUrl } from "../../components/OfficialCitizenCard";
import { isApprovedVerificationStatus } from "../../verification/VerificationStatusGuards";

function formatVerifiedMunicipalAddress(data: any): string {
  if (!data) return '';
  const barangayRaw = String(data.barangay || '').trim();
  const barangayPart = barangayRaw
    ? /^barangay\b/i.test(barangayRaw)
      ? barangayRaw
      : `Barangay ${barangayRaw}`
    : '';

  const districtRaw = String(data.district || '').trim();
  const districtPart = districtRaw
    ? /^district\b/i.test(districtRaw)
      ? districtRaw
      : `District ${districtRaw}`
    : '';

  const parts = [
    data.street_address,
    barangayPart,
    districtPart,
    data.city || process.env.EXPO_PUBLIC_CITY_NAME || 'Civentral City',
  ].filter(Boolean);

  const rawAddress = parts.length > 0 ? parts.join(', ') : (data.address || '');
  return rawAddress
    .replace(/\bCaloocan\s+City\b/gi, 'Civentral City')
    .replace(/\bCaloocan\b/gi, 'Civentral');
}

export interface UseProfileDataParams {
  isGuest?: string;
  email?: string;
  phone?: string;
  citizenUserId?: string;
}

export function useProfileData(params: UseProfileDataParams) {
  const session = AuthService.getCurrentUser();
  const activeEmail = session.isGuest
    ? ""
    : params.email || session.email || "";
  const activePhone = session.isGuest
    ? ""
    : params.phone || session.phone || "";
  const activeUserId = session.isGuest
    ? undefined
    : params.citizenUserId
      ? parseInt(params.citizenUserId, 10)
      : session.citizen_user_id || undefined;

  const isGuestMode =
    session.isGuest ||
    params.isGuest === "true" ||
    (!activeEmail && !activePhone && !activeUserId);

  const [isLoadingApi, setIsLoadingApi] = useState(!isGuestMode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const [userProfile, setUserProfile] = useState<CitizenProfileData>({
    citizen_user_id: activeUserId || 0,
    first_name: isGuestMode ? "Guest" : "",
    middle_name: "",
    last_name: isGuestMode ? "Resident" : "",
    suffix: "",
    fullName: isGuestMode ? "Guest Resident" : "",
    initials: isGuestMode ? "GR" : "",
    email: activeEmail || (isGuestMode ? "guest@civentral.gov.ph" : ""),
    phone: "",
    address: "",
    city: "Civentral City",
    barangay: "",
    birthDate: "",
    civilStatus: "",
    citizenId: activeUserId
      ? `CIV-2026-${String(activeUserId).padStart(5, "0")}`
      : isGuestMode
        ? "CIV-GUEST-2026"
        : "",
    status: isGuestMode ? "Guest" : "Active",
    isVerified: true,
    registryCompleted: true,
    biometricEnabled: false,
    memberSince: "",
    lastLogin: isGuestMode ? "Current Session (Guest Mode)" : "",
  });

  const [verificationStatus, setVerificationStatus] = useState<
    'Not_Submitted' | 'Pending' | 'Under_Review' | 'Returned_For_Correction' | 'Approved' | 'Rejected'
  >('Not_Submitted');
  const [verificationData, setVerificationData] = useState<any>(null);

  const isCitizenApproved =
    isApprovedVerificationStatus(verificationStatus) ||
    Boolean(verificationData?.is_verified);

  const effectiveCitizenIdNumber = useMemo(() => {
    return (
      verificationData?.citizen_id_number ||
      userProfile.citizenId ||
      (isCitizenApproved ? 'CIV-2026-000001' : '')
    );
  }, [verificationData, userProfile.citizenId, isCitizenApproved]);

  const rawPhotoUrl =
    verificationData?.photo_1x1_url ||
    (userProfile as any)?.photo_1x1_url ||
    (userProfile as any)?.avatar_url ||
    (userProfile as any)?.avatar;

  const verifiedPhotoUrl = useMemo(() => {
    if (!isCitizenApproved && !userProfile.isVerified) {
      return null;
    }
    return resolveCardAssetUrl(rawPhotoUrl);
  }, [isCitizenApproved, userProfile.isVerified, rawPhotoUrl]);

  const verifiedMunicipalAddress = useMemo(() => {
    if (isCitizenApproved && verificationData) {
      const formatted = formatVerifiedMunicipalAddress(verificationData);
      if (formatted) return formatted;
    }
    return userProfile.address || '';
  }, [isCitizenApproved, verificationData, userProfile.address]);

  const profileSnapshotRef = useRef({
    email: userProfile.email,
    phone: userProfile.phone,
    citizenUserId: userProfile.citizen_user_id,
  });
  useEffect(() => {
    profileSnapshotRef.current = {
      email: userProfile.email,
      phone: userProfile.phone,
      citizenUserId: userProfile.citizen_user_id,
    };
  }, [userProfile.email, userProfile.phone, userProfile.citizen_user_id]);

  const fetchProfileFromApi = useCallback(async () => {
    if (isGuestMode) return;

    const identifierToUse =
      activeEmail ||
      activePhone ||
      profileSnapshotRef.current.email ||
      profileSnapshotRef.current.phone;
    const targetUserId = activeUserId || profileSnapshotRef.current.citizenUserId;

    const response = await ProfileService.getProfile(
      identifierToUse,
      targetUserId,
      activePhone,
    );

    if (response.status === "success" && response.data) {
      setIsOffline(false);
      const data = response.data;
      setCachedData(CACHE_KEYS.CITIZEN_PROFILE, data);
      setUserProfile((prev) => ({
        ...prev,
        ...data,
        fullName:
          data.fullName ||
          `${data.first_name || ""} ${data.last_name || ""}`.trim() ||
          prev.fullName ||
          "Civentral Citizen",
        initials:
          data.initials ||
          (data.first_name
            ? data.first_name.charAt(0).toUpperCase()
            : prev.initials || "CC"),
        status: data.status || "Active",
        isVerified: true,
        registryCompleted: true,
      }));
    } else {
      setIsOffline(true);
    }

    try {
      const vRes = await ProfileService.getVerificationStatus(
        targetUserId,
        identifierToUse
      );
      const isReachableResponse =
        Boolean(vRes) &&
        !(
          vRes.verification_status === 'Not_Submitted' &&
          !vRes.data &&
          typeof vRes.message === 'string' &&
          vRes.message.includes('Unable to reach')
        );

      if (isReachableResponse && vRes?.verification_status) {
        setVerificationStatus(vRes.verification_status);
        const combinedVData = {
          ...(vRes.data || {}),
          ...vRes,
        };
        setVerificationData(combinedVData);
        setCachedData(CACHE_KEYS.VERIFICATION_DATA, combinedVData);

        if (
          isApprovedVerificationStatus(vRes.verification_status) ||
          Boolean(vRes.is_verified)
        ) {
          const resolvedVerifiedAddr = formatVerifiedMunicipalAddress(combinedVData);

          setUserProfile((prev) => ({
            ...prev,
            citizenId: combinedVData.citizen_id_number || prev.citizenId,
            barangay: combinedVData.barangay || prev.barangay,
            address: resolvedVerifiedAddr || prev.address,
            first_name: combinedVData.first_name || prev.first_name,
            last_name: combinedVData.last_name || prev.last_name,
            middle_name: combinedVData.middle_name || prev.middle_name,
            suffix: combinedVData.suffix || prev.suffix,
          }));
        }
      }
    } catch (err) { console.warn("[HandledFallback]", err); }
  }, [isGuestMode, activeEmail, activePhone, activeUserId]);

  const { isNetworkOffline } = useNetworkRecovery(
    useCallback(() => {
      if (!isGuestMode) {
        setIsOffline(false);
        fetchProfileFromApi();
      }
    }, [isGuestMode, fetchProfileFromApi]),
  );

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      if (isGuestMode) {
        setIsLoadingApi(false);
        return;
      }

      // 1. Immediately hydrate from offline cache so identity & Citizen ID card render offline
      let hasCachedData = false;
      try {
        const cachedProfile = await getCachedData<CitizenProfileData>(CACHE_KEYS.CITIZEN_PROFILE);
        if (!isCancelled && cachedProfile?.data) {
          hasCachedData = true;
          setUserProfile((prev) => ({ ...prev, ...cachedProfile.data }));
        }
        const cachedVerif = await getCachedData<any>(CACHE_KEYS.VERIFICATION_DATA);
        if (!isCancelled && cachedVerif?.data) {
          hasCachedData = true;
          const normalizedCachedVerif = {
            ...(cachedVerif.data?.data || {}),
            ...cachedVerif.data,
          };
          setVerificationData(normalizedCachedVerif);
          if (normalizedCachedVerif.verification_status) {
            setVerificationStatus(normalizedCachedVerif.verification_status);
          }
        }
      } catch (err) { console.warn("[HandledFallback]", err); }

      if (isCancelled) return;

      // Keep cached UI visible while refreshing in background; show skeleton only when uncached
      if (hasCachedData) {
        setIsLoadingApi(false);
        await fetchProfileFromApi();
      } else {
        setIsLoadingApi(true);
        await fetchProfileFromApi();
        if (!isCancelled) {
          setIsLoadingApi(false);
        }
      }
    }
    loadData();

    return () => {
      isCancelled = true;
    };
  }, [isGuestMode, fetchProfileFromApi]);

  const handleRefresh = async () => {
    if (isGuestMode) return;
    setIsRefreshing(true);
    await fetchProfileFromApi();
    setIsRefreshing(false);
  };

  const handleSaveProfile = async (
    updatedData: { phone: string; email: string; address: string },
    onSuccess?: () => void
  ) => {
    setIsSavingProfile(true);

    if (isGuestMode) {
      setUserProfile((prev) => ({
        ...prev,
        phone: updatedData.phone,
        email: updatedData.email,
        address: updatedData.address,
      }));
      setIsSavingProfile(false);
      onSuccess?.();
      Alert.alert(
        "Profile Updated",
        "Your contact details have been updated for this guest session.",
      );
      return;
    }

    const result = await ProfileService.updateProfile({
      citizen_user_id: userProfile.citizen_user_id,
      email: updatedData.email,
      phone: updatedData.phone,
      address: updatedData.address,
    });

    setIsSavingProfile(false);

    if (result.status !== "success") {
      Alert.alert(
        "Update Failed",
        result.message || "Unable to save your profile changes right now. Please try again.",
      );
      return;
    }

    setUserProfile((prev) => {
      const next = {
        ...prev,
        phone: updatedData.phone,
        email: updatedData.email,
        address: updatedData.address,
      };
      setCachedData(CACHE_KEYS.CITIZEN_PROFILE, next);
      return next;
    });

    onSuccess?.();

    Alert.alert(
      "Profile Updated",
      result.message || "Your contact details have been successfully updated in your profile.",
    );
  };

  return {
    isGuestMode,
    isLoadingApi,
    isRefreshing,
    isSavingProfile,
    isOffline: !isGuestMode && (isOffline || isNetworkOffline),
    userProfile,
    setUserProfile,
    verificationStatus,
    verificationData,
    isCitizenApproved,
    effectiveCitizenIdNumber,
    verifiedPhotoUrl,
    verifiedMunicipalAddress,
    handleRefresh,
    handleSaveProfile,
  };
}
