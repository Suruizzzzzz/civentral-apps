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
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bus,
  ChevronLeft,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  transportPublicApi,
  type PublicTerminalAlert,
  type PublicTerminalBay,
  type PublicTerminalOperations,
} from '@/src/services/tmm-public-api';
import { useAutoRefresh } from './use-auto-refresh';

const MODE_LABELS: Record<NonNullable<PublicTerminalBay['mode']>, string> = {
  jeepney: 'Jeepney',
  modern_jeep: 'Modern Jeep',
  bus: 'Bus',
  van: 'Van',
  tricycle: 'Tricycle',
};

const STATUS_LABELS: Record<PublicTerminalBay['status'], string> = {
  waiting: 'Waiting',
  boarding: 'Boarding',
  ready: 'Ready to depart',
  available: 'Available',
};

const PASSENGER_LABELS: Record<NonNullable<PublicTerminalBay['passengerStatus']>, string> = {
  seats_available: 'Seats available',
  nearly_full: 'Nearly full',
  full: 'Full',
};

function formatTime(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatDateTime(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function TerminalStatusScreen({ terminalCode }: { terminalCode?: string }) {
  const router = useRouter();
  const { palette, isDarkMode, isNeutralDark } = useTheme();
  const pendingRequest = useRef(false);
  const [terminalStatus, setTerminalStatus] = useState<PublicTerminalOperations | null>(null);
  const [loading, setLoading] = useState(Boolean(terminalCode));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial'): Promise<void> => {
      if (!terminalCode) {
        setError('No terminal was selected.');
        setLoading(false);
        return;
      }
      if (pendingRequest.current) return;
      pendingRequest.current = true;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        const result = await transportPublicApi.getTerminalOperations(terminalCode);
        setTerminalStatus(result);
        setError('');
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load this terminal right now.',
        );
      } finally {
        pendingRequest.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [terminalCode],
  );

  useAutoRefresh(() => load('background'), Boolean(terminalCode), true);

  const activeBays = useMemo(
    () => (terminalStatus?.bays ?? []).filter((bay) => bay.status !== 'available'),
    [terminalStatus],
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/transport/citizen-service?service=routes' as never);
    }
  };

  if (loading && !terminalStatus) {
    return (
      <View style={[styles.centerState, { backgroundColor: palette.bg }]}>
        <ActivityIndicator size="large" color={palette.accent} />
        <Text style={[styles.stateMsg, { color: palette.textSecondary }]}>
          Loading live terminal operations...
        </Text>
      </View>
    );
  }

  if (!terminalCode) {
    return (
      <View style={[styles.centerState, { backgroundColor: palette.bg }]}>
        <Bus size={36} color={palette.textMuted} />
        <Text style={[styles.stateTitle, { color: palette.text }]}>Choose a terminal</Text>
        <Text style={[styles.stateMsg, { color: palette.textSecondary }]}>
          Select a published terminal from PUV Terminals to view its live status.
        </Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: palette.accentFill }]}
          onPress={() => router.replace('/transport/citizen-service?service=routes' as never)}
          activeOpacity={0.85}
        >
          <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
            Back to PUV Terminals
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (error && !terminalStatus) {
    return (
      <View style={[styles.centerState, { backgroundColor: palette.bg }]}>
        <AlertTriangle size={36} color="#D97706" />
        <Text style={[styles.stateTitle, { color: palette.text }]}>
          Unable to load terminal status
        </Text>
        <Text style={[styles.stateMsg, { color: palette.textSecondary }]}>{error}</Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: palette.accentFill }]}
          onPress={() => void load('initial')}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color={palette.accentText} />
          <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const terminal = terminalStatus?.terminal;
  if (!terminal) {
    return (
      <View style={[styles.centerState, { backgroundColor: palette.bg }]}>
        <Info size={36} color={palette.textMuted} />
        <Text style={[styles.stateTitle, { color: palette.text }]}>Terminal unavailable</Text>
        <Text style={[styles.stateMsg, { color: palette.textSecondary }]}>
          This terminal is not currently available for public viewing.
        </Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: palette.accentFill }]}
          onPress={handleBack}
          activeOpacity={0.85}
        >
          <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const updatedLabel = terminal.lastUpdatedAt
    ? `Updated ${formatTime(terminal.lastUpdatedAt)}`
    : 'No live update';

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.75}>
          <ChevronLeft size={20} color={palette.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.text }]} numberOfLines={1}>
          Live Terminal Status
        </Text>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => void load('manual')}
          disabled={refreshing}
          activeOpacity={0.75}
        >
          <RefreshCw size={17} color={palette.accent} />
        </TouchableOpacity>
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
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.terminalName, { color: palette.text }]}>{terminal.name}</Text>
          <View style={styles.liveMetaRow}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: error ? '#D97706' : '#10B981' },
              ]}
            />
            <Text
              style={[
                styles.liveLabel,
                { color: error ? '#D97706' : isDarkMode ? '#34D399' : '#059669' },
              ]}
            >
              {error ? 'Updates delayed' : 'Live updates'}
            </Text>
            <Text style={[styles.updatedLabel, { color: palette.textMuted }]}>
              {updatedLabel}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: palette.divider }]} />
          <Text style={[styles.terminalCode, { color: palette.accent }]}>{terminal.code}</Text>
          <Text style={[styles.terminalAddress, { color: palette.textSecondary }]}>
            {terminal.address || 'Address unavailable'}
          </Text>
        </View>

        <View style={styles.infoStrip}>
          <Clock size={14} color={palette.textMuted} />
          <Text style={[styles.infoStripText, { color: palette.textMuted }]}>
            Staff-confirmed information · Auto-refreshes every 5 seconds
          </Text>
        </View>

        {error ? (
          <View
            style={[
              styles.warnBanner,
              {
                backgroundColor: isNeutralDark
                  ? '#292112'
                  : isDarkMode
                    ? '#422006'
                    : '#FFFBEB',
                borderColor: isDarkMode ? '#92400E' : '#FDE68A',
              },
            ]}
          >
            <AlertTriangle size={16} color="#D97706" />
            <Text style={[styles.warnText, { color: isDarkMode ? '#FDE68A' : '#92400E' }]}>
              {error}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Current Service Activity ({activeBays.length})
        </Text>
        {activeBays.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              No active service update yet
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              Waiting, boarding, and departure updates will appear here when published by terminal
              staff.
            </Text>
          </View>
        ) : (
          activeBays.map((bay) => (
            <BayCard key={bay.bayCode} bay={bay} origin={terminal.name} />
          ))
        )}

        <Text style={[styles.sectionTitle, { color: palette.text }]}>
          Service Alerts ({(terminalStatus.alerts || []).length})
        </Text>
        {(terminalStatus.alerts || []).length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              No active service alerts
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              No published delay, reroute, or suspension notices for this terminal.
            </Text>
          </View>
        ) : (
          terminalStatus.alerts.map((alert, index) => (
            <AlertCard
              key={`${alert.type}-${alert.publishedAt || index}`}
              alert={alert}
            />
          ))
        )}

        <View style={styles.privacyFooter}>
          <ShieldCheck size={15} color={palette.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.privacyTitle, { color: palette.textSecondary }]}>
              Public commuter view
            </Text>
            <Text style={[styles.privacyBody, { color: palette.textMuted }]}>
              Vehicle plates, driver details, and private staff notes are not displayed.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function BayCard({ bay, origin }: { bay: PublicTerminalBay; origin: string }) {
  const { palette, isDarkMode } = useTheme();
  const statusStyles: Record<
    PublicTerminalBay['status'],
    { bg: string; border: string; text: string }
  > = {
    boarding: {
      bg: isDarkMode ? '#172554' : '#EFF6FF',
      border: isDarkMode ? '#1D4ED8' : '#BFDBFE',
      text: isDarkMode ? '#93C5FD' : '#1D4ED8',
    },
    ready: {
      bg: isDarkMode ? '#064E3B' : '#ECFDF5',
      border: isDarkMode ? '#059669' : '#A7F3D0',
      text: isDarkMode ? '#6EE7B7' : '#047857',
    },
    waiting: {
      bg: isDarkMode ? '#451A03' : '#FFFBEB',
      border: isDarkMode ? '#B45309' : '#FDE68A',
      text: isDarkMode ? '#FCD34D' : '#B45309',
    },
    available: {
      bg: palette.surfaceAlt,
      border: palette.border,
      text: palette.textSecondary,
    },
  };
  const badge = statusStyles[bay.status];
  const loadColor =
    bay.passengerStatus === 'full'
      ? '#DC2626'
      : bay.passengerStatus === 'nearly_full'
        ? '#D97706'
        : bay.passengerStatus === 'seats_available'
          ? '#059669'
          : palette.text;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.bayHeader}>
        <Text style={[styles.bayCode, { color: palette.text }]} numberOfLines={2}>
          {bay.bayCode}
        </Text>
        <View
          style={[
            styles.badge,
            { backgroundColor: badge.bg, borderColor: badge.border },
          ]}
        >
          <Text style={[styles.badgeText, { color: badge.text }]}>
            {STATUS_LABELS[bay.status]}
          </Text>
        </View>
      </View>
      <Text style={[styles.routeText, { color: palette.textSecondary }]}>
        {origin} to {bay.destination || 'Destination not published'}
      </Text>
      <Text style={[styles.modeText, { color: palette.textMuted }]}>
        {bay.mode ? MODE_LABELS[bay.mode] : 'PUV type not posted'}
      </Text>
      <View style={[styles.metaRow, { borderTopColor: palette.divider }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.metaLabel, { color: palette.textMuted }]}>Commuter load</Text>
          <Text style={[styles.metaValue, { color: loadColor }]}>
            {bay.passengerStatus ? PASSENGER_LABELS[bay.passengerStatus] : 'Not posted'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.metaLabel, { color: palette.textMuted }]}>Queue</Text>
          <Text style={[styles.metaValue, { color: palette.text }]}>
            {bay.queuePosition === null ? 'Not posted' : `#${bay.queuePosition}`}
          </Text>
        </View>
      </View>
      <Text style={[styles.bayUpdated, { color: palette.textMuted }]}>
        {bay.lastUpdatedAt ? `Updated ${formatTime(bay.lastUpdatedAt)}` : 'No live update'}
      </Text>
    </View>
  );
}

function AlertCard({ alert }: { alert: PublicTerminalAlert }) {
  const { isDarkMode } = useTheme();
  const isSuspended = alert.type === 'suspended';
  const isRerouted = alert.type === 'rerouted';
  const color = isSuspended ? '#DC2626' : isRerouted ? '#2563EB' : '#D97706';
  const bg = isSuspended
    ? isDarkMode
      ? '#450A0A'
      : '#FEF2F2'
    : isRerouted
      ? isDarkMode
        ? '#172554'
        : '#EFF6FF'
      : isDarkMode
        ? '#451A03'
        : '#FFFBEB';
  const border = isSuspended
    ? isDarkMode
      ? '#991B1B'
      : '#FECACA'
    : isRerouted
      ? isDarkMode
        ? '#1D4ED8'
        : '#BFDBFE'
      : isDarkMode
        ? '#B45309'
        : '#FDE68A';

  const heading =
    alert.type.charAt(0).toUpperCase() +
    alert.type.slice(1) +
    (alert.serviceLabel ? ` · ${alert.serviceLabel}` : '');

  return (
    <View style={[styles.card, { backgroundColor: bg, borderColor: border }]}>
      <View style={styles.alertHeader}>
        {isSuspended ? (
          <XCircle size={16} color={color} />
        ) : isRerouted ? (
          <Info size={16} color={color} />
        ) : (
          <AlertTriangle size={16} color={color} />
        )}
        <Text style={[styles.alertTitle, { color }]}>{heading}</Text>
      </View>
      <Text style={[styles.alertMsg, { color: isDarkMode ? '#E2E8F0' : '#334155' }]}>
        {alert.message}
      </Text>
      <Text style={[styles.alertTime, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
        {alert.publishedAt
          ? `Published ${formatDateTime(alert.publishedAt)}`
          : 'Published time unavailable'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  content: { padding: 16, paddingBottom: 28, gap: 10 },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  stateTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  stateMsg: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  terminalName: { fontSize: 16, fontWeight: '700' },
  liveMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  liveLabel: { fontSize: 12, fontWeight: '600' },
  updatedLabel: { marginLeft: 'auto', fontSize: 11 },
  divider: { height: 1, marginVertical: 6 },
  terminalCode: { fontSize: 12, fontWeight: '700' },
  terminalAddress: { fontSize: 12, lineHeight: 18 },
  infoStrip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  infoStripText: { fontSize: 11, flex: 1 },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  warnText: { fontSize: 12, flex: 1, lineHeight: 17 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 6 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  emptyTitle: { fontSize: 13, fontWeight: '700' },
  emptyDesc: { fontSize: 12, lineHeight: 17 },
  bayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bayCode: { flex: 1, fontSize: 14, fontWeight: '700' },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  routeText: { fontSize: 13, fontWeight: '600' },
  modeText: { fontSize: 12 },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 6,
  },
  metaLabel: { fontSize: 11 },
  metaValue: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  bayUpdated: { fontSize: 11, marginTop: 4 },
  alertHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertTitle: { fontSize: 13, fontWeight: '700', flex: 1 },
  alertMsg: { fontSize: 12, lineHeight: 18 },
  alertTime: { fontSize: 11 },
  privacyFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  privacyTitle: { fontSize: 11, fontWeight: '700' },
  privacyBody: { fontSize: 11, lineHeight: 16 },
});
