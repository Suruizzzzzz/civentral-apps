import React, { useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronDown,
  Flame,
  HeartPulse,
  Info,
  LifeBuoy,
  MapPin,
  PhoneCall,
  Shield,
  Siren,
  X,
} from 'lucide-react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import { useTheme } from '@/src/context/ThemeContext';
import {
  EMERGENCY_CITY_AREAS,
  EmergencyAgencyId,
  EmergencyCityArea,
  NATIONAL_EMERGENCY_NUMBER,
  getAgencyBadgeColors,
  getAgencyHotlinesForArea,
} from './hotlinesData';

function renderAgencyIcon(id: EmergencyAgencyId, color: string) {
  switch (id) {
    case 'police':
      return <Shield size={21} color={color} />;
    case 'fire':
      return <Flame size={21} color={color} />;
    case 'medical':
      return <HeartPulse size={21} color={color} />;
    case 'rescue':
      return <LifeBuoy size={21} color={color} />;
  }
}

export function EmergencyHotlinesScreen() {
  const insets = useSafeAreaInsets();
  const { themeMode, isDarkMode, isNeutralDark, palette } = useTheme();
  const { showDialog, dialogProps } = useAppDialog();

  const [selectedAreaId, setSelectedAreaId] = useState<string>(
    EMERGENCY_CITY_AREAS[0].id
  );
  const [isCityModalVisible, setIsCityModalVisible] = useState(false);

  const selectedArea: EmergencyCityArea = useMemo(
    () =>
      EMERGENCY_CITY_AREAS.find((a) => a.id === selectedAreaId) ??
      EMERGENCY_CITY_AREAS[0],
    [selectedAreaId]
  );

  const agencies = useMemo(
    () => getAgencyHotlinesForArea(selectedArea),
    [selectedArea]
  );

  const agencyRows = useMemo(
    () => [agencies.slice(0, 2), agencies.slice(2, 4)],
    [agencies]
  );

  const isFallbackArea = !selectedArea.hasLocalNumbers;
  const fallbackCityName =
    selectedArea.nearestCityName || EMERGENCY_CITY_AREAS[0].name;

  const launchDialer = async (label: string, rawNumber: string) => {
    const cleanDigits = rawNumber.replace(/[^+\d]/g, '');
    if (!cleanDigits) {
      showDialog({
        title: 'Invalid Phone Number',
        message: `No dialable number is configured for ${label}.`,
        tone: 'warning',
      });
      return;
    }

    const telUrl = `tel:${cleanDigits}`;
    try {
      const supported = await Linking.canOpenURL(telUrl);
      if (!supported) {
        showDialog({
          title: 'Phone Dialer Unavailable',
          message: `This device cannot place calls directly. Dial ${rawNumber} manually on your phone.`,
          tone: 'info',
          summaryRows: [
            { label: 'Service', value: label },
            { label: 'Hotline', value: rawNumber },
          ],
        });
        return;
      }
      await Linking.openURL(telUrl);
    } catch {
      showDialog({
        title: 'Unable to Open Dialer',
        message: `Please dial ${rawNumber} directly using your phone app.`,
        tone: 'warning',
      });
    }
  };

  const confirmAndDial = (
    serviceTitle: string,
    phoneNumber: string,
    isUrgentNational = false
  ) => {
    showDialog({
      title: isUrgentNational
        ? `Call National Emergency ${phoneNumber}?`
        : `Call ${serviceTitle}?`,
      message: isUrgentNational
        ? 'You are about to open your phone dialer to call the national emergency hotline.'
        : `You are about to open your phone dialer for ${serviceTitle}.`,
      tone: isUrgentNational ? 'danger' : 'info',
      icon: 'phone-call',
      summaryRows: [
        { label: 'Service', value: serviceTitle },
        { label: 'Area', value: selectedArea.name },
        { label: 'Number', value: phoneNumber },
      ],
      secondaryAction: {
        label: 'Cancel',
      },
      primaryAction: {
        label: 'Call Now',
        variant: isUrgentNational ? 'danger' : 'primary',
        onPress: () => {
          void launchDialer(serviceTitle, phoneNumber);
        },
      },
    });
  };

  const pageBg = palette.bg;
  const cardSurface = isDarkMode
    ? isNeutralDark
      ? palette.surface
      : '#1E293B'
    : '#FFFFFF';
  const cardBorder = isDarkMode
    ? isNeutralDark
      ? palette.border
      : '#334155'
    : '#E2E8F0';
  const titleColor = isDarkMode ? '#FFFFFF' : '#0F172A';
  const mutedColor = palette.textMuted;
  const accentColor = palette.accent;
  const accentSurface = palette.accentSurface;
  const accentBorder = isDarkMode
    ? isNeutralDark
      ? palette.accentBorder
      : '#1E3A8A'
    : palette.accentBorder;

  return (
    <View style={[styles.root, { backgroundColor: pageBg }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + 108 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. TOP URGENT RED NATIONAL EMERGENCY BANNER */}
        <TouchableOpacity
          style={styles.urgentBanner}
          onPress={() =>
            confirmAndDial(
              `National Emergency (${NATIONAL_EMERGENCY_NUMBER})`,
              NATIONAL_EMERGENCY_NUMBER,
              true
            )
          }
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={`Call national emergency hotline ${NATIONAL_EMERGENCY_NUMBER}`}
        >
          <View style={styles.urgentBannerLeft}>
            <View style={styles.urgentIconCircle}>
              <Siren size={25} color="#FFFFFF" />
            </View>
            <View style={styles.urgentTextCol}>
              <Text style={styles.urgentEyebrow}>NATIONAL EMERGENCY</Text>
              <Text style={styles.urgentTitle}>
                Call {NATIONAL_EMERGENCY_NUMBER}
              </Text>
              <Text style={styles.urgentSubtitle}>
                Any emergency, anywhere in the country
              </Text>
            </View>
          </View>

          <View style={styles.urgentDialPill}>
            <PhoneCall size={14} color="#DC2626" />
            <Text style={styles.urgentDialPillText}>Dial</Text>
          </View>
        </TouchableOpacity>

        {/* 2. CITY / LOCATION HEADER */}
        <View
          style={[
            styles.locationCard,
            { backgroundColor: cardSurface, borderColor: cardBorder },
          ]}
        >
          <View style={styles.locationLeft}>
            <View
              style={[
                styles.locationPinBadge,
                { backgroundColor: accentSurface, borderColor: accentBorder },
              ]}
            >
              <MapPin size={16} color={accentColor} />
            </View>
            <View style={styles.locationTextCol}>
              <Text style={[styles.locationEyebrow, { color: mutedColor }]}>
                ACTIVE SERVICE AREA
              </Text>
              <Text
                style={[styles.locationCityName, { color: titleColor }]}
                numberOfLines={1}
              >
                {selectedArea.name}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.changeBtn,
              { backgroundColor: accentSurface, borderColor: accentBorder },
            ]}
            onPress={() => setIsCityModalVisible(true)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Change active city or service area"
          >
            <Text style={[styles.changeBtnText, { color: accentColor }]}>
              Change
            </Text>
            <ChevronDown size={14} color={accentColor} />
          </TouchableOpacity>
        </View>

        {/* FALLBACK DISCLAIMER (SHOWN WHEN SELECTED AREA HAS NO LOCAL NUMBERS) */}
        {isFallbackArea ? (
          <View
            style={[
              styles.fallbackBanner,
              isDarkMode
                ? isNeutralDark
                  ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
                  : { backgroundColor: '#172554', borderColor: '#1E3A8A' }
                : { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
            ]}
          >
            <Info
              size={17}
              color={isDarkMode ? accentColor : '#B45309'}
              style={{ marginTop: 1 }}
            />
            <Text
              style={[
                styles.fallbackText,
                { color: isDarkMode ? palette.textSecondary : '#78350F' },
              ]}
            >
              No local directory numbers are listed for {selectedArea.name} yet. Nearest listed numbers ({fallbackCityName}) are shown below — call{' '}
              <Text style={{ fontWeight: '800' }}>{NATIONAL_EMERGENCY_NUMBER}</Text> in any immediate emergency.
            </Text>
          </View>
        ) : null}

        {/* 3. 2x2 AGENCY HOTLINE CARDS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: titleColor }]}>
            Local Response Hotlines
          </Text>
          <Text style={[styles.sectionHint, { color: mutedColor }]}>
            Tap to call
          </Text>
        </View>

        <View style={styles.gridContainer}>
          {agencyRows.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.gridRow}>
              {row.map((agency) => {
                const { bg: badgeBg, fg: badgeFg } = getAgencyBadgeColors(
                  agency.id,
                  themeMode
                );

                return (
                  <TouchableOpacity
                    key={agency.id}
                    style={[
                      styles.agencyCard,
                      { backgroundColor: cardSurface, borderColor: cardBorder },
                    ]}
                    onPress={() =>
                      confirmAndDial(
                        `${agency.title} (${agency.subtitle})`,
                        agency.number
                      )
                    }
                    activeOpacity={0.82}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${agency.title} at ${agency.number}`}
                  >
                    <View style={styles.agencyCardTopRow}>
                      <View
                        style={[
                          styles.agencyIconCircle,
                          { backgroundColor: badgeBg },
                        ]}
                      >
                        {renderAgencyIcon(agency.id, badgeFg)}
                      </View>

                      <View
                        style={[
                          styles.phoneBadge,
                          {
                            backgroundColor: accentSurface,
                            borderColor: accentBorder,
                          },
                        ]}
                      >
                        <PhoneCall size={13} color={accentColor} />
                      </View>
                    </View>

                    <View style={styles.agencyTextBlock}>
                      <Text
                        style={[styles.agencyTitle, { color: titleColor }]}
                        numberOfLines={1}
                      >
                        {agency.title}
                      </Text>
                      <Text
                        style={[styles.agencySubtitle, { color: mutedColor }]}
                        numberOfLines={1}
                      >
                        {agency.subtitle}
                      </Text>
                    </View>

                    <View style={styles.agencyBottomBlock}>
                      <Text
                        style={[styles.agencyNumber, { color: accentColor }]}
                        numberOfLines={1}
                      >
                        {agency.number}
                      </Text>
                      {isFallbackArea ? (
                        <Text
                          style={[
                            styles.nearestLabel,
                            { color: mutedColor },
                          ]}
                          numberOfLines={1}
                        >
                          Nearest listed: {fallbackCityName}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* CITY / AREA PICKER MODAL */}
      <Modal
        visible={isCityModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsCityModalVisible(false)}
      >
        <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsCityModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDarkMode
                  ? isNeutralDark
                    ? palette.surface
                    : '#0F172A'
                  : '#FFFFFF',
                borderColor: cardBorder,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: cardBorder },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: titleColor }]}>
                  Select Service Area
                </Text>
                <Text style={[styles.modalSub, { color: mutedColor }]}>
                  Choose a city to view local emergency numbers
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.modalCloseBtn,
                  {
                    backgroundColor: isDarkMode
                      ? isNeutralDark
                        ? palette.surfaceAlt
                        : '#1E293B'
                      : '#F1F5F9',
                  },
                ]}
                onPress={() => setIsCityModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close city selector"
              >
                <X size={16} color={mutedColor} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalList}
              showsVerticalScrollIndicator={false}
            >
              {EMERGENCY_CITY_AREAS.map((area) => {
                const isSelected = area.id === selectedArea.id;
                return (
                  <TouchableOpacity
                    key={area.id}
                    style={[
                      styles.areaOptionRow,
                      {
                        borderColor: isSelected ? accentBorder : cardBorder,
                        backgroundColor: isSelected
                          ? accentSurface
                          : isDarkMode
                            ? isNeutralDark
                              ? palette.surfaceAlt
                              : '#1E293B'
                            : '#F8FAFC',
                      },
                    ]}
                    onPress={() => {
                      setSelectedAreaId(area.id);
                      setIsCityModalVisible(false);
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={[
                          styles.areaOptionName,
                          { color: isSelected ? accentColor : titleColor },
                        ]}
                      >
                        {area.name}
                      </Text>
                      <Text style={[styles.areaOptionSub, { color: mutedColor }]}>
                        {area.hasLocalNumbers
                          ? area.subtitle
                          : `${area.subtitle} · Nearest listed: ${area.nearestCityName}`}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Check size={17} color={accentColor} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <AppDialog {...dialogProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 14,
  },
  urgentBanner: {
    backgroundColor: '#DC2626',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 4,
  },
  urgentBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  urgentIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentTextCol: {
    flex: 1,
    gap: 2,
  },
  urgentEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  urgentTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  urgentSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.92)',
  },
  urgentDialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  urgentDialPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  locationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  locationPinBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTextCol: {
    flex: 1,
    gap: 1,
  },
  locationEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  locationCityName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  changeBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  fallbackBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fallbackText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '600',
  },
  gridContainer: {
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  agencyCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    minHeight: 144,
    justifyContent: 'space-between',
    gap: 10,
  },
  agencyCardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  agencyIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agencyTextBlock: {
    gap: 2,
  },
  agencyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  agencySubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  agencyBottomBlock: {
    gap: 2,
  },
  agencyNumber: {
    fontSize: 13.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  nearestLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    maxHeight: '72%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalList: {
    padding: 14,
  },
  areaOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  areaOptionName: {
    fontSize: 14,
    fontWeight: '700',
  },
  areaOptionSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
});
