import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getPuvDriverTickets,
  getPuvViolations,
  TmmMobileAuthenticationError,
  type PuvViolationList,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  FactRow,
  formatDate,
  formatMoney,
  InfoBanner,
  SectionTitle,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

export function PuvViolationsScreen({
  driverService = false,
}: {
  driverService?: boolean;
}) {
  const { operator = '' } = useLocalSearchParams<{ operator?: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [data, setData] = useState<PuvViolationList | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const pageRef = useRef(1);
  const busyRef = useRef(false);

  const load = useCallback(
    async (refresh = false, silent = false, reqPage = pageRef.current) => {
      if (busyRef.current) return;
      busyRef.current = true;
      if (refresh) setRefreshing(true);
      else if (!silent) setLoading(true);

      try {
        const res = driverService
          ? await getPuvDriverTickets(reqPage)
          : await getPuvViolations(operator, reqPage);
        pageRef.current = res.pagination.page;
        setData(res);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load PUV violations.',
          );
        }
      } finally {
        busyRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [driverService, operator],
  );

  useAutoRefresh(() => load(false, true), !authNeeded, true);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else if (driverService) router.replace('/transport/puv-driver' as never);
    else router.replace(`/transport/puv?operator=${encodeURIComponent(operator)}` as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title={driverService ? 'PUV Driver Tickets' : 'Operator Violations'}
        onBack={handleBack}
        rightAction={{ onPress: () => void load(true), busy: refreshing }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          Platform.OS === 'web' ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={palette.accent}
            />
          )
        }
      >
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load(false)} />
        ) : loading && !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !data ? (
          <InfoBanner
            title="Violations unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load(false)}
          />
        ) : data ? (
          <>
            <SurfaceCard>
              <FactRow label="Total Violations" value={String(data.summary.total)} />
              <FactRow
                label="Outstanding"
                value={String(data.summary.outstanding)}
              />
              <FactRow
                label="Assessed Penalties"
                value={formatMoney(data.summary.assessedAmount)}
              />
            </SurfaceCard>

            <SectionTitle title={driverService ? 'Your Tickets' : 'Operator Tickets'} />
            {data.items.length === 0 ? (
              <SurfaceCard>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  No violations on record.
                </Text>
              </SurfaceCard>
            ) : (
              data.items.map((ticket) => (
                <TouchableOpacity
                  key={ticket.id}
                  onPress={() =>
                    router.push(
                      (driverService
                        ? `/transport/puv-driver/tickets/${encodeURIComponent(ticket.id)}`
                        : `/transport/puv/violations/${encodeURIComponent(
                            ticket.id,
                          )}?operator=${encodeURIComponent(operator)}`) as never,
                    )
                  }
                  activeOpacity={0.85}
                >
                  <SurfaceCard>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.code, { color: palette.accent }]}>
                        {ticket.ticketNumber}
                      </Text>
                      <StatusBadge status={ticket.status} />
                    </View>
                    <Text style={[styles.title, { color: palette.text }]}>
                      {ticket.violationName}
                    </Text>
                    <Text style={[styles.body, { color: palette.textMuted }]}>
                      Plate {ticket.plateNumber} · {formatDate(ticket.occurredAt, true)}
                    </Text>
                    <Text style={[styles.amount, { color: palette.text }]}>
                      {formatMoney(ticket.penaltyAmount)}
                    </Text>
                  </SurfaceCard>
                </TouchableOpacity>
              ))
            )}

            {data.pagination.totalPages > 1 ? (
              <View style={styles.pagerRow}>
                <View style={{ flex: 1 }}>
                  <TransportButton
                    label="Previous"
                    variant="secondary"
                    disabled={data.pagination.page <= 1}
                    onPress={() => void load(false, false, data.pagination.page - 1)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <TransportButton
                    label="Next"
                    variant="secondary"
                    disabled={data.pagination.page >= data.pagination.totalPages}
                    onPress={() => void load(false, false, data.pagination.page + 1)}
                  />
                </View>
              </View>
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
  code: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  amount: { fontSize: 15, fontWeight: '800' },
  pagerRow: { flexDirection: 'row', gap: 10 },
});
