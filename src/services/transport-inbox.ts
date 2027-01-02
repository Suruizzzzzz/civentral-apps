import * as SecureStore from 'expo-secure-store';
import { transportRepository } from '@/src/features/transport/repository';
import type { TransportNotification } from '@/src/features/transport/types';
import { requestTmmMobile } from './tmm-mobile-api';

export interface TransportInboxAlert {
  id: string;
  title: string;
  body: string;
  category: 'Domain Update';
  timestamp: string;
  isRead: boolean;
  transportTicketId?: string;
  transportPuvDriverTicketId?: string;
  transportPuvDriverService?: boolean;
  transportComplaintId?: string;
  transportEventType?: string;
  transportPuvSubmissionId?: string;
  transportPuvTicketId?: string;
  transportPuvVehicleId?: string;
  transportPuvOperatorNumber?: string;
  transportFranchiseApplicationId?: string;
  transportFranchiseOperatorNumber?: string;
  transportFranchiseId?: string;
}

const LOCAL_READ_PREFIX = 'civentral_transport_inbox_reads_';

function accountKey(identifier?: string): string {
  return (identifier || 'anonymous').trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

async function getLocalReadIds(identifier?: string): Promise<Set<string>> {
  try {
    const raw = await SecureStore.getItemAsync(`${LOCAL_READ_PREFIX}${accountKey(identifier)}`);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

async function saveLocalReadIds(identifier: string | undefined, readIds: Set<string>): Promise<void> {
  try {
    await SecureStore.setItemAsync(
      `${LOCAL_READ_PREFIX}${accountKey(identifier)}`,
      JSON.stringify(Array.from(readIds).slice(-500)),
    );
  } catch {
    // Ignore storage failures
  }
}

export async function getTransportInbox(
  identifier?: string,
  requirePuvDriver = false,
): Promise<{ alerts: TransportInboxAlert[]; incomplete: boolean }> {
  const [driverResult, puvDriverResult] = await Promise.allSettled([
    transportRepository.getNotifications(),
    requestTmmMobile<TransportNotification[]>('/mobile/puv-driver/notifications.php'),
  ]);

  if (requirePuvDriver && puvDriverResult.status === 'rejected') {
    throw puvDriverResult.reason instanceof Error
      ? puvDriverResult.reason
      : new Error('PUV driver notifications are unavailable.');
  }

  if (driverResult.status === 'rejected' && puvDriverResult.status === 'rejected') {
    throw new Error('Transport notification services are unavailable.');
  }

  const puvAlerts: TransportInboxAlert[] =
    puvDriverResult.status === 'fulfilled'
      ? puvDriverResult.value.map((item) => ({
          id: `PUVD-${item.id}`,
          title: item.title,
          body: item.message,
          category: 'Domain Update',
          timestamp: item.createdAt,
          isRead: item.read,
          transportEventType: item.eventType,
          transportPuvDriverTicketId: item.puvDriverTicketId,
          transportPuvDriverService: item.puvDriverService,
        }))
      : [];

  const transportAlerts: TransportInboxAlert[] =
    driverResult.status === 'fulfilled'
      ? driverResult.value.map((item) => ({
          id: `TMM-${item.id}`,
          title: item.title,
          body: item.message,
          category: 'Domain Update',
          timestamp: item.createdAt,
          isRead: item.read,
          transportTicketId: item.ticketId,
          transportComplaintId: item.complaintId,
          transportEventType: item.eventType,
          transportPuvSubmissionId: item.puvSubmissionId,
          transportPuvTicketId: item.puvTicketId,
          transportPuvVehicleId: item.puvVehicleId,
          transportPuvOperatorNumber: item.puvOperatorNumber,
          transportFranchiseApplicationId: item.franchiseApplicationId,
          transportFranchiseOperatorNumber: item.franchiseOperatorNumber,
          transportFranchiseId: item.franchiseId,
        }))
      : [];

  const readIds = await getLocalReadIds(identifier);
  const combined = [...puvAlerts, ...transportAlerts].map((item) =>
    readIds.has(item.id) ? { ...item, isRead: true } : item,
  );

  return {
    alerts: combined,
    incomplete:
      driverResult.status === 'rejected' || puvDriverResult.status === 'rejected',
  };
}

export async function markTransportNotificationRead(
  notificationId: string,
  identifier?: string,
): Promise<void> {
  if (notificationId.startsWith('PUVD-')) {
    await requestTmmMobile('/mobile/puv-driver/notifications.php', {
      method: 'POST',
      body: JSON.stringify({ notification_id: notificationId.slice(5) }),
    });
  } else if (notificationId.startsWith('TMM-')) {
    await transportRepository.markNotificationRead(notificationId.slice(4));
  }

  const readIds = await getLocalReadIds(identifier);
  readIds.add(notificationId);
  await saveLocalReadIds(identifier, readIds);
}

export async function markAllTransportNotificationsRead(
  alerts: TransportInboxAlert[],
  identifier?: string,
): Promise<void> {
  const unread = alerts.filter((a) => !a.isRead);
  if (unread.length === 0) return;
  const results = await Promise.allSettled(
    unread.map((a) => markTransportNotificationRead(a.id, identifier)),
  );
  if (results.some((r) => r.status === 'rejected')) {
    throw new Error('Some transport notifications could not be marked as read.');
  }
}
