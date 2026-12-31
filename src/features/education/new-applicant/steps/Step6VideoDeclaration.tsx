import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  File as FileIcon,
  Square,
  SquareCheck,
  TriangleAlert,
  User,
} from 'lucide-react-native';
import { isIdPhotoRequirement } from '@/src/utils/idPhotoPicker';
import {
  PartnerSchoolLookupItem,
  ScholarshipRequiredDocument,
} from '../api/ScholarshipProgramApi';
import { SelectedFileState } from './Step5DocumentUploads';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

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
  uploadProgress?: number | null;
  submitError?: string | null;
  isDarkMode: boolean;
  insets: { bottom: number; top: number; left: number; right: number };
  onEditDetails: () => void;
  onEditAcademic: () => void;
  onEditDocuments: () => void;
  onBack: () => void;
  onSubmitPress: () => void;
}

function isRenderablePhotoUri(uri: string): boolean {
  if (!uri) return false;
  return (
    uri.startsWith('file://') ||
    uri.startsWith('content://') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:image/') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library://') ||
    uri.startsWith('/')
  );
}

function formatDossierDate(dateStr?: string | null, addYears = 0): string {
  if (!dateStr || !String(dateStr).trim()) return '—';
  const raw = String(dateStr).trim();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  if (addYears > 0) {
    parsed.setFullYear(parsed.getFullYear() + addYears);
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSexLabel(rawSex?: string | null): string {
  if (!rawSex || !String(rawSex).trim()) return '—';
  const clean = String(rawSex).trim();
  const lower = clean.toLowerCase();
  if (lower === 'm' || lower === 'male') return 'Male';
  if (lower === 'f' || lower === 'female') return 'Female';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

interface DossierFieldProps {
  label: string;
  value: string;
  labelColor: string;
  valueColor: string;
  numberOfLines?: number;
}

function DossierField({
  label,
  value,
  labelColor,
  valueColor,
  numberOfLines = 3,
}: DossierFieldProps) {
  return (
    <View style={{ minWidth: 0 }}>
      <Text
        style={{
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          color: labelColor,
          marginBottom: 3,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 13.5,
          fontWeight: '600',
          color: valueColor,
          lineHeight: 19,
        }}
        numberOfLines={numberOfLines}
      >
        {value}
      </Text>
    </View>
  );
}

interface DossierSectionHeaderProps {
  title: string;
  headerBg: string;
  borderColor: string;
  titleColor: string;
  rightSlot?: React.ReactNode;
}

function DossierSectionHeader({
  title,
  headerBg,
  borderColor,
  titleColor,
  rightSlot,
}: DossierSectionHeaderProps) {
  return (
    <View
      style={{
        backgroundColor: headerBg,
        borderBottomWidth: 1,
        borderBottomColor: borderColor,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
      }}
    >
      <Text
        style={{
          fontSize: 11.5,
          fontWeight: '800',
          letterSpacing: 0.6,
          color: titleColor,
          textTransform: 'uppercase',
          flex: 1,
        }}
      >
        {title}
      </Text>
      {rightSlot}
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
  uploadProgress = null,
  submitError = null,
  isDarkMode,
  insets,
  onEditDetails,
  onEditAcademic,
  onEditDocuments,
  onBack,
  onSubmitPress,
}: Step6VideoDeclarationProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, primaryBtn, primaryBtnText, iconTile } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  const applicantName =
    [firstName.trim(), middleName.trim(), lastName.trim(), suffix.trim()]
      .filter(Boolean)
      .join(' ') || verifiedFullName;

  const normalizedCitizenId = citizenVerificationData?.citizen_id_number
    ? String(citizenVerificationData.citizen_id_number).replace(/^CAL-/i, 'CIV-')
    : null;

  const [failedPhotoUri, setFailedPhotoUri] = useState<string | null>(null);

  const idPhotoDoc = requiredDocsList.find((doc) => isIdPhotoRequirement(doc));
  const idPhotoKey = idPhotoDoc
    ? idPhotoDoc.program_document_id
      ? `doc_${idPhotoDoc.program_document_id}`
      : `doc_${idPhotoDoc.document_requirement_id}`
    : null;
  const idPhotoFile =
    (idPhotoKey ? files[idPhotoKey] : undefined) ||
    Object.values(files).find((f) => Boolean(f && isIdPhotoRequirement(f.documentCode)));
  const uploadedPortraitUri = (idPhotoFile?.uri || idPhotoFile?.asset?.uri || '').trim();
  const portraitUri =
    uploadedPortraitUri &&
    failedPhotoUri !== uploadedPortraitUri &&
    isRenderablePhotoUri(uploadedPortraitUri)
      ? uploadedPortraitUri
      : '';
  const showIdPortrait = portraitUri.length > 0;

  const surfaceColor = resolvedDark ? (isNeutralDark ? card.backgroundColor : '#111827') : '#FFFFFF';
  const cardBorderColor = resolvedDark ? (isNeutralDark ? palette.border : '#334155') : '#CBD5E1';
  const sectionHeaderBg = resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#1E293B') : '#F8FAFC';
  const hairlineColor = resolvedDark ? (isNeutralDark ? palette.divider : '#1E293B') : '#F1F5F9';
  const labelColor = resolvedDark ? palette.textMuted : '#64748B';
  const valueColor = resolvedDark ? palette.text : '#0F172A';
  const sectionTitleColor = resolvedDark ? palette.textSecondary : '#1E293B';
  const accentColor = resolvedDark ? (isNeutralDark ? palette.accent : '#93C5FD') : '#1E3A8A';
  const iconBadgeBg = resolvedDark ? (isNeutralDark ? iconTile.backgroundColor : '#172554') : '#EFF6FF';

  const dossierContainerStyle = {
    backgroundColor: surfaceColor,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cardBorderColor,
    overflow: 'hidden' as const,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: isDarkMode ? 0 : 0.04,
    shadowRadius: 4,
    elevation: isDarkMode ? 0 : 1,
  };

  const attachedCount = requiredDocsList.reduce((acc, doc) => {
    const key = doc.program_document_id
      ? `doc_${doc.program_document_id}`
      : `doc_${doc.document_requirement_id}`;
    return acc + (files[key] ? 1 : 0);
  }, 0);

  const gwaDisplay = gwa?.trim()
    ? `${gwa.trim()} (${gradingScale === 'percentage' ? '%' : '1.00–5.00'})`
    : null;
  const enrollmentDisplay = [
    enrollmentType?.trim() || null,
    unitsEnrolled?.trim() ? `${unitsEnrolled.trim()} units` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const citizenIdDisplay = isVerifiedCitizen
    ? normalizedCitizenId || 'Verified Resident'
    : 'Unverified';

  const mobileDisplay = phoneDigits ? `+63 ${formatPhoneNumber(phoneDigits)}` : 'Not provided';
  const schoolDisplay = `${institutionName}${selectedPartnerSchool ? ' (Partner School)' : ''}`;
  const hasAcademicFooter = Boolean(gwaDisplay || enrollmentDisplay || noFailingGradesDeclared);

  const vNested = citizenVerificationData?.data || {};
  const rawBirthDate =
    citizenVerificationData?.birth_date ??
    citizenVerificationData?.date_of_birth ??
    vNested?.birth_date ??
    vNested?.date_of_birth ??
    null;
  const rawSex =
    citizenVerificationData?.sex ??
    citizenVerificationData?.gender ??
    vNested?.sex ??
    vNested?.gender ??
    null;
  const rawCivilStatus =
    citizenVerificationData?.civil_status ??
    citizenVerificationData?.civilStatus ??
    vNested?.civil_status ??
    null;
  const rawBloodType =
    citizenVerificationData?.blood_type ??
    citizenVerificationData?.bloodType ??
    vNested?.blood_type ??
    null;
  const rawIssuedDate =
    citizenVerificationData?.date_issued ??
    citizenVerificationData?.reviewed_at ??
    citizenVerificationData?.submitted_at ??
    vNested?.date_issued ??
    vNested?.reviewed_at ??
    vNested?.submitted_at ??
    null;
  const rawValidUntil =
    citizenVerificationData?.valid_until ??
    citizenVerificationData?.validUntil ??
    vNested?.valid_until ??
    null;

  const dobDisplay = formatDossierDate(rawBirthDate);
  const sexDisplay = formatSexLabel(rawSex);
  const civilStatusDisplay = rawCivilStatus ? String(rawCivilStatus).trim() : '—';
  const bloodTypeDisplay = rawBloodType ? String(rawBloodType).trim().toUpperCase() : '—';
  const idIssuedDisplay = formatDossierDate(rawIssuedDate);
  const validUntilDisplay = rawValidUntil
    ? formatDossierDate(rawValidUntil)
    : formatDossierDate(rawIssuedDate, 5);

  return (
    <View style={{ paddingTop: 2, gap: 12 }}>
      {/* STEP 4 HEADER */}
      <View style={[styles.stepHeaderRow, { marginBottom: 0, paddingHorizontal: 2 }]}>
        <Text style={[styles.sectionTitle, { color: valueColor, fontSize: 17, marginBottom: 0 }]}>
          Final Verification
        </Text>
        <View
          style={{
            backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#334155') : '#E2E8F0',
            borderRadius: 12,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: '600',
              color: resolvedDark ? palette.text : '#334155',
              fontVariant: ['tabular-nums'],
            }}
          >
            Step 4 of 4
          </Text>
        </View>
      </View>

      {/* DOSSIER HERO: APPLICANT SUMMARY HEADER CARD */}
      <View
        style={{
          ...dossierContainerStyle,
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={2}
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: valueColor,
              lineHeight: 22,
            }}
          >
            {applicantName}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 12.5,
              fontWeight: '700',
              color: isVerifiedCitizen ? accentColor : labelColor,
              fontVariant: ['tabular-nums'],
              marginTop: 2,
            }}
          >
            {citizenIdDisplay}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
              marginTop: 8,
            }}
          >
            <View
              style={{
                backgroundColor: isVerifiedCitizen
                  ? resolvedDark
                    ? '#052E16'
                    : '#E8F5E9'
                  : sectionHeaderBg,
                borderWidth: 1,
                borderColor: isVerifiedCitizen
                  ? isDarkMode
                    ? '#15803D'
                    : '#C8E6C9'
                  : cardBorderColor,
                borderRadius: 4,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  letterSpacing: 0.4,
                  color: isVerifiedCitizen
                    ? isDarkMode
                      ? '#86EFAC'
                      : '#2E7D32'
                    : labelColor,
                }}
              >
                {isVerifiedCitizen ? 'VERIFIED APPLICANT' : 'DRAFT VERIFICATION'}
              </Text>
            </View>
            {programName ? (
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: labelColor,
                  flexShrink: 1,
                }}
              >
                {programName}
              </Text>
            ) : null}
          </View>
        </View>

        {showIdPortrait ? (
          <Image
            source={{ uri: portraitUri }}
            style={{
              width: 64,
              height: 64,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: cardBorderColor,
              backgroundColor: sectionHeaderBg,
              flexShrink: 0,
            }}
            resizeMode="cover"
            onError={() => setFailedPhotoUri(portraitUri)}
          />
        ) : (
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: cardBorderColor,
              backgroundColor: iconBadgeBg,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <User size={26} color={accentColor} />
          </View>
        )}
      </View>

      {/* SECTION I: APPLICANT & RESIDENCY */}
      <View style={dossierContainerStyle}>
        <DossierSectionHeader
          title="I. Applicant & Residency"
          headerBg={sectionHeaderBg}
          borderColor={cardBorderColor}
          titleColor={sectionTitleColor}
          rightSlot={
            isVerifiedCitizen ? (
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: labelColor }}>
                From Profile
              </Text>
            ) : (
              <TouchableOpacity
                onPress={onEditDetails}
                disabled={isSubmitting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={isSubmitting ? { opacity: 0.4 } : undefined}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: accentColor }}>Edit</Text>
              </TouchableOpacity>
            )
          }
        />

        <View style={{ paddingHorizontal: 14 }}>
          {email ? (
            <View
              style={{
                paddingVertical: 11,
                borderBottomWidth: 1,
                borderBottomColor: hairlineColor,
              }}
            >
              <DossierField
                label="Email Address"
                value={email}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={2}
              />
            </View>
          ) : null}

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: hairlineColor,
              flexDirection: 'row',
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <DossierField
                label="Mobile Number"
                value={mobileDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DossierField
                label="Verification"
                value={isVerifiedCitizen ? 'Verified Citizen' : 'Manual Entry'}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
          </View>

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: hairlineColor,
              flexDirection: 'row',
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <DossierField
                label="Date of Birth"
                value={dobDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DossierField
                label="Sex"
                value={sexDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
          </View>

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: hairlineColor,
              flexDirection: 'row',
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <DossierField
                label="Civil Status"
                value={civilStatusDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DossierField
                label="Blood Type"
                value={bloodTypeDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
          </View>

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: hairlineColor,
              flexDirection: 'row',
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <DossierField
                label="ID Issued"
                value={idIssuedDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DossierField
                label="Valid Until"
                value={validUntilDisplay}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
          </View>

          <View style={{ paddingVertical: 11 }}>
            <DossierField
              label="Residential Address"
              value={residentialAddress || 'None provided'}
              labelColor={labelColor}
              valueColor={valueColor}
              numberOfLines={3}
            />
          </View>
        </View>
      </View>

      {/* SECTION II: ACADEMIC & PROGRAM */}
      <View style={dossierContainerStyle}>
        <DossierSectionHeader
          title="II. Academic & Program"
          headerBg={sectionHeaderBg}
          borderColor={cardBorderColor}
          titleColor={sectionTitleColor}
          rightSlot={
            <TouchableOpacity
              onPress={onEditAcademic}
              disabled={isSubmitting}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={isSubmitting ? { opacity: 0.4 } : undefined}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: accentColor }}>Edit</Text>
            </TouchableOpacity>
          }
        />

        <View style={{ paddingHorizontal: 14 }}>
          {programName ? (
            <View
              style={{
                paddingVertical: 11,
                borderBottomWidth: 1,
                borderBottomColor: hairlineColor,
              }}
            >
              <DossierField
                label="Scholarship Program"
                value={programName}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={2}
              />
            </View>
          ) : null}

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: hairlineColor,
            }}
          >
            <DossierField
              label="School / Institution"
              value={schoolDisplay}
              labelColor={labelColor}
              valueColor={valueColor}
              numberOfLines={3}
            />
          </View>

          {courseProgram ? (
            <View
              style={{
                paddingVertical: 11,
                borderBottomWidth: 1,
                borderBottomColor: hairlineColor,
              }}
            >
              <DossierField
                label="Strand / Course"
                value={courseProgram}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={2}
              />
            </View>
          ) : null}

          <View
            style={{
              paddingVertical: 11,
              borderBottomWidth: hasAcademicFooter ? 1 : 0,
              borderBottomColor: hairlineColor,
              flexDirection: 'row',
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <DossierField
                label="Year Level"
                value={yearLevel}
                labelColor={labelColor}
                valueColor={valueColor}
                numberOfLines={1}
              />
            </View>
            {studentIdLrn?.trim() ? (
              <View style={{ flex: 1 }}>
                <DossierField
                  label="Student ID / LRN"
                  value={studentIdLrn.trim()}
                  labelColor={labelColor}
                  valueColor={valueColor}
                  numberOfLines={1}
                />
              </View>
            ) : null}
          </View>

          {gwaDisplay || enrollmentDisplay ? (
            <View
              style={{
                paddingVertical: 11,
                borderBottomWidth: noFailingGradesDeclared ? 1 : 0,
                borderBottomColor: hairlineColor,
                flexDirection: 'row',
                gap: 16,
              }}
            >
              {gwaDisplay ? (
                <View style={{ flex: 1 }}>
                  <DossierField
                    label="GWA / Grade"
                    value={gwaDisplay}
                    labelColor={labelColor}
                    valueColor={valueColor}
                    numberOfLines={1}
                  />
                </View>
              ) : null}
              {enrollmentDisplay ? (
                <View style={{ flex: 1 }}>
                  <DossierField
                    label="Enrollment & Units"
                    value={enrollmentDisplay}
                    labelColor={labelColor}
                    valueColor={valueColor}
                    numberOfLines={1}
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          {noFailingGradesDeclared ? (
            <View style={{ paddingVertical: 11 }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  letterSpacing: 0.5,
                  textTransform: 'uppercase',
                  color: labelColor,
                  marginBottom: 4,
                }}
              >
                Academic Standing
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CircleCheck
                  size={15}
                  color={isDarkMode ? '#4ADE80' : '#2E7D32'}
                />
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: valueColor }}>
                  No failing, INC, or dropped grades
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      {/* SECTION III: ATTACHMENTS */}
      <View style={dossierContainerStyle}>
        <DossierSectionHeader
          title="III. Attachments"
          headerBg={sectionHeaderBg}
          borderColor={cardBorderColor}
          titleColor={sectionTitleColor}
          rightSlot={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: labelColor,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {attachedCount} / {requiredDocsList.length}
              </Text>
              <TouchableOpacity
                onPress={onEditDocuments}
                disabled={isSubmitting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={isSubmitting ? { opacity: 0.4 } : undefined}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: accentColor }}>Edit</Text>
              </TouchableOpacity>
            </View>
          }
        />

        <View style={{ paddingHorizontal: 14 }}>
          {requiredDocsList.map((doc, idx) => {
            const key = doc.program_document_id
              ? `doc_${doc.program_document_id}`
              : `doc_${doc.document_requirement_id}`;
            const file = files[key];
            const isLast = idx === requiredDocsList.length - 1;
            const isIdSlot = isIdPhotoRequirement(doc);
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
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#1E293B') : '#F1F5F9',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isIdSlot ? (
                    <User size={13} color={labelColor} />
                  ) : (
                    <FileIcon size={13} color={labelColor} />
                  )}
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={{ fontSize: 13, fontWeight: '600', color: valueColor, lineHeight: 18 }}
                    numberOfLines={1}
                  >
                    {doc.document_name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="middle"
                    style={{ fontSize: 11.5, color: labelColor, marginTop: 1 }}
                  >
                    {file?.name || 'No file attached'}
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: file
                      ? isDarkMode
                        ? '#052E16'
                        : '#E8F5E9'
                      : isDarkMode
                        ? '#451A03'
                        : '#FFF3E0',
                    borderWidth: 1,
                    borderColor: file
                      ? isDarkMode
                        ? '#15803D'
                        : '#C8E6C9'
                      : isDarkMode
                        ? '#B45309'
                        : '#FFE0B2',
                    borderRadius: 6,
                    paddingHorizontal: 7,
                    paddingVertical: 3,
                    flexShrink: 0,
                  }}
                >
                  {file ? (
                    <CircleCheck
                      size={11}
                      color={isDarkMode ? '#4ADE80' : '#2E7D32'}
                    />
                  ) : (
                    <CircleAlert
                      size={11}
                      color={isDarkMode ? '#FBBF24' : '#E65100'}
                    />
                  )}
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      letterSpacing: 0.3,
                      color: file
                        ? isDarkMode
                          ? '#86EFAC'
                          : '#2E7D32'
                        : isDarkMode
                          ? '#FDE68A'
                          : '#E65100',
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

      {/* SECTION IV: DECLARATION */}
      <TouchableOpacity
        style={{
          padding: 14,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: isDeclarationChecked
            ? isNeutralDark
              ? palette.accentBorder
              : '#1E3A8A'
            : resolvedDark
              ? (isNeutralDark ? palette.border : '#1E293B')
              : '#E2E8F0',
          backgroundColor: isDeclarationChecked
            ? resolvedDark
              ? palette.accentSurface
              : '#EFF6FF'
            : surfaceColor,
        }}
        onPress={() => !isSubmitting && setIsDeclarationChecked(!isDeclarationChecked)}
        disabled={isSubmitting}
        activeOpacity={0.8}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          {isDeclarationChecked ? (
            <SquareCheck
              size={21}
              color={accentColor}
            />
          ) : (
            <Square
              size={21}
              color={resolvedDark ? palette.textMuted : '#94A3B8'}
            />
          )}
          <Text style={{ fontSize: 13, color: resolvedDark ? palette.textSecondary : '#334155', flex: 1, lineHeight: 19 }}>
            I confirm that all information and uploaded documents are accurate and authentic, and I am not currently receiving another government or institutional scholarship.
          </Text>
        </View>
      </TouchableOpacity>

      {submitError ? (
        <View
          style={{
            padding: 12,
            borderRadius: 12,
            backgroundColor: resolvedDark ? '#450A0A' : '#FEF2F2',
            borderWidth: 1,
            borderColor: resolvedDark ? '#991B1B' : '#FECACA',
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <TriangleAlert size={16} color={resolvedDark ? '#FCA5A5' : '#DC2626'} />
          <Text style={{ flex: 1, fontSize: 12.5, color: resolvedDark ? '#FECACA' : '#991B1B', lineHeight: 18 }}>
            {submitError}
          </Text>
        </View>
      ) : null}

      {isSubmitting && !submitError && (isSlowConnection || (typeof uploadProgress === 'number' && uploadProgress > 0)) ? (
        <View style={{ gap: 6, paddingHorizontal: 4 }}>
          {typeof uploadProgress === 'number' && uploadProgress > 0 ? (
            <View style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: accentColor }}>
                  {uploadProgress >= 100
                    ? 'Finalizing submission...'
                    : `Uploading documents... ${uploadProgress}%`}
                </Text>
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: accentColor,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {uploadProgress}%
                </Text>
              </View>
              <View
                style={{
                  height: 4,
                  borderRadius: 999,
                  backgroundColor: resolvedDark ? (isNeutralDark ? elevated.backgroundColor : '#1E293B') : '#E2E8F0',
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${Math.min(100, Math.max(0, uploadProgress))}%`,
                    backgroundColor: resolvedDark ? (isNeutralDark ? palette.accentFill : '#60A5FA') : '#1E3A8A',
                    borderRadius: 999,
                  }}
                />
              </View>
            </View>
          ) : null}

          {isSlowConnection ? (
            <Text style={{ fontSize: 12, color: resolvedDark ? '#FBBF24' : '#B45309', textAlign: 'center', lineHeight: 17 }}>
              {typeof uploadProgress === 'number' && uploadProgress >= 100
                ? 'Waiting for server confirmation — please keep this screen open.'
                : 'Slow connection detected — still uploading your documents, please keep this screen open.'}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* FOOTER ACTIONS */}
      <View style={[styles.wizardNavRow, { marginTop: 4, paddingBottom: Math.max(112, insets.bottom + 88) }]}>
        <TouchableOpacity
          style={[
            styles.wizardBackBtn,
            resolvedDark && (isNeutralDark ? elevated : { backgroundColor: '#111827', borderColor: '#334155' }),
            isSubmitting && { opacity: 0.5 },
          ]}
          onPress={onBack}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          <ChevronLeft size={14} color={resolvedDark ? palette.text : '#475569'} />
          <Text style={[styles.wizardBackBtnText, resolvedDark && { color: palette.text }]}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.wizardNextBtn,
            isNeutralDark && isFormValid && !isSubmitting && primaryBtn,
            (!isFormValid || isSubmitting) && styles.wizardNextBtnDisabled,
          ]}
          onPress={onSubmitPress}
          disabled={!isFormValid || isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator color={isNeutralDark ? palette.accentText : '#FFFFFF'} size="small" />
              <Text style={[styles.wizardNextBtnText, isNeutralDark && primaryBtnText]}>
                {typeof uploadProgress === 'number' && uploadProgress > 0 && uploadProgress < 100
                  ? `Uploading... ${uploadProgress}%`
                  : 'Submitting application...'}
              </Text>
            </View>
          ) : (
            <Text style={[styles.wizardNextBtnText, isNeutralDark && isFormValid && primaryBtnText]}>Submit Application</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
