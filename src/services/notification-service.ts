import { ApiClient } from './api-client';

export interface CivicAlert {
  id: string;
  title: string;
  body: string;
  category: 'Broadcast' | 'Domain Update' | 'Emergency Alert';
  timestamp: string;
  isRead: boolean;
}

export class NotificationService {
  /**
   * Fetch Real Citizen Notifications from PHP Backend API
   * Endpoint: /get-notifications.php
   */
  static async getCivicAlerts(identifier?: string): Promise<CivicAlert[]> {
    try {
      const endpoints = ['/notifications', '/get-notifications.php'];
      let response: Response | null = null;
      for (const ep of endpoints) {
        try {
          const res: Response = await ApiClient.post(
            ep,
            { email: identifier || '' },
            { subsystem: 'core', rawResponse: true, timeoutMs: 8000 }
          );
          if (res.ok) {
            response = res;
            break;
          }
        } catch (err) { console.warn("[HandledFallback]", err); }
      }

      if (!response) return [];

      const text = await response.text();
      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        return [];
      }

      if (json.status === 'success' && Array.isArray(json.data)) {
        return json.data.map((item: any) => ({
          id: item.notification_id || item.id || `ALT-${item.id}`,
          title: item.title || 'City Announcement',
          body: item.body || item.message || '',
          category: item.category || 'Broadcast',
          timestamp: item.timestamp || item.created_at || 'Just now',
          isRead: Boolean(item.is_read || item.isRead),
        }));
      }

      return [];
    } catch {
      return [];
    }
  }
}
