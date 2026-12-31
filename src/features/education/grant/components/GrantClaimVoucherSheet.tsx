import { Check, Clipboard as ClipboardIcon, X } from 'lucide-react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { useEducationTheme } from '../../styles/common.styles';
import { formatCurrency, formatDateDisplay } from '@/src/utils';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated as RNAnimated,
  Clipboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface GrantClaimVoucherData {
  qrValue: string;
  claimRef?: string | null;
  releaseCode?: string | null;
  claimStatus?: string | null;
  isReleased?: boolean;
  amount?: number | null;
  venueName?: string | null;
  venueAddress?: string | null;
  releaseDate?: string | null;
  timeWindow?: string | null;
}

export interface GrantClaimVoucherSheetProps {
  visible: boolean;
  voucher: GrantClaimVoucherData | null;
  isLoading?: boolean;
  isDarkMode: boolean;
  onClose: () => void;
}

export function formatGrantTimeWindow(
  startTime?: string | null,
  endTime?: string | null
): string {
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

export function GrantClaimVoucherSheet({
  visible,
  voucher,
  isLoading = false,
  isDarkMode: propDark,
  onClose,
}: GrantClaimVoucherSheetProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const [isQrEnlarged, setIsQrEnlarged] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: visible && (Boolean(voucher) || isLoading),
    onClose,
    enabled: !isWide,
  });

  useEffect(() => {
    if (!visible) {
      setIsQrEnlarged(false);
      setCopiedRef(false);
    }
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [visible]);

  if (!isMounted || (!voucher && !isLoading)) {
    return null;
  }

  const showSkeleton = isLoading || !voucher;
  const qrSize = Math.min(width - 120, 210);
  const isReleased = Boolean(
    voucher?.isReleased || voucher?.claimStatus === 'Released'
  );
  const statusLabel = isReleased
    ? 'Claimed / Released'
    : voucher?.claimStatus || 'Ready for Claim';

  const handleCopyClaimRef = () => {
    if (!voucher?.claimRef) return;
    Clipboard.setString(voucher.claimRef);
    setCopiedRef(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedRef(false), 1800);
  };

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
            accessibilityLabel="Close claim voucher"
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
            <View style={[styles.header, isDarkMode && (isNeutralDark ? { borderBottomColor: palette.divider } : styles.darkBorderBottom)]}>
            {showSkeleton ? (
              <>
                <View style={styles.headerTopRow}>
                  <View style={styles.badgesRow}>
                    <Skeleton width={114} height={22} borderRadius={6} />
                    <Skeleton width={92} height={22} borderRadius={6} />
                  </View>
                  <Skeleton width={36} height={36} borderRadius={18} />
                </View>
                <Skeleton width={168} height={20} borderRadius={6} style={{ marginBottom: 6 }} />
                <Skeleton width="86%" height={14} borderRadius={6} />
              </>
            ) : (
              <>
                <View style={styles.headerTopRow}>
                  <View style={styles.badgesRow}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: isReleased ? '#DCFCE7' : '#FEF3C7' },
                        isDarkMode && {
                          backgroundColor: isReleased
                            ? 'rgba(16, 185, 129, 0.15)'
                            : 'rgba(245, 158, 11, 0.16)',
                          borderWidth: 1,
                          borderColor: isReleased
                            ? 'rgba(16, 185, 129, 0.30)'
                            : 'rgba(245, 158, 11, 0.32)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: isReleased ? '#15803D' : '#B45309' },
                          isDarkMode && {
                            color: isReleased ? '#34D399' : '#FBBF24',
                          },
                        ]}
                      >
                        {statusLabel}
                      </Text>
                    </View>

                    {voucher.releaseCode ? (
                      <View
                        style={[
                          styles.codeBadge,
                          isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#232A36' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.codeBadgeText,
                            isDarkMode && { color: palette.textMuted },
                          ]}
                        >
                          {voucher.releaseCode}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <TouchableOpacity
                    style={[styles.closeBtn, isDarkMode && (isNeutralDark ? elevated : styles.darkCloseBtn)]}
                    onPress={() => animateClose()}
                    accessibilityRole="button"
                    accessibilityLabel="Close claim voucher"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X
                      size={15}
                      color={isDarkMode ? palette.textSecondary : '#475569'}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.title, isDarkMode && { color: palette.text }]}>
                  Grant Claim Pass
                </Text>
                <Text style={[styles.subtitle, isDarkMode && { color: palette.textMuted }]}>
                  Present this QR code and valid ID at the disbursement counter
                </Text>
              </>
            )}
          </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollBody, { gap: 12, padding: 18, paddingBottom: 20 }]}
          >
            {showSkeleton ? (
              <>
                <View style={styles.qrFrame}>
                  <Skeleton width={qrSize} height={qrSize} borderRadius={12} />
                  <Skeleton width={108} height={12} borderRadius={6} style={{ marginTop: 10 }} />
                </View>

                <View style={[styles.refCard, isDarkMode && styles.darkInnerCard]}>
                  <Skeleton width={124} height={10} borderRadius={5} />
                  <Skeleton width={164} height={20} borderRadius={6} style={{ marginTop: 6 }} />
                </View>

                <View style={[styles.detailsCard, isDarkMode && styles.darkInnerCard]}>
                  {[92, 110, 128, 146].map((valWidth, idx) => (
                    <View key={idx} style={styles.detailRow}>
                      <Skeleton width={84} height={13} borderRadius={5} />
                      <Skeleton width={valWidth} height={13} borderRadius={5} />
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                {/* QR Container (always white for scanner readability, tap to enlarge) */}
                <TouchableOpacity
                  style={styles.qrFrame}
                  onPress={() => setIsQrEnlarged(true)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Tap QR code to enlarge"
                >
                  <QRCode
                    value={voucher.qrValue}
                    size={qrSize}
                    quietZone={8}
                  />
                  <Text style={styles.tapEnlargeText}>Tap QR to enlarge</Text>
                </TouchableOpacity>

                {/* Claim Reference Chip */}
                {voucher.claimRef ? (
                  <TouchableOpacity
                    style={[
                      styles.refCard,
                      isDarkMode && (isNeutralDark ? elevated : styles.darkInnerCard),
                    ]}
                    onPress={handleCopyClaimRef}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy claim reference code ${voucher.claimRef}`}
                  >
                    <Text
                      style={[
                        styles.refLabel,
                        isDarkMode && { color: palette.textMuted },
                      ]}
                    >
                      CLAIM REFERENCE CODE
                    </Text>
                    <View style={styles.refValueRow}>
                      <Text
                        selectable
                        style={[
                          styles.refValue,
                          isDarkMode && { color: palette.accent },
                        ]}
                      >
                        {voucher.claimRef}
                      </Text>
                      {copiedRef ? (
                        <Check
                          size={14}
                          color={
                            isDarkMode
                              ? '#4ADE80'
                              : '#15803D'
                          }
                        />
                      ) : (
                        <ClipboardIcon
                          size={14}
                          color={palette.accent}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                ) : null}

                {/* Details Card */}
                {(voucher.amount ||
                  voucher.releaseDate ||
                  voucher.timeWindow ||
                  voucher.venueName ||
                  voucher.venueAddress) && (
                  <View
                    style={[
                      styles.detailsCard,
                      isDarkMode && (isNeutralDark ? elevated : styles.darkInnerCard),
                    ]}
                  >
                    {voucher.amount ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Entitlement</Text>
                        <Text
                          style={[
                            styles.detailAmount,
                            isDarkMode && { color: '#34D399' },
                          ]}
                        >
                          {formatCurrency(voucher.amount)}
                        </Text>
                      </View>
                    ) : null}
                    {voucher.releaseDate ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Release Date</Text>
                        <Text
                          style={[
                            styles.detailValue,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          {formatDateDisplay(voucher.releaseDate)}
                        </Text>
                      </View>
                    ) : null}
                    {voucher.timeWindow ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Time Window</Text>
                        <Text
                          style={[
                            styles.detailValue,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          {voucher.timeWindow}
                        </Text>
                      </View>
                    ) : null}
                    {voucher.venueName ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Venue</Text>
                        <Text
                          style={[
                            styles.detailValue,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          {voucher.venueName}
                        </Text>
                      </View>
                    ) : null}
                    {voucher.venueAddress ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Address</Text>
                        <Text
                          style={[
                            styles.detailValue,
                            isDarkMode && { color: '#CBD5E1' },
                          ]}
                        >
                          {voucher.venueAddress}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                )}
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View
            style={[
              styles.footer,
              isDarkMode && (isNeutralDark ? { backgroundColor: palette.surface, borderTopColor: palette.divider } : styles.darkFooter),
              { paddingBottom: Math.max(insets.bottom + 12, 18) },
            ]}
          >
            {showSkeleton ? (
              <Skeleton width="100%" height={46} borderRadius={12} />
            ) : (
              <TouchableOpacity
                style={[styles.doneBtn, isNeutralDark && primaryBtn]}
                onPress={() => animateClose()}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Done"
              >
                <Text style={[styles.doneBtnText, isNeutralDark && primaryBtnText]}>Done</Text>
              </TouchableOpacity>
            )}
          </View>
        </RNAnimated.View>
      </View>

      {/* Enlarged Full-Screen QR Preview Modal */}
      {voucher ? (
        <Modal
          visible={isQrEnlarged}
          transparent
          animationType="fade"
          onRequestClose={() => setIsQrEnlarged(false)}
        >
          <Pressable
            style={[
              styles.enlargedOverlay,
              isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.86)' },
            ]}
            onPress={() => setIsQrEnlarged(false)}
            accessibilityRole="button"
            accessibilityLabel="Close enlarged QR code"
          >
            <View style={styles.enlargedCard}>
              <TouchableOpacity
                style={styles.enlargedCloseBtn}
                onPress={() => setIsQrEnlarged(false)}
                accessibilityRole="button"
                accessibilityLabel="Close enlarged QR code"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={15} color="#475569" />
              </TouchableOpacity>

              <QRCode
                value={voucher.qrValue}
                size={Math.min(width - 96, 260)}
                quietZone={12}
              />

              {voucher.claimRef || voucher.releaseCode ? (
                <Text selectable style={styles.enlargedRefText}>
                  {voucher.claimRef || voucher.releaseCode}
                </Text>
              ) : null}

              <Text style={styles.enlargedHintText}>Tap anywhere to close</Text>
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlayWide: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    width: '100%',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 16,
  },
  sheetCardWide: {
    borderRadius: 20,
    maxWidth: 480,
    maxHeight: '86%',
    shadowOffset: { width: 0, height: 10 },
  },
  darkSheetCard: {
    backgroundColor: '#111827',
    borderColor: '#1F2937',
    borderWidth: 1,
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  darkHandle: {
    backgroundColor: '#374151',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  darkBorderBottom: {
    borderBottomColor: '#1F2937',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  codeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCloseBtn: {
    backgroundColor: '#1F2937',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'center',
    gap: 12,
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  darkInnerCard: {
    backgroundColor: '#1A202C',
    borderColor: '#2A3241',
  },
  refLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#64748B',
  },
  refValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 3,
  },
  refValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E3A8A',
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1.4,
  },
  detailsCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  detailAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'right',
    flex: 1,
  },
  tapEnlargeText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 8,
  },
  enlargedOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.86)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  enlargedCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 20,
  },
  enlargedCloseBtn: {
    alignSelf: 'flex-end',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  enlargedRefText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E3A8A',
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1.4,
    marginTop: 14,
  },
  enlargedHintText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 6,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
  },
  darkFooter: {
    backgroundColor: '#111827',
    borderTopColor: '#1F2937',
  },
  doneBtn: {
    width: '100%',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
