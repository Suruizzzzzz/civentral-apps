import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { CitizenVerificationService, CitizenVerificationStatusType } from '@/src/services/citizenVerificationService';
import {
  fetchMatchingEducationLevels,
  fetchPublicMatchingQuestions,
  submitPreScreen,
  MatchingQuestion,
  PreScreenResponse,
} from './api/ScholarshipProgramApi';

/**
 * Parent -> Child Conditional Rules Map
 * Aligned with Civentral web portal (scholarship-matching-config.php / scholarship-matching-modals.js)
 */
export const PS_CONDITIONAL_RULES: Record<string, string[]> = {
  specialized_public_shs: ['school_outside_district'],
  sports_arts_qualification: ['achievement_area', 'major_award_recognition', 'recognized_program_membership'],
  leadership_qualification: ['leadership_award', 'leadership_position', 'leadership_organization', 'youth_community_involvement'],
  financial_sector_qualification: ['household_income', 'family_situation'],
  relevant_office_employment: ['employment_years', 'employment_position', 'salary_grade', 'relevant_work_experience'],
  eligible_training_enrollment: ['training_program', 'training_institution', 'training_course_type'],
};

export const CRITERIA_PREDEFINED_OPTIONS: Record<string, { option_value: string; option_label: string }[]> = {
  year_level: [
    { option_value: 'Grade 11', option_label: 'Grade 11 (SHS)' },
    { option_value: 'Grade 12', option_label: 'Grade 12 (SHS)' },
    { option_value: '1st Year', option_label: '1st Year College' },
    { option_value: '2nd Year', option_label: '2nd Year College' },
    { option_value: '3rd Year', option_label: '3rd Year College' },
    { option_value: '4th Year', option_label: '4th Year College' },
    { option_value: '5th Year', option_label: '5th Year College' },
  ],
  school_classification: [
    { option_value: 'Public', option_label: 'Public School / State University' },
    { option_value: 'Private', option_label: 'Private Institution' },
    { option_value: 'LGU / LUC', option_label: 'Local College / University' },
  ],
  household_income: [
    { option_value: 'Below 10,000', option_label: 'Below ₱10,000 / month' },
    { option_value: '10,000 - 20,000', option_label: '₱10,000 - ₱20,000 / month' },
    { option_value: '20,001 - 40,000', option_label: '₱20,001 - ₱40,000 / month' },
    { option_value: '40,001 - 60,000', option_label: '₱40,001 - ₱60,000 / month' },
    { option_value: 'Above 60,000', option_label: 'Above ₱60,000 / month' },
  ],
  family_situation: [
    { option_value: 'Both Parents Living Together', option_label: 'Both Parents Living Together' },
    { option_value: 'Solo Parent / Single Parent', option_label: 'Solo / Single Parent' },
    { option_value: 'Orphan / Deceased Parents', option_label: 'Orphan / Deceased Parents' },
    { option_value: 'OFW Dependent', option_label: 'OFW Dependent' },
    { option_value: 'Indigent / 4Ps Beneficiary', option_label: 'Indigent / 4Ps Beneficiary' },
  ],
  achievement_area: [
    { option_value: 'Academic Excellence', option_label: 'Academic Excellence' },
    { option_value: 'Athletics & Sports', option_label: 'Athletics & Sports' },
    { option_value: 'Arts, Culture & Music', option_label: 'Arts, Culture & Music' },
    { option_value: 'Leadership & Community', option_label: 'Leadership & Community Service' },
    { option_value: 'Science, Tech & Innovation', option_label: 'Science, Tech & Innovation' },
  ],
  employment_position: [
    { option_value: 'Permanent / Regular', option_label: 'Permanent / Regular Employee' },
    { option_value: 'Casual / Contract of Service', option_label: 'Casual / Contract of Service (COS)' },
    { option_value: 'Job Order', option_label: 'Job Order (JO)' },
    { option_value: 'Co-terminus / Appointed', option_label: 'Co-terminus / Appointed' },
    { option_value: 'Barangay Worker', option_label: 'Barangay Worker / Official' },
  ],
  salary_grade: [
    { option_value: 'SG 1 - 5', option_label: 'Salary Grade 1 - 5' },
    { option_value: 'SG 6 - 10', option_label: 'Salary Grade 6 - 10' },
    { option_value: 'SG 11 - 15', option_label: 'Salary Grade 11 - 15' },
    { option_value: 'SG 16 - 20', option_label: 'Salary Grade 16 - 20' },
    { option_value: 'SG 21 and above', option_label: 'Salary Grade 21 and above' },
  ],
  training_course_type: [
    { option_value: 'National Certificate (NC I / II)', option_label: 'National Certificate (NC I / II)' },
    { option_value: 'National Certificate (NC III / IV)', option_label: 'National Certificate (NC III / IV)' },
    { option_value: 'Diploma Course', option_label: 'Diploma Course' },
    { option_value: 'Short-term Vocational Skill', option_label: 'Short-term Vocational Skill' },
  ],
};

export function useScholarshipMatching() {
  const router = useRouter();
  const params = useLocalSearchParams<{ period_id?: string; [key: string]: any }>();
  const periodId = params.period_id ? String(params.period_id).trim() : undefined;
  const { isDarkMode } = useTheme();

  const [educationLevels, setEducationLevels] = useState<string[]>([
    'Senior High School',
    'Tertiary',
    'Continuing Education/Vocational',
    'Postgraduate',
  ]);
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [questions, setQuestions] = useState<MatchingQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | null>>({});

  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [preScreenResult, setPreScreenResult] = useState<PreScreenResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<CitizenVerificationStatusType | null>(null);
  const [isLoadingVerification, setIsLoadingVerification] = useState(true);

  const loadVerification = useCallback(async () => {
    try {
      setIsLoadingVerification(true);
      const user = AuthService.getCurrentUser();
      const res = await CitizenVerificationService.getVerificationStatus(
        user?.citizen_user_id,
        user?.email
      );
      setVerificationStatus(
        res?.verification_status || (res?.is_verified ? 'Approved' : 'Not_Submitted')
      );
    } catch {
      setVerificationStatus('Not_Submitted');
    } finally {
      setIsLoadingVerification(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVerification();
    }, [loadVerification])
  );

  useEffect(() => {
    fetchMatchingEducationLevels(periodId ? { period_id: periodId } : undefined).then((levels) => {
      if (levels && levels.length > 0) {
        setEducationLevels(levels);
      }
    });
  }, [periodId]);

  const handleSelectLevel = async (level: string) => {
    setSelectedLevel(level);
    setAnswers({});
    setPreScreenResult(null);
    setErrorMessage(null);
    setIsLoadingQuestions(true);

    try {
      const qList = await fetchPublicMatchingQuestions(level, periodId ? { period_id: periodId } : undefined);
      setQuestions(qList);
    } catch (err) {
      console.error('[ScholarshipMatchingScreen] fetch questions error:', err);
      setErrorMessage('Unable to load scholarship matching questions. Please try again.');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const getQuestionSortRank = (q: MatchingQuestion): number => {
    const key = (q.question_key || '').toLowerCase();
    const text = (q.question_text || '').toLowerCase();

    // 1. Residency & Identity
    if (
      key.includes('residen') ||
      key.includes('citizen') ||
      key.includes('voter') ||
      key.includes('barangay') ||
      text.includes('resident') ||
      text.includes('citizen') ||
      text.includes('reside')
    ) {
      return 100;
    }

    // 2. Academic Level & Standing & GWA
    if (
      key.includes('year_level') ||
      key.includes('level') ||
      key.includes('school') ||
      key.includes('academic') ||
      key.includes('grade') ||
      key.includes('gwa') ||
      key.includes('enroll') ||
      text.includes('school') ||
      text.includes('year level') ||
      text.includes('gwa') ||
      text.includes('grade') ||
      text.includes('enroll')
    ) {
      return 200;
    }

    // 3. Household Income & Socioeconomic & Sector
    if (
      key.includes('income') ||
      key.includes('financial') ||
      key.includes('family') ||
      key.includes('indigent') ||
      key.includes('4ps') ||
      text.includes('income') ||
      text.includes('financial') ||
      text.includes('salary')
    ) {
      return 300;
    }

    // 4. Other specialized qualifications (Leadership, Sports, Employment, Training)
    return 400;
  };

  const isQuestionVisible = useCallback(
    (q: MatchingQuestion): boolean => {
      for (const [parentKey, childKeys] of Object.entries(PS_CONDITIONAL_RULES)) {
        if (childKeys.includes(q.question_key)) {
          const parentVal = answers[parentKey];
          if (String(parentVal || '').trim().toLowerCase() !== 'yes') {
            return false;
          }
        }
      }
      return true;
    },
    [answers]
  );

  const visibleQuestions = useMemo(() => {
    return questions
      .filter(isQuestionVisible)
      .slice()
      .sort((a, b) => {
        const rankA = getQuestionSortRank(a);
        const rankB = getQuestionSortRank(b);
        if (rankA !== rankB) return rankA - rankB;
        return (a.resolved_display_order || a.display_order || 0) - (b.resolved_display_order || b.display_order || 0);
      });
  }, [questions, isQuestionVisible]);

  const handleOptionSelect = (questionKey: string, optionValue: string) => {
    setAnswers((prev) => {
      const next: Record<string, string | null> = {
        ...prev,
        [questionKey]: optionValue,
      };

      // If this question is a parent trigger and value is not 'Yes',
      // reset/clear all dependent child questions in state so stale values are not submitted
      const isYes = String(optionValue || '').trim().toLowerCase() === 'yes';
      if (!isYes) {
        const resetChildren = (pKey: string) => {
          const childKeys = PS_CONDITIONAL_RULES[pKey];
          if (childKeys && Array.isArray(childKeys)) {
            childKeys.forEach((cKey) => {
              next[cKey] = null;
              resetChildren(cKey);
            });
          }
        };
        resetChildren(questionKey);
      }

      return next;
    });
  };

  const handleRunMatching = async () => {
    if (!selectedLevel) return;

    const unanswered = visibleQuestions.some((q) => {
      const val = answers[q.question_key];
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (unanswered) {
      setErrorMessage('Please answer all pre-screening questions before running matching.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    // Build payload ensuring visible answers are passed and hidden fields pass default/null
    const payloadAnswers: Record<string, string | null> = {};
    questions.forEach((q) => {
      if (isQuestionVisible(q)) {
        payloadAnswers[q.question_key] = answers[q.question_key] ?? null;
      } else {
        payloadAnswers[q.question_key] = null;
      }
    });

    try {
      const result = await submitPreScreen(
        selectedLevel,
        payloadAnswers,
        periodId ? { period_id: periodId } : undefined
      );
      setPreScreenResult(result);
    } catch (err) {
      console.error('[ScholarshipMatchingScreen] pre-screen submit error:', err);
      setErrorMessage('Failed to compute scholarship matching results. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setPreScreenResult(null);
  };

  return {
    router,
    periodId,
    isDarkMode,
    educationLevels,
    selectedLevel,
    questions,
    answers,
    isLoadingQuestions,
    isSubmitting,
    preScreenResult,
    errorMessage,
    verificationStatus,
    isLoadingVerification,
    handleSelectLevel,
    visibleQuestions,
    handleOptionSelect,
    handleRunMatching,
    handleRetake,
  };
}
