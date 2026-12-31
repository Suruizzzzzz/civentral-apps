import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export type ThemeMode = 'light' | 'blue-dark' | 'neutral-dark';

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentFill: string;
  accentText: string;
  accentSurface: string;
  accentBorder: string;
}

export const RoyalNavy = {
  primary: '#1E3A8A',
  lightSurface: '#EFF6FF',
  lightBorder: '#BFDBFE',
  darkAccent: '#BFDBFE',
  darkSurface: '#172554',
  darkFill: '#1E3A8A',
} as const;

export const ThemePalettes: Record<ThemeMode, ThemePalette> = {
  light: {
    bg: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    surfaceElevated: '#FFFFFF',
    border: '#E2E8F0',
    divider: '#E2E8F0',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    accent: '#1E3A8A',
    accentFill: '#1E3A8A',
    accentText: '#FFFFFF',
    accentSurface: '#EFF6FF',
    accentBorder: '#BFDBFE',
  },
  'blue-dark': {
    bg: '#0B132B',
    surface: '#1C2541',
    surfaceAlt: '#0F2942',
    surfaceElevated: '#0F2942',
    border: '#3A506B',
    divider: '#1E293B',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    accent: '#BFDBFE',
    accentFill: '#1E3A8A',
    accentText: '#FFFFFF',
    accentSurface: '#172554',
    accentBorder: '#3A506B',
  },
  'neutral-dark': {
    bg: '#121316',
    surface: '#1C1E22',
    surfaceAlt: '#24272D',
    surfaceElevated: '#24272D',
    border: '#2E323B',
    divider: '#272A30',
    text: '#F4F4F5',
    textSecondary: '#D4D4D8',
    textMuted: '#9CA3AF',
    accent: '#FFFFFF',
    accentFill: '#FFFFFF',
    accentText: '#121316',
    accentSurface: '#272A30',
    accentBorder: '#3F3F46',
  },
};

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    primary: RoyalNavy.primary,
    primarySurface: RoyalNavy.lightSurface,
    primaryBorder: RoyalNavy.lightBorder,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    primary: RoyalNavy.darkFill,
    primaryAccent: RoyalNavy.darkAccent,
    primarySurface: RoyalNavy.darkSurface,
    primaryBorder: RoyalNavy.darkFill,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
