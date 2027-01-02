import React, { useCallback, useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  ClipboardList,
  Clock,
  FileCheck,
  FilePlus2,
  FileText,
  HeartHandshake,
  Home,
  QrCode,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react-native';
import { AnimatedSelectDropdown } from '@/src/components/ui/AnimatedSelectDropdown';
import { Badge } from '@/src/components/ui/Badge';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { ProfileService } from '@/src/services/profile-service';
import { CertificateService } from '@/src/services/certificate-service';
import {
  CertificateClaimVoucherCard,
  CertificateClaimVoucherModal,
  ClaimVoucherData,
} from '@/src/components/CertificateClaimVoucherModal';

export interface CertificateType {
  id: string;
  name: string;
  badge: string;
  iconKey:
    | 'file-text'
    | 'home'
    | 'heart'
    | 'shield'
    | 'award'
    | 'briefcase'
    | 'building';
  iconBg: string;
  iconColor: string;
  description: string;
  purpose: string;
  requirements: string[];
  processingTime: string;
  fee: string;
}

export const AVAILABLE_CERTIFICATES: CertificateType[] = [
  {
    id: 'brgy-cert',
    name: 'Barangay Certificate',
    badge: 'STANDARD',
    iconKey: 'file-text',
    iconBg: '#E0F2FE',
    iconColor: '#0284C7',
    description:
      'Official certification issued by the Barangay verifying your identity and bona fide status as a local constituent.',
    purpose:
      'Local employment, school enrollment, utility connection, government assistance, and general proof of identity.',
    requirements: [
      '1 Valid Government ID',
      'Proof of Address (Utility Bill/Lease)',
      'Active Voter / Resident Record',
    ],
    processingTime: '1 to 2 Business Days (Same-day Digital PDF)',
    fee: '₱50.00 (Standard Document Fee)',
  },
  {
    id: 'cert-residency',
    name: 'Certificate of Residency',
    badge: 'RESIDENCY',
    iconKey: 'home',
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    description:
      'Certifies continuous physical residency in your specific Civentral Barangay and household address.',
    purpose:
      'Bank account opening, postal ID application, scholarship validation, court affidavits, and legal transactions.',
    requirements: ['1 Valid ID with Address', 'Barangay Record of Residency / Lease Contract'],
    processingTime: '1 Business Day (Instant Digital Verification)',
    fee: '₱50.00',
  },
  {
    id: 'cert-indigency',
    name: 'Certificate of Indigency',
    badge: 'FREE AID',
    iconKey: 'heart',
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    description:
      'Certifies low-income or underprivileged family status for qualifying social, educational, and medical subsidies.',
    purpose:
      'DSWD AICS financial aid, PhilHealth indigent tier, hospital charity discount, and scholarship tuition exemptions.',
    requirements: [
      'Certificate of No Income / BIR Tax Exemption',
      'Barangay Social Case Study Assessment',
      'Valid ID',
    ],
    processingTime: 'Same-day Priority Processing',
    fee: 'FREE (Statutory 100% Fee Waiver)',
  },
  {
    id: 'brgy-clearance',
    name: 'Barangay Clearance',
    badge: 'SECURITY',
    iconKey: 'shield',
    iconBg: '#F3E8FF',
    iconColor: '#9333EA',
    description:
      'Certifies that the applicant possesses no derogatory records or unresolved complaints on the Barangay blotter.',
    purpose:
      'Local job requirements, PNP / NBI clearance cross-reference, business permit registration, and loan applications.',
    requirements: ['Barangay Blotter Records Clearance Check', '2 Valid Identification IDs', 'Recent 1x1 Photo'],
    processingTime: '1 to 2 Business Days',
    fee: '₱75.00',
  },
  {
    id: 'cert-good-moral',
    name: 'Certificate of Good Moral Character',
    badge: 'LEGAL',
    iconKey: 'award',
    iconBg: '#FFEDD5',
    iconColor: '#EA580C',
    description:
      'Attests to good community standing, exemplary neighborhood conduct, and absence of civil infractions.',
    purpose:
      'Academic graduation honors, civil service examinations, employment vetting, and legal credentials.',
    requirements: ['Constituent in Good Standing Record', 'Voter Certification or Barangay Blotter Certificate'],
    processingTime: '2 Business Days',
    fee: '₱50.00',
  },
  {
    id: 'cert-jobseeker',
    name: 'First-Time Jobseeker Certificate',
    badge: 'RA 11261',
    iconKey: 'briefcase',
    iconBg: '#CCFBF1',
    iconColor: '#0D9488',
    description:
      'Issued pursuant to RA 11261 (First Time Jobseekers Act) granting fee exemptions for government credentials.',
    purpose:
      'Police Clearance, NBI Clearance, Barangay Clearance, Medical Certification, and initial job recruitment.',
    requirements: [
      'Barangay Oath of Undertaking for First Time Jobseeker',
      'Proof of Graduation / Enrollment Termination',
      'Valid ID',
    ],
    processingTime: 'Same-Day Fast Track',
    fee: 'FREE (Pursuant to Republic Act 11261)',
  },
  {
    id: 'business-clearance',
    name: 'Business Clearance / Permit to Operate',
    badge: 'COMMERCIAL',
    iconKey: 'building',
    iconBg: '#E0E7FF',
    iconColor: '#4338CA',
    description:
      'Barangay clearance endorsing business operations within commercial, residential, or mixed-use zones.',
    purpose:
      'City Hall Business Bureau Permit, DTI Registration, Sanitary Inspection, and BIR Form 1901/1903.',
    requirements: [
      'DTI / SEC Certificate of Registration',
      'Contract of Lease / Proof of Property Ownership',
      'Zoning Clearance',
    ],
    processingTime: '2 to 3 Business Days',
    fee: '₱100.00 – ₱500.00',
  },
];

export const PURPOSE_OPTIONS = [
  'Employment (Local / Abroad)',
  'Scholarship & Educational Assistance',
  'Medical / Hospital / DSWD Assistance',
  'Bank Account Opening / Financial Loan',
  'Business Permit & Commercial Clearances',
  'Legal & Court Transactions (PAO / Affidavit)',
  'Driver’s License / Passport / NBI Application',
  'Other Personal Purposes',
];

const DOCUMENT_TYPE_NAMES = AVAILABLE_CERTIFICATES.map((cert) => cert.name);

export const CERTIFICATE_STATUS_STAGES = [
  { id: 'submitted', label: 'Submitted', desc: 'Request logged into registry' },
  { id: 'under_review', label: 'Under Review', desc: 'Barangay clerk evaluating records' },
  { id: 'processing', label: 'Processing', desc: 'Document generated with QR security seal' },
  { id: 'ready_release', label: 'Ready for Release', desc: 'Digital PDF available / Physical card ready' },
  { id: 'completed', label: 'Completed', desc: 'Document claimed & recorded' },
] as const;

function renderCertificateIcon(iconKey: CertificateType['iconKey'], color: string) {
  switch (iconKey) {
    case 'home':
      return <Home size={22} color={color} />;
    case 'heart':
      return <HeartHandshake size={22} color={color} />;
    case 'shield':
      return <ShieldCheck size={22} color={color} />;
    case 'award':
      return <Award size={22} color={color} />;
    case 'briefcase':
      return <Briefcase size={22} color={color} />;
    case 'building':
      return <Building2 size={22} color={color} />;
    case 'file-text':
    default:
      return <FileText size={22} color={color} />;
  }
}

export default function CertificateRequestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const [activeTab, setActiveTab] = useState<'apply' | 'status'>(
    params.tab === 'status' || params.tab === 'my_requests' ? 'status' : 'apply'
  );
  const [prevParamTab, setPrevParamTab] = useState(params.tab);
  if (params.tab !== prevParamTab) {
    setPrevParamTab(params.tab);
    if (params.tab === 'status' || params.tab === 'my_requests') {
      setActiveTab('status');
    }
  }

  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Under Review' | 'Ready for Release' | 'Completed'
  >('All');
  const [expandedReqId, setExpandedReqId] = useState<string | number | null>(null);

  const [activeVoucher, setActiveVoucher] = useState<ClaimVoucherData | null>(null);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedCert, setSelectedCert] = useState<CertificateType>(AVAILABLE_CERTIFICATES[0]);
  const [isDocDropdownOpen, setIsDocDropdownOpen] = useState(false);
  const [isPurposeDropdownOpen, setIsPurposeDropdownOpen] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);

  // Applicant Form Fields (populated from session / profile)
  const [applicantName, setApplicantName] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [barangay, setBarangay] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [selectedPurpose, setSelectedPurpose] = useState(PURPOSE_OPTIONS[0]);
  const [purposeDetails, setPurposeDetails] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<
    { id: string; name: string; size: string; uri?: string }[]
  >([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [submittedData, setSubmittedData] = useState<{
    referenceNumber: string;
    certificateName: string;
    requestStatus: string;
    submissionDate: string;
    processingUpdates: string;
    releaseDownloadInfo: {
      digitalDownload: string;
      pickupLocation: string;
      validity: string;
    };
  } | null>(null);

  const loadMyRequests = useCallback(async () => {
    try {
      setIsLoadingRequests(true);
      const session = AuthService.getCurrentUser();
      const list = await CertificateService.getCertificateRequests(
        session.citizen_user_id || undefined,
        session.email || undefined,
        session.phone || undefined
      );
      if (Array.isArray(list)) {
        setMyRequests(list);
      }
    } catch (err) {
      console.warn('[CertificateRequestsScreen] Error fetching certificate requests:', err);
    } finally {
      setIsLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const pickFirstString = (...candidates: unknown[]): string => {
      for (const item of candidates) {
        if (typeof item === 'string' && item.trim()) {
          return item.trim();
        }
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

    async function hydrateInitialData() {
      let resolvedId: number | undefined;
      let resolvedEmail: string | undefined;
      let resolvedPhone: string | undefined;

      try {
        const session = AuthService.getCurrentUser();
        if (session.user) {
          const u = session.user as any;
          const uNestedAddress =
            u.address && typeof u.address === 'object' ? u.address : undefined;
          const fullName = pickFirstString(
            u.fullName,
            u.full_name,
            `${u.first_name || ''} ${u.last_name || ''}`.trim()
          );
          const sessionStreet = pickFirstString(
            u.street_address,
            u.home_address,
            u.residential_address,
            u.present_address,
            typeof u.address === 'string' ? u.address : '',
            u.address_line_1,
            uNestedAddress?.street_address,
            uNestedAddress?.street,
            uNestedAddress?.line1
          );
          const sessionBarangay = pickFirstString(
            u.barangay,
            u.barangay_name,
            u.brgy,
            uNestedAddress?.barangay,
            uNestedAddress?.barangay_name
          );

          if (mounted) {
            fillIfEmpty(setApplicantName, fullName);
            fillIfEmpty(setStreetAddress, sessionStreet);
            fillIfEmpty(setBarangay, sessionBarangay);
            fillIfEmpty(setPhone, u.mobile_number || u.phone || session.phone);
            fillIfEmpty(setEmail, u.email || session.email);
          }

          if (u.email) resolvedEmail = u.email;
          if (u.mobile_number || u.phone) resolvedPhone = u.mobile_number || u.phone;
          if (u.citizen_user_id) resolvedId = u.citizen_user_id;
        } else if (mounted) {
          fillIfEmpty(setPhone, session.phone);
          fillIfEmpty(setEmail, session.email);
        }

        if (session.email && !resolvedEmail) resolvedEmail = session.email;
        if (session.phone && !resolvedPhone) resolvedPhone = session.phone;
        if (session.citizen_user_id && !resolvedId) resolvedId = session.citizen_user_id;

        if (resolvedEmail || resolvedId || resolvedPhone) {
          const [profileSettled, verifSettled] = await Promise.allSettled([
            ProfileService.getProfile(
              resolvedEmail || undefined,
              resolvedId || undefined,
              resolvedPhone || undefined
            ),
            ProfileService.getVerificationStatus(resolvedId || undefined, resolvedEmail || undefined),
          ]);

          if (
            mounted &&
            profileSettled.status === 'fulfilled' &&
            profileSettled.value.status === 'success' &&
            profileSettled.value.data
          ) {
            const d = profileSettled.value.data as any;
            const dProfile = d.profile && typeof d.profile === 'object' ? d.profile : undefined;
            const dAddressObj = d.address && typeof d.address === 'object' ? d.address : undefined;

            const profileStreet = pickFirstString(
              d.street_address,
              d.home_address,
              d.residential_address,
              d.present_address,
              typeof d.address === 'string' ? d.address : '',
              d.address_line_1,
              dProfile?.street_address,
              dProfile?.home_address,
              dProfile?.address,
              dAddressObj?.street_address,
              dAddressObj?.street
            );
            const profileBarangay = pickFirstString(
              d.barangay,
              d.barangay_name,
              d.brgy,
              dProfile?.barangay,
              dProfile?.barangay_name,
              dAddressObj?.barangay
            );

            fillIfEmpty(setApplicantName, pickFirstString(d.fullName, d.full_name));
            fillIfEmpty(setStreetAddress, profileStreet);
            fillIfEmpty(setBarangay, profileBarangay);
            fillIfEmpty(setPhone, pickFirstString(d.phone, d.mobile_number));
            fillIfEmpty(setEmail, d.email);
            if (d.citizen_user_id) resolvedId = d.citizen_user_id;
            if (d.email && !resolvedEmail) resolvedEmail = d.email;
            if (d.phone && !resolvedPhone) resolvedPhone = d.phone;
          }

          // Fallback to citizen verification record (where verified street_address & barangay are stored)
          if (mounted && verifSettled.status === 'fulfilled' && verifSettled.value) {
            const vRes = verifSettled.value as any;
            const vNested = vRes.data && typeof vRes.data === 'object' ? vRes.data : {};
            const vMerged = { ...vNested, ...vRes };

            const verifFullName = pickFirstString(
              vMerged.full_name,
              `${vMerged.first_name || ''} ${vMerged.last_name || ''}`.trim()
            );
            const verifStreet = pickFirstString(
              vMerged.street_address,
              vMerged.home_address,
              vMerged.residential_address,
              vMerged.present_address,
              typeof vMerged.address === 'string' ? vMerged.address : ''
            );
            const verifBarangay = pickFirstString(
              vMerged.barangay,
              vMerged.barangay_name,
              vMerged.brgy
            );

            fillIfEmpty(setApplicantName, verifFullName);
            fillIfEmpty(setStreetAddress, verifStreet);
            fillIfEmpty(setBarangay, verifBarangay);
            fillIfEmpty(setPhone, pickFirstString(vMerged.mobile_number, vMerged.phone));
            fillIfEmpty(setEmail, vMerged.email);
          }
        }
      } catch (err) {
        console.warn('[CertificateRequestsScreen] Citizen data fetch error:', err);
      }

      if (mounted) {
        try {
          const list = await CertificateService.getCertificateRequests(
            resolvedId,
            resolvedEmail,
            resolvedPhone
          );
          if (mounted && Array.isArray(list)) {
            setMyRequests(list);
          }
        } catch (err) {
          console.warn('[CertificateRequestsScreen] Initial list fetch error:', err);
        }
      }
    }

    void hydrateInitialData();
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMyRequests();
    setRefreshing(false);
  }, [loadMyRequests]);

  const handleBackToServices = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/services' as any);
    }
  };

  const handleSelectCertificateByName = (certName: string) => {
    const matched = AVAILABLE_CERTIFICATES.find((c) => c.name === certName);
    if (matched) {
      setSelectedCert(matched);
    }
    setIsDocDropdownOpen(false);
  };

  const isOtherPurpose = selectedPurpose === 'Other Personal Purposes';

  const handlePickDocument = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow file access to attach supporting documents.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUploadedFiles((prev) => [
          ...prev,
          {
            id: `doc-${Date.now()}`,
            name: asset.fileName || `supporting_doc_${prev.length + 1}.jpg`,
            size: `${Math.round((asset.fileSize || 1024 * 600) / 1024)} KB`,
            uri: asset.uri,
          },
        ]);
      }
    } catch (err) {
      console.warn('[CertificateRequestsScreen] File picker error:', err);
    }
  };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleProceedToReview = () => {
    if (!applicantName.trim()) {
      Alert.alert('Required Field', 'Please enter applicant name.');
      return;
    }
    if (!streetAddress.trim() || !barangay.trim()) {
      Alert.alert('Required Field', 'Please enter your current address and barangay.');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Required Field', 'Please provide a valid contact mobile number.');
      return;
    }
    if (isOtherPurpose && !purposeDetails.trim()) {
      Alert.alert(
        'Required Field',
        'Please specify your purpose details when selecting "Other Personal Purposes".'
      );
      return;
    }
    setIsDocDropdownOpen(false);
    setIsPurposeDropdownOpen(false);
    setCurrentStep(2);
  };

  const handleSubmitRequest = async () => {
    setIsSubmitting(true);

    try {
      const session = AuthService.getCurrentUser();
      const res = await CertificateService.submitCertificateRequest({
        applicant_name: applicantName.trim(),
        street_address: streetAddress.trim(),
        barangay: barangay.trim(),
        contact_number: phone.trim(),
        email: email.trim(),
        certificate_type: selectedCert.name,
        purpose: selectedPurpose,
        purpose_details: purposeDetails.trim(),
        additional_notes: additionalNotes.trim(),
        citizen_user_id: session.citizen_user_id || undefined,
        uploaded_documents: uploadedFiles.map((f) => ({
          name: f.name,
          size: f.size,
          uri: f.uri,
        })),
        encoded_by: 'Citizen Mobile App',
      });

      if (res && res.data) {
        setSubmittedData({
          referenceNumber: res.data.reference_no,
          certificateName: res.data.certificate_type,
          requestStatus: `Submitted (${res.data.status})`,
          submissionDate: res.data.submission_date,
          processingUpdates:
            'Your certificate request has been transmitted to your Civentral City Barangay Records desk. Record validation has commenced.',
          releaseDownloadInfo: {
            digitalDownload:
              'Digital e-Certificate with official cryptographic QR seal will be downloadable in the app once approved.',
            pickupLocation: res.data.pickup_location,
            validity: 'Valid for 6 Months from date of issuance',
          },
        });

        await loadMyRequests();
        setCurrentStep(3);
      }
    } catch (err: any) {
      console.warn('[CertificateRequestsScreen] Certificate submit error:', err);
      Alert.alert(
        'Submission Error',
        err?.message || 'Could not submit certificate request. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedCert(AVAILABLE_CERTIFICATES[0]);
    setIsDocDropdownOpen(false);
    setIsPurposeDropdownOpen(false);
    setCurrentStep(1);
    setSubmittedData(null);
  };

  const handleOpenClaimVoucher = (req: any) => {
    const isIndigency = (req.certificate_type || '').toLowerCase().includes('indigency');
    const s = (req.status || 'Pending').toLowerCase();
    let normStatus = 'Under Review';
    if (s.includes('release') || s.includes('ready') || s.includes('print')) {
      normStatus = 'Ready for Release';
    } else if (s.includes('complet') || s.includes('claim')) {
      normStatus = 'Completed';
    }

    setActiveVoucher({
      referenceNumber: req.reference_no || `CIV-DOC-${req.request_id}`,
      certificateName: req.certificate_type || 'Barangay Certificate',
      applicantName: req.applicant_name || req.citizen_name || applicantName || 'Civentral Citizen',
      barangay: req.barangay || barangay || 'Barangay Central',
      status: normStatus,
      submissionDate: req.created_at
        ? req.created_at.split(' ')[0]
        : req.submission_date || 'Recent',
      pickupLocation:
        req.pickup_location ||
        `${req.barangay || barangay || 'Barangay'} Hall - Clearance & Records Counter`,
      estimatedTurnaround: isIndigency ? 'Same-Day Fast Track' : '1 to 2 Business Days',
      feeAmount: req.fee_amount ? `₱${req.fee_amount}` : isIndigency ? '₱0.00' : '₱50.00',
      paymentStatus:
        req.payment_status ||
        (normStatus === 'Completed' || normStatus === 'Ready for Release'
          ? 'Paid'
          : isIndigency
          ? 'Waived'
          : 'Pending'),
      validityPeriod: 'Valid for 6 Months from date of issuance',
      purpose: req.purpose || selectedPurpose,
    });
  };

  const filteredRequests = myRequests.filter((req) => {
    if (statusFilter === 'All') return true;
    const s = (req.status || '').toLowerCase();
    if (statusFilter === 'Under Review') {
      return s.includes('pend') || s.includes('review');
    }
    if (statusFilter === 'Ready for Release') {
      return s.includes('ready') || s.includes('approved') || s.includes('print');
    }
    if (statusFilter === 'Completed') {
      return s.includes('release') || s.includes('complet') || s.includes('claim');
    }
    return true;
  });

  // Theme tokens
  const cardSurface = isDarkMode ? palette.surface : '#FFFFFF';
  const cardBorder = isDarkMode ? palette.border : '#E2E8F0';
  const insetSurface = isDarkMode ? palette.bg : '#F8FAFC';
  const accentColor = isDarkMode ? palette.accent : '#1E3A8A';
  const textPrimary = isDarkMode ? palette.text : '#0F172A';
  const textSecondary = isDarkMode ? palette.textSecondary : '#334155';
  const textMuted = isDarkMode ? palette.textMuted : '#64748B';
  const dividerColor = isDarkMode ? palette.divider : '#F1F5F9';
  const accentTint = isDarkMode ? palette.accentSurface : '#EFF6FF';
  const accentTintBorder = isDarkMode ? palette.accentBorder : '#BFDBFE';
  const primaryFill = isNeutralDark ? palette.accentFill : '#1E3A8A';

  const cardTheme = { backgroundColor: cardSurface, borderColor: cardBorder };
  const inputTheme = isDarkMode
    ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
    : {};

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
        {/* BACK BUTTON */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (activeTab === 'status') {
              setActiveTab('apply');
            } else if (currentStep === 2) {
              setCurrentStep(1);
            } else {
              handleBackToServices();
            }
          }}
          activeOpacity={0.7}
        >
          <ChevronLeft size={16} color={accentColor} />
          <Text style={[styles.backText, { color: accentColor }]}>
            {activeTab === 'status'
              ? 'Back to Request Form'
              : currentStep === 2
              ? 'Edit Application Details'
              : 'Back to Services'}
          </Text>
        </TouchableOpacity>

        {/* TOP SEGMENTED SWITCHER */}
        <View
          style={[
            styles.tabSegmentContainer,
            isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'apply' && { backgroundColor: primaryFill },
            ]}
            onPress={() => setActiveTab('apply')}
            activeOpacity={0.8}
          >
            <FileText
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
              Request Certificate
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'status' && { backgroundColor: primaryFill },
            ]}
            onPress={() => {
              setActiveTab('status');
              void loadMyRequests();
            }}
            activeOpacity={0.8}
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
              Status Check {myRequests.length > 0 ? `(${myRequests.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {/* TAB 1: STATUS CHECK */}
        {activeTab === 'status' && (
          <View style={styles.myRequestsSection}>
            <View style={[styles.headerBannerCard, cardTheme]}>
              <View style={styles.bannerTopRow}>
                <View style={[styles.iconCircle, { backgroundColor: accentTint }]}>
                  <ClipboardList size={22} color={accentColor} />
                </View>
                <Badge label="STATUS & CLAIMS" variant="info" />
              </View>
              <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                Certificate Requests &amp; Status Tracker
              </Text>
              <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                Track real-time evaluation, verification status, and claim vouchers for your submitted documents.
              </Text>
            </View>

            <View style={styles.filterChipRow}>
              {(['All', 'Under Review', 'Ready for Release', 'Completed'] as const).map((tab) => {
                const isActive = statusFilter === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => setStatusFilter(tab)}
                    style={[
                      styles.filterChip,
                      { backgroundColor: cardSurface, borderColor: cardBorder },
                      isActive && { backgroundColor: primaryFill, borderColor: primaryFill },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: isActive ? palette.accentText : textMuted },
                        isActive && { fontWeight: '800' },
                      ]}
                    >
                      {tab}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {isLoadingRequests && (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color={accentColor} />
                <Text style={[styles.loadingText, { color: textMuted }]}>
                  Checking latest certificate status from registry...
                </Text>
              </View>
            )}

            {!isLoadingRequests && filteredRequests.length === 0 && (
              <View style={[styles.emptyRequestsBox, cardTheme]}>
                <FileText size={44} color={textMuted} />
                <Text style={[styles.emptyRequestsTitle, { color: textPrimary }]}>
                  No Certificate Requests Found
                </Text>
                <Text style={[styles.emptyRequestsDesc, { color: textMuted }]}>
                  {statusFilter === 'All'
                    ? "You haven't requested any certificates or clearances yet. Tap below to start your application."
                    : `No certificate requests found under the "${statusFilter}" status filter.`}
                </Text>
                <TouchableOpacity
                  style={[styles.requestNowBtn, { backgroundColor: primaryFill }]}
                  onPress={() => setActiveTab('apply')}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.requestNowBtnText, { color: palette.accentText }]}>
                    Request a Certificate Now
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {!isLoadingRequests && filteredRequests.length > 0 && (
              <View style={{ gap: 14 }}>
                {filteredRequests.map((req, idx) => {
                  const s = (req.status || '').toLowerCase();
                  const isReady = s.includes('ready') || s.includes('approved') || s.includes('print');
                  const isDone = s.includes('complet') || s.includes('release') || s.includes('claim');
                  const isRejected = s.includes('reject');

                  let badgeLabel = 'UNDER REVIEW';
                  let badgeVariant: any = 'warning';
                  if (isRejected) {
                    badgeLabel = 'REJECTED';
                    badgeVariant = 'danger';
                  } else if (isDone) {
                    badgeLabel = 'RELEASED / COMPLETED';
                    badgeVariant = 'info';
                  } else if (isReady) {
                    badgeLabel = 'READY FOR RELEASE';
                    badgeVariant = 'success';
                  }

                  const reqIdKey = req.reference_no || req.request_id || idx;
                  const isExpanded = expandedReqId === reqIdKey;

                  return (
                    <View key={reqIdKey} style={[styles.requestCard, cardTheme]}>
                      <View style={styles.requestCardHeader}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                            <Text style={[styles.requestRefText, { color: accentColor }]}>
                              Ref: {req.reference_no || `CIV-DOC-${req.request_id}`}
                            </Text>
                            <Text style={[styles.requestDateSmall, { color: textMuted }]}>
                              •{' '}
                              {req.created_at
                                ? req.created_at.split(' ')[0]
                                : req.submission_date || 'Recent'}
                            </Text>
                          </View>
                          <Text style={[styles.requestTitleText, { color: textPrimary }]}>
                            {req.certificate_type}
                          </Text>
                        </View>
                        <Badge label={badgeLabel} variant={badgeVariant} />
                      </View>

                      <View
                        style={[
                          styles.requestCardMeta,
                          { backgroundColor: insetSurface },
                        ]}
                      >
                        <View style={styles.requestMetaRow}>
                          <Text style={[styles.requestMetaLabel, { color: textMuted }]}>
                            Applicant:
                          </Text>
                          <Text style={[styles.requestMetaValue, { color: textPrimary }]}>
                            {req.applicant_name || req.citizen_name || applicantName || 'Citizen'}
                          </Text>
                        </View>
                        <View style={styles.requestMetaRow}>
                          <Text style={[styles.requestMetaLabel, { color: textMuted }]}>
                            Barangay / Pickup:
                          </Text>
                          <Text style={[styles.requestMetaValue, { color: textPrimary }]}>
                            {req.pickup_location || `${req.barangay || 'Barangay'} Hall Counter`}
                          </Text>
                        </View>
                        <View style={styles.requestMetaRow}>
                          <Text style={[styles.requestMetaLabel, { color: textMuted }]}>
                            Purpose:
                          </Text>
                          <Text
                            style={[styles.requestMetaValue, { color: textPrimary }]}
                            numberOfLines={1}
                          >
                            {req.purpose || 'Official Registry Filing'}
                          </Text>
                        </View>
                        <View style={styles.requestMetaRow}>
                          <Text style={[styles.requestMetaLabel, { color: textMuted }]}>
                            Document Fee:
                          </Text>
                          <Text
                            style={[
                              styles.requestMetaValue,
                              {
                                color:
                                  req.fee_amount === '0.00' ||
                                  (req.certificate_type || '').includes('Indigency')
                                    ? '#10B981'
                                    : accentColor,
                                fontWeight: '800',
                              },
                            ]}
                          >
                            {req.fee_amount === '0.00' ||
                            (req.certificate_type || '').includes('Indigency')
                              ? 'FREE (Fee Waived)'
                              : `₱${req.fee_amount || '50.00'}`}
                          </Text>
                        </View>
                      </View>

                      {isReady && (
                        <View style={styles.readyReleaseBanner}>
                          <CheckCircle2 size={16} color="#059669" />
                          <Text style={styles.readyReleaseBannerText}>
                            Your certificate is verified &amp; approved! Show your digital claim voucher at the Barangay counter for immediate release.
                          </Text>
                        </View>
                      )}

                      {isExpanded && (
                        <View
                          style={[
                            styles.expandedTimelineSection,
                            { backgroundColor: insetSurface, borderColor: cardBorder },
                          ]}
                        >
                          <Text style={[styles.timelineMiniTitle, { color: textSecondary }]}>
                            Lifecycle Progression Tracking:
                          </Text>
                          <View style={styles.timelineList}>
                            {CERTIFICATE_STATUS_STAGES.map((stage, sIdx) => {
                              const isStepDone =
                                isDone ||
                                (isReady && sIdx <= 3) ||
                                (!isDone && !isReady && sIdx <= 1);
                              const isStepCurrent =
                                (!isDone && !isReady && sIdx === 1) ||
                                (isReady && sIdx === 3) ||
                                (isDone && sIdx === 4);

                              return (
                                <View key={stage.id} style={styles.timelineRow}>
                                  <View style={styles.timelineMarkerCol}>
                                    <View
                                      style={[
                                        styles.timelineDot,
                                        isDarkMode && { backgroundColor: palette.border },
                                        isStepDone && styles.timelineDotDone,
                                        isStepCurrent && { backgroundColor: primaryFill },
                                      ]}
                                    >
                                      {isStepCurrent ? (
                                        <View
                                          style={[
                                            styles.currentInnerDot,
                                            { backgroundColor: palette.accentText },
                                          ]}
                                        />
                                      ) : null}
                                    </View>
                                    {sIdx < CERTIFICATE_STATUS_STAGES.length - 1 && (
                                      <View
                                        style={[
                                          styles.timelineTrack,
                                          isDarkMode && { backgroundColor: palette.border },
                                          isStepDone && styles.timelineTrackDone,
                                        ]}
                                      />
                                    )}
                                  </View>
                                  <View style={styles.timelineContentCol}>
                                    <Text
                                      style={[
                                        styles.timelineStageTitle,
                                        { color: isStepCurrent || isStepDone ? textPrimary : textMuted },
                                        isStepCurrent && { color: accentColor, fontWeight: '800' },
                                      ]}
                                    >
                                      {stage.label}
                                    </Text>
                                    <Text style={[styles.timelineStageDesc, { color: textMuted }]}>
                                      {stage.desc}
                                    </Text>
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      )}

                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={[styles.cardVoucherBtn, { backgroundColor: primaryFill }]}
                          onPress={() => handleOpenClaimVoucher(req)}
                          activeOpacity={0.85}
                        >
                          <QrCode size={15} color={palette.accentText} />
                          <Text style={[styles.cardVoucherBtnText, { color: palette.accentText }]}>
                            View Claim Voucher
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.cardExpandBtn,
                            { backgroundColor: insetSurface, borderColor: cardBorder },
                          ]}
                          onPress={() => setExpandedReqId(isExpanded ? null : reqIdKey)}
                          activeOpacity={0.7}
                        >
                          {isExpanded ? (
                            <ChevronUp size={14} color={accentColor} />
                          ) : (
                            <ChevronDown size={14} color={accentColor} />
                          )}
                          <Text style={[styles.cardExpandBtnText, { color: accentColor }]}>
                            {isExpanded ? 'Hide' : 'Tracker'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* TAB 2 STEP 1: UNIFIED REQUEST CERTIFICATE FORM */}
        {activeTab === 'apply' && currentStep === 1 && (
          <>
            <View style={[styles.headerBannerCard, cardTheme]}>
              <View style={styles.bannerTopRow}>
                <View style={[styles.iconCircle, { backgroundColor: accentTint }]}>
                  <FileText size={22} color={accentColor} />
                </View>
                <Badge label="E-CLEARANCE & PERMITS" variant="info" />
              </View>
              <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                Certificate &amp; Document Requests
              </Text>
              <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                Select the document type you need, verify your details, and submit your request online.
              </Text>
            </View>

            <View style={[styles.formCard, cardTheme]}>
              {/* Dropdown 1: Document Type */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textPrimary }]}>Document Type *</Text>
                <AnimatedSelectDropdown
                  options={DOCUMENT_TYPE_NAMES}
                  value={selectedCert.name}
                  isOpen={isDocDropdownOpen}
                  onToggle={() => {
                    setIsPurposeDropdownOpen(false);
                    setIsDocDropdownOpen((prev) => !prev);
                  }}
                  onSelect={handleSelectCertificateByName}
                  maxHeight={248}
                  selectedRowBg={accentTint}
                  selectedAccentColor={accentColor}
                  triggerBorderRadius={12}
                  triggerFontSize={13.5}
                />
              </View>

              {/* Compact Inline Selected Document Summary */}
              <View
                style={[
                  styles.inlineSummaryCard,
                  { backgroundColor: insetSurface, borderColor: cardBorder },
                ]}
              >
                <View style={styles.inlineSummaryTop}>
                  <View
                    style={[
                      styles.inlineIconBox,
                      { backgroundColor: isDarkMode ? cardSurface : selectedCert.iconBg },
                    ]}
                  >
                    {renderCertificateIcon(
                      selectedCert.iconKey,
                      isDarkMode ? accentColor : selectedCert.iconColor
                    )}
                  </View>
                  <View style={styles.inlineHeaderText}>
                    <Text
                      style={[styles.inlineSummaryTitle, { color: textPrimary }]}
                      numberOfLines={2}
                    >
                      {selectedCert.name}
                    </Text>
                  </View>
                  <Badge label={selectedCert.badge} variant="info" />
                </View>

                <Text
                  style={[styles.inlineSummaryDesc, { color: textMuted }]}
                  numberOfLines={2}
                >
                  {selectedCert.description}
                </Text>

                {/* Flat 2-column Meta Strip */}
                <View style={[styles.metaStripRow, { borderTopColor: dividerColor }]}>
                  <View style={styles.metaStripColLeft}>
                    <Text style={[styles.summaryLabel, { color: textMuted }]}>
                      Processing Time
                    </Text>
                    <View style={styles.metaValueRow}>
                      <Clock size={12} color={accentColor} />
                      <Text
                        style={[styles.summaryVal, { color: textPrimary }]}
                        numberOfLines={1}
                      >
                        {selectedCert.processingTime.split('(')[0].trim()}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[styles.metaStripDivider, { backgroundColor: dividerColor }]}
                  />

                  <View style={styles.metaStripColRight}>
                    <Text style={[styles.summaryLabel, { color: textMuted }]}>
                      Fee
                    </Text>
                    {selectedCert.fee.includes('FREE') ? (
                      <View style={styles.freeBadgeRow}>
                        <View
                          style={[
                            styles.freePill,
                            isDarkMode && { backgroundColor: 'rgba(16, 185, 129, 0.16)' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.freePillText,
                              isDarkMode && { color: '#34D399' },
                            ]}
                          >
                            FREE
                          </Text>
                        </View>
                        <Text style={[styles.freeSubText, { color: '#10B981' }]}>
                          Waived
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={[styles.summaryVal, { color: accentColor }]}
                        numberOfLines={1}
                      >
                        {selectedCert.fee.split('(')[0].trim()}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Collapsible Requirements Row */}
                <View style={[styles.reqToggleWrap, { borderTopColor: dividerColor }]}>
                  <TouchableOpacity
                    style={styles.reqToggleRow}
                    onPress={() => setShowRequirements((prev) => !prev)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.reqToggleLabel, { color: textSecondary }]}>
                      Requirements ({selectedCert.requirements.length})
                    </Text>
                    <View style={styles.reqToggleAction}>
                      <Text style={[styles.reqToggleActionText, { color: accentColor }]}>
                        {showRequirements ? 'Hide' : 'View'}
                      </Text>
                      {showRequirements ? (
                        <ChevronUp size={14} color={accentColor} />
                      ) : (
                        <ChevronDown size={14} color={accentColor} />
                      )}
                    </View>
                  </TouchableOpacity>

                  {showRequirements ? (
                    <View style={styles.reqChecklist}>
                      {selectedCert.requirements.map((reqText, idx) => (
                        <View key={idx} style={styles.bulletRow}>
                          <CheckCircle2 size={13} color={accentColor} />
                          <Text style={[styles.bulletText, { color: textMuted }]}>
                            {reqText}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              <Text style={[styles.formTitle, { color: textPrimary }]}>
                Constituent Applicant Details
              </Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputSublabel, { color: textMuted }]}>Full Legal Name *</Text>
                <TextInput
                  style={[styles.textInput, inputTheme]}
                  placeholder="e.g. Juan Dela Cruz"
                  placeholderTextColor="#94A3B8"
                  value={applicantName}
                  onChangeText={setApplicantName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputSublabel, { color: textMuted }]}>
                  Residential Street Address *
                </Text>
                <TextInput
                  style={[styles.textInput, inputTheme]}
                  placeholder="e.g. Block 12 Lot 5, Rizal Avenue"
                  placeholderTextColor="#94A3B8"
                  value={streetAddress}
                  onChangeText={setStreetAddress}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputSublabel, { color: textMuted }]}>Barangay *</Text>
                <TextInput
                  style={[styles.textInput, inputTheme]}
                  placeholder="e.g. Barangay Central"
                  placeholderTextColor="#94A3B8"
                  value={barangay}
                  onChangeText={setBarangay}
                />
              </View>

              <View style={styles.rowInputs}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={[styles.inputSublabel, { color: textMuted }]}>Mobile Phone *</Text>
                  <TextInput
                    style={[styles.textInput, inputTheme]}
                    placeholder="0917XXXXXXX"
                    placeholderTextColor="#94A3B8"
                    value={phone}
                    onChangeText={setPhone}
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={[styles.inputSublabel, { color: textMuted }]}>Email Address</Text>
                  <TextInput
                    style={[styles.textInput, inputTheme]}
                    placeholder="citizen@email.com"
                    placeholderTextColor="#94A3B8"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              {/* Dropdown 2: Purpose of Request */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textPrimary }]}>
                  Purpose of Request *
                </Text>
                <AnimatedSelectDropdown
                  options={PURPOSE_OPTIONS}
                  value={selectedPurpose}
                  isOpen={isPurposeDropdownOpen}
                  onToggle={() => {
                    setIsDocDropdownOpen(false);
                    setIsPurposeDropdownOpen((prev) => !prev);
                  }}
                  onSelect={(purposeVal) => {
                    setSelectedPurpose(purposeVal);
                    setIsPurposeDropdownOpen(false);
                  }}
                  maxHeight={248}
                  selectedRowBg={accentTint}
                  selectedAccentColor={accentColor}
                  triggerBorderRadius={12}
                  triggerFontSize={13.5}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputSublabel, { color: textMuted }]}>
                  {isOtherPurpose
                    ? 'Specify Purpose Details * (Required for Other Personal Purposes)'
                    : 'Specific Purpose Details / Company / School / Institution'}
                </Text>
                <TextInput
                  style={[styles.textInput, inputTheme]}
                  placeholder={
                    isOtherPurpose
                      ? 'Please describe the specific purpose of this certificate...'
                      : 'e.g. For employment onboarding at ABC Corp / Civentral City College'
                  }
                  placeholderTextColor="#94A3B8"
                  value={purposeDetails}
                  onChangeText={setPurposeDetails}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputSublabel, { color: textMuted }]}>
                  Additional Information / Special Notes
                </Text>
                <TextInput
                  style={[styles.textInputArea, inputTheme]}
                  placeholder="Specify any remarks, urgent request justifications, or representative pickup authorization..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={3}
                  value={additionalNotes}
                  onChangeText={setAdditionalNotes}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textPrimary }]}>
                  Supporting Documents
                </Text>

                {uploadedFiles.map((file) => (
                  <View
                    key={file.id}
                    style={[
                      styles.fileItem,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                  >
                    <FileCheck size={16} color={accentColor} />
                    <View style={{ flex: 1, marginHorizontal: 8 }}>
                      <Text style={[styles.fileName, { color: textPrimary }]} numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text style={[styles.fileSize, { color: textMuted }]}>{file.size}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleRemoveFile(file.id)}>
                      <XCircle size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}

                <TouchableOpacity
                  style={[
                    styles.uploadBtn,
                    { backgroundColor: accentTint, borderColor: accentTintBorder },
                  ]}
                  onPress={handlePickDocument}
                  activeOpacity={0.8}
                >
                  <FilePlus2 size={18} color={accentColor} />
                  <Text style={[styles.uploadBtnText, { color: accentColor }]}>
                    Attach Supporting Document / Valid ID
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: primaryFill }]}
                onPress={handleProceedToReview}
                activeOpacity={0.88}
              >
                <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
                  Review Certificate Application
                </Text>
                <ArrowRight size={16} color={palette.accentText} />
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* TAB 2 STEP 2: REVIEW & CONFIRM */}
        {activeTab === 'apply' && currentStep === 2 && (
          <View style={[styles.reviewCard, cardTheme]}>
            <View style={styles.reviewHeader}>
              <View style={[styles.iconCircle, { backgroundColor: accentTint }]}>
                <BadgeCheck size={24} color={accentColor} />
              </View>
              <Text style={[styles.reviewTitle, { color: textPrimary }]}>
                Review &amp; Confirm Details
              </Text>
              <Text style={[styles.reviewSubtitle, { color: textMuted }]}>
                Please confirm all statements and personal demographics before sending to your Civentral City Barangay Civil Registry desk.
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: dividerColor }]} />

            <View style={styles.reviewSection}>
              <Text style={[styles.reviewSectionTitle, { color: textMuted }]}>
                DOCUMENT REQUESTED
              </Text>
              <Text style={[styles.reviewValPrimary, { color: textPrimary }]}>
                {selectedCert.name}
              </Text>
              <Text style={[styles.reviewValSecondary, { color: textMuted }]}>
                Fee: {selectedCert.fee.split('(')[0].trim()} • Processing:{' '}
                {selectedCert.processingTime.split('(')[0].trim()}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: dividerColor }]} />

            <View style={styles.reviewSection}>
              <Text style={[styles.reviewSectionTitle, { color: textMuted }]}>
                APPLICANT &amp; JURISDICTION
              </Text>
              <View style={styles.reviewGrid}>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Legal Name:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{applicantName}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Address:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{streetAddress}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Barangay:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{barangay}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Contact Number:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{phone}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Email:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{email || '—'}</Text>
                </View>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: dividerColor }]} />

            <View style={styles.reviewSection}>
              <Text style={[styles.reviewSectionTitle, { color: textMuted }]}>
                TRANSACTION DETAILS
              </Text>
              <View style={styles.reviewGrid}>
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>Purpose:</Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>{selectedPurpose}</Text>
                </View>
                {purposeDetails ? (
                  <View style={styles.reviewRow}>
                    <Text style={[styles.reviewLabel, { color: textMuted }]}>
                      Institution / Details:
                    </Text>
                    <Text style={[styles.reviewVal, { color: textPrimary }]}>
                      {purposeDetails}
                    </Text>
                  </View>
                ) : null}
                {additionalNotes ? (
                  <View style={styles.reviewRow}>
                    <Text style={[styles.reviewLabel, { color: textMuted }]}>Notes:</Text>
                    <Text style={[styles.reviewVal, { color: textPrimary }]}>
                      {additionalNotes}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.reviewRow}>
                  <Text style={[styles.reviewLabel, { color: textMuted }]}>
                    Documents Attached:
                  </Text>
                  <Text style={[styles.reviewVal, { color: textPrimary }]}>
                    {uploadedFiles.length} file(s)
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.attestationBox,
                { backgroundColor: accentTint, borderColor: accentTintBorder },
              ]}
            >
              <ShieldCheck size={18} color={accentColor} />
              <Text style={[styles.attestationText, { color: textSecondary }]}>
                By transmitting this request, I certify that all information provided is true, correct, and belongs to my verified resident record.
              </Text>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.backStepBtn, { backgroundColor: insetSurface }]}
                onPress={() => setCurrentStep(1)}
                activeOpacity={0.8}
              >
                <Text style={[styles.backStepBtnText, { color: textSecondary }]}>Edit Details</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitFinalBtn,
                  { backgroundColor: primaryFill },
                  isSubmitting && { opacity: 0.7 },
                ]}
                onPress={handleSubmitRequest}
                disabled={isSubmitting}
                activeOpacity={0.88}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={palette.accentText} />
                ) : (
                  <>
                    <Send size={15} color={palette.accentText} />
                    <Text style={[styles.submitFinalBtnText, { color: palette.accentText }]}>
                      Transmit Request
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* TAB 2 STEP 3: POST-SUBMISSION VOUCHER */}
        {activeTab === 'apply' && currentStep === 3 && submittedData && (
          <View style={styles.postSubmitContainer}>
            <View style={styles.successIconCircle}>
              <CheckCircle2 size={46} color="#10B981" />
            </View>

            <Text style={[styles.postSubmitTitle, { color: textPrimary }]}>
              Request Transmitted Successfully!
            </Text>
            <Text style={[styles.postSubmitSub, { color: textMuted }]}>
              Your document request is being processed by the Civentral City Barangay &amp; Registry desk.
            </Text>

            <CertificateClaimVoucherCard
              voucherData={{
                referenceNumber: submittedData.referenceNumber,
                certificateName: submittedData.certificateName,
                applicantName,
                barangay,
                status: 'Submitted',
                submissionDate: submittedData.submissionDate,
                pickupLocation: submittedData.releaseDownloadInfo.pickupLocation,
                estimatedTurnaround: selectedCert?.processingTime || '1 to 2 Business Days',
                feeAmount: selectedCert?.fee || '₱50.00',
                paymentStatus: selectedCert?.fee?.includes('FREE') ? 'Waived' : 'Pending',
                validityPeriod: submittedData.releaseDownloadInfo.validity,
                purpose: selectedPurpose,
              }}
            />

            <View style={styles.actionButtonsCol}>
              <TouchableOpacity
                style={[styles.viewStatusBtn, { backgroundColor: primaryFill }]}
                onPress={() => {
                  setActiveTab('status');
                  void loadMyRequests();
                }}
                activeOpacity={0.88}
              >
                <ClipboardList size={16} color={palette.accentText} />
                <Text style={[styles.viewStatusBtnText, { color: palette.accentText }]}>
                  Track Status in My Requests
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.anotherBtn,
                  { backgroundColor: cardSurface, borderWidth: 1, borderColor: cardBorder },
                ]}
                onPress={handleReset}
                activeOpacity={0.85}
              >
                <Text style={[styles.anotherBtnText, { color: textPrimary }]}>
                  Request Another Certificate
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.doneBtn,
                  { backgroundColor: accentTint, borderWidth: 1, borderColor: accentTintBorder },
                ]}
                onPress={handleBackToServices}
                activeOpacity={0.88}
              >
                <Text style={[styles.doneBtnText, { color: accentColor }]}>
                  Back to Services
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <CertificateClaimVoucherModal
        visible={!!activeVoucher}
        voucherData={activeVoucher}
        onClose={() => setActiveVoucher(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  tabSegmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabSegmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 6,
  },
  tabSegmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  myRequestsSection: {
    width: '100%',
  },
  filterChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyRequestsBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  emptyRequestsTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 6,
  },
  emptyRequestsDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  requestNowBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  requestNowBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  requestCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  requestCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  requestRefText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  requestDateSmall: {
    fontSize: 11,
    fontWeight: '600',
  },
  requestTitleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  requestCardMeta: {
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginBottom: 10,
  },
  requestMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestMetaLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  requestMetaValue: {
    fontSize: 12,
    fontWeight: '700',
    maxWidth: '65%',
    textAlign: 'right',
  },
  readyReleaseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginBottom: 12,
  },
  readyReleaseBannerText: {
    fontSize: 11.5,
    color: '#065F46',
    fontWeight: '600',
    flex: 1,
    lineHeight: 16,
  },
  expandedTimelineSection: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  timelineMiniTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  cardVoucherBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  cardVoucherBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardExpandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  cardExpandBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  viewStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    gap: 8,
  },
  viewStatusBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  headerBannerCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  bannerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  serviceExplanation: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  inlineSummaryCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 2,
  },
  inlineSummaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inlineIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineHeaderText: {
    flex: 1,
    paddingRight: 4,
  },
  inlineSummaryTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 19,
  },
  inlineSummaryDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  metaStripRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginTop: 10,
    gap: 12,
  },
  metaStripColLeft: {
    flex: 1.35,
  },
  metaStripDivider: {
    width: StyleSheet.hairlineWidth,
  },
  metaStripColRight: {
    flex: 0.9,
  },
  metaValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reqToggleWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
    paddingTop: 9,
  },
  reqToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reqToggleLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  reqToggleAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  reqToggleActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reqChecklist: {
    marginTop: 8,
    gap: 5,
  },
  freeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  freePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  freePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
  },
  freeSubText: {
    fontSize: 12,
    fontWeight: '700',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  bulletText: {
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  summaryVal: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  formCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  formTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputSublabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minHeight: 44,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '500',
  },
  textInputArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
    textAlignVertical: 'top',
    fontWeight: '500',
    minHeight: 84,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  fileName: {
    fontSize: 12,
    fontWeight: '600',
  },
  fileSize: {
    fontSize: 10.5,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  uploadBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  reviewCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
  },
  reviewHeader: {
    alignItems: 'center',
  },
  reviewTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 4,
  },
  reviewSubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  reviewSection: {
    marginVertical: 4,
  },
  reviewSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  reviewValPrimary: {
    fontSize: 15,
    fontWeight: '800',
  },
  reviewValSecondary: {
    fontSize: 11.5,
    marginTop: 2,
  },
  reviewGrid: {
    gap: 6,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reviewLabel: {
    fontSize: 12,
    width: '40%',
  },
  reviewVal: {
    fontSize: 12,
    fontWeight: '700',
    width: '58%',
    textAlign: 'right',
  },
  attestationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginVertical: 14,
  },
  attestationText: {
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  backStepBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
  },
  backStepBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitFinalBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    gap: 6,
  },
  submitFinalBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  postSubmitContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  successIconCircle: {
    marginBottom: 10,
  },
  postSubmitTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  postSubmitSub: {
    fontSize: 12.5,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  actionButtonsCol: {
    width: '100%',
    gap: 10,
    marginTop: 14,
  },
  anotherBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  anotherBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  doneBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  timelineList: {
    marginTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineMarkerCol: {
    alignItems: 'center',
    width: 22,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotDone: {
    backgroundColor: '#10B981',
  },
  currentInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timelineTrack: {
    width: 2,
    height: 32,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
  },
  timelineTrackDone: {
    backgroundColor: '#10B981',
  },
  timelineContentCol: {
    flex: 1,
    paddingBottom: 14,
  },
  timelineStageTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  timelineStageDesc: {
    fontSize: 11,
    marginTop: 1,
  },
});
