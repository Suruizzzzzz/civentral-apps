import React, { useEffect, useState } from "react";
import { Animated, ViewStyle } from "react-native";
import { useTheme } from "@/src/context/ThemeContext";

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  backgroundColor?: string;
  style?: ViewStyle | ViewStyle[];
}

export function Skeleton({
  width = "100%",
  height = 20,
  borderRadius = 8,
  backgroundColor,
  style,
}: SkeletonProps) {
  const { isDarkMode } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.35));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.75,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  const baseColor = backgroundColor || (isDarkMode ? "#334155" : "#CBD5E1");

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: baseColor,
          opacity,
        },
        style,
      ]}
    />
  );
}
