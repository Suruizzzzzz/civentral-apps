import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { safeGoBack } from '@/src/utils';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { styles } from './styles/ScholarshipMatching.styles';
import { MatchingResultsView } from './MatchingResultsView';
import {
  CRITERIA_PREDEFINED_OPTIONS,
  PS_CONDITIONAL_RULES,
  useScholarshipMatching,
} from './useScholarshipMatching';

export { CRITERIA_PREDEFINED_OPTIONS, PS_CONDITIONAL_RULES };

export function ScholarshipMatchingScreen() {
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
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      style={{
        backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC',
      }}
    >
      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => safeGoBack(router, '/education/new-applicant')}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.backIconCircle,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          <IconSymbol
            name="chevron.left"
            size={18}
            color={isDarkMode ? '#38BDF8' : '#0284C7'}
          />
        </View>
        <Text style={[styles.backText, isDarkMode && { color: '#38BDF8' }]}>
          Back to Education Hub
        </Text>
      </TouchableOpacity>

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, isDarkMode && { color: '#F8FAFC' }]}>
          Scholarship Pre-Screening
        </Text>
        <Text style={[styles.headerSubtitle, isDarkMode && { color: '#94A3B8' }]}>
          Select your current education level and answer brief pre-screening questions to evaluate your eligibility.
        </Text>
      </View>

      {/* ERROR BANNER */}
      {errorMessage ? (
        <View style={[styles.sectionCard, { borderColor: '#EF4444', borderWidth: 1, padding: 16, marginBottom: 16 }]}>
          <Text style={{ color: '#EF4444', fontSize: 14, fontWeight: '600' }}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {!preScreenResult ? (
        /* QUESTIONNAIRE STEP */
        <>
          {/* STEP 1: EDUCATION LEVEL SELECTION */}
          <View style={[styles.sectionCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
            <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }]}>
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
                      isDarkMode && !isSelected && { backgroundColor: '#334155', borderColor: '#475569' },
                    ]}
                    onPress={() => handleSelectLevel(level)}
                  >
                    <Text
                      style={[
                        styles.levelChipText,
                        isSelected && styles.levelChipTextActive,
                        isDarkMode && !isSelected && { color: '#94A3B8' },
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
              <View style={[styles.sectionCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }, { paddingVertical: 24, alignItems: 'center' }]}>
                <IconSymbol name="info.circle" size={32} color={isDarkMode ? '#64748B' : '#94A3B8'} />
                <Text style={{ color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 8, fontSize: 14 }}>
                  No matching questions configured for {selectedLevel}.
                </Text>
              </View>
            ) : (
              <View style={[styles.sectionCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
                <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }]}>
                  Step 2: Pre-Screening Questions
                </Text>

                {visibleQuestions.map((q, idx) => (
                  <View key={q.question_id || q.question_key} style={styles.questionCard}>
                    <Text style={[styles.questionText, isDarkMode && { color: '#F8FAFC' }]}>
                      {idx + 1}. {q.question_text}
                    </Text>
                    {(() => {
                      const helperText =
                        q.question_key === 'latest_gwa_grade'
                          ? 'Enter your numeric GWA or equivalent grade (e.g. 1.50).'
                          : q.helper_text;
                      return helperText ? (
                        <Text style={[styles.helperText, isDarkMode && { color: '#94A3B8' }]}>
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
                                    isDarkMode && !isSelected && { backgroundColor: '#0F172A', borderColor: '#334155' },
                                  ]}
                                  onPress={() => handleOptionSelect(q.question_key, opt.option_value)}
                                >
                                  <View style={[styles.optionRadio, isSelected && styles.optionRadioActive]}>
                                    {isSelected ? <View style={styles.optionRadioInner} /> : null}
                                  </View>
                                  <Text
                                    style={[
                                      styles.optionLabel,
                                      isSelected && styles.optionLabelActive,
                                      isDarkMode && !isSelected && { color: '#94A3B8' },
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
                                    isDarkMode && !isSelected && { backgroundColor: '#0F172A', borderColor: '#334155' },
                                  ]}
                                  onPress={() => handleOptionSelect(q.question_key, opt.option_value)}
                                >
                                  <View style={[styles.optionRadio, isSelected && styles.optionRadioActive]}>
                                    {isSelected ? <View style={styles.optionRadioInner} /> : null}
                                  </View>
                                  <Text
                                    style={[
                                      styles.optionLabel,
                                      isSelected && styles.optionLabelActive,
                                      isDarkMode && !isSelected && { color: '#94A3B8' },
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
                                backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                                borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                                borderWidth: 1,
                                borderRadius: 12,
                                paddingHorizontal: 14,
                                paddingVertical: 10,
                                fontSize: 14,
                                color: isDarkMode ? '#F8FAFC' : '#0F172A',
                              },
                            ]}
                            value={answers[q.question_key] || ''}
                            onChangeText={(val) => handleOptionSelect(q.question_key, val)}
                            keyboardType={isNumeric ? 'numeric' : 'default'}
                            placeholder={placeholder}
                            placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                          />
                        </View>
                      );
                    })()}
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                  onPress={handleRunMatching}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.submitButtonText}>Run Scholarship Pre-Screening</Text>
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
  );
}

