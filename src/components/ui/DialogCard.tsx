import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

export interface DialogCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lightweight Reanimated wrapper for centered dialog cards, adding a crisp
 * scale-in depth transition (0.94 -> 1) on top of Modal fade backdrops.
 */
export function DialogCard({ children, style }: DialogCardProps) {
  return (
    <Animated.View
      entering={ZoomIn.duration(200).withInitialValues({
        transform: [{ scale: 0.94 }],
      })}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
