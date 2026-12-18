import { ApiClient } from './api-client';

export interface CitizenProfileData {
  citizen_user_id?: number;
  first_name?: string;
  middle_name?: string | null;
  last_name?: string;
  suffix?: string | null;
  fullName: string;
  initials: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  barangay: string;
  birthDate: string;
  civilStatus: string;
  citizenId: string;
  status: string;
  isVerified: boolean;
  registryCompleted: boolean;
  biometricEnabled: boolean;
  memberSince: string;
  lastLogin: string;
}

export class ProfileService {
  /**
   * Fetch Citizen Profile details from PHP Backend API (get-profile.php)
   */
  static async getProfile(identifier?: string, citizenUserId?: number, phone?: string): Promise<{
    status: 'success' | 'error';
    data?: Partial<CitizenProfileData>;
    message?: string;
  }> {
    try {
      const params: Record<string, any> = {};
      if (identifier) {
        params.email = identifier;
        params.identifier = identifier;
      }
      if (phone) {
        params.phone = phone;
        params.mobile_number = phone;
      }
      if (citizenUserId) {
        params.citizen_user_id = citizenUserId.toString();
      }

      let json: any = null;
      for (const endpoint of ['/profile', '/get-profile.php']) {
        try {
          json = await ApiClient.get(endpoint, {
            subsystem: 'citizen',
            params,
            unwrapEnvelope: false,
          });
          if (json) break;
        } catch (err) {
          console.warn('[HandledFallback]', err);
        }
      }

      if (!json) {
        return { status: 'error', message: 'Unable to reach profile API endpoint' };
      }

      if (json.status === 'success' && json.data) {
        const rawUser = json.data;
        const profile: Partial<CitizenProfileData> = {
          citizen_user_id: rawUser.citizen_user_id,
          first_name: rawUser.first_name,
          middle_name: rawUser.middle_name,
          last_name: rawUser.last_name,
          suffix: rawUser.suffix,
          fullName: rawUser.full_name || `${rawUser.first_name || ''} ${rawUser.last_name || ''}`.trim(),
          initials: rawUser.initials || (rawUser.first_name ? rawUser.first_name.charAt(0).toUpperCase() : ''),
          email: rawUser.email || '',
          phone: rawUser.mobile_number || rawUser.phone || '',
          address: rawUser.address || '',
          city: rawUser.city || 'Caloocan City',
          barangay: rawUser.barangay || '',
          birthDate: rawUser.birth_date || '',
          civilStatus: rawUser.civil_status || '',
          citizenId: rawUser.citizen_user_id ? `CIV-2026-${String(rawUser.citizen_user_id).padStart(5, '0')}` : '',
          status: rawUser.status || 'Active',
          isVerified: true,
          registryCompleted: true,
          biometricEnabled: Boolean(rawUser.biometric_enabled),
          memberSince: rawUser.member_since || '',
          lastLogin: rawUser.last_login || '',
        };
        return { status: 'success', data: profile };
      }

      return { status: 'error', message: json.message || 'Profile record not found.' };
    } catch (error: any) {
      return { status: 'error', message: error?.message || 'Network error connecting to profile service' };
    }
  }

  /**
   * Update Citizen Profile details on PHP Backend API (update-profile.php)
   */
  static async updateProfile(payload: {
    email: string;
    phone: string;
    address: string;
    citizen_user_id?: number;
  }): Promise<{ status: 'success' | 'error'; message: string }> {
    try {
      const body = {
        citizen_user_id: payload.citizen_user_id,
        email: payload.email,
        mobile_number: payload.phone,
        phone: payload.phone,
        address: payload.address,
      };
      let json: any = null;
      let lastErrorMessage = '';

      for (const endpoint of ['/profile/update', '/update-profile.php']) {
        try {
          json = await ApiClient.post(endpoint, body, {
            subsystem: 'citizen',
            unwrapEnvelope: false,
          });
          if (json) break;
        } catch (epErr: any) {
          lastErrorMessage = epErr?.message || lastErrorMessage;
        }
      }

      if (!json) {
        return {
          status: 'error',
          message: lastErrorMessage || 'Unable to reach profile update service. Please check your connection and try again.',
        };
      }

      if (json.status === 'success' || json.success === true) {
        return { status: 'success', message: json.message || 'Profile updated successfully.' };
      }

      return { status: 'error', message: json.message || 'Unable to update profile details.' };
    } catch (error: any) {
      return {
        status: 'error',
        message: error?.message || 'Network error while updating profile details.',
      };
    }
  }

  /**
   * Fetch Citizen Identity Verification Status from Citizen Verification Service
   */
  static async getVerificationStatus(citizenUserId?: number, email?: string) {
    const { CitizenVerificationService } = await import('./citizenVerificationService');
    return CitizenVerificationService.getVerificationStatus(citizenUserId, email);
  }

  /**
   * Submit RA 10173 Right to Delete Data / PII anonymization request to Education Backend.
   */
  static async requestDataErasure(reason?: string): Promise<{
    status: 'success' | 'error';
    message: string;
    data?: {
      erasure_reference?: string;
      records_anonymized?: number;
      files_purged?: number;
      retained_for_coa_audit?: boolean;
    };
  }> {
    try {
      const data = await ApiClient.post(
        '/education/citizen/privacy/erase-request',
        {
          confirm_erasure: true,
          reason: reason || 'Citizen RA 10173 erasure request',
        },
        { subsystem: 'education' },
      );

      return {
        status: 'success',
        message:
          data?.message ||
          'Your personal education records have been anonymized under RA 10173.',
        data,
      };
    } catch (error: any) {
      return {
        status: 'error',
        message:
          error?.message ||
          'Unable to complete your RA 10173 data erasure request. Please try again later.',
      };
    }
  }
}

