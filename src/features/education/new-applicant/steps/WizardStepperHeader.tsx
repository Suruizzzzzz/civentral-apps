import React, { useEffect } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol, IconSymbolName } from '@/src/components/ui/icon-symbol';
import { ScholarshipProgram } from '../api/ScholarshipProgramApi';
import { styles } from '../styles/NewApplicantApplication.styles';

export interface WizardStepperHeaderProps {
  program: ScholarshipProgram;
  currentStep: 1 | 2 | 3 | 4;
  isDarkMode: boolean;
  onGoToStep: (step: 1 | 2 | 3 | 4) => void;
}

const WIZARD_STEPS: { step: 1 | 2 | 3 | 4; label: string; icon: IconSymbolName }[] = [
  { step: 1, label: 'Personal', icon: 'person.fill' },
  { step: 2, label: 'Academic', icon: 'book.closed.fill' },
  { step: 3, label: 'Documents', icon: 'doc.text.fill' },
  { step: 4, label: 'Verify', icon: 'checkmark.seal.fill' },
];

function AnimatedStepNode({
  isActive,
  isCompleted,
  isDarkMode,
  icon,
  iconColor,
}: {
  isActive: boolean;
  isCompleted: boolean;
  isDarkMode: boolean;
  icon: IconSymbolName;
  iconColor: string;
}) {
  const scale = useSharedValue(isActive ? 1.08 : 1);

  useEffect(() => {
    scale.value = withTiming(isActive ? 1.08 : 1, { duration: 180 });
  }, [isActive, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.stepNode,
        isActive
          ? styles.stepNodeActive
          : isCompleted
            ? styles.stepNodeCompleted
            : styles.stepNodeUpcoming,
        isDarkMode && isCompleted && { backgroundColor: '#15803D', borderColor: '#15803D' },
        isDarkMode && !isActive && !isCompleted && { backgroundColor: '#0F172A', borderColor: '#334155' },
        animStyle,
      ]}
    >
      <IconSymbol
        name={isCompleted ? 'checkmark' : icon}
        size={13}
        color={iconColor}
      />
    </Animated.View>
  );
}

export function WizardStepperHeader({
  program,
  currentStep,
  isDarkMode,
  onGoToStep,
}: WizardStepperHeaderProps) {
  return (
    <>
      {/* HEADER CARD (Step 1 only - full presentation) */}
      {currentStep === 1 ? (
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOutUp.duration(150)}
          style={[styles.headerCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}
        >
          <View style={styles.badgeRow}>
            <Badge variant="info" label={program.category_name || 'General'} />
            {program.application_period ? (
              <Badge variant="neutral" label={`AY ${program.application_period.academic_year}`} />
            ) : null}
          </View>

          <Text style={[styles.programTitle, isDarkMode && { color: '#F8FAFC' }]}>
            New Application: {program.program_name}
          </Text>
          <Text style={[styles.programCode, isDarkMode && { color: '#94A3B8' }]}>
            Code: {program.program_code}
          </Text>
        </Animated.View>
      ) : null}

      {/* PROGRESSIVE 4-STEP STEPPER HEADER */}
      <View style={[styles.stepperCard, isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {WIZARD_STEPS.map((item, idx) => {
            const isCompleted = currentStep > item.step;
            const isActive = currentStep === item.step;
            const iconColor = isCompleted || isActive
              ? '#FFFFFF'
              : isDarkMode
                ? '#64748B'
                : '#94A3B8';

            return (
              <React.Fragment key={item.step}>
                <TouchableOpacity
                  style={{ alignItems: 'center', minWidth: 56 }}
                  onPress={() => {
                    if (item.step === currentStep) return;
                    Haptics.selectionAsync().catch(() => {});
                    onGoToStep(item.step);
                  }}
                  activeOpacity={0.75}
                >
                  <AnimatedStepNode
                    isActive={isActive}
                    isCompleted={isCompleted}
                    isDarkMode={isDarkMode}
                    icon={item.icon}
                    iconColor={iconColor}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.stepLabel,
                      { fontSize: 11, marginTop: 5 },
                      isActive
                        ? [styles.stepLabelActive, isDarkMode && { color: '#38BDF8' }]
                        : isCompleted
                          ? [styles.stepLabelCompleted, isDarkMode && { color: '#4ADE80' }]
                          : [styles.stepLabelUpcoming, isDarkMode && { color: '#64748B' }],
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>

                {idx < WIZARD_STEPS.length - 1 ? (
                  <View
                    style={{
                      flex: 1,
                      height: 2,
                      marginHorizontal: 4,
                      marginTop: -18,
                      borderRadius: 1,
                      backgroundColor: isCompleted
                        ? isDarkMode
                          ? '#15803D'
                          : '#16A34A'
                        : isDarkMode
                          ? '#334155'
                          : '#E2E8F0',
                    }}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      {/* COMPACT PROGRAM SUBHEADER (Steps 2, 3, and 4) */}
      {currentStep > 1 ? (
        <View style={[styles.programSubheader, isDarkMode && { backgroundColor: '#0B2942', borderColor: '#0369A1' }]}>
          <IconSymbol name="book.closed.fill" size={15} color={isDarkMode ? '#38BDF8' : '#0284C7'} />
          <Text style={[styles.programSubheaderText, isDarkMode && { color: '#E0F2FE' }]} numberOfLines={1}>
            Applying for: <Text style={{ fontWeight: '700' }}>{program.program_name}</Text>
            {program.application_period ? ` (AY ${program.application_period.academic_year})` : ''}
          </Text>
        </View>
      ) : null}
    </>
  );
}
