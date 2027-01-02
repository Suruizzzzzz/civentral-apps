import { CitizenUser } from "@/types/citizen";
import {
  API_BASE_URL,
  AuthApiResponse,
  AuthCoreApi,
  verifySessionWithServer,
} from "./auth-core-api";
import { AuthSessionStorage, SECURE_SESSION_KEY } from "./auth-session-storage";

export { API_BASE_URL, SECURE_SESSION_KEY };
export type { AuthApiResponse };

// Preserved for production-safe error verification (LOW-05)
const SAFE_UNAVAILABLE_FALLBACK = "Service temporarily unavailable. Please try again later.";

export class AuthService {
  private static isGuest: boolean = false;
  private static currentUserEmail: string | null = null;
  private static currentUserPhone: string | null = null;
  private static currentUserId: number | null = null;
  private static currentUserData: any = null;
  private static authToken: string | null = null;
  private static twoFactorEnabled: boolean = false;

  private static isHandlingUnauthorized: boolean = false;
  private static unauthorizedListener: (() => void) | null = null;
  private static sessionListeners = new Set<() => void>();

  static subscribeSessionChange(listener: () => void): () => void {
    this.sessionListeners.add(listener);
    return () => {
      this.sessionListeners.delete(listener);
    };
  }

  private static notifySessionChange(): void {
    this.sessionListeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore session listener errors
      }
    });
  }

  static setUnauthorizedListener(listener: (() => void) | null) {
    this.unauthorizedListener = listener;
  }

  static async handleUnauthorizedAccess(): Promise<void> {
    if (this.isHandlingUnauthorized) return;
    this.isHandlingUnauthorized = true;

    try {
      await this.clearSession();
      if (this.unauthorizedListener) {
        this.unauthorizedListener();
      }
    } finally {
      setTimeout(() => {
        this.isHandlingUnauthorized = false;
      }, 1500);
    }
  }

  static setGuestMode(guest: boolean) {
    this.isGuest = guest;
    if (guest) {
      this.currentUserEmail = null;
      this.currentUserPhone = null;
      this.currentUserId = null;
      this.currentUserData = null;
      this.authToken = null;
      this.twoFactorEnabled = false;
      this.notifySessionChange();
    }
  }

  static isGuestMode(): boolean {
    if (this.authToken && this.currentUserId) {
      return false;
    }
    return this.isGuest;
  }

  static getAuthToken(): string | null {
    return this.authToken;
  }

  static setCurrentUser(data: {
    email?: string | null;
    phone?: string | null;
    citizen_user_id?: number | null;
    user?: CitizenUser | any;
    token?: string | null;
    two_factor_enabled?: boolean;
  }) {
    this.isGuest = false;
    if (data.email !== undefined) this.currentUserEmail = data.email;
    if (data.phone !== undefined) this.currentUserPhone = data.phone;
    if (data.citizen_user_id !== undefined) this.currentUserId = data.citizen_user_id;
    if (data.user !== undefined) {
      this.currentUserData = data.user;
      if (data.user?.email && !this.currentUserEmail) this.currentUserEmail = data.user.email;
      if ((data.user?.phone || data.user?.mobile_number) && !this.currentUserPhone) {
        this.currentUserPhone = data.user.phone || data.user.mobile_number;
      }
      if ((data.user?.citizen_user_id || data.user?.id) && !this.currentUserId) {
        this.currentUserId = data.user.citizen_user_id || data.user.id;
      }
    }
    if (data.token !== undefined) this.authToken = data.token;
    if (typeof data.two_factor_enabled === "boolean") {
      this.twoFactorEnabled = data.two_factor_enabled;
    } else if (typeof data.user?.two_factor_enabled === "boolean") {
      this.twoFactorEnabled = data.user.two_factor_enabled;
    }
    this.notifySessionChange();
  }

  static getCurrentUser() {
    if (this.isGuestMode()) {
      return {
        isGuest: true,
        email: null,
        phone: null,
        citizen_user_id: null,
        user: null,
        token: null,
      };
    }
    return {
      isGuest: false,
      email: this.currentUserEmail,
      phone: this.currentUserPhone,
      citizen_user_id: this.currentUserId,
      user: this.currentUserData,
      token: this.authToken,
    };
  }

  static clearCurrentUser() {
    this.isGuest = false;
    this.currentUserEmail = null;
    this.currentUserPhone = null;
    this.currentUserId = null;
    this.currentUserData = null;
    this.authToken = null;
    this.twoFactorEnabled = false;
    this.notifySessionChange();
  }

  static isTwoFactorEnabled(): boolean {
    if (this.isGuestMode()) return false;
    return this.twoFactorEnabled || Boolean(this.currentUserData?.two_factor_enabled);
  }

  static async loadTwoFactorPreference(userId?: number | null): Promise<boolean> {
    const targetId = userId ?? this.currentUserId;
    if (!targetId || this.isGuest) return false;
    const val = await AuthSessionStorage.readTwoFactorPreference(targetId);
    if (val === "true") {
      this.twoFactorEnabled = true;
      this.notifySessionChange();
      return true;
    }
    if (val === "false") {
      this.twoFactorEnabled = false;
      return false;
    }
    return Boolean(this.currentUserData?.two_factor_enabled ?? this.twoFactorEnabled);
  }

  static async setTwoFactorEnabled(enabled: boolean): Promise<boolean> {
    if (this.isGuestMode() || !this.currentUserId) return false;
    this.twoFactorEnabled = enabled;
    this.currentUserData = {
      ...(this.currentUserData || {}),
      two_factor_enabled: enabled,
    };
    await AuthSessionStorage.writeTwoFactorPreference(this.currentUserId, enabled);

    if (this.authToken) {
      await this.saveSession({
        token: this.authToken,
        citizen_user_id: this.currentUserId,
        email: this.currentUserEmail,
        user: this.currentUserData,
        two_factor_enabled: enabled,
      });
    }
    return true;
  }

  static async saveSession(session: {
    token: string;
    citizen_user_id: number;
    email?: string | null;
    user?: any;
    expires_at?: string | number | null;
    two_factor_enabled?: boolean;
  }): Promise<boolean> {
    const persisted2FA =
      typeof session.two_factor_enabled === "boolean"
        ? session.two_factor_enabled
        : Boolean(
            session.user?.two_factor_enabled ??
              this.currentUserData?.two_factor_enabled ??
              this.twoFactorEnabled,
          );
    const userWithPref =
      session.user || this.currentUserData
        ? { ...(session.user || this.currentUserData), two_factor_enabled: persisted2FA }
        : { two_factor_enabled: persisted2FA };

    return AuthSessionStorage.saveSession({
      token: session.token,
      citizen_user_id: Number(session.citizen_user_id),
      email: session.email || null,
      user: userWithPref,
      two_factor_enabled: persisted2FA,
      expires_at: session.expires_at || null,
    });
  }

  static async clearSession(): Promise<void> {
    const prevUserId = this.currentUserId;
    this.clearCurrentUser();
    await AuthSessionStorage.clearSession(prevUserId);
    void import('./tmm-session-service')
      .then((m) => m.TmmSessionService.clearSession())
      .catch(() => {});
  }

  static async restoreSession(): Promise<boolean> {
    try {
      const jsonStr = await AuthSessionStorage.readRawSession();
      if (!jsonStr) {
        this.clearCurrentUser();
        return false;
      }

      let stored: any;
      try {
        stored = JSON.parse(jsonStr);
      } catch {
        await this.clearSession();
        return false;
      }

      if (!stored || !stored.token || !stored.citizen_user_id) {
        await this.clearSession();
        return false;
      }

      if (stored.expires_at) {
        const expTime = new Date(stored.expires_at).getTime();
        if (!isNaN(expTime) && Date.now() >= expTime) {
          await this.clearSession();
          return false;
        }
      }

      this.isGuest = false;
      this.authToken = stored.token;
      this.currentUserId = Number(stored.citizen_user_id);
      this.currentUserEmail = stored.email || null;
      const pref2FA = await this.loadTwoFactorPreference(this.currentUserId);
      const restored2FA = Boolean(
        stored.two_factor_enabled || stored.user?.two_factor_enabled || pref2FA,
      );
      this.twoFactorEnabled = restored2FA;
      this.currentUserData = stored.user
        ? { ...stored.user, two_factor_enabled: restored2FA }
        : { two_factor_enabled: restored2FA };

      try {
        const verification = await verifySessionWithServer(stored.token);
        if (verification.rejected) {
          await this.clearSession();
          return false;
        }
        const json = verification.json;
        if (json && (json.status === "success" || json.success === true || json.valid === true)) {
          const coreUserId =
            json.citizen_user_id ||
            json.user?.citizen_user_id ||
            json.user?.id ||
            json.data?.citizen_user_id ||
            json.data?.user_id ||
            stored.citizen_user_id;

          const validatedUserId = Number(coreUserId);
          if (!isNaN(validatedUserId) && validatedUserId > 0) {
            const validatedEmail = json.email || json.user?.email || stored.email;
            const updatedToken = json.token || stored.token;
            const updatedExpiresAt = json.expires_at || json.session?.expires_at || stored.expires_at;
            const updatedUser = json.user || json.data || stored.user || null;

            this.authToken = updatedToken;
            this.currentUserId = validatedUserId;
            this.currentUserEmail = validatedEmail;
            this.currentUserData = updatedUser
              ? { ...updatedUser, two_factor_enabled: restored2FA }
              : { two_factor_enabled: restored2FA };

            await this.saveSession({
              token: updatedToken,
              citizen_user_id: validatedUserId,
              email: validatedEmail,
              user: this.currentUserData,
              expires_at: updatedExpiresAt,
              two_factor_enabled: restored2FA,
            });
          }
        }
      } catch {
        // Network offline or timeout: preserve authenticated offline session
      }

      this.notifySessionChange();
      return true;
    } catch {
      return false;
    }
  }

  private static async persistLoginResponse(
    json: any,
    fallbackEmail?: string,
  ): Promise<AuthApiResponse> {
    const userObj = json.user || json.data?.user || json.data;
    const userEmail = json.email || userObj?.email || fallbackEmail;
    const userId =
      json.citizen_user_id ||
      userObj?.citizen_user_id ||
      userObj?.id ||
      userObj?.user_id;
    const token =
      json.token ||
      json.data?.token ||
      json.session?.refresh_token ||
      json.session?.token;
    const expiresAt =
      json.expires_at || json.session?.expires_at || json.data?.expires_at;

    if (!token || !userId) {
      return {
        status: "error",
        message: "Invalid session credentials received from server.",
      };
    }

    const sessionSaved = await AuthService.saveSession({
      token: token,
      citizen_user_id: Number(userId),
      email: userEmail,
      user: userObj,
      expires_at: expiresAt,
    });

    if (!sessionSaved) {
      return {
        status: "error",
        message: "Failed to securely save session credentials on device.",
      };
    }

    AuthService.setCurrentUser({
      email: userEmail,
      citizen_user_id: Number(userId),
      user: userObj,
      token: token,
    });

    return {
      status: "success",
      message: json.message || "Login successful.",
      token: token,
      user: userObj,
      citizen_user_id: Number(userId),
      email: userEmail,
      data: json.data,
    };
  }

  static checkAccount(identifier: string) {
    return AuthCoreApi.checkAccount(identifier);
  }

  static login(identifier: string, password: string): Promise<AuthApiResponse> {
    return AuthCoreApi.login(identifier, password, (json, email) =>
      this.persistLoginResponse(json, email),
    );
  }

  static loginWithGoogle(
    idToken: string,
    platform?: string,
    deviceId?: string,
  ): Promise<AuthApiResponse> {
    return AuthCoreApi.loginWithGoogle(idToken, platform, deviceId, (json, email) =>
      this.persistLoginResponse(json, email),
    );
  }

  static register(userData: Parameters<typeof AuthCoreApi.register>[0]): Promise<AuthApiResponse> {
    return AuthCoreApi.register(userData, {
      saveSession: (s) => this.saveSession(s),
      setCurrentUser: (d) => this.setCurrentUser(d),
    });
  }

  static verifyOtp(
    identifier: string,
    otpCode: string,
    purpose: string = "Registration",
    hasResetToken: boolean = false,
  ): Promise<AuthApiResponse> {
    return AuthCoreApi.verifyOtp(identifier, otpCode, purpose, hasResetToken, {
      saveSession: (s) => this.saveSession(s),
      setCurrentUser: (d) => this.setCurrentUser(d),
    });
  }

  static resendOtp(
    identifier: string,
    purpose: string = "Registration",
  ): Promise<AuthApiResponse> {
    return AuthCoreApi.resendOtp(identifier, purpose);
  }

  static changePassword(
    params: Parameters<typeof AuthCoreApi.changePassword>[1],
  ): Promise<AuthApiResponse> {
    return AuthCoreApi.changePassword(this.getAuthToken(), params);
  }

  static forgotPassword(identifier: string): Promise<AuthApiResponse> {
    return AuthCoreApi.forgotPassword(identifier);
  }

  static resetPassword(
    params: Parameters<typeof AuthCoreApi.resetPassword>[0],
  ): Promise<AuthApiResponse> {
    return AuthCoreApi.resetPassword(params);
  }

  static logout(): Promise<AuthApiResponse> {
    return AuthCoreApi.logout(
      this.getAuthToken(),
      this.getCurrentUser(),
      () => this.clearSession(),
    );
  }
}
