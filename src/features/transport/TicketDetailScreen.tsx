import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getPuvDriverTicket,
  getPuvViolation,
  getTmmMobileMediaHeaders,
  resolveTmmMobileMediaUrl,
  TmmMobileAuthenticationError,
} from '@/src/services/tmm-mobile-api';
import { transportRepository } from './repository';
import type { DriverTicketDetail } from './types';
import { useAutoRefresh } from './use-auto-refresh';
import {
  DocumentPreviewRow,
  FactRow,
  formatDate,
  formatMoney,
  formatRecordedValue,
  InfoBanner,
  SectionTitle,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

export function TicketDetailScreen({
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

  const [ticket, setTicket] = useState<DriverTicketDetail | null>(null);
  const [mediaHeaders, setMediaHeaders] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const serviceQuery = puvDriverService
    ? '?service=puv_driver'
    : operatorNumber !== undefined
      ? `?operator=${encodeURIComponent(operatorNumber)}`
      : '';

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
        const headers = await getTmmMobileMediaHeaders().catch(() => null);
        if (req === reqRef.current) setMediaHeaders(headers);
      } catch (err) {
        if (req !== reqRef.current) return;
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
          setError('');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load ticket.');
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

  useAutoRefresh(() => load('background'), !authNeeded, true);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else if (puvDriverService) router.replace('/transport/puv-driver/tickets' as never);
    else if (operatorNumber) router.replace('/transport/puv/violations' as never);
    else router.replace('/transport/violations' as never);
  };

  const canPay = Boolean(
    ticket?.paymentOrder &&
      (ticket.allowedActions.includes('pay') || ticket.allowedActions.includes('view_payment')),
  );
  const canContest = Boolean(
    ticket &&
      (ticket.allowedActions.includes('contest') || ticket.allowedActions.includes('view_contest')),
  );

  const vehicleTypeLabel =
    typeof ticket?.vehicleType === 'string'
      ? formatRecordedValue(ticket.vehicleType)
      : formatRecordedValue(ticket?.vehicleType?.name || ticket?.vehicleType?.code);

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={ticket ? `Ticket ${ticket.ticketNumber}` : 'Ticket Details'}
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
            title="Ticket unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : ticket ? (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.ticketCode, { color: palette.accent }]}>
                  {ticket.ticketNumber}
                </Text>
                <StatusBadge status={ticket.status} />
              </View>
              <Text style={[styles.title, { color: palette.text }]}>
                {ticket.violationName}
              </Text>
              <Text style={[styles.amount, { color: palette.text }]}>
                {formatMoney(ticket.penaltyAmount)}
              </Text>
              <FactRow label="Plate Number" value={formatRecordedValue(ticket.plateNumber)} />
              <FactRow label="Vehicle Type" value={vehicleTypeLabel} />
              <FactRow label="Location" value={formatRecordedValue(ticket.location)} />
              <FactRow label="Occurred" value={formatDate(ticket.occurredAt, true)} />
              <FactRow label="Payment Due" value={formatDate(ticket.dueAt)} />
              <FactRow label="Legal Basis" value={formatRecordedValue(ticket.legalSource)} />
              {ticket.debtor ? (
                <FactRow
                  label="Recorded Debtor"
                  value={`${ticket.debtor.name}${ticket.debtor.number ? ` · ${ticket.debtor.number}` : ''}`}
                />
              ) : null}
            </SurfaceCard>

            {ticket.description ? (
              <SurfaceCard>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  Violation Description
                </Text>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  {ticket.description}
                </Text>
              </SurfaceCard>
            ) : null}

            <View style={styles.actions}>
              {canPay ? (
                <TransportButton
                  label="Open Payment Order"
                  onPress={() =>
                    router.push(
                      `/transport/payment/${encodeURIComponent(ticket.id)}${serviceQuery}` as never,
                    )
                  }
                />
              ) : null}
              {canContest ? (
                <TransportButton
                  label={ticket.contest ? 'View Contest & Hearing' : 'Contest This Ticket'}
                  variant="secondary"
                  onPress={() =>
                    router.push(
                      `/transport/contest/${encodeURIComponent(ticket.id)}${serviceQuery}` as never,
                    )
                  }
                />
              ) : null}
            </View>

            {ticket.evidence.length > 0 ? (
              <>
                <SectionTitle title={`Captured Evidence (${ticket.evidence.length})`} />
                <SurfaceCard>
                  {ticket.evidence.map((ev) =>
                    ev.mediaUrl ? (
                      <DocumentPreviewRow
                        key={ev.id}
                        label={ev.label}
                        doc={{
                          uri: resolveTmmMobileMediaUrl(ev.mediaUrl),
                          name: `${ev.label}.jpg`,
                          type: 'image/jpeg',
                          headers: mediaHeaders ?? undefined,
                        }}
                      />
                    ) : null,
                  )}
                </SurfaceCard>
              </>
            ) : null}

            {ticket.timeline.length > 0 ? (
              <>
                <SectionTitle title="Official Timeline" />
                <SurfaceCard>
                  {ticket.timeline.map((step) => (
                    <View
                      key={step.id}
                      style={[styles.timelineItem, { borderTopColor: palette.divider }]}
                    >
                      <Text style={[styles.stepTitle, { color: palette.text }]}>
                        {step.title}
                      </Text>
                      <Text style={[styles.stepDetail, { color: palette.textSecondary }]}>
                        {step.detail}
                      </Text>
                      <Text style={[styles.stepDate, { color: palette.textMuted }]}>
                        {formatDate(step.occurredAt, true)}
                      </Text>
                    </View>
                  ))}
                </SurfaceCard>
              </>
            ) : null}
          </>
        ) : null}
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
  ticketCode: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '700' },
  amount: { fontSize: 24, fontWeight: '800', marginVertical: 4 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 19 },
  actions: { gap: 8 },
  timelineItem: { borderTopWidth: 1, paddingTop: 10, gap: 3 },
  stepTitle: { fontSize: 13, fontWeight: '700' },
  stepDetail: { fontSize: 12, lineHeight: 17 },
  stepDate: { fontSize: 11 },
});
