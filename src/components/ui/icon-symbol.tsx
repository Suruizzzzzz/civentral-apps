import React from 'react';
import { OpaqueColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { AppIcon, type AppIconName } from './AppIcon';

export type IconSymbolName = AppIconName | (string & {});

/**
 * Legacy wrapper delegating to Lucide AppIcon so zero @expo/vector-icons or
 * expo-symbols dependencies remain in app components.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<ViewStyle>;
  weight?: string;
}) {
  return <AppIcon name={name} size={size} color={String(color)} style={style} />;
}
