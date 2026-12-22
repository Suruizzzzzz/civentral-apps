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
import { isApprovedVerificationStatus } from '@/src/features/identity/verification/VerificationStatusGuards';
import {
  CitizenVerificationService,
  CitizenVerificationStatusResult,
} from '@/src/services/citizenVerificationService';

export const STATUS_CHANNEL_ID = 'civic-status-updates';
export const STATUS_SYNC_TASK_NAME = 'CIVENTRAL_STATUS_SYNC';

const SESSION_STORAGE_KEY = 'civentral_citizen_session';
const SNAPSHOT_KEY_PREFIX = 'civentral_status_snapshot_';
const NOTIF_PREF_KEY = 'civentral_pref_status_notifications';

export interface StatusSnapshot {
  verificationStatus: string | null;
  scholarApplicationStatus: string | null;
  scholarState: string | null;
  docReviewDone?: boolean;
  sscEvaluationDone?: boolean;
  grantStatus: string | null;
  renewalStatus: string | null;
}

export interface CheckTransitionsOptions {
  verificationResult?: CitizenVerificationStatusResult | null;
  dashboardData?: CitizenDashboardData | null;
}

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

export async function clearStatusNotificationSnapshots(citizenUserId?: number | null): Promise<void> {
  try {
    if (citizenUserId && citizenUserId > 0) {
      await AsyncStorage.removeItem(getSnapshotKey(citizenUserId));
      return;
    }
    const keys = await AsyncStorage.getAllKeys();
    const snapshotKeys = keys.filter((k) => k.startsWith(SNAPSHOT_KEY_PREFIX));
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

function isDocumentReviewCompleted(dash?: CitizenDashboardData | null, status?: string | null, state?: string | null): boolean {
  const timeline = dash?.process_timeline || [];
  const reviewItem = timeline.find((i) => {
    const k = (i.key || '').toLowerCase();
    const t = (i.title || '').toLowerCase();
    return k === 'review' || k === 'under_review' || t.includes('review');
  });
  if (reviewItem?.is_completed) return true;

  const normStatus = (status || '').trim().toLowerCase();
  if (
    ['ready for ssc', 'for evaluation', 'ssc evaluation', 'ssc evaluated', 'recommended', 'for final approval', 'endorsed'].includes(
      normStatus
    )
  ) {
    return true;
  }
  return isScholarshipAppApproved(status, state);
}

function isSscEvaluationCompleted(dash?: CitizenDashboardData | null, status?: string | null, state?: string | null): boolean {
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

async function presentStatusNotification(
  title: string,
  body: string,
  route: '/(tabs)/profile' | '/education/dashboard' | '/education/grant' | '/(tabs)/tracker?tab=action_needed'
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
  } catch (err) { console.warn("[HandledFallback]", err); }

  const hasExplicitVerif = options?.verificationResult !== undefined;
  const hasExplicitDash = options?.dashboardData !== undefined;
  const checkBoth = !hasExplicitVerif && !hasExplicitDash;

  const [verifRes, dashRes] = await Promise.all([
    hasExplicitVerif
      ? Promise.resolve(options?.verificationResult ?? null)
      : checkBoth
        ? CitizenVerificationService.getVerificationStatus(
            session.citizenUserId,
            session.email
          ).catch(() => null)
        : Promise.resolve(null),
    hasExplicitDash
      ? Promise.resolve(options?.dashboardData ?? null)
      : checkBoth
        ? fetchCitizenDashboard().catch(() => null)
        : Promise.resolve(null),
  ]);

  // Determine whether verification response actually reached the server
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
    : prevSnapshot?.docReviewDone ?? isDocumentReviewCompleted(null, prevSnapshot?.scholarApplicationStatus, prevSnapshot?.scholarState);

  const nextSscDone = dashRes
    ? isSscEvaluationCompleted(dashRes, nextAppStatus, nextScholarState)
    : prevSnapshot?.sscEvaluationDone ?? isSscEvaluationCompleted(null, prevSnapshot?.scholarApplicationStatus, prevSnapshot?.scholarState);

  const nextGrantStatus = dashRes
    ? dashRes.grant?.grant_status || dashRes.grant?.status || null
    : prevSnapshot?.grantStatus || null;

  const nextRenewalStatus = dashRes
    ? dashRes.renewal?.renewal_status || null
    : prevSnapshot?.renewalStatus || null;

  const nextSnapshot: StatusSnapshot = {
    verificationStatus: nextVerificationStatus,
    scholarApplicationStatus: nextAppStatus,
    scholarState: nextScholarState,
    docReviewDone: nextDocReviewDone,
    sscEvaluationDone: nextSscDone,
    grantStatus: nextGrantStatus,
    renewalStatus: nextRenewalStatus,
  };

  // Persist snapshot first (seed-on-first-run: if prevSnapshot is null, do not emit notifications)
  try {
    await AsyncStorage.setItem(snapKey, JSON.stringify(nextSnapshot));
  } catch (err) { console.warn("[HandledFallback]", err); }

  if (!prevSnapshot) {
    return;
  }

  // 1. Citizen Verification Approval transition
  if (verifReachable) {
    const wasVerifApproved = isApprovedVerificationStatus(prevSnapshot.verificationStatus);
    const nowVerifApproved = isCitizenVerifApproved(verifRes);
    if (!wasVerifApproved && nowVerifApproved) {
      await presentStatusNotification(
        'Citizen Verification Approved',
        'Your Civentral resident identity is verified. Your Digital QR ID is now ready.',
        '/(tabs)/profile'
      );
    }
  }

  // 2. Scholarship Milestone & Approval transitions
  if (dashRes) {
    const wasAppApproved = isScholarshipAppApproved(
      prevSnapshot.scholarApplicationStatus,
      prevSnapshot.scholarState
    );
    const nowAppApproved = isScholarshipAppApproved(nextAppStatus, nextScholarState);

    const wasDocReviewDone =
      prevSnapshot.docReviewDone ??
      isDocumentReviewCompleted(null, prevSnapshot.scholarApplicationStatus, prevSnapshot.scholarState);
    const nowDocReviewDone = nextDocReviewDone;

    const wasSscDone =
      prevSnapshot.sscEvaluationDone ??
      isSscEvaluationCompleted(null, prevSnapshot.scholarApplicationStatus, prevSnapshot.scholarState);
    const nowSscDone = nextSscDone;

    const wasGrantApproved = isGrantApproved(prevSnapshot.grantStatus);
    const nowGrantApproved = isGrantApproved(nextGrantStatus);

    const wasRenewalApproved = isRenewalApproved(prevSnapshot.renewalStatus);
    const nowRenewalApproved = isRenewalApproved(nextRenewalStatus);

    if (!wasAppApproved && nowAppApproved) {
      await presentStatusNotification(
        'Scholarship Approved — Next Step',
        'Congratulations! Your scholarship is approved. Go to Transactions → Action Needed to submit your enrollment requirements (COR/SOA) and receive your grant.',
        '/(tabs)/tracker?tab=action_needed'
      );
    } else if (!wasSscDone && nowSscDone) {
      await presentStatusNotification(
        'SSC Evaluation Complete',
        'SSC evaluation is complete. Check your updated scholarship status.',
        '/education/dashboard'
      );
    } else if (!wasDocReviewDone && nowDocReviewDone) {
      await presentStatusNotification(
        'Document Review Complete',
        'Your submitted documents have been reviewed. Open the app to check your application status.',
        '/education/dashboard'
      );
    } else if (!wasGrantApproved && nowGrantApproved) {
      await presentStatusNotification(
        'Scholarship Grant Approved',
        `Your scholarship grant status is now "${nextGrantStatus}".`,
        '/education/dashboard'
      );
    } else if (!wasRenewalApproved && nowRenewalApproved) {
      await presentStatusNotification(
        'Scholarship Renewal Approved',
        'Your scholarship renewal application has been approved.',
        '/education/dashboard'
      );
    }
  }
}

/**
 * Checks citizen verification and scholarship status transitions against the cached per-user snapshot
 * and fires native lock-screen/shade notifications when status transitions into Approved.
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
