import React, { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';

export interface CardProps extends PropsWithChildren<ViewProps> {
  variant?: 'elevated' | 'outlined' | 'flat';
}

export function Card({ children, style, variant = 'elevated', ...props }: CardProps) {
  const { palette } = useTheme();

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: palette.surface },
        variant === 'outlined' && [styles.outlined, { borderColor: palette.border }],
        variant === 'elevated' && styles.shadow,
        style,
      ]}
      {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    padding: 16,
    marginVertical: 6,
  },
  outlined: {
    borderWidth: 1,
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
});
