import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import {
  getOwnedPuvs,
  TmmMobileAuthenticationError,
  type PuvOwnedVehicle,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

export function MyPuvsScreen() {
  const { operator = '' } = useLocalSearchParams<{ operator: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [items, setItems] = useState<PuvOwnedVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const res = await getOwnedPuvs(operator);
        setItems(res.items);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load your PUVs.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [operator],
  );

  useAutoRefresh(() => load('background'), !authNeeded, true);

  const query = `operator=${encodeURIComponent(operator)}`;
  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(`/transport/puv?${query}` as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="My PUVs"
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
        <TransportButton
          label="Register a New PUV"
          onPress={() => router.push(`/transport/puv/application?${query}` as never)}
        />

        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load('initial')} />
        ) : error && items.length === 0 ? (
          <InfoBanner
            title="Vehicle records unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : loading && items.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : items.length === 0 ? (
          <SurfaceCard>
            <Text style={[styles.title, { color: palette.text }]}>No approved PUVs yet</Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              Register a vehicle above and upload its Official Receipt and Certificate of
              Registration for Records Officer review.
            </Text>
          </SurfaceCard>
        ) : (
          items.map((item) => (
            <SurfaceCard key={item.id}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {item.plateNumber}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <FactRow
                label="Type"
                value={item.vehicleType.name || 'PUV'}
              />
              <FactRow
                label="Registration Expires"
                value={formatDate(item.registrationExpiry)}
              />
              <FactRow label="Driver" value={item.driverName || 'Not assigned'} />
              <FactRow
                label="Franchise"
                value={item.franchise?.number || 'Not linked'}
              />
              <View style={styles.actions}>
                <TransportButton
                  label="PUV QR & Details"
                  onPress={() =>
                    router.push(
                      `/transport/puv/vehicles/${encodeURIComponent(item.id)}?${query}` as never,
                    )
                  }
                />
                <TransportButton
                  label="Update OR/CR"
                  variant="secondary"
                  onPress={() =>
                    router.push(
                      `/transport/puv/update-registration?${query}&vehicleId=${encodeURIComponent(
                        item.id,
                      )}` as never,
                    )
                  }
                />
              </View>
            </SurfaceCard>
          ))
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
  title: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  actions: { gap: 8, marginTop: 4 },
});
