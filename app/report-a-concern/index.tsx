import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
  BadgeCheck,
  Building2,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Image as ImageIcon,
  Inbox,
  MapPin,
  Megaphone,
  PlusCircle,
  Send,
  Sparkles,
  Star,
  X,
  XCircle,
} from 'lucide-react-native';
import { AnimatedSelectDropdown } from '@/src/components/ui/AnimatedSelectDropdown';
import { Badge } from '@/src/components/ui/Badge';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { ProfileService } from '@/src/services/profile-service';
import { CONCERN_CATEGORIES, ConcernService } from '@/src/services/concern-service';

export { CONCERN_CATEGORIES };

export interface DepartmentUpdate {
  id: string;
  timestamp: string;
  department: string;
  message: string;
  officerName?: string;
}

export interface CitizenReport {
  id: string;
  referenceNumber: string;
  title: string;
  category: string;
  dateSubmitted: string;
  currentStatus:
    | 'Submitted'
    | 'AI Analyzed'
    | 'Automatically Routed'
    | 'Under Review'
    | 'In Progress'
    | 'Resolved'
    | 'Closed';
  lastUpdate: string;
  description: string;
  barangay: string;
  address: string;
  gpsCoords?: string;
  priority?: string;
  assignedDepartment: string;
  aiDetectedCategory?: string;
  aiConfidenceScore?: string;
  aiReason?: string;
  photoEvidenceUrl?: string;
  resolutionNotes?: string;
  attachments: { name: string; size: string; type: string; uri?: string }[];
  departmentUpdates: DepartmentUpdate[];
  ratingFeedback?: {
    stars: number;
    comment: string;
    submittedDate: string;
  };
}

export const CONCERN_TIMELINE_STAGES = [
  { id: 'submitted', stage: 'Submitted', label: 'Submitted', desc: 'Concern filed into central system' },
  { id: 'ai_analyzed', stage: 'AI Analyzed', label: 'AI Analyzed', desc: 'Processed by Gemini AI Engine' },
  { id: 'routed', stage: 'Automatically Routed', label: 'Automatically Routed', desc: 'Dispatched to responsible city bureau' },
  { id: 'under_review', stage: 'Under Review', label: 'Under Review', desc: 'Technical officer assigned for site review' },
  { id: 'in_progress', stage: 'In Progress', label: 'In Progress', desc: 'Field crew deployed for inspection/repair' },
  { id: 'resolved', stage: 'Resolved', label: 'Resolved', desc: 'Action completed and certified by department' },
  { id: 'closed', stage: 'Closed', label: 'Closed', desc: 'Citizen confirmed resolution & case closed' },
] as const;

function formatManilaDateTime(rawDate?: string | null, fallbackFormatted?: string): string {
  if (fallbackFormatted && fallbackFormatted.includes('•')) return fallbackFormatted;
  if (!rawDate) {
    const now = new Date();
    return (
      now.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }) +
      ' • ' +
      now.toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })
    );
  }
  if (rawDate.includes('•')) return rawDate;
  let parsedIso = rawDate;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(rawDate)) {
    parsedIso = rawDate.replace(' ', 'T') + '+08:00';
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(rawDate)) {
    parsedIso = rawDate + '+08:00';
  }
  const d = new Date(parsedIso);
  if (Number.isNaN(d.getTime())) return rawDate;
  return (
    d.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }) +
    ' • ' +
    d.toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })
  );
}

function normalizeReportStatus(r: any): CitizenReport['currentStatus'] {
  const rawStatus = String(r.status || '').toLowerCase();
  if (rawStatus === 'new') return r.ai_detected_category ? 'AI Analyzed' : 'Submitted';
  if (rawStatus === 'routed') return 'Automatically Routed';
  if (rawStatus === 'under review') return 'Under Review';
  if (rawStatus === 'in progress') return 'In Progress';
  if (rawStatus === 'resolved') return 'Resolved';
  if (rawStatus === 'closed') return 'Closed';
  return 'Submitted';
}

function mapRawConcernToReport(r: any): CitizenReport {
  const status = normalizeReportStatus(r);
  const dateStr = formatManilaDateTime(r.created_at_iso || r.created_at, r.created_at_formatted);
  const lastUpdateStr = formatManilaDateTime(
    r.updated_at_iso || r.updated_at,
    r.updated_at_formatted || dateStr
  );

  const updates: DepartmentUpdate[] = [
    {
      id: `up-1-${r.concern_id}`,
      timestamp: dateStr,
      department: 'Central Intake & Triage Desk',
      message: `Concern filed by citizen. Reference ${r.ticket_number} assigned.`,
    },
  ];

  if (r.ai_detected_category) {
    updates.push({
      id: `up-2-${r.concern_id}`,
      timestamp: dateStr,
      department: 'Gemini AI Multi-Modal Engine',
      message: `Automated AI classification: ${r.ai_detected_category} (${r.priority || 'Medium'} Priority). Recommended department: ${r.assigned_department || 'Civentral Citizen Information & Engagement'}. ${r.ai_reason ? 'Reason: ' + r.ai_reason : ''}`,
    });
  }

  if (r.status !== 'New') {
    updates.push({
      id: `up-3-${r.concern_id}`,
      timestamp: lastUpdateStr,
      department: r.assigned_department || 'Assigned Bureau',
      message: `Dispatched to ${r.assigned_department || 'designated city bureau'}. Field work order generated.`,
    });
  }

  if (r.status === 'In Progress' || r.status === 'Resolved' || r.status === 'Closed') {
    updates.push({
      id: `up-4-${r.concern_id}`,
      timestamp: lastUpdateStr,
      department: r.assigned_department || 'Field Action Team',
      message: `Field crew deployed to ${r.location || r.barangay}. Ongoing remediation work in progress.`,
    });
  }

  if (r.status === 'Resolved' || r.status === 'Closed') {
    updates.push({
      id: `up-5-${r.concern_id}`,
      timestamp: lastUpdateStr,
      department: r.assigned_department || 'Field Action Team',
      message:
        r.resolution_notes ||
        'All on-site repair and verification work orders completed according to city engineering standards.',
    });
  }

  const parsedAttachments: { name: string; size: string; type: string; uri?: string }[] = [];
  if (r.photo_evidence_url) {
    parsedAttachments.push({
      name: 'Evidence Photo',
      size: 'Photo Attachment',
      type: 'image/jpeg',
      uri: r.photo_evidence_url,
    });
  }

  return {
    id: String(r.concern_id || r.ticket_number),
    referenceNumber: r.ticket_number,
    title: r.title,
    category: r.category,
    dateSubmitted: dateStr,
    currentStatus: status,
    lastUpdate: lastUpdateStr,
    description: r.description,
    barangay: r.barangay || 'Civentral City',
    address: r.location || 'Civentral City',
    gpsCoords: r.gps_coordinates || undefined,
    priority: r.priority || 'Medium',
    assignedDepartment: r.assigned_department || 'Civentral Citizen Information & Engagement',
    aiDetectedCategory: r.ai_detected_category,
    aiConfidenceScore: r.ai_confidence_score,
    aiReason: r.ai_reason,
    photoEvidenceUrl: r.photo_evidence_url,
    resolutionNotes: r.resolution_notes,
    attachments: parsedAttachments,
    departmentUpdates: updates,
  };
}

export default function ReportConcernScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const [activeTab, setActiveTab] = useState<'report' | 'my_reports'>(
    params.tab === 'my_reports' ? 'my_reports' : 'report'
  );
  const [prevParamTab, setPrevParamTab] = useState(params.tab);

  if (params.tab !== prevParamTab) {
    setPrevParamTab(params.tab);
    if (params.tab === 'my_reports') {
      setActiveTab('my_reports');
    }
  }

  // Form Fields
  const [selectedCategory, setSelectedCategory] = useState<string>(CONCERN_CATEGORIES[0]);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [barangay, setBarangay] = useState('');

  // Contact Info
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // File / Photo Uploads
  const [photos, setPhotos] = useState<{ id: string; name: string; size: string; uri?: string; data?: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Post Submission Result State
  const [submittedData, setSubmittedData] = useState<{
    referenceNumber: string;
    submissionDate: string;
    currentStatus: string;
    detectedCategory: string;
    priority: string;
    similarConcerns: string;
    recommendedDepartment: string;
    confidenceScore: string;
  } | null>(null);

  // My Reports & Grievance Tracker State
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [reportsFilter, setReportsFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED'>('ALL');
  const [selectedReport, setSelectedReport] = useState<CitizenReport | null>(null);

  // Rating Modal State
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const fetchReports = useCallback(
    async (overrideId?: number, overrideEmail?: string, overridePhone?: string) => {
      setIsLoadingReports(true);
      try {
        const session = AuthService.getCurrentUser();
        const userId = overrideId ?? session?.citizen_user_id ?? undefined;
        const userEmail = overrideEmail ?? (session?.email || contactEmail || undefined);
        const userPhone = overridePhone ?? (session?.phone || contactPhone || undefined);

        if (!userId && !userEmail && !userPhone) {
          setReports([]);
          return;
        }

        const rawReports = await ConcernService.getMyReports(userId, userEmail, userPhone);
        if (!Array.isArray(rawReports) || rawReports.length === 0) {
          setReports([]);
          return;
        }

        // Keep only concerns matching this signed-in citizen
        const myReportsOnly = rawReports.filter((r: any) => {
          if (userId && r.citizen_user_id && Number(r.citizen_user_id) === Number(userId)) {
            return true;
          }
          if (userEmail && r.citizen_email && r.citizen_email.trim().toLowerCase() === userEmail.trim().toLowerCase()) {
            return true;
          }
          if (userPhone && r.citizen_phone) {
            const cleanUserPhone = userPhone.replace(/\D/g, '');
            const cleanRepPhone = String(r.citizen_phone).replace(/\D/g, '');
            if (cleanUserPhone.length >= 7 && cleanRepPhone.length >= 7 && cleanRepPhone.endsWith(cleanUserPhone.slice(-10))) {
              return true;
            }
          }
          return false;
        });

        setReports(myReportsOnly.map(mapRawConcernToReport));
      } catch (err) {
        console.warn('[ReportConcernScreen] Failed to fetch reports:', err);
        setReports([]);
      } finally {
        setIsLoadingReports(false);
      }
    },
    [contactEmail, contactPhone]
  );

  useEffect(() => {
    let mounted = true;
    async function initUserAndReports() {
      let resolvedId: number | undefined;
      let resolvedEmail: string | undefined;
      let resolvedPhone: string | undefined;

      try {
        const session = AuthService.getCurrentUser();
        if (session.user) {
          const u = session.user;
          const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim();
          if (fullName && mounted) setContactName(fullName);
          if (u.email) {
            resolvedEmail = u.email;
            if (mounted) setContactEmail(u.email);
          }
          if (u.mobile_number) {
            resolvedPhone = u.mobile_number;
            if (mounted) setContactPhone(u.mobile_number);
          }
          if (u.citizen_user_id) {
            resolvedId = u.citizen_user_id;
          }
        }
        if (session.email && !resolvedEmail) resolvedEmail = session.email;
        if (session.phone && !resolvedPhone) resolvedPhone = session.phone;
        if (session.citizen_user_id && !resolvedId) resolvedId = session.citizen_user_id;

        const res = await ProfileService.getProfile(resolvedEmail || undefined, resolvedId || undefined);
        if (mounted && res.status === 'success' && res.data) {
          const d = res.data;
          if (d.fullName) setContactName(d.fullName);
          if (d.phone) {
            resolvedPhone = d.phone;
            setContactPhone(d.phone);
          }
          if (d.email) {
            resolvedEmail = d.email;
            setContactEmail(d.email);
          }
          if (d.citizen_user_id) {
            resolvedId = d.citizen_user_id;
          }
          if (d.barangay) setBarangay(d.barangay);
          if (d.address) setLocation(d.address);
        }
      } catch (err) {
        console.warn('[ReportConcernScreen] Citizen profile fetch error:', err);
      }

      if (mounted) {
        await fetchReports(resolvedId, resolvedEmail, resolvedPhone);
      }
    }

    void initUserAndReports();
    return () => {
      mounted = false;
    };
    // Initial hydration runs once on mount; manual refresh uses current state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchReports().finally(() => setRefreshing(false));
  }, [fetchReports]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/services' as any);
    }
  };

  const handlePickPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow photo gallery access to upload attachments.');
        return;
      }

      setIsUploading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.6,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Data = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : undefined;
        setPhotos((prev) => [
          ...prev,
          {
            id: `p-${Date.now()}`,
            name: asset.fileName || `evidence_photo_${prev.length + 1}.jpg`,
            size: `${Math.round((asset.fileSize || 1024 * 650) / 1024)} KB`,
            uri: asset.uri,
            data: base64Data,
          },
        ]);
      }
    } catch (err) {
      console.warn('[ReportConcernScreen] Picker error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmitConcern = async () => {
    if (!title.trim()) {
      Alert.alert('Required Field', 'Please enter a title for your concern.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Required Field', 'Please provide a detailed description.');
      return;
    }
    if (!location.trim()) {
      Alert.alert('Required Field', 'Please provide the location of the concern.');
      return;
    }

    setIsSubmitting(true);

    try {
      const session = AuthService.getCurrentUser();
      const resolvedUserId = session?.citizen_user_id ?? undefined;
      const resolvedEmail = contactEmail.trim() || session?.email || undefined;
      const resolvedPhone = contactPhone.trim() || session?.phone || undefined;

      const res = await ConcernService.submitConcern({
        title: title.trim(),
        description: description.trim(),
        category: selectedCategory,
        location: location.trim(),
        barangay: barangay.trim() || 'Civentral City',
        citizen_user_id: resolvedUserId,
        citizen_name: isAnonymous ? 'Anonymous Resident' : contactName.trim(),
        citizen_phone: isAnonymous ? undefined : resolvedPhone,
        citizen_email: isAnonymous ? undefined : resolvedEmail,
        is_anonymous: isAnonymous,
        photos: photos.map((p) => ({
          name: p.name,
          size: p.size,
          uri: p.uri,
          data: p.data || (p.uri?.startsWith('data:image') ? p.uri : undefined),
        })),
      });

      if (res && res.data) {
        setSubmittedData({
          referenceNumber: res.data.ticket_number,
          submissionDate: res.data.submission_date,
          currentStatus: res.data.status,
          detectedCategory: res.data.detected_category,
          priority: res.data.priority,
          similarConcerns: res.data.similar_concerns,
          recommendedDepartment: res.data.recommended_department,
          confidenceScore: res.data.confidence_score,
        });

        const newReportItem: CitizenReport = {
          id: `rep-${Date.now()}`,
          referenceNumber: res.data.ticket_number,
          title: title.trim(),
          category: selectedCategory,
          dateSubmitted: res.data.submission_date,
          currentStatus: 'Automatically Routed',
          lastUpdate: res.data.submission_date,
          description: description.trim(),
          barangay: barangay.trim() || 'Civentral City',
          address: location.trim(),
          priority: res.data.priority,
          assignedDepartment: res.data.recommended_department,
          aiDetectedCategory: res.data.detected_category,
          aiConfidenceScore: res.data.confidence_score,
          attachments: photos.map((p) => ({
            name: p.name,
            size: p.size,
            type: 'image/jpeg',
            uri: p.uri,
          })),
          departmentUpdates: [
            {
              id: 'up-new-1',
              timestamp: res.data.submission_date,
              department: 'Central Intake & Triage Desk',
              message: `Concern filed by citizen. Reference ${res.data.ticket_number} assigned.`,
            },
            {
              id: 'up-new-2',
              timestamp: res.data.submission_date,
              department: 'Gemini AI Multi-Modal Engine',
              message: `Automated AI classification: ${res.data.detected_category} (${res.data.priority} Priority). Routed to ${res.data.recommended_department}.`,
            },
          ],
        };

        setReports((prev) => [newReportItem, ...prev]);
      }
    } catch (err: any) {
      console.warn('[ReportConcernScreen] Concern submission error:', err);
      Alert.alert(
        'Submission Error',
        err?.message || 'Failed to submit concern. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setTitle('');
    setDescription('');
    setPhotos([]);
    setSubmittedData(null);
  };

  const getStatusVariant = (status: CitizenReport['currentStatus']) => {
    switch (status) {
      case 'Submitted':
      case 'AI Analyzed':
      case 'Automatically Routed':
        return 'info';
      case 'Under Review':
      case 'In Progress':
        return 'warning';
      case 'Resolved':
        return 'success';
      case 'Closed':
        return 'neutral';
      default:
        return 'info';
    }
  };

  const getStageIndex = (status: CitizenReport['currentStatus']) => {
    return CONCERN_TIMELINE_STAGES.findIndex((s) => s.stage === status);
  };

  const handleSubmitResolutionRating = async () => {
    if (!selectedReport) return;
    setIsSubmittingRating(true);

    const user = AuthService.getCurrentUser();
    const citizenName =
      user.user?.fullName ||
      `${user.user?.first_name || ''} ${user.user?.last_name || ''}`.trim() ||
      user.email?.split('@')[0] ||
      'Citizen';
    const citizenEmail = user.email || '';
    const citizenBarangay =
      selectedReport.barangay || user.user?.barangay || 'Barangay Central';
    const comments = feedbackComment.trim() || 'Resolution verified by citizen.';

    const sent = await ConcernService.submitResolutionFeedback({
      serviceName: `Concern Resolution: ${selectedReport.category || 'Municipal Grievance'}`,
      referenceNumber: selectedReport.referenceNumber || selectedReport.id,
      overallRating: ratingStars,
      qualityRating: ratingStars,
      staffRating: ratingStars,
      comments,
      citizenName,
      citizenEmail,
      citizenBarangay,
    });

    setIsSubmittingRating(false);

    if (!sent) {
      Alert.alert('Submission Error', 'Unable to send your resolution rating right now. Please try again.');
      return;
    }

    const dateStr = formatManilaDateTime();
    const updatedReport: CitizenReport = {
      ...selectedReport,
      ratingFeedback: {
        stars: ratingStars,
        comment: comments,
        submittedDate: dateStr,
      },
    };

    setReports((prev) => prev.map((r) => (r.id === selectedReport.id ? updatedReport : r)));
    setSelectedReport(updatedReport);
    setIsRatingModalOpen(false);
    Alert.alert('Feedback Recorded', 'Thank you! Your resolution rating has been sent to Civentral City Hall.');
  };

  const filteredReports = reports.filter((r) => {
    if (reportsFilter === 'ACTIVE') {
      return r.currentStatus !== 'Resolved' && r.currentStatus !== 'Closed';
    }
    if (reportsFilter === 'RESOLVED') {
      return r.currentStatus === 'Resolved' || r.currentStatus === 'Closed';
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
  const dividerColor = isDarkMode ? palette.divider : '#E2E8F0';
  const accentTint = isDarkMode ? palette.accentSurface : '#EFF6FF';
  const accentTintBorder = isDarkMode ? palette.accentBorder : '#BFDBFE';

  const cardTheme = { backgroundColor: cardSurface, borderColor: cardBorder };
  const inputTheme = isDarkMode
    ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
    : {};

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safeArea, { backgroundColor: palette.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + 116 },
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
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <ChevronLeft size={16} color={accentColor} />
          <Text style={[styles.backText, { color: accentColor }]}>
            Back to Services
          </Text>
        </TouchableOpacity>

        {/* TOP SEGMENTED TOGGLE SWITCH */}
        <View
          style={[
            styles.tabSegmentContainer,
            isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'report' && {
                backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
              },
            ]}
            onPress={() => setActiveTab('report')}
            activeOpacity={0.8}
          >
            <Megaphone
              size={15}
              color={activeTab === 'report' ? palette.accentText : textMuted}
            />
            <Text
              style={[
                styles.tabSegmentText,
                { color: activeTab === 'report' ? palette.accentText : textMuted },
              ]}
            >
              Report a Concern
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSegmentButton,
              activeTab === 'my_reports' && {
                backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
              },
            ]}
            onPress={() => setActiveTab('my_reports')}
            activeOpacity={0.8}
          >
            <ClipboardList
              size={15}
              color={activeTab === 'my_reports' ? palette.accentText : textMuted}
            />
            <Text
              style={[
                styles.tabSegmentText,
                { color: activeTab === 'my_reports' ? palette.accentText : textMuted },
              ]}
            >
              My Reports {reports.length > 0 ? `(${reports.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {/* TAB 1: REPORT A CONCERN */}
        {activeTab === 'report' && (
          <>
            {!submittedData ? (
              <>
                <View style={[styles.headerBannerCard, cardTheme]}>
                  <View style={styles.bannerTopRow}>
                    <View
                      style={[
                        styles.iconCircle,
                        isDarkMode && { backgroundColor: 'rgba(220, 38, 38, 0.16)' },
                      ]}
                    >
                      <Megaphone size={22} color={isDarkMode ? '#F87171' : '#DC2626'} />
                    </View>
                    <Badge label="REPORT & GRIEVANCE" variant="danger" />
                  </View>
                  <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                    Report a Concern
                  </Text>
                  <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                    Submit complaints, community issues, service concerns, and public safety reports directly to the appropriate Civentral City government office.
                  </Text>
                </View>

                <View style={[styles.formCard, cardTheme]}>
                  {/* Concern Category */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Concern Category *
                    </Text>
                    <AnimatedSelectDropdown
                      options={CONCERN_CATEGORIES}
                      value={selectedCategory}
                      isOpen={isCategoryDropdownOpen}
                      onToggle={() => setIsCategoryDropdownOpen((prev) => !prev)}
                      onSelect={(cat) => {
                        setSelectedCategory(cat);
                        setIsCategoryDropdownOpen(false);
                      }}
                      maxHeight={248}
                      selectedRowBg={isDarkMode ? palette.accentSurface : '#FEF2F2'}
                      selectedAccentColor={isDarkMode ? accentColor : '#DC2626'}
                      triggerBorderRadius={12}
                      triggerFontSize={14}
                    />
                  </View>

                  {/* Concern Title */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Concern Title *
                    </Text>
                    <TextInput
                      style={[styles.textInput, inputTheme]}
                      placeholder="e.g. Uncollected garbage along Rizal Avenue"
                      placeholderTextColor="#94A3B8"
                      value={title}
                      onChangeText={setTitle}
                    />
                  </View>

                  {/* Detailed Description */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Detailed Description *
                    </Text>
                    <TextInput
                      style={[styles.textInputArea, inputTheme]}
                      placeholder="Describe the issue in detail, how long it has been occurring, landmarks, and any hazards..."
                      placeholderTextColor="#94A3B8"
                      multiline
                      numberOfLines={4}
                      value={description}
                      onChangeText={setDescription}
                    />
                  </View>

                  {/* Location */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Location of the Concern *
                    </Text>
                    <TextInput
                      style={[styles.textInput, inputTheme]}
                      placeholder="e.g. Corner of Mabini St. and Rizal Avenue"
                      placeholderTextColor="#94A3B8"
                      value={location}
                      onChangeText={setLocation}
                    />
                  </View>

                  {/* Barangay */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Barangay *
                    </Text>
                    <TextInput
                      style={[styles.textInput, inputTheme]}
                      placeholder="e.g. Barangay Central"
                      placeholderTextColor="#94A3B8"
                      value={barangay}
                      onChangeText={setBarangay}
                    />
                  </View>

                  {/* Photo Evidence */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textSecondary }]}>
                      Photo / Image Evidence (Optional)
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.uploadButton,
                        { backgroundColor: insetSurface, borderColor: accentColor },
                      ]}
                      onPress={handlePickPhoto}
                      disabled={isUploading}
                      activeOpacity={0.8}
                    >
                      {isUploading ? (
                        <ActivityIndicator color={accentColor} />
                      ) : (
                        <>
                          <Camera size={18} color={accentColor} />
                          <Text style={[styles.uploadButtonText, { color: accentColor }]}>
                            Attach Photo / Evidence
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {photos.length > 0 && (
                      <View style={styles.photosList}>
                        {photos.map((p) => (
                          <View
                            key={p.id}
                            style={[
                              styles.photoItem,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                            ]}
                          >
                            <ImageIcon size={16} color={accentColor} />
                            <Text style={[styles.photoName, { color: textPrimary }]} numberOfLines={1}>
                              {p.name} ({p.size})
                            </Text>
                            <TouchableOpacity onPress={() => handleRemovePhoto(p.id)}>
                              <XCircle size={16} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* Contact Information */}
                  <View style={[styles.divider, { backgroundColor: dividerColor }]} />
                  <Text style={[styles.sectionHeading, { color: textPrimary }]}>
                    Contact Information
                  </Text>

                  <TouchableOpacity
                    style={styles.anonymousRow}
                    onPress={() => setIsAnonymous((prev) => !prev)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        { borderColor: isDarkMode ? palette.border : '#94A3B8' },
                        isAnonymous && {
                          backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                          borderColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                        },
                      ]}
                    >
                      {isAnonymous && <Check size={12} color={palette.accentText} />}
                    </View>
                    <Text style={[styles.anonymousText, { color: textSecondary }]}>
                      Submit as Anonymous (hides identity from public view)
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputSublabel, { color: textMuted }]}>
                      Citizen Full Name
                    </Text>
                    <TextInput
                      style={[styles.textInput, isAnonymous && { opacity: 0.5 }, inputTheme]}
                      value={isAnonymous ? 'Anonymous' : contactName}
                      onChangeText={setContactName}
                      editable={!isAnonymous}
                    />
                  </View>

                  <View style={styles.rowInputs}>
                    <View style={[styles.inputGroup, { flex: 1, minWidth: 140 }]}>
                      <Text style={[styles.inputSublabel, { color: textMuted }]}>
                        Mobile Number
                      </Text>
                      <TextInput
                        style={[styles.textInput, isAnonymous && { opacity: 0.5 }, inputTheme]}
                        value={isAnonymous ? '' : contactPhone}
                        onChangeText={setContactPhone}
                        editable={!isAnonymous}
                        placeholder={isAnonymous ? 'Hidden' : '0917XXXXXXX'}
                        placeholderTextColor="#94A3B8"
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1, minWidth: 140 }]}>
                      <Text style={[styles.inputSublabel, { color: textMuted }]}>
                        Email Address
                      </Text>
                      <TextInput
                        style={[styles.textInput, isAnonymous && { opacity: 0.5 }, inputTheme]}
                        value={isAnonymous ? '' : contactEmail}
                        onChangeText={setContactEmail}
                        editable={!isAnonymous}
                        placeholder={isAnonymous ? 'Hidden' : 'citizen@email.com'}
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}
                    onPress={handleSubmitConcern}
                    disabled={isSubmitting}
                    activeOpacity={0.88}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.submitButtonText}>Submit Concern</Text>
                        <Send size={16} color="#FFFFFF" />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* POST-SUBMISSION VIEW */
              <View style={styles.postSubmitContainer}>
                <View style={styles.successIconCircle}>
                  <BadgeCheck size={40} color="#10B981" />
                </View>

                <Text style={[styles.postSubmitTitle, { color: textPrimary }]}>
                  Concern Successfully Filed
                </Text>
                <Text style={[styles.postSubmitSub, { color: textMuted }]}>
                  Your report has been logged and queued for automatic city routing.
                </Text>

                <View style={[styles.refCard, cardTheme]}>
                  <View style={styles.refTopRow}>
                    <Text style={[styles.refCardLabel, { color: textMuted }]}>Reference Number</Text>
                    <Badge label="ACTIVE" variant="info" />
                  </View>
                  <Text style={[styles.refCardNumber, { color: accentColor }]}>
                    {submittedData.referenceNumber}
                  </Text>

                  <View style={[styles.refDivider, { backgroundColor: dividerColor }]} />

                  <View style={styles.metaRow}>
                    <Text style={[styles.metaLabel, { color: textMuted }]}>Submission Date:</Text>
                    <Text style={[styles.metaVal, { color: textPrimary }]}>
                      {submittedData.submissionDate}
                    </Text>
                  </View>

                  <View style={styles.metaRow}>
                    <Text style={[styles.metaLabel, { color: textMuted }]}>Current Status:</Text>
                    <Text style={[styles.metaVal, { color: '#10B981', fontWeight: '800' }]}>
                      {submittedData.currentStatus}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.aiCard,
                    { backgroundColor: accentTint, borderColor: accentTintBorder },
                  ]}
                >
                  <View style={styles.aiHeaderRow}>
                    <View style={styles.aiBadge}>
                      <Sparkles size={14} color={accentColor} />
                      <Text style={[styles.aiBadgeText, { color: accentColor }]}>
                        Gemini AI Analysis
                      </Text>
                    </View>
                    <Text style={[styles.aiScoreText, { color: textMuted }]}>
                      {submittedData.confidenceScore || 'High'}
                    </Text>
                  </View>

                  <View style={styles.aiGrid}>
                    <View style={styles.aiRow}>
                      <Text style={[styles.aiLabel, { color: textMuted }]}>Detected Category:</Text>
                      <Text style={[styles.aiValue, { color: textPrimary }]}>
                        {submittedData.detectedCategory}
                      </Text>
                    </View>

                    <View style={styles.aiRow}>
                      <Text style={[styles.aiLabel, { color: textMuted }]}>Priority / Urgency:</Text>
                      <Text style={[styles.aiValue, { color: '#DC2626', fontWeight: '800' }]}>
                        {submittedData.priority} Priority
                      </Text>
                    </View>

                    <View style={styles.aiRow}>
                      <Text style={[styles.aiLabel, { color: textMuted }]}>Recommended Department:</Text>
                      <Text style={[styles.aiValue, { color: accentColor, fontWeight: '800' }]}>
                        {submittedData.recommendedDepartment}
                      </Text>
                    </View>

                    <View style={styles.aiRow}>
                      <Text style={[styles.aiLabel, { color: textMuted }]}>AI Confidence Score:</Text>
                      <Text style={[styles.aiValue, { color: '#10B981', fontWeight: '700' }]}>
                        {submittedData.confidenceScore}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.actionButtonsCol}>
                  <TouchableOpacity
                    style={[
                      styles.viewInReportsBtn,
                      { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                    ]}
                    onPress={() => {
                      setSubmittedData(null);
                      setActiveTab('my_reports');
                    }}
                    activeOpacity={0.88}
                  >
                    <ClipboardList size={16} color={palette.accentText} />
                    <Text style={[styles.viewInReportsBtnText, { color: palette.accentText }]}>
                      View in My Reports & Grievances
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.anotherBtn,
                      isDarkMode && { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
                    ]}
                    onPress={handleResetForm}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.anotherBtnText, { color: textPrimary }]}>
                      File Another Concern
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </>
        )}

        {/* TAB 2: MY REPORTS & GRIEVANCES */}
        {activeTab === 'my_reports' && (
          <View style={styles.myReportsSection}>
            <View style={[styles.headerBannerCard, cardTheme]}>
              <View style={styles.bannerTopRow}>
                <View style={[styles.iconCircle, { backgroundColor: accentTint }]}>
                  <ClipboardList size={22} color={accentColor} />
                </View>
                <Badge label="LIVE STATUS TRACKER" variant="info" />
              </View>
              <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                My Reports & Grievances
              </Text>
              <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                Track real-time progress, dispatch updates & provide resolution feedback on your submitted municipal concerns.
              </Text>
            </View>

            <View style={styles.filterRow}>
              {[
                { id: 'ALL', label: `All (${reports.length})` },
                {
                  id: 'ACTIVE',
                  label: `In Progress (${reports.filter((r) => r.currentStatus !== 'Resolved' && r.currentStatus !== 'Closed').length})`,
                },
                {
                  id: 'RESOLVED',
                  label: `Resolved (${reports.filter((r) => r.currentStatus === 'Resolved' || r.currentStatus === 'Closed').length})`,
                },
              ].map((tab) => {
                const isActive = reportsFilter === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={[
                      styles.filterPill,
                      isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
                      isActive && {
                        backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                        borderColor: isNeutralDark ? palette.accentFill : '#1E3A8A',
                      },
                    ]}
                    onPress={() => setReportsFilter(tab.id as any)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: isActive ? palette.accentText : textMuted },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {isLoadingReports ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={accentColor} />
                <Text style={[styles.loadingText, { color: textMuted }]}>
                  Fetching your live reports from Civentral City Central...
                </Text>
              </View>
            ) : filteredReports.length === 0 ? (
              <View style={[styles.emptyStateCard, cardTheme]}>
                <View style={[styles.emptyIconCircle, { backgroundColor: accentTint }]}>
                  <Inbox size={30} color={accentColor} />
                </View>
                <Text style={[styles.emptyStateTitle, { color: textPrimary }]}>
                  No Reports Found
                </Text>
                <Text style={[styles.emptyStateDesc, { color: textMuted }]}>
                  You have not submitted any concerns matching this filter.
                </Text>
                <TouchableOpacity
                  style={[
                    styles.fileConcernBtn,
                    { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                  ]}
                  onPress={() => setActiveTab('report')}
                  activeOpacity={0.85}
                >
                  <PlusCircle size={16} color={palette.accentText} />
                  <Text style={[styles.fileConcernBtnText, { color: palette.accentText }]}>
                    Report a Concern Now
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.reportsListContainer}>
                {filteredReports.map((report) => {
                  const currentIdx = getStageIndex(report.currentStatus);
                  return (
                    <TouchableOpacity
                      key={report.id}
                      style={[styles.reportCard, cardTheme]}
                      onPress={() => setSelectedReport(report)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.reportCardTop}>
                        <View style={styles.refBadgeBlock}>
                          <Text style={[styles.reportRefText, { color: accentColor }]}>
                            {report.referenceNumber}
                          </Text>
                          <Text style={[styles.reportDateText, { color: textMuted }]}>
                            {report.dateSubmitted}
                          </Text>
                        </View>
                        <Badge
                          label={report.currentStatus.toUpperCase()}
                          variant={getStatusVariant(report.currentStatus)}
                        />
                      </View>

                      <Text style={[styles.reportTitleText, { color: textPrimary }]}>
                        {report.title}
                      </Text>

                      <View style={styles.categoryPillRow}>
                        <Badge label={report.category} variant="info" />
                        <Badge label={report.barangay} variant="warning" />
                        {report.priority && (
                          <Badge
                            label={`${report.priority} Priority`}
                            variant={report.priority === 'Urgent' ? 'danger' : 'info'}
                          />
                        )}
                      </View>

                      <Text
                        style={[styles.reportDescription, { color: textSecondary }]}
                        numberOfLines={2}
                      >
                        {report.description}
                      </Text>

                      <View
                        style={[
                          styles.deptBanner,
                          { backgroundColor: accentTint, borderColor: accentTintBorder },
                        ]}
                      >
                        <Building2 size={14} color={accentColor} />
                        <Text style={[styles.deptText, { color: accentColor }]} numberOfLines={1}>
                          {report.assignedDepartment}
                        </Text>
                      </View>

                      <View style={styles.miniTimelineContainer}>
                        <View style={styles.miniTimelineTrack}>
                          {CONCERN_TIMELINE_STAGES.map((stg, sIdx) => {
                            const isDone = sIdx <= currentIdx;
                            const isCurrent = sIdx === currentIdx;
                            return (
                              <View key={stg.id} style={styles.miniTimelineStep}>
                                <View
                                  style={[
                                    styles.miniTimelineDot,
                                    isDone && styles.miniTimelineDotDone,
                                    isCurrent && {
                                      backgroundColor: accentColor,
                                      borderWidth: 2,
                                      borderColor: accentTintBorder,
                                    },
                                  ]}
                                />
                                {sIdx < CONCERN_TIMELINE_STAGES.length - 1 && (
                                  <View
                                    style={[
                                      styles.miniTimelineLine,
                                      isDarkMode && { backgroundColor: palette.border },
                                      isDone && styles.miniTimelineLineDone,
                                    ]}
                                  />
                                )}
                              </View>
                            );
                          })}
                        </View>
                        <View style={styles.miniTimelineLabels}>
                          <Text style={[styles.miniTimelineCurrentLabel, { color: textMuted }]}>
                            Current Stage:{' '}
                            <Text style={{ color: accentColor, fontWeight: '800' }}>
                              {report.currentStatus}
                            </Text>
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.reportCardFooter, { borderTopColor: dividerColor }]}>
                        <View style={styles.viewDetailsRow}>
                          <Text style={[styles.viewDetailsText, { color: accentColor }]}>
                            View Full Details & Live Updates
                          </Text>
                          <ChevronRight size={14} color={accentColor} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* MODAL: DETAILED REPORT VIEW */}
        <Modal
          visible={!!selectedReport}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedReport(null)}
        >
          {selectedReport && (
            <View style={styles.modalOverlay}>
              <View style={[styles.modalContent, cardTheme]}>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalRefText, { color: accentColor }]}>
                      {selectedReport.referenceNumber}
                    </Text>
                    <Text style={[styles.modalTitleText, { color: textPrimary }]}>
                      {selectedReport.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.modalCloseBtn, { backgroundColor: insetSurface }]}
                    onPress={() => setSelectedReport(null)}
                  >
                    <X size={16} color={textPrimary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.modalStatusRow}>
                    <Badge
                      label={selectedReport.currentStatus.toUpperCase()}
                      variant={getStatusVariant(selectedReport.currentStatus)}
                    />
                    <Badge label={selectedReport.category} variant="info" />
                    <Badge label={selectedReport.barangay} variant="warning" />
                  </View>

                  <Text style={[styles.modalSectionLabel, { color: accentColor }]}>
                    Concern Description
                  </Text>
                  <Text style={[styles.modalBodyText, { color: textSecondary }]}>
                    {selectedReport.description}
                  </Text>

                  <Text style={[styles.modalSectionLabel, { color: accentColor }]}>
                    Location Details
                  </Text>
                  <View style={styles.locationBlock}>
                    <MapPin size={16} color="#DC2626" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.locationStreet, { color: textPrimary }]}>
                        {selectedReport.address}
                      </Text>
                      {selectedReport.gpsCoords && (
                        <Text style={[styles.locationGps, { color: textMuted }]}>
                          GPS: {selectedReport.gpsCoords}
                        </Text>
                      )}
                    </View>
                  </View>

                  <Text style={[styles.modalSectionLabel, { color: accentColor }]}>
                    Assigned City Bureau
                  </Text>
                  <View
                    style={[
                      styles.deptBanner,
                      { backgroundColor: accentTint, borderColor: accentTintBorder },
                    ]}
                  >
                    <Building2 size={16} color={accentColor} />
                    <Text style={[styles.deptText, { color: accentColor }]}>
                      {selectedReport.assignedDepartment}
                    </Text>
                  </View>

                  {selectedReport.aiDetectedCategory && (
                    <View
                      style={[
                        styles.aiBreakdownCard,
                        { backgroundColor: accentTint, borderColor: accentTintBorder },
                      ]}
                    >
                      <View style={styles.aiBadgeRow}>
                        <Sparkles size={14} color={accentColor} />
                        <Text style={[styles.aiBadgeText, { color: accentColor }]}>
                          Gemini AI Routing Details
                        </Text>
                      </View>
                      <Text style={[styles.aiBreakdownItem, { color: textSecondary }]}>
                        • Category: <Text style={{ fontWeight: '700' }}>{selectedReport.aiDetectedCategory}</Text>
                      </Text>
                      {selectedReport.aiConfidenceScore && (
                        <Text style={[styles.aiBreakdownItem, { color: textSecondary }]}>
                          • Confidence: <Text style={{ fontWeight: '700', color: '#10B981' }}>{selectedReport.aiConfidenceScore}</Text>
                        </Text>
                      )}
                      {selectedReport.aiReason && (
                        <Text style={[styles.aiBreakdownItem, { color: textMuted }]}>
                          • Note: {selectedReport.aiReason}
                        </Text>
                      )}
                    </View>
                  )}

                  <Text style={[styles.modalSectionLabel, { color: accentColor }]}>
                    Real-Time Status Timeline
                  </Text>
                  <View style={styles.timelineList}>
                    {CONCERN_TIMELINE_STAGES.map((stageItem, idx) => {
                      const currentIdx = getStageIndex(selectedReport.currentStatus);
                      const isDone = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;

                      return (
                        <View key={stageItem.id} style={styles.timelineRow}>
                          <View style={styles.timelineMarkerCol}>
                            <View
                              style={[
                                styles.timelineDot,
                                isDone && styles.timelineDotDone,
                                isCurrent && {
                                  backgroundColor: accentColor,
                                  borderWidth: 3,
                                  borderColor: accentTintBorder,
                                },
                              ]}
                            >
                              {isDone ? (
                                <Check size={11} color="#FFFFFF" />
                              ) : isCurrent ? (
                                <View style={styles.currentInnerDot} />
                              ) : null}
                            </View>
                            {idx < CONCERN_TIMELINE_STAGES.length - 1 && (
                              <View
                                style={[
                                  styles.timelineTrack,
                                  isDarkMode && { backgroundColor: palette.border },
                                  isDone && styles.timelineTrackDone,
                                ]}
                              />
                            )}
                          </View>

                          <View style={styles.timelineContentCol}>
                            <Text
                              style={[
                                styles.stageTitle,
                                { color: isDone || isCurrent ? textPrimary : textMuted },
                                (isDone || isCurrent) && { fontWeight: '800' },
                              ]}
                            >
                              {stageItem.label}
                              {isDone && ' ✓'}
                              {isCurrent && ' (Current Stage)'}
                            </Text>
                            <Text style={[styles.stageDesc, { color: textMuted }]}>
                              {stageItem.desc}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  <Text style={[styles.modalSectionLabel, { color: accentColor }]}>
                    Dispatch & Action Log
                  </Text>
                  <View style={styles.updatesList}>
                    {selectedReport.departmentUpdates.map((u) => (
                      <View
                        key={u.id}
                        style={[
                          styles.updateCard,
                          { backgroundColor: insetSurface, borderColor: cardBorder },
                        ]}
                      >
                        <View style={styles.updateCardTop}>
                          <Text style={[styles.updateDept, { color: accentColor }]}>
                            {u.department}
                          </Text>
                          <Text style={[styles.updateTime, { color: textMuted }]}>
                            {u.timestamp}
                          </Text>
                        </View>
                        <Text style={[styles.updateMessage, { color: textSecondary }]}>
                          {u.message}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {(selectedReport.currentStatus === 'Resolved' ||
                    selectedReport.currentStatus === 'Closed') && (
                    <View style={styles.ratingSection}>
                      <TouchableOpacity
                        style={styles.ratingOpenBtn}
                        onPress={() => setIsRatingModalOpen(true)}
                        activeOpacity={0.85}
                      >
                        <Star size={16} color="#F59E0B" fill="#F59E0B" />
                        <Text style={styles.ratingOpenBtnText}>
                          {selectedReport.ratingFeedback
                            ? `Rating: ${selectedReport.ratingFeedback.stars} Stars (Tap to Update)`
                            : 'Rate City Resolution & Give Feedback'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          )}
        </Modal>

        {/* MODAL: RESOLUTION RATING */}
        <Modal
          visible={isRatingModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsRatingModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.ratingModalContent, cardTheme]}>
              <Text style={[styles.ratingModalTitle, { color: textPrimary }]}>
                Resolution Satisfaction
              </Text>
              <Text style={[styles.ratingModalDesc, { color: textMuted }]}>
                How satisfied are you with the Civentral City team&apos;s resolution of this concern?
              </Text>

              <View style={styles.starRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setRatingStars(star)}
                    style={styles.starBtn}
                  >
                    <Star
                      size={28}
                      color={star <= ratingStars ? '#F59E0B' : '#CBD5E1'}
                      fill={star <= ratingStars ? '#F59E0B' : 'transparent'}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.textInputArea, { minHeight: 80, marginVertical: 12 }, inputTheme]}
                placeholder="Optional comments or suggestions on the resolution quality..."
                placeholderTextColor="#94A3B8"
                multiline
                value={feedbackComment}
                onChangeText={setFeedbackComment}
              />

              <View style={styles.ratingModalActions}>
                <TouchableOpacity
                  style={styles.ratingCancelBtn}
                  onPress={() => setIsRatingModalOpen(false)}
                >
                  <Text style={[styles.ratingCancelBtnText, { color: textMuted }]}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.ratingSubmitBtn,
                    { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                  ]}
                  onPress={handleSubmitResolutionRating}
                  disabled={isSubmittingRating}
                >
                  {isSubmittingRating ? (
                    <ActivityIndicator color={palette.accentText} />
                  ) : (
                    <Text style={[styles.ratingSubmitBtnText, { color: palette.accentText }]}>
                      Submit Rating
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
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
    marginBottom: 14,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 13,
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
  headerBannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitle: {
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  serviceExplanation: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  inputSublabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  textInputArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
    textAlignVertical: 'top',
    minHeight: 90,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 14,
  },
  uploadButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  photosList: {
    marginTop: 10,
    gap: 6,
  },
  photoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  photoName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
  },
  anonymousRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anonymousText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  rowInputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 10,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  postSubmitContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  successIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  postSubmitTitle: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
    textAlign: 'center',
  },
  postSubmitSub: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  refCard: {
    width: '100%',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  refTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  refCardLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  refCardNumber: {
    fontSize: 18,
    fontWeight: '900',
  },
  refDivider: {
    height: 1,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  aiCard: {
    width: '100%',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  aiScoreText: {
    fontSize: 11,
    fontWeight: '700',
  },
  aiGrid: {
    gap: 8,
  },
  aiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  aiLabel: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  aiValue: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  actionButtonsCol: {
    width: '100%',
    gap: 10,
    marginTop: 10,
  },
  viewInReportsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  viewInReportsBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  anotherBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 13,
  },
  anotherBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  myReportsSection: {
    width: '100%',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyStateCard: {
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptyStateDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 18,
  },
  fileConcernBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  fileConcernBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  reportsListContainer: {
    gap: 14,
  },
  reportCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  reportCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  refBadgeBlock: {
    gap: 2,
  },
  reportRefText: {
    fontSize: 13,
    fontWeight: '800',
  },
  reportDateText: {
    fontSize: 10,
    fontWeight: '600',
  },
  reportTitleText: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  categoryPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  reportDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  deptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  deptText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  miniTimelineContainer: {
    paddingVertical: 6,
    marginBottom: 10,
  },
  miniTimelineTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  miniTimelineStep: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  miniTimelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CBD5E1',
  },
  miniTimelineDotDone: {
    backgroundColor: '#10B981',
  },
  miniTimelineLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 2,
  },
  miniTimelineLineDone: {
    backgroundColor: '#10B981',
  },
  miniTimelineLabels: {
    marginTop: 2,
  },
  miniTimelineCurrentLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  reportCardFooter: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 4,
    alignItems: 'flex-end',
  },
  viewDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: 20,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalRefText: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  modalTitleText: {
    fontSize: 17,
    fontWeight: '900',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  modalScroll: {
    marginBottom: 20,
  },
  modalStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  modalSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 6,
  },
  modalBodyText: {
    fontSize: 13,
    lineHeight: 20,
  },
  locationBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 4,
  },
  locationStreet: {
    fontSize: 13,
    fontWeight: '700',
  },
  locationGps: {
    fontSize: 11,
    marginTop: 2,
  },
  aiBreakdownCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 4,
  },
  aiBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  aiBreakdownItem: {
    fontSize: 12,
  },
  timelineList: {
    paddingLeft: 4,
    marginTop: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 48,
  },
  timelineMarkerCol: {
    alignItems: 'center',
    width: 22,
    marginRight: 10,
  },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  timelineDotDone: {
    backgroundColor: '#10B981',
  },
  currentInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  timelineTrack: {
    width: 2,
    flex: 1,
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
  stageTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  stageDesc: {
    fontSize: 11,
  },
  updatesList: {
    gap: 8,
    marginTop: 6,
  },
  updateCard: {
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
  },
  updateCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  updateDept: {
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
  },
  updateTime: {
    fontSize: 10,
  },
  updateMessage: {
    fontSize: 12,
    lineHeight: 17,
  },
  ratingSection: {
    marginTop: 18,
    marginBottom: 10,
  },
  ratingOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingVertical: 12,
    borderRadius: 12,
  },
  ratingOpenBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B45309',
  },
  ratingModalContent: {
    margin: 20,
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 500,
    alignSelf: 'center',
    borderWidth: 1,
  },
  ratingModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  ratingModalDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  starRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 14,
  },
  starBtn: {
    padding: 4,
  },
  ratingModalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  ratingCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  ratingCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  ratingSubmitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  ratingSubmitBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
