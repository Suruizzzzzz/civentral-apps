import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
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
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  Crosshair,
  ExternalLink,
  Lock,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  PARKING_VEHICLE_TYPES,
  PARKING_VEHICLE_TYPE_LABELS,
  transportPublicApi,
  type ParkingVehicleType,
  type PublicParkingAvailability,
  type PublicParkingLocation,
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

type ParkingVehicleFilter = 'all' | ParkingVehicleType;

const DEFAULT_REGION = {
  latitude: 14.6507,
  longitude: 120.9826,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

const VEHICLE_FILTERS: { id: ParkingVehicleFilter; label: string }[] = [
  { id: 'all', label: 'All vehicles' },
  ...PARKING_VEHICLE_TYPES.map((vt) => ({
    id: vt,
    label: PARKING_VEHICLE_TYPE_LABELS[vt],
  })),
];

function getPublishedCoordinates(
  location: Pick<PublicParkingLocation, 'latitude' | 'longitude'>,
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

function formatHourlyRate(rate: PublicParkingLocation['ratePerHour']): string {
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0) {
    return 'Hourly rate not specified';
  }
  return `₱${rate.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} / hr`;
}

function formatDrivingDistance(metres: number): string {
  if (metres < 1_000) return `${Math.round(metres)} m by road`;
  return `${(metres / 1_000).toFixed(1)} km by road`;
}

function formatAvailabilityTime(value: string | null): string {
  if (!value) return 'Update time unavailable';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Update time unavailable';
  return `Updated ${parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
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

export function ParkingAreasScreen() {
  const router = useRouter();
  const { palette, isDarkMode } = useTheme();
  const mapRef = useRef<TransportMapRef>(null);
  const pendingRequest = useRef(false);

  const [parkingLocations, setParkingLocations] = useState<PublicParkingLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<ParkingVehicleFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [drivingRoute, setDrivingRoute] = useState<TransportMapCoordinate[]>([]);
  const [drivingMetres, setDrivingMetres] = useState<number | null>(null);

  const { userLocation, locating, following, locationIssue, requestLocation } =
    useTransportLocation('find nearby public parking');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial'): Promise<void> => {
      if (pendingRequest.current) return;
      pendingRequest.current = true;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        const response = await transportPublicApi.getParkingLocations(1);
        const items = Array.isArray(response?.items) ? response.items : [];
        setParkingLocations(items);
        setError('');
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load public parking locations right now.',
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

  const filteredParking = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = parkingLocations.filter((loc) => {
      const matchesQuery = q
        ? [loc.name, loc.code, loc.address].some((v) =>
            v?.toLowerCase().includes(q),
          )
        : true;
      const allowed = Array.isArray(loc.allowedVehicleTypes)
        ? loc.allowedVehicleTypes
        : [];
      const matchesVehicle =
        vehicleFilter === 'all' || allowed.includes(vehicleFilter);
      return matchesQuery && matchesVehicle;
    });

    if (!userLocation) return list;
    return [...list].sort((a, b) => {
      const da = calculateDistanceKilometres(userLocation, a) ?? Number.POSITIVE_INFINITY;
      const db = calculateDistanceKilometres(userLocation, b) ?? Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [parkingLocations, query, userLocation, vehicleFilter]);

  const selectedParking = useMemo(
    () =>
      filteredParking.find((p) => p.code === selectedCode) ??
      parkingLocations.find((p) => p.code === selectedCode) ??
      null,
    [filteredParking, parkingLocations, selectedCode],
  );

  useEffect(() => {
    let active = true;
    const coord = selectedParking ? getPublishedCoordinates(selectedParking) : null;
    if (!selectedParking || !coord || !userLocation || Platform.OS === 'web') {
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
      .getParkingDrivingRoute(selectedParking.code, userLocation)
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
  }, [selectedParking, userLocation]);

  const mapPoints = useMemo<TransportMapPoint[]>(() => {
    const pts: TransportMapPoint[] = [];
    for (const item of filteredParking) {
      const coord = getPublishedCoordinates(item);
      if (!coord) continue;
      pts.push({
        id: item.code,
        label: item.name,
        kind: 'parking',
        selected: item.code === selectedCode,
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
  }, [filteredParking, selectedCode, userLocation]);

  const selectParking = (loc: PublicParkingLocation) => {
    setSelectedCode(loc.code);
    const coord = getPublishedCoordinates(loc);
    if (coord && mapReady) {
      mapRef.current?.centerOn({ coordinate: coord, zoom: 15 });
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  const selectedFilterLabel =
    vehicleFilter === 'all'
      ? 'All vehicles'
      : PARKING_VEHICLE_TYPE_LABELS[vehicleFilter];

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
          Public Parking Areas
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
            placeholder="Search parking name, code, or address"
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

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              { backgroundColor: palette.bg, borderColor: palette.border },
            ]}
            onPress={() => setFilterOpen(true)}
            activeOpacity={0.85}
          >
            <Car size={15} color={palette.accent} />
            <Text style={[styles.filterText, { color: palette.text }]}>
              {selectedFilterLabel}
            </Text>
            <ChevronDown size={14} color={palette.textMuted} />
          </TouchableOpacity>
          <Text style={[styles.countText, { color: palette.textMuted }]}>
            {filteredParking.length} location{filteredParking.length === 1 ? '' : 's'}
          </Text>
        </View>
      </View>

      {Platform.OS !== 'web' && !mapFailed ? (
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
              const found = parkingLocations.find((p) => p.code === id);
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

        {loading && parkingLocations.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={palette.accent} />
            <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
              Loading public parking availability...
            </Text>
          </View>
        ) : error && parkingLocations.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Unable to load parking areas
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
        ) : filteredParking.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              No parking areas matched
            </Text>
            <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>
              Try changing the vehicle type filter or clearing your search.
            </Text>
          </View>
        ) : (
          filteredParking.map((loc) => {
            const coord = getPublishedCoordinates(loc);
            const selected = loc.code === selectedCode;
            const straightDist = formatDistanceAway(userLocation, loc);
            const avail = getAvailabilityBadge(loc.availability, isDarkMode);
            const pct =
              loc.availability.totalSpaces > 0
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      (loc.availability.availableSpaces / loc.availability.totalSpaces) * 100,
                    ),
                  )
                : 0;
            const allowedTypes = Array.isArray(loc.allowedVehicleTypes)
              ? loc.allowedVehicleTypes
              : [];

            return (
              <TouchableOpacity
                key={loc.code}
                style={[
                  styles.card,
                  {
                    backgroundColor: palette.surface,
                    borderColor: selected ? palette.accent : palette.border,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
                onPress={() => selectParking(loc)}
                activeOpacity={0.9}
              >
                <View style={styles.cardTop}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>{loc.name}</Text>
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

                <Text style={[styles.rateText, { color: palette.accent }]}>
                  {formatHourlyRate(loc.ratePerHour)}
                </Text>

                {allowedTypes.length > 0 ? (
                  <View style={styles.tagWrap}>
                    {allowedTypes.map((vt) => (
                      <View
                        key={vt}
                        style={[styles.tag, { backgroundColor: palette.surfaceAlt }]}
                      >
                        <Text style={[styles.tagText, { color: palette.textSecondary }]}>
                          {PARKING_VEHICLE_TYPE_LABELS[vt] ?? vt}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View
                  style={[
                    styles.availBox,
                    { backgroundColor: avail.bg },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.availStatusRow}>
                      <View
                        style={[styles.availDot, { backgroundColor: avail.color }]}
                      />
                      <Text style={[styles.availLabel, { color: avail.color }]}>
                        {avail.label}
                      </Text>
                    </View>
                    {loc.availability.totalSpaces > 0 ? (
                      <Text style={[styles.availSub, { color: palette.textSecondary }]}>
                        {loc.availability.occupiedSpaces} occupied ·{' '}
                        {loc.availability.totalSpaces} total spaces
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.availNum, { color: avail.color }]}>
                      {loc.availability.totalSpaces > 0
                        ? loc.availability.availableSpaces
                        : '—'}
                    </Text>
                    <Text style={[styles.availSub, { color: palette.textSecondary }]}>
                      {loc.availability.totalSpaces > 0 ? 'available' : 'Not posted'}
                    </Text>
                  </View>
                </View>

                {loc.availability.totalSpaces > 0 ? (
                  <View
                    style={[
                      styles.progressTrack,
                      { backgroundColor: palette.surfaceAlt },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${pct}%`, backgroundColor: avail.color },
                      ]}
                    />
                  </View>
                ) : null}

                <Text style={[styles.cardAddress, { color: palette.textSecondary }]}>
                  {loc.address || 'Address not published'}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={[styles.cardCode, { color: palette.textMuted }]}>
                    {formatAvailabilityTime(loc.availability.lastUpdatedAt)} · {loc.code}
                  </Text>
                  {coord ? (
                    <TouchableOpacity
                      style={[
                        styles.outlineBtn,
                        { borderColor: palette.border, backgroundColor: palette.bg },
                      ]}
                      onPress={() => openExternalDirections(coord, loc.name)}
                      activeOpacity={0.85}
                    >
                      <Navigation size={13} color={palette.accent} />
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
        )}

        <View style={styles.privacyRow}>
          <Lock size={13} color={palette.textMuted} />
          <Text style={[styles.privacyText, { color: palette.textMuted }]}>
            Your location is used for nearby parking distances and the map route while this
            screen is open.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setFilterOpen(false)}
        >
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                Filter by Vehicle Type
              </Text>
              <TouchableOpacity onPress={() => setFilterOpen(false)}>
                <X size={20} color={palette.textMuted} />
              </TouchableOpacity>
            </View>
            {VEHICLE_FILTERS.map((opt) => {
              const active = opt.id === vehicleFilter;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.modalOption,
                    active && { backgroundColor: palette.accentSurface },
                  ]}
                  onPress={() => {
                    setVehicleFilter(opt.id);
                    setFilterOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      {
                        color: active ? palette.accent : palette.text,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {active ? <Check size={16} color={palette.accent} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function getAvailabilityBadge(
  availability: PublicParkingAvailability,
  isDarkMode: boolean,
): { label: string; color: string; bg: string } {
  if (availability.totalSpaces <= 0) {
    return {
      label: 'No Space Data',
      color: isDarkMode ? '#94A3B8' : '#64748B',
      bg: isDarkMode ? '#1E293B' : '#F1F5F9',
    };
  }
  if (availability.availableSpaces <= 0) {
    return {
      label: 'Full',
      color: isDarkMode ? '#FCA5A5' : '#B91C1C',
      bg: isDarkMode ? '#450A0A' : '#FEF2F2',
    };
  }
  if (availability.availableSpaces / availability.totalSpaces <= 0.2) {
    return {
      label: 'Limited Spaces',
      color: isDarkMode ? '#FCD34D' : '#B45309',
      bg: isDarkMode ? '#451A03' : '#FFFBEB',
    };
  }
  return {
    label: 'Available',
    color: isDarkMode ? '#6EE7B7' : '#047857',
    bg: isDarkMode ? '#064E3B' : '#ECFDF5',
  };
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
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  filterText: { fontSize: 12, fontWeight: '600' },
  countText: { fontSize: 12 },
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
    gap: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: '700' },
  distBadge: { fontSize: 11, fontWeight: '700' },
  rateText: { fontSize: 13, fontWeight: '700' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11 },
  availBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  availStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  availDot: { width: 8, height: 8, borderRadius: 4 },
  availLabel: { fontSize: 12, fontWeight: '700' },
  availSub: { fontSize: 11, marginTop: 2 },
  availNum: { fontSize: 17, fontWeight: '800' },
  progressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  cardAddress: { fontSize: 12, lineHeight: 17 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  cardCode: { fontSize: 11, flex: 1 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  outlineBtnText: { fontSize: 12, fontWeight: '600' },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  privacyText: { flex: 1, fontSize: 11, lineHeight: 16 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalSheet: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 8,
  },
  modalTitle: { fontSize: 15, fontWeight: '700' },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalOptionText: { fontSize: 13 },
});
