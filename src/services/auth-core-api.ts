import { enforceHttpsUrl, resolveConfiguredApiBaseUrl } from "./api-client";

export interface AuthApiResponse {
  status: "success" | "otp_required" | "error";
  message: string;
  token?: string;
  user?: any;
  citizen_user_id?: number;
  email?: string;
  data?: any;
}

export const API_BASE_URL = enforceHttpsUrl(
  resolveConfiguredApiBaseUrl(
    "EXPO_PUBLIC_API_BASE_URL",
    process.env.EXPO_PUBLIC_API_BASE_URL,
    "https://civentral.tech/api/citizen",
  ),
);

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
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken && authToken.trim()) {
    headers.Authorization = `Bearer ${authToken.trim()}`;
  }
  for (const route of routes) {
    try {
      const url = `${API_BASE_URL}${route.startsWith("/") ? route : "/" + route}`;
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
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
      const url = `${API_BASE_URL}${route}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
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
   * Check if account exists for email or phone number
   * Endpoint: POST /auth/check-account
   */
  static async checkAccount(identifier: string): Promise<{
    exists: boolean;
    userStatus?: string;
    message?: string;
  }> {
    try {
      const payload = {
        email: identifier,
        identifier: identifier,
        mobile_number: identifier,
      };

      const response = await postAuthRequest(
        ["/check-account.php", "/auth/check-account"],
        payload,
      );
      if (!response) return { exists: false };

      const text = await response.text();
      const { json } = parseJsonResponse(text);
      if (!json) return { exists: false };

      if (json.exists === true || json.status === "exists") {
        return {
          exists: true,
          userStatus: json.user_status,
          message: json.message,
        };
      }

      return { exists: false, message: json.message };
    } catch {
      return { exists: false };
    }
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
    try {
      const payload = {
        email: identifier,
        mobile_number: identifier,
        identifier: identifier,
        password: password,
      };

      const response = await postAuthRequest(
        ["/login.php", "/auth/login"],
        payload,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach backend authentication gateway.",
        };
      }

      const text = await response.text();
      const { json, errorText } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: errorText || "Server returned an invalid response format.",
        };
      }

      if (
        json.status === "otp_required" ||
        json.status === "verification_required" ||
        json.verification_required === true
      ) {
        return {
          status: "otp_required",
          message:
            json.message || "Please verify your email to complete login.",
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
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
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
    try {
      const payload: Record<string, string> = {
        id_token: idToken,
      };
      if (platform) {
        payload.platform = platform;
      }
      if (deviceId) {
        payload.device_id = deviceId;
      }

      const response = await postAuthRequest(
        ["/auth/google", "/google.php"],
        payload,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach backend authentication gateway.",
        };
      }

      const text = await response.text();
      const { json, errorText } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: errorText || "Server returned an invalid response format.",
        };
      }

      if (json.status === "success" || json.success === true) {
        return await persistLoginResponse(json);
      }

      return {
        status: "error",
        message: json.message || "Google Sign-In failed. Please try again.",
      };
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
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
    try {
      const payload = {
        first_name: userData.firstName,
        middle_name: userData.middleName || "",
        has_no_middle_name: userData.hasNoMiddleName ? 1 : 0,
        last_name: userData.lastName,
        suffix: userData.suffix || "",
        email: userData.email,
        mobile_number: userData.mobileNumber || "",
        password: userData.password,
      };

      const response = await postAuthRequest(
        ["/register.php", "/auth/register"],
        payload,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach backend registration gateway.",
        };
      }

      const text = await response.text();
      const { json, errorText } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: errorText || "Server returned an invalid response format.",
        };
      }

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
            token: token,
            citizen_user_id: Number(userId),
            email: userEmail,
          });
        }

        sessionCallbacks?.setCurrentUser({
          email: userEmail,
          phone: userData.mobileNumber,
          citizen_user_id: userId,
          token: token,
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
          message:
            json.message ||
            "Account created! Verification code sent to your email.",
          citizen_user_id: userId,
          email: userEmail,
          data: json.data,
        };
      }

      return {
        status: "error",
        message: json.message || "Registration failed. Please try again.",
      };
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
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
    try {
      const payload = {
        email: identifier,
        mobile_number: identifier,
        phone: identifier,
        identifier: identifier,
        otp_code: otpCode,
        otp: otpCode,
        code: otpCode,
        purpose: purpose,
      };

      const response = await postAuthRequest(
        ["/verify-otp.php"],
        payload,
      );
      if (response) {
        const text = await response.text();
        const { json } = parseJsonResponse(text);

        if (json && (json.status === "success" || json.success === true)) {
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
              token: token,
              citizen_user_id: Number(userId),
              email: userEmail,
              expires_at: expiresAt,
            });
          }

          sessionCallbacks?.setCurrentUser({
            email: userEmail,
            citizen_user_id: userId ? Number(userId) : undefined,
            token: token,
            user: userObj,
          });

          return {
            status: "success",
            message: json.message || "Verification successful.",
            token: token,
            user: userObj,
            citizen_user_id: userId ? Number(userId) : undefined,
            email: userEmail,
            data: json.data,
          };
        }

        if (json && (json.status === "error" || json.message)) {
          return {
            status: "error",
            message: json.message || "Invalid or expired OTP code.",
          };
        }
      }

      return {
        status: "error",
        message: "Invalid or expired OTP code.",
      };
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
  }

  /**
   * Resend OTP code to Email or Mobile Number
   */
  static async resendOtp(
    identifier: string,
    purpose: string = "Registration",
  ): Promise<AuthApiResponse> {
    try {
      const payload = {
        email: identifier,
        mobile_number: identifier,
        phone: identifier,
        identifier: identifier,
        purpose: purpose,
      };

      const response = await postAuthRequest(
        ["/resend-otp.php", "/auth/resend-otp"],
        payload,
      );
      if (!response) {
        return { status: "error", message: "Unable to reach backend gateway." };
      }

      const text = await response.text();
      const { json, errorText } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: errorText || "Failed to send verification code.",
        };
      }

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
    } catch (error: any) {
      return {
        status: "error",
        message: error?.message || "Network error.",
      };
    }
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
    try {
      const payload = {
        citizen_user_id: params.citizenUserId,
        email: params.email,
        current_password: params.currentPassword,
        new_password: params.newPassword,
      };

      const response = await postAuthRequest(
        ["/change-password.php", "/profile/password"],
        payload,
        authToken,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach backend password gateway.",
        };
      }

      const text = await response.text();
      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        return {
          status: "error",
          message: "Server returned an invalid response format.",
        };
      }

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
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
  }

  /**
   * Request Password Reset (Forgot Password) via REST API Gateway
   * Endpoint: POST /auth/forgot-password or /forgot-password.php
   */
  static async forgotPassword(identifier: string): Promise<AuthApiResponse> {
    try {
      const payload = {
        email: identifier,
        mobile_number: identifier,
        phone: identifier,
        identifier: identifier,
        purpose: "Password Reset",
      };

      const response = await postAuthRequest(
        ["/forgot-password.php", "/auth/forgot-password"],
        payload,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach Civentral authentication server.",
        };
      }

      const text = await response.text();
      const { json, errorText } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: errorText || "Server returned an invalid response format.",
        };
      }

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
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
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
    try {
      const payload = {
        email: params.email || params.identifier,
        mobile_number: params.identifier || params.email,
        phone: params.identifier || params.email,
        identifier: params.identifier || params.email,
        reset_token: params.token || params.otpCode,
        token: params.token || params.otpCode,
        resetToken: params.token || params.otpCode,
        otp_code: params.otpCode || params.token,
        otp: params.otpCode || params.token,
        code: params.otpCode || params.token,
        new_password: params.newPassword,
        password: params.newPassword,
        confirm_password: params.newPassword,
      };

      const response = await postAuthRequest(
        ["/reset-password.php", "/auth/reset-password", "/change-password.php"],
        payload,
      );
      if (!response) {
        return {
          status: "error",
          message: "Unable to reach backend password reset gateway.",
        };
      }

      const text = await response.text();
      const { json } = parseJsonResponse(text);
      if (!json) {
        return {
          status: "error",
          message: "Server returned an invalid response format.",
        };
      }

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
    } catch (error: any) {
      return {
        status: "error",
        message:
          error?.message || "Network error connecting to Civentral servers.",
      };
    }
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

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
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
