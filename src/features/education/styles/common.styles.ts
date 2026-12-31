import { StyleSheet } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

/**
 * Shared theme hook for Education screens/components.
 * Preserves existing `light` and `blue-dark` visuals while driving pure
 * soft-black/monochrome surfaces and white CTAs in `neutral-dark`.
 */
export function useEducationTheme() {
  const { themeMode, isDarkMode, isNeutralDark, palette } = useTheme();

  const bg = { backgroundColor: palette.bg };
  const card = isNeutralDark
    ? { backgroundColor: palette.surface, borderColor: palette.border }
    : isDarkMode
      ? { backgroundColor: '#1C2541', borderColor: '#3A506B' }
      : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' };
  const elevated = isNeutralDark
    ? { backgroundColor: palette.surfaceElevated, borderColor: palette.border }
    : isDarkMode
      ? { backgroundColor: '#0F2942', borderColor: '#3A506B' }
      : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' };
  const divider = {
    backgroundColor: palette.divider,
    borderColor: palette.divider,
  };
  const primaryBtn = { backgroundColor: palette.accentFill };
  const primaryBtnText = { color: palette.accentText };
  const outlineBtn = isNeutralDark
    ? { backgroundColor: palette.surfaceAlt, borderColor: palette.accentBorder }
    : isDarkMode
      ? { backgroundColor: '#0F172A', borderColor: '#BFDBFE' }
      : { backgroundColor: '#FFFFFF', borderColor: '#1E3A8A' };
  const outlineBtnText = { color: palette.accent };
  const iconTile = {
    backgroundColor: palette.accentSurface,
    borderColor: isNeutralDark
      ? palette.accentBorder
      : isDarkMode
        ? '#1E3A8A'
        : '#BFDBFE',
  };
  const badge = {
    backgroundColor: palette.accentSurface,
    borderWidth: 1,
    borderColor: isNeutralDark
      ? palette.accentBorder
      : isDarkMode
        ? '#1E3A8A'
        : '#BFDBFE',
  };
  const badgeText = { color: palette.accent };
  const statusChip = {
    backgroundColor: palette.accentSurface,
    borderWidth: 1,
    borderColor: palette.accentBorder,
  };

  return {
    themeMode,
    isDarkMode,
    isNeutralDark,
    palette,
    bg,
    card,
    elevated,
    divider,
    primaryBtn,
    primaryBtnText,
    outlineBtn,
    outlineBtnText,
    iconTile,
    badge,
    badgeText,
    statusChip,
  };
}

/**
 * Standardized Shared Layout Tokens for Civentral Education Domain
 * Preserves exact visual geometry, padding, border radii, and alignment
 * across education feature screens.
 */
export const commonEducationStyles = StyleSheet.create({
  // Back navigation row container
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    marginBottom: 14,
    minHeight: 44,
  },

  // Circular back icon wrapper
  backIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },

  // Standard flat card container
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },

  // Elevated card container with subtle shadow
  elevatedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  // Key-value metadata row with bottom separator
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  // Stacked label/value layout
  infoRowStacked: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  // Standard metadata label
  infoLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },

  // Standard metadata value
  infoValue: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },

  // Subtle separator line
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },

  // Centered modal backdrop overlay
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  // Bottom-sheet style modal backdrop
  modalSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },

  // Modal content box
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    width: '100%',
    maxWidth: 420,
  },

  // Empty state container
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 12,
  },

  // Empty state title
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },

  // Empty state subtitle/description
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default commonEducationStyles;
