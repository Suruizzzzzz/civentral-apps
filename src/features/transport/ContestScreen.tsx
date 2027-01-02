import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { TransportAuthenticationError, transportRepository } from './repository';
import type { DriverTicketDetail, TicketServiceContext } from './types';
import { useAutoRefresh } from './use-auto-refresh';
import {
  DatePickerField,
  DocumentUploadField,
  FactRow,
  formatDate,
  formatRecordedValue,
  InfoBanner,
  InputField,
  StatusBadge,
  SurfaceCard,
  TmmAuthPromptCard,
  TransportButton,
  TransportTopBar,
} from './transportUi';

export function ContestScreen({
  ticketId,
  service = 'private_driver',
  operatorNumber,
}: { ticketId: string } & TicketServiceContext) {
  const router = useRouter();
  const { palette } = useTheme();
  const reqRef = useRef(0);

  const [ticket, setTicket] = useState<DriverTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [error, setError] = useState('');

  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [evidence, setEvidence] = useState<{
    uri: string;
    name: string;
    mimeType: string;
  } | null>(null);
  const [errors, setErrors] = useState<{ subject?: string; details?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [prefDate, setPrefDate] = useState('');
  const [prefTime, setPrefTime] = useState('09:00');
  const [reschedReason, setReschedReason] = useState('');
  const [reschedErr, setReschedErr] = useState('');
  const [reschedBusy, setReschedBusy] = useState(false);

  const serviceQuery =
    service === 'puv_driver'
      ? '?service=puv_driver'
      : service === 'operator'
        ? `?operator=${encodeURIComponent(operatorNumber || '')}`
        : '';
  const ticketPath =
    service === 'puv_driver'
      ? `/transport/puv-driver/tickets/${encodeURIComponent(ticketId)}`
      : service === 'operator'
        ? `/transport/puv/violations/${encodeURIComponent(ticketId)}${serviceQuery}`
        : `/transport/tickets/${encodeURIComponent(ticketId)}`;

  const load = useCallback(
    async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
      const req = ++reqRef.current;
      if (mode === 'initial') setLoading(true);
      else if (mode === 'manual') setRefreshing(true);
      try {
        const next = await transportRepository.getTicket(ticketId, {
          service,
          operatorNumber,
        });
        if (req !== reqRef.current) return;
        setTicket(next);
        setAuthNeeded(false);
        setError('');
      } catch (err) {
        if (req !== reqRef.current) return;
        if (err instanceof TransportAuthenticationError) {
          setAuthNeeded(true);
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to load contest details.',
          );
        }
      } finally {
        if (req === reqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [operatorNumber, service, ticketId],
  );

  useAutoRefresh(
    () => load('background'),
    !submitting && !rescheduleOpen && !subject && !details && !evidence && !authNeeded,
    true,
  );

  const chooseEvidence = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.82,
      });
      if (res.canceled || !res.assets[0]) return;
      const asset = res.assets[0];
      setEvidence({
        uri: asset.uri,
        name: asset.fileName || `contest-evidence-${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
      });
    } catch {
      showAppDialog({
        title: 'Photo Unavailable',
        icon: 'triangle-alert',
        tone: 'danger',
        message: 'Could not select supporting photo.',
        primaryAction: { label: 'OK' },
      });
    }
  };

  const handleSubmitContest = async () => {
    const nextErrs: { subject?: string; details?: string } = {};
    if (subject.trim().length < 5) {
      nextErrs.subject = 'Enter a short reason (at least 5 characters).';
    }
    if (details.trim().length < 30) {
      nextErrs.details = 'Explain your contest in at least 30 characters.';
    }
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    setSubmitting(true);
    try {
      const contest = await transportRepository.submitContest({
        ticketId,
        service,
        operatorNumber,
        subject: subject.trim(),
        details: details.trim(),
        evidence: evidence ?? undefined,
      });
      showAppDialog({
        title: 'Contest Filed',
        icon: 'circle-check',
        tone: 'info',
        message: `Reference ${contest.referenceNumber}. Payment actions are paused while under review.`,
        primaryAction: {
          label: 'View Ticket',
          onPress: () => router.replace(ticketPath as never),
        },
      });
    } catch (err) {
      showAppDialog({
        title: 'Contest Failed',
        icon: 'triangle-alert',
        tone: 'danger',
        message: err instanceof Error ? err.message : 'Unable to submit contest.',
        primaryAction: { label: 'OK' },
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(prefDate.trim()) || !/^\d{2}:\d{2}$/.test(prefTime.trim())) {
      setReschedErr('Select a preferred date and time (HH:MM).');
      return;
    }
    if (reschedReason.trim().length < 10) {
      setReschedErr('Explain why you need to reschedule (at least 10 characters).');
      return;
    }
    setReschedBusy(true);
    setReschedErr('');
    try {
      const request = await transportRepository.requestHearingReschedule({
        ticketId,
        service,
        operatorNumber,
        preferredHearingAt: `${prefDate.trim()}T${prefTime.trim()}`,
        reason: reschedReason.trim(),
      });
      setTicket((curr) =>
        curr?.contest
          ? { ...curr, contest: { ...curr.contest, rescheduleRequest: request } }
          : curr,
      );
      setRescheduleOpen(false);
      setReschedReason('');
      showAppDialog({
        title: 'Reschedule Requested',
        icon: 'circle-check',
        tone: 'info',
        message: 'Your current hearing schedule stays active until reviewed by an officer.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      setReschedErr(
        err instanceof Error ? err.message : 'Unable to request reschedule.',
      );
    } finally {
      setReschedBusy(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(ticketPath as never);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TransportTopBar
        title="Contest & Hearing"
        onBack={handleBack}
        rightAction={{ onPress: () => void load('manual'), busy: refreshing }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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
            title="Contest unavailable"
            message={error}
            tone="warning"
            actionLabel="Retry"
            onAction={() => void load('initial')}
          />
        ) : ticket?.contest ? (
          <>
            <SurfaceCard>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  Contest {ticket.contest.referenceNumber}
                </Text>
                <StatusBadge status={ticket.contest.status} />
              </View>
              <FactRow
                label="Ticket"
                value={formatRecordedValue(ticket.ticketNumber)}
              />
              <FactRow
                label="Plate Number"
                value={formatRecordedValue(ticket.plateNumber)}
              />
              <FactRow
                label="Hearing Schedule"
                value={
                  ticket.contest.hearingAt
                    ? formatDate(ticket.contest.hearingAt, true)
                    : 'Not scheduled yet'
                }
              />
              {ticket.contest.hearingLocation ? (
                <FactRow label="Hearing Location" value={ticket.contest.hearingLocation} />
              ) : null}
              {ticket.contest.decision ? (
                <FactRow label="Decision" value={ticket.contest.decision.toUpperCase()} />
              ) : null}
              {ticket.contest.decisionNotes ? (
                <FactRow label="Decision Notes" value={ticket.contest.decisionNotes} />
              ) : null}
            </SurfaceCard>

            {ticket.contest.status === 'hearing_scheduled' &&
            ticket.contest.rescheduleRequest?.status !== 'pending' ? (
              <TransportButton
                label="Request Hearing Reschedule"
                variant="secondary"
                onPress={() => setRescheduleOpen(true)}
              />
            ) : null}

            {ticket.contest.rescheduleRequest ? (
              <InfoBanner
                title={`Reschedule Request: ${ticket.contest.rescheduleRequest.status.toUpperCase()}`}
                message={
                  ticket.contest.rescheduleRequest.reviewNote ||
                  ticket.contest.rescheduleRequest.reason
                }
                tone="info"
              />
            ) : null}
          </>
        ) : ticket?.allowedActions.includes('contest') ? (
          <>
            <InfoBanner
              title={`Contest ${ticket.ticketNumber}`}
              message="Payment actions are paused once your formal contest is submitted for officer review."
              tone="info"
            />
            <SurfaceCard>
              <InputField
                label="Contest Subject *"
                value={subject}
                onChangeText={(t) => {
                  setSubject(t);
                  if (errors.subject) setErrors((e) => ({ ...e, subject: undefined }));
                }}
                placeholder="e.g., Vehicle was not at the reported location"
                error={errors.subject}
              />
              <InputField
                label="Detailed Explanation *"
                value={details}
                onChangeText={(t) => {
                  setDetails(t);
                  if (errors.details) setErrors((e) => ({ ...e, details: undefined }));
                }}
                placeholder="Provide full facts, dates, and supporting circumstances (min 30 chars)"
                multiline
                error={errors.details}
              />
              <DocumentUploadField
                label="Supporting Photo (optional)"
                required={false}
                file={
                  evidence
                    ? { uri: evidence.uri, name: evidence.name, type: evidence.mimeType }
                    : null
                }
                onChoose={() => void chooseEvidence()}
                onRemove={() => setEvidence(null)}
              />
            </SurfaceCard>
            <TransportButton
              label={submitting ? 'Submitting Contest...' : 'Submit Formal Contest'}
              onPress={() => void handleSubmitContest()}
              loading={submitting}
            />
          </>
        ) : (
          <InfoBanner
            title="Contest unavailable"
            message="This ticket is not currently eligible for a new contest."
            tone="info"
          />
        )}
      </ScrollView>

      <Modal
        visible={rescheduleOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRescheduleOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>
              Request Hearing Reschedule
            </Text>
            <DatePickerField
              label="Preferred Date *"
              value={prefDate}
              onChange={setPrefDate}
            />
            <InputField
              label="Preferred Time (HH:MM, 24h) *"
              value={prefTime}
              onChangeText={setPrefTime}
              placeholder="09:00"
            />
            <InputField
              label="Reason *"
              value={reschedReason}
              onChangeText={setReschedReason}
              placeholder="Why do you need a new hearing schedule?"
              multiline
            />
            {reschedErr ? <Text style={styles.errText}>{reschedErr}</Text> : null}
            <TransportButton
              label={reschedBusy ? 'Sending...' : 'Send Reschedule Request'}
              onPress={() => void handleReschedule()}
              loading={reschedBusy}
            />
            <TransportButton
              label="Cancel"
              variant="secondary"
              onPress={() => setRescheduleOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
  cardTitle: { fontSize: 15, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalSheet: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  errText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
});
