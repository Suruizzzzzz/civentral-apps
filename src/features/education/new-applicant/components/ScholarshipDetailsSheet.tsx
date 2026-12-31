import { ArrowRight, Award, CircleCheck, FileText, ShieldCheck, X } from 'lucide-react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { CitizenVerificationStatusType } from '@/src/services/citizenVerificationService';
import { formatCurrency } from '@/src/utils';
import { formatDate } from '@/src/utils/formatters';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated as RNAnimated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CitizenDashboardData } from '../../dashboard/api/scholarshipDashboardApi';
import {
  sanitizeScholarshipProgramContent,
  ScholarshipProgram,
} from '../api/ScholarshipProgramApi';
import { styles } from '../styles/ScholarshipDetailsSheet.styles';
import { useEducationTheme } from '../../styles/common.styles';
import { computeApplyCTAState } from '../utils/scholarshipApplyCta';

type DetailTab = 'overview' | 'qualifications' | 'requirements';

export interface ScholarshipDetailsSheetProps {
  visible: boolean;
  summaryProgram: ScholarshipProgram | null;
  detailProgram: ScholarshipProgram | null;
  isLoadingDetails: boolean;
  dashboardData: CitizenDashboardData | null;
  isLoadingDashboard: boolean;
  dashboardError: boolean;
  verificationStatus: CitizenVerificationStatusType | null;
  isLoadingVerification: boolean;
  isDarkMode: boolean;
  onClose: () => void;
  onApplyPress: (program: ScholarshipProgram, periodId?: string) => void;
  onVerifyPress: () => void;
}

export function ScholarshipDetailsSheet({
  visible,
  summaryProgram,
  detailProgram,
  isLoadingDetails,
  dashboardData,
  isLoadingDashboard,
  dashboardError,
  verificationStatus,
  isLoadingVerification,
  isDarkMode: propDark,
  onClose,
  onApplyPress,
  onVerifyPress,
}: ScholarshipDetailsSheetProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText, badge, badgeText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const reducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [segmentBarWidth, setSegmentBarWidth] = useState(0);
  const indicatorX = useSharedValue(0);

  const tabIndex = activeTab === 'overview' ? 0 : activeTab === 'qualifications' ? 1 : 2;
  const tabSlotWidth = segmentBarWidth > 8 ? (segmentBarWidth - 8 - 8) / 3 : 0;

  useEffect(() => {
    if (visible) {
      setActiveTab('overview');
    }
  }, [visible, summaryProgram?.program_id]);

  useEffect(() => {
    if (tabSlotWidth <= 0) return;
    const targetX = tabIndex * (tabSlotWidth + 4);
    indicatorX.value = reducedMotion ? targetX : withTiming(targetX, { duration: 180 });
  }, [tabIndex, tabSlotWidth, reducedMotion, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const rawProgram = detailProgram || summaryProgram;
  const sanitizedProgram = rawProgram ? sanitizeScholarshipProgramContent(rawProgram) : null;
  const [cachedProgram, setCachedProgram] = useState<ScholarshipProgram | null>(sanitizedProgram);

  useEffect(() => {
    if (sanitizedProgram) {
      setCachedProgram(sanitizedProgram);
    }
  }, [sanitizedProgram]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: visible && Boolean(sanitizedProgram),
    onClose,
    enabled: !isWide,
  });

  const program = sanitizedProgram || cachedProgram;

  if (!isMounted || !program) {
    return null;
  }

  const period =
    program.application_period ||
    (Array.isArray(program.application_periods) ? program.application_periods[0] : undefined);
  const periodId = period?.application_period_id
    ? String(period.application_period_id)
    : undefined;

  const statusLabel = period?.status || (program.program_status === 'Active' ? 'Open' : 'Upcoming');
  const isOpen = statusLabel === 'Open';
  const categoryName =
    program.category_name || (program as any).category?.category_name || 'Scholarship';
  const educationLevel =
    (program as any).education_level || (program as any).level || categoryName;
  const rawScholarshipType =
    (program as any).scholarship_type ||
    (program as any).program_type ||
    (program as any).category?.category_type ||
    '';
  const typeHaystack = `${program.program_name || ''} ${categoryName} ${program.program_code || ''}`.toLowerCase();
  const derivedScholarshipType =
    rawScholarshipType && rawScholarshipType.toLowerCase() !== educationLevel.toLowerCase()
      ? rawScholarshipType
      : typeHaystack.includes('academic') || typeHaystack.includes('merit')
      ? 'Merit-Based'
      : typeHaystack.includes('economic') ||
        typeHaystack.includes('financial') ||
        typeHaystack.includes('indigent') ||
        typeHaystack.includes('assistance')
      ? 'Need-Based'
      : null;

  const benefitsList = Array.isArray(program.benefits) ? program.benefits : [];
  const totalBenefitAmount = benefitsList.reduce(
    (sum, item) => sum + (Number(item?.amount) || 0),
    0
  );
  const primaryBenefit = benefitsList[0];
  const singleBenefitSubtitle =
    benefitsList.length === 1
      ? [primaryBenefit?.benefit_name, primaryBenefit?.amount_basis].filter(Boolean).join(' • ')
      : '';

  const ctaState = computeApplyCTAState(
    program,
    dashboardData,
    isLoadingDetails && !detailProgram,
    isLoadingDashboard,
    dashboardError,
    verificationStatus,
    isLoadingVerification
  );

  const formatCompactDateRange = (openRaw?: string, closeRaw?: string): string => {
    if (!openRaw || !closeRaw) return '';
    const openFormatted = formatDate(openRaw, '');
    const closeFormatted = formatDate(closeRaw, '');
    if (!openFormatted || !closeFormatted) {
      return `${formatDate(openRaw, 'TBA')} – ${formatDate(closeRaw, 'TBA')}`;
    }
    const [openMonthDay, openYear] = openFormatted.split(', ');
    const [closeMonthDay, closeYear] = closeFormatted.split(', ');
    if (openYear && openYear === closeYear) {
      const [openMonth, openDay] = openMonthDay.split(' ');
      const [closeMonth, closeDay] = closeMonthDay.split(' ');
      if (openMonth === closeMonth && openDay && closeDay) {
        return `${openMonth} ${openDay}–${closeDay}, ${closeYear}`;
      }
      return `${openMonthDay} – ${closeMonthDay}, ${closeYear}`;
    }
    return `${openFormatted} – ${closeFormatted}`;
  };

  const periodDateLine = period
    ? formatCompactDateRange(period.opening_date, period.closing_date) ||
      [period.academic_year ? `AY ${period.academic_year}` : '', period.term || '']
        .filter(Boolean)
        .join(' • ')
    : 'No active period scheduled';
  const periodSubLine =
    period && period.opening_date && period.closing_date
      ? [period.academic_year ? `AY ${period.academic_year}` : '', period.term || '']
          .filter(Boolean)
          .join(' • ')
      : '';

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View
        style={[styles.overlay, isWide && styles.overlayWide]}
        accessibilityViewIsModal={true}
      >
        <RNAnimated.View
          style={[
            styles.backdrop,
            { opacity: backdropOpacity },
            isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
          ]}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => animateClose()}
            accessibilityRole="button"
            accessibilityLabel="Close scholarship details"
          />
        </RNAnimated.View>

        <RNAnimated.View
          style={[
            styles.sheetCard,
            isWide && styles.sheetCardWide,
            isDarkMode && (isNeutralDark ? card : styles.darkSheetCard),
            !isWide && { transform: [{ translateY }] },
          ]}
        >
          <View {...(!isWide ? panHandlers : {})}>
            {!isWide && (
              <View style={[styles.handleRow, { paddingTop: 12, paddingBottom: 8 }]}>
                <View style={[styles.handle, isDarkMode && (isNeutralDark ? { backgroundColor: '#3F3F46' } : styles.darkHandle)]} />
              </View>
            )}

            {/* Header */}
            <View style={[styles.headerContainer, isDarkMode && (isNeutralDark ? { borderBottomColor: palette.divider } : styles.darkBorderBottom)]}>
            <View style={styles.headerTopRow}>
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.categoryPill,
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
                  <Text
                    style={[
                      styles.categoryPillText,
                      isDarkMode && (isNeutralDark ? badgeText : { color: '#BFDBFE' }),
                    ]}
                  >
                    {categoryName}
                  </Text>
                </View>
                {program.program_code ? (
                  <View
                    style={[
                      styles.codePill,
                      isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#232A36' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.codePillText,
                        isDarkMode && { color: palette.textMuted },
                      ]}
                    >
                      {program.program_code}
                    </Text>
                  </View>
                ) : null}
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: isOpen ? '#DCFCE7' : '#F1F5F9' },
                    isDarkMode && {
                      backgroundColor: isOpen ? 'rgba(16, 185, 129, 0.15)' : isNeutralDark ? elevated.backgroundColor : '#232A36',
                      borderWidth: 1,
                      borderColor: isOpen ? 'rgba(16, 185, 129, 0.30)' : isNeutralDark ? palette.border : '#374151',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isOpen ? '#15803D' : '#475569' },
                      isDarkMode && { color: isOpen ? '#34D399' : palette.textMuted },
                    ]}
                  >
                    {statusLabel}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.closeButton, isDarkMode && (isNeutralDark ? elevated : styles.darkCloseButton)]}
                onPress={() => animateClose()}
                accessibilityRole="button"
                accessibilityLabel="Close details sheet"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X
                  size={15}
                  color={isDarkMode ? palette.textSecondary : '#475569'}
                />
              </TouchableOpacity>
            </View>

            <Text style={[styles.programTitle, isDarkMode && { color: palette.text }]}>
              {program.program_name}
            </Text>
          </View>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Benefit Callout Card */}
            <View style={[styles.benefitCard, isDarkMode && (isNeutralDark ? elevated : styles.darkBenefitCard)]}>
              <View style={styles.benefitHeaderRow}>
                <Award
                  size={16}
                  color={isDarkMode ? '#34D399' : '#059669'}
                />
                <Text
                  style={[
                    styles.benefitLabel,
                    isDarkMode && { color: '#CBD5E1' },
                  ]}
                >
                  Scholarship Benefits
                </Text>
              </View>

              {isLoadingDetails && benefitsList.length === 0 ? (
                <View style={{ gap: 8, marginTop: 4 }}>
                  <Skeleton width="48%" height={28} />
                  <Skeleton width="72%" height={14} />
                </View>
              ) : benefitsList.length > 0 ? (
                <>
                  <Text
                    style={[
                      styles.benefitHeroAmount,
                      isDarkMode && { color: '#34D399' },
                    ]}
                  >
                    {formatCurrency(totalBenefitAmount)}
                  </Text>
                  {singleBenefitSubtitle ? (
                    <Text
                      style={[
                        styles.benefitSubtitle,
                        isDarkMode && { color: '#94A3B8' },
                      ]}
                    >
                      {singleBenefitSubtitle}
                    </Text>
                  ) : null}
                  {benefitsList.length > 1 ? (
                    <View
                      style={[
                        styles.benefitBreakdownList,
                        isDarkMode && styles.darkBenefitBreakdownList,
                      ]}
                    >
                      {benefitsList.map((b, idx) => (
                        <View key={b.benefit_type_id || idx} style={styles.benefitItemRow}>
                          <Text
                            style={[
                              styles.benefitName,
                              isDarkMode && { color: '#CBD5E1' },
                            ]}
                          >
                            {b.benefit_name}
                            {b.amount_basis ? ` (${b.amount_basis})` : ''}
                          </Text>
                          <Text
                            style={[
                              styles.benefitAmount,
                              isDarkMode && { color: '#34D399' },
                            ]}
                          >
                            {formatCurrency(b.amount)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </>
              ) : (
                <Text
                  style={[
                    styles.benefitBasis,
                    isDarkMode && { color: '#94A3B8' },
                  ]}
                >
                  No specific financial benefit amounts configured.
                </Text>
              )}
            </View>

            {/* Segmented Tabs */}
            <View
              style={[
                styles.segmentedBar,
                isDarkMode && (isNeutralDark ? elevated : styles.darkSegmentedBar),
              ]}
              accessibilityRole="tablist"
              onLayout={(e) => setSegmentBarWidth(e.nativeEvent.layout.width)}
            >
              {tabSlotWidth > 0 ? (
                <Animated.View
                  style={[
                    styles.segmentIndicator,
                    isDarkMode &&
                      (isNeutralDark
                        ? { backgroundColor: palette.accentFill, shadowColor: '#000000' }
                        : styles.darkSegmentIndicator),
                    { width: tabSlotWidth },
                    indicatorStyle,
                  ]}
                />
              ) : null}
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'qualifications', label: 'Qualifications' },
                  { id: 'requirements', label: 'Requirements' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={styles.segmentTab}
                    onPress={() => setActiveTab(tab.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`${tab.label} tab`}
                  >
                    <Text
                      style={[
                        styles.segmentTabText,
                        isDarkMode && !isActive && { color: palette.textMuted },
                        isActive && {
                          color: isNeutralDark ? palette.accentText : '#FFFFFF',
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Tab Panels */}
            {activeTab === 'overview' && (
              <Animated.View
                key="overview"
                entering={reducedMotion ? undefined : FadeIn.duration(160)}
                style={styles.sectionPanel}
              >
                <Text
                  style={[
                    styles.descriptionText,
                    isDarkMode && { color: palette.textSecondary },
                  ]}
                >
                  {program.description || 'No program overview available.'}
                </Text>

                <View style={[styles.metaGrid, isDarkMode && (isNeutralDark ? elevated : styles.darkMetaGrid)]}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Education Level</Text>
                    <Text style={[styles.metaValue, isDarkMode && { color: '#F8FAFC' }]}>
                      {educationLevel}
                    </Text>
                  </View>
                  {derivedScholarshipType ? (
                    <View style={styles.metaRow}>
                      <Text style={styles.metaLabel}>Scholarship Type</Text>
                      <Text style={[styles.metaValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {derivedScholarshipType}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Application Period</Text>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <Text style={[styles.metaValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {periodDateLine}
                      </Text>
                      {periodSubLine ? (
                        <Text
                          style={[
                            styles.metaValueSub,
                            isDarkMode && { color: '#94A3B8' },
                          ]}
                        >
                          {periodSubLine}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {period?.maximum_slots ? (
                    <View style={styles.metaRow}>
                      <Text style={styles.metaLabel}>Available Slots</Text>
                      <Text style={[styles.metaValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {period.maximum_slots}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Animated.View>
            )}

            {activeTab === 'qualifications' && (
              <Animated.View
                key="qualifications"
                entering={reducedMotion ? undefined : FadeIn.duration(160)}
                style={styles.sectionPanel}
              >
                {isLoadingDetails &&
                (!program.eligibility_requirements ||
                  program.eligibility_requirements.length === 0) ? (
                  <View style={{ gap: 10 }}>
                    <Skeleton width="100%" height={48} />
                    <Skeleton width="100%" height={48} />
                  </View>
                ) : program.eligibility_requirements &&
                  program.eligibility_requirements.length > 0 ? (
                  program.eligibility_requirements.map((req, idx) => (
                    <View
                      key={req.eligibility_id || idx}
                      style={[
                        styles.listItemCard,
                        isDarkMode && (isNeutralDark ? elevated : styles.darkListItemCard),
                      ]}
                    >
                      <CircleCheck
                        size={16}
                        color="#10B981"
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.listItemTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          {req.criteria_name}
                        </Text>
                        {req.display_requirement || req.description ? (
                          <Text
                            style={[
                              styles.listItemSub,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            {req.display_requirement || req.description}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>
                    No specific eligibility criteria listed.
                  </Text>
                )}
              </Animated.View>
            )}

            {activeTab === 'requirements' && (
              <Animated.View
                key="requirements"
                entering={reducedMotion ? undefined : FadeIn.duration(160)}
                style={styles.sectionPanel}
              >
                {isLoadingDetails &&
                (!program.required_documents ||
                  program.required_documents.length === 0) ? (
                  <View style={{ gap: 10 }}>
                    <Skeleton width="100%" height={48} />
                    <Skeleton width="100%" height={48} />
                  </View>
                ) : program.required_documents &&
                  program.required_documents.length > 0 ? (
                  program.required_documents.map((doc, idx) => (
                    <View
                      key={doc.document_requirement_id || idx}
                      style={[
                        styles.listItemCard,
                        isDarkMode && (isNeutralDark ? elevated : styles.darkListItemCard),
                      ]}
                    >
                      <FileText
                        size={16}
                        color={palette.accent}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.listItemTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          {doc.document_name}
                          {doc.requirement_level ? ` (${doc.requirement_level})` : ''}
                        </Text>
                        {doc.instructions || doc.description ? (
                          <Text
                            style={[
                              styles.listItemSub,
                              isDarkMode && { color: '#94A3B8' },
                            ]}
                          >
                            {doc.instructions || doc.description}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>
                    No specific document requirements listed.
                  </Text>
                )}
              </Animated.View>
            )}
          </ScrollView>

          {/* Sticky Footer CTA */}
          <View
            style={[
              styles.footer,
              isDarkMode &&
                (isNeutralDark
                  ? { backgroundColor: card.backgroundColor, borderTopColor: palette.divider }
                  : styles.darkFooter),
              { paddingBottom: Math.max(insets.bottom + 12, 18) },
            ]}
          >
            {ctaState.canApply ? (
              <TouchableOpacity
                style={[
                  styles.primaryCtaBtn,
                  isDarkMode && primaryBtn,
                ]}
                onPress={() => onApplyPress(program, periodId)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Apply Now for ${program.program_name}`}
              >
                <Text style={[styles.primaryCtaText, isNeutralDark && primaryBtnText]}>{ctaState.buttonText}</Text>
                <ArrowRight size={16} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
              </TouchableOpacity>
            ) : ctaState.requiresVerification ? (
              <TouchableOpacity
                style={[
                  styles.primaryCtaBtn,
                  { backgroundColor: '#D97706' },
                  isDarkMode && { backgroundColor: '#B45309' },
                ]}
                onPress={onVerifyPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Verify Account to Apply"
              >
                <ShieldCheck size={16} color="#FFFFFF" />
                <Text style={styles.primaryCtaText}>{ctaState.buttonText}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.primaryCtaBtn,
                  styles.disabledCtaBtn,
                  isDarkMode && styles.darkDisabledCtaBtn,
                ]}
                disabled={true}
                accessibilityRole="button"
                accessibilityLabel={ctaState.buttonText}
                accessibilityState={{ disabled: true }}
              >
                {ctaState.isLoadingState ? (
                  <ActivityIndicator size="small" color="#64748B" />
                ) : (
                  <Text
                    style={[
                      styles.primaryCtaText,
                      { color: isDarkMode ? '#9CA3AF' : '#64748B' },
                    ]}
                  >
                    {ctaState.buttonText}
                  </Text>
                )}
              </TouchableOpacity>
            )}

            {ctaState.noticeText &&
            ctaState.buttonText !== 'Already an Active Scholar' ? (
              <Text
                style={[
                  styles.noticeText,
                  isDarkMode && { color: '#94A3B8' },
                ]}
              >
                {ctaState.noticeText}
              </Text>
            ) : null}
          </View>
        </RNAnimated.View>
      </View>
    </Modal>
  );
}
