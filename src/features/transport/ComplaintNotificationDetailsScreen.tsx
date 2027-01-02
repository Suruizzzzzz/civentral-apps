import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { TmmMobileAuthenticationError } from '@/src/services/tmm-mobile-api';
import {
  citizenTransportService,
  type CitizenComplaint,
} from './citizen-transport-service';
import { useAutoRefresh } from './use-auto-refresh';
import {
  FactRow,
  formatDate,
  InfoBanner,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportTopBar,
} from './transportUi';

export function ComplaintNotificationDetailsScreen({
  complaintId,
}: {
  complaintId: string;
}) {
  const router = useRouter();
  const { palette } = useTheme();
  const [complaint, setComplaint] = useState<CitizenComplaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);
  const latestReq = useRef(0);

  const load = useCallback(async () => {
    if (!complaintId) {
      setError('This complaint link is incomplete.');
      setLoading(false);
      return;
    }
    const req = ++latestReq.current;
    try {
      const data = await citizenTransportService.getComplaint(complaintId);
      if (req !== latestReq.current) return;
      setComplaint(data);
      setAuthNeeded(false);
      setError('');
    } catch (err) {
      if (req !== latestReq.current) return;
      if (err instanceof TmmMobileAuthenticationError) {
        setAuthNeeded(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load complaint.');
      }
    } finally {
      if (req === latestReq.current) setLoading(false);
    }
  }, [complaintId]);

  useAutoRefresh(() => load(), Boolean(complaintId) && !authNeeded, true);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transport/citizen-service?service=complaints' as never);
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.bg }]}>
      <TransportTopBar title="Complaint Details" onBack={handleBack} />
      <ScrollView contentContainerStyle={styles.content}>
        {authNeeded ? (
          <TmmAuthPromptCard onAuthenticated={() => void load()} />
        ) : loading && !complaint ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.accent} />
          </View>
        ) : error && !complaint ? (
          <InfoBanner
            title="Complaint unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load()}
          />
        ) : complaint ? (
          <>
            <SurfaceCard>
              <View style={styles.row}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {complaint.subject}
                </Text>
                <StatusBadge status={complaint.status} />
              </View>
              <FactRow label="Reference" value={complaint.referenceNumber} />
              <FactRow label="Category" value={complaint.category.toUpperCase()} />
              <FactRow label="Submitted" value={formatDate(complaint.submittedAt, true)} />
            </SurfaceCard>
            {complaint.details ? (
              <SurfaceCard>
                <Text style={[styles.subTitle, { color: palette.text }]}>Details</Text>
                <Text style={[styles.body, { color: palette.textSecondary }]}>
                  {complaint.details}
                </Text>
              </SurfaceCard>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  subTitle: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
});
