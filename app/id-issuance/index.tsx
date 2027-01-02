import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  FileUp,
  IdCard,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react-native';
import { AnimatedSelectDropdown } from '@/src/components/ui/AnimatedSelectDropdown';
import { Badge } from '@/src/components/ui/Badge';
import { useTheme } from '@/src/context/ThemeContext';
import {
  evaluateIdApplicationEligibility,
  formatDisplayDate,
  ID_VALIDITY_YEARS,
  IdApplicationType,
} from '@/src/features/identity/idEligibility';
import { isApprovedVerificationStatus } from '@/src/features/identity/verification/VerificationStatusGuards';
import { AuthService } from '@/src/services/auth-service';
import { IdApplicationRecord, IdIssuanceService } from '@/src/services/id-issuance-service';
import { ProfileService } from '@/src/services/profile-service';

interface IdCategoryOption {
  id: 'citizen_id' | 'barangay_id' | 'pwd_id' | 'senior_citizen_id';
  name: string;
  fullTitle: string;
  badge: string;
  description: string;
  issuingBureau: string;
  claimOffice: string;
  estimatedTurnaround: string;
  primaryDocName: string;
  primaryDocHint: string;
  refPrefix: string;
}

const ID_CATEGORIES: IdCategoryOption[] = [
  {
    id: 'citizen_id',
    name: 'Citizen ID',
    fullTitle: 'Civentral Citizen Unified ID Card',
    badge: 'CITY-WIDE',
    description:
      'Unified Civentral City resident identification for municipal windows, public services, and city programs.',
    issuingBureau: 'Civentral Civil Registry & Identity Management Bureau',
    claimOffice: 'Civentral City Hall - Civil Registry Release Window 6',
    estimatedTurnaround: '3 to 5 Business Days',
    primaryDocName: 'Valid Identification Document',
    primaryDocHint: 'PhilSys National ID, Passport, Driver License, UMID, or PSA Birth Certificate',
    refPrefix: 'CIV-CIT',
  },
  {
    id: 'barangay_id',
    name: 'Barangay ID',
    fullTitle: 'Civentral Barangay Resident Identification Card',
    badge: 'LOCAL BARANGAY',
    description:
      'Community-level official identification certifying active residency within your Civentral City barangay.',
    issuingBureau: 'Civentral Barangay Secretariat & Records Office',
    claimOffice: 'Local Barangay Hall - Administrative Records Desk',
    estimatedTurnaround: '1 to 2 Business Days',
    primaryDocName: 'Proof of Identity & Barangay Residency',
    primaryDocHint: 'Any valid ID plus utility bill stub, lease contract, or barangay certification',
    refPrefix: 'CIV-BRGY',
  },
  {
    id: 'pwd_id',
    name: 'PWD ID',
    fullTitle: 'Civentral Persons with Disability Card (RA 10754)',
    badge: 'RA 10754',
    description:
      'Official PWD identification card under RA 10754 granting statutory discounts, medical benefits, and priority lanes.',
    issuingBureau: 'Civentral Persons with Disability Affairs Office (PDAO)',
    claimOffice: 'Civentral PDAO Counter - City Hall Ground Floor',
    estimatedTurnaround: '3 to 5 Business Days',
    primaryDocName: 'Clinical Medical Certificate / Disability Assessment',
    primaryDocHint: 'Medical certificate or clinical assessment signed by a licensed physician',
    refPrefix: 'CIV-PWD',
  },
  {
    id: 'senior_citizen_id',
    name: 'Senior Citizen ID',
    fullTitle: 'Civentral OSCA Senior Citizen Card (RA 9994)',
    badge: 'AGE 60+',
    description:
      'Official OSCA card for Civentral City residents aged 60 and above under RA 9994.',
    issuingBureau: 'Civentral Office of Senior Citizens Affairs (OSCA)',
    claimOffice: 'Civentral OSCA Main Building - City Hall Complex',
    estimatedTurnaround: '2 to 4 Business Days',
    primaryDocName: 'Proof of Age 60+ (PSA Birth Certificate or Valid ID)',
    primaryDocHint: 'PSA Birth Certificate, Passport, or Voter Record confirming age 60 or above',
    refPrefix: 'CIV-SR',
  },
];

const APPLICATION_TYPES = ['New Application', 'Renewal', 'Replacement'] as const;
const GENDER_OPTIONS = ['Male', 'Female'] as const;
const CIVIL_STATUS_OPTIONS = ['Single', 'Married', 'Widowed', 'Separated'] as const;
const DISTRICT_OPTIONS = ['District 1', 'District 2', 'District 3'] as const;

const STATUS_FILTERS = [
  'All',
  'Pending Review',
  'Under Review',
  'Approved',
  'Ready to Print',
  'Ready for Release',
  'Claimed',
  'Rejected',
] as const;

type StatusFilterOption = (typeof STATUS_FILTERS)[number];

const CATEGORY_NAMES = ID_CATEGORIES.map((c) => c.name);

function getStatusBadgeVariant(
  status: string
): 'info' | 'success' | 'warning' | 'danger' | 'neutral' {
  const norm = status.trim().toLowerCase();
  if (norm === 'claimed' || norm === 'completed') return 'success';
  if (norm === 'approved' || norm === 'ready to print' || norm === 'ready for release') return 'info';
  if (norm === 'rejected') return 'danger';
  return 'warning';
}

export default function IdIssuanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string; category?: string }>();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const [activeTab, setActiveTab] = useState<'apply' | 'status'>(
    params.tab === 'status' ? 'status' : 'apply'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>('All');
  const [applications, setApplications] = useState<IdApplicationRecord[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const initialCategory = useMemo(() => {
    if (params.category) {
      const match = ID_CATEGORIES.find((c) => c.id === params.category);
      if (match) return match;
    }
    return ID_CATEGORIES[0];
  }, [params.category]);

  const [selectedCategory, setSelectedCategory] = useState<IdCategoryOption>(initialCategory);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [applicationType, setApplicationType] =
    useState<IdApplicationType>('New Application');
  const [isCivilDropdownOpen, setIsCivilDropdownOpen] = useState(false);

  const [verificationStatus, setVerificationStatus] = useState<string>('Not_Submitted');
  const [verificationData, setVerificationData] = useState<any | null>(null);
  const [isCheckingVerification, setIsCheckingVerification] = useState<boolean>(true);

  // Constituent form fields (auto-filled via empty-only updates)
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [suffix, setSuffix] = useState('');
  const [gender, setGender] = useState<(typeof GENDER_OPTIONS)[number]>('Male');
  const [birthDate, setBirthDate] = useState('');
  const [civilStatus, setCivilStatus] = useState<(typeof CIVIL_STATUS_OPTIONS)[number]>('Single');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [barangay, setBarangay] = useState('');
  const [district, setDistrict] = useState<(typeof DISTRICT_OPTIONS)[number]>('District 1');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [eSignatureName, setESignatureName] = useState('');

  const [primaryDocAsset, setPrimaryDocAsset] = useState<{ name: string; uri: string } | null>(null);
  const [photo2x2Asset, setPhoto2x2Asset] = useState<{ name: string; uri: string } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    referenceNo: string;
    categoryName: string;
    applicationType: string;
    claimOffice: string;
    estimatedTurnaround: string;
    status: string;
  } | null>(null);

  const loadApplications = useCallback(async () => {
    const session = AuthService.getCurrentUser();
    const uid = session.citizen_user_id || session.user?.citizen_user_id;
    const userEmail = session.email || session.user?.email;

    try {
      setIsLoadingApps(true);
      const list = await IdIssuanceService.getMyApplications(
        uid ? Number(uid) : undefined,
        userEmail || undefined
      );
      setApplications(list);
    } finally {
      setIsLoadingApps(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    let mounted = true;

    const pickFirst = (...candidates: unknown[]): string => {
      for (const c of candidates) {
        if (typeof c === 'string' && c.trim()) return c.trim();
      }
      return '';
    };

    const fillIfEmpty = (
      setter: React.Dispatch<React.SetStateAction<string>>,
      nextVal?: string | null
    ) => {
      const trimmed = typeof nextVal === 'string' ? nextVal.trim() : '';
      if (!trimmed) return;
      setter((prev) => (prev.trim() ? prev : trimmed));
    };

    async function hydrateFormFields() {
      let resolvedId: number | undefined;
      let resolvedEmail: string | undefined;
      let resolvedPhone: string | undefined;

      try {
        const session = AuthService.getCurrentUser();
        const u = (session.user || {}) as any;
        const uAddr = u.address && typeof u.address === 'object' ? u.address : undefined;

        const sessionFullName = pickFirst(
          u.fullName,
          u.full_name,
          `${u.first_name || ''} ${u.last_name || ''}`.trim()
        );
        const sessionStreet = pickFirst(
          u.street_address,
          u.home_address,
          u.residential_address,
          typeof u.address === 'string' ? u.address : '',
          uAddr?.street_address,
          uAddr?.street
        );
        const sessionBarangay = pickFirst(
          u.barangay,
          u.barangay_name,
          u.brgy,
          uAddr?.barangay,
          uAddr?.barangay_name
        );

        if (mounted) {
          fillIfEmpty(setFirstName, u.first_name);
          fillIfEmpty(setMiddleName, u.middle_name);
          fillIfEmpty(setLastName, u.last_name);
          fillIfEmpty(setSuffix, u.suffix);
          fillIfEmpty(setPhone, pickFirst(u.mobile_number, u.phone, session.phone));
          fillIfEmpty(setEmail, pickFirst(u.email, session.email));
          fillIfEmpty(setStreetAddress, sessionStreet);
          fillIfEmpty(setBarangay, sessionBarangay);
          fillIfEmpty(setBirthDate, pickFirst(u.birth_date, u.birthDate));
          fillIfEmpty(setESignatureName, sessionFullName);
        }

        resolvedId = session.citizen_user_id || u.citizen_user_id || undefined;
        resolvedEmail = pickFirst(session.email, u.email) || undefined;
        resolvedPhone = pickFirst(session.phone, u.mobile_number, u.phone) || undefined;

        if (!resolvedId && !resolvedEmail && !resolvedPhone) {
          if (mounted) {
            setVerificationStatus('Not_Submitted');
            setVerificationData(null);
          }
          return;
        }

        const [profileSettled, verifSettled] = await Promise.allSettled([
          ProfileService.getProfile(resolvedEmail, resolvedId, resolvedPhone),
          ProfileService.getVerificationStatus(resolvedId, resolvedEmail),
        ]);

        if (
          mounted &&
          profileSettled.status === 'fulfilled' &&
          profileSettled.value?.status === 'success' &&
          profileSettled.value.data
        ) {
          const d = profileSettled.value.data as any;
          const dp = d.profile && typeof d.profile === 'object' ? d.profile : undefined;
          const da = d.address && typeof d.address === 'object' ? d.address : undefined;

          const pStreet = pickFirst(
            d.street_address,
            d.home_address,
            d.residential_address,
            typeof d.address === 'string' ? d.address : '',
            dp?.street_address,
            dp?.address,
            da?.street_address
          );
          const pBarangay = pickFirst(
            d.barangay,
            d.barangay_name,
            dp?.barangay,
            da?.barangay
          );

          fillIfEmpty(setFirstName, d.first_name);
          fillIfEmpty(setMiddleName, d.middle_name);
          fillIfEmpty(setLastName, d.last_name);
          fillIfEmpty(setSuffix, d.suffix);
          fillIfEmpty(setPhone, pickFirst(d.phone, d.mobile_number));
          fillIfEmpty(setEmail, d.email);
          fillIfEmpty(setStreetAddress, pStreet);
          fillIfEmpty(setBarangay, pBarangay);
          fillIfEmpty(setBirthDate, pickFirst(d.birthDate, d.birth_date));
          fillIfEmpty(
            setESignatureName,
            pickFirst(d.fullName, `${d.first_name || ''} ${d.last_name || ''}`.trim())
          );

          if (d.civilStatus && CIVIL_STATUS_OPTIONS.includes(d.civilStatus)) {
            setCivilStatus(d.civilStatus);
          }
        }

        if (mounted && verifSettled.status === 'fulfilled' && verifSettled.value) {
          const vr = verifSettled.value as any;
          const vd = vr.data && typeof vr.data === 'object' ? vr.data : {};
          const merged = { ...vd, ...vr };

          setVerificationStatus(String(merged.verification_status || 'Not_Submitted'));
          setVerificationData(merged.data || merged);

          fillIfEmpty(setFirstName, merged.first_name);
          fillIfEmpty(setMiddleName, merged.middle_name);
          fillIfEmpty(setLastName, merged.last_name);
          fillIfEmpty(setSuffix, merged.suffix);
          fillIfEmpty(setStreetAddress, pickFirst(merged.street_address, merged.address));
          fillIfEmpty(setBarangay, pickFirst(merged.barangay, merged.barangay_name));
          fillIfEmpty(setBirthDate, merged.birth_date);
          fillIfEmpty(setPhone, pickFirst(merged.mobile_number, merged.phone));
          fillIfEmpty(setEmail, merged.email);
          fillIfEmpty(
            setESignatureName,
            `${merged.first_name || ''} ${merged.last_name || ''}`.trim()
          );
          if (typeof merged.sex === 'string' && merged.sex.toLowerCase() === 'female') {
            setGender('Female');
          }
          if (merged.civil_status && CIVIL_STATUS_OPTIONS.includes(merged.civil_status)) {
            setCivilStatus(merged.civil_status);
          }
          if (merged.district && DISTRICT_OPTIONS.includes(merged.district)) {
            setDistrict(merged.district);
          }
        }
      } catch (err) {
        console.warn('[IdIssuanceScreen] Could not pre-fill constituent fields:', err);
      } finally {
        if (mounted) {
          setIsCheckingVerification(false);
        }
      }
    }

    void hydrateFormFields();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    const session = AuthService.getCurrentUser();
    const uid = session.citizen_user_id || session.user?.citizen_user_id || undefined;
    const uEmail = session.email || session.user?.email || undefined;
    if (!uid && !uEmail) {
      setVerificationStatus('Not_Submitted');
      setVerificationData(null);
      return;
    }
    try {
      const vr: any = await ProfileService.getVerificationStatus(uid, uEmail);
      const vd = vr?.data && typeof vr.data === 'object' ? vr.data : {};
      const merged = { ...vd, ...vr };
      setVerificationStatus(String(merged.verification_status || 'Not_Submitted'));
      setVerificationData(merged.data || merged);
    } catch {
      // Preserve existing state cleanly on transient offline refresh
    }
  }, []);

  const isCitizenVerified = isApprovedVerificationStatus(verificationStatus);

  const eligibility = useMemo(
    () =>
      evaluateIdApplicationEligibility({
        isCitizenVerified,
        categoryId: selectedCategory.id,
        verificationData,
        applications,
      }),
    [isCitizenVerified, selectedCategory.id, verificationData, applications]
  );

  const activeApplicationType: IdApplicationType = useMemo(() => {
    if (applicationType === 'New Application' && eligibility.canSelectNew) return 'New Application';
    if (applicationType === 'Renewal' && eligibility.canSelectRenewal) return 'Renewal';
    if (applicationType === 'Replacement' && eligibility.canSelectReplacement) return 'Replacement';
    return eligibility.recommendedType;
  }, [applicationType, eligibility]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([loadApplications(), refreshVerificationStatus()]).finally(() =>
      setRefreshing(false)
    );
  }, [loadApplications, refreshVerificationStatus]);

  const handlePickImage = async (target: 'primaryDoc' | 'photo2x2') => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow photo library access to attach an image.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: target === 'photo2x2',
        aspect: target === 'photo2x2' ? [1, 1] : undefined,
        quality: 0.7,
        base64: true,
      });

      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      const dataUri = asset.base64 ? `data:${mime};base64,${asset.base64}` : asset.uri;
      const fileName = asset.fileName || (target === 'photo2x2' ? 'photo_2x2.jpg' : 'supporting_doc.jpg');

      if (target === 'primaryDoc') {
        setPrimaryDocAsset({ name: fileName, uri: dataUri });
      } else {
        setPhoto2x2Asset({ name: fileName, uri: dataUri });
      }
    } catch {
      Alert.alert('Attachment Error', 'Unable to open the image picker right now.');
    }
  };

  const handleSubmit = async () => {
    setSubmitError(null);

    if (!eligibility.isVerified) {
      setSubmitError('Please complete Verified ID approval first before filing an ID request.');
      return;
    }
    if (!eligibility.canSubmitAny && eligibility.activeOpenRequest) {
      setSubmitError(
        `You already have an active ${eligibility.activeOpenRequest.status} request (${eligibility.activeOpenRequest.reference_no}) for this ID category.`
      );
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setSubmitError('First name and last name are required.');
      return;
    }
    if (!phone.trim()) {
      setSubmitError('Contact number is required for claim notifications.');
      return;
    }
    if (!streetAddress.trim() || !barangay.trim()) {
      setSubmitError('Residential street address and barangay are required.');
      return;
    }

    const session = AuthService.getCurrentUser();
    const uid = session.citizen_user_id || session.user?.citizen_user_id || null;
    const refNo = `${selectedCategory.refPrefix}-${new Date().getFullYear()}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;

    setIsSubmitting(true);
    try {
      const res = await IdIssuanceService.submitApplication({
        reference_no: refNo,
        id_category: selectedCategory.id,
        id_title: selectedCategory.fullTitle,
        application_type: activeApplicationType,
        first_name: firstName.trim(),
        middle_name: middleName.trim(),
        last_name: lastName.trim(),
        suffix: suffix.trim(),
        gender,
        birthdate: birthDate.trim() || undefined,
        civil_status: civilStatus,
        contact_number: phone.trim(),
        email: email.trim() || undefined,
        street_address: streetAddress.trim(),
        barangay: barangay.trim(),
        district,
        emergency_contact_name: emergencyContactName.trim() || null,
        emergency_contact_phone: emergencyContactPhone.trim() || null,
        emergency_contact_relation: emergencyContactName.trim() ? 'Emergency Contact' : null,
        e_signature_name:
          eSignatureName.trim() || `${firstName.trim()} ${lastName.trim()}`.trim(),
        signature_mode: 'esignature',
        issuing_bureau: selectedCategory.issuingBureau,
        primary_doc_name: primaryDocAsset?.name || selectedCategory.primaryDocName,
        primary_doc_url: primaryDocAsset?.uri || null,
        photo_2x2_url: photo2x2Asset?.uri || null,
        claim_office: selectedCategory.claimOffice,
        estimated_turnaround: selectedCategory.estimatedTurnaround,
        citizen_user_id: uid ? Number(uid) : null,
      });

      if (!res.success) {
        setSubmitError(res.message || 'Could not submit ID issuance request.');
        return;
      }

      setSubmittedReceipt({
        referenceNo: res.data?.reference_no || refNo,
        categoryName: selectedCategory.name,
        applicationType: activeApplicationType,
        claimOffice: res.data?.claim_office || selectedCategory.claimOffice,
        estimatedTurnaround: res.data?.estimated_turnaround || selectedCategory.estimatedTurnaround,
        status: res.data?.status || 'Pending Review',
      });
      await loadApplications();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (activeTab === 'status') {
      setActiveTab('apply');
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/services' as any);
    }
  };

  const filteredApplications = useMemo(() => {
    if (statusFilter === 'All') return applications;
    return applications.filter(
      (item) => String(item.status || '').trim().toLowerCase() === statusFilter.toLowerCase()
    );
  }, [applications, statusFilter]);

  const cardSurface = isDarkMode ? palette.surface : '#FFFFFF';
  const cardBorder = isDarkMode ? palette.border : '#E2E8F0';
  const insetSurface = isDarkMode ? palette.bg : '#F8FAFC';
  const accentColor = isDarkMode ? palette.accent : '#1E3A8A';
  const primaryFill = isNeutralDark ? palette.accentFill : '#1E3A8A';
  const textPrimary = isDarkMode ? palette.text : '#0F172A';
  const textSecondary = isDarkMode ? palette.textSecondary : '#334155';
  const textMuted = isDarkMode ? palette.textMuted : '#64748B';
  const accentTint = isDarkMode ? palette.accentSurface : '#EFF6FF';
  const accentTintBorder = isDarkMode ? palette.accentBorder : '#BFDBFE';

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safeArea, { backgroundColor: palette.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 124 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={accentColor}
            colors={[palette.accentFill]}
          />
        }
      >
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
          <ChevronLeft size={16} color={accentColor} />
          <Text style={[styles.backText, { color: accentColor }]}>
            {activeTab === 'status' ? 'Back to Apply for ID' : 'Back to Services'}
          </Text>
        </TouchableOpacity>

        {/* SEGMENTED TABS */}
        <View
          style={[
            styles.tabSegmentContainer,
            { backgroundColor: cardSurface, borderColor: cardBorder },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'apply' && { backgroundColor: primaryFill },
            ]}
            onPress={() => setActiveTab('apply')}
            activeOpacity={0.85}
          >
            <CreditCard
              size={15}
              color={activeTab === 'apply' ? palette.accentText : textMuted}
            />
            <Text
              style={[
                styles.tabSegmentText,
                { color: activeTab === 'apply' ? palette.accentText : textMuted },
                activeTab === 'apply' && { fontWeight: '800' },
              ]}
            >
              Apply for ID
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'status' && { backgroundColor: primaryFill },
            ]}
            onPress={() => setActiveTab('status')}
            activeOpacity={0.85}
          >
            <ClipboardList
              size={15}
              color={activeTab === 'status' ? palette.accentText : textMuted}
            />
            <Text
              style={[
                styles.tabSegmentText,
                { color: activeTab === 'status' ? palette.accentText : textMuted },
                activeTab === 'status' && { fontWeight: '800' },
              ]}
            >
              Application Status ({applications.length})
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'apply' ? (
          isCheckingVerification ? (
            <View
              style={[
                styles.card,
                { backgroundColor: cardSurface, borderColor: cardBorder, alignItems: 'center', paddingVertical: 28 },
              ]}
            >
              <ActivityIndicator color={accentColor} />
              <Text style={[styles.helperCopy, { color: textMuted, marginTop: 8 }]}>
                Checking Verified ID eligibility...
              </Text>
            </View>
          ) : !isCitizenVerified ? (
            <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder, gap: 12 }]}>
              <View style={styles.sectionTitleRow}>
                <ShieldCheck size={20} color={accentColor} />
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  Verified ID Required
                </Text>
              </View>
              <Text style={[styles.helperCopy, { color: textSecondary }]}>
                {verificationStatus === 'Pending' || verificationStatus === 'Under_Review'
                  ? 'Your Verified ID submission is currently under review. You can apply for or renew physical and sectoral IDs once Civil Registry approves your identity.'
                  : 'Complete your Verified ID application first before applying for Citizen, Barangay, PWD, or Senior Citizen IDs.'}
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: primaryFill }]}
                onPress={() => router.push('/(auth)/verify-citizen' as any)}
                activeOpacity={0.85}
              >
                <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                  {verificationStatus === 'Pending' || verificationStatus === 'Under_Review'
                    ? 'Check Verified ID Status'
                    : 'Go to Verified ID'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : submittedReceipt ? (
            <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder }]}>
              <View style={styles.receiptHeader}>
                <CheckCircle2 size={34} color="#10B981" />
                <Text style={[styles.receiptTitle, { color: textPrimary }]}>
                  {submittedReceipt.categoryName} Application Filed
                </Text>
                <Text style={[styles.receiptSub, { color: textMuted }]}>
                  Submitted to Civentral City ID Issuance Registry
                </Text>
              </View>

              <View
                style={[
                  styles.summaryBox,
                  { backgroundColor: insetSurface, borderColor: cardBorder },
                ]}
              >
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: textMuted }]}>Reference No.</Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]}>
                    {submittedReceipt.referenceNo}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: textMuted }]}>Application Type</Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]}>
                    {submittedReceipt.applicationType}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: textMuted }]}>Status</Text>
                  <Badge label={submittedReceipt.status} variant="warning" />
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: textMuted }]}>Claim Office</Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]} numberOfLines={2}>
                    {submittedReceipt.claimOffice}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: textMuted }]}>Turnaround</Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]}>
                    {submittedReceipt.estimatedTurnaround}
                  </Text>
                </View>
              </View>

              <View style={styles.receiptActions}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: primaryFill }]}
                  onPress={() => {
                    setSubmittedReceipt(null);
                    setActiveTab('status');
                  }}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                    Track Application Status
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    { backgroundColor: insetSurface, borderColor: cardBorder },
                  ]}
                  onPress={() => setSubmittedReceipt(null)}
                >
                  <Text style={[styles.secondaryBtnText, { color: textPrimary }]}>
                    Submit Another ID Request
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {/* CONSOLIDATED CATEGORY & TYPE SELECTORS */}
              <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder }]}>
                <View style={styles.sectionTitleRow}>
                  <IdCard size={18} color={accentColor} />
                  <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                    ID Selection &amp; Request Type
                  </Text>
                </View>

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>ID Category *</Text>
                <AnimatedSelectDropdown
                  options={CATEGORY_NAMES}
                  value={selectedCategory.name}
                  isOpen={isCategoryDropdownOpen}
                  onToggle={() => {
                    setIsCategoryDropdownOpen((prev) => !prev);
                    setIsCivilDropdownOpen(false);
                  }}
                  onSelect={(name) => {
                    const found = ID_CATEGORIES.find((c) => c.name === name);
                    if (found) {
                      setSelectedCategory(found);
                      const nextEligibility = evaluateIdApplicationEligibility({
                        isCitizenVerified,
                        categoryId: found.id,
                        verificationData,
                        applications,
                      });
                      setApplicationType(nextEligibility.recommendedType);
                    }
                    setIsCategoryDropdownOpen(false);
                  }}
                  maxHeight={220}
                />

                <View
                  style={[
                    styles.categorySummary,
                    { backgroundColor: accentTint, borderColor: accentTintBorder },
                  ]}
                >
                  <View style={styles.categorySummaryTop}>
                    <Text style={[styles.categorySummaryTitle, { color: textPrimary }]}>
                      {selectedCategory.fullTitle}
                    </Text>
                    <Badge label={selectedCategory.badge} variant="info" />
                  </View>
                  <Text style={[styles.categorySummaryDesc, { color: textSecondary }]}>
                    {selectedCategory.description}
                  </Text>
                  <View style={styles.categoryMetaRow}>
                    <Building2 size={13} color={textMuted} />
                    <Text style={[styles.categoryMetaText, { color: textMuted }]}>
                      {selectedCategory.claimOffice}
                    </Text>
                  </View>
                  <View style={styles.categoryMetaRow}>
                    <Clock size={13} color={textMuted} />
                    <Text style={[styles.categoryMetaText, { color: textMuted }]}>
                      Turnaround: {selectedCategory.estimatedTurnaround} · Validity:{' '}
                      {ID_VALIDITY_YEARS[selectedCategory.id] === null
                        ? 'Lifetime'
                        : `${ID_VALIDITY_YEARS[selectedCategory.id]} Year${
                            ID_VALIDITY_YEARS[selectedCategory.id] === 1 ? '' : 's'
                          }`}
                      {eligibility.validUntil ? ` · Expires ${formatDisplayDate(eligibility.validUntil)}` : ''}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>Application Type *</Text>
                <View style={styles.chipRow}>
                  {APPLICATION_TYPES.map((opt) => {
                    const isAllowed =
                      opt === 'New Application'
                        ? eligibility.canSelectNew
                        : opt === 'Renewal'
                          ? eligibility.canSelectRenewal
                          : eligibility.canSelectReplacement;
                    const selected = activeApplicationType === opt && isAllowed;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.choiceChip,
                          { backgroundColor: insetSurface, borderColor: cardBorder },
                          selected && { borderColor: accentColor, backgroundColor: accentTint },
                          !isAllowed && { opacity: 0.45 },
                        ]}
                        disabled={!isAllowed}
                        onPress={() => setApplicationType(opt)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.choiceChipInner}>
                          {!isAllowed ? <Lock size={12} color={textMuted} /> : null}
                          <Text
                            style={[
                              styles.choiceChipText,
                              { color: selected ? accentColor : textSecondary },
                              selected && { fontWeight: '700' },
                            ]}
                          >
                            {opt === 'New Application' ? 'New ID' : opt}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {!eligibility.canSubmitAny && eligibility.activeOpenRequest ? (
                  <View
                    style={[
                      styles.eligibilityBanner,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                  >
                    <Text style={[styles.helperCopy, { color: textSecondary }]}>
                      You already have an active {eligibility.activeOpenRequest.status} request (
                      {eligibility.activeOpenRequest.reference_no}) for {selectedCategory.name}. Track
                      it in Application Status before filing another.
                    </Text>
                  </View>
                ) : (
                  <>
                    {eligibility.newDisabledReason ? (
                      <Text style={[styles.helperCopy, { color: textMuted }]}>
                        {eligibility.newDisabledReason}
                      </Text>
                    ) : null}
                    {eligibility.renewalDisabledReason ? (
                      <Text style={[styles.helperCopy, { color: textMuted }]}>
                        {eligibility.renewalDisabledReason}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>

              {/* CONSTITUENT DETAILS */}
              <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder }]}>
                <View style={styles.sectionTitleRow}>
                  <UserCheck size={18} color={accentColor} />
                  <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                    Constituent Information
                  </Text>
                </View>

                <View style={styles.rowTwoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>First Name *</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="First name"
                      placeholderTextColor="#94A3B8"
                      value={firstName}
                      onChangeText={setFirstName}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Middle Name</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="Middle name"
                      placeholderTextColor="#94A3B8"
                      value={middleName}
                      onChangeText={setMiddleName}
                    />
                  </View>
                </View>

                <View style={styles.rowTwoCol}>
                  <View style={{ flex: 1.5 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Last Name *</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="Last name"
                      placeholderTextColor="#94A3B8"
                      value={lastName}
                      onChangeText={setLastName}
                    />
                  </View>
                  <View style={{ flex: 0.7 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Suffix</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="Jr."
                      placeholderTextColor="#94A3B8"
                      value={suffix}
                      onChangeText={setSuffix}
                    />
                  </View>
                </View>

                <View style={styles.rowTwoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Gender</Text>
                    <View style={styles.chipRow}>
                      {GENDER_OPTIONS.map((opt) => {
                        const selected = gender === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            style={[
                              styles.choiceChip,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                              selected && { borderColor: accentColor, backgroundColor: accentTint },
                            ]}
                            onPress={() => setGender(opt)}
                          >
                            <Text
                              style={[
                                styles.choiceChipText,
                                { color: selected ? accentColor : textSecondary },
                                selected && { fontWeight: '700' },
                              ]}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Birthdate</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor="#94A3B8"
                      value={birthDate}
                      onChangeText={setBirthDate}
                    />
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>Civil Status</Text>
                <AnimatedSelectDropdown
                  options={CIVIL_STATUS_OPTIONS}
                  value={civilStatus}
                  isOpen={isCivilDropdownOpen}
                  onToggle={() => {
                    setIsCivilDropdownOpen((prev) => !prev);
                    setIsCategoryDropdownOpen(false);
                  }}
                  onSelect={(opt) => {
                    setCivilStatus(opt as (typeof CIVIL_STATUS_OPTIONS)[number]);
                    setIsCivilDropdownOpen(false);
                  }}
                  maxHeight={180}
                />

                <View style={styles.rowTwoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>
                      Contact Number *
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="09XXXXXXXXX"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>Email Address</Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="citizen@civentral.gov.ph"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>
                  Residential Street Address *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                  ]}
                  placeholder="House/Lot No., Street, Subdivision"
                  placeholderTextColor="#94A3B8"
                  value={streetAddress}
                  onChangeText={setStreetAddress}
                />

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>Barangay *</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                  ]}
                  placeholder="Barangay"
                  placeholderTextColor="#94A3B8"
                  value={barangay}
                  onChangeText={setBarangay}
                />

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>District</Text>
                <View style={styles.chipRow}>
                  {DISTRICT_OPTIONS.map((dist) => {
                    const selected = district === dist;
                    return (
                      <TouchableOpacity
                        key={dist}
                        style={[
                          styles.choiceChip,
                          { backgroundColor: insetSurface, borderColor: cardBorder },
                          selected && { borderColor: accentColor, backgroundColor: accentTint },
                        ]}
                        onPress={() => setDistrict(dist)}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: selected ? accentColor : textSecondary },
                            selected && { fontWeight: '700' },
                          ]}
                        >
                          {dist}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* REQUIREMENTS & EMERGENCY CONTACT */}
              <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder }]}>
                <View style={styles.sectionTitleRow}>
                  <ShieldCheck size={18} color={accentColor} />
                  <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                    Supporting Document &amp; Signature
                  </Text>
                </View>

                <Text style={[styles.helperCopy, { color: textMuted }]}>
                  Required for {selectedCategory.name}: {selectedCategory.primaryDocName} (
                  {selectedCategory.primaryDocHint}).
                </Text>

                <View style={styles.rowTwoCol}>
                  <TouchableOpacity
                    style={[
                      styles.attachBtn,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                    onPress={() => void handlePickImage('primaryDoc')}
                  >
                    <FileUp size={16} color={accentColor} />
                    <Text style={[styles.attachBtnText, { color: textPrimary }]} numberOfLines={1}>
                      {primaryDocAsset ? primaryDocAsset.name : 'Attach Document'}
                    </Text>
                    {primaryDocAsset ? (
                      <TouchableOpacity
                        onPress={() => setPrimaryDocAsset(null)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <X size={14} color={textMuted} />
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.attachBtn,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                    onPress={() => void handlePickImage('photo2x2')}
                  >
                    <FileText size={16} color={accentColor} />
                    <Text style={[styles.attachBtnText, { color: textPrimary }]} numberOfLines={1}>
                      {photo2x2Asset ? photo2x2Asset.name : 'Attach 2x2 Photo'}
                    </Text>
                    {photo2x2Asset ? (
                      <TouchableOpacity
                        onPress={() => setPhoto2x2Asset(null)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <X size={14} color={textMuted} />
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>
                </View>

                <View style={styles.rowTwoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>
                      Emergency Contact
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="Full name"
                      placeholderTextColor="#94A3B8"
                      value={emergencyContactName}
                      onChangeText={setEmergencyContactName}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textSecondary }]}>
                      Emergency Phone
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                      ]}
                      placeholder="09XXXXXXXXX"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      value={emergencyContactPhone}
                      onChangeText={setEmergencyContactPhone}
                    />
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: textSecondary }]}>
                  Applicant E-Signature (Printed Name)
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: insetSurface, borderColor: cardBorder, color: textPrimary },
                  ]}
                  placeholder="Full legal name"
                  placeholderTextColor="#94A3B8"
                  value={eSignatureName}
                  onChangeText={setESignatureName}
                />

                {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: primaryFill,
                      opacity: isSubmitting || !eligibility.canSubmitAny ? 0.55 : 1,
                    },
                  ]}
                  onPress={() => void handleSubmit()}
                  disabled={isSubmitting || !eligibility.canSubmitAny}
                  activeOpacity={0.85}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={palette.accentText} />
                  ) : (
                    <View style={styles.submitInner}>
                      <Send size={16} color={palette.accentText} />
                      <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                        Submit {selectedCategory.name} Request
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )
        ) : (
          <View style={{ gap: 12 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterStrip}
            >
              {STATUS_FILTERS.map((filter) => {
                const active = statusFilter === filter;
                return (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterChip,
                      { backgroundColor: cardSurface, borderColor: cardBorder },
                      active && { backgroundColor: primaryFill, borderColor: primaryFill },
                    ]}
                    onPress={() => setStatusFilter(filter)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? palette.accentText : textSecondary },
                        active && { fontWeight: '700' },
                      ]}
                    >
                      {filter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {isLoadingApps ? (
              <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder, alignItems: 'center', paddingVertical: 28 }]}>
                <ActivityIndicator color={accentColor} />
                <Text style={[styles.helperCopy, { color: textMuted, marginTop: 8 }]}>
                  Loading ID applications...
                </Text>
              </View>
            ) : filteredApplications.length === 0 ? (
              <View style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder, alignItems: 'center', paddingVertical: 28, gap: 10 }]}>
                <CreditCard size={28} color={textMuted} />
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  No ID Applications Found
                </Text>
                <Text style={[styles.helperCopy, { color: textMuted, textAlign: 'center' }]}>
                  {statusFilter === 'All'
                    ? 'Submit a Citizen, Barangay, PWD, or Senior Citizen ID application to track its release status here.'
                    : `No applications currently marked "${statusFilter}".`}
                </Text>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { backgroundColor: insetSurface, borderColor: cardBorder }]}
                  onPress={() => void loadApplications()}
                >
                  <View style={styles.submitInner}>
                    <RefreshCw size={14} color={textPrimary} />
                    <Text style={[styles.secondaryBtnText, { color: textPrimary }]}>Refresh</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : (
              filteredApplications.map((app) => (
                <View
                  key={String(app.id || app.reference_no)}
                  style={[styles.card, { backgroundColor: cardSurface, borderColor: cardBorder }]}
                >
                  <View style={styles.statusCardHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.statusRef, { color: accentColor }]}>
                        {app.reference_no}
                      </Text>
                      <Text style={[styles.statusTitle, { color: textPrimary }]}>
                        {app.id_title}
                      </Text>
                    </View>
                    <Badge
                      label={app.status}
                      variant={getStatusBadgeVariant(app.status)}
                    />
                  </View>

                  <View
                    style={[
                      styles.summaryBox,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                  >
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryLabel, { color: textMuted }]}>Request Type</Text>
                      <Text style={[styles.summaryValue, { color: textPrimary }]}>
                        {app.application_type}
                      </Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryLabel, { color: textMuted }]}>Claim Office</Text>
                      <Text style={[styles.summaryValue, { color: textPrimary }]} numberOfLines={2}>
                        {app.claim_office}
                      </Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryLabel, { color: textMuted }]}>Turnaround</Text>
                      <Text style={[styles.summaryValue, { color: textPrimary }]}>
                        {app.estimated_turnaround}
                      </Text>
                    </View>
                    {app.released_at ? (
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryLabel, { color: textMuted }]}>Released</Text>
                        <Text style={[styles.summaryValue, { color: textPrimary }]}>
                          {String(app.released_at).slice(0, 10)}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {app.rejection_reason || app.review_notes ? (
                    <Text style={[styles.helperCopy, { color: textSecondary }]}>
                      {app.rejection_reason || app.review_notes}
                    </Text>
                  ) : null}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  tabSegmentContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabSegmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabSegmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  rowTwoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  choiceChip: {
    flex: 1,
    minWidth: 72,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  choiceChipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  eligibilityBanner: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 10,
  },
  choiceChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  categorySummary: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  categorySummaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categorySummaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  categorySummaryDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  categoryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryMetaText: {
    fontSize: 11.5,
    flex: 1,
  },
  helperCopy: {
    fontSize: 12,
    lineHeight: 17,
  },
  attachBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  attachBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  errorText: {
    fontSize: 12.5,
    color: '#DC2626',
    fontWeight: '600',
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  receiptHeader: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  receiptTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  receiptSub: {
    fontSize: 12.5,
  },
  summaryBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  receiptActions: {
    gap: 8,
    marginTop: 4,
  },
  filterStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusRef: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  statusTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
  },
});
