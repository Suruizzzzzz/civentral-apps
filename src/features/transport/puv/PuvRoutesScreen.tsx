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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  createPuvRouteSubmission,
  getPuvRouteSubmissions,
  TmmMobileAuthenticationError,
  type PuvRouteSubmission,
} from '@/src/services/tmm-mobile-api';
import { useAutoRefresh } from '../use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  InputField,
  SectionTitle,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from '../transportUi';

export function PuvRoutesScreen() {
  const { operator = '' } = useLocalSearchParams<{ operator: string }>();
  const router = useRouter();
  const { palette } = useTheme();
  const [items, setItems] = useState<PuvRouteSubmission[]>([]);
  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const saveLock = useRef(false);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const res = await getPuvRouteSubmissions(operator);
        setItems(res.items);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load route submissions.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [operator],
  );

  useAutoRefresh(() => load('background'), !saving && !authNeeded, true);

  const submitRoute = async () => {
    if (saveLock.current) return;
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Enter a route name (at least 2 chars).';
    if (origin.trim().length < 2) errs.origin = 'Enter the route origin.';
    if (destination.trim().length < 2) errs.destination = 'Enter the route destination.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    saveLock.current = true;
    setSaving(true);
    try {
      await createPuvRouteSubmission({
        operator_number: operator,
        name: name.trim(),
        origin: origin.trim(),
        destination: destination.trim(),
        description: description.trim(),
      });
      setName('');
      setOrigin('');
      setDestination('');
      setDescription('');
      await load('manual');
      showAppDialog({
        title: 'Route Submitted',
        icon: 'circle-check',
        tone: 'info',
        message: 'A Records Officer must approve the route before it becomes active.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      showAppDialog({
        title: 'Route Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to submit route.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(`/transport/puv?operator=${encodeURIComponent(operator)}` as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="PUV Routes"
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
        ) : (
          <>
            <InfoBanner
              title="Propose a PUV Route"
              message="Submitted routes remain pending until reviewed and approved by a Records Officer."
              tone="info"
            />
            <SurfaceCard>
              <InputField
                label="Route Name *"
                value={name}
                onChangeText={setName}
                error={fieldErrors.name}
                placeholder="e.g., Central Terminal - Public Market Loop"
              />
              <InputField
                label="Origin *"
                value={origin}
                onChangeText={setOrigin}
                error={fieldErrors.origin}
              />
              <InputField
                label="Destination *"
                value={destination}
                onChangeText={setDestination}
                error={fieldErrors.destination}
              />
              <InputField
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                multiline
              />
              <TransportButton
                label={saving ? 'Submitting Route...' : 'Submit Proposed Route'}
                loading={saving}
                onPress={() => void submitRoute()}
              />
            </SurfaceCard>

            {error && items.length === 0 ? (
              <InfoBanner
                title="Unable to load routes"
                message={error}
                tone="warning"
                actionLabel="Retry"
                onAction={() => void load('initial')}
              />
            ) : loading && items.length === 0 ? (
              <View style={styles.center}>
                <ActivityIndicator size="large" color={palette.accent} />
              </View>
            ) : (
              <>
                <SectionTitle title={`Route Submissions (${items.length})`} />
                {items.map((r) => (
                  <SurfaceCard key={r.id}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.title, { color: palette.text }]}>{r.name}</Text>
                      <StatusBadge status={r.status} />
                    </View>
                    <FactRow label="Code" value={r.routeCode} />
                    <FactRow label="Corridor" value={`${r.origin} → ${r.destination}`} />
                    <FactRow label="Updated" value={formatDate(r.updatedAt, true)} />
                  </SurfaceCard>
                ))}
              </>
            )}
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
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
});
