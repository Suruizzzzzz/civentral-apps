import React from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import {
  PartnerSchoolLookupItem,
  ScholarshipRequiredDocument,
} from '../api/ScholarshipProgramApi';
import { SelectedFileState } from './Step5DocumentUploads';
import { styles } from '../styles/NewApplicantApplication.styles';

export interface Step6VideoDeclarationProps {
  programName?: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  verifiedFullName: string;
  email: string;
  phoneDigits: string;
  formatPhoneNumber: (digits: string) => string;
  isVerifiedCitizen: boolean;
  citizenVerificationData: any;
  residentialAddress: string;
  institutionName: string;
  selectedPartnerSchool: PartnerSchoolLookupItem | null | undefined;
  courseProgram: string;
  yearLevel: string;
  requiredDocsList: ScholarshipRequiredDocument[];
  files: Record<string, SelectedFileState | undefined>;
  isDeclarationChecked: boolean;
  setIsDeclarationChecked: (val: boolean) => void;
  isFormValid: boolean;
  isSubmitting: boolean;
  isSlowConnection?: boolean;
  submitError?: string | null;
  isDarkMode: boolean;
  insets: { bottom: number; top: number; left: number; right: number };
  onEditDetails: () => void;
  onEditAcademic: () => void;
  onEditDocuments: () => void;
  onBack: () => void;
  onSubmitPress: () => void;
}

export function Step6VideoDeclaration({
  programName,
  firstName,
  middleName,
  lastName,
  suffix,
  verifiedFullName,
  email,
  phoneDigits,
  formatPhoneNumber,
  isVerifiedCitizen,
  citizenVerificationData,
  residentialAddress,
  institutionName,
  selectedPartnerSchool,
  courseProgram,
  yearLevel,
  requiredDocsList,
  files,
  isDeclarationChecked,
  setIsDeclarationChecked,
  isFormValid,
  isSubmitting,
  isSlowConnection = false,
  submitError = null,
  isDarkMode,
  insets,
  onEditDetails,
  onEditAcademic,
  onEditDocuments,
  onBack,
  onSubmitPress,
}: Step6VideoDeclarationProps) {
  const applicantName =
    [firstName.trim(), middleName.trim(), lastName.trim(), suffix.trim()]
      .filter(Boolean)
      .join(' ') || verifiedFullName;

  const normalizedCitizenId = citizenVerificationData?.citizen_id_number
    ? String(citizenVerificationData.citizen_id_number).replace(/^CAL-/i, 'CIV-')
    : null;

  const cardStyle = [
    styles.sectionCard,
    isDarkMode && { backgroundColor: '#1E293B', borderColor: '#334155' },
  ];

  const dividerColor = isDarkMode ? '#334155' : '#E2E8F0';
  const labelColor = isDarkMode ? '#94A3B8' : '#64748B';
  const valueColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const editLinkColor = isDarkMode ? '#BFDBFE' : '#1E3A8A';

  return (
    <View style={{ gap: 14 }}>
      {/* STEP 4 HEADER */}
      <View style={cardStyle}>
        <View style={styles.stepHeaderRow}>
          <Text style={[styles.sectionTitle, isDarkMode && { color: '#F8FAFC' }, { marginBottom: 0 }]}>
            Final Verification
          </Text>
          <View style={[styles.stepProgressBadge, isDarkMode && { backgroundColor: '#1E3A8A' }]}>
            <Text style={[styles.stepProgressBadgeText, isDarkMode && { color: '#BFDBFE' }]}>
              Step 4 of 4
            </Text>
          </View>
        </View>
        <Text style={[styles.sectionSubtitle, isDarkMode && { color: '#94A3B8' }, { marginBottom: 0 }]}>
          Review your personal, academic, and document details below before submitting your application.
        </Text>
      </View>

      {/* UNIFIED REVIEW CARD: APPLICANT + ACADEMIC + ATTACHMENTS */}
      <View style={cardStyle}>
        {/* SECTION 1: APPLICANT & RESIDENCY */}
        <View style={{ paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: dividerColor }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: valueColor }}>
              Applicant & Residency
            </Text>
            {!isVerifiedCitizen ? (
              <TouchableOpacity
                onPress={onEditDetails}
                disabled={isSubmitting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={isSubmitting ? { opacity: 0.4 } : undefined}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: editLinkColor }}>Edit</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={{ gap: 7 }}>
            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, { color: labelColor }]}>Name:</Text>
              <Text style={[styles.reviewValue, { color: valueColor }]}>{applicantName}</Text>
            </View>
            {email ? (
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: labelColor }]}>Email:</Text>
                <Text style={[styles.reviewValue, { color: valueColor }]}>{email}</Text>
              </View>
            ) : null}
            {phoneDigits ? (
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: labelColor }]}>Mobile:</Text>
                <Text style={[styles.reviewValue, { color: valueColor }]}>{`+63 ${formatPhoneNumber(phoneDigits)}`}</Text>
              </View>
            ) : null}
            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, { color: labelColor }]}>Citizen ID:</Text>
              <Text style={[styles.reviewValue, { color: valueColor }]}>
                {isVerifiedCitizen ? normalizedCitizenId || 'Verified Resident' : 'Unverified'}
              </Text>
            </View>
            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, { color: labelColor }]}>Address:</Text>
              <Text style={[styles.reviewValue, { color: valueColor }]} numberOfLines={2}>
                {residentialAddress || 'None provided'}
              </Text>
            </View>
          </View>
        </View>

        {/* SECTION 2: ACADEMIC & PROGRAM */}
        <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: dividerColor }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: valueColor }}>
              Academic & Program
            </Text>
            <TouchableOpacity
              onPress={onEditAcademic}
              disabled={isSubmitting}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={isSubmitting ? { opacity: 0.4 } : undefined}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: editLinkColor }}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 7 }}>
            {programName ? (
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: labelColor }]}>Program:</Text>
                <Text style={[styles.reviewValue, { color: valueColor }]}>{programName}</Text>
              </View>
            ) : null}
            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, { color: labelColor }]}>School:</Text>
              <Text style={[styles.reviewValue, { color: valueColor }]}>
                {institutionName}
                {selectedPartnerSchool ? ' (Partner School)' : ''}
              </Text>
            </View>
            {courseProgram ? (
              <View style={styles.reviewRow}>
                <Text style={[styles.reviewLabel, { color: labelColor }]}>Strand / Course:</Text>
                <Text style={[styles.reviewValue, { color: valueColor }]}>{courseProgram}</Text>
              </View>
            ) : null}
            <View style={styles.reviewRow}>
              <Text style={[styles.reviewLabel, { color: labelColor }]}>Year Level:</Text>
              <Text style={[styles.reviewValue, { color: valueColor }]}>{yearLevel}</Text>
            </View>
          </View>
        </View>

        {/* SECTION 3: ATTACHMENTS */}
        <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: dividerColor }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: valueColor }}>
              Attachments
            </Text>
            <TouchableOpacity
              onPress={onEditDocuments}
              disabled={isSubmitting}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={isSubmitting ? { opacity: 0.4 } : undefined}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: editLinkColor }}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 8 }}>
            {requiredDocsList.map((doc) => {
              const key = doc.program_document_id
                ? `doc_${doc.program_document_id}`
                : `doc_${doc.document_requirement_id}`;
              const file = files[key];
              return (
                <View
                  key={key}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingVertical: 8,
                    paddingHorizontal: 10,
                    borderRadius: 10,
                    backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: dividerColor,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: valueColor, lineHeight: 18 }}>
                      {doc.document_name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="middle"
                      style={{ fontSize: 11.5, color: labelColor, marginTop: 2 }}
                    >
                      {file?.name || 'No file attached'}
                    </Text>
                  </View>
                  <Badge
                    label={file ? 'Attached' : 'Missing'}
                    variant={file ? 'success' : 'warning'}
                  />
                </View>
              );
            })}
          </View>
        </View>

        {/* SECTION 4: DECLARATION + FOOTER ACTIONS INSIDE CARD */}
        <View style={{ paddingTop: 14, gap: 12 }}>
          <TouchableOpacity
            style={{
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: isDeclarationChecked
                ? isDarkMode
                  ? '#BFDBFE'
                  : '#1E3A8A'
                : dividerColor,
              backgroundColor: isDeclarationChecked
                ? isDarkMode
                  ? '#0F243A'
                  : '#F0F9FF'
                : isDarkMode
                  ? '#0F172A'
                  : '#F8FAFC',
            }}
            onPress={() => !isSubmitting && setIsDeclarationChecked(!isDeclarationChecked)}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <Ionicons
                name={isDeclarationChecked ? 'checkbox' : 'square-outline'}
                size={21}
                color={
                  isDeclarationChecked
                    ? isDarkMode
                      ? '#BFDBFE'
                      : '#1E3A8A'
                    : isDarkMode
                      ? '#64748B'
                      : '#94A3B8'
                }
              />
              <Text style={{ fontSize: 13, color: isDarkMode ? '#CBD5E1' : '#334155', flex: 1, lineHeight: 19 }}>
                I confirm that all information and uploaded documents are accurate and authentic
              </Text>
            </View>
          </TouchableOpacity>

          {submitError ? (
            <View
              style={{
                padding: 12,
                borderRadius: 10,
                backgroundColor: isDarkMode ? '#450A0A' : '#FEF2F2',
                borderWidth: 1,
                borderColor: isDarkMode ? '#991B1B' : '#FECACA',
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <IconSymbol name="exclamationmark.triangle.fill" size={16} color={isDarkMode ? '#FCA5A5' : '#DC2626'} />
              <Text style={{ flex: 1, fontSize: 12.5, color: isDarkMode ? '#FECACA' : '#991B1B', lineHeight: 18 }}>
                {submitError}
              </Text>
            </View>
          ) : null}

          <View style={[styles.wizardNavRow, { marginTop: 4, paddingBottom: Math.max(12, insets.bottom + 4) }]}>
            <TouchableOpacity
              style={[
                styles.wizardBackBtn,
                isDarkMode && { backgroundColor: '#0F172A', borderColor: '#334155' },
                isSubmitting && { opacity: 0.5 },
              ]}
              onPress={onBack}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              <IconSymbol name="chevron.left" size={14} color={isDarkMode ? '#F8FAFC' : '#475569'} />
              <Text style={[styles.wizardBackBtnText, isDarkMode && { color: '#F8FAFC' }]}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.wizardNextBtn,
                (!isFormValid || isSubmitting) && styles.wizardNextBtnDisabled,
              ]}
              onPress={onSubmitPress}
              disabled={!isFormValid || isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.wizardNextBtnText}>Submitting application...</Text>
                </View>
              ) : (
                <Text style={styles.wizardNextBtnText}>Submit Application</Text>
              )}
            </TouchableOpacity>
          </View>

          {isSubmitting && isSlowConnection ? (
            <Text style={{ fontSize: 12, color: isDarkMode ? '#FBBF24' : '#B45309', textAlign: 'center', lineHeight: 17 }}>
              Slow connection detected — still uploading your documents, please keep this screen open.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
