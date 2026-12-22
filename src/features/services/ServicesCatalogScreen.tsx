import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { UnderDevelopmentModal } from '@/src/components/common/UnderDevelopmentModal';
import { AuthGateModal } from '@/src/components/common/AuthGateModal';
import { styles } from './styles/ServicesCatalogScreen.styles';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  SERVICES_CATALOG,
  ServiceCatalogItem,
} from './servicesCatalogData';
import { ServiceCatalogCard } from './ServiceCatalogCard';

export type { ServiceCatalogItem };
export function ServicesCatalogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode } = useTheme();
  const params = useLocalSearchParams<{ isGuest?: string }>();

  // Detect guest mode via params OR session
  const session = AuthService.getCurrentUser();
  const isGuestMode = params.isGuest === 'true' || (!session.email && !session.citizen_user_id);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<typeof CATEGORIES[number]>('ALL');
  const [isAuthGateVisible, setIsAuthGateVisible] = useState(false);
  const [underDevModal, setUnderDevModal] = useState<{ visible: boolean; serviceName: string }>({
    visible: false,
    serviceName: '',
  });

  const filteredServices = SERVICES_CATALOG.filter((item) => {
    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      query === '' ||
      item.title.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);

    return matchesCat && matchesQuery;
  });

  const handleServicePress = (service: ServiceCatalogItem) => {
    if (isGuestMode) {
      setIsAuthGateVisible(true);
      return;
    }
    // 1. External Department Portal URL (when configured)
    if (service.isExternal && service.url) {
      void WebBrowser.openBrowserAsync(service.url);
      return;
    }
    // 2. Scholarship Portal (Operational)
    if (service.id === 'SVC-EDU' || service.category === 'EDUCATION' || service.route.startsWith('/education')) {
      router.push('/education' as any);
      return;
    }
    // 3. ID Issuance (Operational: routes directly to verify-citizen screen)
    if (service.id === 'SVC-BRG' || service.route === '/(auth)/verify-citizen') {
      router.push('/(auth)/verify-citizen' as any);
      return;
    }
    // 4. All other municipal services are currently Under Development
    setUnderDevModal({
      visible: true,
      serviceName: service.title,
    });
  };

  return (
    <View style={[styles.container, isDarkMode && { backgroundColor: '#0B132B' }]}>
      {/* Fixed Directory Header, Search & Filter Chips */}
      <View
        style={[
          styles.pinnedHeader,
          isDarkMode && { backgroundColor: '#0B132B', borderBottomColor: '#1E293B' },
        ]}
      >
        <View style={styles.headerContainer}>
          <Text style={[styles.headerTitle, isDarkMode && { color: '#F8FAFC' }]}>
            Municipal Services Directory
          </Text>
          <Text style={[styles.headerSubtitle, isDarkMode && { color: '#94A3B8' }]}>
            Access official Civentral City government e-services, permits, education grants &amp; digital clearance.
          </Text>
        </View>

        <View style={[styles.searchBox, isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' }]}>
          <IconSymbol name="magnifyingglass" size={18} color={isDarkMode ? '#94A3B8' : '#64748B'} />
          <TextInput
            style={[styles.searchInput, isDarkMode && { color: '#F8FAFC' }]}
            placeholder="Search municipal service, scholarship or permit..."
            placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryPill,
                  isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
                  isSelected && styles.categoryPillActive,
                ]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.8}>
                <Text style={[
                  styles.categoryPillText,
                  isDarkMode && { color: '#CBD5E1' },
                  isSelected && { color: '#FFFFFF' }
                ]}>
                  {CATEGORY_LABELS[cat] || cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Scrollable Services List */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 96, 120) },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Guest Warning Banner */}
        {isGuestMode && (
          <View style={styles.guestWarningBanner}>
            <IconSymbol name="lock.fill" size={14} color="#B45309" />
            <Text style={styles.guestWarningText}>
              {' '}Sign in or register to access municipal e-services.
            </Text>
          </View>
        )}

        {/* Services List */}
        <View style={styles.servicesList}>
          {filteredServices.map((service) => (
            <ServiceCatalogCard
              key={service.id}
              service={service}
              isDarkMode={isDarkMode}
              isGuestMode={isGuestMode}
              onPress={handleServicePress}
            />
          ))}
        </View>
      </ScrollView>

      {/* AUTH GATE MODAL */}
      <AuthGateModal
        visible={isAuthGateVisible}
        onClose={() => setIsAuthGateVisible(false)}
      />

      {/* Reusable Under Development Modal */}
      <UnderDevelopmentModal
        visible={underDevModal.visible}
        serviceName={underDevModal.serviceName}
        onClose={() => setUnderDevModal({ visible: false, serviceName: '' })}
      />
    </View>
  );
}
