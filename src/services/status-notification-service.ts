import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import {
  CitizenDashboardData,
  fetchCitizenDashboard,
} from '@/src/features/education/dashboard/api/scholarshipDashboardApi';
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
} from '@/src/features/education/grant/api/grantApi';
import {
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from '@/src/features/education/grant/api/grantReleaseApi';
import {
  CitizenRenewalOverviewData,
  fetchCitizenRenewalOverview,
} from '@/src/features/education/renewal/api/renewalApi';
import { isApprovedVerificationStatus } from '@/src/features/identity/verification/VerificationStatusGuards';
import {
  CitizenVerificationService,
  CitizenVerificationStatusResult,
} from '@/src/services/citizenVerificationService';
import { refreshActionNeededBadgeCount } from '@/src/utils/trackerBadge';

export const STATUS_CHANNEL_ID = 'civic-status-updates';
export const STATUS_SYNC_TASK_NAME = 'CIVENTRAL_STATUS_SYNC';

const SESSION_STORAGE_KEY = 'civentral_citizen_session';
const SNAPSHOT_KEY_PREFIX = 'civentral_status_snapshot_';
const EVENT_LOG_KEY_PREFIX = 'civentral_status_notif_events_';
const NOTIF_PREF_KEY = 'civentral_pref_status_notifications';
const MAX_STORED_EVENTS = 150;

export interface StatusSnapshot {
  verificationStatus: string | null;
  scholarApplicationStatus: string | null;
  scholarState: string | null;
  docReviewDone?: boolean;
  sscEvaluationDone?: boolean;
  grantStatus: string | null;
  grantActionRequired?: boolean;
  grantReleaseReadyKey?: string | null;
  renewalStatus: string | null;
}

export interface CheckTransitionsOptions {
  verificationResult?: CitizenVerificationStatusResult | null;
  dashboardData?: CitizenDashboardData | null;
  grantOverview?: CitizenGrantOverviewData | null;
  grantReleases?: CitizenGrantReleaseItem[] | null;
  renewalOverview?: CitizenRenewalOverviewData | null;
}

type NotificationRoute =
  | '/(tabs)/profile'
  | '/education/dashboard'
  | '/education/grant'
  | '/(tabs)/tracker?tab=action_needed';

// Initialize notification handler (call from app layout useEffect to avoid top-level native module access)
export function initNotificationHandler(): void {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (err) {
    console.warn('[StatusNotifications] Failed to set notification handler:', err);
  }
}

let inFlightCheck: Promise<void> | null = null;
let channelInitialized = false;
const emittedEventsCache = new Map<number, Set<string>>();

/**
 * Ensures the high-importance Android notification channel exists for lock-screen & shade alerts.
 */
export async function ensureStatusNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelInitialized) return;
  try {
    await Notifications.setNotificationChannelAsync(STATUS_CHANNEL_ID, {
      name: 'Citizen & Scholarship Status',
      description: 'Alerts when your Citizen ID or Scholarship application is approved.',
      importance: AndroidImportance.HIGH,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#176B87',
      enableVibrate: true,
      enableLights: true,
      showBadge: true,
    });
    channelInitialized = true;
  } catch (err) {
    console.warn('[StatusNotifications] Failed to set Android channel:', err);
  }
}

export async function getStatusNotificationsEnabled(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(NOTIF_PREF_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export async function setStatusNotificationsEnabled(enabled: boolean): Promise<boolean> {
  try {
    await AsyncStorage.setItem(NOTIF_PREF_KEY, enabled ? 'true' : 'false');
    if (enabled) {
      await requestStatusNotificationPermissions();
      await registerStatusBackgroundTask();
    } else {
      await unregisterStatusBackgroundTask();
    }
    return true;
  } catch (err) {
    console.warn('[StatusNotifications] Failed to persist preference:', err);
    return false;
  }
}

export async function requestStatusNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureStatusNotificationChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (err) {
    console.warn('[StatusNotifications] Permission request error:', err);
    return false;
  }
}

async function readStoredSession(): Promise<{
  token: string;
  citizenUserId: number;
  email: string | null;
} | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.citizen_user_id) return null;
    if (parsed.expires_at) {
      const exp = new Date(parsed.expires_at).getTime();
      if (!isNaN(exp) && Date.now() >= exp) return null;
    }
    return {
      token: String(parsed.token),
      citizenUserId: Number(parsed.citizen_user_id),
      email: parsed.email ? String(parsed.email) : null,
    };
  } catch {
    return null;
  }
}

function getSnapshotKey(citizenUserId: number): string {
  return `${SNAPSHOT_KEY_PREFIX}${citizenUserId}`;
}

function getEventLogKey(citizenUserId: number): string {
  return `${EVENT_LOG_KEY_PREFIX}${citizenUserId}`;
}

async function loadEmittedEvents(citizenUserId: number): Promise<Set<string>> {
  const existing = emittedEventsCache.get(citizenUserId);
  if (existing) {
    return existing;
  }
  const loaded = new Set<string>();
  try {
    const raw = await AsyncStorage.getItem(getEventLogKey(citizenUserId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item) {
            loaded.add(item);
          }
        }
      }
    }
  } catch {
    // Non-blocking fallback
  }
  emittedEventsCache.set(citizenUserId, loaded);
  return loaded;
}

async function persistEmittedEvents(citizenUserId: number, events: Set<string>): Promise<void> {
  const trimmed = Array.from(events).slice(-MAX_STORED_EVENTS);
  const nextSet = new Set(trimmed);
  emittedEventsCache.set(citizenUserId, nextSet);
  try {
    await AsyncStorage.setItem(getEventLogKey(citizenUserId), JSON.stringify(trimmed));
  } catch {
    // Non-blocking persistence error
  }
}

export async function clearStatusNotificationSnapshots(citizenUserId?: number | null): Promise<void> {
  try {
    if (citizenUserId && citizenUserId > 0) {
      emittedEventsCache.delete(citizenUserId);
      await AsyncStorage.multiRemove([
        getSnapshotKey(citizenUserId),
        getEventLogKey(citizenUserId),
      ]);
      return;
    }
    emittedEventsCache.clear();
    const keys = await AsyncStorage.getAllKeys();
    const snapshotKeys = keys.filter(
      (k) => k.startsWith(SNAPSHOT_KEY_PREFIX) || k.startsWith(EVENT_LOG_KEY_PREFIX)
    );
    if (snapshotKeys.length > 0) {
      await AsyncStorage.multiRemove(snapshotKeys);
    }
  } catch (err) {
    console.warn('[StatusNotifications] Failed to clear snapshots:', err);
  }
}

function isCitizenVerifApproved(res?: CitizenVerificationStatusResult | null): boolean {
  if (!res) return false;
  return Boolean(
    res.is_verified === true || isApprovedVerificationStatus(res.verification_status)
  );
}

function isDocumentReviewCompleted(
  dash?: CitizenDashboardData | null,
  status?: string | null,
  state?: string | null
): boolean {
  const timeline = dash?.process_timeline || [];
  const reviewItem = timeline.find((i) => {
    const k = (i.key || '').toLowerCase();
    const t = (i.title || '').toLowerCase();
    return k === 'review' || k === 'under_review' || t.includes('review');
  });
  if (reviewItem?.is_completed) return true;

  const normStatus = (status || '').trim().toLowerCase();
  if (
    [
      'ready for ssc',
      'for evaluation',
      'ssc evaluation',
      'ssc evaluated',
      'recommended',
      'for final approval',
      'endorsed',
    ].includes(normStatus)
  ) {
    return true;
  }
  return isScholarshipAppApproved(status, state);
}

function isSscEvaluationCompleted(
  dash?: CitizenDashboardData | null,
  status?: string | null,
  state?: string | null
): boolean {
  const timeline = dash?.process_timeline || [];
  const sscItem = timeline.find((i) => {
    const k = (i.key || '').toLowerCase();
    const t = (i.title || '').toLowerCase();
    return k.includes('ssc') || t.includes('ssc');
  });
  if (sscItem?.is_completed) return true;

  const normStatus = (status || '').trim().toLowerCase();
  if (['ssc evaluated', 'recommended', 'for final approval', 'endorsed'].includes(normStatus)) {
    return true;
  }
  return isScholarshipAppApproved(status, state);
}

function isScholarshipAppApproved(status?: string | null, state?: string | null): boolean {
  const normStatus = (status || '').trim().toLowerCase();
  const statusApproved =
    normStatus === 'approved' ||
    normStatus === 'post-approval' ||
    normStatus === 'completed';
  const stateApproved =
    state === 'SCHOLAR_WITHOUT_GRANT' ||
    state === 'ACTIVE_SCHOLAR' ||
    state === 'ACTIVE_GRANT';
  return statusApproved || stateApproved;
}

function isGrantApproved(grantStatus?: string | null): boolean {
  const norm = (grantStatus || '').trim().toLowerCase();
  return norm === 'approved for payroll' || norm === 'disbursed' || norm === 'approved';
}

function isRenewalApproved(renewalStatus?: string | null): boolean {
  const norm = (renewalStatus || '').trim().toLowerCase();
  return norm === 'approved' || norm === 'completed';
}

function extractReadyGrantRelease(
  releases?: CitizenGrantReleaseItem[] | null
): { key: string; code: string; claimStatus: string } | null {
  if (!Array.isArray(releases)) return null;
  for (const rel of releases) {
    const relStatus = String(rel.release_status || '').trim();
    for (const comp of rel.components || []) {
      const f2fStatus = String(comp.f2f_schedule?.claim_status || '').trim();
      const effectiveStatus = f2fStatus || String(comp.component_status || relStatus).trim();
      const lower = effectiveStatus.toLowerCase();
      if (lower === 'ready for claim' || lower === 'scheduled') {
        const code = rel.release_code || `REL-${rel.grant_release_id || comp.component_id}`;
        return {
          key: `${code}:${effectiveStatus}`,
          code,
          claimStatus: effectiveStatus,
        };
      }
    }
    const relLower = relStatus.toLowerCase();
    if (relLower === 'ready for claim' || relLower === 'scheduled') {
      const code = rel.release_code || `REL-${rel.grant_release_id || ''}`;
      return {
        key: `${code}:${relStatus}`,
        code,
        claimStatus: relStatus,
      };
    }
  }
  return null;
}

async function presentStatusNotification(
  title: string,
  body: string,
  route: NotificationRoute
): Promise<void> {
  try {
    if (Platform.OS === 'web') return;
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return;

    await ensureStatusNotificationChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { route },
      },
      trigger:
        Platform.OS === 'android'
          ? { channelId: STATUS_CHANNEL_ID }
          : null,
    });
  } catch (err) {
    console.warn('[StatusNotifications] Failed to schedule notification:', err);
  }
}

async function emitDedupedNotification(
  citizenUserId: number,
  emittedEvents: Set<string>,
  eventKey: string,
  title: string,
  body: string,
  route: NotificationRoute
): Promise<boolean> {
  if (emittedEvents.has(eventKey)) {
    return false;
  }
  emittedEvents.add(eventKey);
  await persistEmittedEvents(citizenUserId, emittedEvents);
  await presentStatusNotification(title, body, route);
  return true;
}

async function runStatusTransitionCheck(options?: CheckTransitionsOptions): Promise<void> {
  const enabled = await getStatusNotificationsEnabled();
  if (!enabled) return;

  const session = await readStoredSession();
  if (!session) return;

  const snapKey = getSnapshotKey(session.citizenUserId);
  let prevSnapshot: StatusSnapshot | null = null;
  try {
    const rawSnap = await AsyncStorage.getItem(snapKey);
    if (rawSnap) {
      prevSnapshot = JSON.parse(rawSnap) as StatusSnapshot;
    }
  } catch (err) {
    console.warn('[HandledFallback]', err);
  }

  const emittedEvents = await loadEmittedEvents(session.citizenUserId);

  const hasAnyExplicit = Boolean(
    options &&
      (options.verificationResult !== undefined ||
        options.dashboardData !== undefined ||
        options.grantOverview !== undefined ||
        options.grantReleases !== undefined ||
        options.renewalOverview !== undefined)
  );
  const fetchFullLifecycle = !hasAnyExplicit;

  const [verifRes, dashRes, grantOverRes, grantRelRes, renewalOverRes] = await Promise.all([
    options?.verificationResult !== undefined
      ? Promise.resolve(options.verificationResult ?? null)
      : fetchFullLifecycle
        ? CitizenVerificationService.getVerificationStatus(
            session.citizenUserId,
            session.email
          ).catch(() => null)
        : Promise.resolve(null),
    options?.dashboardData !== undefined
      ? Promise.resolve(options.dashboardData ?? null)
      : fetchFullLifecycle
        ? fetchCitizenDashboard().catch(() => null)
        : Promise.resolve(null),
    options?.grantOverview !== undefined
      ? Promise.resolve(options.grantOverview ?? null)
      : fetchFullLifecycle
        ? fetchCitizenGrantOverview().catch(() => null)
        : Promise.resolve(null),
    options?.grantReleases !== undefined
      ? Promise.resolve(options.grantReleases ?? null)
      : fetchFullLifecycle
        ? fetchCitizenGrantReleases().catch(() => null)
        : Promise.resolve(null),
    options?.renewalOverview !== undefined
      ? Promise.resolve(options.renewalOverview ?? null)
      : fetchFullLifecycle
        ? fetchCitizenRenewalOverview().catch(() => null)
        : Promise.resolve(null),
  ]);

  const verifReachable = Boolean(
    verifRes &&
      !(
        verifRes.verification_status === 'Not_Submitted' &&
        !verifRes.data &&
        typeof verifRes.message === 'string' &&
        verifRes.message.includes('Unable to reach')
      )
  );

  const nextVerificationStatus = verifReachable
    ? verifRes?.is_verified
      ? 'Approved'
      : verifRes?.verification_status || prevSnapshot?.verificationStatus || null
    : prevSnapshot?.verificationStatus || null;

  const nextAppStatus = dashRes
    ? dashRes.application?.application_status ||
      dashRes.scholar?.scholar_status ||
      null
    : prevSnapshot?.scholarApplicationStatus || null;

  const nextScholarState = dashRes
    ? dashRes.state || null
    : prevSnapshot?.scholarState || null;

  const nextDocReviewDone = dashRes
    ? isDocumentReviewCompleted(dashRes, nextAppStatus, nextScholarState)
    : prevSnapshot?.docReviewDone ??
      isDocumentReviewCompleted(
        null,
        prevSnapshot?.scholarApplicationStatus,
        prevSnapshot?.scholarState
      );

  const nextSscDone = dashRes
    ? isSscEvaluationCompleted(dashRes, nextAppStatus, nextScholarState)
    : prevSnapshot?.sscEvaluationDone ??
      isSscEvaluationCompleted(
        null,
        prevSnapshot?.scholarApplicationStatus,
        prevSnapshot?.scholarState
      );

  const grantApp = grantOverRes?.application || null;
  const grantOverviewStatus = grantApp?.grant_status || null;
  const nextGrantStatus = grantOverRes
    ? grantOverviewStatus || dashRes?.grant?.grant_status || dashRes?.grant?.status || null
    : dashRes
      ? dashRes.grant?.grant_status || dashRes.grant?.status || null
      : prevSnapshot?.grantStatus || null;

  const nextGrantActionRequired = grantOverRes
    ? Boolean(
        grantOverRes.eligible &&
          (!grantOverRes.has_existing_application ||
            grantOverviewStatus === 'Draft' ||
            grantOverviewStatus === 'For Compliance')
      )
    : dashRes
      ? dashRes.state === 'SCHOLAR_WITHOUT_GRANT' || Boolean(prevSnapshot?.grantActionRequired)
      : Boolean(prevSnapshot?.grantActionRequired);

  const readyRelease = grantRelRes ? extractReadyGrantRelease(grantRelRes) : null;
  const nextGrantReleaseReadyKey = grantRelRes
    ? readyRelease?.key || null
    : prevSnapshot?.grantReleaseReadyKey || null;

  const effectiveRenewal = renewalOverRes?.renewal || dashRes?.renewal || null;
  const hasRenewalData = Boolean(renewalOverRes || dashRes);
  const nextRenewalStatus = hasRenewalData
    ? effectiveRenewal?.renewal_status || null
    : prevSnapshot?.renewalStatus || null;

  const nextSnapshot: StatusSnapshot = {
    verificationStatus: nextVerificationStatus,
    scholarApplicationStatus: nextAppStatus,
    scholarState: nextScholarState,
    docReviewDone: nextDocReviewDone,
    sscEvaluationDone: nextSscDone,
    grantStatus: nextGrantStatus,
    grantActionRequired: nextGrantActionRequired,
    grantReleaseReadyKey: nextGrantReleaseReadyKey,
    renewalStatus: nextRenewalStatus,
  };

  // Persist snapshot first (seed-on-first-run: if prevSnapshot is null, do not emit historical notifications)
  try {
    await AsyncStorage.setItem(snapKey, JSON.stringify(nextSnapshot));
  } catch (err) {
    console.warn('[HandledFallback]', err);
  }

  if (!prevSnapshot) {
    return;
  }

  const appRefId = dashRes?.application?.application_id || dashRes?.scholar?.scholar_id || session.citizenUserId;
  const grantRefId =
    grantApp?.grant_application_id ||
    dashRes?.grant?.grant_application_id ||
    grantOverRes?.scholar?.scholar_id ||
    appRefId;
  const grantPeriodKey = grantApp?.academic_period_id || grantOverRes?.current_academic_period?.academic_period_id || 'current';
  const renewalRefId = effectiveRenewal?.renewal_id || dashRes?.renewal?.renewal_id || session.citizenUserId;

  // 1. Citizen Verification Approval transition
  if (verifReachable) {
    const wasVerifApproved = isApprovedVerificationStatus(prevSnapshot.verificationStatus);
    const nowVerifApproved = isCitizenVerifApproved(verifRes);
    if (!wasVerifApproved && nowVerifApproved) {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `verif:approved:${session.citizenUserId}`,
        'Citizen Verification Approved',
        'Your Civentral resident identity is verified. Your Digital QR ID is now ready.',
        '/(tabs)/profile'
      );
    }
  }

  // 2. Grant Compliance Requested (Flagged COR / SOA)
  const isGrantComplianceNow =
    Boolean(grantOverRes || dashRes) &&
    nextGrantStatus === 'For Compliance' &&
    prevSnapshot.grantStatus !== 'For Compliance';
  if (isGrantComplianceNow) {
    await emitDedupedNotification(
      session.citizenUserId,
      emittedEvents,
      `grant:compliance:${grantRefId}:${grantApp?.submitted_at || 'flag'}`,
      'Grant Document Action Needed',
      'Your scholarship grant submission requires an updated document. Go to Transactions → Action Needed to re-upload.',
      '/(tabs)/tracker?tab=action_needed'
    );
  }

  // 3. Scholarship Approved / Grant Requirements Needed
  const wasAppApproved = isScholarshipAppApproved(
    prevSnapshot.scholarApplicationStatus,
    prevSnapshot.scholarState
  );
  const nowAppApproved = isScholarshipAppApproved(nextAppStatus, nextScholarState);
  const becameGrantActionRequired =
    !isGrantComplianceNow &&
    nextGrantActionRequired &&
    !prevSnapshot.grantActionRequired;

  if ((!wasAppApproved && nowAppApproved) || becameGrantActionRequired) {
    const appEventKey = `app:approved:${appRefId}`;
    const grantReqEventKey = `grant:requirements:${grantRefId}:${grantPeriodKey}`;
    if (nextGrantActionRequired) {
      emittedEvents.add(appEventKey);
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        grantReqEventKey,
        'Scholarship Approved — Requirements Needed',
        'Congratulations! Your scholarship is approved. Go to Transactions → Action Needed to upload your COR/SOA and receive your grant.',
        '/(tabs)/tracker?tab=action_needed'
      );
    } else if (!wasAppApproved && nowAppApproved) {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        appEventKey,
        'Scholarship Approved — Next Step',
        'Congratulations! Your scholarship is approved. Go to Transactions → Action Needed to submit your enrollment requirements (COR/SOA) and receive your grant.',
        '/(tabs)/tracker?tab=action_needed'
      );
    }
  } else if (dashRes && !nowAppApproved) {
    const wasDocReviewDone =
      prevSnapshot.docReviewDone ??
      isDocumentReviewCompleted(
        null,
        prevSnapshot.scholarApplicationStatus,
        prevSnapshot.scholarState
      );
    const wasSscDone =
      prevSnapshot.sscEvaluationDone ??
      isSscEvaluationCompleted(
        null,
        prevSnapshot.scholarApplicationStatus,
        prevSnapshot.scholarState
      );

    if (!wasSscDone && nextSscDone) {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `app:ssc:${appRefId}`,
        'SSC Evaluation Complete',
        'SSC evaluation is complete. Check your updated scholarship status.',
        '/education/dashboard'
      );
    } else if (!wasDocReviewDone && nextDocReviewDone) {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `app:doc_review:${appRefId}`,
        'Document Review Complete',
        'Your submitted documents have been reviewed. Open the app to check your application status.',
        '/education/dashboard'
      );
    }
  }

  // 4. Grant Release Ready for Claim / Scheduled
  if (
    readyRelease &&
    readyRelease.key !== prevSnapshot.grantReleaseReadyKey
  ) {
    const isClaimReady = readyRelease.claimStatus.toLowerCase() === 'ready for claim';
    await emitDedupedNotification(
      session.citizenUserId,
      emittedEvents,
      `grant:release:${readyRelease.key}`,
      isClaimReady ? 'Scholarship Grant Ready for Claim' : 'Scholarship Grant Release Scheduled',
      isClaimReady
        ? `Release ${readyRelease.code} is ready for claim. Open Transactions → Action Needed to view your claim voucher.`
        : `Release ${readyRelease.code} has been scheduled. Check your release schedule in Transactions.`,
      '/(tabs)/tracker?tab=action_needed'
    );
  }

  // 5. Grant Approved / Disbursed
  const wasGrantApproved = isGrantApproved(prevSnapshot.grantStatus);
  const nowGrantApproved = isGrantApproved(nextGrantStatus);
  if (!wasGrantApproved && nowGrantApproved) {
    await emitDedupedNotification(
      session.citizenUserId,
      emittedEvents,
      `grant:status:${grantRefId}:${nextGrantStatus}`,
      'Scholarship Grant Approved',
      `Your scholarship grant status is now "${nextGrantStatus}".`,
      '/education/dashboard'
    );
  }

  // 6. Renewal Action / Approval transitions
  if (hasRenewalData && nextRenewalStatus && nextRenewalStatus !== prevSnapshot.renewalStatus) {
    const normRen = nextRenewalStatus.trim().toLowerCase();
    if (normRen === 'for compliance' || normRen === 'returned') {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `renewal:action:${renewalRefId}:${normRen}:${effectiveRenewal?.submitted_at || ''}`,
        'Scholarship Renewal Action Needed',
        `Your scholarship renewal is marked "${nextRenewalStatus}". Open Transactions → Action Needed to review requirements.`,
        '/(tabs)/tracker?tab=action_needed'
      );
    } else if (normRen === 'for certificate') {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `renewal:certificate:${renewalRefId}:${normRen}`,
        'Renewal Approved for Certificate',
        'Your scholarship renewal passed review and is queued for certificate issuance.',
        '/education/dashboard'
      );
    } else if (!isRenewalApproved(prevSnapshot.renewalStatus) && isRenewalApproved(nextRenewalStatus)) {
      await emitDedupedNotification(
        session.citizenUserId,
        emittedEvents,
        `renewal:approved:${renewalRefId}:${normRen}`,
        'Scholarship Renewal Approved',
        'Your scholarship renewal application has been approved.',
        '/education/dashboard'
      );
    }
  }
}

/**
 * Checks citizen verification and scholarship status transitions against the cached per-user snapshot
 * and fires native lock-screen/shade notifications when status transitions into actionable/approved states.
 */
export function checkAndNotifyStatusTransitions(
  options?: CheckTransitionsOptions
): Promise<void> {
  if (inFlightCheck) {
    return inFlightCheck;
  }
  inFlightCheck = runStatusTransitionCheck(options)
    .catch((err) => {
      console.warn('[StatusNotifications] Transition check error:', err);
    })
    .finally(() => {
      inFlightCheck = null;
    });
  return inFlightCheck;
}

/**
 * Runs app-level scholarship/grant/renewal notification check and refreshes the Transaction tab badge.
 */
export async function syncScholarshipLifecycleState(
  options?: CheckTransitionsOptions
): Promise<void> {
  const session = await readStoredSession();
  if (!session) return;

  await Promise.all([
    checkAndNotifyStatusTransitions(options),
    refreshActionNeededBadgeCount(
      options?.grantOverview !== undefined ? { grantOverview: options.grantOverview } : undefined
    ).catch(() => 0),
  ]);
}

// Top-level background task definition (must run at module scope for WorkManager / BGTaskScheduler)
if (Platform.OS !== 'web' && !TaskManager.isTaskDefined(STATUS_SYNC_TASK_NAME)) {
  try {
    TaskManager.defineTask(STATUS_SYNC_TASK_NAME, async () => {
      try {
        await checkAndNotifyStatusTransitions();
        return BackgroundTask.BackgroundTaskResult.Success;
      } catch {
        return BackgroundTask.BackgroundTaskResult.Failed;
      }
    });
  } catch (err) {
    console.warn('[StatusNotifications] Failed to define background task:', err);
  }
}

export async function registerStatusBackgroundTask(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const enabled = await getStatusNotificationsEnabled();
    if (!enabled) return;

    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Restricted) {
      return;
    }

    const isRegistered = await TaskManager.isTaskRegisteredAsync(STATUS_SYNC_TASK_NAME);
    if (!isRegistered) {
      await BackgroundTask.registerTaskAsync(STATUS_SYNC_TASK_NAME, {
        minimumInterval: 15,
      });
    }
  } catch (err) {
    console.warn('[StatusNotifications] Background task registration skipped:', err);
  }
}

export async function unregisterStatusBackgroundTask(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(STATUS_SYNC_TASK_NAME);
    if (isRegistered) {
      await BackgroundTask.unregisterTaskAsync(STATUS_SYNC_TASK_NAME);
    }
  } catch (err) {
    console.warn('[StatusNotifications] Background task unregister error:', err);
  }
}
