import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';

export interface SeamlessBackHeaderProps {
  label: string;
  onPress: () => void;
  title?: string;
  subtitle?: string;
  showDivider?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function SeamlessBackHeader({
  label,
  onPress,
  title,
  subtitle,
  showDivider = true,
  containerStyle,
}: SeamlessBackHeaderProps) {
  const { isDarkMode } = useTheme();
  const accentColor = isDarkMode ? '#BFDBFE' : '#1E3A8A';

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <IconSymbol name="chevron.left" size={16} color={accentColor} />
        <Text style={[styles.backText, { color: accentColor }]}>{label}</Text>
      </TouchableOpacity>

      {showDivider ? (
        <View
          style={[
            styles.divider,
            { backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0' },
            !title && { marginBottom: 10 },
          ]}
        />
      ) : null}

      {title ? (
        <View style={styles.titleBlock}>
          <Text style={[styles.title, isDarkMode && { color: '#F8FAFC' }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, isDarkMode && { color: '#94A3B8' }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    minHeight: 40,
    paddingVertical: 4,
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  divider: {
    height: 1,
    marginTop: 2,
    marginBottom: 12,
  },
  titleBlock: {
    gap: 3,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 18,
  },
});
