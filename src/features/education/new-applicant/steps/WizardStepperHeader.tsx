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
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import { ScholarshipProgram } from '../api/ScholarshipProgramApi';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface WizardStepperHeaderProps {
  program: ScholarshipProgram;
  currentStep: 1 | 2 | 3 | 4;
  isDarkMode: boolean;
  onGoToStep: (step: 1 | 2 | 3 | 4) => void;
}

const WIZARD_STEPS: { step: 1 | 2 | 3 | 4; label: string; icon: AppIconName }[] = [
  { step: 1, label: 'Personal', icon: 'user' },
  { step: 2, label: 'Academic', icon: 'book-open' },
  { step: 3, label: 'Documents', icon: 'file-text' },
  { step: 4, label: 'Verify', icon: 'badge-check' },
];

function AnimatedStepNode({
  isActive,
  isCompleted,
  isDarkMode,
  isNeutralDark,
  accentFill,
  borderColor,
  bgColor,
  icon,
  iconColor,
}: {
  isActive: boolean;
  isCompleted: boolean;
  isDarkMode: boolean;
  isNeutralDark: boolean;
  accentFill: string;
  borderColor: string;
  bgColor: string;
  icon: AppIconName;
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
          ? [styles.stepNodeActive, isNeutralDark && { backgroundColor: accentFill, borderColor: accentFill }]
          : isCompleted
            ? styles.stepNodeCompleted
            : styles.stepNodeUpcoming,
        isDarkMode && isCompleted && { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
        isDarkMode && !isActive && !isCompleted && {
          backgroundColor: isNeutralDark ? bgColor : '#0F172A',
          borderColor: isNeutralDark ? borderColor : '#334155',
        },
        animStyle,
      ]}
    >
      <AppIcon
        name={isCompleted ? 'check' : icon}
        size={13}
        color={iconColor}
      />
    </Animated.View>
  );
}

export function WizardStepperHeader({
  program,
  currentStep,
  isDarkMode: propDark,
  onGoToStep,
}: WizardStepperHeaderProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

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
              isDarkMode && { color: palette.text },
            ]}
            numberOfLines={1}
          >
            New Application: {program.program_name}
          </Text>
          <Text style={[styles.programCode, { marginBottom: 0 }, isDarkMode && { color: palette.textMuted }]}>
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
            const iconColor = isCompleted
              ? '#FFFFFF'
              : isActive
                ? palette.accentText
                : isDarkMode
                  ? palette.textMuted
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
                    isNeutralDark={isNeutralDark}
                    accentFill={palette.accentFill}
                    borderColor={palette.border}
                    bgColor={palette.bg}
                    icon={item.icon}
                    iconColor={iconColor}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.stepLabel,
                      { fontSize: 11, marginTop: 4, lineHeight: 14 },
                      isActive
                        ? [styles.stepLabelActive, isDarkMode && { color: isNeutralDark ? palette.accent : '#93C5FD' }]
                        : isCompleted
                          ? [styles.stepLabelCompleted, isDarkMode && { color: '#4ADE80' }]
                          : [styles.stepLabelUpcoming, isDarkMode && { color: palette.textMuted }],
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>

                {idx < WIZARD_STEPS.length - 1 ? (
                  <View
                    style={{
                      flex: 1,
                      height: 1.5,
                      marginHorizontal: 4,
                      marginBottom: 18,
                      borderRadius: 1,
                      backgroundColor: isCompleted
                        ? '#2E7D32'
                        : isDarkMode
                          ? (isNeutralDark ? palette.divider : '#334155')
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
