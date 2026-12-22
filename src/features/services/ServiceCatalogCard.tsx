import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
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
  return (
    <TouchableOpacity
      style={[
        styles.compactServiceCard,
        isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
        isGuestMode && styles.serviceCardLocked,
      ]}
      onPress={() => onPress(service)}
      activeOpacity={0.8}
    >
      {/* Left: Royal Navy Blue Icon Tile */}
      <View
        style={[
          styles.compactIconTile,
          isDarkMode && { backgroundColor: '#172554', borderColor: '#1E3A8A' },
        ]}
      >
        <IconSymbol
          name={service.iconName as any}
          size={20}
          color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
        />
      </View>

      {/* Middle: Full-width Title + Concise Description */}
      <View style={styles.compactCardBody}>
        <Text
          style={[styles.compactServiceTitle, isDarkMode && { color: '#F8FAFC' }]}
          numberOfLines={2}
        >
          {service.title}
        </Text>
        <Text
          style={[styles.compactServiceSub, isDarkMode && { color: '#CBD5E1' }]}
          numberOfLines={2}
        >
          {service.description}
        </Text>
      </View>

      {/* Right: Chevron or Lock */}
      <IconSymbol
        name={isGuestMode ? 'lock.fill' : 'chevron.right'}
        size={15}
        color={isDarkMode ? '#64748B' : '#94A3B8'}
      />
    </TouchableOpacity>
  );
}
