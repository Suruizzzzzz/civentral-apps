import React, { useState } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';

export interface DirectionalStepViewProps {
  /** Numeric step index (or ordered index) used to detect forward vs. backward transitions. */
  step: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Animates multi-step form transitions directionally using Reanimated UI-thread presets.
 * Forward steps slide/fade in from the right; backward steps slide/fade in from the left.
 */
export function DirectionalStepView({
  step,
  children,
  style,
}: DirectionalStepViewProps) {
  const [prevStep, setPrevStep] = useState(step);
  const [direction, setDirection] = useState<'initial' | 'forward' | 'backward'>('initial');

  if (step !== prevStep) {
    setDirection(step > prevStep ? 'forward' : 'backward');
    setPrevStep(step);
  }

  const entering =
    direction === 'initial'
      ? undefined
      : direction === 'forward'
      ? FadeInRight.duration(220)
      : FadeInLeft.duration(220);

  const exiting =
    direction === 'forward'
      ? FadeOutLeft.duration(150)
      : FadeOutRight.duration(150);

  return (
    <Animated.View key={step} entering={entering} exiting={exiting} style={style}>
      {children}
    </Animated.View>
  );
}
