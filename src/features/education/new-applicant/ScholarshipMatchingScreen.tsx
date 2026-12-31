import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { safeGoBack } from '@/src/utils';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { Info } from 'lucide-react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useEducationTheme } from '../styles/common.styles';
import { styles } from './styles/ScholarshipMatching.styles';
import { MatchingResultsView } from './MatchingResultsView';
import {
  CRITERIA_PREDEFINED_OPTIONS,
  PS_CONDITIONAL_RULES,
  useScholarshipMatching,
} from './useScholarshipMatching';

export { CRITERIA_PREDEFINED_OPTIONS, PS_CONDITIONAL_RULES };

export function ScholarshipMatchingScreen() {
  const insets = useSafeAreaInsets();
  const {
    isNeutralDark,
    palette,
    bg,
    card,
    primaryBtn,
    primaryBtnText,
  } = useEducationTheme();
  const {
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
  } = useScholarshipMatching();

  return (
    <SharedAxisZView animateOnBack>
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 12) + 108 },
      ]}
      showsVerticalScrollIndicator={false}
      style={bg}
    >
      {/* BACK BUTTON */}
      <SeamlessBackHeader
        label="Back to Education Hub"
        onPress={() => safeGoBack(router, '/education/new-applicant')}
      />

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, isDarkMode && { color: palette.text }]}>
          Scholarship Pre-Screening
        </Text>
        <Text style={[styles.headerSubtitle, isDarkMode && { color: palette.textMuted }]}>
          Select your current education level and answer brief pre-screening questions to evaluate your eligibility.
        </Text>
      </View>

      {/* ERROR BANNER */}
      {errorMessage ? (
        <View style={[styles.sectionCard, isDarkMode && card, { borderColor: '#EF4444', borderWidth: 1, padding: 16, marginBottom: 16 }]}>
          <Text style={{ color: '#EF4444', fontSize: 14, fontWeight: '600' }}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {!preScreenResult ? (
        /* QUESTIONNAIRE STEP */
        <>
          {/* STEP 1: EDUCATION LEVEL SELECTION */}
          <View
            style={[
              styles.sectionCard,
              isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
            ]}
          >
            <Text style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}>
              Step 1: Select Education Level
            </Text>
            <View style={styles.levelGrid}>
              {educationLevels.map((level) => {
                const isSelected = selectedLevel === level;
                return (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.levelChip,
                      isSelected && styles.levelChipActive,
                      isSelected && isNeutralDark && { backgroundColor: palette.accentFill, borderColor: palette.accentFill },
                      isDarkMode &&
                        !isSelected && {
                          backgroundColor: isNeutralDark ? palette.surfaceAlt : '#334155',
                          borderColor: isNeutralDark ? palette.border : '#475569',
                        },
                    ]}
                    onPress={() => handleSelectLevel(level)}
                  >
                    <Text
                      style={[
                        styles.levelChipText,
                        isSelected && styles.levelChipTextActive,
                        isSelected && isNeutralDark && primaryBtnText,
                        isDarkMode && !isSelected && { color: palette.textMuted },
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* STEP 2: QUESTIONS */}
          {selectedLevel ? (
            isLoadingQuestions ? (
              <View style={{ gap: 12 }}>
                <Skeleton height={80} borderRadius={12} />
                <Skeleton height={80} borderRadius={12} />
              </View>
            ) : questions.length === 0 ? (
              <View
                style={[
                  styles.sectionCard,
                  isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
                  { paddingVertical: 24, alignItems: 'center' },
                ]}
              >
                <Info size={32} color={isDarkMode ? palette.textMuted : '#94A3B8'} />
                <Text style={{ color: palette.textMuted, marginTop: 8, fontSize: 14 }}>
                  No matching questions configured for {selectedLevel}.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.sectionCard,
                  isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' }),
                ]}
              >
                <Text style={[styles.sectionTitle, isDarkMode && { color: palette.text }]}>
                  Step 2: Pre-Screening Questions
                </Text>

                {visibleQuestions.map((q, idx) => (
                  <View key={q.question_id || q.question_key} style={styles.questionCard}>
                    <Text style={[styles.questionText, isDarkMode && { color: palette.text }]}>
                      {idx + 1}. {q.question_text}
                    </Text>
                    {(() => {
                      const helperText =
                        q.question_key === 'latest_gwa_grade'
                          ? 'Enter your numeric GWA or equivalent grade (e.g. 1.50).'
                          : q.helper_text;
                      return helperText ? (
                        <Text style={[styles.helperText, isDarkMode && { color: palette.textMuted }]}>
                          {helperText}
                        </Text>
                      ) : null;
                    })()}

                    {(() => {
                      const qType = (q.question_type || '').toLowerCase();
                      const keyLower = (q.question_key || '').toLowerCase();
                      const codeLower = ((q as any).criterion_code || '').toLowerCase();

                      const resolvedOptions =
                        Array.isArray(q.options) && q.options.length > 0
                          ? q.options
                          : CRITERIA_PREDEFINED_OPTIONS[keyLower] ||
                            CRITERIA_PREDEFINED_OPTIONS[codeLower];

                      // 1. SingleSelect / MultiSelect with options array or predefined criteria options
                      if (Array.isArray(resolvedOptions) && resolvedOptions.length > 0) {
                        return (
                          <View style={styles.optionsGrid}>
                            {resolvedOptions.map((opt: any) => {
                              const isSelected = answers[q.question_key] === opt.option_value;
                              return (
                                <TouchableOpacity
                                  key={opt.option_id || opt.option_value}
                                  style={[
                                    styles.optionItem,
                                    isSelected && styles.optionItemActive,
                                    isSelected &&
                                      isNeutralDark && {
                                        backgroundColor: palette.accentSurface,
                                        borderColor: palette.accentBorder,
                                      },
                                    isDarkMode &&
                                      !isSelected && {
                                        backgroundColor: isNeutralDark ? palette.bg : '#0F172A',
                                        borderColor: isNeutralDark ? palette.border : '#334155',
                                      },
                                  ]}
                                  onPress={() => handleOptionSelect(q.question_key, opt.option_value)}
                                >
                                  <View
                                    style={[
                                      styles.optionRadio,
                                      isSelected && styles.optionRadioActive,
                                      isSelected && isNeutralDark && { borderColor: palette.accent },
                                    ]}
                                  >
                                    {isSelected ? (
                                      <View
                                        style={[
                                          styles.optionRadioInner,
                                          isNeutralDark && { backgroundColor: palette.accent },
                                        ]}
                                      />
                                    ) : null}
                                  </View>
                                  <Text
                                    style={[
                                      styles.optionLabel,
                                      isSelected && styles.optionLabelActive,
                                      isSelected && isNeutralDark && { color: palette.accent },
                                      isDarkMode && !isSelected && { color: palette.textMuted },
                                    ]}
                                  >
                                    {opt.option_label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        );
                      }

                      // 2. YesNo / boolean
                      if (qType === 'yesno' || qType === 'boolean') {
                        const yesNoOpts = [
                          { option_value: 'Yes', option_label: 'Yes' },
                          { option_value: 'No', option_label: 'No' },
                        ];
                        return (
                          <View style={[styles.optionsGrid, { flexDirection: 'row', gap: 12 }]}>
                            {yesNoOpts.map((opt) => {
                              const isSelected = answers[q.question_key] === opt.option_value;
                              return (
                                <TouchableOpacity
                                  key={opt.option_value}
                                  style={[
                                    styles.optionItem,
                                    { flex: 1, justifyContent: 'center' },
                                    isSelected && styles.optionItemActive,
                                    isSelected &&
                                      isNeutralDark && {
                                        backgroundColor: palette.accentSurface,
                                        borderColor: palette.accentBorder,
                                      },
                                    isDarkMode &&
                                      !isSelected && {
                                        backgroundColor: isNeutralDark ? palette.bg : '#0F172A',
                                        borderColor: isNeutralDark ? palette.border : '#334155',
                                      },
                                  ]}
                                  onPress={() => handleOptionSelect(q.question_key, opt.option_value)}
                                >
                                  <View
                                    style={[
                                      styles.optionRadio,
                                      isSelected && styles.optionRadioActive,
                                      isSelected && isNeutralDark && { borderColor: palette.accent },
                                    ]}
                                  >
                                    {isSelected ? (
                                      <View
                                        style={[
                                          styles.optionRadioInner,
                                          isNeutralDark && { backgroundColor: palette.accent },
                                        ]}
                                      />
                                    ) : null}
                                  </View>
                                  <Text
                                    style={[
                                      styles.optionLabel,
                                      isSelected && styles.optionLabelActive,
                                      isSelected && isNeutralDark && { color: palette.accent },
                                      isDarkMode && !isSelected && { color: palette.textMuted },
                                    ]}
                                  >
                                    {opt.option_label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        );
                      }

                      // 3. Number / numeric / Currency / percentage / Text / string
                      const isNumeric = qType === 'number' || qType === 'numeric' || qType === 'currency' || qType === 'percentage';
                      const placeholder =
                        q.question_key === 'latest_gwa_grade'
                          ? 'Enter value (e.g. 1.50)'
                          : isNumeric
                          ? 'Enter value (e.g. 95)'
                          : 'Enter response';

                      return (
                        <View style={{ marginTop: 8 }}>
                          <TextInput
                            style={[
                              {
                                backgroundColor: isDarkMode ? (isNeutralDark ? palette.bg : '#0F172A') : '#F8FAFC',
                                borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#334155') : '#CBD5E1',
                                borderWidth: 1,
                                borderRadius: 12,
                                paddingHorizontal: 14,
                                paddingVertical: 10,
                                fontSize: 14,
                                color: palette.text,
                              },
                            ]}
                            value={answers[q.question_key] || ''}
                            onChangeText={(val) => handleOptionSelect(q.question_key, val)}
                            keyboardType={isNumeric ? 'numeric' : 'default'}
                            placeholder={placeholder}
                            placeholderTextColor={isDarkMode ? palette.textMuted : '#94A3B8'}
                          />
                        </View>
                      );
                    })()}
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.submitButton, primaryBtn, isSubmitting && styles.submitButtonDisabled]}
                  onPress={handleRunMatching}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={palette.accentText} size="small" />
                  ) : (
                    <Text style={[styles.submitButtonText, primaryBtnText]}>Run Scholarship Pre-Screening</Text>
                  )}
                </TouchableOpacity>
              </View>
            )
          ) : null}
        </>
      ) : (
        /* RESULTS STEP */
        <MatchingResultsView
          preScreenResult={preScreenResult}
          selectedLevel={selectedLevel}
          isDarkMode={isDarkMode}
          isLoadingVerification={isLoadingVerification}
          verificationStatus={verificationStatus}
          periodId={periodId}
          router={router}
          handleRetake={handleRetake}
        />
      )}
    </ScrollView>
    </SharedAxisZView>
  );
}

