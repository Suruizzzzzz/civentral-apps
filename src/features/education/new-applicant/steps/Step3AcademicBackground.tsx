import React, { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  Info,
  Square,
  SquareCheck,
} from 'lucide-react-native';
import { PartnerSchoolLookupItem } from '../api/ScholarshipProgramApi';
import { CourseSuggestion } from '../constants/courseSuggestions';
import { ProgramGwaRequirement } from './newApplicantWizardHelpers';
import { SearchableAnchoredDropdown } from './SearchableAnchoredDropdown';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface Step3AcademicBackgroundProps {
  isDarkMode: boolean;
  isManualSchool: boolean;
  setIsManualSchool: (val: boolean) => void;
  institutionName: string;
  setInstitutionName: (val: string) => void;
  selectedPartnerSchool: PartnerSchoolLookupItem | null | undefined;
  setSelectedPartnerSchoolId: (val: number | null) => void;
  isSeniorHighProgram: boolean;
  isManualCourse: boolean;
  setIsManualCourse: (val: boolean) => void;
  courseProgram: string;
  setCourseProgram: (val: string) => void;
  clearFieldError: (field: string) => void;
  isCourseSuggestionSelected: boolean;
  partnerSchools?: PartnerSchoolLookupItem[];
  availableProgramCourses?: CourseSuggestion[];
  onSelectCourseOption?: (course: CourseSuggestion) => void;
  availableYearLevels: string[];
  yearLevel: string;
  setYearLevel: (val: string) => void;
  studentIdLrn?: string;
  setStudentIdLrn?: (val: string) => void;
  isYearDropdownOpen: boolean;
  setIsYearDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  gwa?: string;
  setGwa?: (val: string) => void;
  gradingScale?: 'point' | 'percentage';
  setGradingScale?: (val: 'point' | 'percentage') => void;
  gwaRequirement?: ProgramGwaRequirement | null;
  gwaError?: string | null;
  isStep2Valid?: boolean;
  unitsEnrolled?: string;
  setUnitsEnrolled?: (val: string) => void;
  enrollmentType?: string;
  setEnrollmentType?: (val: string) => void;
  noFailingGradesDeclared?: boolean;
  setNoFailingGradesDeclared?: (val: boolean) => void;
  isSubmitting: boolean;
  insets: { bottom: number; top: number; left: number; right: number };
  onOpenSchoolModal?: () => void;
  onOpenCourseModal?: () => void;
  onBack: () => void;
  onNext: () => void;
  stepNumber?: number;
  totalSteps?: number;
}

export function Step3AcademicBackground({
  isDarkMode,
  isManualSchool,
  setIsManualSchool,
  institutionName,
  setInstitutionName,
  selectedPartnerSchool,
  setSelectedPartnerSchoolId,
  isSeniorHighProgram,
  isManualCourse,
  setIsManualCourse,
  courseProgram,
  setCourseProgram,
  clearFieldError,
  isCourseSuggestionSelected,
  partnerSchools = [],
  availableProgramCourses = [],
  onSelectCourseOption,
  availableYearLevels,
  yearLevel,
  setYearLevel,
  studentIdLrn,
  setStudentIdLrn,
  gwa,
  setGwa,
  gradingScale = 'point',
  setGradingScale,
  gwaRequirement = null,
  gwaError = null,
  isStep2Valid = true,
  unitsEnrolled,
  setUnitsEnrolled,
  enrollmentType = 'Regular',
  setEnrollmentType,
  noFailingGradesDeclared = false,
  setNoFailingGradesDeclared,
  isSubmitting,
  insets,
  onBack,
  onNext,
  stepNumber = 2,
  totalSteps = 4,
}: Step3AcademicBackgroundProps) {
  const [studentIdTouched, setStudentIdTouched] = useState(false);
  const showStudentIdError = studentIdTouched && (studentIdLrn || '').trim().length === 0;
  const enforcedScale = gwaRequirement?.scale || null;
  const activeScale = enforcedScale || gradingScale;
  const enforcedScaleHint = enforcedScale === 'point' ? '1.00–5.00 scale' : 'Percentage (%)';

  const schoolOptions = partnerSchools.map((s) => ({
    value: s.institution_name,
    label: s.institution_name,
    subtitle: [s.institution_code, s.institution_type].filter(Boolean).join(' • '),
  }));

  const courseOptions = availableProgramCourses.map((c) => {
    const val = c.code ? `${c.name} (${c.code})` : c.name;
    return {
      value: val,
      label: val,
      subtitle: c.category || undefined,
    };
  });

  const { isDarkMode: themeDark, isNeutralDark, palette, elevated, primaryBtn, primaryBtnText, badge, badgeText } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  const inputDark = resolvedDark
    ? isNeutralDark
      ? { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }
      : { backgroundColor: '#0F172A', borderColor: '#334155', color: '#F8FAFC' }
    : undefined;
  const yearOptions = availableYearLevels.map((lvl) => ({
    value: lvl,
    label: lvl,
  }));
  return (
    <View style={{ paddingTop: 4 }}>
      <View style={[styles.stepHeaderRow, { marginBottom: 14 }]}>
        <Text style={[styles.sectionTitle, resolvedDark && { color: palette.text }, { marginBottom: 0 }]}>
          Academic & School Information
        </Text>
        <View style={[styles.stepProgressBadge, resolvedDark && (isNeutralDark ? badge : { backgroundColor: '#1E3A8A' })]}>
          <Text style={[styles.stepProgressBadgeText, resolvedDark && (isNeutralDark ? badgeText : { color: '#BFDBFE' })]}>
            Step {stepNumber} of {totalSteps}
          </Text>
        </View>
      </View>

      {/* STUDENT ID / LRN */}
      {setStudentIdLrn ? (
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
            Student ID / LRN
          </Text>
          <TextInput
            style={[
              styles.textInput,
              inputDark,
              showStudentIdError && {
                borderColor: resolvedDark ? '#F87171' : '#DC2626',
                backgroundColor: resolvedDark ? '#2A1215' : '#FEF2F2',
              },
            ]}
            value={studentIdLrn || ''}
            onChangeText={(text) => {
              const digitsOnly = text.replace(/\D/g, '').slice(0, 12);
              setStudentIdLrn(digitsOnly);
              clearFieldError('student_id_lrn');
              if (digitsOnly.length === 0) {
                setStudentIdTouched(true);
              }
            }}
            onBlur={() => setStudentIdTouched(true)}
            placeholder="e.g. 123456 (ID) or 109283746512 (LRN)"
            placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
            keyboardType="number-pad"
            maxLength={12}
            editable={!isSubmitting}
          />
          {showStudentIdError ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 6 }}>
              <CircleAlert
                size={13}
                color={resolvedDark ? '#FCA5A5' : '#DC2626'}
                style={{ marginTop: 2 }}
              />
              <Text
                style={{
                  flex: 1,
                  flexShrink: 1,
                  fontSize: 12,
                  fontWeight: '600',
                  color: resolvedDark ? '#FCA5A5' : '#DC2626',
                  lineHeight: 16,
                }}
              >
                Student ID / LRN is required before continuing.
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* SCHOOL / INSTITUTION */}
      <View style={styles.inputGroup}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={[styles.inputLabel, { marginBottom: 0 }, resolvedDark && { color: palette.text }]}>
            School / Institution
          </Text>
          {isManualSchool ? (
            <TouchableOpacity
              onPress={() => {
                setIsManualSchool(false);
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: resolvedDark ? (isNeutralDark ? palette.accent : '#93C5FD') : '#1E3A8A' }}>
                Select Partner School
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setIsManualSchool(true);
                setSelectedPartnerSchoolId(null);
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: resolvedDark ? (isNeutralDark ? palette.accent : '#93C5FD') : '#1E3A8A' }}>
                Enter manually
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isManualSchool ? (
          <>
            <TextInput
              style={[styles.textInput, inputDark]}
              value={institutionName}
              onChangeText={setInstitutionName}
              placeholder="Enter full school / institution name..."
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              autoCapitalize="words"
              editable={!isSubmitting}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 }}>
              <Info size={14} color={resolvedDark ? palette.textMuted : '#64748B'} />
              <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B' }}>
                Standard / Non-partner School
              </Text>
            </View>
          </>
        ) : (
          <>
            <SearchableAnchoredDropdown
              options={schoolOptions}
              selectedValue={institutionName}
              placeholder="Select registered partner school..."
              searchPlaceholder="Search partner school..."
              emptyText="No partner schools found"
              disabled={isSubmitting}
              isDarkMode={resolvedDark}
              onSelect={(opt) => {
                const matched = partnerSchools.find((s) => s.institution_name === opt.value);
                setInstitutionName(opt.value);
                setSelectedPartnerSchoolId(matched ? matched.institution_id : null);
                setIsManualSchool(false);
              }}
            />

            {selectedPartnerSchool ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 }}>
                <CircleCheck size={14} color="#16A34A" />
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#16A34A' }}>
                  {selectedPartnerSchool.institution_code} · Registered Partner School
                </Text>
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B', marginTop: 4 }}>
                Choose your school from registered partner institutions.
              </Text>
            )}
          </>
        )}
      </View>

      {/* COURSE / PROGRAM */}
      <View style={styles.inputGroup}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={[styles.inputLabel, { marginBottom: 0 }, resolvedDark && { color: palette.text }]}>
            {isSeniorHighProgram ? 'Strand / Track' : 'Course / Program'}
          </Text>
          {isManualCourse ? (
            <TouchableOpacity
              onPress={() => {
                setIsManualCourse(false);
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: resolvedDark ? (isNeutralDark ? palette.accent : '#93C5FD') : '#1E3A8A' }}>
                Select from list
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setIsManualCourse(true);
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: resolvedDark ? (isNeutralDark ? palette.accent : '#93C5FD') : '#1E3A8A' }}>
                Enter custom course
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isManualCourse ? (
          <>
            <TextInput
              style={[
                styles.textInput,
                inputDark,
              ]}
              value={courseProgram}
              onChangeText={(text) => {
                setCourseProgram(text);
                clearFieldError('course_program');
                clearFieldError('courseProgram');
              }}
              placeholder={
                isSeniorHighProgram
                  ? 'Enter Senior High strand / track...'
                  : 'Enter course or academic program...'
              }
              placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
              autoCapitalize="words"
              editable={!isSubmitting}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 }}>
              <Info size={14} color={resolvedDark ? palette.textMuted : '#64748B'} />
              <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B' }}>
                Custom Course / Non-standard Track
              </Text>
            </View>
          </>
        ) : (
          <>
            <SearchableAnchoredDropdown
              options={courseOptions}
              selectedValue={courseProgram}
              placeholder={isSeniorHighProgram ? 'Select Senior High strand...' : 'Select course / program...'}
              searchPlaceholder={isSeniorHighProgram ? 'Search strand / track...' : 'Search course / program...'}
              emptyText="No matching courses found"
              disabled={isSubmitting}
              isDarkMode={resolvedDark}
              onSelect={(opt) => {
                const matched = availableProgramCourses.find(
                  (c) => (c.code ? `${c.name} (${c.code})` : c.name) === opt.value
                );
                if (matched && onSelectCourseOption) {
                  onSelectCourseOption(matched);
                } else {
                  setCourseProgram(opt.value);
                  setIsManualCourse(false);
                }
                clearFieldError('course_program');
                clearFieldError('courseProgram');
              }}
            />

            {isCourseSuggestionSelected ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 }}>
                <CircleCheck size={14} color="#16A34A" />
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#16A34A' }}>
                  {isSeniorHighProgram ? 'Accredited SHS Strand' : 'Recognized Academic Program'}
                </Text>
              </View>
            ) : isSeniorHighProgram ? (
              <Text style={{ fontSize: 12, color: resolvedDark ? palette.textMuted : '#64748B', marginTop: 4 }}>
                Choose from available SHS strands or enter custom track.
              </Text>
            ) : null}
          </>
        )}
      </View>

      {/* GRADE / YEAR LEVEL */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
          Grade / Year Level
        </Text>
        {availableYearLevels.length > 0 ? (
          <SearchableAnchoredDropdown
            options={yearOptions}
            selectedValue={yearLevel}
            placeholder="Select year level"
            searchPlaceholder="Search year level..."
            disabled={isSubmitting}
            isDarkMode={resolvedDark}
            onSelect={(opt) => {
              setYearLevel(opt.value);
            }}
          />
        ) : (
          <TextInput
            style={[
              styles.textInput,
              inputDark,
            ]}
            value={yearLevel}
            onChangeText={setYearLevel}
            placeholder="e.g. 1st Year / Grade 11"
            placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
            editable={!isSubmitting}
          />
        )}
      </View>

      {/* GWA (FULL WIDTH WHEN SCALE ENFORCED, 2-COLUMN WITH SCALE DROPDOWN OTHERWISE) */}
      {setGwa ? (
        <View style={styles.inputGroup}>
          <View style={enforcedScale ? undefined : { flexDirection: 'row', gap: 12 }}>
            <View style={enforcedScale ? undefined : { flex: 1, minWidth: 0 }}>
              <View
                style={
                  enforcedScale
                    ? {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 6,
                      }
                    : undefined
                }
              >
                <Text
                  style={[
                    styles.inputLabel,
                    enforcedScale && { marginBottom: 0 },
                    resolvedDark && { color: palette.text },
                  ]}
                >
                  GWA / Latest Grade
                </Text>
                {enforcedScale ? (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: resolvedDark ? palette.textMuted : '#64748B',
                    }}
                  >
                    {enforcedScaleHint}
                  </Text>
                ) : null}
              </View>
              <TextInput
                style={[
                  styles.textInput,
                  inputDark,
                  Boolean(gwaError) && {
                    borderColor: resolvedDark ? '#F87171' : '#DC2626',
                    backgroundColor: resolvedDark ? '#2A1215' : '#FEF2F2',
                  },
                ]}
                value={gwa || ''}
                onChangeText={setGwa}
                placeholder={activeScale === 'point' ? 'e.g. 1.50' : 'e.g. 92.5'}
                placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
                keyboardType="decimal-pad"
                editable={!isSubmitting}
              />
            </View>

            {!enforcedScale && setGradingScale ? (
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
                  Scale
                </Text>
                <SearchableAnchoredDropdown
                  options={[
                    { value: 'point', label: '1.00–5.00' },
                    { value: 'percentage', label: 'Percentage (%)' },
                  ]}
                  selectedValue={activeScale}
                  placeholder="Select scale"
                  disabled={isSubmitting}
                  isDarkMode={resolvedDark}
                  onSelect={(opt) => setGradingScale(opt.value as 'point' | 'percentage')}
                />
              </View>
            ) : null}
          </View>

          {gwaError ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 5,
                marginTop: 6,
                width: '100%',
              }}
            >
              <CircleAlert
                size={13}
                color={resolvedDark ? '#FCA5A5' : '#DC2626'}
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <Text
                style={{
                  flex: 1,
                  flexShrink: 1,
                  fontSize: 12,
                  fontWeight: '600',
                  color: resolvedDark ? '#FCA5A5' : '#DC2626',
                  lineHeight: 16,
                }}
              >
                {gwaError}
              </Text>
            </View>
          ) : gwaRequirement ? (
            <Text
              style={{
                marginTop: 6,
                fontSize: 11.5,
                color: resolvedDark ? palette.textMuted : '#64748B',
                lineHeight: 16,
              }}
            >
              {gwaRequirement.helperText}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* ENROLLMENT STATUS & UNITS ENROLLED (2-COLUMN ROW) */}
      {setEnrollmentType || setUnitsEnrolled ? (
        <View style={[styles.inputGroup, { flexDirection: 'row', gap: 12 }]}>
          {setEnrollmentType ? (
            <View style={{ flex: 1 }}>
              <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
                Enrollment Status
              </Text>
              <SearchableAnchoredDropdown
                options={[
                  { value: 'Regular', label: 'Regular' },
                  { value: 'Irregular', label: 'Irregular' },
                ]}
                selectedValue={enrollmentType}
                placeholder="Select status"
                disabled={isSubmitting}
                isDarkMode={resolvedDark}
                onSelect={(opt) => setEnrollmentType(opt.value)}
              />
            </View>
          ) : null}

          {setUnitsEnrolled ? (
            <View style={{ flex: 1 }}>
              <Text style={[styles.inputLabel, resolvedDark && { color: palette.text }]}>
                Units Enrolled
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  inputDark,
                ]}
                value={unitsEnrolled || ''}
                onChangeText={(t) => setUnitsEnrolled(t.replace(/\D/g, '').slice(0, 2))}
                placeholder="e.g. 21"
                placeholderTextColor={resolvedDark ? palette.textMuted : '#94A3B8'}
                keyboardType="number-pad"
                maxLength={2}
                editable={!isSubmitting}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {/* NO FAILING / INC / DROPPED GRADES CHECKBOX */}
      {setNoFailingGradesDeclared ? (
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginBottom: 18,
            paddingVertical: 4,
            paddingRight: 48,
          }}
          onPress={() => {
            if (!isSubmitting) setNoFailingGradesDeclared(!noFailingGradesDeclared);
          }}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: noFailingGradesDeclared }}
        >
          {noFailingGradesDeclared ? (
            <SquareCheck
              size={20}
              color={palette.accent}
            />
          ) : (
            <Square
              size={20}
              color={resolvedDark ? palette.textMuted : '#94A3B8'}
            />
          )}
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: resolvedDark ? palette.textSecondary : '#334155', flex: 1 }}>
            No failing, INC, or dropped grades
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* STEP NAVIGATION BUTTONS */}
      <View style={[styles.wizardNavRow, { paddingBottom: 16 }]}>
        <TouchableOpacity
          style={[styles.wizardBackBtn, resolvedDark && (isNeutralDark ? elevated : { backgroundColor: '#1E293B', borderColor: '#334155' })]}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <ChevronLeft size={14} color={resolvedDark ? palette.text : '#475569'} />
          <Text style={[styles.wizardBackBtnText, resolvedDark && { color: palette.text }]}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.wizardNextBtn,
            isNeutralDark && isStep2Valid && !isSubmitting && primaryBtn,
            { gap: 8 },
            (!isStep2Valid || isSubmitting) && styles.wizardNextBtnDisabled,
          ]}
          onPress={onNext}
          disabled={!isStep2Valid || isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={[styles.wizardNextBtnText, isNeutralDark && isStep2Valid && !isSubmitting && primaryBtnText]}>Continue</Text>
          <ArrowRight size={18} color={isNeutralDark && isStep2Valid && !isSubmitting ? palette.accentText : '#FFFFFF'} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
