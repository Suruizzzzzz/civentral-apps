import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useEducationTheme } from '../../styles/common.styles';

export interface DropdownOption {
  value: string;
  label: string;
  subtitle?: string;
}

export interface SearchableAnchoredDropdownProps {
  options: DropdownOption[];
  selectedValue: string;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  isDarkMode: boolean;
  onSelect: (option: DropdownOption) => void;
}

export function SearchableAnchoredDropdown({
  options,
  selectedValue,
  placeholder,
  searchPlaceholder = 'Search...',
  emptyText = 'No matching options',
  disabled = false,
  isDarkMode: propDark,
  onSelect,
}: SearchableAnchoredDropdownProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [anchor, setAnchor] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const triggerRef = useRef<React.ComponentRef<typeof View>>(null);
  const [anim] = useState(() => new Animated.Value(0));

  const showSearch = options.length > 6;

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !showSearch) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle ? opt.subtitle.toLowerCase().includes(q) : false)
    );
  }, [options, searchQuery, showSearch]);

  const openDropdown = () => {
    if (disabled) return;
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setSearchQuery('');
      setIsOpen(true);
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 170,
        useNativeDriver: true,
      }).start();
    });
  };

  const closeDropdown = (afterClose?: () => void) => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setIsOpen(false);
      afterClose?.();
    });
  };

  const selectedOption = options.find((o) => o.value === selectedValue);
  const displayLabel = selectedOption?.label || selectedValue || placeholder;
  const hasValue = Boolean(selectedValue);

  return (
    <View ref={triggerRef} collapsable={false}>
      <TouchableOpacity
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: isDarkMode ? (isNeutralDark ? palette.bg : '#0F172A') : '#FFFFFF',
          borderWidth: 1,
          borderColor: isOpen
            ? palette.accent
            : isDarkMode
              ? (isNeutralDark ? palette.border : '#334155')
              : '#CBD5E1',
          borderRadius: 10,
          paddingHorizontal: 14,
          minHeight: 44,
          gap: 8,
        }}
        onPress={() => {
          if (isOpen) {
            closeDropdown();
          } else {
            openDropdown();
          }
        }}
        activeOpacity={0.75}
        disabled={disabled}
      >
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: hasValue ? '600' : '400',
            color: hasValue
              ? isDarkMode
                ? '#F8FAFC'
                : '#0F172A'
              : isDarkMode
                ? '#64748B'
                : '#94A3B8',
          }}
        >
          {displayLabel}
        </Text>
        <Animated.View
          style={{
            transform: [
              {
                rotate: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '180deg'],
                }),
              },
            ],
          }}
        >
          <ChevronDown size={16} color={isDarkMode ? '#94A3B8' : '#64748B'} />
        </Animated.View>
      </TouchableOpacity>

      <Modal
        visible={isOpen && anchor !== null}
        transparent
        animationType="none"
        onRequestClose={() => closeDropdown()}
      >
        <Pressable style={{ flex: 1 }} onPress={() => closeDropdown()}>
          {anchor ? (
            <Animated.View
              style={{
                position: 'absolute',
                top: anchor.y + anchor.height + 6,
                left: anchor.x,
                width: anchor.width,
                opacity: anim,
                transform: [
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-6, 0],
                    }),
                  },
                  {
                    scale: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.98, 1],
                    }),
                  },
                ],
              }}
            >
              <Pressable
                style={{
                  backgroundColor: isDarkMode ? (isNeutralDark ? card.backgroundColor : '#0B1120') : '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
                  overflow: 'hidden',
                  shadowColor: '#0F172A',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: isDarkMode ? 0.35 : 0.12,
                  shadowRadius: 12,
                  elevation: 10,
                }}
                onPress={() => {}}
              >
                {showSearch ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: isDarkMode ? (isNeutralDark ? palette.divider : '#1E293B') : '#E2E8F0',
                      backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : '#0F172A') : '#F8FAFC',
                      gap: 8,
                    }}
                  >
                    <Search size={14} color={isDarkMode ? palette.textMuted : '#64748B'} />
                    <TextInput
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: palette.text,
                        paddingVertical: 2,
                      }}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder={searchPlaceholder}
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      autoCorrect={false}
                    />
                  </View>
                ) : null}

                <ScrollView
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  style={{ maxHeight: 240 }}
                  contentContainerStyle={{ paddingVertical: 4, paddingHorizontal: 4 }}
                >
                  {filteredOptions.length === 0 ? (
                    <Text
                      style={{
                        fontSize: 13,
                        color: isDarkMode ? '#94A3B8' : '#64748B',
                        textAlign: 'center',
                        paddingVertical: 14,
                      }}
                    >
                      {emptyText}
                    </Text>
                  ) : (
                    filteredOptions.map((opt) => {
                      const isSelected = opt.value === selectedValue;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingVertical: 10,
                            paddingHorizontal: 10,
                            borderRadius: 8,
                            backgroundColor: isSelected
                              ? isDarkMode
                                ? isNeutralDark
                                  ? elevated.backgroundColor
                                  : '#1C2541'
                                : '#EFF6FF'
                              : 'transparent',
                          }}
                          onPress={() => {
                            closeDropdown(() => onSelect(opt));
                          }}
                          activeOpacity={0.75}
                        >
                          <View style={{ flex: 1, marginRight: 8 }}>
                            <Text
                              numberOfLines={1}
                              ellipsizeMode="tail"
                              style={{
                                fontSize: 13.5,
                                fontWeight: isSelected ? '700' : '500',
                                color: isSelected
                                  ? palette.accent
                                  : isDarkMode
                                    ? palette.textSecondary
                                    : '#1E293B',
                              }}
                            >
                              {opt.label}
                            </Text>
                            {opt.subtitle ? (
                              <Text
                                numberOfLines={1}
                                style={{
                                  fontSize: 11,
                                  color: isDarkMode ? palette.textMuted : '#64748B',
                                  marginTop: 1,
                                }}
                              >
                                {opt.subtitle}
                              </Text>
                            ) : null}
                          </View>
                          {isSelected ? (
                            <Check size={14} color={palette.accent} />
                          ) : null}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </Pressable>
            </Animated.View>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}
