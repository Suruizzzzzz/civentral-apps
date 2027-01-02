import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle2, ChevronDown } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';

export interface AnimatedSelectDropdownProps {
  options: readonly string[];
  value: string;
  onSelect: (option: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  maxHeight?: number;
  selectedRowBg?: string;
  selectedAccentColor?: string;
  triggerBorderRadius?: number;
  triggerFontSize?: number;
}

/**
 * Animated collapsible dropdown with rotating chevron and bounded internal ScrollView.
 */
export function AnimatedSelectDropdown({
  options,
  value,
  onSelect,
  isOpen,
  onToggle,
  maxHeight = 248,
  selectedRowBg,
  selectedAccentColor,
  triggerBorderRadius = 12,
  triggerFontSize = 13.5,
}: AnimatedSelectDropdownProps) {
  const { isDarkMode, palette } = useTheme();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(isOpen ? 1 : 0);

  useEffect(() => {
    const duration = reducedMotion ? 0 : 200;
    progress.value = withTiming(isOpen ? 1 : 0, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [isOpen, progress, reducedMotion]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 180}deg` }],
  }));

  const menuContainerStyle = useAnimatedStyle(() => ({
    maxHeight: progress.value * maxHeight,
    opacity: progress.value,
    marginTop: progress.value * 6,
    borderWidth: progress.value > 0.02 ? 1 : 0,
    transform: [
      { translateY: (1 - progress.value) * -4 },
      { scale: 0.98 + progress.value * 0.02 },
    ],
  }));

  const accentColor = selectedAccentColor ?? (isDarkMode ? palette.accent : '#1E3A8A');
  const activeBg = selectedRowBg ?? (isDarkMode ? palette.accentSurface : '#EFF6FF');
  const textPrimary = isDarkMode ? palette.text : '#0F172A';
  const textSecondary = isDarkMode ? palette.textSecondary : '#334155';
  const textMuted = isDarkMode ? palette.textMuted : '#64748B';
  const triggerBg = isDarkMode ? palette.bg : '#F8FAFC';
  const triggerBorder = isOpen ? accentColor : isDarkMode ? palette.border : '#CBD5E1';
  const menuBg = isDarkMode ? palette.bg : '#FFFFFF';
  const menuBorder = isDarkMode ? palette.border : '#E2E8F0';
  const dividerColor = isDarkMode ? palette.divider : '#F1F5F9';

  return (
    <View>
      <TouchableOpacity
        style={[
          styles.trigger,
          {
            backgroundColor: triggerBg,
            borderColor: triggerBorder,
            borderRadius: triggerBorderRadius,
          },
        ]}
        onPress={onToggle}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
      >
        <Text
          style={[
            styles.triggerValue,
            { color: textPrimary, fontSize: triggerFontSize },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={16} color={isOpen ? accentColor : textMuted} />
        </Animated.View>
      </TouchableOpacity>

      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        accessibilityElementsHidden={!isOpen}
        style={[
          styles.menuContainer,
          {
            backgroundColor: menuBg,
            borderColor: menuBorder,
            borderRadius: triggerBorderRadius,
          },
          menuContainerStyle,
        ]}
      >
        <ScrollView
          style={{ maxHeight }}
          nestedScrollEnabled={true}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
        >
          {options.map((option, idx) => {
            const isSelected = value === option;
            const isLast = idx === options.length - 1;
            return (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionRow,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: dividerColor,
                  },
                  isSelected && { backgroundColor: activeBg },
                ]}
                onPress={() => onSelect(option)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.optionText,
                    { color: isSelected ? accentColor : textSecondary },
                    isSelected && { fontWeight: '700' },
                  ]}
                >
                  {option}
                </Text>
                {isSelected ? <CheckCircle2 size={16} color={accentColor} /> : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  triggerValue: {
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  menuContainer: {
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
});
