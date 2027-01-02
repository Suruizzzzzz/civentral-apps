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
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  Camera,
  ChevronLeft,
  Image as ImageIcon,
  Send,
  Star,
  Trash2,
} from 'lucide-react-native';
import { AnimatedSelectDropdown } from '@/src/components/ui/AnimatedSelectDropdown';
import { Badge } from '@/src/components/ui/Badge';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { ProfileService } from '@/src/services/profile-service';
import {
  FeedbackService,
  FeedbackSubmissionResult,
  MUNICIPAL_SERVICES,
  RATING_LABELS,
} from '@/src/services/feedback-service';

export { MUNICIPAL_SERVICES, RATING_LABELS };

export default function CommunityFeedbackScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  // Form State
  const [selectedService, setSelectedService] = useState<string>(MUNICIPAL_SERVICES[0]);
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState('');

  // Star Ratings (1-5)
  const [overallRating, setOverallRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [staffRating, setStaffRating] = useState(5);

  // Comments / Suggestions
  const [comments, setComments] = useState('');

  // Prefilled citizen context
  const [citizenName, setCitizenName] = useState('');
  const [citizenEmail, setCitizenEmail] = useState('');
  const [citizenBarangay, setCitizenBarangay] = useState('');

  // Optional Attachment
  const [attachment, setAttachment] = useState<{
    name: string;
    size: string;
    uri?: string;
    data?: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Post Submission Result State
  const [submittedData, setSubmittedData] = useState<FeedbackSubmissionResult | null>(null);

  useEffect(() => {
    let mounted = true;

    async function hydrateCitizenContext() {
      const session = AuthService.getCurrentUser();
      const sessionName =
        session.user?.fullName ||
        `${session.user?.first_name || ''} ${session.user?.last_name || ''}`.trim() ||
        session.email?.split('@')[0] ||
        '';

      if (mounted) {
        if (sessionName) setCitizenName(sessionName);
        if (session.email) setCitizenEmail(session.email);
        if (session.user?.barangay) setCitizenBarangay(session.user.barangay);
      }

      if (session.email || session.citizen_user_id) {
        try {
          const profileRes = await ProfileService.getProfile(
            session.email || undefined,
            session.citizen_user_id || undefined
          );
          if (mounted && profileRes.status === 'success' && profileRes.data) {
            const p = profileRes.data;
            if (p.fullName) setCitizenName(p.fullName);
            if (p.email) setCitizenEmail(p.email);
            if (p.barangay) setCitizenBarangay(p.barangay);
          }
        } catch (err) {
          console.warn('[CommunityFeedbackScreen] Profile hydration notice:', err);
        }
      }
    }

    void hydrateCitizenContext();
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 450);
  }, []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings' as any);
    }
  };

  const handlePickAttachment = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow media library access to upload attachments.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.6,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Data = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : undefined;
        setAttachment({
          name: asset.fileName || `feedback_proof_${Date.now()}.jpg`,
          size: `${Math.round((asset.fileSize || 1024 * 500) / 1024)} KB`,
          uri: asset.uri,
          data: base64Data,
        });
      }
    } catch (err) {
      console.warn('[CommunityFeedbackScreen] Picker error:', err);
    }
  };

  const handleSubmitFeedback = async () => {
    setIsSubmitting(true);

    try {
      const session = AuthService.getCurrentUser();
      const resolvedName =
        citizenName.trim() ||
        session.user?.fullName ||
        `${session.user?.first_name || ''} ${session.user?.last_name || ''}`.trim() ||
        session.email?.split('@')[0] ||
        'Anonymous Citizen';
      const resolvedEmail = citizenEmail.trim() || session.email || '';
      const resolvedBarangay =
        citizenBarangay.trim() || session.user?.barangay || 'Barangay Central';

      const result = await FeedbackService.submitCommunityFeedback({
        serviceName: selectedService,
        referenceNumber: referenceNumber.trim(),
        overallRating,
        qualityRating,
        staffRating,
        comments: comments.trim(),
        citizenName: resolvedName,
        citizenEmail: resolvedEmail,
        citizenBarangay: resolvedBarangay,
        attachment: attachment
          ? {
              name: attachment.name,
              size: attachment.size,
              data:
                attachment.data ||
                (attachment.uri?.startsWith('data:image') ? attachment.uri : undefined),
            }
          : null,
      });

      setSubmittedData(result);
    } catch (err: any) {
      console.warn('[CommunityFeedbackScreen] Feedback submit error:', err);
      Alert.alert(
        'Submission Error',
        err?.message || 'Unable to submit feedback. Please check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setComments('');
    setReferenceNumber('');
    setAttachment(null);
    setOverallRating(5);
    setQualityRating(5);
    setStaffRating(5);
    setSubmittedData(null);
  };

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

  const renderStarRating = (
    value: number,
    onChange: (val: number) => void,
    title: string,
    showLabel: boolean = true
  ) => (
    <View style={styles.starRatingBlock}>
      <Text style={[styles.starRatingLabel, { color: textPrimary }]}>{title}</Text>
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = value >= star;
          return (
            <TouchableOpacity
              key={star}
              onPress={() => onChange(star)}
              style={styles.starBtn}
              activeOpacity={0.7}
            >
              <Star
                size={32}
                color={isFilled ? '#F59E0B' : isDarkMode ? palette.border : '#CBD5E1'}
                fill={isFilled ? '#F59E0B' : 'transparent'}
              />
            </TouchableOpacity>
          );
        })}
      </View>
      {showLabel ? (
        <Text style={[styles.ratingWordText, { color: accentColor }]}>
          {value} Star{value > 1 ? 's' : ''} ({RATING_LABELS[value]})
        </Text>
      ) : null}
    </View>
  );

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
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
          <ChevronLeft size={16} color={accentColor} />
          <Text style={[styles.backText, { color: accentColor }]}>Back to Settings</Text>
        </TouchableOpacity>

        {!submittedData ? (
          <>
            <View style={[styles.headerBannerCard, cardTheme]}>
              <View style={styles.bannerTopRow}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7' },
                  ]}
                >
                  <Star size={22} color="#D97706" fill="#D97706" />
                </View>
                <Badge label="CITIZEN SATISFACTION" variant="warning" />
              </View>
              <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                Community Feedback
              </Text>
              <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                Help us improve public service delivery. Share your experience, rate municipal transactions, and provide suggestions for Civentral City offices.
              </Text>
            </View>

            <View style={[styles.formCard, cardTheme]}>
              {/* Service Being Reviewed */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textSecondary }]}>
                  Service Being Reviewed *
                </Text>
                <AnimatedSelectDropdown
                  options={MUNICIPAL_SERVICES}
                  value={selectedService}
                  isOpen={isServiceDropdownOpen}
                  onToggle={() => setIsServiceDropdownOpen((prev) => !prev)}
                  onSelect={(srv) => {
                    setSelectedService(srv);
                    setIsServiceDropdownOpen(false);
                  }}
                  maxHeight={248}
                  selectedRowBg={accentTint}
                  selectedAccentColor={accentColor}
                  triggerBorderRadius={10}
                  triggerFontSize={13.5}
                />
              </View>

              {/* Transaction / Reference Number */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textSecondary }]}>
                  Transaction / Reference Number (If Applicable)
                </Text>
                <TextInput
                  style={[styles.textInput, inputTheme]}
                  placeholder="e.g. CIV-DOC-2026-9214 or Official Receipt No."
                  placeholderTextColor="#94A3B8"
                  value={referenceNumber}
                  onChangeText={setReferenceNumber}
                />
              </View>

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              {renderStarRating(
                overallRating,
                setOverallRating,
                'How satisfied are you with this service?'
              )}

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              {renderStarRating(
                qualityRating,
                setQualityRating,
                'Service Quality & Processing Speed:'
              )}

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              {renderStarRating(
                staffRating,
                setStaffRating,
                'Staff Courtesy, Helpfulness & Professionalism:'
              )}

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              {/* Comments or Suggestions */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textSecondary }]}>
                  What can we improve? (Comments or suggestions)
                </Text>
                <TextInput
                  style={[styles.textInputArea, inputTheme]}
                  placeholder="Share what went well or what specific improvements you would like to see..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={4}
                  value={comments}
                  onChangeText={setComments}
                />
              </View>

              {/* Supporting Attachment */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: textSecondary }]}>
                  Supporting Attachment (Optional)
                </Text>

                {attachment ? (
                  <View
                    style={[
                      styles.docAttachedRow,
                      { backgroundColor: insetSurface, borderColor: cardBorder },
                    ]}
                  >
                    <ImageIcon size={18} color={accentColor} />
                    <Text style={[styles.docAttachedName, { color: textPrimary }]} numberOfLines={1}>
                      {attachment.name} ({attachment.size})
                    </Text>
                    <TouchableOpacity onPress={() => setAttachment(null)}>
                      <Trash2 size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.uploadTrigger,
                      { backgroundColor: accentTint, borderColor: accentTintBorder },
                    ]}
                    onPress={handlePickAttachment}
                    activeOpacity={0.8}
                  >
                    <Camera size={18} color={accentColor} />
                    <Text style={[styles.uploadTriggerText, { color: accentColor }]}>
                      Upload Photo / Receipt Proof (Optional)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Submit Feedback Button */}
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  { backgroundColor: primaryFill },
                  isSubmitting && { opacity: 0.7 },
                ]}
                onPress={handleSubmitFeedback}
                disabled={isSubmitting}
                activeOpacity={0.88}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={palette.accentText} />
                ) : (
                  <>
                    <Text style={[styles.submitButtonText, { color: palette.accentText }]}>
                      Submit Feedback
                    </Text>
                    <Send size={16} color={palette.accentText} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          /* POST SUBMISSION CONFIRMATION */
          <View style={styles.postSubmitContainer}>
            <View style={styles.successIconCircle}>
              <BadgeCheck size={40} color="#10B981" />
            </View>

            <Text style={[styles.postSubmitTitle, { color: textPrimary }]}>
              Feedback Submitted!
            </Text>
            <Text style={[styles.postSubmitSub, { color: textMuted }]}>
              Thank you for sharing your feedback. Your ratings help us enhance municipal services across Civentral City.
            </Text>

            <View style={[styles.refCard, cardTheme]}>
              <View style={styles.refTopRow}>
                <Text style={[styles.refCardLabel, { color: textMuted }]}>
                  Feedback Reference Number
                </Text>
                <Badge label="LOGGED" variant="success" />
              </View>
              <Text style={[styles.refCardNumber, { color: accentColor }]}>
                {submittedData.referenceNumber}
              </Text>

              <View style={[styles.refDivider, { backgroundColor: dividerColor }]} />

              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Reviewed Service:</Text>
                <Text
                  style={[styles.metaVal, { color: textPrimary, flex: 1, textAlign: 'right' }]}
                >
                  {submittedData.serviceName}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Submission Date:</Text>
                <Text style={[styles.metaVal, { color: textPrimary }]}>
                  {submittedData.submissionDate}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Overall Rating Given:</Text>
                <Text style={[styles.metaVal, { color: '#F59E0B', fontWeight: '800' }]}>
                  {submittedData.overallRating} / 5 Stars ★
                </Text>
              </View>
            </View>

            <View style={styles.actionButtonsCol}>
              <TouchableOpacity
                style={[
                  styles.anotherBtn,
                  isDarkMode && {
                    backgroundColor: palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border,
                  },
                ]}
                onPress={handleResetForm}
                activeOpacity={0.85}
              >
                <Text style={[styles.anotherBtnText, { color: textPrimary }]}>
                  Submit Another Feedback
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.doneBtn, { backgroundColor: primaryFill }]}
                onPress={handleBack}
                activeOpacity={0.88}
              >
                <Text style={[styles.doneBtnText, { color: palette.accentText }]}>
                  Back to Settings
                </Text>
              </TouchableOpacity>
            </View>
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
    fontSize: 13,
    lineHeight: 19,
  },
  formCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  textInputArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
    minHeight: 90,
    textAlignVertical: 'top',
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  starRatingBlock: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  starRatingLabel: {
    fontSize: 14.5,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 6,
  },
  starBtn: {
    padding: 4,
  },
  ratingWordText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  uploadTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  uploadTriggerText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  docAttachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  docAttachedName: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 12,
    gap: 8,
    marginTop: 10,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  postSubmitContainer: {
    alignItems: 'center',
    paddingTop: 12,
  },
  successIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  postSubmitTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  postSubmitSub: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  refCard: {
    width: '100%',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  refTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  refCardLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  refCardNumber: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  refDivider: {
    height: 1,
    marginVertical: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 12,
  },
  metaLabel: {
    fontSize: 12,
  },
  metaVal: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionButtonsCol: {
    width: '100%',
    gap: 10,
  },
  anotherBtn: {
    backgroundColor: '#F1F5F9',
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  anotherBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  doneBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
