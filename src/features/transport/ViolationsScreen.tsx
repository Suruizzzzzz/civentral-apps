import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { TransportAuthenticationError, transportRepository } from './repository';
import type { DriverTicketSummary, TicketStatus } from './types';
import { TicketCard } from './TicketCard';
import { useAutoRefresh } from './use-auto-refresh';
import {
  InfoBanner,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportTopBar,
} from './transportUi';

type Filter = 'all' | 'active' | 'overdue' | 'payment' | 'contested' | 'paid';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Needs Action' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'payment', label: 'Payment' },
  { id: 'contested', label: 'Contested' },
  { id: 'paid', label: 'Paid' },
];

function normalizeFilter(val?: string): Filter {
  return FILTERS.some((f) => f.id === val) ? (val as Filter) : 'all';
}

export function ViolationsScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const { filter: routeFilter } = useLocalSearchParams<{ filter?: string }>();

  const [filter, setFilter] = useState<Filter>(() => normalizeFilter(routeFilter));
  const [prevRouteFilter, setPrevRouteFilter] = useState(routeFilter);
  if (routeFilter !== prevRouteFilter) {
    setPrevRouteFilter(routeFilter);
    setFilter(normalizeFilter(routeFilter));
  }

  const [tickets, setTickets] = useState<DriverTicketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const reqRef = useRef(0);

  const load = useCallback(async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
    const req = ++reqRef.current;
    if (mode === 'initial') setLoading(true);
    else if (mode === 'manual') setRefreshing(true);
    try {
      const list = await transportRepository.getTickets();
      if (req !== reqRef.current) return;
      setTickets(list);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (req !== reqRef.current) return;
      if (err instanceof TransportAuthenticationError) {
        setAuthNeeded(true);
        setError('');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load tickets.');
      }
    } finally {
      if (req === reqRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useAutoRefresh(() => load('background'), !authNeeded, true);

  const visibleTickets = useMemo(() => {
    if (filter === 'all') return tickets;
    if (filter === 'payment') {
      return tickets.filter((t) =>
        (['unpaid', 'partially_paid'] as TicketStatus[]).includes(t.status),
      );
    }
    const statusMap: Record<Exclude<Filter, 'all' | 'payment'>, TicketStatus[]> = {
      active: ['unpaid', 'partially_paid', 'overdue'],
      overdue: ['overdue'],
      contested: ['contested'],
      paid: ['paid'],
    };
    return tickets.filter((t) => statusMap[filter].includes(t.status));
  }, [filter, tickets]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport/driver-dashboard' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="Traffic Violations & Tickets"
        onBack={handleBack}
        rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
      />

      <View
        style={[
          styles.filterBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => setFilter(f.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? palette.accentFill : palette.bg,
                    borderColor: active ? palette.accentFill : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? palette.accentText : palette.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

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
        ) : error && tickets.length === 0 ? (
          <InfoBanner
            title="Unable to load tickets"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : loading && tickets.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : visibleTickets.length === 0 ? (
          <SurfaceCard>
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              No tickets in this view
            </Text>
            <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
              {filter === 'all'
                ? 'There are no traffic violation tickets on your linked driver record.'
                : 'Try switching to All to inspect other ticket statuses.'}
            </Text>
          </SurfaceCard>
        ) : (
          visibleTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onPress={() =>
                router.push(`/transport/tickets/${encodeURIComponent(ticket.id)}` as never)
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  filterBar: { borderBottomWidth: 1, paddingVertical: 10 },
  filterScroll: { paddingHorizontal: 14, gap: 8 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterText: { fontSize: 12, fontWeight: '600' },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  emptyBody: { fontSize: 12, lineHeight: 18 },
});
