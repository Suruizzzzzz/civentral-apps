import { ThemeMode, ThemePalettes } from '@/src/constants/theme';

export type EmergencyAgencyId = 'police' | 'fire' | 'medical' | 'rescue';

export interface EmergencyAgencyHotline {
  id: EmergencyAgencyId;
  title: string;
  subtitle: string;
  number: string;
}

export interface EmergencyCityArea {
  id: string;
  name: string;
  subtitle: string;
  hasLocalNumbers: boolean;
  nearestCityName?: string;
  hotlines: Record<EmergencyAgencyId, string>;
}

const envDrrmHotline =
  typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_DRRM_HOTLINE : undefined;
const envCityName =
  typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_CITY_NAME : undefined;

export const NATIONAL_EMERGENCY_NUMBER =
  (envDrrmHotline || '911').trim() || '911';

export const DEFAULT_CITY_NAME =
  (envCityName || 'Caloocan City').trim() || 'Caloocan City';

/**
 * NOTE: Sample LGU station numbers below are placeholders formatted for dialer
 * compatibility and should be replaced with verified LGU directory numbers
 * before production deployment.
 */
const DEFAULT_CITY_HOTLINES: Record<EmergencyAgencyId, string> = {
  police: '(02) 8288-8101',
  fire: '(02) 8288-8102',
  medical: '(02) 8288-8103',
  rescue: '(02) 8288-8104',
};

export const EMERGENCY_CITY_AREAS: EmergencyCityArea[] = [
  {
    id: 'default-city',
    name: DEFAULT_CITY_NAME,
    subtitle: 'City Hall & Central Command',
    hasLocalNumbers: true,
    hotlines: DEFAULT_CITY_HOTLINES,
  },
  {
    id: 'north-outpost',
    name: `${DEFAULT_CITY_NAME} — North`,
    subtitle: 'Bagong Silang / Camarin District',
    hasLocalNumbers: false,
    nearestCityName: DEFAULT_CITY_NAME,
    hotlines: DEFAULT_CITY_HOTLINES,
  },
  {
    id: 'unlisted-area',
    name: 'Other Nearby Area',
    subtitle: 'Outside listed LGU directory',
    hasLocalNumbers: false,
    nearestCityName: DEFAULT_CITY_NAME,
    hotlines: DEFAULT_CITY_HOTLINES,
  },
];

export const AGENCY_META: Record<
  EmergencyAgencyId,
  {
    title: string;
    subtitle: string;
    badgeLightBg: string;
    badgeLightFg: string;
    badgeDarkBg: string;
    badgeDarkFg: string;
  }
> = {
  police: {
    title: 'Police',
    subtitle: 'PNP Station',
    badgeLightBg: ThemePalettes.light.accentSurface,
    badgeLightFg: ThemePalettes.light.accent,
    badgeDarkBg: ThemePalettes['blue-dark'].accentSurface,
    badgeDarkFg: ThemePalettes['blue-dark'].accent,
  },
  fire: {
    title: 'Fire',
    subtitle: 'BFP Fire Desk',
    badgeLightBg: '#FFF7ED',
    badgeLightFg: '#EA580C',
    badgeDarkBg: '#431407',
    badgeDarkFg: '#FB923C',
  },
  medical: {
    title: 'Medical',
    subtitle: 'Emergency EMS',
    badgeLightBg: '#ECFDF5',
    badgeLightFg: '#059669',
    badgeDarkBg: '#064E3B',
    badgeDarkFg: '#34D399',
  },
  rescue: {
    title: 'Rescue',
    subtitle: 'DRRMO Dispatch',
    badgeLightBg: '#FEF3C7',
    badgeLightFg: '#B45309',
    badgeDarkBg: '#451A03',
    badgeDarkFg: '#FBBF24',
  },
};

export function getAgencyBadgeColors(
  id: EmergencyAgencyId,
  themeMode: ThemeMode
): { bg: string; fg: string } {
  const meta = AGENCY_META[id];
  if (id === 'police') {
    const pal = ThemePalettes[themeMode];
    return { bg: pal.accentSurface, fg: pal.accent };
  }
  const isDark = themeMode !== 'light';
  return {
    bg: isDark ? meta.badgeDarkBg : meta.badgeLightBg,
    fg: isDark ? meta.badgeDarkFg : meta.badgeLightFg,
  };
}

export function getAgencyHotlinesForArea(
  area: EmergencyCityArea
): EmergencyAgencyHotline[] {
  const order: EmergencyAgencyId[] = ['police', 'fire', 'medical', 'rescue'];
  return order.map((id) => ({
    id,
    title: AGENCY_META[id].title,
    subtitle: AGENCY_META[id].subtitle,
    number: area.hotlines[id],
  }));
}
