import React, { useCallback, useState } from 'react';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Barcode,
  Calendar,
  CircleAlert,
  Clock,
  CreditCard,
  Layers,
  Lock,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  SquareCheck,
  Sun,
  Tag,
} from 'lucide-react-native';
import { Badge } from '@/src/components/ui/Badge';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useEducationTheme } from '../styles/common.styles';
import { sanitizeErrorMessage } from '@/src/utils/errorUtils';
import { formatCurrency, formatDateDisplay } from '@/src/utils';
import { elevatedCard, statusBadgePill } from '@/src/styles';
import { voucherStyles } from './styles/GrantClaimVoucher.styles';
import {
  CitizenGrantReleaseComponent,
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from './api/grantReleaseApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function formatTimeWindow(startTime?: string | null, endTime?: string | null): string {
  if (!startTime && !endTime) return 'Time TBA';
  const formatT = (t?: string | null) => {
    if (!t) return '';
    const parts = t.split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10);
      const m = parts[1];
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:${m} ${ampm}`;
    }
    return t;
  };

  const startFormatted = formatT(startTime);
  const endFormatted = formatT(endTime);
  if (startFormatted && endFormatted) return `${startFormatted} – ${endFormatted}`;
  return startFormatted || endFormatted || 'Designated Release Window';
}

export default function GrantClaimVoucherScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    release_code?: string;
    grant_release_id?: string;
    release_id?: string;
    recordId?: string;
    code?: string;
    id?: string;
    component_id?: string;
  }>();
  const { isDarkMode, isNeutralDark, palette, bg, card, elevated, primaryBtn, primaryBtnText, iconTile, badge, badgeText } =
    useEducationTheme();
  const { showDialog, dialogProps } = useAppDialog();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [releases, setReleases] = useState<CitizenGrantReleaseItem[]>([]);
  const [selectedReleaseCode, setSelectedReleaseCode] = useState<string | null>(
    params.release_code ||
      params.code ||
      (!params.grant_release_id && params.recordId ? params.recordId.replace(/^release-/, "") : null) ||
      null
  );
  const [selectedGrantReleaseId, setSelectedGrantReleaseId] = useState<number | null>(
    params.grant_release_id
      ? parseInt(params.grant_release_id, 10)
      : params.release_id
      ? parseInt(params.release_id, 10)
      : params.id && !isNaN(Number(params.id))
      ? parseInt(params.id, 10)
      : null
  );
  const [selectedComponentId, setSelectedComponentId] = useState<number | null>(
    params.component_id ? parseInt(params.component_id, 10) : null
  );

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/education/grant' as any);
    }
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchCitizenGrantReleases();
      setReleases(data);

      // Auto-select release and component if not already chosen
      if (data.length > 0) {
        let targetRel = data[0];
        const searchCode =
          selectedReleaseCode ||
          params.release_code ||
          params.code ||
          (!params.grant_release_id && params.recordId ? params.recordId.replace(/^release-/, "") : null);
        const searchId =
          selectedGrantReleaseId ??
          (params.grant_release_id
            ? parseInt(params.grant_release_id, 10)
            : params.release_id
            ? parseInt(params.release_id, 10)
            : params.id && !isNaN(Number(params.id))
            ? parseInt(params.id, 10)
            : null);

        if (searchCode || searchId !== null) {
          const found = data.find((r) => {
            if (
              searchCode &&
              (r.release_code === searchCode || r.release_code.toLowerCase() === searchCode.toLowerCase())
            ) {
              return true;
            }
            if (searchId !== null && r.grant_release_id === searchId) {
              return true;
            }
            if (searchCode && r.grant_release_id && String(r.grant_release_id) === searchCode) {
              return true;
            }
            return false;
          });
          if (found) targetRel = found;
        } else {
          // Prefer release with an active F2F claim
          const activeF2F = data.find((r) =>
            r.components.some((c) => c.release_method === 'Face-to-Face' && c.f2f_schedule)
          );
          if (activeF2F) targetRel = activeF2F;
        }
        setSelectedReleaseCode(targetRel.release_code);
        if (targetRel.grant_release_id !== undefined) {
          setSelectedGrantReleaseId(targetRel.grant_release_id);
        }

        // Find F2F component
        const f2fComponents = targetRel.components.filter(
          (c) => c.release_method === 'Face-to-Face' && c.f2f_schedule
        );

        if (f2fComponents.length > 0) {
          if (selectedComponentId && f2fComponents.some((c) => c.component_id === selectedComponentId)) {
            // keep current selection
          } else {
            setSelectedComponentId(f2fComponents[0].component_id);
          }
        } else if (targetRel.components.length > 0) {
          setSelectedComponentId(targetRel.components[0].component_id);
        }
      }
    } catch (err: any) {
      console.error('[GrantClaimVoucherScreen] Failed to load releases:', err);
      showDialog({
        title: 'Notice',
        message: sanitizeErrorMessage(err?.message, 'Unable to load grant release voucher.'),
        tone: 'warning',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    selectedReleaseCode,
    selectedGrantReleaseId,
    selectedComponentId,
    params.release_code,
    params.grant_release_id,
    params.release_id,
    params.recordId,
    params.code,
    params.id,
  ]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  // Resolve current active release and component
  const currentRelease =
    releases.find(
      (r) =>
        (selectedReleaseCode && r.release_code === selectedReleaseCode) ||
        (selectedGrantReleaseId !== null && r.grant_release_id === selectedGrantReleaseId)
    ) ||
    releases[0] ||
    null;
  const currentComponent: CitizenGrantReleaseComponent | null =
    currentRelease?.components.find((c) => c.component_id === selectedComponentId) ||
    currentRelease?.components.find((c) => c.release_method === 'Face-to-Face') ||
    currentRelease?.components[0] ||
    null;

  const f2fSchedule = currentComponent?.f2f_schedule || null;
  const claimStatus = f2fSchedule?.claim_status || 'Scheduled';
  const claimReference = f2fSchedule?.claim_reference || null;
  const qrPayload = f2fSchedule?.qr_claim_payload || claimReference;
  const isReleased = claimStatus === 'Released' || currentComponent?.component_status === 'Released';

  const renderBackButton = () => (
    <SeamlessBackHeader
      label="Back to Grant Overview"
      onPress={handleGoBack}
    />
  );

  if (loading) {
    return (
      <View style={[voucherStyles.container, isDarkMode && bg]}>
        <ScrollView
          contentContainerStyle={[
            voucherStyles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 124, 136) },
          ]}
        >
          {renderBackButton()}
          <View style={{ height: 12 }} />
          <Skeleton height={60} borderRadius={12} />
          <View style={{ height: 20 }} />
          <Skeleton height={420} borderRadius={24} />
          <View style={{ height: 20 }} />
          <Skeleton height={180} borderRadius={16} />
        </ScrollView>
      </View>
    );
  }

  // Fallback if no releases exist
  if (!currentRelease || !currentComponent) {
    return (
      <View style={[voucherStyles.container, isDarkMode && bg]}>
        <ScrollView
          contentContainerStyle={[
            voucherStyles.scrollContent,
            {
              justifyContent: 'center',
              paddingBottom: Math.max(insets.bottom + 124, 136),
            },
          ]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {renderBackButton()}
          <View style={[voucherStyles.emptyCard, isDarkMode && (isNeutralDark ? card : voucherStyles.emptyCardDark)]}>
            <View style={[voucherStyles.emptyIconCircle, isNeutralDark && iconTile]}>
              <QrCode size={48} color={palette.textMuted} />
            </View>
            <Text style={[voucherStyles.emptyTitle, isDarkMode && { color: palette.text }]}>
              No Active Disbursement Voucher
            </Text>
            <Text style={[voucherStyles.emptySub, isDarkMode && { color: palette.textMuted }]}>
              There are currently no scheduled in-person grant disbursements assigned to your account.
              Once the Secretariat generates a release schedule, your digital claim voucher and QR code will appear here.
            </Text>
            <TouchableOpacity
              style={[voucherStyles.refreshBtn, isNeutralDark && primaryBtn]}
              onPress={onRefresh}
              activeOpacity={0.8}
            >
              <RefreshCw size={16} color={isNeutralDark ? palette.accentText : '#FFFFFF'} style={{ marginRight: 6 }} />
              <Text style={[voucherStyles.refreshBtnText, isNeutralDark && primaryBtnText]}>Check for Updates</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // All F2F components across releases for selector
  const availableVouchers: { release: CitizenGrantReleaseItem; component: CitizenGrantReleaseComponent }[] = [];
  releases.forEach((r) => {
    r.components.forEach((c) => {
      if (c.release_method === 'Face-to-Face') {
        availableVouchers.push({ release: r, component: c });
      }
    });
  });

  return (
    <SharedAxisZView animateOnBack>
    <View style={[voucherStyles.container, isDarkMode && bg]}>
      <ScrollView
        contentContainerStyle={[
          voucherStyles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {renderBackButton()}

        {/* TOP HEADER TITLE */}
        <View style={voucherStyles.pageHeader}>
          <View style={[voucherStyles.pageHeaderIconWrapper, isNeutralDark && iconTile]}>
            <CreditCard size={20} color={palette.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[voucherStyles.pageTitle, isDarkMode && { color: palette.text }]}>
              Disbursement Claim Voucher
            </Text>
            <Text style={[voucherStyles.pageSubtitle, isDarkMode && { color: palette.textMuted }]}>
              Official digital intake pass for in-person grant payouts
            </Text>
          </View>
        </View>

        {/* MULTI-VOUCHER SWITCHER (if scholar has more than 1 F2F voucher) */}
        {availableVouchers.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={voucherStyles.switcherContainer}
          >
            {availableVouchers.map((item, idx) => {
              const isSelected =
                ((item.release.release_code && item.release.release_code === selectedReleaseCode) ||
                  (item.release.grant_release_id !== undefined && item.release.grant_release_id === selectedGrantReleaseId)) &&
                item.component.component_id === selectedComponentId;
              const pillKey = `${item.release.release_code || item.release.grant_release_id || idx}-${item.component.component_id}`;
              return (
                <TouchableOpacity
                  key={pillKey}
                  style={[
                    voucherStyles.switcherPill,
                    isSelected && voucherStyles.switcherPillActive,
                    isDarkMode && (isNeutralDark ? elevated : voucherStyles.switcherPillDark),
                    isSelected && isDarkMode && (isNeutralDark ? primaryBtn : voucherStyles.switcherPillActiveDark),
                  ]}
                  onPress={() => {
                    setSelectedReleaseCode(item.release.release_code);
                    setSelectedGrantReleaseId(item.release.grant_release_id ?? null);
                    setSelectedComponentId(item.component.component_id);
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      voucherStyles.switcherPillText,
                      isSelected && voucherStyles.switcherPillTextActive,
                      isDarkMode && {
                        color: isSelected
                          ? palette.accentText
                          : palette.textSecondary,
                      },
                    ]}
                  >
                    Voucher #{idx + 1}: {item.component.component_type} ({item.release.academic_term})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* MAIN VOUCHER CARD (BOARDING PASS / SECURITY VOUCHER FORMAT) */}
        <View
          style={[
            voucherStyles.voucherTicket,
            isDarkMode && (isNeutralDark ? card : voucherStyles.voucherTicketDark),
            isReleased && voucherStyles.voucherTicketReleased,
          ]}
        >
          {/* VOUCHER TOP HEADER */}
          <View style={[voucherStyles.ticketHeader, isNeutralDark && { borderBottomColor: palette.divider }]}>
            <View style={{ flex: 1 }}>
              <View style={voucherStyles.programBadgeRow}>
                <View style={[voucherStyles.programTag, isNeutralDark && badge]}>
                  <Text style={[voucherStyles.programTagText, isNeutralDark && badgeText]}>CITY SCHOLARSHIP FUND</Text>
                </View>
                <Badge
                  label={
                    isReleased
                      ? 'CLAIMED / DISBURSED'
                      : claimStatus === 'Ready for Claim'
                      ? 'READY FOR CLAIM'
                      : 'SCHEDULED'
                  }
                  variant={isReleased ? 'neutral' : claimStatus === 'Ready for Claim' ? 'success' : 'warning'}
                />
              </View>
              <Text style={[voucherStyles.programName, isDarkMode && { color: palette.text }]}>
                {currentRelease.program_name}
              </Text>
              <View style={voucherStyles.termRow}>
                <Text style={[voucherStyles.termText, isDarkMode && { color: palette.textMuted }]}>
                  {currentRelease.academic_year} • {currentRelease.academic_term}
                </Text>
                {currentRelease.release_code ? (
                  <View style={[statusBadgePill, voucherStyles.relCodeBadge, isDarkMode && (isNeutralDark ? badge : voucherStyles.relCodeBadgeDark)]}>
                    <Text style={[voucherStyles.relCodeBadgeText, isDarkMode && (isNeutralDark ? badgeText : voucherStyles.relCodeBadgeTextDark)]}>
                      {currentRelease.release_code}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          {/* DYNAMIC QR CODE DISPLAY */}
          <View style={voucherStyles.qrSection}>
            <View
              style={[
                elevatedCard,
                voucherStyles.qrCardWrapper,
                isDarkMode && voucherStyles.qrCardWrapperDark,
                isNeutralDark && { borderColor: palette.accentBorder },
                isReleased && { opacity: 0.65 },
              ]}
            >
              {qrPayload ? (
                <View style={voucherStyles.qrInner}>
                  <QRCode
                    value={qrPayload}
                    size={Math.min(SCREEN_WIDTH - 120, 230)}
                    backgroundColor="#FFFFFF"
                    color="#0F172A"
                    quietZone={14}
                  />
                  {/* Subtle Civentral Center Shield Stamp */}
                  <View style={voucherStyles.qrLogoCenter}>
                    <ShieldCheck size={18} color={isNeutralDark ? '#121316' : '#1E3A8A'} />
                  </View>
                </View>
              ) : (
                <View style={voucherStyles.qrMissingWrapper}>
                  <CircleAlert size={40} color="#F59E0B" />
                  <Text style={voucherStyles.qrMissingText}>Claim payload pending schedule initialization</Text>
                </View>
              )}

              {/* OVERLAY STAMP IF ALREADY DISBURSED */}
              {isReleased && (
                <View
                  style={[
                    voucherStyles.disbursedStamp,
                    isNeutralDark && { backgroundColor: 'rgba(18, 19, 22, 0.94)', borderColor: '#FFFFFF' },
                  ]}
                >
                  <Text style={[voucherStyles.disbursedStampText, isNeutralDark && { color: '#FFFFFF' }]}>PAID & DISBURSED</Text>
                  {f2fSchedule?.claimed_at && (
                    <Text style={voucherStyles.disbursedStampSub}>
                      {formatDateDisplay(f2fSchedule.claimed_at)}
                    </Text>
                  )}
                </View>
              )}
            </View>

            {/* SCREEN BRIGHTNESS HELPER TIP */}
            {!isReleased && (
              <View style={voucherStyles.brightnessHint}>
                <Sun size={13} color={isDarkMode ? palette.textMuted : '#64748B'} />
                <Text style={[voucherStyles.brightnessHintText, isDarkMode && { color: palette.textMuted }]}>
                  Set screen brightness to high for faster counter scanning
                </Text>
              </View>
            )}

            {/* CLAIM REFERENCE MONOSPACE CHIP */}
            {claimReference && (
              <View
                style={[
                  voucherStyles.claimRefChip,
                  isDarkMode && (isNeutralDark ? elevated : voucherStyles.claimRefChipDark),
                ]}
              >
                <View style={[voucherStyles.claimRefIconBadge, isNeutralDark && iconTile]}>
                  <Barcode size={16} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[voucherStyles.claimRefLabel, isDarkMode && { color: palette.textMuted }]}>
                    CLAIM REFERENCE CODE
                  </Text>
                  <Text
                    style={[voucherStyles.claimRefCode, isDarkMode && { color: palette.accent }]}
                    selectable={true}
                  >
                    {claimReference}
                  </Text>
                </View>
                <View style={[voucherStyles.copyHintPill, isNeutralDark && primaryBtn]}>
                  <Text style={[voucherStyles.copyHintText, isNeutralDark && primaryBtnText]}>PRESENT CODE</Text>
                </View>
              </View>
            )}
          </View>

          {/* PERFORATED / DASHED TICKET DIVIDER */}
          <View style={voucherStyles.perforationRow}>
            <View style={[voucherStyles.notchLeft, isDarkMode && (isNeutralDark ? bg : voucherStyles.notchDark)]} />
            <View style={[voucherStyles.dashedLine, isDarkMode && (isNeutralDark ? { borderColor: palette.border } : voucherStyles.dashedLineDark)]} />
            <View style={[voucherStyles.notchRight, isDarkMode && (isNeutralDark ? bg : voucherStyles.notchDark)]} />
          </View>

          {/* FINANCIAL ENTITLEMENT AMOUNT */}
          <View style={[voucherStyles.amountSection, isNeutralDark && { backgroundColor: palette.surfaceElevated }]}>
            <Text style={[voucherStyles.amountLabel, isDarkMode && { color: palette.textMuted }]}>
              AUTHORIZED DISBURSEMENT PAYOUT
            </Text>
            <Text style={voucherStyles.amountValue}>
              {formatCurrency(currentComponent.amount)}
            </Text>
            <Text style={[voucherStyles.amountSub, isDarkMode && { color: palette.textSecondary }]}>
              {currentComponent.component_type} Entitlement • Full Cash Release
            </Text>
          </View>

          {/* SCHEDULE & VENUE DETAILS */}
          <View
            style={[
              voucherStyles.detailsSection,
              isDarkMode &&
                (isNeutralDark
                  ? { backgroundColor: palette.surfaceElevated, borderTopColor: palette.divider }
                  : voucherStyles.detailsSectionDark),
            ]}
          >
            <View style={[voucherStyles.detailRow, isNeutralDark && { borderBottomColor: palette.divider }]}>
              <View style={[voucherStyles.detailIconBox, isNeutralDark && iconTile]}>
                <Calendar size={18} color={palette.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[voucherStyles.detailLabel, isDarkMode && { color: palette.textMuted }]}>
                  RELEASE DATE
                </Text>
                <Text style={[voucherStyles.detailValue, isDarkMode && { color: palette.text }]}>
                  {formatDateDisplay(f2fSchedule?.release_date)}
                </Text>
              </View>
            </View>

            <View style={[voucherStyles.detailRow, isNeutralDark && { borderBottomColor: palette.divider }]}>
              <View style={[voucherStyles.detailIconBox, isNeutralDark && iconTile]}>
                <Clock size={18} color={palette.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[voucherStyles.detailLabel, isDarkMode && { color: palette.textMuted }]}>
                  DESIGNATED TIME WINDOW
                </Text>
                <Text style={[voucherStyles.detailValue, isDarkMode && { color: palette.text }]}>
                  {formatTimeWindow(f2fSchedule?.start_time, f2fSchedule?.end_time)}
                </Text>
              </View>
            </View>

            <View style={[voucherStyles.detailRow, isNeutralDark && { borderBottomColor: palette.divider }]}>
              <View style={[voucherStyles.detailIconBox, isNeutralDark && iconTile]}>
                <MapPin size={18} color={palette.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[voucherStyles.detailLabel, isDarkMode && { color: palette.textMuted }]}>
                  DISBURSEMENT VENUE
                </Text>
                <Text style={[voucherStyles.detailValue, isDarkMode && { color: palette.text }]}>
                  {f2fSchedule?.venue_name || 'City Hall Main Auditorium / Secretariat'}
                </Text>
                {f2fSchedule?.complete_address && (
                  <Text style={[voucherStyles.detailSubAddress, isDarkMode && { color: palette.textMuted }]}>
                    {f2fSchedule.complete_address}
                  </Text>
                )}
              </View>
            </View>

            {f2fSchedule?.schedule_code && (
              <View style={[voucherStyles.detailRow, isNeutralDark && { borderBottomColor: palette.divider }, !currentRelease?.release_code && { borderBottomWidth: 0 }]}>
                <View style={[voucherStyles.detailIconBox, isNeutralDark && iconTile]}>
                  <Layers size={18} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[voucherStyles.detailLabel, isDarkMode && { color: palette.textMuted }]}>
                    DISBURSEMENT BATCH
                  </Text>
                  <Text style={[voucherStyles.detailValue, isDarkMode && { color: palette.text }]}>
                    {f2fSchedule.schedule_code}
                  </Text>
                </View>
              </View>
            )}

            {currentRelease?.release_code ? (
              <View style={[voucherStyles.detailRow, { borderBottomWidth: 0 }]}>
                <View style={[voucherStyles.detailIconBox, isNeutralDark && iconTile]}>
                  <Tag size={18} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[voucherStyles.detailLabel, isDarkMode && { color: palette.textMuted }]}>
                    RELEASE IDENTIFIER
                  </Text>
                  <Text style={[voucherStyles.detailValue, isDarkMode && { color: palette.text }]}>
                    {currentRelease.release_code}
                    {currentRelease.grant_release_id ? ` (ID: #${currentRelease.grant_release_id})` : ''}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>

        {/* INSTRUCTIONS & PHYSICAL ID CHECKLIST */}
        <View
          style={[
            voucherStyles.checklistCard,
            isDarkMode && (isNeutralDark ? card : voucherStyles.checklistCardDark),
          ]}
        >
          <View style={[voucherStyles.checklistHeader, isNeutralDark && { borderBottomColor: palette.divider }]}>
            <SquareCheck size={18} color="#10B981" />
            <Text style={[voucherStyles.checklistTitle, isDarkMode && { color: palette.text }]}>
              Counter Claiming Checklist & Requirements
            </Text>
          </View>

          <View style={voucherStyles.checklistItem}>
            <View style={voucherStyles.checkNumberCircle}>
              <Text style={voucherStyles.checkNumberText}>1</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[voucherStyles.checkItemTitle, isDarkMode && { color: palette.text }]}>
                Present Official Photo Identification
              </Text>
              <Text style={[voucherStyles.checkItemDesc, isDarkMode && { color: palette.textMuted }]}>
                Bring your original, validated Student ID or a valid Government-issued ID (e.g. National ID, Passport, Driver&apos;s License) for visual verification.
              </Text>
            </View>
          </View>

          <View style={voucherStyles.checklistItem}>
            <View style={voucherStyles.checkNumberCircle}>
              <Text style={voucherStyles.checkNumberText}>2</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[voucherStyles.checkItemTitle, isDarkMode && { color: palette.text }]}>
                Counter QR Camera Scan
              </Text>
              <Text style={[voucherStyles.checkItemDesc, isDarkMode && { color: palette.textMuted }]}>
                Show this QR voucher screen to the teller. The teller camera will verify your digital token and load your scholar dossier.
              </Text>
            </View>
          </View>

          <View style={voucherStyles.checklistItem}>
            <View style={voucherStyles.checkNumberCircle}>
              <Text style={voucherStyles.checkNumberText}>3</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[voucherStyles.checkItemTitle, isDarkMode && { color: palette.text }]}>
                Sign Payroll & Verify Cash Payout
              </Text>
              <Text style={[voucherStyles.checkItemDesc, isDarkMode && { color: palette.textMuted }]}>
                Count your cash assistance immediately at the disbursement window and sign the printed payroll release sheet.
              </Text>
            </View>
          </View>
        </View>

        {/* SECURITY & TOKEN VERIFICATION FOOTER */}
        <View style={voucherStyles.securityFooter}>
          <Lock size={14} color="#94A3B8" />
          <Text style={voucherStyles.securityFooterText}>
            Secured by Civentral Cryptographic Engine • HMAC-SHA256 Signed
          </Text>
        </View>
      </ScrollView>
    <AppDialog {...dialogProps} />
    </View>
    </SharedAxisZView>
  );
}


export { GrantClaimVoucherScreen };
