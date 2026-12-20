import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { styles } from '../styles/VerifyCitizenScreen.styles';
import {
  AnimatedChevron,
  AnimatedDropdownMenu,
  triggerSelectionHaptic,
} from './AnimatedDropdown';
import {
  EDUCATIONAL_ATTAINMENT_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  OCCUPATION_OPTIONS,
} from './types';

export interface VerificationDemographicSectionProps {
  isDarkMode: boolean;
  dmCard: string;
  dmBorder: string;
  dmText: string;
  dmInputBg: string;
  dmInputText: string;
  employmentStatus: string;
  setEmploymentStatus: (v: string) => void;
  isEmploymentDropdownOpen: boolean;
  setIsEmploymentDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  occupation: string;
  setOccupation: (v: string) => void;
  isOccupationDropdownOpen: boolean;
  setIsOccupationDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  educationalAttainment: string;
  setEducationalAttainment: (v: string) => void;
  isEducationDropdownOpen: boolean;
  setIsEducationDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSeniorCitizen: boolean;
  isPwd: boolean;
  setIsPwd: React.Dispatch<React.SetStateAction<boolean>>;
  isSoloParent: boolean;
  setIsSoloParent: React.Dispatch<React.SetStateAction<boolean>>;
  sectorIdNumber: string;
  setSectorIdNumber: (v: string) => void;
  clearFieldError?: (key: string) => void;
}

export function VerificationDemographicSection({
  isDarkMode,
  dmCard,
  dmBorder,
  dmText,
  dmInputBg,
  dmInputText,
  employmentStatus,
  setEmploymentStatus,
  isEmploymentDropdownOpen,
  setIsEmploymentDropdownOpen,
  occupation,
  setOccupation,
  isOccupationDropdownOpen,
  setIsOccupationDropdownOpen,
  educationalAttainment,
  setEducationalAttainment,
  isEducationDropdownOpen,
  setIsEducationDropdownOpen,
  isSeniorCitizen,
  isPwd,
  setIsPwd,
  isSoloParent,
  setIsSoloParent,
  sectorIdNumber,
  setSectorIdNumber,
  clearFieldError,
}: VerificationDemographicSectionProps) {
  return (
    <>
      {/* SECTION HEADER: DEMOGRAPHIC INFORMATION */}
      <View style={{ marginTop: 18, marginBottom: 12, borderTopWidth: 1, borderTopColor: dmBorder, paddingTop: 16 }}>
        <Text style={[styles.cardTitle, { color: dmText, marginBottom: 4 }]}>
          Demographic Information
        </Text>
        <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
          City census and socioeconomic profile details
        </Text>
      </View>

      {/* 1. Employment Status Dropdown */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}>
          Employment Status *
        </Text>
        <TouchableOpacity
          style={[
            styles.dropdownTrigger,
            isEmploymentDropdownOpen && styles.dropdownTriggerActive,
            { backgroundColor: dmInputBg, borderColor: isEmploymentDropdownOpen ? '#0284C7' : dmBorder },
          ]}
          onPress={() => {
            triggerSelectionHaptic();
            setIsEmploymentDropdownOpen((prev) => !prev);
            setIsOccupationDropdownOpen(false);
            setIsEducationDropdownOpen(false);
          }}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.dropdownValueText,
              { color: employmentStatus ? dmText : '#94A3B8' },
            ]}
          >
            {employmentStatus || 'Select Employment Status'}
          </Text>
          <AnimatedChevron
            isOpen={isEmploymentDropdownOpen}
            size={20}
            color={isDarkMode ? '#94A3B8' : '#64748B'}
          />
        </TouchableOpacity>

        <AnimatedDropdownMenu
          isOpen={isEmploymentDropdownOpen}
          style={[
            styles.dropdownMenu,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          {EMPLOYMENT_STATUS_OPTIONS.map((item) => {
            const isSelected = employmentStatus === item;
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.dropdownOptionItem,
                  isSelected && styles.dropdownOptionItemActive,
                  isDarkMode && { borderBottomColor: '#152238' },
                  isDarkMode && isSelected && { backgroundColor: '#0369A1' },
                ]}
                onPress={() => {
                  triggerSelectionHaptic();
                  setEmploymentStatus(item);
                  setIsEmploymentDropdownOpen(false);
                }}
                activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      isSelected && styles.dropdownOptionTextActive,
                      isDarkMode && { color: isSelected ? '#FFFFFF' : '#E2E8F0' },
                    ]}
                  >
                    {item}
                  </Text>
                  {isSelected && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={18}
                      color={isDarkMode ? '#FFFFFF' : '#0284C7'}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
        </AnimatedDropdownMenu>
      </View>

      {/* 2. Occupation Dropdown */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}>
          Occupation / Field of Work *
        </Text>
        <TouchableOpacity
          style={[
            styles.dropdownTrigger,
            isOccupationDropdownOpen && styles.dropdownTriggerActive,
            { backgroundColor: dmInputBg, borderColor: isOccupationDropdownOpen ? '#0284C7' : dmBorder },
          ]}
          onPress={() => {
            triggerSelectionHaptic();
            setIsOccupationDropdownOpen((prev) => !prev);
            setIsEmploymentDropdownOpen(false);
            setIsEducationDropdownOpen(false);
          }}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.dropdownValueText,
              { color: occupation ? dmText : '#94A3B8' },
            ]}
          >
            {occupation || 'Select Occupation / Field of Work'}
          </Text>
          <AnimatedChevron
            isOpen={isOccupationDropdownOpen}
            size={20}
            color={isDarkMode ? '#94A3B8' : '#64748B'}
          />
        </TouchableOpacity>

        <AnimatedDropdownMenu
          isOpen={isOccupationDropdownOpen}
          style={[
            styles.dropdownMenu,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          {OCCUPATION_OPTIONS.map((item) => {
            const isSelected = occupation === item;
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.dropdownOptionItem,
                  isSelected && styles.dropdownOptionItemActive,
                  isDarkMode && { borderBottomColor: '#152238' },
                  isDarkMode && isSelected && { backgroundColor: '#0369A1' },
                ]}
                onPress={() => {
                  triggerSelectionHaptic();
                  setOccupation(item);
                  setIsOccupationDropdownOpen(false);
                }}
                activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      isSelected && styles.dropdownOptionTextActive,
                      isDarkMode && { color: isSelected ? '#FFFFFF' : '#E2E8F0' },
                    ]}
                  >
                    {item}
                  </Text>
                  {isSelected && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={18}
                      color={isDarkMode ? '#FFFFFF' : '#0284C7'}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
        </AnimatedDropdownMenu>
      </View>

      {/* 3. Educational Attainment Dropdown */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}>
          Educational Attainment *
        </Text>
        <TouchableOpacity
          style={[
            styles.dropdownTrigger,
            isEducationDropdownOpen && styles.dropdownTriggerActive,
            { backgroundColor: dmInputBg, borderColor: isEducationDropdownOpen ? '#0284C7' : dmBorder },
          ]}
          onPress={() => {
            triggerSelectionHaptic();
            setIsEducationDropdownOpen((prev) => !prev);
            setIsEmploymentDropdownOpen(false);
            setIsOccupationDropdownOpen(false);
          }}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.dropdownValueText,
              { color: educationalAttainment ? dmText : '#94A3B8' },
            ]}
          >
            {educationalAttainment || 'Select Educational Attainment'}
          </Text>
          <AnimatedChevron
            isOpen={isEducationDropdownOpen}
            size={20}
            color={isDarkMode ? '#94A3B8' : '#64748B'}
          />
        </TouchableOpacity>

        <AnimatedDropdownMenu
          isOpen={isEducationDropdownOpen}
          style={[
            styles.dropdownMenu,
            isDarkMode && { backgroundColor: '#1C2541', borderColor: '#3A506B' },
          ]}
        >
          {EDUCATIONAL_ATTAINMENT_OPTIONS.map((item) => {
            const isSelected = educationalAttainment === item;
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.dropdownOptionItem,
                  isSelected && styles.dropdownOptionItemActive,
                  isDarkMode && { borderBottomColor: '#152238' },
                  isDarkMode && isSelected && { backgroundColor: '#0369A1' },
                ]}
                onPress={() => {
                  triggerSelectionHaptic();
                  setEducationalAttainment(item);
                  setIsEducationDropdownOpen(false);
                }}
                activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      isSelected && styles.dropdownOptionTextActive,
                      isDarkMode && { color: isSelected ? '#FFFFFF' : '#E2E8F0' },
                    ]}
                  >
                    {item}
                  </Text>
                  {isSelected && (
                    <IconSymbol
                      name="checkmark.circle.fill"
                      size={18}
                      color={isDarkMode ? '#FFFFFF' : '#0284C7'}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
        </AnimatedDropdownMenu>
      </View>

      {/* Citizen Sector & Special ID Classification (Optional) */}
      <View
        style={{
          marginTop: 4,
          marginBottom: 16,
          padding: 14,
          borderRadius: 14,
          backgroundColor: isDarkMode ? '#152238' : '#F8FAFC',
          borderWidth: 1,
          borderColor: dmBorder,
        }}
      >
        <Text style={[styles.inputLabel, { color: dmText, marginBottom: 4 }]}>
          Citizen Sector & Special ID Classification (Optional)
        </Text>
        <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B', marginBottom: 12 }}>
          Select applicable sector privileges for your Digital Citizen ID card.
        </Text>

        {isSeniorCitizen && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: isDarkMode ? '#172554' : '#EFF6FF',
              borderWidth: 1,
              borderColor: isDarkMode ? '#1D4ED8' : '#BFDBFE',
              marginBottom: 10,
            }}
          >
            <IconSymbol name="checkmark.seal.fill" size={16} color={isDarkMode ? '#60A5FA' : '#2563EB'} />
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                fontWeight: '700',
                color: isDarkMode ? '#93C5FD' : '#1D4ED8',
              }}
            >
              Senior Citizen (60+ — Eligible for OSCA ID)
            </Text>
          </View>
        )}

        <View style={styles.selectionGrid}>
          <TouchableOpacity
            style={[
              styles.chipItem,
              isPwd && { backgroundColor: '#FFF7ED', borderColor: '#EA580C' },
              isDarkMode && {
                backgroundColor: isPwd ? '#7C2D12' : '#1C2541',
                borderColor: isPwd ? '#EA580C' : dmBorder,
              },
            ]}
            onPress={() => setIsPwd((prev) => !prev)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.chipText,
                isPwd && { color: '#C2410C', fontWeight: '700' },
                isDarkMode && { color: isPwd ? '#FDBA74' : '#CBD5E1' },
              ]}
            >
              Person with Disability (PWD)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chipItem,
              isSoloParent && { backgroundColor: '#F5F3FF', borderColor: '#7C3AED' },
              isDarkMode && {
                backgroundColor: isSoloParent ? '#4C1D95' : '#1C2541',
                borderColor: isSoloParent ? '#7C3AED' : dmBorder,
              },
            ]}
            onPress={() => setIsSoloParent((prev) => !prev)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.chipText,
                isSoloParent && { color: '#6D28D9', fontWeight: '700' },
                isDarkMode && { color: isSoloParent ? '#DDD6FE' : '#CBD5E1' },
              ]}
            >
              Solo Parent
            </Text>
          </TouchableOpacity>
        </View>

        {(isPwd || isSoloParent || isSeniorCitizen) && (
          <View style={{ marginTop: 12 }}>
            <Text style={[styles.inputLabel, { color: isDarkMode ? '#CBD5E1' : '#334155' }]}>
              Existing OSCA / PWD / Solo Parent ID Number (Optional)
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF', color: dmInputText, borderColor: dmBorder },
              ]}
              placeholder="e.g. OSCA-12345 / PWD-67890"
              placeholderTextColor="#94A3B8"
              value={sectorIdNumber}
              onChangeText={setSectorIdNumber}
            />
            <Text style={{ fontSize: 11.5, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 6 }}>
              You may upload your supporting OSCA, PWD, or Solo Parent ID as your valid ID on Step 3.
            </Text>
          </View>
        )}
      </View>
    </>
  );
}
