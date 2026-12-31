import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/src/context/ThemeContext';

export interface TopProgressLineProps {
  visible: boolean;
  complete?: boolean;
  variant?: 'top' | 'inline';
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Slim GPU-composited linear progress bar for authentication and redirect transitions.
 * - `top` (default): pinned at the top edge of the screen so it never blocks form input.
 * - `inline`: compact rounded track centered inside transition/redirect screens.
 */
export function TopProgressLine({
  visible,
  complete = false,
  variant = 'top',
  height,
  style,
}: TopProgressLineProps) {
  const { themeMode, palette } = useTheme();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);

  const sweepX = useSharedValue(0);
  const completeScaleX = useSharedValue(0.35);
  const barOpacity = useSharedValue(0);

  const resolvedHeight = height ?? (variant === 'inline' ? 4 : 3);

  const trackColor =
    themeMode === 'neutral-dark'
      ? 'rgba(255, 255, 255, 0.14)'
      : themeMode === 'blue-dark'
        ? 'rgba(191, 219, 254, 0.18)'
        : '#DBEAFE';

  const fillColor =
    themeMode === 'blue-dark' ? palette.accent : palette.accentFill;

  useEffect(() => {
    if (!visible) {
      cancelAnimation(sweepX);
      cancelAnimation(completeScaleX);
      barOpacity.value = withTiming(0, { duration: 150 });
      return;
    }

    barOpacity.value = withTiming(1, { duration: 140 });

    if (reducedMotion) {
      cancelAnimation(sweepX);
      completeScaleX.value = complete ? 1 : 0.6;
      return;
    }

    if (complete) {
      cancelAnimation(sweepX);
      completeScaleX.value = 0.35;
      completeScaleX.value = withTiming(1, {
        duration: 280,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    if (trackWidth > 0) {
      const segW = Math.max(Math.round(trackWidth * 0.42), 72);
      sweepX.value = -segW;
      sweepX.value = withRepeat(
        withTiming(trackWidth, {
          duration: 1050,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        }),
        -1,
        false,
      );
    }

    return () => {
      cancelAnimation(sweepX);
    };
  }, [barOpacity, complete, completeScaleX, reducedMotion, sweepX, trackWidth, visible]);

  const containerAnimStyle = useAnimatedStyle(() => ({
    opacity: barOpacity.value,
  }));

  const segW = trackWidth > 0 ? Math.max(Math.round(trackWidth * 0.42), 72) : 96;

  const indeterminateBarStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sweepX.value }],
  }));

  const completeBarStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -trackWidth / 2 },
      { scaleX: completeScaleX.value },
      { translateX: trackWidth / 2 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 0 && w !== trackWidth) {
          setTrackWidth(w);
        }
      }}
      accessibilityRole="progressbar"
      accessibilityState={{ busy: visible }}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      style={[
        variant === 'top' ? styles.topTrack : styles.inlineTrack,
        {
          height: resolvedHeight,
          backgroundColor: trackColor,
          borderRadius: variant === 'inline' ? resolvedHeight / 2 : 0,
        },
        containerAnimStyle,
        style,
      ]}
    >
      {complete || reducedMotion ? (
        <Animated.View
          style={[
            styles.fillBase,
            {
              width: trackWidth > 0 ? trackWidth : '100%',
              height: resolvedHeight,
              backgroundColor: fillColor,
              borderRadius: variant === 'inline' ? resolvedHeight / 2 : resolvedHeight / 2,
            },
            completeBarStyle,
          ]}
        />
      ) : (
        <Animated.View
          style={[
            styles.fillBase,
            {
              width: segW,
              height: resolvedHeight,
              backgroundColor: fillColor,
              borderRadius: resolvedHeight / 2,
            },
            indeterminateBarStyle,
          ]}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  topTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    zIndex: 50,
  },
  inlineTrack: {
    width: 180,
    overflow: 'hidden',
  },
  fillBase: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
