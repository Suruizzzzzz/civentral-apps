import React, { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { IconSymbol } from '@/src/components/ui/icon-symbol';

export function triggerSelectionHaptic() {
  Haptics.selectionAsync().catch(() => {});
}

export interface AnimatedChevronProps {
  isOpen: boolean;
  size?: number;
  color: string;
}

export function AnimatedChevron({ isOpen, size = 20, color }: AnimatedChevronProps) {
  const rotation = useSharedValue(isOpen ? 180 : 0);

  useEffect(() => {
    rotation.value = withTiming(isOpen ? 180 : 0, { duration: 180 });
  }, [isOpen, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <IconSymbol name="chevron.down" size={size} color={color} />
    </Animated.View>
  );
}

export interface AnimatedDropdownMenuProps {
  isOpen: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function AnimatedDropdownMenu({
  isOpen,
  style,
  children,
}: AnimatedDropdownMenuProps) {
  if (!isOpen) return null;

  return (
    <Animated.View
      entering={FadeInUp.duration(160)}
      exiting={FadeOutUp.duration(120)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
