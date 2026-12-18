import React from 'react';
import { ImageBackground, Text, TouchableOpacity, View } from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Badge } from '@/src/components/ui/Badge';
import { SERVICE_BANNER_CONFIG, ServiceCatalogItem } from './servicesCatalogData';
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
  const banner = SERVICE_BANNER_CONFIG[service.id];

  if (banner) {
    return (
      <TouchableOpacity
        style={[
          styles.serviceCard,
          styles.educationBannerCard,
          isDarkMode && { backgroundColor: '#0B1120', borderColor: '#3A506B' },
          isGuestMode && styles.serviceCardLocked,
        ]}
        onPress={() => onPress(service)}
        activeOpacity={0.88}>
        <ImageBackground
          source={isDarkMode ? banner.darkImage : banner.lightImage}
          style={styles.educationBannerBg}
          imageStyle={styles.educationBannerImageStyle}
          resizeMode="cover">
          <View style={styles.educationBannerContent}>
            <View style={[styles.educationIconCircle, isDarkMode && { backgroundColor: '#1C2541' }]}>
              <IconSymbol
                name={banner.iconName as any}
                size={24}
                color={isDarkMode ? banner.iconColorDark : banner.iconColorLight}
              />
            </View>
            <Text style={[styles.educationBannerTitle, isDarkMode && { color: '#F8FAFC' }]}>
              {banner.title}
            </Text>
            <Text style={[styles.educationBannerSub, isDarkMode && { color: '#CBD5E1' }]}>
              {banner.subtitle}
            </Text>
          </View>
        </ImageBackground>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.serviceCard,
        isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
        isGuestMode && styles.serviceCardLocked,
      ]}
      onPress={() => onPress(service)}
      activeOpacity={0.85}>
      <View style={styles.cardHeaderRow}>
        <View style={[styles.iconCircle, { backgroundColor: isDarkMode ? '#0F2942' : service.iconBg }]}>
          <IconSymbol
            name={service.iconName as any}
            size={22}
            color={isDarkMode ? '#38BDF8' : service.iconColor}
          />
        </View>
        <View style={styles.badgeRow}>
          <Badge label={service.badgeLabel} variant={service.badgeVariant} />
          {isGuestMode && (
            <View style={styles.lockBadge}>
              <IconSymbol name="lock.fill" size={11} color="#94A3B8" />
            </View>
          )}
        </View>
      </View>

      <Text style={[styles.serviceTitle, isDarkMode && { color: '#F8FAFC' }]}>{service.title}</Text>
      <Text style={[styles.serviceSub, isDarkMode && { color: '#CBD5E1' }]}>{service.description}</Text>

      <View style={styles.cardFooterRow}>
        <Text
          style={[
            styles.launchText,
            isDarkMode && { color: '#38BDF8' },
            isGuestMode && styles.launchTextLocked,
          ]}>
          {isGuestMode ? 'Login Required' : 'Open E-Service'}
        </Text>
        <IconSymbol
          name={isGuestMode ? 'lock.fill' : 'chevron.right'}
          size={14}
          color={isGuestMode ? '#94A3B8' : isDarkMode ? '#38BDF8' : '#176B87'}
        />
      </View>
    </TouchableOpacity>
  );
}
