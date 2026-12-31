export function sanitizeCityBranding(value: string): string {
  return value
    .replace(/\bCaloocan\s+City\b/gi, "Civentral City")
    .replace(/\bCaloocan\b/gi, "Civentral");
}

export function normalizeDistrictAndAddress(value: string): string {
  return sanitizeCityBranding(value)
    .replace(/\bDistrict\s+District\b/gi, "District")
    .replace(/\bBarangay\s+Barangay\b/gi, "Barangay")
    .trim();
}

export function formatPassLocation(
  barangay: string,
  district: string,
  city: string,
): string {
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
  return parts.length > 0
    ? parts.join(" • ")
    : `${cleanCity || "Civentral City"} Resident`;
}

export function getHeroStatusBadgeConfig(params: {
  isVerified: boolean;
  isGuestMode: boolean;
  isUnderReview: boolean;
  isReturned: boolean;
  isRejected: boolean;
  isDarkMode: boolean;
  isNeutralDark?: boolean;
}) {
  const {
    isVerified,
    isGuestMode,
    isUnderReview,
    isReturned,
    isRejected,
    isDarkMode,
    isNeutralDark = false,
  } = params;

  if (isVerified) {
    return {
      label: "VERIFIED RESIDENT",
      bg: isDarkMode ? "#064E3B" : "#DCFCE7",
      border: isDarkMode ? "#059669" : "#BBF7D0",
      text: isDarkMode ? "#4ADE80" : "#15803D",
      icon: "checkmark-circle" as const,
    };
  }
  if (isGuestMode) {
    return {
      label: "GUEST SESSION",
      bg: isDarkMode ? (isNeutralDark ? "#1C1E22" : "#1C2541") : "#F1F5F9",
      border: isDarkMode ? (isNeutralDark ? "#2E323B" : "#3A506B") : "#CBD5E1",
      text: isDarkMode ? (isNeutralDark ? "#9CA3AF" : "#94A3B8") : "#475569",
      icon: "person-outline" as const,
    };
  }
  if (isReturned) {
    return {
      label: "ACTION REQUIRED",
      bg: isDarkMode ? "rgba(234, 88, 12, 0.2)" : "#FFEDD5",
      border: isDarkMode ? "#EA580C" : "#FED7AA",
      text: isDarkMode ? "#FDBA74" : "#C2410C",
      icon: "alert-circle-outline" as const,
    };
  }
  if (isRejected) {
    return {
      label: "VERIFICATION REJECTED",
      bg: isDarkMode ? "#3B1D28" : "#FEE2E2",
      border: isDarkMode ? "#991B1B" : "#FECACA",
      text: isDarkMode ? "#F87171" : "#B91C1C",
      icon: "close-circle-outline" as const,
    };
  }
  if (isUnderReview) {
    return {
      label: "UNDER REVIEW",
      bg: isDarkMode ? "rgba(217, 119, 6, 0.2)" : "#FEF3C7",
      border: isDarkMode ? "#B45309" : "#FDE68A",
      text: isDarkMode ? "#FBBF24" : "#B45309",
      icon: "time-outline" as const,
    };
  }
  return {
    label: "UNVERIFIED",
    bg: isDarkMode ? (isNeutralDark ? "#1C1E22" : "#1C2541") : "#F1F5F9",
    border: isDarkMode ? (isNeutralDark ? "#2E323B" : "#3A506B") : "#CBD5E1",
    text: isDarkMode ? (isNeutralDark ? "#D4D4D8" : "#CBD5E1") : "#475569",
    icon: "shield-outline" as const,
  };
}

/**
 * Centered curved-header Citizen Profile & Identity screen.
 * Settings live in the dedicated Settings screen accessed via the header gear icon.
 */
