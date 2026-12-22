import React from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  studentIdLrn?: string;
  gwa?: string;
  gradingScale?: 'point' | 'percentage';
  unitsEnrolled?: string;
  enrollmentType?: string;
  noFailingGradesDeclared?: boolean;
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

interface ReceiptRowProps {
  label: string;
  value: string;
  labelColor: string;
  valueColor: string;
  hairlineColor: string;
  isLast?: boolean;
  numberOfLines?: number;
}

function ReceiptRow({
  label,
  value,
  labelColor,
  valueColor,
  hairlineColor,
  isLast = false,
  numberOfLines = 2,
}: ReceiptRowProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
        paddingVertical: 9,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: hairlineColor,
      }}
    >
      <Text style={{ fontSize: 13, color: labelColor, fontWeight: '500', lineHeight: 18 }}>
        {label}
      </Text>
      <Text
        style={{
          fontSize: 13.5,
          color: valueColor,
          fontWeight: '600',
          flex: 1,
          textAlign: 'right',
          lineHeight: 18,
        }}
        numberOfLines={numberOfLines}
      >
        {value}
      </Text>
    </View>
  );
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
  studentIdLrn,
  gwa,
  gradingScale = 'point',
  unitsEnrolled,
  enrollmentType,
  noFailingGradesDeclared = false,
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

  const surfaceColor = isDarkMode ? '#111827' : '#FFFFFF';
  const hairlineColor = isDarkMode ? '#1E293B' : '#F1F5F9';
  const labelColor = isDarkMode ? '#94A3B8' : '#64748B';
  const valueColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const accentColor = isDarkMode ? '#93C5FD' : '#1E3A8A';
  const iconBadgeBg = isDarkMode ? '#172554' : '#EFF6FF';
  const stripBg = isDarkMode ? '#1E293B' : '#F8FAFC';

  const sectionCardStyle = {
    backgroundColor: surfaceColor,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDarkMode ? 0 : 0.04,
    shadowRadius: 8,
    elevation: isDarkMode ? 0 : 1,
  };

  const gwaDisplay = gwa?.trim()
    ? `${gwa.trim()} (${gradingScale === 'percentage' ? '%' : '1.00–5.00'})`
    : null;
  const enrollmentDisplay = [
    enrollmentType?.trim() || null,
    unitsEnrolled?.trim() ? `${unitsEnrolled.trim()} units` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const applicantRows = [
    { label: 'Name', value: applicantName },
    ...(email ? [{ label: 'Email', value: email }] : []),
    ...(phoneDigits ? [{ label: 'Mobile', value: `+63 ${formatPhoneNumber(phoneDigits)}` }] : []),
    {
      label: 'Citizen ID',
      value: isVerifiedCitizen ? normalizedCitizenId || 'Verified Resident' : 'Unverified',
    },
    { label: 'Address', value: residentialAddress || 'None provided', numberOfLines: 2 },
  ];

  const academicRows = [
    ...(programName ? [{ label: 'Program', value: programName }] : []),
    {
      label: 'School',
      value: `${institutionName}${selectedPartnerSchool ? ' (Partner School)' : ''}`,
    },
    ...(courseProgram ? [{ label: 'Strand / Course', value: courseProgram }] : []),
    { label: 'Year Level', value: yearLevel },
    ...(studentIdLrn?.trim() ? [{ label: 'Student ID / LRN', value: studentIdLrn.trim() }] : []),
  ];

  return (
    <View style={{ paddingTop: 4, gap: 12 }}>
      {/* STEP 4 HEADER */}
      <View style={[styles.stepHeaderRow, { marginBottom: 2, paddingHorizontal: 2 }]}>
        <Text style={[styles.sectionTitle, { color: valueColor, marginBottom: 0 }]}>
          Final Verification
        </Text>
        <View style={[styles.stepProgressBadge, isDarkMode && { backgroundColor: '#1E3A8A' }]}>
          <Text style={[styles.stepProgressBadgeText, isDarkMode && { color: '#BFDBFE' }]}>
            Step 4 of 4
          </Text>
        </View>
      </View>

      {/* SECTION 1: APPLICANT & RESIDENCY */}
      <View style={sectionCardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: iconBadgeBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconSymbol name="person.fill" size={14} color={accentColor} />
            </View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: valueColor }}>
              Applicant & Residency
            </Text>
          </View>
          {!isVerifiedCitizen ? (
            <TouchableOpacity
              onPress={onEditDetails}
              disabled={isSubmitting}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={isSubmitting ? { opacity: 0.4 } : undefined}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: accentColor }}>Edit</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View>
          {applicantRows.map((row, idx) => (
            <ReceiptRow
              key={row.label}
              label={row.label}
              value={row.value}
              labelColor={labelColor}
              valueColor={valueColor}
              hairlineColor={hairlineColor}
              numberOfLines={row.numberOfLines ?? 2}
              isLast={idx === applicantRows.length - 1}
            />
          ))}
        </View>
      </View>

      {/* SECTION 2: ACADEMIC & PROGRAM */}
      <View style={sectionCardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: iconBadgeBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconSymbol name="book.closed.fill" size={14} color={accentColor} />
            </View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: valueColor }}>
              Academic & Program
            </Text>
          </View>
          <TouchableOpacity
            onPress={onEditAcademic}
            disabled={isSubmitting}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={isSubmitting ? { opacity: 0.4 } : undefined}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: accentColor }}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View>
          {academicRows.map((row, idx) => (
            <ReceiptRow
              key={row.label}
              label={row.label}
              value={row.value}
              labelColor={labelColor}
              valueColor={valueColor}
              hairlineColor={hairlineColor}
              isLast={idx === academicRows.length - 1 && !gwaDisplay && !enrollmentDisplay && !noFailingGradesDeclared}
            />
          ))}
        </View>

        {/* COMPACT ELIGIBILITY STRIP */}
        {gwaDisplay || enrollmentDisplay ? (
          <View
            style={{
              marginTop: 10,
              backgroundColor: stripBg,
              borderRadius: 10,
              padding: 12,
              flexDirection: 'row',
              gap: 12,
            }}
          >
            {gwaDisplay ? (
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: labelColor, marginBottom: 2 }}>
                  GWA / Grade
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: valueColor }}>
                  {gwaDisplay}
                </Text>
              </View>
            ) : null}
            {enrollmentDisplay ? (
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: labelColor, marginBottom: 2 }}>
                  Enrollment
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: valueColor }}>
                  {enrollmentDisplay}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {noFailingGradesDeclared ? (
          <View
            style={{
              marginTop: 10,
              paddingTop: 10,
              borderTopWidth: gwaDisplay || enrollmentDisplay ? 0 : 1,
              borderTopColor: hairlineColor,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Text style={{ fontSize: 13, color: labelColor, fontWeight: '500' }}>
              Standing
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1, justifyContent: 'flex-end' }}>
              <IconSymbol
                name="checkmark.circle.fill"
                size={14}
                color={isDarkMode ? '#4ADE80' : '#16A34A'}
              />
              <Text style={{ fontSize: 13, fontWeight: '600', color: valueColor }}>
                No failing, INC, or dropped grades
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* SECTION 3: ATTACHMENTS */}
      <View style={sectionCardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: iconBadgeBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconSymbol name="doc.text.fill" size={14} color={accentColor} />
            </View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: valueColor }}>
              Attachments
            </Text>
          </View>
          <TouchableOpacity
            onPress={onEditDocuments}
            disabled={isSubmitting}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={isSubmitting ? { opacity: 0.4 } : undefined}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: accentColor }}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View>
          {requiredDocsList.map((doc, idx) => {
            const key = doc.program_document_id
              ? `doc_${doc.program_document_id}`
              : `doc_${doc.document_requirement_id}`;
            const file = files[key];
            const isLast = idx === requiredDocsList.length - 1;
            return (
              <View
                key={key}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  paddingVertical: 10,
                  borderBottomWidth: isLast ? 0 : 1,
                  borderBottomColor: hairlineColor,
                }}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    backgroundColor: iconBadgeBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconSymbol name="doc.fill" size={14} color={accentColor} />
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: valueColor, lineHeight: 18 }}>
                    {doc.document_name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="middle"
                    style={{ fontSize: 12, color: labelColor, marginTop: 2 }}
                  >
                    {file?.name || 'No file attached'}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <IconSymbol
                    name={file ? 'checkmark.circle.fill' : 'exclamationmark.circle.fill'}
                    size={13}
                    color={
                      file
                        ? isDarkMode
                          ? '#4ADE80'
                          : '#15803D'
                        : isDarkMode
                          ? '#FCD34D'
                          : '#B45309'
                    }
                  />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: file
                        ? isDarkMode
                          ? '#4ADE80'
                          : '#15803D'
                        : isDarkMode
                          ? '#FCD34D'
                          : '#B45309',
                    }}
                  >
                    {file ? 'ATTACHED' : 'MISSING'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* SECTION 4: DECLARATION */}
      <TouchableOpacity
        style={{
          padding: 14,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: isDeclarationChecked
            ? '#1E3A8A'
            : isDarkMode
              ? '#1E293B'
              : '#E2E8F0',
          backgroundColor: isDeclarationChecked
            ? isDarkMode
              ? '#172554'
              : '#EFF6FF'
            : surfaceColor,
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
                  ? '#93C5FD'
                  : '#1E3A8A'
                : isDarkMode
                  ? '#64748B'
                  : '#94A3B8'
            }
          />
          <Text style={{ fontSize: 13, color: isDarkMode ? '#CBD5E1' : '#334155', flex: 1, lineHeight: 19 }}>
            I confirm that all information and uploaded documents are accurate and authentic, and I am not currently receiving another government or institutional scholarship.
          </Text>
        </View>
      </TouchableOpacity>

      {submitError ? (
        <View
          style={{
            padding: 12,
            borderRadius: 12,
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

      {isSubmitting && isSlowConnection && !submitError ? (
        <Text style={{ fontSize: 12, color: isDarkMode ? '#FBBF24' : '#B45309', textAlign: 'center', lineHeight: 17 }}>
          Slow connection detected — still uploading your documents, please keep this screen open.
        </Text>
      ) : null}

      {/* FOOTER ACTIONS */}
      <View style={[styles.wizardNavRow, { marginTop: 4, paddingBottom: Math.max(112, insets.bottom + 88) }]}>
        <TouchableOpacity
          style={[
            styles.wizardBackBtn,
            isDarkMode && { backgroundColor: '#111827', borderColor: '#334155' },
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
    </View>
  );
}
