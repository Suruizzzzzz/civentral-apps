import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  getPuvDriverTicket,
  getPuvViolation,
  startTreasuryCheckout,
  TmmMobileAuthenticationError,
} from '@/src/services/tmm-mobile-api';
import { transportRepository } from './repository';
import type { DriverTicketDetail } from './types';
import { useAutoRefresh } from './use-auto-refresh';
import {
  FactRow,
  formatDate,
  formatMoney,
  formatRecordedValue,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

export function PaymentScreen({
  ticketId,
  operatorNumber,
  puvDriverService = false,
}: {
  ticketId: string;
  operatorNumber?: string;
  puvDriverService?: boolean;
}) {
  const router = useRouter();
  const { palette } = useTheme();
  const reqRef = useRef(0);
  const payLock = useRef(false);

  const [ticket, setTicket] = useState<DriverTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [startingPay, setStartingPay] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      const req = ++reqRef.current;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        const detail = puvDriverService
          ? await getPuvDriverTicket(ticketId)
          : operatorNumber !== undefined
            ? await getPuvViolation(operatorNumber, ticketId)
            : await transportRepository.getTicket(ticketId);
        if (req !== reqRef.current) return;
        setTicket(detail);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (req !== reqRef.current) return;
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : "Couldn't load Payment Order.",
          );
        }
      } finally {
        if (req === reqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [operatorNumber, puvDriverService, ticketId],
  );

  useAutoRefresh(() => load('background'), !startingPay && !authNeeded, true);

  const operatorService = operatorNumber !== undefined && !puvDriverService;
  const order = ticket?.paymentOrder;
  const isVerified = order?.status === 'verified';
  const awaitingCounter = Boolean(
    operatorService &&
      ticket &&
      ['unpaid', 'overdue', 'partially_paid'].includes(ticket.status) &&
      order &&
      ['issued', 'presented_to_treasury'].includes(order.status),
  );
  const canPay = Boolean(
    !operatorService &&
      ticket &&
      ticket.allowedActions.includes('pay') &&
      ['unpaid', 'overdue'].includes(ticket.status) &&
      order &&
      ['issued', 'presented_to_treasury'].includes(order.status),
  );

  const openTreasury = async () => {
    if (payLock.current || !canPay) return;
    payLock.current = true;
    setStartingPay(true);
    try {
      const checkout = await startTreasuryCheckout({
        ticket_id: ticketId,
        service: puvDriverService
          ? 'puv_driver'
          : operatorNumber !== undefined
            ? 'operator'
            : 'private_driver',
        operator_number: puvDriverService ? undefined : operatorNumber,
      });
      await Linking.openURL(checkout.checkoutUrl);
      showAppDialog({
        title: 'Treasury Checkout Opened',
        icon: 'info',
        tone: 'info',
        message: 'Refresh this Payment Order after completing Treasury checkout.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      showAppDialog({
        title: 'Checkout Unavailable',
        icon: 'triangle-alert',
        tone: 'danger',
        message:
          err instanceof Error
            ? err.message
            : 'Could not open Treasury checkout. Please try again later.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      payLock.current = false;
      setStartingPay(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport/violations' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="Payment Order"
        onBack={handleBack}
        rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('manual')}
              tintColor={palette.accent}
            />
          )
        }
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load('initial')} />
        ) : loading && !ticket ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !ticket ? (
          <InfoBanner
            title="Payment Order unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : !order || !ticket ? (
          <InfoBanner
            title="No Payment Order attached"
            message="No Order of Payment is currently attached to this ticket."
            tone="info"
          />
        ) : (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.eyebrow, { color: palette.textMuted }]}>
                  Order of Payment
                </Text>
                <StatusBadge status={order.status} />
              </View>
              <Text selectable style={[styles.orderNum, { color: palette.accent }]}>
                {formatRecordedValue(order.orderNumber)}
              </Text>
              <Text style={[styles.amount, { color: palette.text }]}>
                {formatMoney(order.assessedAmount)}
              </Text>
              <FactRow label="Payment Due" value={formatDate(ticket.dueAt)} />
              <FactRow
                label="Ticket Reference"
                value={formatRecordedValue(ticket.ticketNumber)}
              />
              <FactRow
                label="Violation"
                value={formatRecordedValue(ticket.violationName)}
              />
              {ticket.debtor ? (
                <FactRow
                  label="Recorded Debtor"
                  value={`${ticket.debtor.name}${ticket.debtor.number ? ` · ${ticket.debtor.number}` : ''}`}
                />
              ) : null}
            </SurfaceCard>

            {isVerified ? (
              <InfoBanner
                title="Payment Verified"
                message={`Receipt ${formatRecordedValue(order.officialReceiptNumber)} verified${
                  order.verifiedAt ? ` on ${formatDate(order.verifiedAt, true)}` : ''
                }. Keep your official City Treasury receipt for your records.`}
                tone="success"
              />
            ) : (
              <InfoBanner
                title={
                  ticket.status === 'contested'
                    ? 'Payment actions are paused'
                    : awaitingCounter
                      ? 'Awaiting Treasury confirmation'
                      : canPay
                        ? 'Continue through City Treasury'
                        : 'Review your Payment Order'
                }
                message={
                  ticket.status === 'contested'
                    ? 'Follow your contest updates before continuing with payment.'
                    : awaitingCounter
                      ? 'Pay at Civentral City Hall Treasury. Bring this ticket and Payment Order, and keep the official receipt issued by Treasury.'
                      : canPay
                        ? 'Civentral marks this ticket as paid only after City Treasury verifies the official receipt or e-OR.'
                        : 'Review the current payment status with Civentral City Treasury.'
                }
                tone="info"
              />
            )}

            {canPay ? (
              <TransportButton
                label={startingPay ? 'Opening Treasury Checkout...' : 'Continue to Payment'}
                onPress={() => void openTreasury()}
                loading={startingPay}
                disabled={refreshing || Boolean(error)}
              />
            ) : null}

            <TransportButton
              label={refreshing ? 'Checking Payment Status...' : 'Refresh Payment Status'}
              variant="secondary"
              onPress={() => void load('manual')}
              loading={refreshing}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrow: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  orderNum: { fontSize: 16, fontWeight: '700' },
  amount: { fontSize: 28, fontWeight: '800', marginVertical: 4 },
});
