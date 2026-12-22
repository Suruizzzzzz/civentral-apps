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
      {/* COMPACT BORDERLESS TITLE + CODE (Step 1 only) */}
      {currentStep === 1 ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutUp.duration(140)}
          style={{ paddingTop: 2, paddingBottom: 8 }}
        >
          <Text
            style={[
              styles.programTitle,
              { fontSize: 17, lineHeight: 22, marginBottom: 2 },
              isDarkMode && { color: '#F8FAFC' },
            ]}
            numberOfLines={1}
          >
            New Application: {program.program_name}
          </Text>
          <Text style={[styles.programCode, { marginBottom: 0 }, isDarkMode && { color: '#94A3B8' }]}>
            Code: {program.program_code}
          </Text>
        </Animated.View>
      ) : null}

      {/* PROGRESSIVE 4-STEP STEPPER HEADER */}
      <View style={[styles.stepperCard, { paddingVertical: 4, marginBottom: 2 }]}>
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
                        ? [styles.stepLabelActive, isDarkMode && { color: '#BFDBFE' }]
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

    </>
  );
}
