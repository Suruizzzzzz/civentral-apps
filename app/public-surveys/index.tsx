import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  Hash,
  Lock,
  MessageSquare,
  Send,
  Star,
  Users,
  X,
} from 'lucide-react-native';
import { Badge } from '@/src/components/ui/Badge';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import {
  ConsultationItem,
  SurveyItem,
  SurveyQuestion,
  SurveyService,
} from '@/src/services/survey-service';

export type { ConsultationItem, SurveyItem, SurveyQuestion };

export interface AnsweredRecord {
  survey: SurveyItem;
  answers: Record<string, any>;
  dateSubmitted: string;
}

const ANSWERED_SURVEYS_STORAGE_KEY = 'civentral_answered_surveys';

export const SURVEYS_DATA: SurveyItem[] = [];
export const CONSULTATIONS_DATA: ConsultationItem[] = [];

export const LIKERT_OPTIONS = [
  'Strongly Disagree',
  'Disagree',
  'Neutral / Undecided',
  'Agree',
  'Strongly Agree',
];

function formatNowManila(): string {
  const now = new Date();
  return (
    now.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) +
    ' • ' +
    now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

export default function PublicSurveysScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const [activeTab, setActiveTab] = useState<'surveys' | 'consultations' | 'answered'>('surveys');
  const [answeredSurveys, setAnsweredSurveys] = useState<Record<string, AnsweredRecord>>({});
  const [viewingSubmission, setViewingSubmission] = useState<AnsweredRecord | null>(null);

  // Active Survey Questionnaire State
  const [activeSurvey, setActiveSurvey] = useState<SurveyItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isSubmittingSurvey, setIsSubmittingSurvey] = useState(false);

  // Survey Submission Confirmation State
  const [surveySubmittedData, setSurveySubmittedData] = useState<{
    surveyTitle: string;
    dateSubmitted: string;
    isPublicResults: boolean;
  } | null>(null);

  const [isResultsModalVisible, setIsResultsModalVisible] = useState(false);

  // Active Consultation Modal State
  const [activeConsultation, setActiveConsultation] = useState<ConsultationItem | null>(null);
  const [consultationStance, setConsultationStance] = useState<
    'In Favor' | 'Neutral' | 'Against' | 'Suggested Amendments'
  >('In Favor');
  const [consultationComment, setConsultationComment] = useState('');
  const [isSubmittingConsultation, setIsSubmittingConsultation] = useState(false);
  const [consultationSuccessMsg, setConsultationSuccessMsg] = useState<string | null>(null);

  const [surveysList, setSurveysList] = useState<SurveyItem[]>([]);
  const [consultationsList, setConsultationsList] = useState<ConsultationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Load previously answered surveys from AsyncStorage
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(ANSWERED_SURVEYS_STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setAnsweredSurveys(parsed);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const activeSurveysList = surveysList.filter(
    (s) => !answeredSurveys[String(s.id)] && (!s.surveyCode || !answeredSurveys[String(s.surveyCode)])
  );

  const answeredList = useMemo(() => {
    const seen = new Set<string>();
    const list: AnsweredRecord[] = [];
    for (const record of Object.values(answeredSurveys)) {
      const key = String(record?.survey?.id || record?.survey?.surveyCode || record?.survey?.title || '');
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push(record);
      }
    }
    return list;
  }, [answeredSurveys]);

  const fetchBackendData = useCallback(async () => {
    try {
      const [surveys, consultations] = await Promise.all([
        SurveyService.getSurveys(),
        SurveyService.getConsultations(),
      ]);
      if (Array.isArray(surveys)) {
        setSurveysList(surveys);
      }
      if (Array.isArray(consultations)) {
        setConsultationsList(consultations);
      }
    } catch (err) {
      console.warn('[PublicSurveysScreen] Failed to fetch surveys & consultations:', err);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([SurveyService.getSurveys(), SurveyService.getConsultations()])
      .then(([surveys, consultations]) => {
        if (!mounted) return;
        if (Array.isArray(surveys)) {
          setSurveysList(surveys);
        }
        if (Array.isArray(consultations)) {
          setConsultationsList(consultations);
        }
      })
      .catch((err) => {
        console.warn('[PublicSurveysScreen] Failed to fetch surveys & consultations:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBackendData().finally(() => setRefreshing(false));
  }, [fetchBackendData]);

  const handleBack = () => {
    if (activeSurvey) {
      setActiveSurvey(null);
      setSurveySubmittedData(null);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings' as any);
    }
  };

  const handleStartSurvey = (survey: SurveyItem) => {
    setActiveSurvey(survey);
    setAnswers({});
    setSurveySubmittedData(null);
  };

  const handleAnswerChange = (qId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const handleToggleMultiSelection = (qId: string, opt: string) => {
    const currentList: string[] = answers[qId] || [];
    if (currentList.includes(opt)) {
      setAnswers((prev) => ({ ...prev, [qId]: currentList.filter((i) => i !== opt) }));
    } else {
      setAnswers((prev) => ({ ...prev, [qId]: [...currentList, opt] }));
    }
  };

  const handleSubmitSurveyAnswers = async () => {
    if (!activeSurvey) return;

    setIsSubmittingSurvey(true);
    let submitResult: { success: boolean; message?: string } = { success: false };

    try {
      let overallRating: number | null = null;
      let commentary: string | null = null;
      for (const q of activeSurvey.questions) {
        if (q.type === 'rating_scale' && answers[q.id]) {
          overallRating = Number(answers[q.id]);
        }
        if (q.type === 'long_answer' && answers[q.id]) {
          commentary = String(answers[q.id]);
        }
      }

      const session = AuthService.getCurrentUser();
      const u = ((session as any)?.user || session) as any;
      const citizenName = u?.first_name
        ? `${u.first_name} ${u.last_name || ''}`.trim()
        : u?.username || session.email || 'Verified Citizen';
      const barangay = u?.barangay || 'Barangay Central';

      submitResult = await SurveyService.submitSurveyResponse({
        survey_id: activeSurvey.id,
        citizen_id: session.citizen_user_id || undefined,
        citizen_name: citizenName,
        barangay,
        overall_rating: overallRating,
        commentary,
        answers,
      });

      if (!submitResult.success) {
        console.warn('[PublicSurveysScreen] Survey submit notice:', submitResult.message);
      }
    } catch (e) {
      console.warn('[PublicSurveysScreen] Survey submit error:', e);
    } finally {
      setIsSubmittingSurvey(false);
    }

    if (!submitResult.success) {
      Alert.alert(
        'Submission Notice',
        submitResult.message || 'Unable to submit survey response right now. Please try again.'
      );
      return;
    }

    const dateStr = formatNowManila();
    const newRecord: AnsweredRecord = {
      survey: activeSurvey,
      answers: { ...answers },
      dateSubmitted: dateStr,
    };

    setAnsweredSurveys((prev) => {
      const updated = {
        ...prev,
        [String(activeSurvey.id)]: newRecord,
        ...(activeSurvey.surveyCode ? { [String(activeSurvey.surveyCode)]: newRecord } : {}),
      };
      void AsyncStorage.setItem(ANSWERED_SURVEYS_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });

    setSurveySubmittedData({
      surveyTitle: activeSurvey.title,
      dateSubmitted: dateStr,
      isPublicResults: activeSurvey.isPublicResults,
    });

    void fetchBackendData();
  };

  const handleSubmitConsultationOpinion = async () => {
    if (!consultationComment.trim()) {
      Alert.alert('Required Field', 'Please write your comment or suggestion for the consultation.');
      return;
    }
    if (!activeConsultation) return;

    setIsSubmittingConsultation(true);
    let submitResult: { success: boolean; message?: string } = { success: false };

    try {
      const session = AuthService.getCurrentUser();
      const u = ((session as any)?.user || session) as any;
      const citizenName = u?.first_name
        ? `${u.first_name} ${u.last_name || ''}`.trim()
        : u?.username || session.email || 'Verified Citizen';
      const barangay = u?.barangay || 'Barangay Central';

      submitResult = await SurveyService.submitConsultationFeedback({
        consultation_id: activeConsultation.id,
        citizen_id: session.citizen_user_id || undefined,
        citizen_name: citizenName,
        barangay,
        stance: consultationStance,
        commentary: consultationComment.trim(),
      });
    } catch (e) {
      console.warn('[PublicSurveysScreen] Consultation submit error:', e);
    } finally {
      setIsSubmittingConsultation(false);
    }

    if (!submitResult.success) {
      Alert.alert(
        'Submission Error',
        submitResult.message || 'Unable to submit consultation feedback right now. Please try again.'
      );
      return;
    }

    setConsultationsList((prev) =>
      prev.map((c) =>
        c.id === activeConsultation.id
          ? { ...c, participantsCount: (c.participantsCount || 0) + 1 }
          : c
      )
    );
    setConsultationSuccessMsg(
      'Your position and suggestions have been formally recorded and forwarded to the Civentral City Legislative Committee.'
    );
    void fetchBackendData();
  };

  const handleCloseConsultationModal = () => {
    setActiveConsultation(null);
    setConsultationComment('');
    setConsultationSuccessMsg(null);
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

  const cardTheme = { backgroundColor: cardSurface, borderColor: cardBorder };
  const inputTheme = isDarkMode
    ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
    : {};
  const primaryFill = isNeutralDark ? palette.accentFill : '#1E3A8A';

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
          <Text style={[styles.backText, { color: accentColor }]}>
            {activeSurvey ? 'Back to Surveys List' : 'Back to Settings'}
          </Text>
        </TouchableOpacity>

        {/* MAIN HUB */}
        {!activeSurvey ? (
          <>
            <View style={[styles.headerBannerCard, cardTheme]}>
              <View style={styles.bannerTopRow}>
                <View style={[styles.iconCircle, { backgroundColor: accentTint }]}>
                  <MessageSquare size={22} color={accentColor} />
                </View>
                <Badge label="CIVIC ENGAGEMENT" variant="info" />
              </View>
              <Text style={[styles.serviceTitle, { color: textPrimary }]}>
                Public Surveys &amp; Consultations
              </Text>
              <Text style={[styles.serviceExplanation, { color: textMuted }]}>
                Make your voice heard. Participate in official policy surveys, urban planning consultations, and community initiatives in Civentral City.
              </Text>
            </View>

            {/* TAB SELECTOR */}
            <View
              style={[
                styles.tabContainer,
                isDarkMode && { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'surveys' && { backgroundColor: primaryFill }]}
                onPress={() => setActiveTab('surveys')}
                activeOpacity={0.8}
              >
                <ClipboardList
                  size={14}
                  color={activeTab === 'surveys' ? palette.accentText : textMuted}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    { color: activeTab === 'surveys' ? palette.accentText : textMuted },
                  ]}
                  numberOfLines={1}
                >
                  Surveys ({activeSurveysList.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'consultations' && { backgroundColor: primaryFill }]}
                onPress={() => setActiveTab('consultations')}
                activeOpacity={0.8}
              >
                <MessageSquare
                  size={14}
                  color={activeTab === 'consultations' ? palette.accentText : textMuted}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    { color: activeTab === 'consultations' ? palette.accentText : textMuted },
                  ]}
                  numberOfLines={1}
                >
                  Consultations ({consultationsList.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'answered' && { backgroundColor: primaryFill }]}
                onPress={() => setActiveTab('answered')}
                activeOpacity={0.8}
              >
                <BadgeCheck
                  size={14}
                  color={activeTab === 'answered' ? palette.accentText : textMuted}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    { color: activeTab === 'answered' ? palette.accentText : textMuted },
                  ]}
                  numberOfLines={1}
                >
                  Answered ({answeredList.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* TAB 1: ACTIVE SURVEYS */}
            {activeTab === 'surveys' && (
              <View style={styles.listContainer}>
                {activeSurveysList.length === 0 ? (
                  <View style={[styles.emptyCard, cardTheme]}>
                    <View
                      style={[
                        styles.emptyIconCircle,
                        { backgroundColor: answeredList.length > 0 ? 'rgba(16, 185, 129, 0.14)' : accentTint },
                      ]}
                    >
                      {answeredList.length > 0 ? (
                        <CheckCircle2 size={28} color="#10B981" />
                      ) : (
                        <ClipboardList size={28} color={accentColor} />
                      )}
                    </View>
                    <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                      {answeredList.length > 0 ? 'All Surveys Completed!' : 'No Active Surveys'}
                    </Text>
                    <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                      {answeredList.length > 0
                        ? 'You have already answered all currently open community surveys. You can view your submissions in the Answered tab.'
                        : 'There are currently no open public surveys. Pull down to refresh or check back later for new community consultation forms.'}
                    </Text>
                    {answeredList.length > 0 && (
                      <TouchableOpacity
                        style={[styles.startSurveyBtn, { marginTop: 16, backgroundColor: primaryFill }]}
                        onPress={() => setActiveTab('answered')}
                        activeOpacity={0.88}
                      >
                        <Text style={[styles.startSurveyBtnText, { color: palette.accentText }]}>
                          View Answered Surveys ({answeredList.length})
                        </Text>
                        <ChevronRight size={14} color={palette.accentText} />
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  activeSurveysList.map((survey) => (
                    <View key={survey.id} style={[styles.surveyCard, cardTheme]}>
                      <View style={styles.surveyCardTop}>
                        <Badge label={survey.category} variant="info" />
                        <Badge
                          label={survey.status.toUpperCase()}
                          variant={survey.status === 'Closing Soon' ? 'warning' : 'success'}
                        />
                      </View>

                      <Text style={[styles.surveyCardTitle, { color: textPrimary }]}>{survey.title}</Text>
                      <Text style={[styles.surveyCardDesc, { color: textSecondary }]}>
                        {survey.shortDescription}
                      </Text>

                      <View style={[styles.metaRow, { borderTopColor: dividerColor }]}>
                        <View style={styles.metaItem}>
                          <Clock size={13} color={accentColor} />
                          <Text style={[styles.metaText, { color: textMuted }]}>
                            Est. {survey.estimatedTime}
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Calendar size={13} color="#D97706" />
                          <Text style={[styles.metaText, { color: textMuted }]}>
                            Closes: {survey.closingDate}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={[styles.startSurveyBtn, { backgroundColor: primaryFill }]}
                        onPress={() => handleStartSurvey(survey)}
                        activeOpacity={0.88}
                      >
                        <Text style={[styles.startSurveyBtnText, { color: palette.accentText }]}>
                          Answer Survey
                        </Text>
                        <ChevronRight size={14} color={palette.accentText} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* TAB 2: PUBLIC CONSULTATIONS */}
            {activeTab === 'consultations' && (
              <View style={styles.listContainer}>
                {consultationsList.length === 0 ? (
                  <View style={[styles.emptyCard, cardTheme]}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: accentTint }]}>
                      <MessageSquare size={28} color={accentColor} />
                    </View>
                    <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                      No Active Consultations
                    </Text>
                    <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                      There are currently no open civic consultations. Pull down to refresh or check back later for public hearings and ordinances.
                    </Text>
                  </View>
                ) : (
                  consultationsList.map((cons) => (
                    <View
                      key={cons.id}
                      style={[
                        styles.surveyCard,
                        cardTheme,
                        { borderLeftWidth: 4, borderLeftColor: accentColor },
                      ]}
                    >
                      <View style={styles.surveyCardTop}>
                        <Badge label={cons.category || 'CIVIC CONSULTATION'} variant="info" />
                        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                              backgroundColor: accentTint,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 6,
                            }}
                          >
                            <Users size={12} color={accentColor} />
                            <Text style={{ fontSize: 11, fontWeight: '700', color: accentColor }}>
                              {cons.participantsCount || 0} Citizens
                            </Text>
                          </View>
                          <Badge label={(cons.status || 'OPEN').toUpperCase()} variant="success" />
                        </View>
                      </View>

                      <Text style={[styles.surveyCardTitle, { color: textPrimary }]}>{cons.title}</Text>

                      {cons.backgroundInfo ? (
                        <Text style={[styles.surveyCardDesc, { color: textSecondary }]}>
                          {cons.backgroundInfo}
                        </Text>
                      ) : null}

                      {cons.objective ? (
                        <View
                          style={{
                            backgroundColor: insetSurface,
                            padding: 10,
                            borderRadius: 8,
                            marginBottom: 12,
                            borderWidth: 1,
                            borderColor: cardBorder,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '700',
                              color: accentColor,
                              marginBottom: 2,
                            }}
                          >
                            CONSULTATION OBJECTIVE
                          </Text>
                          <Text style={{ fontSize: 12, color: textSecondary, lineHeight: 16 }}>
                            {cons.objective}
                          </Text>
                        </View>
                      ) : null}

                      <View style={[styles.metaRow, { borderTopColor: dividerColor }]}>
                        <View style={styles.metaItem}>
                          <Calendar size={13} color="#D97706" />
                          <Text style={[styles.metaText, { color: textMuted }]}>
                            Closes: {cons.closingDate}
                          </Text>
                        </View>
                        {cons.consultationCode ? (
                          <View style={styles.metaItem}>
                            <Hash size={13} color={textMuted} />
                            <Text style={[styles.metaText, { color: textMuted }]}>
                              Ref: {cons.consultationCode}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <TouchableOpacity
                        style={[styles.startSurveyBtn, { backgroundColor: primaryFill }]}
                        onPress={() => {
                          setActiveConsultation(cons);
                          setConsultationStance('In Favor');
                          setConsultationComment('');
                          setConsultationSuccessMsg(null);
                        }}
                        activeOpacity={0.88}
                      >
                        <MessageSquare size={15} color={palette.accentText} />
                        <Text style={[styles.startSurveyBtnText, { color: palette.accentText }]}>
                          Express Opinion / Join Hearing
                        </Text>
                        <ChevronRight size={14} color={palette.accentText} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* TAB 3: ANSWERED SURVEYS */}
            {activeTab === 'answered' && (
              <View style={styles.listContainer}>
                {answeredList.length === 0 ? (
                  <View style={[styles.emptyCard, cardTheme]}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: accentTint }]}>
                      <BadgeCheck size={28} color={accentColor} />
                    </View>
                    <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                      No Answered Surveys Yet
                    </Text>
                    <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                      When you answer surveys from the Active Surveys tab, they will appear here along with your submitted responses.
                    </Text>
                  </View>
                ) : (
                  answeredList.map((item, idx) => (
                    <View key={item.survey.id || `answered-${idx}`} style={[styles.surveyCard, cardTheme]}>
                      <View style={styles.surveyCardTop}>
                        <Badge label={item.survey.category || 'CIVIC SURVEY'} variant="info" />
                        <Badge label="ANSWERED ✓" variant="success" />
                      </View>

                      <Text style={[styles.surveyCardTitle, { color: textPrimary }]}>
                        {item.survey.title}
                      </Text>
                      <Text style={[styles.surveyCardDesc, { color: textSecondary }]} numberOfLines={2}>
                        {item.survey.shortDescription ||
                          'Your official survey feedback was submitted to Civentral City.'}
                      </Text>

                      <View style={[styles.metaRow, { borderTopColor: dividerColor }]}>
                        <View style={styles.metaItem}>
                          <CheckCircle2 size={13} color="#10B981" />
                          <Text style={[styles.metaText, { color: '#10B981', fontWeight: '700' }]}>
                            Submitted: {item.dateSubmitted}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                        <View
                          style={[
                            styles.answeredBadgeBtn,
                            { backgroundColor: insetSurface, borderColor: cardBorder },
                          ]}
                        >
                          <Lock size={13} color={textMuted} />
                          <Text style={[styles.answeredBadgeText, { color: textMuted }]}>
                            Already Answered
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={[styles.viewSubmissionBtn, { backgroundColor: primaryFill }]}
                          onPress={() => setViewingSubmission(item)}
                          activeOpacity={0.85}
                        >
                          <FileText size={14} color={palette.accentText} />
                          <Text style={[styles.viewSubmissionBtnText, { color: palette.accentText }]}>
                            View Answers
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          </>
        ) : !surveySubmittedData ? (
          /* ACTIVE SURVEY QUESTIONNAIRE */
          <View style={[styles.questionnaireCard, cardTheme]}>
            <View style={styles.surveyHeader}>
              <Badge label={activeSurvey.category} variant="info" />
              <Text style={[styles.questionnaireTitle, { color: textPrimary }]}>
                {activeSurvey.title}
              </Text>
              <Text style={[styles.questionnaireSub, { color: textMuted }]}>
                Please answer all questions below thoughtfully to guide city planning.
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: dividerColor }]} />

            {activeSurvey.questions.map((q, idx) => {
              const currentVal = answers[q.id];

              return (
                <View key={q.id} style={styles.questionBlock}>
                  <Text style={[styles.questionTitle, { color: textPrimary }]}>
                    {idx + 1}. {q.title}
                  </Text>

                  {q.type === 'multiple_choice' && q.options && (
                    <View style={styles.optionsList}>
                      {q.options.map((opt) => {
                        const isChosen = currentVal === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            style={[
                              styles.optionChoice,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                              isChosen && {
                                backgroundColor: accentTint,
                                borderColor: accentColor,
                              },
                            ]}
                            onPress={() => handleAnswerChange(q.id, opt)}
                            activeOpacity={0.8}
                          >
                            <View
                              style={[
                                styles.radioCircle,
                                { borderColor: isChosen ? accentColor : '#94A3B8' },
                              ]}
                            >
                              {isChosen && (
                                <View style={[styles.radioInner, { backgroundColor: accentColor }]} />
                              )}
                            </View>
                            <Text
                              style={[
                                styles.optionText,
                                { color: isChosen ? accentColor : textPrimary },
                                isChosen && { fontWeight: '700' },
                              ]}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {q.type === 'multiple_selection' && q.options && (
                    <View style={styles.optionsList}>
                      {q.options.map((opt) => {
                        const isSelected = (currentVal || []).includes(opt);
                        return (
                          <TouchableOpacity
                            key={opt}
                            style={[
                              styles.optionChoice,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                              isSelected && {
                                backgroundColor: accentTint,
                                borderColor: accentColor,
                              },
                            ]}
                            onPress={() => handleToggleMultiSelection(q.id, opt)}
                            activeOpacity={0.8}
                          >
                            <View
                              style={[
                                styles.checkboxSquare,
                                { borderColor: isSelected ? primaryFill : '#94A3B8' },
                                isSelected && { backgroundColor: primaryFill },
                              ]}
                            >
                              {isSelected && <Check size={11} color={palette.accentText} />}
                            </View>
                            <Text
                              style={[
                                styles.optionText,
                                { color: isSelected ? accentColor : textPrimary },
                                isSelected && { fontWeight: '700' },
                              ]}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {q.type === 'yes_no' && (
                    <View style={styles.yesNoRow}>
                      {['Yes', 'No'].map((choice) => {
                        const isChosen = currentVal === choice;
                        return (
                          <TouchableOpacity
                            key={choice}
                            style={[
                              styles.yesNoButton,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                              isChosen && { backgroundColor: primaryFill, borderColor: primaryFill },
                            ]}
                            onPress={() => handleAnswerChange(q.id, choice)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.yesNoText,
                                { color: isChosen ? palette.accentText : textSecondary },
                              ]}
                            >
                              {choice}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {q.type === 'rating_scale' && (
                    <View style={styles.ratingRow}>
                      {[1, 2, 3, 4, 5].map((star) => {
                        const isFilled = (currentVal || 0) >= star;
                        return (
                          <TouchableOpacity
                            key={star}
                            style={styles.starTouch}
                            onPress={() => handleAnswerChange(q.id, star)}
                            activeOpacity={0.7}
                          >
                            <Star
                              size={30}
                              color={isFilled ? '#F59E0B' : isDarkMode ? palette.border : '#CBD5E1'}
                              fill={isFilled ? '#F59E0B' : 'transparent'}
                            />
                            <Text style={[styles.starNum, { color: textMuted }]}>{star}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {q.type === 'likert_scale' && (
                    <View style={styles.likertList}>
                      {LIKERT_OPTIONS.map((level) => {
                        const isSelected = currentVal === level;
                        return (
                          <TouchableOpacity
                            key={level}
                            style={[
                              styles.likertItem,
                              { backgroundColor: insetSurface, borderColor: cardBorder },
                              isSelected && {
                                backgroundColor: accentTint,
                                borderColor: accentColor,
                              },
                            ]}
                            onPress={() => handleAnswerChange(q.id, level)}
                            activeOpacity={0.8}
                          >
                            <View
                              style={[
                                styles.radioCircle,
                                { borderColor: isSelected ? accentColor : '#94A3B8' },
                              ]}
                            >
                              {isSelected && (
                                <View style={[styles.radioInner, { backgroundColor: accentColor }]} />
                              )}
                            </View>
                            <Text
                              style={[
                                styles.likertText,
                                { color: isSelected ? accentColor : textPrimary },
                                isSelected && { fontWeight: '800' },
                              ]}
                            >
                              {level}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {q.type === 'short_answer' && (
                    <TextInput
                      style={[styles.shortInput, inputTheme]}
                      placeholder="Type your brief answer here..."
                      placeholderTextColor="#94A3B8"
                      value={currentVal || ''}
                      onChangeText={(txt) => handleAnswerChange(q.id, txt)}
                    />
                  )}

                  {q.type === 'long_answer' && (
                    <TextInput
                      style={[styles.longInput, inputTheme]}
                      placeholder="Write your suggestions and thoughts in detail..."
                      placeholderTextColor="#94A3B8"
                      multiline
                      numberOfLines={4}
                      value={currentVal || ''}
                      onChangeText={(txt) => handleAnswerChange(q.id, txt)}
                    />
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: primaryFill },
                isSubmittingSurvey && { opacity: 0.7 },
              ]}
              onPress={handleSubmitSurveyAnswers}
              disabled={isSubmittingSurvey}
              activeOpacity={0.88}
            >
              {isSubmittingSurvey ? (
                <ActivityIndicator color={palette.accentText} />
              ) : (
                <>
                  <Text style={[styles.submitButtonText, { color: palette.accentText }]}>
                    Submit Response
                  </Text>
                  <Send size={16} color={palette.accentText} />
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* POST-SUBMISSION CONFIRMATION */
          <View style={styles.postSubmitContainer}>
            <View style={styles.successIconCircle}>
              <BadgeCheck size={40} color="#10B981" />
            </View>

            <Text style={[styles.postSubmitTitle, { color: textPrimary }]}>
              Response Submitted!
            </Text>
            <Text style={[styles.postSubmitSub, { color: textMuted }]}>
              Thank you for sharing your feedback. Your responses directly guide city development decisions.
            </Text>

            <View style={[styles.refCard, cardTheme]}>
              <View style={styles.postMetaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Survey Title:</Text>
                <Text style={[styles.metaVal, { flex: 1, textAlign: 'right', color: textPrimary }]}>
                  {surveySubmittedData.surveyTitle}
                </Text>
              </View>

              <View style={[styles.refDivider, { backgroundColor: dividerColor }]} />

              <View style={styles.postMetaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Date Submitted:</Text>
                <Text style={[styles.metaVal, { color: accentColor }]}>
                  {surveySubmittedData.dateSubmitted}
                </Text>
              </View>

              <View style={styles.postMetaRow}>
                <Text style={[styles.metaLabel, { color: textMuted }]}>Participation Status:</Text>
                <Text style={[styles.metaVal, { color: '#10B981', fontWeight: '800' }]}>
                  Completed ✓
                </Text>
              </View>
            </View>

            {surveySubmittedData.isPublicResults && (
              <TouchableOpacity
                style={[
                  styles.viewResultsBtn,
                  { backgroundColor: accentTint, borderColor: accentTintBorder },
                ]}
                onPress={() => setIsResultsModalVisible(true)}
                activeOpacity={0.85}
              >
                <BarChart3 size={16} color={accentColor} />
                <Text style={[styles.viewResultsBtnText, { color: accentColor }]}>
                  View Public Survey Results &amp; Analytics
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: primaryFill }]}
              onPress={() => {
                setActiveSurvey(null);
                setSurveySubmittedData(null);
                setActiveTab('answered');
              }}
              activeOpacity={0.88}
            >
              <Text style={[styles.doneBtnText, { color: palette.accentText }]}>
                View in Answered Surveys
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* CONSULTATION OPINION MODAL */}
      {activeConsultation && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={false}
          onRequestClose={handleCloseConsultationModal}
        >
          <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]}>
            <View
              style={[
                styles.modalNav,
                { backgroundColor: palette.bg, borderBottomColor: cardBorder },
              ]}
            >
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: cardSurface }]}
                onPress={handleCloseConsultationModal}
              >
                <X size={18} color={textPrimary} />
              </TouchableOpacity>
              <Text style={[styles.modalNavTitle, { color: textPrimary }]}>
                Civic Consultation
              </Text>
              <View style={{ width: 38 }} />
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: Math.max(insets.bottom, 20) + 40 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              {!consultationSuccessMsg ? (
                <View style={[styles.consultationDetailCard, cardTheme]}>
                  <Badge label={activeConsultation.category} variant="info" />
                  <Text style={[styles.consultationTitle, { color: textPrimary }]}>
                    {activeConsultation.title}
                  </Text>

                  <View style={[styles.divider, { backgroundColor: dividerColor }]} />

                  <Text style={[styles.consSectionHeading, { color: accentColor }]}>
                    Background Information
                  </Text>
                  <Text style={[styles.consBodyText, { color: textSecondary }]}>
                    {activeConsultation.backgroundInfo}
                  </Text>

                  <Text style={[styles.consSectionHeading, { color: accentColor }]}>
                    Consultation Objectives
                  </Text>
                  <Text style={[styles.consBodyText, { color: textSecondary }]}>
                    {activeConsultation.objective}
                  </Text>

                  <View style={[styles.divider, { backgroundColor: dividerColor }]} />

                  <Text style={[styles.consSectionHeading, { color: textPrimary }]}>
                    Your Position / Opinion *
                  </Text>
                  <View style={styles.stanceGrid}>
                    {(['In Favor', 'Neutral', 'Against', 'Suggested Amendments'] as const).map((st) => {
                      const isChosen = consultationStance === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          style={[
                            styles.stanceBtn,
                            { backgroundColor: insetSurface, borderColor: cardBorder },
                            isChosen && { backgroundColor: primaryFill, borderColor: primaryFill },
                          ]}
                          onPress={() => setConsultationStance(st)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.stanceBtnText,
                              { color: isChosen ? palette.accentText : textSecondary },
                            ]}
                          >
                            {st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.consSectionHeading, { color: textPrimary }]}>
                    Comments, Recommendations &amp; Proposed Amendments *
                  </Text>
                  <TextInput
                    style={[styles.longInput, inputTheme]}
                    placeholder="Provide your specific input, neighborhood concerns, or policy recommendations..."
                    placeholderTextColor="#94A3B8"
                    multiline
                    numberOfLines={5}
                    value={consultationComment}
                    onChangeText={setConsultationComment}
                  />

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      { backgroundColor: primaryFill, marginTop: 14 },
                      isSubmittingConsultation && { opacity: 0.7 },
                    ]}
                    onPress={handleSubmitConsultationOpinion}
                    disabled={isSubmittingConsultation}
                    activeOpacity={0.88}
                  >
                    {isSubmittingConsultation ? (
                      <ActivityIndicator color={palette.accentText} />
                    ) : (
                      <>
                        <Text style={[styles.submitButtonText, { color: palette.accentText }]}>
                          Submit Consultation Response
                        </Text>
                        <Send size={16} color={palette.accentText} />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.postSubmitContainer}>
                  <View style={styles.successIconCircle}>
                    <BadgeCheck size={40} color="#10B981" />
                  </View>
                  <Text style={[styles.postSubmitTitle, { color: textPrimary }]}>
                    Consultation Recorded
                  </Text>
                  <Text style={[styles.postSubmitSub, { color: textMuted }]}>
                    {consultationSuccessMsg}
                  </Text>

                  <TouchableOpacity
                    style={[styles.doneBtn, { backgroundColor: primaryFill }]}
                    onPress={handleCloseConsultationModal}
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.doneBtnText, { color: palette.accentText }]}>
                      Close Consultation
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}

      {/* PUBLIC RESULTS MODAL */}
      <Modal
        visible={isResultsModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setIsResultsModalVisible(false)}
      >
        <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]}>
          <View
            style={[
              styles.modalNav,
              { backgroundColor: palette.bg, borderBottomColor: cardBorder },
            ]}
          >
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: cardSurface }]}
              onPress={() => setIsResultsModalVisible(false)}
            >
              <X size={18} color={textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.modalNavTitle, { color: textPrimary }]}>
              Public Results &amp; Analytics
            </Text>
            <View style={{ width: 38 }} />
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 20) + 40 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.resultsCard, cardTheme]}>
              <Badge label="LIVE AGGREGATED METRICS" variant="success" />
              <Text style={[styles.resultsTitle, { color: textPrimary }]}>
                Civentral City Urban Mobility &amp; Bike Lane Expansion 2026
              </Text>
              <Text style={[styles.resultsMeta, { color: textMuted }]}>
                Total Verified Citizen Responses: 3,412
              </Text>

              <View style={[styles.divider, { backgroundColor: dividerColor }]} />

              <View style={styles.metricBlock}>
                <Text style={[styles.metricLabel, { color: textPrimary }]}>
                  Support Relocating Tricycle Queues into Off-Street Bays:
                </Text>
                <View style={[styles.barContainer, { backgroundColor: insetSurface }]}>
                  <View style={[styles.barFill, { width: '84%', backgroundColor: '#10B981' }]} />
                </View>
                <Text style={[styles.metricPercent, { color: '#10B981' }]}>84% YES (2,866 Votes)</Text>
              </View>

              <View style={styles.metricBlock}>
                <Text style={[styles.metricLabel, { color: textPrimary }]}>
                  Top Priority Corridor: Central Avenue Civic Transit Loop:
                </Text>
                <View style={[styles.barContainer, { backgroundColor: insetSurface }]}>
                  <View style={[styles.barFill, { width: '68%', backgroundColor: accentColor }]} />
                </View>
                <Text style={[styles.metricPercent, { color: accentColor }]}>
                  68% Priority Ranking
                </Text>
              </View>

              <View style={styles.metricBlock}>
                <Text style={[styles.metricLabel, { color: textPrimary }]}>
                  Overall Pedestrian Safety Satisfaction:
                </Text>
                <View style={[styles.barContainer, { backgroundColor: insetSurface }]}>
                  <View style={[styles.barFill, { width: '72%', backgroundColor: '#F59E0B' }]} />
                </View>
                <Text style={[styles.metricPercent, { color: '#F59E0B' }]}>
                  3.8 / 5.0 Average Star Rating
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: primaryFill }]}
              onPress={() => setIsResultsModalVisible(false)}
              activeOpacity={0.88}
            >
              <Text style={[styles.doneBtnText, { color: palette.accentText }]}>Back to Survey</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* VIEW SUBMITTED ANSWERS MODAL */}
      {viewingSubmission && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setViewingSubmission(null)}
        >
          <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]}>
            <View
              style={[
                styles.modalNav,
                { backgroundColor: palette.bg, borderBottomColor: cardBorder },
              ]}
            >
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: cardSurface }]}
                onPress={() => setViewingSubmission(null)}
              >
                <X size={18} color={textPrimary} />
              </TouchableOpacity>
              <Text style={[styles.modalNavTitle, { color: textPrimary }]}>
                My Survey Submission
              </Text>
              <View style={{ width: 38 }} />
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: Math.max(insets.bottom, 20) + 40 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.questionnaireCard, cardTheme]}>
                <View style={styles.surveyHeader}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <Badge label={viewingSubmission.survey?.category || 'SURVEY'} variant="info" />
                    <Badge label="COMPLETED ✓" variant="success" />
                  </View>
                  <Text style={[styles.questionnaireTitle, { color: textPrimary }]}>
                    {viewingSubmission.survey?.title}
                  </Text>
                  <Text style={[styles.metaText, { marginTop: 6, color: '#10B981', fontWeight: '700' }]}>
                    Submitted on: {viewingSubmission.dateSubmitted}
                  </Text>
                </View>

                <View style={[styles.divider, { backgroundColor: dividerColor }]} />

                {viewingSubmission.survey?.questions?.map((q, idx) => {
                  const citizenAns = viewingSubmission.answers[q.id];
                  return (
                    <View key={q.id} style={styles.questionBlock}>
                      <Text style={[styles.questionTitle, { color: textPrimary }]}>
                        {idx + 1}. {q.title}
                      </Text>
                      <View
                        style={{
                          backgroundColor: insetSurface,
                          padding: 14,
                          borderRadius: 12,
                          borderLeftWidth: 4,
                          borderLeftColor: accentColor,
                          marginTop: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: accentColor,
                            marginBottom: 4,
                            letterSpacing: 0.5,
                          }}
                        >
                          YOUR SUBMITTED RESPONSE
                        </Text>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '600',
                            color: textPrimary,
                            lineHeight: 20,
                          }}
                        >
                          {Array.isArray(citizenAns)
                            ? citizenAns.join(', ') || 'None selected'
                            : citizenAns !== undefined &&
                              citizenAns !== null &&
                              String(citizenAns).trim() !== ''
                            ? q.type === 'rating_scale'
                              ? `${citizenAns} / 5 Stars ★`
                              : String(citizenAns)
                            : 'No response provided'}
                        </Text>
                      </View>
                    </View>
                  );
                })}

                <TouchableOpacity
                  style={[styles.doneBtn, { marginTop: 24, backgroundColor: primaryFill }]}
                  onPress={() => setViewingSubmission(null)}
                  activeOpacity={0.88}
                >
                  <Text style={[styles.doneBtnText, { color: palette.accentText }]}>
                    Close Answers View
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContainer: {
    gap: 14,
  },
  surveyCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  surveyCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  surveyCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    lineHeight: 22,
  },
  surveyCardDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  postMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  startSurveyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  startSurveyBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  questionnaireCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  surveyHeader: {
    marginBottom: 8,
  },
  questionnaireTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 4,
  },
  questionnaireSub: {
    fontSize: 12.5,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  questionBlock: {
    marginBottom: 20,
  },
  questionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    lineHeight: 20,
  },
  optionsList: {
    gap: 8,
  },
  optionChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 12,
    borderRadius: 10,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  checkboxSquare: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    fontSize: 13,
    flex: 1,
  },
  yesNoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  yesNoButton: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  yesNoText: {
    fontSize: 14,
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
  },
  starTouch: {
    alignItems: 'center',
    gap: 4,
  },
  starNum: {
    fontSize: 12,
    fontWeight: '700',
  },
  likertList: {
    gap: 6,
  },
  likertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 10,
    borderRadius: 8,
  },
  likertText: {
    fontSize: 12.5,
  },
  shortInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  longInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
    minHeight: 85,
    textAlignVertical: 'top',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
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
    marginBottom: 14,
  },
  metaLabel: {
    fontSize: 12,
  },
  metaVal: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  refDivider: {
    height: 1,
    marginVertical: 10,
  },
  viewResultsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
  },
  viewResultsBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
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
  modalNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalNavTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  consultationDetailCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
  },
  consultationTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
    lineHeight: 24,
  },
  consSectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 6,
    marginTop: 10,
  },
  consBodyText: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 6,
  },
  stanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  stanceBtn: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  stanceBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  resultsCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  resultsTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 4,
  },
  resultsMeta: {
    fontSize: 12,
  },
  metricBlock: {
    marginBottom: 14,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  barContainer: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 4,
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  metricPercent: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 290,
  },
  answeredBadgeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  answeredBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  viewSubmissionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  viewSubmissionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
