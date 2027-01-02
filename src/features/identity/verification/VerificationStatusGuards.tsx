import React from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, OctagonX, Phone, RefreshCw, ShieldCheck, TriangleAlert, User, Users } from 'lucide-react-native';
import { AuthService } from '@/src/services/auth-service';
import { useTheme } from '@/src/context/ThemeContext';
import { OfficialCitizenCard } from '../components/OfficialCitizenCard';
import { PhysicalIdClaimStrip } from '../components/PhysicalIdClaimStrip';
import { styles } from '../styles/VerifyCitizenScreen.styles';

/**
 * Matches all approved/post-approval verification lifecycle states so verified
 * citizens are prevented from submitting duplicate verification requests.
 */
export function isApprovedVerificationStatus(status?: string | null): boolean {
  if (!status) return false;
  const norm = status.trim().toLowerCase();
  return (
    norm === 'approved' ||
    norm === 'ready to print' ||
    norm === 'ready_to_print' ||
    norm === 'ready for release' ||
    norm === 'ready_for_release' ||
    norm.includes('approv') ||
    norm.includes('print') ||
    norm.includes('ready')
  );
}

export interface VerificationStatusGuardsProps {
  isGuest: boolean;
  isLoadingStatus: boolean;
  appStatus: string | null;
  appData: any | null;
  onRefreshStatus: () => void;
  router: ReturnType<typeof useRouter>;
  isDarkMode: boolean;
}

export function VerificationStatusGuards({
  isGuest,
  isLoadingStatus,
  appStatus,
  appData,
  onRefreshStatus,
  router,
  isDarkMode,
}: VerificationStatusGuardsProps) {
  const { isNeutralDark, palette } = useTheme();
  const dmCard = isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF';
  const dmBorder = isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0';
  const dmText = isDarkMode ? palette.text : '#0F172A';
  const dmSubText = isDarkMode ? palette.textMuted : '#64748B';

  if (isGuest) {
    return (
      <View style={[styles.card, styles.guardCard, { backgroundColor: dmCard, borderColor: dmBorder }]}>
        <View
          style={[
            styles.guardIconBox,
            {
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.accentSurface : '#0F2942') : '#EFF6FF',
              borderWidth: 2,
              borderColor: isDarkMode ? (isNeutralDark ? palette.accentBorder : '#1E3A8A') : '#BFDBFE',
            },
          ]}
        >
          <ShieldCheck
            size={32}
            color={isDarkMode ? (isNeutralDark ? palette.accent : '#38BDF8') : '#165B7E'}
          />
        </View>
        <Text style={[styles.guardTitle, { color: dmText }]}>Account Required</Text>
        <Text
          style={[
            styles.guardSubtitle,
            { color: isDarkMode ? palette.textSecondary : '#64748B', marginBottom: 24, paddingHorizontal: 8 },
          ]}
        >
          You must be signed in to an active Civentral account to submit citizen verification and receive an official Digital ID.
        </Text>

        <View style={{ width: '100%', gap: 10 }}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              {
                backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                flexDirection: 'row',
                gap: 8,
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
            onPress={() => router.push('/(auth)/login' as any)}
            activeOpacity={0.85}
          >
            <User size={16} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
            <Text style={[styles.primaryButtonText, isNeutralDark && { color: palette.accentText }]}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              {
                backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : '#172554') : '#EFF6FF',
                borderWidth: 1.5,
                borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#1E3A8A') : '#BFDBFE',
                flexDirection: 'row',
                gap: 8,
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
            onPress={() => router.push('/(auth)/register' as any)}
            activeOpacity={0.85}
          >
            <Users
              size={16}
              color={isDarkMode ? (isNeutralDark ? palette.text : '#BFDBFE') : '#1E3A8A'}
            />
            <Text
              style={[
                styles.primaryButtonText,
                { color: isDarkMode ? (isNeutralDark ? palette.text : '#BFDBFE') : '#1E3A8A' },
              ]}
            >
              Create Account
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ paddingVertical: 12, alignItems: 'center' }}
            onPress={() => router.replace('/(tabs)' as any)}
            activeOpacity={0.7}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: dmSubText,
                textDecorationLine: 'underline',
              }}
            >
              Return to Home
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoadingStatus) {
    return (
      <View style={[styles.card, styles.guardCard, { backgroundColor: dmCard, borderColor: dmBorder }]}>
        <ActivityIndicator size="large" color={isNeutralDark ? palette.accent : '#0284C7'} style={{ marginBottom: 16 }} />
        <Text style={[styles.guardTitle, { color: dmText, fontSize: 17 }]}>Checking Verification Status...</Text>
        <Text style={[styles.guardSubtitle, { color: dmSubText }]}>
          Connecting to Civentral Civil & Barangay Registry database
        </Text>
      </View>
    );
  }

  if ((appStatus === 'Pending' || appStatus === 'Under_Review') && appData) {
    return (
      <View style={[styles.card, styles.guardCard, { backgroundColor: dmCard, borderColor: isDarkMode ? '#F59E0B' : '#FDE68A' }]}>
        <View style={[styles.guardIconBox, { backgroundColor: isDarkMode ? '#78350F' : '#FEF3C7' }]}>
          <Clock size={32} color="#D97706" />
        </View>
        <Text style={[styles.guardTitle, { color: dmText }]}>Application Under Review</Text>
        <Text style={[styles.guardSubtitle, { color: isDarkMode ? palette.textSecondary : '#64748B' }]}>
          Your citizen verification application has been submitted and is currently queued for evaluation by the City Civil & Barangay Registry.
        </Text>

        <View
          style={[
            styles.guardDetailsBox,
            { backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : '#152238') : '#F8FAFC', borderColor: dmBorder },
          ]}
        >
          <View style={[styles.guardRow, { borderBottomColor: dmBorder }]}>
            <Text style={[styles.guardRowLabel, { color: dmSubText }]}>Applicant Name</Text>
            <Text style={[styles.guardRowValue, { color: dmText }]}>{appData?.first_name} {appData?.last_name}</Text>
          </View>
          <View style={[styles.guardRow, { borderBottomColor: dmBorder }]}>
            <Text style={[styles.guardRowLabel, { color: dmSubText }]}>Application Status</Text>
            <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
              <Text style={{ color: '#B45309', fontWeight: '800', fontSize: 11 }}>IN REVIEW</Text>
            </View>
          </View>
          <View style={[styles.guardRow, { borderBottomColor: dmBorder }]}>
            <Text style={[styles.guardRowLabel, { color: dmSubText }]}>Document Type</Text>
            <Text style={[styles.guardRowValue, { color: dmText }]}>{appData?.valid_id_type || 'Government ID'}</Text>
          </View>
          <View style={[styles.guardRow, { borderBottomColor: 'transparent' }]}>
            <Text style={[styles.guardRowLabel, { color: dmSubText }]}>Barangay</Text>
            <Text style={[styles.guardRowValue, { color: dmText }]}>{appData?.barangay || 'Civentral City'}</Text>
          </View>
        </View>

        <Text style={{ fontSize: 12, color: dmSubText, textAlign: 'center', marginBottom: 20, lineHeight: 18 }}>
          New submissions are locked while your current application is under review. You will receive an update once an administrator verifies your application.
        </Text>

        <TouchableOpacity
          style={[styles.primaryButton, { width: '100%', marginBottom: 12 }, isNeutralDark && { backgroundColor: palette.accentFill }]}
          onPress={onRefreshStatus}
          activeOpacity={0.85}
        >
          <Text style={[styles.primaryButtonText, isNeutralDark && { color: palette.accentText }]}>Refresh Application Status</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            { width: '100%' },
            isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceElevated : '#152238', borderColor: dmBorder },
          ]}
          onPress={() => router.replace('/(tabs)')}
          activeOpacity={0.85}
        >
          <Text style={[styles.secondaryButtonText, isDarkMode && { color: isNeutralDark ? palette.text : '#CBD5E1' }]}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isApprovedVerificationStatus(appStatus) && appData) {
    const sessionUser = AuthService.getCurrentUser()?.user || {};
    const effectiveCitizenIdNumber =
      appData?.citizen_id_number ||
      appData?.reference_no ||
      sessionUser?.citizen_id_number ||
      'VERIFIED';

    return (
      <View style={{ width: '100%', gap: 16 }}>
        <OfficialCitizenCard
          first_name={appData?.first_name || sessionUser?.first_name}
          middle_name={appData?.middle_name || sessionUser?.middle_name}
          last_name={appData?.last_name || sessionUser?.last_name}
          suffix={appData?.suffix || sessionUser?.suffix}
          birth_date={appData?.birth_date || sessionUser?.birthDate}
          civil_status={appData?.civil_status || sessionUser?.civilStatus}
          sex={appData?.sex || 'Male'}
          street_address={appData?.street_address || sessionUser?.address}
          barangay={appData?.barangay || sessionUser?.barangay}
          district={appData?.district || 'District 1'}
          citizen_id_number={effectiveCitizenIdNumber}
          photo_1x1_url={appData?.photo_1x1_url || sessionUser?.photo_1x1_url}
          signature_photo_url={
            appData?.signature_photo_url ||
            appData?.signature_url ||
            appData?.signature_path
          }
          qr_token={appData?.qr_code_token || appData?.qr_token}
          reviewed_at={appData?.reviewed_at}
          submitted_at={appData?.submitted_at}
          valid_until={appData?.valid_until}
          is_pwd={!!(appData?.is_pwd || appData?.pwd)}
          is_non_resident={!!(appData?.is_non_resident || appData?.non_resident)}
          is_solo_parent={!!(appData?.is_solo_parent || appData?.solo_parent)}
          sector_id_number={appData?.sector_id_number || null}
          blood_type={appData?.blood_type}
          emergency_contact={appData?.emergency_contact}
          showStatusBanner={false}
          showPrintActions={true}
        />

        <PhysicalIdClaimStrip appData={appData} isDarkMode={isDarkMode} />

        {/* Civentral City Support / Contact Us Footer Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: dmCard,
              borderColor: dmBorder,
              borderWidth: 1,
              borderRadius: 16,
              padding: 18,
              gap: 12,
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: isDarkMode ? (isNeutralDark ? palette.accentSurface : '#0F2942') : '#EFF6FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Phone size={18} color={isDarkMode ? (isNeutralDark ? palette.accent : '#38BDF8') : '#0284C7'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: dmText }}>
                Civentral City Support
              </Text>
              <Text style={{ fontSize: 12, color: dmSubText }}>
                Official Citizen ID Assistance & Contact Us
              </Text>
            </View>
          </View>

          <View style={{ gap: 8, paddingTop: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 12.5, color: dmSubText }}>
                Official Portal
              </Text>
              <Text
                style={[
                  { fontSize: 13, fontWeight: '700', color: isDarkMode ? (isNeutralDark ? palette.text : '#38BDF8') : '#0284C7' },
                  isNeutralDark && { textDecorationLine: 'underline' },
                ]}
              >
                civentral.gov.ph
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 12.5, color: dmSubText }}>
                Emergency Hotline
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#DC2626' }}>
                {process.env.EXPO_PUBLIC_DRRM_HOTLINE || '911'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 12.5, color: dmSubText }}>
                City Support Desk
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: dmText }}>
                (02) 8000-0000
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 12.5, color: dmSubText }}>
                Support Email
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: dmText }}>
                support@civentral.gov.ph
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, { width: '100%' }, isNeutralDark && { backgroundColor: palette.accentFill }]}
          onPress={onRefreshStatus}
          activeOpacity={0.85}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <RefreshCw size={18} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
            <Text style={[styles.primaryButtonText, isNeutralDark && { color: palette.accentText }]}>Refresh Citizen ID</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

export function VerificationReworkBanners({
  appStatus,
  appData,
}: {
  appStatus: string | null;
  appData: any | null;
}) {
  if (appStatus === 'Returned_For_Correction') {
    return (
      <View style={styles.reworkBanner}>
        <View style={styles.reworkBannerHeader}>
          <TriangleAlert size={24} color="#EA580C" />
          <Text style={styles.reworkBannerTitle}>Correction Required by Civil Registry</Text>
        </View>
        <View style={styles.reworkRemarksBox}>
          <Text style={styles.reworkRemarksLabel}>Official Reviewer Remarks:</Text>
          <Text style={styles.reworkRemarksText}>
            {appData?.admin_action_notes || appData?.rejection_reason || 'Please correct the indicated details or re-upload clearer photos.'}
          </Text>
        </View>
        <Text style={styles.reworkInstructionsText}>
          Your previously submitted details have been pre-filled. Please make the necessary corrections, upload any required assets, and tap &quot;Resubmit Corrected Application&quot;.
        </Text>
      </View>
    );
  }

  if (appStatus === 'Rejected') {
    return (
      <View style={[styles.reworkBanner, { borderColor: '#DC2626', backgroundColor: '#FEF2F2', marginBottom: 16 }]}>
        <View style={styles.reworkBannerHeader}>
          <OctagonX size={24} color="#DC2626" />
          <Text style={[styles.reworkBannerTitle, { color: '#DC2626' }]}>Previous Application Was Rejected</Text>
        </View>
        <View style={[styles.reworkRemarksBox, { backgroundColor: '#FEE2E2' }]}>
          <Text style={[styles.reworkRemarksLabel, { color: '#991B1B' }]}>Rejection Reason:</Text>
          <Text style={[styles.reworkRemarksText, { color: '#7F1D1D' }]}>
            {appData?.rejection_reason || 'Application did not meet registry verification criteria.'}
          </Text>
        </View>
        <Text style={[styles.reworkInstructionsText, { color: '#991B1B' }]}>
          You may review your details below, attach the required clear valid identification, and submit a fresh application.
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#FECACA' }}>
          <Phone size={14} color="#DC2626" />
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#991B1B' }}>
            Civic Inquiries & Appeals Hotline: {process.env.EXPO_PUBLIC_HOTLINE_NUMBER || '(02) 8000-0000'} | support@civentral.gov.ph
          </Text>
        </View>
      </View>
    );
  }

  return null;
}
