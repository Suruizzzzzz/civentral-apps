import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AuthService } from './auth-service';
import { TMM_API_BASE_URL } from './tmm-api-config';

const TMM_ACCESS_TOKEN_KEY = 'civentral.tmm.access_token';
const TMM_REFRESH_TOKEN_KEY = 'civentral.tmm.refresh_token';
const TMM_IDENTITY_KEY = 'civentral.tmm.identity';

export interface TmmSessionIdentity {
  citizen_user_id: number;
  email: string;
}

export interface TmmSession {
  accessToken: string;
  refreshToken?: string;
  user: TmmSessionIdentity & { first_name?: string; last_name?: string };
}

function getWebStorage(): Storage | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  return window.sessionStorage;
}

async function setItem(key: string, value: string): Promise<void> {
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  const webStorage = getWebStorage();
  if (webStorage) {
    return webStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

let pendingExchange: Promise<TmmSession> | null = null;

async function postTmmSessionExchange(
  body: Record<string, string>,
): Promise<{
  accessToken: string;
  refreshToken?: string;
  user: TmmSessionIdentity & { first_name?: string; last_name?: string };
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${TMM_API_BASE_URL}/mobile/auth/session.php`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const rawText = await response.text();
    let payload: {
      success?: boolean;
      message?: string;
      data?: {
        access_token?: string;
        token?: string;
        refresh_token?: string;
        user?: {
          citizen_user_id?: number;
          email?: string;
          first_name?: string;
          last_name?: string;
        };
      };
    };
    try {
      payload = JSON.parse(rawText);
    } catch {
      throw new Error(`Transport session endpoint returned an invalid response (HTTP ${response.status}).`);
    }

    const accessToken = payload.data?.access_token || payload.data?.token || '';
    const refreshToken = payload.data?.refresh_token;
    const user = payload.data?.user;

    if (!response.ok || !payload.success || !accessToken || !user?.citizen_user_id) {
      const msg = payload.message || 'Your Transport session could not be established. Please sign in again.';
      const err = new Error(msg) as Error & { authRejected?: boolean };
      err.authRejected = response.status === 400 || response.status === 401 || response.status === 403;
      throw err;
    }

    const identity: TmmSessionIdentity & { first_name?: string; last_name?: string } = {
      citizen_user_id: Number(user.citizen_user_id),
      email: user.email || '',
      first_name: user.first_name,
      last_name: user.last_name,
    };

    await TmmSessionService.saveSession(accessToken, refreshToken || body.refresh_token, {
      citizen_user_id: identity.citizen_user_id,
      email: identity.email,
    });

    return { accessToken, refreshToken, user: identity };
  } finally {
    clearTimeout(timer);
  }
}

export const TmmSessionService = {
  async saveSession(
    accessToken: string,
    refreshToken?: string,
    identity?: TmmSessionIdentity,
  ): Promise<void> {
    await setItem(TMM_ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      await setItem(TMM_REFRESH_TOKEN_KEY, refreshToken);
    }
    if (identity?.citizen_user_id && identity.citizen_user_id > 0) {
      await setItem(TMM_IDENTITY_KEY, JSON.stringify(identity));
    }
  },

  async getAccessToken(): Promise<string | null> {
    return getItem(TMM_ACCESS_TOKEN_KEY);
  },

  async getRefreshToken(): Promise<string | null> {
    return getItem(TMM_REFRESH_TOKEN_KEY);
  },

  async getIdentity(): Promise<TmmSessionIdentity | null> {
    const raw = await getItem(TMM_IDENTITY_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<TmmSessionIdentity>;
      if (
        typeof parsed.citizen_user_id === 'number' &&
        parsed.citizen_user_id > 0 &&
        typeof parsed.email === 'string'
      ) {
        return { citizen_user_id: parsed.citizen_user_id, email: parsed.email };
      }
    } catch {
      // Ignore corrupt cached identity
    }
    return null;
  },

  async hasActiveSession(): Promise<boolean> {
    const current = AuthService.getCurrentUser();
    if (current.isGuest) return false;
    const [access, identity] = await Promise.all([
      this.getAccessToken(),
      this.getIdentity(),
    ]);
    if (!access) return false;
    if (
      current.citizen_user_id &&
      identity?.citizen_user_id &&
      identity.citizen_user_id !== current.citizen_user_id
    ) {
      return false;
    }
    return true;
  },

  async clearSession(): Promise<void> {
    await Promise.allSettled([
      deleteItem(TMM_ACCESS_TOKEN_KEY),
      deleteItem(TMM_REFRESH_TOKEN_KEY),
      deleteItem(TMM_IDENTITY_KEY),
    ]);
  },

  async refreshSession(): Promise<TmmSession> {
    if (!pendingExchange) {
      pendingExchange = (async () => {
        const storedRefresh = await this.getRefreshToken();
        const coreToken = AuthService.getAuthToken();
        const tokenToExchange = storedRefresh || coreToken;
        if (!tokenToExchange) {
          const err = new Error('Sign in with your Civentral account to access Transport services.') as Error & {
            authRejected?: boolean;
          };
          err.authRejected = true;
          throw err;
        }
        try {
          return await postTmmSessionExchange({ refresh_token: tokenToExchange });
        } catch (error) {
          if ((error as { authRejected?: boolean })?.authRejected && storedRefresh) {
            await this.clearSession();
          }
          throw error;
        }
      })().finally(() => {
        pendingExchange = null;
      });
    }
    return pendingExchange;
  },

  async ensureSession(): Promise<string> {
    const current = AuthService.getCurrentUser();
    if (current.isGuest) {
      throw new Error('Sign in with a verified Civentral account to use this Transport service.');
    }

    const identity = await this.getIdentity();
    if (
      current.citizen_user_id &&
      identity?.citizen_user_id &&
      identity.citizen_user_id !== current.citizen_user_id
    ) {
      await this.clearSession();
    }

    const existing = await this.getAccessToken();
    if (existing) {
      return existing;
    }

    const renewed = await this.refreshSession();
    return renewed.accessToken;
  },

  async exchangeCredentials(identifier: string, password: string): Promise<TmmSession> {
    return postTmmSessionExchange({ identifier: identifier.trim(), password });
  },
};
