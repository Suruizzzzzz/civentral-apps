import React from 'react';
import {
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleX,
  GraduationCap,
  Pencil,
  Search,
  X,
} from 'lucide-react-native';
import { PartnerSchoolLookupItem } from '../api/ScholarshipProgramApi';
import { CourseSuggestion } from '../constants/courseSuggestions';
import { styles } from '../styles/NewApplicantApplication.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface FullVideoGuideModalProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  videoDeclarationGuideImg: any;
}

export function FullVideoGuideModal({
  visible,
  onClose,
  isDarkMode: propDark,
  videoDeclarationGuideImg,
}: FullVideoGuideModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.fullImageModalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.85)' }]}>
        <View style={[styles.fullImageModalCard, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B' })]}>
          <View style={styles.fullImageModalHeader}>
            <Text style={[styles.fullImageModalTitle, isDarkMode && { color: palette.text }]}>
              Video Declaration Guide
            </Text>
            <TouchableOpacity
              style={[styles.fullImageModalCloseBtn, isDarkMode && (isNeutralDark ? elevated : { backgroundColor: '#334155' })]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <CircleX size={14} color={isDarkMode ? palette.text : '#475569'} />
              <Text style={[styles.fullImageModalCloseText, isDarkMode && { color: palette.text }]}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.fullImageModalScroll} showsVerticalScrollIndicator={true}>
            <Image
              source={videoDeclarationGuideImg}
              style={styles.fullImageModalImage}
              resizeMode="contain"
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export interface SchoolModalProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  schoolSearchQuery: string;
  setSchoolSearchQuery: (val: string) => void;
  onSelectManual: () => void;
  modalFilteredPartnerSchools: PartnerSchoolLookupItem[];
  selectedPartnerSchoolId: number | null;
  onSelectSchool: (school: PartnerSchoolLookupItem) => void;
}

export function SchoolModal({
  visible,
  onClose,
  isDarkMode: propDark,
  schoolSearchQuery,
  setSchoolSearchQuery,
  onSelectManual,
  modalFilteredPartnerSchools,
  selectedPartnerSchoolId,
  onSelectSchool,
}: SchoolModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, iconTile } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={[styles.modalBackdrop, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.schoolModalContainer, isDarkMode && { backgroundColor: isNeutralDark ? palette.bg : '#0F172A' }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.schoolModalHeader}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.schoolModalTitle, isDarkMode && { color: palette.text }]}>
                Select Partner School
              </Text>
              <Text style={[styles.schoolModalSubtitle, isDarkMode && { color: palette.textMuted }]}>
                Choose from accredited partner institutions
              </Text>
            </View>
            <TouchableOpacity
              style={styles.schoolModalCloseBtn}
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={22} color={isDarkMode ? palette.textMuted : '#64748B'} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={[styles.schoolSearchContainer, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' })]}>
            <Search size={16} color={isDarkMode ? palette.textMuted : '#64748B'} />
            <TextInput
              style={[styles.schoolSearchInput, isDarkMode && { color: palette.text }]}
              value={schoolSearchQuery}
              onChangeText={setSchoolSearchQuery}
              placeholder="Search school name or code..."
              placeholderTextColor={isDarkMode ? palette.textMuted : '#94A3B8'}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {schoolSearchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSchoolSearchQuery('')}>
                <CircleX size={16} color={isDarkMode ? palette.textMuted : '#64748B'} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* "School not listed? Enter manually" banner */}
          <TouchableOpacity
            style={[
              styles.manualSchoolBanner,
              isDarkMode && (isNeutralDark
                ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
                : { backgroundColor: '#082F49', borderColor: '#1E3A8A' }),
            ]}
            onPress={onSelectManual}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={[styles.manualSchoolIconCircle, isNeutralDark && iconTile]}>
                <Pencil size={14} color={isNeutralDark ? palette.accent : '#FFFFFF'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.manualSchoolTitle, isDarkMode && { color: palette.accent }]}>
                  School not listed? Enter manually
                </Text>
                <Text style={[styles.manualSchoolSubtitle, isDarkMode && { color: isNeutralDark ? palette.textSecondary : '#BFDBFE' }]}>
                  Apply with any standard or non-partner school
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={palette.accent} />
          </TouchableOpacity>

          {/* Partner Schools List */}
          <ScrollView
            style={{ maxHeight: 340 }}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
          >
            {modalFilteredPartnerSchools.length === 0 ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <GraduationCap size={40} color={isDarkMode ? palette.textMuted : '#CBD5E1'} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: isDarkMode ? palette.textMuted : '#64748B', marginTop: 8 }}>
                  No partner schools found
                </Text>
                <Text style={{ fontSize: 12, color: isDarkMode ? palette.textMuted : '#94A3B8', marginTop: 2, textAlign: 'center' }}>
                  Tap the option above to enter your school manually.
                </Text>
              </View>
            ) : (
              modalFilteredPartnerSchools.map((school) => {
                const isSelected = selectedPartnerSchoolId === school.institution_id;
                return (
                  <TouchableOpacity
                    key={school.institution_id}
                    style={[
                      styles.schoolListItem,
                      isSelected && [styles.schoolListItemActive, isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B' }],
                      isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#1E293B' },
                    ]}
                    onPress={() => onSelectSchool(school)}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={[
                          styles.schoolItemName,
                          isSelected && { color: '#1E3A8A' },
                          isDarkMode && { color: isSelected ? palette.accent : palette.text },
                        ]}
                        numberOfLines={2}
                      >
                        {school.institution_name}
                      </Text>
                      <Text style={{ fontSize: 11, color: isDarkMode ? palette.textMuted : '#94A3B8', marginTop: 2 }}>
                        Registered Partner School
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.schoolCodeBadge, isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B' }]}>
                        <Text style={[styles.schoolCodeText, isDarkMode && { color: palette.accent }]}>
                          {school.institution_code}
                        </Text>
                      </View>
                      {isSelected ? (
                        <CheckCircle2 size={18} color={palette.accent} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export interface CourseModalProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  isSeniorHighProgram: boolean;
  courseSearchQuery: string;
  setCourseSearchQuery: (val: string) => void;
  onSelectManual: () => void;
  modalFilteredCourses: CourseSuggestion[];
  courseProgram: string;
  onSelectCourse: (course: CourseSuggestion) => void;
}

export function CourseModal({
  visible,
  onClose,
  isDarkMode: propDark,
  isSeniorHighProgram,
  courseSearchQuery,
  setCourseSearchQuery,
  onSelectManual,
  modalFilteredCourses,
  courseProgram,
  onSelectCourse,
}: CourseModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated, iconTile } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={[styles.modalBackdrop, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.schoolModalContainer, isDarkMode && { backgroundColor: isNeutralDark ? palette.bg : '#0F172A' }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.schoolModalHeader}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.schoolModalTitle, isDarkMode && { color: palette.text }]}>
                {isSeniorHighProgram ? 'Select Senior High Strand' : 'Select Academic Program'}
              </Text>
              <Text style={[styles.schoolModalSubtitle, isDarkMode && { color: palette.textMuted }]}>
                {isSeniorHighProgram
                  ? 'Accredited DepEd Senior High School Strands'
                  : 'Recognized College Degree Programs'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.schoolModalCloseBtn}
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={22} color={isDarkMode ? palette.textMuted : '#64748B'} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={[styles.schoolSearchContainer, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B', borderColor: '#334155' })]}>
            <Search size={16} color={isDarkMode ? palette.textMuted : '#64748B'} />
            <TextInput
              style={[styles.schoolSearchInput, isDarkMode && { color: palette.text }]}
              value={courseSearchQuery}
              onChangeText={setCourseSearchQuery}
              placeholder={isSeniorHighProgram ? 'Search strand name or code (e.g. STEM, ICT)...' : 'Search course name or code...'}
              placeholderTextColor={isDarkMode ? palette.textMuted : '#94A3B8'}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {courseSearchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setCourseSearchQuery('')}>
                <CircleX size={16} color={isDarkMode ? palette.textMuted : '#64748B'} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* "Other / Enter custom course" banner */}
          <TouchableOpacity
            style={[
              styles.manualSchoolBanner,
              isDarkMode && (isNeutralDark
                ? { backgroundColor: palette.accentSurface, borderColor: palette.accentBorder }
                : { backgroundColor: '#082F49', borderColor: '#1E3A8A' }),
            ]}
            onPress={onSelectManual}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={[styles.manualSchoolIconCircle, isNeutralDark && iconTile]}>
                <Pencil size={14} color={isNeutralDark ? palette.accent : '#FFFFFF'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.manualSchoolTitle, isDarkMode && { color: palette.accent }]}>
                  Other / Enter custom course
                </Text>
                <Text style={[styles.manualSchoolSubtitle, isDarkMode && { color: isNeutralDark ? palette.textSecondary : '#BFDBFE' }]}>
                  {"Can't find your specific strand or program? Enter manually"}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={palette.accent} />
          </TouchableOpacity>

          {/* Course List */}
          <ScrollView
            style={{ maxHeight: 340 }}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
          >
            {modalFilteredCourses.length === 0 ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <BookOpen size={40} color={isDarkMode ? palette.textMuted : '#CBD5E1'} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: isDarkMode ? palette.textMuted : '#64748B', marginTop: 8 }}>
                  No matching courses found
                </Text>
                <Text style={{ fontSize: 12, color: isDarkMode ? palette.textMuted : '#94A3B8', marginTop: 2, textAlign: 'center' }}>
                  Tap the option above to enter your course manually.
                </Text>
              </View>
            ) : (
              modalFilteredCourses.map((course, idx) => {
                const selectedText = course.code ? `${course.name} (${course.code})` : course.name;
                const isSelected = courseProgram === selectedText || courseProgram === course.name;
                return (
                  <TouchableOpacity
                    key={`${course.name}_${course.code || idx}`}
                    style={[
                      styles.schoolListItem,
                      isSelected && [styles.schoolListItemActive, isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B' }],
                      isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#1E293B' },
                    ]}
                    onPress={() => onSelectCourse(course)}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={[
                          styles.schoolItemName,
                          isSelected && { color: '#1E3A8A' },
                          isDarkMode && { color: isSelected ? palette.accent : palette.text },
                        ]}
                        numberOfLines={2}
                      >
                        {course.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: isDarkMode ? palette.textMuted : '#94A3B8', marginTop: 2 }}>
                        {course.category || (isSeniorHighProgram ? 'Senior High School' : 'Degree Program')}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {course.code ? (
                        <View style={[styles.schoolCodeBadge, isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#1E293B' }]}>
                          <Text style={[styles.schoolCodeText, isDarkMode && { color: palette.accent }]}>
                            {course.code}
                          </Text>
                        </View>
                      ) : null}
                      {isSelected ? (
                        <CheckCircle2 size={18} color={palette.accent} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export interface SuffixModalProps {
  visible: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  suffix: string;
  suffixOptions: string[];
  onSelectSuffix: (opt: string) => void;
}

export function SuffixModal({
  visible,
  onClose,
  isDarkMode: propDark,
  suffix,
  suffixOptions,
  onSelectSuffix,
}: SuffixModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={[styles.suffixModalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={[styles.suffixModalCard, isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B' })]}
          onStartShouldSetResponder={() => true}
        >
          <Text style={[styles.suffixModalTitle, isDarkMode && { color: palette.text }]}>
            Select Name Suffix
          </Text>
          {suffixOptions.map((opt) => {
            const isSelected = suffix === opt || (!suffix && opt === 'None');
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.suffixModalItem, isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#334155' }]}
                onPress={() => onSelectSuffix(opt)}
              >
                <Text
                  style={[
                    styles.suffixModalItemText,
                    isDarkMode && { color: palette.textSecondary },
                    isSelected && styles.suffixModalItemTextActive,
                    isSelected && isDarkMode && { color: palette.accent },
                  ]}
                >
                  {opt}
                </Text>
                {isSelected ? (
                  <Check size={16} color={palette.accent} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}
