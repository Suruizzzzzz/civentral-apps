import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, Lock } from 'lucide-react-native';
import { AppIcon } from '@/src/components/ui/AppIcon';
import { useTheme } from '@/src/context/ThemeContext';
import { ServiceCatalogItem } from './servicesCatalogData';
import { styles } from './styles/ServicesCatalogScreen.styles';

export interface ServiceCatalogCardProps {
  service: ServiceCatalogItem;
  isDarkMode: boolean;
  isGuestMode: boolean;
  onPress: (service: ServiceCatalogItem) => void;
}

export function ServiceCatalogCard({
  service,
  isDarkMode,
  isGuestMode,
  onPress,
}: ServiceCatalogCardProps) {
  const { isNeutralDark, palette } = useTheme();
  const trailingColor = isDarkMode
    ? isNeutralDark
      ? palette.textMuted
      : '#64748B'
    : '#94A3B8';

  return (
    <TouchableOpacity
      style={[
        styles.compactServiceCard,
        isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
        isGuestMode && styles.serviceCardLocked,
      ]}
      onPress={() => onPress(service)}
      activeOpacity={0.8}
    >
      {/* Left: Theme-aware Icon Tile */}
      <View
        style={[
          styles.compactIconTile,
          isDarkMode && {
            backgroundColor: palette.accentSurface,
            borderColor: isNeutralDark ? palette.accentBorder : '#1E3A8A',
          },
        ]}
      >
        <AppIcon
          name={service.iconName}
          size={20}
          color={palette.accent}
        />
      </View>

      {/* Middle: Full-width Title + Concise Description */}
      <View style={styles.compactCardBody}>
        <Text
          style={[styles.compactServiceTitle, isDarkMode && { color: palette.text }]}
          numberOfLines={2}
        >
          {service.title}
        </Text>
        <Text
          style={[styles.compactServiceSub, isDarkMode && { color: palette.textSecondary }]}
          numberOfLines={2}
        >
          {service.description}
        </Text>
      </View>

      {/* Right: Chevron or Lock */}
      {isGuestMode ? (
        <Lock size={15} color={trailingColor} />
      ) : (
        <ChevronRight size={15} color={trailingColor} />
      )}
    </TouchableOpacity>
  );
}
