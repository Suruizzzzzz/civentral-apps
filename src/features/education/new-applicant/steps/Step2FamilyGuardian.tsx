import React from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface Step2FamilyGuardianProps {
  guardianName?: string;
  setGuardianName?: (val: string) => void;
  guardianRelationship?: string;
  setGuardianRelationship?: (val: string) => void;
  guardianContact?: string;
  setGuardianContact?: (val: string) => void;
  guardianOccupation?: string;
  setGuardianOccupation?: (val: string) => void;
  emergencyContactName?: string;
  setEmergencyContactName?: (val: string) => void;
  emergencyContactPhone?: string;
  setEmergencyContactPhone?: (val: string) => void;
  numberOfSiblings?: string;
  setNumberOfSiblings?: (val: string) => void;
  isSubmitting?: boolean;
  isDarkMode: boolean;
  insets?: { bottom: number; top: number; left: number; right: number };
  onBack?: () => void;
  onNext?: () => void;
}

export function Step2FamilyGuardian({
  guardianName = '',
  setGuardianName,
  guardianRelationship = '',
  setGuardianRelationship,
  guardianContact = '',
  setGuardianContact,
  guardianOccupation = '',
  setGuardianOccupation,
  emergencyContactName = '',
  setEmergencyContactName,
  emergencyContactPhone = '',
  setEmergencyContactPhone,
  numberOfSiblings = '',
  setNumberOfSiblings,
  isSubmitting = false,
  isDarkMode,
  insets,
  onBack,
  onNext,
}: Step2FamilyGuardianProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText, badge, badgeText } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  const inputDark = resolvedDark
    ? isNeutralDark
      ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
      : { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' }
    : undefined;

  return (
    <View style={[styles.sectionCard, resolvedDark && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' })]}>
      <View style={styles.stepHeaderRow}>
        <Text style={[styles.sectionTitle, resolvedDark && { color: palette.text }, { marginBottom: 0 }]}>
          Family & Guardian Information
        </Text>
        <View style={[styles.stepProgressBadge, resolvedDark && (isNeutralDark ? badge : { backgroundColor: '#1E3A8A' })]}>
          <Text style={[styles.stepProgressBadgeText, resolvedDark && (isNeutralDark ? badgeText : { color: '#BFDBFE' })]}>
            Family Roster
          </Text>
        </View>
      </View>
      <Text style={[styles.sectionSubtitle, resolvedDark && { color: palette.textMuted }]}>
        Provide your primary parent or guardian information and emergency contact.
      </Text>

      {/* 1. GUARDIAN FULL NAME */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Parent / Guardian Full Name
        </Text>
        <TextInput
          style={[
            styles.textInput,
            inputDark,
          ]}
          value={guardianName}
          onChangeText={setGuardianName}
          placeholder="e.g. Maria Santos Dela Cruz"
          placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
          autoCapitalize="words"
          editable={!isSubmitting}
        />
      </View>

      {/* 2. RELATIONSHIP & CONTACT */}
      <View style={styles.inputGroup}>
        <View style={styles.rowFields}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              Relationship
            </Text>
            <TextInput
              style={[
                styles.textInput,
                inputDark,
              ]}
              value={guardianRelationship}
              onChangeText={setGuardianRelationship}
              placeholder="e.g. Mother / Father"
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              autoCapitalize="words"
              editable={!isSubmitting}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              Contact Number
            </Text>
            <TextInput
              style={[
                styles.textInput,
                inputDark,
              ]}
              value={guardianContact}
              onChangeText={setGuardianContact}
              placeholder="09XX XXX XXXX"
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              keyboardType="phone-pad"
              maxLength={15}
              editable={!isSubmitting}
            />
          </View>
        </View>
      </View>

      {/* 3. OCCUPATION */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Occupation / Employment
        </Text>
        <TextInput
          style={[
            styles.textInput,
            inputDark,
          ]}
          value={guardianOccupation}
          onChangeText={setGuardianOccupation}
          placeholder="e.g. Self-Employed / Employee / Homemaker"
          placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
          autoCapitalize="words"
          editable={!isSubmitting}
        />
      </View>

      {/* 4. EMERGENCY CONTACT PERSON & NUMBER */}
      <View style={styles.inputGroup}>
        <View style={styles.rowFields}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              Emergency Contact Person
            </Text>
            <TextInput
              style={[
                styles.textInput,
                inputDark,
              ]}
              value={emergencyContactName}
              onChangeText={setEmergencyContactName}
              placeholder="Contact Name"
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              autoCapitalize="words"
              editable={!isSubmitting}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              Emergency Phone
            </Text>
            <TextInput
              style={[
                styles.textInput,
                inputDark,
              ]}
              value={emergencyContactPhone}
              onChangeText={setEmergencyContactPhone}
              placeholder="09XX XXX XXXX"
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              keyboardType="phone-pad"
              maxLength={15}
              editable={!isSubmitting}
            />
          </View>
        </View>
      </View>

      {/* 5. NUMBER OF SIBLINGS */}
      <View style={[styles.inputGroup, { marginBottom: 6 }]}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Number of Dependent Siblings / Household Members
        </Text>
        <TextInput
          style={[
            styles.textInput,
            inputDark,
          ]}
          value={numberOfSiblings}
          onChangeText={setNumberOfSiblings}
          placeholder="e.g. 2"
          placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
          keyboardType="numeric"
          maxLength={3}
          editable={!isSubmitting}
        />
      </View>

      {/* NAVIGATION BUTTONS (when rendered in wizard flow) */}
      {(onBack || onNext) && (
        <View style={[styles.wizardNavRow, { paddingBottom: Math.max(32, (insets?.bottom || 0) + 16) }]}>
          {onBack && (
            <TouchableOpacity
              style={[styles.wizardBackBtn, resolvedDark && (isNeutralDark ? elevated : { backgroundColor: '#1E293B', borderColor: '#334155' })]}
              onPress={onBack}
              activeOpacity={0.8}
            >
              <ChevronLeft size={14} color={resolvedDark ? palette.text : '#475569'} />
              <Text style={[styles.wizardBackBtnText, resolvedDark && { color: palette.text }]}>Back</Text>
            </TouchableOpacity>
          )}

          {onNext && (
            <TouchableOpacity
              style={[styles.wizardNextBtn, isNeutralDark && primaryBtn, { gap: 8 }]}
              onPress={onNext}
              activeOpacity={0.8}
            >
              <Text style={[styles.wizardNextBtnText, isNeutralDark && primaryBtnText]}>Continue</Text>
              <ArrowRight size={18} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}
