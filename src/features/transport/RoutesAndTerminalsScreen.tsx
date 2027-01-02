import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  Clock,
  Crosshair,
  ExternalLink,
  Lock,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Search,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  transportPublicApi,
  type PublicLocation,
  type PublicRoute,
} from '@/src/services/tmm-public-api';
import TransportMap, {
  type TransportMapCoordinate,
  type TransportMapPoint,
  type TransportMapRef,
} from './TransportMap';
import {
  calculateDistanceKilometres,
  formatDistanceAway,
  type TransportCoordinates,
  useTransportLocation,
} from './use-transport-location';
import { useAutoRefresh } from './use-auto-refresh';

const DEFAULT_REGION = {
  latitude: 14.6507,
  longitude: 120.9826,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

function getPublishedCoordinates(
  location: Pick<PublicLocation, 'latitude' | 'longitude'>,
): TransportCoordinates | null {
  if (
    location.latitude === null ||
    location.longitude === null ||
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude)
  ) {
    return null;
  }
  return { latitude: location.latitude, longitude: location.longitude };
}

function formatDrivingDistance(metres: number): string {
  if (metres < 1_000) return `${Math.round(metres)} m by road`;
  return `${(metres / 1_000).toFixed(1)} km by road`;
}

function openExternalDirections(coordinate: TransportCoordinates, label: string): void {
  const destination = `${coordinate.latitude},${coordinate.longitude}`;
  const url = Platform.select({
    ios: `https://maps.apple.com/?daddr=${destination}&q=${encodeURIComponent(label)}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
  });
  if (url) {
    void Linking.openURL(url).catch(() => {});
  }
}

export function RoutesAndTerminalsScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const mapRef = useRef<TransportMapRef>(null);
  const pendingRequest = useRef(false);

  const [terminals, setTerminals] = useState<PublicLocation[]>([]);
  const [routes, setRoutes] = useState<PublicRoute[]>([]);
  const [activeView, setActiveView] = useState<'terminals' | 'routes'>('terminals');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [drivingRoute, setDrivingRoute] = useState<TransportMapCoordinate[]>([]);
  const [drivingMetres, setDrivingMetres] = useState<number | null>(null);

  const { userLocation, locating, following, locationIssue, requestLocation } =
    useTransportLocation('find nearby PUV terminals');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial'): Promise<void> => {
      if (pendingRequest.current) return;
      pendingRequest.current = true;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        const [terminalRes, routeRes] = await Promise.all([
          transportPublicApi.getTerminals(1),
          transportPublicApi.getRoutes(1).catch(() => ({ items: [] as PublicRoute[] })),
        ]);
        const items = Array.isArray(terminalRes?.items) ? terminalRes.items : [];
        setTerminals(items);
        setRoutes(Array.isArray(routeRes?.items) ? routeRes.items : []);
        setError('');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load terminals right now.',
        );
      } finally {
        pendingRequest.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useAutoRefresh(() => load('background'), true, true);

  const filteredTerminals = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? terminals.filter((item) =>
          [item.name, item.code, item.address].some((v) =>
            v?.toLowerCase().includes(q),
          ),
        )
      : terminals;
    if (!userLocation) return list;
    return [...list].sort((a, b) => {
      const da = calculateDistanceKilometres(userLocation, a) ?? Number.POSITIVE_INFINITY;
      const db = calculateDistanceKilometres(userLocation, b) ?? Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [query, terminals, userLocation]);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter((item) =>
      [item.name, item.code, item.origin, item.destination, item.description].some((v) =>
        v?.toLowerCase().includes(q),
      ),
    );
  }, [query, routes]);

  const selectedTerminal = useMemo(
    () =>
      filteredTerminals.find((t) => t.code === selectedCode) ??
      terminals.find((t) => t.code === selectedCode) ??
      null,
    [filteredTerminals, selectedCode, terminals],
  );

  useEffect(() => {
    let active = true;
    const coord = selectedTerminal ? getPublishedCoordinates(selectedTerminal) : null;
    if (!selectedTerminal || !coord || !userLocation || Platform.OS === 'web') {
      void Promise.resolve().then(() => {
        if (!active) return;
        setDrivingRoute([]);
        setDrivingMetres(null);
      });
      return () => {
        active = false;
      };
    }

    transportPublicApi
      .getTerminalDrivingRoute(selectedTerminal.code, userLocation)
      .then((res) => {
        if (!active) return;
        setDrivingRoute(res.coordinates || []);
        setDrivingMetres(
          typeof res.distanceMetres === 'number' ? res.distanceMetres : null,
        );
      })
      .catch(() => {
        if (!active) return;
        setDrivingRoute([]);
        setDrivingMetres(null);
      });

    return () => {
      active = false;
    };
  }, [selectedTerminal, userLocation]);

  const mapPoints = useMemo<TransportMapPoint[]>(() => {
    const pts: TransportMapPoint[] = [];
    for (const terminal of filteredTerminals) {
      const coord = getPublishedCoordinates(terminal);
      if (!coord) continue;
      pts.push({
        id: terminal.code,
        label: terminal.name,
        kind: 'terminal',
        selected: terminal.code === selectedCode,
        ...coord,
      });
    }
    if (userLocation) {
      pts.push({
        id: 'user-location',
        label: 'Your Location',
        kind: 'user',
        ...userLocation,
      });
    }
    return pts;
  }, [filteredTerminals, selectedCode, userLocation]);

  const selectTerminal = (terminal: PublicLocation) => {
    setSelectedCode(terminal.code);
    const coord = getPublishedCoordinates(terminal);
    if (coord && mapReady) {
      mapRef.current?.centerOn({ coordinate: coord, zoom: 15 });
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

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
          PUV Routes & Terminals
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

      <View
        style={[
          styles.controlsBox,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.bg, borderColor: palette.border },
          ]}
        >
          <Search size={16} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={
              activeView === 'terminals'
                ? 'Search terminal name, code, or address'
                : 'Search route name, origin, or destination'
            }
            placeholderTextColor={palette.textMuted}
            style={[styles.searchInput, { color: palette.text }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color={palette.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View
          style={[
            styles.segmentedControl,
            { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segment,
              activeView === 'terminals' && { backgroundColor: palette.surface },
            ]}
            onPress={() => setActiveView('terminals')}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    activeView === 'terminals' ? palette.text : palette.textSecondary,
                  fontWeight: activeView === 'terminals' ? '700' : '600',
                },
              ]}
            >
              Terminals ({filteredTerminals.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segment,
              activeView === 'routes' && { backgroundColor: palette.surface },
            ]}
            onPress={() => setActiveView('routes')}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color: activeView === 'routes' ? palette.text : palette.textSecondary,
                  fontWeight: activeView === 'routes' ? '700' : '600',
                },
              ]}
            >
              Approved Routes ({filteredRoutes.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeView === 'terminals' && Platform.OS !== 'web' && !mapFailed ? (
        <View style={styles.mapContainer}>
          <TransportMap
            ref={mapRef}
            points={mapPoints}
            route={drivingRoute}
            initialCenter={DEFAULT_REGION}
            padding={{ top: 28, right: 28, bottom: 28, left: 28 }}
            onReady={() => setMapReady(true)}
            onError={() => setMapFailed(true)}
            onPointPress={(id) => {
              const found = terminals.find((t) => t.code === id);
              if (found) setSelectedCode(found.code);
            }}
            onUserMove={() => {}}
            style={styles.map}
          />
          <TouchableOpacity
            style={[
              styles.locateBtn,
              {
                backgroundColor: following ? palette.accentFill : palette.surface,
                borderColor: palette.border,
              },
            ]}
            onPress={() => void requestLocation()}
            activeOpacity={0.85}
          >
            {locating ? (
              <ActivityIndicator
                size="small"
                color={following ? palette.accentText : palette.accent}
              />
            ) : (
              <Crosshair
                size={18}
                color={following ? palette.accentText : palette.accent}
              />
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.listContent}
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
        {locationIssue ? (
          <View
            style={[
              styles.noticeCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <MapPin size={16} color={palette.accent} />
            <Text style={[styles.noticeText, { color: palette.textSecondary }]}>
              {locationIssue.message}
            </Text>
          </View>
        ) : null}

        {loading && terminals.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={palette.accent} />
            <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
              Loading PUV terminals and routes...
            </Text>
          </View>
        ) : error && terminals.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Unable to load terminals
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              {error}
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: palette.accentFill }]}
              onPress={() => void load('initial')}
            >
              <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                Try again
              </Text>
            </TouchableOpacity>
          </View>
        ) : activeView === 'terminals' ? (
          filteredTerminals.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                No terminals found
              </Text>
              <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
                Try clearing your search or check back later.
              </Text>
            </View>
          ) : (
            filteredTerminals.map((terminal) => {
              const coord = getPublishedCoordinates(terminal);
              const selected = terminal.code === selectedCode;
              const straightDist = formatDistanceAway(userLocation, terminal);
              return (
                <TouchableOpacity
                  key={terminal.code}
                  style={[
                    styles.card,
                    {
                      backgroundColor: palette.surface,
                      borderColor: selected ? palette.accent : palette.border,
                      borderWidth: selected ? 2 : 1,
                    },
                  ]}
                  onPress={() => selectTerminal(terminal)}
                  activeOpacity={0.9}
                >
                  <View style={styles.cardTop}>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {terminal.name}
                    </Text>
                    {selected && drivingMetres !== null ? (
                      <Text style={[styles.distBadge, { color: palette.accent }]}>
                        {formatDrivingDistance(drivingMetres)}
                      </Text>
                    ) : straightDist ? (
                      <Text style={[styles.distBadge, { color: palette.accent }]}>
                        {straightDist}
                      </Text>
                    ) : null}
                  </View>

                  <Text style={[styles.cardAddress, { color: palette.textSecondary }]}>
                    {terminal.address || 'Address unavailable'}
                  </Text>
                  <Text style={[styles.cardCode, { color: palette.textMuted }]}>
                    {terminal.code}
                  </Text>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.accentFill },
                      ]}
                      onPress={() =>
                        router.push({
                          pathname: '/transport/terminal/[code]',
                          params: { code: terminal.code },
                        } as never)
                      }
                      activeOpacity={0.85}
                    >
                      <Clock size={14} color={palette.accentText} />
                      <Text
                        style={[styles.actionBtnText, { color: palette.accentText }]}
                      >
                        Live Status
                      </Text>
                    </TouchableOpacity>
                    {coord ? (
                      <TouchableOpacity
                        style={[
                          styles.outlineBtn,
                          { borderColor: palette.border, backgroundColor: palette.bg },
                        ]}
                        onPress={() => openExternalDirections(coord, terminal.name)}
                        activeOpacity={0.85}
                      >
                        <Navigation size={14} color={palette.accent} />
                        <Text style={[styles.outlineBtnText, { color: palette.text }]}>
                          Directions
                        </Text>
                        <ExternalLink size={12} color={palette.textMuted} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )
        ) : filteredRoutes.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              No approved routes found
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              No public PUV routes matched your filter.
            </Text>
          </View>
        ) : (
          filteredRoutes.map((route) => (
            <View
              key={route.code}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.routeHead}>
                <Route size={16} color={palette.accent} />
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {route.name}
                </Text>
              </View>
              {route.origin || route.destination ? (
                <Text style={[styles.cardAddress, { color: palette.textSecondary }]}>
                  {route.origin || 'Origin'} → {route.destination || 'Destination'}
                </Text>
              ) : null}
              {route.description ? (
                <Text style={[styles.cardDesc, { color: palette.textMuted }]}>
                  {route.description}
                </Text>
              ) : null}
              <Text style={[styles.cardCode, { color: palette.textMuted }]}>
                {route.code}
              </Text>
            </View>
          ))
        )}

        <View style={styles.privacyRow}>
          <Lock size={13} color={palette.textMuted} />
          <Text style={[styles.privacyText, { color: palette.textMuted }]}>
            Your location is only used to measure nearby terminal distance and driving routes
            while this screen is open.
          </Text>
        </View>
      </ScrollView>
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
  topBarTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  controlsBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 6 },
  segmentedControl: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 12 },
  mapContainer: { height: 220, position: 'relative' },
  map: { flex: 1 },
  locateBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
  },
  listContent: { padding: 14, paddingBottom: 28, gap: 10 },
  loadingWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 10 },
  loadingText: { fontSize: 13 },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 17 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  emptyDesc: { fontSize: 12, lineHeight: 18 },
  primaryBtn: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 6,
  },
  primaryBtnText: { fontSize: 12, fontWeight: '700' },
  card: {
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: '700' },
  distBadge: { fontSize: 11, fontWeight: '700' },
  cardAddress: { fontSize: 12, lineHeight: 17 },
  cardDesc: { fontSize: 12, lineHeight: 17 },
  cardCode: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  outlineBtnText: { fontSize: 12, fontWeight: '600' },
  routeHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  privacyText: { flex: 1, fontSize: 11, lineHeight: 16 },
});
