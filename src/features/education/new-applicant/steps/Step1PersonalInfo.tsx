import React from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowRight, Check, ChevronDown, CircleCheck, Info, X } from 'lucide-react-native';
import { formatDate } from '@/src/utils/dateUtils';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface Step1PersonalInfoProps {
  email: string;
  setEmail: (val: string) => void;
  phoneDigits: string;
  handlePhoneChange: (val: string) => void;
  formatPhoneNumber: (val: string) => string;
  firstName: string;
  setFirstName: (val: string) => void;
  middleName: string;
  setMiddleName: (val: string) => void;
  noMiddleName: boolean;
  setNoMiddleName: React.Dispatch<React.SetStateAction<boolean>>;
  lastName: string;
  setLastName: (val: string) => void;
  suffix: string;
  residentialAddress: string;
  setResidentialAddress: (val: string) => void;
  isVerifiedCitizen: boolean;
  citizenVerificationData: any;
  isVerificationLoading: boolean;
  isNoticeDismissed: boolean;
  setIsNoticeDismissed: (val: boolean) => void;
  isSubmitting: boolean;
  isDarkMode: boolean;
  insets: { bottom: number; top: number; left: number; right: number };
  onNext: () => void;
  onOpenSuffixModal: () => void;
  onNavigateVerifyCitizen: () => void;
}

export function Step1PersonalInfo({
  email,
  setEmail,
  phoneDigits,
  handlePhoneChange,
  formatPhoneNumber,
  firstName,
  setFirstName,
  middleName,
  setMiddleName,
  noMiddleName,
  setNoMiddleName,
  lastName,
  setLastName,
  suffix,
  residentialAddress,
  setResidentialAddress,
  isVerifiedCitizen,
  citizenVerificationData,
  isVerificationLoading,
  isNoticeDismissed,
  setIsNoticeDismissed,
  isSubmitting,
  isDarkMode,
  insets,
  onNext,
  onOpenSuffixModal,
  onNavigateVerifyCitizen,
}: Step1PersonalInfoProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, elevated, primaryBtn, primaryBtnText, badge, badgeText } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  const normalizedCitizenId = citizenVerificationData?.citizen_id_number
    ? String(citizenVerificationData.citizen_id_number).replace(/^CAL-/i, 'CIV-')
    : null;

  const lockedFieldStyle = [
    styles.lockedInputContainer,
    {
      backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#0F172A') : '#F8FAFC',
      borderColor: resolvedDark ? (isNeutralDark ? palette.border : '#334155') : '#E2E8F0',
    },
  ];
  const inputDark = resolvedDark
    ? isNeutralDark
      ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
      : { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' }
    : undefined;

  return (
    <View style={{ paddingTop: 4 }}>
      <View style={[styles.stepHeaderRow, { marginBottom: 14 }]}>
        <Text style={[styles.sectionTitle, resolvedDark && { color: palette.text }, { marginBottom: 0 }]}>
          Personal & Identity Information
        </Text>
        <View style={[styles.stepProgressBadge, resolvedDark && (isNeutralDark ? badge : { backgroundColor: '#1E3A8A' })]}>
          <Text style={[styles.stepProgressBadgeText, resolvedDark && (isNeutralDark ? badgeText : { color: '#BFDBFE' })]}>
            Step 1 of 4
          </Text>
        </View>
      </View>

      {isVerifiedCitizen ? (
        <View
          style={{
            backgroundColor: resolvedDark ? (isNeutralDark ? palette.accentSurface : '#0F172A') : '#EFF6FF',
            borderWidth: 1,
            borderColor: resolvedDark ? (isNeutralDark ? palette.accentBorder : '#1E3A8A') : '#BFDBFE',
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            marginBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <CircleCheck size={16} color={palette.accent} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: palette.text }}>
              Verified Resident
            </Text>
          </View>
          {normalizedCitizenId ? (
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent, fontVariant: ['tabular-nums'] }}>
              {normalizedCitizenId}
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          {/* UNVERIFIED NOTICE */}
          {!isVerificationLoading && !isNoticeDismissed ? (
            <View
              style={[
                styles.unverifiedTipBanner,
                resolvedDark &&
                  (isNeutralDark
                    ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
                    : { backgroundColor: '#1E293B', borderColor: '#1E3A8A' }),
              ]}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <Info size={18} color={palette.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.unverifiedTipText, resolvedDark && { color: isNeutralDark ? palette.text : '#EFF6FF' }]}>
                    Tip: Verify your Citizen ID to auto-fill details and speed up scholarship processing.
                  </Text>
                  <TouchableOpacity
                    onPress={onNavigateVerifyCitizen}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.unverifiedTipLink, resolvedDark && { color: palette.accent }]}>
                      Verify as Citizen Now →
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsNoticeDismissed(true)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ padding: 4 }}
              >
                <X size={14} color={resolvedDark ? palette.textMuted : '#64748B'} />
              </TouchableOpacity>
            </View>
          ) : null}
        </>
      )}

      {/* INDIVIDUAL FORM INPUT FIELDS */}
      {/* 1. EMAIL ADDRESS */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Email Address
        </Text>
        {isVerifiedCitizen ? (
          <View style={lockedFieldStyle}>
            <TextInput
              style={[
                styles.lockedTextInput,
                resolvedDark && { color: palette.text },
              ]}
              value={email}
              editable={false}
            />
          </View>
        ) : (
          <TextInput
            style={[
              styles.textInput,
              inputDark,
            ]}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter email address"
            placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!isSubmitting}
          />
        )}
      </View>

      {/* 2. MOBILE PHONE NUMBER */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Mobile Phone Number
        </Text>
        <View
          style={[
            styles.phoneInputContainer,
            isVerifiedCitizen && {
              backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#0F172A') : '#F8FAFC',
              borderColor: resolvedDark ? (isNeutralDark ? palette.border : '#334155') : '#E2E8F0',
            },
            resolvedDark && !isVerifiedCitizen && inputDark,
          ]}
        >
          <View
            style={[
              styles.phonePrefixBox,
              resolvedDark && {
                backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B',
                borderRightColor: isNeutralDark ? palette.border : '#334155',
              },
            ]}
          >
            <Text style={{ fontSize: 16 }}>🇵🇭</Text>
            <Text style={[styles.phonePrefixText, resolvedDark && { color: palette.textSecondary }]}>+63</Text>
          </View>
          <TextInput
            style={[
              styles.phoneTextInput,
              resolvedDark && { color: palette.text },
              isVerifiedCitizen && styles.lockedTextInput,
              isVerifiedCitizen && resolvedDark && { color: palette.text },
            ]}
            placeholder="9XX XXX XXXX"
            placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
            value={formatPhoneNumber(phoneDigits)}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
            maxLength={12}
            autoCapitalize="none"
            editable={!isVerifiedCitizen && !isSubmitting}
          />
        </View>
      </View>

      {/* 3. NAME FIELDS: FIRST NAME (flex: 2) + SUFFIX (flex: 1) */}
      <View style={styles.inputGroup}>
        <View style={styles.rowFields}>
          <View style={styles.firstNameContainer}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              {isVerifiedCitizen ? 'First Name' : 'First Name *'}
            </Text>
            {isVerifiedCitizen ? (
              <View style={lockedFieldStyle}>
                <TextInput
                  style={[
                    styles.lockedTextInput,
                    resolvedDark && { color: palette.text },
                  ]}
                  value={firstName}
                  editable={false}
                />
              </View>
            ) : (
              <TextInput
                style={[
                  styles.textInput,
                  inputDark,
                ]}
                placeholder="First Name *"
                placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                maxLength={50}
                editable={!isSubmitting}
              />
            )}
          </View>
          <View style={styles.suffixContainer}>
            <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
              Suffix
            </Text>
            {isVerifiedCitizen ? (
              <View style={lockedFieldStyle}>
                <TextInput
                  style={[
                    styles.lockedTextInput,
                    resolvedDark && { color: palette.text },
                  ]}
                  value={suffix || 'None'}
                  editable={false}
                />
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.suffixSelectBtn,
                  resolvedDark && inputDark,
                ]}
                onPress={onOpenSuffixModal}
                disabled={isSubmitting}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.suffixSelectText,
                    resolvedDark && { color: palette.text },
                    !suffix && { color: resolvedDark ? palette.textMuted : '#94A3B8' },
                  ]}
                >
                  {suffix || 'Suffix'}
                </Text>
                <ChevronDown
                  size={13}
                  color={resolvedDark ? palette.textMuted : '#64748B'}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* 4. MIDDLE NAME + CHECKBOX */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Middle Name
        </Text>
        {isVerifiedCitizen ? (
          <View style={lockedFieldStyle}>
            <TextInput
              style={[
                styles.lockedTextInput,
                resolvedDark && { color: palette.text },
              ]}
              value={middleName || 'No Middle Name'}
              editable={false}
            />
          </View>
        ) : (
          <>
            <TextInput
              style={[
                styles.textInput,
                noMiddleName && [
                  styles.verifiedLockedField,
                  resolvedDark && {
                    backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B80',
                    borderColor: isNeutralDark ? palette.border : '#334155',
                  },
                ],
                resolvedDark && !noMiddleName && inputDark,
                noMiddleName && { color: resolvedDark ? palette.textMuted : '#94A3B8' },
              ]}
              placeholder="Middle Name"
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              value={noMiddleName ? '' : middleName}
              onChangeText={setMiddleName}
              editable={!noMiddleName && !isSubmitting}
              autoCapitalize="words"
              maxLength={50}
            />
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => {
                if (isSubmitting) return;
                setNoMiddleName((prev) => !prev);
                if (!noMiddleName) setMiddleName('');
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.checkbox,
                  noMiddleName && styles.checkboxChecked,
                  resolvedDark && {
                    backgroundColor: noMiddleName
                      ? palette.accentFill
                      : isNeutralDark
                        ? palette.bg
                        : '#0F172A',
                    borderColor: noMiddleName
                      ? palette.accentFill
                      : isNeutralDark
                        ? palette.border
                        : '#334155',
                  },
                ]}
              >
                {noMiddleName ? <Check size={12} color={palette.accentText} /> : null}
              </View>
              <Text style={[styles.checkboxLabel, resolvedDark && { color: palette.textMuted }]}>
                I have no middle name
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* 5. LAST NAME */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          {isVerifiedCitizen ? 'Last Name' : 'Last Name *'}
        </Text>
        {isVerifiedCitizen ? (
          <View style={lockedFieldStyle}>
            <TextInput
              style={[
                styles.lockedTextInput,
                resolvedDark && { color: palette.text },
              ]}
              value={lastName}
              editable={false}
            />
          </View>
        ) : (
          <TextInput
            style={[
              styles.textInput,
              inputDark,
            ]}
            placeholder="Last Name *"
            placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
            value={lastName}
            onChangeText={setLastName}
            autoCapitalize="words"
            maxLength={50}
            editable={!isSubmitting}
          />
        )}
      </View>

      {/* DEMOGRAPHICS GRID (Verified Citizens only) */}
      {isVerifiedCitizen ? (
        <View style={[styles.demographicsRow, { marginBottom: 16 }]}>
          <View style={styles.demographicItem}>
            <Text style={[styles.demographicLabel, resolvedDark && { color: palette.textMuted }]}>
              Sex / Gender
            </Text>
            <View
              style={[
                styles.demographicBox,
                resolvedDark
                  ? {
                      backgroundColor: isNeutralDark ? elevated.backgroundColor : '#0F172A',
                      borderColor: isNeutralDark ? palette.border : '#334155',
                    }
                  : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
              ]}
            >
              <Text style={[styles.demographicValue, resolvedDark && { color: palette.text }]}>
                {citizenVerificationData?.gender || citizenVerificationData?.sex || 'N/A'}
              </Text>
            </View>
          </View>

          <View style={styles.demographicItem}>
            <Text style={[styles.demographicLabel, resolvedDark && { color: palette.textMuted }]}>
              Date of Birth
            </Text>
            <View
              style={[
                styles.demographicBox,
                resolvedDark
                  ? {
                      backgroundColor: isNeutralDark ? elevated.backgroundColor : '#0F172A',
                      borderColor: isNeutralDark ? palette.border : '#334155',
                    }
                  : { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
              ]}
            >
              <Text style={[styles.demographicValue, resolvedDark && { color: palette.text }]}>
                {(() => {
                  const dob = citizenVerificationData?.birthdate || citizenVerificationData?.birth_date;
                  const formatted = formatDate(dob);
                  return formatted === '—' ? 'N/A' : formatted;
                })()}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* 6. RESIDENTIAL ADDRESS */}
      <View style={[styles.inputGroup, { marginBottom: 6 }]}>
        <Text style={[styles.inputLabel, { marginBottom: 6 }, resolvedDark && { color: palette.text }]}>
          {isVerifiedCitizen ? 'Residential Address' : 'Residential Address *'}
        </Text>
        {isVerifiedCitizen ? (
          <View style={lockedFieldStyle.length ? [styles.lockedAddressContainer, lockedFieldStyle[1]] : styles.lockedAddressContainer}>
            <TextInput
              style={[
                styles.lockedTextInput,
                { minHeight: 44, textAlignVertical: 'top' },
                resolvedDark && { color: palette.text },
              ]}
              value={residentialAddress}
              editable={false}
              multiline={true}
            />
          </View>
        ) : (
          <>
            <TextInput
              style={[
                styles.textInput,
                { minHeight: 52, textAlignVertical: 'top', paddingTop: 10 },
                inputDark,
              ]}
              value={residentialAddress}
              onChangeText={setResidentialAddress}
              placeholder="Enter complete residential address (Street, Barangay, City)..."
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              autoCapitalize="words"
              multiline={true}
              editable={!isSubmitting}
            />
            <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B', marginTop: 4 }}>
              Enter complete residential address (e.g. Street, Barangay, City).
            </Text>
          </>
        )}
      </View>

      {/* STEP 1 NAVIGATION BUTTON */}
      <View style={[styles.wizardNavRow, { paddingBottom: 16 }]}>
        <TouchableOpacity
          style={[styles.wizardNextBtnFull, isNeutralDark && primaryBtn, { height: 48, borderRadius: 12, gap: 8 }]}
          onPress={onNext}
          activeOpacity={0.85}
        >
          <Text style={[styles.wizardNextBtnText, isNeutralDark && primaryBtnText]}>Continue</Text>
          <ArrowRight size={18} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
