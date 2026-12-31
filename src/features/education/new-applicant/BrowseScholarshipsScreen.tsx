import { useLocalSearchParams, useRouter } from 'expo-router';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Modal, Platform, Pressable, RefreshControl, ScrollView, Text, TouchableOpacity, UIManager, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

import { safeGoBack } from '@/src/utils';
import { Calendar, Check, ChevronDown, ChevronRight, Search } from 'lucide-react-native';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { AuthService } from '@/src/services/auth-service';
import {
  CitizenVerificationService,
  CitizenVerificationStatusType,
} from '@/src/services/citizenVerificationService';
import {
  CitizenDashboardData,
  fetchCitizenDashboard,
} from '../dashboard/api/scholarshipDashboardApi';
import { useEducationTheme } from '../styles/common.styles';
import {
  fetchScholarshipCategories,
  fetchScholarshipPrograms,
  getScholarshipProgramDetails,
  ScholarshipCategory,
  ScholarshipProgram,
} from './api/ScholarshipProgramApi';
import { ScholarshipDetailsSheet } from './components/ScholarshipDetailsSheet';
import { styles } from './styles/BrowseScholarships.styles';

interface CategoryPill {
  id: string;
  label: string;
}

const BASE_CATEGORY_PILLS: CategoryPill[] = [
  { id: 'All', label: 'All Categories' },
  { id: 'Senior High', label: 'Senior High' },
  { id: 'Tertiary', label: 'Tertiary' },
  { id: 'Continuing Education / Vocational', label: 'Continuing Education / Vocational' },
  { id: 'Postgraduate', label: 'Postgraduate' },
];

export function BrowseScholarshipsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ period_id?: string; category_id?: string; [key: string]: any }>();
  const routePeriodId = params.period_id ? String(params.period_id).trim() : undefined;
  const {
    isDarkMode,
    isNeutralDark,
    palette,
    bg,
    card,
    primaryBtn,
    primaryBtnText,
    badge,
    badgeText,
  } = useEducationTheme();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();

  const [categories, setCategories] = useState<ScholarshipCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string | undefined>(undefined);
  const [programs, setPrograms] = useState<ScholarshipProgram[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [dropdownAnchor, setDropdownAnchor] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const periodTriggerRef = useRef<React.ComponentRef<typeof View>>(null);
  const [dropdownAnim] = useState(() => new Animated.Value(0));

  const [selectedSummaryProgram, setSelectedSummaryProgram] = useState<ScholarshipProgram | null>(null);
  const [detailProgram, setDetailProgram] = useState<ScholarshipProgram | null>(null);
  const [isLoadingSheetDetails, setIsLoadingSheetDetails] = useState(false);
  const [dashboardData, setDashboardData] = useState<CitizenDashboardData | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<CitizenVerificationStatusType | null>(null);
  const [isLoadingVerification, setIsLoadingVerification] = useState(false);
  const detailsCacheRef = useRef<Record<string, ScholarshipProgram>>({});
  const sheetRequestSeqRef = useRef(0);

  const openPeriodDropdown = () => {
    periodTriggerRef.current?.measureInWindow((x, y, width, height) => {
      setDropdownAnchor({ x, y, width, height });
      setIsPeriodModalOpen(true);
      dropdownAnim.setValue(0);
      Animated.timing(dropdownAnim, {
        toValue: 1,
        duration: 170,
        useNativeDriver: true,
      }).start();
    });
  };

  const closePeriodDropdown = (afterClose?: () => void) => {
    Animated.timing(dropdownAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setIsPeriodModalOpen(false);
      afterClose?.();
    });
  };

  const chevronRotate = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const dropdownTranslateY = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-6, 0],
  });

  const dropdownScale = dropdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.98, 1],
  });

  const loadData = React.useCallback(async () => {
    try {
      const [catList, progList] = await Promise.all([
        fetchScholarshipCategories(),
        fetchScholarshipPrograms(),
      ]);
      setCategories(catList);
      setPrograms(progList);
    } catch (err) {
      console.error('[BrowseScholarshipsScreen] fetch error:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [catList, progList] = await Promise.all([
          fetchScholarshipCategories(),
          fetchScholarshipPrograms(),
        ]);
        if (isMounted) {
          setCategories(catList);
          setPrograms(progList);
        }
      } catch (err) {
        console.error('[BrowseScholarshipsScreen] fetch error:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const routeDerivedPeriodKey = useMemo(() => {
    if (!routePeriodId || programs.length === 0) return undefined;
    for (const prog of programs) {
      const candidates = [
        ...(prog.application_period ? [prog.application_period] : []),
        ...(Array.isArray(prog.application_periods) ? prog.application_periods : []),
      ];
      const match = candidates.find((p) => String(p?.application_period_id || '') === routePeriodId);
      if (match) {
        const year = (match.academic_year || '').trim();
        const term = (match.term || '').trim();
        if (year || term) {
          return `${year.toLowerCase()}|${term.toLowerCase()}`;
        }
      }
    }
    return undefined;
  }, [routePeriodId, programs]);

  const activePeriodKey = selectedPeriodKey !== undefined ? selectedPeriodKey : routeDerivedPeriodKey;

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    void loadData();
  }, [loadData]);

  const handleSelectPeriod = (periodKey?: string) => {
    Haptics.selectionAsync();
    closePeriodDropdown(() => {
      if (!reducedMotion) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setSelectedPeriodKey(periodKey ?? '');
    });
  };

  const handleSelectCategory = (catId: string) => {
    Haptics.selectionAsync();
    if (!reducedMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setSelectedCategory(catId);
  };

  const openDetailsSheet = React.useCallback(
    async (program: ScholarshipProgram) => {
      Haptics.selectionAsync();
      const candidates = [
        ...(program.application_period ? [program.application_period] : []),
        ...(Array.isArray(program.application_periods) ? program.application_periods : []),
      ];
      const matchedPeriod = activePeriodKey
        ? candidates.find((p) => {
            const year = String(p?.academic_year || '').trim().toLowerCase();
            const term = String(p?.term || '').trim().toLowerCase();
            return `${year}|${term}` === activePeriodKey;
          })
        : undefined;
      const resolvedPeriodId = matchedPeriod?.application_period_id
        ? String(matchedPeriod.application_period_id)
        : undefined;
      const cacheKey = `${program.program_id}:${resolvedPeriodId || 'default'}`;

      const reqSeq = ++sheetRequestSeqRef.current;
      setSelectedSummaryProgram(
        matchedPeriod ? { ...program, application_period: matchedPeriod } : program
      );

      const cachedDetail = detailsCacheRef.current[cacheKey];
      setDetailProgram(cachedDetail || null);
      setIsLoadingSheetDetails(!cachedDetail);

      if (!cachedDetail) {
        getScholarshipProgramDetails(
          program.program_id,
          resolvedPeriodId ? { period_id: resolvedPeriodId } : undefined
        )
          .then((data) => {
            if (data) {
              detailsCacheRef.current[cacheKey] = data;
              if (sheetRequestSeqRef.current === reqSeq) {
                setDetailProgram(data);
              }
            }
          })
          .catch((err) => {
            console.warn('[BrowseScholarshipsScreen] detail fetch error:', err);
          })
          .finally(() => {
            if (sheetRequestSeqRef.current === reqSeq) {
              setIsLoadingSheetDetails(false);
            }
          });
      }

      if (dashboardData === null && !isLoadingDashboard) {
        setIsLoadingDashboard(true);
        setDashboardError(false);
        fetchCitizenDashboard()
          .then((dash) => setDashboardData(dash))
          .catch((err) => {
            console.warn('[BrowseScholarshipsScreen] dashboard fetch error:', err);
            setDashboardError(true);
          })
          .finally(() => setIsLoadingDashboard(false));
      }

      if (verificationStatus === null && !isLoadingVerification) {
        setIsLoadingVerification(true);
        const user = AuthService.getCurrentUser();
        CitizenVerificationService.getVerificationStatus(
          user?.citizen_user_id,
          user?.email
        )
          .then((res) => {
            setVerificationStatus(
              res?.verification_status || (res?.is_verified ? 'Approved' : 'Not_Submitted')
            );
          })
          .catch(() => setVerificationStatus('Not_Submitted'))
          .finally(() => setIsLoadingVerification(false));
      }
    },
    [activePeriodKey, dashboardData, isLoadingDashboard, verificationStatus, isLoadingVerification]
  );

  const availablePeriods = useMemo(() => {
    const periodMap = new Map<string, { key: string; label: string; status?: string }>();
    const addPeriod = (p: any) => {
      if (!p) return;
      const year = String(p.academic_year || '').trim();
      const term = String(p.term || '').trim();
      if (!year && !term) return;
      const key = `${year.toLowerCase()}|${term.toLowerCase()}`;
      if (!periodMap.has(key)) {
        const label = [year ? `AY ${year}` : '', term].filter(Boolean).join(' • ');
        periodMap.set(key, {
          key,
          label,
          status: p.status,
        });
      }
    };

    programs.forEach((prog) => {
      if (prog.application_period) {
        addPeriod(prog.application_period);
      }
      if (Array.isArray(prog.application_periods)) {
        prog.application_periods.forEach(addPeriod);
      }
    });
    return Array.from(periodMap.values());
  }, [programs]);

  const selectedPeriodLabel = useMemo(() => {
    if (!activePeriodKey) return 'All Active Periods';
    return availablePeriods.find((p) => p.key === activePeriodKey)?.label || 'All Active Periods';
  }, [activePeriodKey, availablePeriods]);

  const filterPills = useMemo<CategoryPill[]>(() => {
    const pills: CategoryPill[] = [...BASE_CATEGORY_PILLS];
    const existingIds = new Set(
      pills.map((p) => p.id.toLowerCase().replace(/[^a-z0-9]/g, ''))
    );

    categories.forEach((cat) => {
      const normalized = (cat.category_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normalized && !existingIds.has(normalized)) {
        existingIds.add(normalized);
        pills.push({
          id: cat.category_name,
          label: cat.category_name,
        });
      }
    });

    return pills;
  }, [categories]);

  const filteredPrograms = useMemo(() => {
    const periodFiltered = activePeriodKey
      ? programs.filter((program) => {
          const candidates = [
            ...(program.application_period ? [program.application_period] : []),
            ...(Array.isArray(program.application_periods) ? program.application_periods : []),
          ];
          return candidates.some((p) => {
            const year = String(p?.academic_year || '').trim().toLowerCase();
            const term = String(p?.term || '').trim().toLowerCase();
            return `${year}|${term}` === activePeriodKey;
          });
        })
      : programs;

    if (selectedCategory === 'All') {
      return periodFiltered;
    }
    const target = selectedCategory.toLowerCase();

    return periodFiltered.filter((program) => {
      const categoryName = (program.category_name || (program as any).category?.category_name || '').toLowerCase();
      const categoryCode = ((program as any).category?.category_code || '').toLowerCase();
      const eduLevel = ((program as any).education_level || (program as any).level || '').toLowerCase();
      const programName = (program.program_name || '').toLowerCase();

      if (target.includes('senior high')) {
        return (
          categoryName.includes('senior high') ||
          categoryCode.includes('senior_high') ||
          eduLevel.includes('senior high') ||
          programName.includes('senior high') ||
          programName.includes('shs')
        );
      }

      if (target.includes('tertiary')) {
        return (
          categoryName.includes('tertiary') ||
          categoryCode.includes('tertiary') ||
          eduLevel.includes('tertiary') ||
          programName.includes('tertiary') ||
          categoryName.includes('college')
        );
      }

      if (target.includes('vocational') || target.includes('continuing')) {
        return (
          categoryName.includes('vocational') ||
          categoryName.includes('continuing') ||
          categoryCode.includes('vocational') ||
          categoryCode.includes('cont_ed') ||
          programName.includes('vocational') ||
          programName.includes('continuing')
        );
      }

      if (target.includes('postgraduate') || target.includes('postgrad')) {
        return (
          categoryName.includes('postgraduate') ||
          categoryCode.includes('postgraduate') ||
          programName.includes('postgraduate')
        );
      }

      return (
        categoryName.includes(target) ||
        categoryCode.includes(target) ||
        eduLevel.includes(target) ||
        programName.includes(target)
      );
    });
  }, [programs, selectedCategory, activePeriodKey]);

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 12) + 108 },
      ]}
      showsVerticalScrollIndicator={true}
      keyboardShouldPersistTaps="handled"
      style={bg}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
        />
      }
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Education Hub"
        onPress={() => safeGoBack(router, '/education/new-applicant')}
      />

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, isDarkMode && { color: palette.text }]}>
          Browse Scholarships
        </Text>
        <Text style={[styles.headerSubtitle, isDarkMode && { color: palette.textMuted }]}>
          Find municipal scholarship opportunities applicable to your current education level.
        </Text>
      </View>

      {/* ACADEMIC PERIOD DROPDOWN SELECTOR */}
      {availablePeriods.length > 0 && (
        <View style={{ marginBottom: 14 }}>
          <Text
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: palette.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              marginBottom: 6,
              paddingHorizontal: 2,
            }}
          >
            Academic Period Scope
          </Text>
          <View ref={periodTriggerRef} collapsable={false}>
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#0B1120') : '#FFFFFF',
                borderWidth: 1,
                borderColor: isPeriodModalOpen
                  ? palette.accent
                  : isDarkMode
                    ? palette.border
                    : '#E2E8F0',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                gap: 10,
              }}
              onPress={() => {
                Haptics.selectionAsync();
                if (isPeriodModalOpen) {
                  closePeriodDropdown();
                  return;
                }
                openPeriodDropdown();
              }}
              activeOpacity={0.8}
            >
              <Calendar size={16} color={palette.accent} />
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  flex: 1,
                  fontSize: 13.5,
                  fontWeight: '700',
                  color: palette.text,
                }}
              >
                {selectedPeriodLabel}
              </Text>
              <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                <ChevronDown
                  size={16}
                  color={palette.textMuted}
                />
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* HORIZONTAL CATEGORY PILL FILTER */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterPillsScroll}
        contentContainerStyle={styles.filterPillsContainer}
      >
        {filterPills.map((pill, index) => {
          const isActive = selectedCategory === pill.id;
          const isLast = index === filterPills.length - 1;
          return (
            <TouchableOpacity
              key={pill.id}
              style={[
                styles.filterPill,
                isActive ? styles.filterPillActive : styles.filterPillInactive,
                isActive && isNeutralDark && { backgroundColor: palette.accentFill, borderColor: palette.accentFill },
                isDarkMode &&
                  !isActive &&
                  (isNeutralDark
                    ? { backgroundColor: palette.surface, borderColor: palette.border }
                    : styles.filterPillInactiveDark),
                isLast && styles.filterPillLast,
              ]}
              onPress={() => handleSelectCategory(pill.id)}
              activeOpacity={0.7}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.filterPillText,
                  isActive ? styles.filterPillTextActive : styles.filterPillTextInactive,
                  isActive && isNeutralDark && primaryBtnText,
                  isDarkMode &&
                    !isActive &&
                    (isNeutralDark ? { color: palette.textSecondary } : styles.filterPillTextInactiveDark),
                ]}
              >
                {pill.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* PROGRAM CARDS LIST */}
      {isLoading ? (
        <View style={styles.cardListContainer}>
          <Skeleton height={140} borderRadius={16} />
          <Skeleton height={140} borderRadius={16} />
        </View>
      ) : filteredPrograms.length === 0 ? (
        <View
          style={[
            styles.emptyContainer,
            isDarkMode &&
              (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
          ]}
        >
          <Search size={40} color={isDarkMode ? palette.textMuted : '#94A3B8'} />
          <Text style={[styles.emptyTitle, isDarkMode && { color: palette.text }]}>
            No Scholarships Found
          </Text>
          <Text style={[styles.emptyText, isDarkMode && { color: palette.textMuted }]}>
            {selectedCategory === 'All'
              ? 'There are currently no programs matching your filter criteria.'
              : 'No scholarship programs available for this category.'}
          </Text>
        </View>
      ) : (
        <View style={styles.cardListContainer}>
          {filteredPrograms.map((program) => {
            const period = program.application_period || (program.application_periods && program.application_periods[0]);
            const statusLabel = period?.status || (program.program_status === 'Active' ? 'Open' : 'Upcoming');
            const isOpen = statusLabel === 'Open';

            return (
              <View
                key={program.program_id}
                style={[
                  styles.card,
                  isDarkMode &&
                    (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.titleArea}>
                    <View
                      style={[
                        styles.categoryBadge,
                        isDarkMode &&
                          (isNeutralDark
                            ? badge
                            : {
                                backgroundColor: 'rgba(56, 189, 248, 0.14)',
                                borderWidth: 1,
                                borderColor: 'rgba(56, 189, 248, 0.28)',
                              }),
                      ]}
                    >
                      <Text style={[styles.categoryText, isDarkMode && badgeText]}>
                        {program.category_name || (program as any).category?.category_name || 'General'}
                      </Text>
                    </View>
                    <Text style={[styles.programTitle, isDarkMode && { color: palette.text }]}>
                      {program.program_name}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: isOpen ? '#DCFCE7' : '#F1F5F9' },
                      isDarkMode && {
                        backgroundColor: isOpen ? 'rgba(16, 185, 129, 0.15)' : '#232A36',
                        borderWidth: 1,
                        borderColor: isOpen ? 'rgba(16, 185, 129, 0.30)' : '#374151',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: isOpen ? '#15803D' : '#475569' },
                        isDarkMode && { color: isOpen ? '#34D399' : '#9CA3AF' },
                      ]}
                    >
                      {statusLabel}
                    </Text>
                  </View>
                </View>

                {period && (period.academic_year || period.term) ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Calendar size={12} color={palette.accent} />
                    <Text style={{ fontSize: 11, fontWeight: '600', color: palette.textMuted }}>
                      AY {period.academic_year || ''} • {period.term || ''}
                    </Text>
                  </View>
                ) : null}

                {program.description ? (
                  <Text
                    style={[styles.description, isDarkMode && { color: palette.textMuted }]}
                    numberOfLines={2}
                  >
                    {program.description}
                  </Text>
                ) : null}

                <PressableScale
                  style={[styles.actionButton, styles.applyButton, primaryBtn]}
                  onPress={() => void openDetailsSheet(program)}
                  accessibilityRole="button"
                  accessibilityLabel={`View program details for ${program.program_name}`}
                >
                  <Text style={[styles.actionText, primaryBtnText]}>View Program Details</Text>
                  <ChevronRight size={14} color={palette.accentText} />
                </PressableScale>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>

    <Modal
      visible={isPeriodModalOpen && dropdownAnchor !== null}
      transparent
      animationType="none"
      onRequestClose={() => closePeriodDropdown()}
    >
      <Pressable
        style={{ flex: 1 }}
        onPress={() => closePeriodDropdown()}
      >
        {dropdownAnchor ? (
          <Animated.View
            style={{
              position: 'absolute',
              top: dropdownAnchor.y + dropdownAnchor.height + 6,
              left: dropdownAnchor.x,
              width: dropdownAnchor.width,
              opacity: dropdownAnim,
              transform: [
                { translateY: dropdownTranslateY },
                { scale: dropdownScale },
              ],
            }}
          >
          <Pressable
            style={{
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : '#0B1120') : '#FFFFFF',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: isDarkMode ? palette.border : '#E2E8F0',
              paddingVertical: 6,
              paddingHorizontal: 6,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: isDarkMode ? 0.35 : 0.12,
              shadowRadius: 12,
              elevation: 8,
            }}
            onPress={() => {}}
          >
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 11,
                paddingHorizontal: 10,
                borderRadius: 8,
                backgroundColor: !activePeriodKey
                  ? isDarkMode
                    ? palette.accentSurface
                    : '#EFF6FF'
                  : 'transparent',
              }}
              onPress={() => handleSelectPeriod(undefined)}
              activeOpacity={0.75}
            >
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  flex: 1,
                  marginRight: 8,
                  fontSize: 13.5,
                  fontWeight: !activePeriodKey ? '700' : '500',
                  color: !activePeriodKey
                    ? palette.accent
                    : isDarkMode
                      ? palette.textSecondary
                      : '#1E293B',
                }}
              >
                All Active Periods
              </Text>
              {!activePeriodKey ? (
                <Check size={15} color={palette.accent} />
              ) : null}
            </TouchableOpacity>

            {availablePeriods.map((period) => {
              const isSelected = activePeriodKey === period.key;
              return (
                <TouchableOpacity
                  key={period.key}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 11,
                    paddingHorizontal: 10,
                    borderRadius: 8,
                    backgroundColor: isSelected
                      ? isDarkMode
                        ? palette.accentSurface
                        : '#EFF6FF'
                      : 'transparent',
                  }}
                  onPress={() => handleSelectPeriod(period.key)}
                  activeOpacity={0.75}
                >
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{
                      flex: 1,
                      marginRight: 8,
                      fontSize: 13.5,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected
                        ? palette.accent
                        : isDarkMode
                          ? palette.textSecondary
                          : '#1E293B',
                    }}
                  >
                    {period.label}
                  </Text>
                  {isSelected ? (
                    <Check size={15} color={palette.accent} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </Pressable>
          </Animated.View>
        ) : null}
      </Pressable>
    </Modal>

    <ScholarshipDetailsSheet
      visible={selectedSummaryProgram !== null}
      summaryProgram={selectedSummaryProgram}
      detailProgram={detailProgram}
      isLoadingDetails={isLoadingSheetDetails}
      dashboardData={dashboardData}
      isLoadingDashboard={isLoadingDashboard}
      dashboardError={dashboardError}
      verificationStatus={verificationStatus}
      isLoadingVerification={isLoadingVerification}
      isDarkMode={isDarkMode}
      onClose={() => setSelectedSummaryProgram(null)}
      onApplyPress={(program, periodId) => {
        setSelectedSummaryProgram(null);
        router.push({
          pathname: '/education/new-applicant/application' as any,
          params: {
            program_id: String(program.program_id),
            ...(periodId ? { period_id: periodId } : {}),
          },
        });
      }}
      onVerifyPress={() => {
        setSelectedSummaryProgram(null);
        router.push('/(auth)/verify-citizen' as any);
      }}
    />
    </SharedAxisZView>
  );
}
