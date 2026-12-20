import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system/legacy";
import { clearAllCachedData } from "@/src/utils/offlineCache";
import { FormDraftService } from "./form-draft-service";

export const SECURE_SESSION_KEY = "civentral_citizen_session";
export const TWO_FACTOR_PREF_KEY_PREFIX = "civentral_citizen_2fa_";

export interface StoredAuthSession {
  token: string;
  citizen_user_id: number;
  email?: string | null;
  user?: any;
  two_factor_enabled?: boolean;
  expires_at?: string | number | null;
}

export const AuthSessionStorage = {
  async readTwoFactorPreference(userId: number): Promise<"true" | "false" | null> {
    try {
      const val = await SecureStore.getItemAsync(`${TWO_FACTOR_PREF_KEY_PREFIX}${userId}`);
      if (val === "true" || val === "false") {
        return val;
      }
    } catch (err) {
      console.warn("[HandledFallback]", err);
    }
    return null;
  },

  async writeTwoFactorPreference(userId: number, enabled: boolean): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        `${TWO_FACTOR_PREF_KEY_PREFIX}${userId}`,
        enabled ? "true" : "false",
      );
    } catch (err) {
      console.warn("[HandledFallback]", err);
    }
  },

  async saveSession(session: StoredAuthSession): Promise<boolean> {
    if (!session.token || !session.citizen_user_id) {
      return false;
    }
    try {
      const payload = JSON.stringify({
        token: session.token,
        citizen_user_id: Number(session.citizen_user_id),
        email: session.email || null,
        two_factor_enabled: Boolean(session.two_factor_enabled),
        expires_at: session.expires_at || null,
      });
      await SecureStore.setItemAsync(SECURE_SESSION_KEY, payload);
      return true;
    } catch {
      return false;
    }
  },

  async readRawSession(): Promise<string | null> {
    return SecureStore.getItemAsync(SECURE_SESSION_KEY);
  },

  async clearSession(prevUserId: number | null): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(SECURE_SESSION_KEY);
    } catch (err) {
      console.warn("[HandledFallback]", err);
    }
    await Promise.allSettled([
      clearAllCachedData(),
      FormDraftService.clearAllDrafts(),
      import("./status-notification-service")
        .then((m) => m.clearStatusNotificationSnapshots(prevUserId))
        .catch(() => {}),
      import("../utils/trackerBadge")
        .then((m) => m.clearTrackerBadgeCache())
        .catch(() => {}),
      FileSystem.deleteAsync(`${FileSystem.documentDirectory || ""}civentral_docs/`, {
        idempotent: true,
      }).catch(() => {}),
    ]);
  },
};
