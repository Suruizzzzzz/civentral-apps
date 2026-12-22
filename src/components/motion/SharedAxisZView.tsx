import { useNavigation } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const MATERIAL_EMPHASIZED = Easing.bezier(0.2, 0, 0, 1);

export interface SharedAxisZViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  duration?: number;
  initialScale?: number;
  animateOnBack?: boolean;
}

export function SharedAxisZView({
  children,
  style,
  duration = 280,
  initialScale = 0.92,
  animateOnBack = false,
}: SharedAxisZViewProps) {
  const navigation = useNavigation();
  const reducedMotion = useReducedMotion();

  const opacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(reducedMotion ? 1 : initialScale)).current;
  const isExitingRef = useRef(false);

  // Enter animation (0.92 -> 1.0 scale, 0 -> 1 opacity)
  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      scale.setValue(1);
      return;
    }

    opacity.setValue(0);
    scale.setValue(initialScale);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: MATERIAL_EMPHASIZED,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration,
        easing: MATERIAL_EMPHASIZED,
        useNativeDriver: true,
      }),
    ]).start();
  }, [duration, initialScale, opacity, reducedMotion, scale]);

  // Reverse Z-axis on back navigation (1.0 -> 0.92 scale, 1 -> 0 opacity)
  useEffect(() => {
    if (!animateOnBack || reducedMotion) return;

    const unsubscribe = (navigation as any).addListener('beforeRemove', (e: any) => {
      if (isExitingRef.current) return;
      if (typeof (navigation as any).isFocused === 'function' && !(navigation as any).isFocused()) {
        return;
      }
      const actionType = e?.data?.action?.type;
      if (actionType !== 'POP' && actionType !== 'GO_BACK') {
        return;
      }

      e.preventDefault();
      isExitingRef.current = true;

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: Math.max(180, duration - 40),
          easing: MATERIAL_EMPHASIZED,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: initialScale,
          duration: Math.max(180, duration - 40),
          easing: MATERIAL_EMPHASIZED,
          useNativeDriver: true,
        }),
      ]).start(() => {
        navigation.dispatch(e.data.action);
      });
    });

    return unsubscribe;
  }, [animateOnBack, duration, initialScale, navigation, opacity, reducedMotion, scale]);

  return (
    <Animated.View
      style={[
        { flex: 1 },
        style,
        {
          opacity,
          transform: reducedMotion ? undefined : [{ scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
