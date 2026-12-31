import React from 'react';
import {
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Search, X } from 'lucide-react-native';
import { styles } from '../styles/VerifyCitizenScreen.styles';
import { useTheme } from '@/src/context/ThemeContext';
import { CaloocanDistrict } from './types';

export interface BarangayPickerModalProps {
  visible: boolean;
  onClose: () => void;
  activeDistrict: CaloocanDistrict;
  filteredBarangays: string[];
  barangay: string;
  onSelectBarangay: (b: string) => void;
  barangaySearchQuery: string;
  setBarangaySearchQuery: (val: string) => void;
  isDarkMode: boolean;
}

export function BarangayPickerModal({
  visible,
  onClose,
  activeDistrict,
  filteredBarangays,
  barangay,
  onSelectBarangay,
  barangaySearchQuery,
  setBarangaySearchQuery,
  isDarkMode,
}: BarangayPickerModalProps) {
  const insets = useSafeAreaInsets();
  const { isNeutralDark, palette } = useTheme();
  const dmText = isDarkMode ? palette.text : '#0F172A';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
        <View
          style={[
            styles.modalContainer,
            { paddingBottom: Math.max(insets.bottom, 16) + 10 },
            isDarkMode && { backgroundColor: isNeutralDark ? palette.surface : '#1C2541' },
          ]}
        >
          <View style={[styles.modalHeader, isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#3A506B' }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.modalTitle, { color: dmText }]}>
                Select Barangay
              </Text>
              <Text style={{ fontSize: 12.5, color: isDarkMode ? palette.textMuted : '#64748B', marginTop: 2 }}>
                {activeDistrict.name}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.modalCloseButton,
                isDarkMode && { backgroundColor: isNeutralDark ? palette.surfaceElevated : '#0F172A' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={18} color={isDarkMode ? palette.textSecondary : '#64748B'} />
            </TouchableOpacity>
          </View>

          {/* Search Input in Modal */}
          <View
            style={[
              styles.modalSearchBox,
              isDarkMode && {
                backgroundColor: isNeutralDark ? palette.bg : '#152238',
                borderColor: isNeutralDark ? palette.border : '#3A506B',
              },
            ]}
          >
            <Search size={18} color="#94A3B8" />
            <TextInput
              style={[styles.modalSearchInput, { color: dmText }]}
              placeholder="Search barangay name..."
              placeholderTextColor="#94A3B8"
              value={barangaySearchQuery}
              onChangeText={setBarangaySearchQuery}
              autoFocus={false}
            />
            {barangaySearchQuery.length > 0 ? (
              <TouchableOpacity
                onPress={() => setBarangaySearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ padding: 4 }}
              >
                <X size={15} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* List of filtered Barangays */}
          <FlatList
            data={filteredBarangays}
            keyExtractor={(item) => item}
            style={styles.modalList}
            showsVerticalScrollIndicator={true}
            ListEmptyComponent={
              <Text style={styles.emptyListText}>
                No barangay found matching &quot;{barangaySearchQuery}&quot; in {activeDistrict.shortName}
              </Text>
            }
            renderItem={({ item }) => {
              const isSelected = barangay === item;
              return (
                <TouchableOpacity
                  style={[
                    styles.modalListItem,
                    isSelected && styles.modalListItemActive,
                    isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#152238' },
                    isDarkMode && isSelected && { backgroundColor: isNeutralDark ? palette.accentFill : '#1E3A8A' },
                  ]}
                  onPress={() => onSelectBarangay(item)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.modalListItemText,
                      isSelected && styles.modalListItemTextActive,
                      isDarkMode && {
                        color: isSelected
                          ? isNeutralDark
                            ? palette.accentText
                            : '#FFFFFF'
                          : palette.text,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                  {isSelected && (
                    <CircleCheck
                      size={18}
                      color={isDarkMode ? (isNeutralDark ? palette.accentText : '#FFFFFF') : '#0284C7'}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
