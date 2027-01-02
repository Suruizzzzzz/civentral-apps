import React, { useCallback, useEffect, useState } from 'react';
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
import { MessageSquare, Plus } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { TmmMobileAuthenticationError } from '@/src/services/tmm-mobile-api';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import {
  citizenTransportService,
  type CitizenComplaint,
} from './citizen-transport-service';
import { CitizenComplaintForm } from './CitizenComplaintForm';
import { useAutoRefresh } from './use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

export function CitizenComplaintsScreen({ complaintId }: { complaintId?: string }) {
  const router = useRouter();
  const { palette } = useTheme();
  const [complaints, setComplaints] = useState<CitizenComplaint[]>([]);
  const [selected, setSelected] = useState<CitizenComplaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);

      try {
        if (complaintId && mode === 'initial') {
          const detail = await citizenTransportService.getComplaint(complaintId);
          setSelected(detail);
        }
        const listRes = await citizenTransportService.getComplaints(1);
        const items = Array.isArray(listRes?.items) ? listRes.items : [];
        setComplaints(items);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (err instanceof TmmMobileAuthenticationError) {
          setAuthNeeded(true);
          setError('');
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load complaints.',
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [complaintId],
  );

  useAutoRefresh(() => load('background'), !showForm && !authNeeded, true);

  useEffect(() => {
    if (!complaintId) return;
    let active = true;
    citizenTransportService
      .getComplaint(complaintId)
      .then((detail) => {
        if (active) setSelected(detail);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [complaintId]);

  const handleBack = () => {
    if (selected) {
      setSelected(null);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/transport' as never);
  };

  if (showForm) {
    return (
      <CitizenComplaintForm
        onCancel={() => setShowForm(false)}
        onSubmitted={(created) => {
          setShowForm(false);
          showAppDialog({
            title: 'Complaint Submitted',
            icon: 'circle-check',
            tone: 'info',
            message: `Reference ${created.referenceNumber} has been logged for review.`,
            primaryAction: { label: 'OK' },
          });
          void load('manual');
        }}
      />
    );
  }

  if (selected) {
    const timeline = selected.updates ?? [];
    return (
      <View style={[styles.screen, { backgroundColor: palette.bg }]}>
        <TransportTopBar
          title={`Complaint ${selected.referenceNumber}`}
          onBack={handleBack}
          rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
        />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <SurfaceCard>
            <View style={styles.rowBetween}>
              <Text style={[styles.title, { color: palette.text }]}>{selected.subject}</Text>
              <StatusBadge status={selected.status} />
            </View>
            <FactRow label="Reference" value={selected.referenceNumber} />
            <FactRow label="Category" value={selected.category.toUpperCase()} />
            {selected.reportedReference ? (
              <FactRow label="Reported Ref" value={selected.reportedReference} />
            ) : null}
            {selected.locationName ? (
              <FactRow label="Location" value={selected.locationName} />
            ) : null}
            <FactRow label="Submitted" value={formatDate(selected.submittedAt, true)} />
          </SurfaceCard>

          {selected.details ? (
            <SurfaceCard>
              <Text style={[styles.cardSubTitle, { color: palette.text }]}>Details</Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                {selected.details}
              </Text>
            </SurfaceCard>
          ) : null}

          <SurfaceCard>
            <Text style={[styles.cardSubTitle, { color: palette.text }]}>
              Status Updates ({timeline.length})
            </Text>
            {timeline.length === 0 ? (
              <Text style={[styles.body, { color: palette.textMuted }]}>
                Complaint received. An officer will review it shortly.
              </Text>
            ) : (
              timeline.map((u, idx) => (
                <View
                  key={`${u.status}-${idx}`}
                  style={[styles.updateItem, { borderTopColor: palette.divider }]}
                >
                  <View style={styles.rowBetween}>
                    <StatusBadge status={u.status} />
                    <Text style={[styles.dateText, { color: palette.textMuted }]}>
                      {formatDate(u.createdAt, true)}
                    </Text>
                  </View>
                  <Text style={[styles.body, { color: palette.textSecondary }]}>
                    {u.message}
                  </Text>
                </View>
              ))
            )}
          </SurfaceCard>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar
        title="My Transport Complaints"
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
        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: palette.accentFill }]}
          onPress={() => setShowForm(true)}
          activeOpacity={0.85}
        >
          <Plus size={18} color={palette.accentText} />
          <Text style={[styles.newBtnText, { color: palette.accentText }]}>
            File a New Transport Concern
          </Text>
        </TouchableOpacity>

        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load('initial')} />
        ) : null}

        {error ? (
          <InfoBanner
            title="Could not load complaints"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : null}

        {loading && complaints.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : complaints.length === 0 && !authNeeded ? (
          <SurfaceCard style={styles.emptyCard}>
            <MessageSquare size={28} color={palette.textMuted} />
            <Text style={[styles.title, { color: palette.text }]}>
              No transport complaints yet
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary, textAlign: 'center' }]}>
              Report PUV, franchise, terminal, parking, or violation concerns and track updates
              here.
            </Text>
            <TransportButton label="Report Concern" onPress={() => setShowForm(true)} />
          </SurfaceCard>
        ) : (
          complaints.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              onPress={() => {
                setSelected(item);
                void citizenTransportService
                  .getComplaint(item.id)
                  .then((full) => setSelected(full))
                  .catch(() => {});
              }}
            >
              <SurfaceCard>
                <View style={styles.rowBetween}>
                  <Text style={[styles.refCode, { color: palette.accent }]}>
                    {item.referenceNumber}
                  </Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={[styles.title, { color: palette.text }]}>{item.subject}</Text>
                <Text style={[styles.dateText, { color: palette.textMuted }]}>
                  {item.category.toUpperCase()} · {formatDate(item.submittedAt, true)}
                </Text>
                {item.latestUpdate ? (
                  <Text style={[styles.body, { color: palette.textSecondary }]} numberOfLines={2}>
                    {item.latestUpdate.message}
                  </Text>
                ) : null}
              </SurfaceCard>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  newBtn: {
    minHeight: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newBtnText: { fontSize: 13, fontWeight: '700' },
  centerBox: { paddingVertical: 32, alignItems: 'center' },
  emptyCard: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  refCode: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  cardSubTitle: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  dateText: { fontSize: 11 },
  updateItem: { borderTopWidth: 1, paddingTop: 10, gap: 6 },
});
