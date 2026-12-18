import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthService } from '@/src/services/auth-service';
import { ApiClient, ApiValidationError, isApiValidationError } from '@/src/services/api-client';
import { getCandidateVerificationEndpoints } from '@/src/services/citizenVerificationService';
import { ProfileService } from '@/src/services/profile-service';
import { CaloocanDistrict } from './types';

async function resolveBlobToDataUri(uri: string | null): Promise<string | null> {
  if (!uri || !uri.startsWith('blob:')) return uri;
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return uri;
  }
}

export interface SubmitCitizenVerificationContext {
  router: ReturnType<typeof useRouter>;
  submitLockRef: React.MutableRefObject<boolean>;
  isGuest: boolean;
  setErrorMessage: (v: string | null) => void;
  setFieldErrors: (v: Record<string, string[]>) => void;
  setIsSubmitting: (v: boolean) => void;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  sex: string;
  placeOfBirth: string;
  birthDate: string;
  civilStatus: string;
  employmentStatus: string;
  occupation: string;
  educationalAttainment: string;
  activeDistrict: CaloocanDistrict;
  barangay: string;
  streetAddress: string;
  yearsResident: string;
  selectedIdType: string;
  idNumber: string;
  hasUploadedId: boolean;
  idImageUri: string | null;
  idBackImageUri: string | null;
  selfieImageUri: string | null;
  photo1x1Uri: string | null;
  signatureUri: string | null;
  isSeniorCitizen: boolean;
  isPwd: boolean;
  isSoloParent: boolean;
  sectorIdNumber: string;
  setAppStatus: (v: string | null) => void;
  setAppData: (v: any) => void;
  setCurrentStep: (v: 1 | 2 | 3 | 4 | 5) => void;
}

export async function submitCitizenVerification(ctx: SubmitCitizenVerificationContext): Promise<void> {
  const {
    router,
    submitLockRef,
    setErrorMessage,
    setFieldErrors,
    setIsSubmitting,
    firstName,
    middleName,
    lastName,
    suffix,
    sex,
    placeOfBirth,
    birthDate,
    civilStatus,
    employmentStatus,
    occupation,
    educationalAttainment,
    activeDistrict,
    barangay,
    streetAddress,
    yearsResident,
    selectedIdType,
    idNumber,
    hasUploadedId,
    idImageUri,
    idBackImageUri,
    selfieImageUri,
    photo1x1Uri,
    signatureUri,
    isSeniorCitizen,
    isPwd,
    isSoloParent,
    sectorIdNumber,
    setAppStatus,
    setAppData,
    setCurrentStep,
  } = ctx;
    setErrorMessage(null);

    const activeUser = AuthService.getCurrentUser();
    if (AuthService.isGuestMode() || (!activeUser.email && !activeUser.citizen_user_id)) {
      setErrorMessage('You must be signed in to submit citizen verification.');
      Alert.alert(
        'Account Required',
        'You need to log in to your citizen account before submitting citizenship verification.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In / Register', onPress: () => router.push('/(auth)' as any) },
        ]
      );
      return;
    }

    if (!idNumber.trim()) {
      setErrorMessage('Government ID number is required.');
      return;
    }
    if (!hasUploadedId) {
      setErrorMessage('Please capture or upload a copy of your valid ID.');
      return;
    }
    if (!photo1x1Uri) {
      setErrorMessage('Please upload or capture your official 1x1 applicant photo.');
      return;
    }
    if (!signatureUri) {
      setErrorMessage('Please provide your digital applicant signature.');
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const [
        finalIdPhoto,
        finalIdBackPhoto,
        finalSelfiePhoto,
        finalPhoto1x1,
        finalSignature,
      ] = await Promise.all([
        resolveBlobToDataUri(idImageUri),
        resolveBlobToDataUri(idBackImageUri),
        resolveBlobToDataUri(selfieImageUri),
        resolveBlobToDataUri(photo1x1Uri),
        resolveBlobToDataUri(signatureUri),
      ]);

      const citizenCategory: 'resident' | 'senior_citizen' | 'pwd' | 'solo_parent' = isPwd
        ? 'pwd'
        : isSeniorCitizen
          ? 'senior_citizen'
          : isSoloParent
            ? 'solo_parent'
            : 'resident';

      const payload = {
        citizen_user_id: activeUser.citizen_user_id || undefined,
        email: activeUser.email || undefined,
        phone: activeUser.phone || undefined,
        first_name: firstName.trim(),
        middle_name: middleName.trim() || null,
        last_name: lastName.trim(),
        suffix: suffix.trim() || null,
        sex,
        place_of_birth: placeOfBirth.trim(),
        birth_date: birthDate,
        civil_status: civilStatus,
        employment_status: employmentStatus,
        occupation,
        educational_attainment: educationalAttainment,
        citizen_category: citizenCategory,
        is_pwd: isPwd,
        is_senior: isSeniorCitizen,
        is_solo_parent: isSoloParent,
        sector_id_number: sectorIdNumber.trim() || undefined,
        district: activeDistrict.shortName,
        barangay,
        street_address: streetAddress.trim(),
        years_resident: parseInt(yearsResident.trim(), 10) || 1,
        valid_id_type: selectedIdType,
        valid_id_number: idNumber.trim(),
        id_front_photo_url: finalIdPhoto || null,
        id_back_photo_url: finalIdBackPhoto || null,
        selfie_photo_url: finalSelfiePhoto || null,
        photo_1x1_url: finalPhoto1x1 || null,
        signature_photo_url: finalSignature || null,
      };

      const candidateEndpoints = getCandidateVerificationEndpoints();

      let isSuccess = false;
      let lastErrorMessage = '';

      for (const endpoint of candidateEndpoints) {
        try {
          const res: Response = await ApiClient.post(endpoint, payload, {
            subsystem: 'citizen',
            skipAuth: true,
            timeoutMs: 35000,
            rawResponse: true,
          });

          const data = await res.json().catch(() => null);

          if (res.status === 422 || (data && data.errors && res.status >= 400)) {
            throw new ApiValidationError(
              data?.message || 'Verification validation failed.',
              data?.errors || {},
              422
            );
          }

          if (res.ok && data && (data.status === 'success' || data.success === true)) {
            isSuccess = true;
            break;
          } else if (
            res.status === 409 ||
            (data &&
              data.message &&
              (data.message.includes('already have an active application') ||
                data.message.includes('already verified')))
          ) {
            lastErrorMessage = data?.message || 'You already have an active application under review.';
            const refreshRes = await ProfileService.getVerificationStatus(
              activeUser.citizen_user_id || undefined,
              activeUser.email || undefined
            );
            if (refreshRes?.data) {
              setAppStatus(refreshRes.data.verification_status);
              setAppData(refreshRes.data);
            }
            break;
          } else if (data && data.message) {
            lastErrorMessage = data.message;
          }
        } catch (fetchErr: any) {
          lastErrorMessage = fetchErr?.message || 'Connection failed';
        }
      }

      if (isSuccess) {
        setCurrentStep(5);
      } else {
        setErrorMessage(
          lastErrorMessage ||
            'Failed to submit verification to the registry database. Please try again.'
        );
      }
    } catch (err: any) {
      console.warn('Citizen Registry verification error:', err);
      if (isApiValidationError(err)) {
        setFieldErrors(err.errors || {});
        const topErrors = err.getAllErrors().slice(0, 2).join(', ');
        setErrorMessage(`Please check the highlighted fields: ${topErrors}`);
      } else {
        setErrorMessage(err?.message || 'An unexpected error occurred during submission.');
      }
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
}
