import { ApiClient } from "./api-client";
import { CORE_API_BASE_URL } from "./api-config";

export interface AuthApiResponse {
  status: "success" | "otp_required" | "error";
  message: string;
  token?: string;
  user?: any;
  citizen_user_id?: number;
  email?: string;
  data?: any;
}

export const API_BASE_URL = CORE_API_BASE_URL;

export function parseJsonResponse(text: string): { json: any; errorText?: string } {
  if (!text) return { json: null, errorText: "Empty response from server." };
  try {
    return { json: JSON.parse(text) };
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return { json: JSON.parse(jsonMatch[0]) };
      } catch (err) { console.warn("[HandledFallback]", err); }
    }
  }
  return {
    json: null,
    errorText: "Service temporarily unavailable. Please try again later.",
  };
}

export async function postAuthRequest(
  routes: string[],
  body: any,
  authToken?: string | null,
): Promise<Response | null> {
  let lastResponse: Response | null = null;
  const trimmedToken = authToken && authToken.trim() ? authToken.trim() : null;
  for (const route of routes) {
    try {
      const normalizedRoute = route.startsWith("/") ? route : "/" + route;
      const res: Response = await ApiClient.post(normalizedRoute, body, {
        subsystem: "core",
        skipAuth: !trimmedToken,
        headers: trimmedToken ? { Authorization: `Bearer ${trimmedToken}` } : undefined,
        timeoutMs: 12000,
        rawResponse: true,
      });

      const contentType = res.headers.get("content-type") || "";
      if (res.status === 404 || contentType.includes("text/html")) {
        lastResponse = res;
        continue;
      }

      return res;
    } catch (err) { console.warn("[HandledFallback]", err); }
  }
  return lastResponse;
}

export async function verifySessionWithServer(
  token: string,
): Promise<{ valid: boolean; rejected: boolean; json?: any }> {
  let verifyRes: Response | null = null;
  const verifyRoutes = ["/auth/verify.php", "/verify.php"];
  for (const route of verifyRoutes) {
    try {
      const res: Response = await ApiClient.post(route, undefined, {
        subsystem: "core",
        skipAuth: true,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeoutMs: 8000,
        rawResponse: true,
      });
      if (res.status !== 404) {
        verifyRes = res;
        break;
      }
    } catch (err) {
      console.warn("[HandledFallback]", err);
    }
  }

  if (!verifyRes) {
    return { valid: true, rejected: false };
  }
  if (verifyRes.status === 401 || verifyRes.status === 403) {
    return { valid: false, rejected: true };
  }
  if (verifyRes.ok) {
    const text = await verifyRes.text();
    const { json } = parseJsonResponse(text);
    return { valid: true, rejected: false, json };
  }
  return { valid: true, rejected: false };
}

export interface AuthSessionCallbacks {
  saveSession: (session: any) => Promise<boolean>;
  setCurrentUser: (data: any) => void;
}

export class AuthCoreApi {
  /**
   * Shared POST + JSON parse wrapper preserving route fallbacks and error semantics.
   */
  private static async postAuthJson(
    routes: string[],
    payload: Record<string, any>,
    opts: {
      authToken?: string | null;
      unreachableMessage?: string;
      invalidFormatMessage?: string;
      fallbackFormatMessage?: string;
      useParseFallback?: boolean;
    } = {},
  ): Promise<
    | { ok: true; response: Response; json: any }
    | { ok: false; error: AuthApiResponse }
  > {
    try {
      const response = await postAuthRequest(routes, payload, opts.authToken);
      if (!response) {
        return {
          ok: false,
          error: {
            status: "error",
            message:
              opts.unreachableMessage ||
              "Unable to reach backend authentication gateway.",
          },
        };
      }

      const text = await response.text();
      let json: any = null;
      let errorText: string | undefined;

      if (opts.useParseFallback === false) {
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
      } else {
        ({ json, errorText } = parseJsonResponse(text));
      }

      if (!json) {
        return {
          ok: false,
          error: {
            status: "error",
            message:
              opts.invalidFormatMessage ||
              errorText ||
              opts.fallbackFormatMessage ||
              "Server returned an invalid response format.",
          },
        };
      }

      return { ok: true, response, json };
    } catch (error: any) {
      return {
        ok: false,
        error: {
          status: "error",
          message:
            error?.message || "Network error connecting to Civentral servers.",
        },
      };
    }
  }

  /**
   * Check if account exists for email or phone number
   * Endpoint: POST /auth/check-account
   */
  static async checkAccount(identifier: string): Promise<{
    exists: boolean;
    userStatus?: string;
    message?: string;
  }> {
    const res = await AuthCoreApi.postAuthJson(
      ["/check-account.php", "/auth/check-account"],
      { email: identifier, identifier, mobile_number: identifier },
    );
    if (!res.ok) return { exists: false };

    const { json } = res;
    if (json.exists === true || json.status === "exists") {
      return { exists: true, userStatus: json.user_status, message: json.message };
    }
    return { exists: false, message: json.message };
  }

  /**
   * Citizen Login to REST API Gateway
   * Endpoint: POST /auth/login
   */
  static async login(
    identifier: string,
    password: string,
    persistLoginResponse: (json: any, fallbackEmail?: string) => Promise<AuthApiResponse>,
  ): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/login.php", "/auth/login"],
      { email: identifier, mobile_number: identifier, identifier, password },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (
      json.status === "otp_required" ||
      json.status === "verification_required" ||
      json.verification_required === true
    ) {
      return {
        status: "otp_required",
        message: json.message || "Please verify your email to complete login.",
        email: json.email || identifier,
      };
    }

    if (json.status === "success" || json.success === true) {
      return await persistLoginResponse(json, identifier);
    }

    return {
      status: "error",
      message: json.message || "Invalid Email / Mobile Number or Password.",
    };
  }

  /**
   * Citizen Google OAuth Sign-In to REST API Gateway
   * Endpoint: POST /auth/google
   */
  static async loginWithGoogle(
    idToken: string,
    platform: string | undefined,
    deviceId: string | undefined,
    persistLoginResponse: (json: any, fallbackEmail?: string) => Promise<AuthApiResponse>,
  ): Promise<AuthApiResponse> {
    const payload: Record<string, string> = { id_token: idToken };
    if (platform) payload.platform = platform;
    if (deviceId) payload.device_id = deviceId;

    const res = await AuthCoreApi.postAuthJson(["/auth/google", "/google.php"], payload);
    if (!res.ok) return res.error;

    const { json } = res;
    if (json.status === "success" || json.success === true) {
      return await persistLoginResponse(json);
    }

    return {
      status: "error",
      message: json.message || "Google Sign-In failed. Please try again.",
    };
  }

  /**
   * Citizen Registration to REST API Gateway
   * Endpoint: POST /auth/register
   */
  static async register(userData: {
    email: string;
    firstName: string;
    middleName?: string;
    hasNoMiddleName: boolean;
    lastName: string;
    suffix?: string;
    mobileNumber?: string;
    password: string;
  }, sessionCallbacks?: AuthSessionCallbacks): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/register.php", "/auth/register"],
      {
        first_name: userData.firstName,
        middle_name: userData.middleName || "",
        has_no_middle_name: userData.hasNoMiddleName ? 1 : 0,
        last_name: userData.lastName,
        suffix: userData.suffix || "",
        email: userData.email,
        mobile_number: userData.mobileNumber || "",
        password: userData.password,
      },
      { unreachableMessage: "Unable to reach backend registration gateway." },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (
      json.status === "otp_required" ||
      json.status === "verification_required" ||
      json.verification_required === true ||
      json.status === "success" ||
      json.success === true
    ) {
      const userId = json.citizen_user_id || json.data?.citizen_user_id;
      const userEmail = json.email || userData.email;
      const token = json.token || json.data?.token || json.session?.refresh_token;

      if (token && userId && sessionCallbacks) {
        await sessionCallbacks.saveSession({
          token,
          citizen_user_id: Number(userId),
          email: userEmail,
        });
      }

      sessionCallbacks?.setCurrentUser({
        email: userEmail,
        phone: userData.mobileNumber,
        citizen_user_id: userId,
        token,
        user: {
          first_name: userData.firstName,
          middle_name: userData.middleName || "",
          has_no_middle_name: userData.hasNoMiddleName ? 1 : 0,
          last_name: userData.lastName,
          suffix: userData.suffix || "",
          email: userEmail,
          mobile_number: userData.mobileNumber || "",
          citizen_user_id: userId,
        },
      });

      return {
        status:
          json.status === "otp_required" ||
          json.status === "verification_required" ||
          json.verification_required
            ? "otp_required"
            : "success",
        message: json.message || "Account created! Verification code sent to your email.",
        citizen_user_id: userId,
        email: userEmail,
        data: json.data,
      };
    }

    return {
      status: "error",
      message: json.message || "Registration failed. Please try again.",
    };
  }

  /**
   * OTP Verification to REST API Gateway
   * Endpoint: POST /auth/verify-otp
   */
  static async verifyOtp(
    identifier: string,
    otpCode: string,
    purpose: string = "Registration",
    hasResetToken: boolean = false,
    sessionCallbacks?: AuthSessionCallbacks,
  ): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/verify-otp.php"],
      {
        email: identifier,
        mobile_number: identifier,
        phone: identifier,
        identifier,
        otp_code: otpCode,
        otp: otpCode,
        code: otpCode,
        purpose,
      },
      {
        unreachableMessage: "Invalid or expired OTP code.",
        invalidFormatMessage: "Invalid or expired OTP code.",
      },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (json.status === "success" || json.success === true) {
      const userObj = json.user || json.data?.user || json.data;
      const userEmail = json.email || userObj?.email || identifier;
      const userId =
        json.citizen_user_id ||
        userObj?.citizen_user_id ||
        userObj?.id ||
        userObj?.user_id ||
        json.data?.citizen_user_id;
      const token =
        json.token ||
        json.session?.refresh_token ||
        json.session?.token ||
        json.reset_token ||
        json.data?.token ||
        json.data?.reset_token;
      const expiresAt =
        json.expires_at ||
        json.session?.expires_at ||
        json.data?.expires_at;

      if (token && userId && purpose !== "Password Reset" && sessionCallbacks) {
        await sessionCallbacks.saveSession({
          token,
          citizen_user_id: Number(userId),
          email: userEmail,
          expires_at: expiresAt,
        });
      }

      sessionCallbacks?.setCurrentUser({
        email: userEmail,
        citizen_user_id: userId ? Number(userId) : undefined,
        token,
        user: userObj,
      });

      return {
        status: "success",
        message: json.message || "Verification successful.",
        token,
        user: userObj,
        citizen_user_id: userId ? Number(userId) : undefined,
        email: userEmail,
        data: json.data,
      };
    }

    return {
      status: "error",
      message: json.message || "Invalid or expired OTP code.",
    };
  }

  /**
   * Resend OTP code to Email or Mobile Number
   */
  static async resendOtp(
    identifier: string,
    purpose: string = "Registration",
  ): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/resend-otp.php", "/auth/resend-otp"],
      { email: identifier, mobile_number: identifier, phone: identifier, identifier, purpose },
      {
        unreachableMessage: "Unable to reach backend gateway.",
        fallbackFormatMessage: "Failed to send verification code.",
      },
    );
    if (!res.ok) return res.error;

    const { response, json } = res;
    const resolvedStatus =
      json.status === "error" || (!response.ok && json.status !== "success")
        ? "error"
        : json.status || "success";

    return {
      status: resolvedStatus,
      message:
        json.message ||
        (resolvedStatus === "error"
          ? "Failed to send verification code."
          : "Verification code sent successfully."),
    };
  }

  /**
   * Change password via REST API Gateway
   * Endpoint: POST /profile/password
   */
  static async changePassword(authToken: string | null, params: {
    citizenUserId: number;
    email: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/change-password.php", "/profile/password"],
      {
        citizen_user_id: params.citizenUserId,
        email: params.email,
        current_password: params.currentPassword,
        new_password: params.newPassword,
      },
      {
        authToken,
        unreachableMessage: "Unable to reach backend password gateway.",
        invalidFormatMessage: "Server returned an invalid response format.",
        useParseFallback: false,
      },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (json.status === "success" || json.success === true) {
      return {
        status: "success",
        message: json.message || "Password changed successfully.",
      };
    }

    return {
      status: "error",
      message: json.message || "Failed to change password.",
    };
  }

  /**
   * Request Password Reset (Forgot Password) via REST API Gateway
   * Endpoint: POST /auth/forgot-password or /forgot-password.php
   */
  static async forgotPassword(identifier: string): Promise<AuthApiResponse> {
    const res = await AuthCoreApi.postAuthJson(
      ["/forgot-password.php", "/auth/forgot-password"],
      {
        email: identifier,
        mobile_number: identifier,
        phone: identifier,
        identifier,
        purpose: "Password Reset",
      },
      { unreachableMessage: "Unable to reach Civentral authentication server." },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (json.status === "success" || json.success === true) {
      return {
        status: "success",
        message:
          json.message ||
          "If an account exists with this email, password reset instructions have been sent.",
        email: json.email || identifier,
        token:
          json.reset_token ||
          json.token ||
          json.data?.reset_token ||
          json.data?.token,
      };
    }

    return {
      status: "error",
      message: json.message || "Failed to request password reset code.",
    };
  }

  /**
   * Complete Password Reset via REST API Gateway
   * Endpoint: POST /auth/reset-password
   */
  static async resetPassword(params: {
    token?: string;
    otpCode?: string;
    email?: string;
    identifier?: string;
    newPassword: string;
  }): Promise<AuthApiResponse> {
    const id = params.identifier || params.email;
    const tok = params.token || params.otpCode;
    const otp = params.otpCode || params.token;
    const res = await AuthCoreApi.postAuthJson(
      ["/reset-password.php", "/auth/reset-password", "/change-password.php"],
      {
        email: params.email || params.identifier,
        mobile_number: id,
        phone: id,
        identifier: id,
        reset_token: tok,
        token: tok,
        resetToken: tok,
        otp_code: otp,
        otp,
        code: otp,
        new_password: params.newPassword,
        password: params.newPassword,
        confirm_password: params.newPassword,
      },
      {
        unreachableMessage: "Unable to reach backend password reset gateway.",
        invalidFormatMessage: "Server returned an invalid response format.",
      },
    );
    if (!res.ok) return res.error;

    const { json } = res;
    if (json.status === "success" || json.success === true) {
      return {
        status: "success",
        message: json.message || "Password reset successfully.",
      };
    }

    return {
      status: "error",
      message: json.message || "Failed to reset password.",
    };
  }

  /**
   * Citizen Logout via REST API Gateway
   * Endpoint: POST /auth/logout
   */
  static async logout(
    authToken: string | null,
    currentUser: { citizen_user_id: number | null; email: string | null },
    clearSession: () => Promise<void>,
  ): Promise<AuthApiResponse> {
    try {
      const token = authToken;
      const payload = {
        citizen_user_id: currentUser.citizen_user_id,
        email: currentUser.email,
      };

      await ApiClient.post("/auth/logout", payload, {
        subsystem: "core",
        skipAuth: !token,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        timeoutMs: 8000,
        rawResponse: true,
      }).catch(() => {});
    } finally {
      await clearSession();
    }

    return {
      status: "success",
      message: "Successfully logged out.",
    };
  }
}
