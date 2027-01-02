import { X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/src/components/ui/Badge';
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { getStatusBadgeVariant } from '@/src/utils/statusTheme';
import { formatDate } from '@/utils/dateUtils';
import { RENEWAL_WITHDRAWABLE_STATUSES, type CitizenRenewalOverview } from '../api/renewalApi';
import { useEducationTheme } from '../../styles/common.styles';

export interface RenewalStatusBottomSheetProps {
  visible: boolean;
  overview: CitizenRenewalOverview | null;
  isDarkMode: boolean;
  onClose: () => void;
  onWithdrawPress?: () => void;
}

interface StatusBannerConfig {
  icon: AppIconName;
  color: string;
  bgLight: string;
  bgDark: string;
  borderLight: string;
  borderDark: string;
  title: string;
  description: string;
}

function getRenewalStatusBanner(
  status?: string | null,
  isNeutralDark = false
): StatusBannerConfig {
  switch (status) {
    case 'Completed':
      return {
        icon: 'circle-check',
        color: '#16A34A',
        bgLight: '#F0FDF4',
        bgDark: '#052E16',
        borderLight: '#BBF7D0',
        borderDark: '#166534',
        title: 'Renewal Completed',
        description: 'Your scholarship renewal has been completed.',
      };
    case 'Approved':
    case 'For Certificate':
    case 'Recommended for Continuation':
      return {
        icon: 'file-up',
        color: '#16A34A',
        bgLight: '#F0FDF4',
        bgDark: '#052E16',
        borderLight: '#BBF7D0',
        borderDark: '#166534',
        title: status === 'Approved' ? 'Renewal Approved' : 'Approved — For Certificate',
        description: 'Approved by the coordinator and awaiting certificate issuance.',
      };
    case 'Under Review':
    case 'For Evaluation':
      return {
        icon: 'clock',
        color: isNeutralDark ? '#FFFFFF' : '#1E3A8A',
        bgLight: '#EFF6FF',
        bgDark: isNeutralDark ? '#272A30' : '#172554',
        borderLight: '#BFDBFE',
        borderDark: isNeutralDark ? '#3F3F46' : '#1E3A8A',
        title: 'Under Review',
        description: 'Your application is being evaluated by the scholarship committee.',
      };
    case 'For Review':
    case 'Submitted':
    default:
      return {
        icon: 'badge-check',
        color: isNeutralDark ? '#FFFFFF' : '#1E3A8A',
        bgLight: '#EFF6FF',
        bgDark: isNeutralDark ? '#272A30' : '#172554',
        borderLight: '#BFDBFE',
        borderDark: isNeutralDark ? '#3F3F46' : '#1E3A8A',
        title: 'Application Submitted',
        description: 'Queued for coordinator verification.',
      };
  }
}

export function RenewalStatusBottomSheet({
  visible,
  overview,
  isDarkMode,
  onClose,
  onWithdrawPress,
}: RenewalStatusBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette, card, primaryBtn, primaryBtnText } = useEducationTheme();
  const [cachedOverview, setCachedOverview] = useState<CitizenRenewalOverview | null>(overview);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible,
    onClose,
  });

  useEffect(() => {
    if (overview) {
      setCachedOverview(overview);
    }
  }, [overview]);

  const displayOverview = overview || cachedOverview;
  const renewal = displayOverview?.renewal;
  if (!isMounted || !displayOverview || !renewal) return null;

  const programName = displayOverview.program?.program_name || 'Academic Scholarship';
  const categoryLabel = displayOverview.program?.category_name?.toUpperCase() || null;
  const rawStatus = renewal.renewal_status || 'Submitted';
  const statusLabel = rawStatus.toUpperCase();
  const canWithdraw = Boolean(
    onWithdrawPress && (RENEWAL_WITHDRAWABLE_STATUSES as readonly string[]).includes(rawStatus)
  );
  const banner = getRenewalStatusBanner(rawStatus, isNeutralDark);

  const renewalWindowText =
    displayOverview.renewal_period?.opening_date && displayOverview.renewal_period?.closing_date
      ? `${formatDate(displayOverview.renewal_period.opening_date)} – ${formatDate(displayOverview.renewal_period.closing_date)}`
      : '—';

  const submittedOnText = renewal.submitted_at ? formatDate(renewal.submitted_at) : '—';

  const summaryRows: Array<{ label: string; value: string; isCode?: boolean }> = [
    { label: 'Renewal Code', value: renewal.renewal_code || '—', isCode: true },
    { label: 'Renewal Status', value: rawStatus },
    { label: 'Submitted On', value: submittedOnText },
    { label: 'Renewal Window', value: renewalWindowText },
  ];

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => animateClose()}
    >
      <View style={sheetStyles.overlay} accessibilityViewIsModal={true}>
        <Animated.View
          style={[
            sheetStyles.backdrop,
            { opacity: backdropOpacity },
            isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
          ]}
        >
          <Pressable style={sheetStyles.backdropTap} onPress={() => animateClose()} />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.sheet,
            {
              paddingBottom: Math.max(insets.bottom + 20, 28),
              transform: [{ translateY }],
            },
            isDarkMode && card,
          ]}
        >
          {/* Drag Handle + Header */}
          <View {...panHandlers}>
            <View style={sheetStyles.handleRow}>
              <View
                style={[
                  sheetStyles.handleBar,
                  isDarkMode && { backgroundColor: isNeutralDark ? palette.border : '#475569' },
                ]}
              />
            </View>

            <View
              style={[
                sheetStyles.header,
                isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
              ]}
            >
              <View style={sheetStyles.headerMainRow}>
                <View style={sheetStyles.headerTextCol}>
                  <Text
                    style={[sheetStyles.title, isDarkMode && { color: palette.text }]}
                    numberOfLines={2}
                  >
                    {programName}
                  </Text>
                  <View style={sheetStyles.badgeRow}>
                    <Badge
                      label={statusLabel}
                      variant={getStatusBadgeVariant(rawStatus)}
                    />
                    {categoryLabel ? (
                      <Badge label={categoryLabel} variant="neutral" />
                    ) : null}
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    sheetStyles.closeIconBtn,
                    isDarkMode && { backgroundColor: palette.bg },
                  ]}
                  onPress={() => animateClose()}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss renewal status"
                >
                  <X
                    size={17}
                    color={isDarkMode ? palette.textSecondary : '#475569'}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Body */}
          <ScrollView
            style={sheetStyles.scroll}
            contentContainerStyle={sheetStyles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Concise Status Banner */}
            <View
              style={[
                sheetStyles.bannerCard,
                {
                  backgroundColor: isDarkMode ? banner.bgDark : banner.bgLight,
                  borderColor: isDarkMode ? banner.borderDark : banner.borderLight,
                },
              ]}
            >
              <AppIcon name={banner.icon} size={18} color={banner.color} />
              <Text style={[sheetStyles.bannerText, isDarkMode && { color: palette.textSecondary }]}>
                <Text style={[sheetStyles.bannerTitle, isDarkMode && { color: palette.text }]}>
                  {banner.title}
                </Text>
                {' — '}
                {banner.description}
              </Text>
            </View>

            {/* 4-Row Summary Card */}
            <View
              style={[
                sheetStyles.summaryCard,
                isDarkMode && {
                  backgroundColor: isNeutralDark ? palette.bg : '#0F172A',
                  borderColor: isNeutralDark ? palette.border : '#334155',
                },
              ]}
            >
              {summaryRows.map((row, index) => (
                <View
                  key={row.label}
                  style={[
                    sheetStyles.summaryRow,
                    index > 0 && sheetStyles.summaryRowBorder,
                    index > 0 && isDarkMode && { borderTopColor: palette.divider },
                  ]}
                >
                  <Text
                    style={[
                      sheetStyles.summaryLabel,
                      isDarkMode && { color: palette.textMuted },
                    ]}
                  >
                    {row.label}
                  </Text>
                  <Text
                    style={[
                      sheetStyles.summaryValue,
                      row.isCode && sheetStyles.summaryCodeValue,
                      isDarkMode && {
                        color: row.isCode
                          ? isNeutralDark
                            ? palette.accent
                            : '#93C5FD'
                          : palette.text,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Footer Action Buttons */}
          <View style={[sheetStyles.footer, canWithdraw && sheetStyles.footerRow]}>
            {canWithdraw && (
              <TouchableOpacity
                style={[
                  sheetStyles.withdrawButton,
                  isDarkMode && { backgroundColor: '#3B1D28', borderColor: '#991B1B' },
                ]}
                onPress={onWithdrawPress}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Withdraw Renewal"
              >
                <Text style={sheetStyles.withdrawButtonText}>Withdraw Renewal</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[sheetStyles.closeButton, primaryBtn, canWithdraw && { flex: 1 }]}
              onPress={() => animateClose()}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Close renewal status sheet"
            >
              <Text style={[sheetStyles.closeButtonText, primaryBtnText]}>Close</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: '82%',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextCol: {
    flex: 1,
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
    lineHeight: 23,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 14,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#334155',
  },
  bannerTitle: {
    fontWeight: '700',
    color: '#0F172A',
  },
  summaryCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  summaryRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  summaryLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  summaryValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  summaryCodeValue: {
    color: '#1E3A8A',
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  withdrawButton: {
    flex: 1,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F43F5E',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E11D48',
  },
  closeButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
