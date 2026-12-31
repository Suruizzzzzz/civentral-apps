import React from 'react';
import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeGoBack } from '@/src/utils';
import { ShieldCheck } from 'lucide-react-native';
import { AppDialog } from '@/src/components/ui/AppDialog';
import { DirectionalStepView } from '@/src/components/ui/DirectionalStepView';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useEducationTheme } from '../styles/common.styles';
import { styles } from './styles/NewApplicantApplication.styles';

import {
  Step1PersonalInfo,
  Step3AcademicBackground,
  Step5DocumentUploads,
  Step6VideoDeclaration,
  FullVideoGuideModal,
  SchoolModal,
  CourseModal,
  SuffixModal,
  WizardStepperHeader,
  ApplicationSuccessView,
  useNewApplicantWizard,
  SUFFIX_OPTIONS,
  formatPhoneNumber,
} from './steps';

const videoDeclarationGuideImg = require('@/assets/images/video-inter.png');

export function NewApplicantApplicationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    program_id?: string | string[];
    programId?: string | string[];
    id?: string | string[];
    selectedProgramId?: string | string[];
    program?: any;
    program_name?: string;
    programName?: string;
    [key: string]: any;
  }>();

  const { isDarkMode, isNeutralDark, palette, card } =
    useEducationTheme();
  const insets = useSafeAreaInsets();
  const { scrollViewRef, ...w } = useNewApplicantWizard(params, router);

  if (w.submitResult) {
    return (
      <ApplicationSuccessView
        submitResult={w.submitResult}
        isDarkMode={isDarkMode}
        onTrackApplication={() => {
          if (router.canDismiss?.()) {
            router.dismissAll();
          }
          router.replace('/education/dashboard' as any);
        }}
      />
    );
  }

  return (
    <SharedAxisZView animateOnBack>
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      {/* PINNED BACK HEADER & STEPPER */}
      <View
        style={{
          backgroundColor: palette.bg,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 6,
          borderBottomWidth: 1,
          borderBottomColor: isDarkMode ? palette.divider : '#E2E8F0',
        }}
      >
        <SeamlessBackHeader
          label={
            w.currentStep === 1
              ? 'Back to Details'
              : w.currentStep === 2
                ? 'Back to Personal'
                : w.currentStep === 3
                  ? 'Back to Academic'
                  : 'Back to Documents'
          }
          onPress={w.handleTopBackPress}
          containerStyle={{ marginBottom: w.program && !w.fetchError ? 4 : 0 }}
        />

        {w.program && !w.fetchError && !w.isVerificationLoading && w.isVerifiedCitizen ? (
          <WizardStepperHeader
            program={w.program}
            currentStep={w.currentStep}
            isDarkMode={isDarkMode}
            onGoToStep={w.handleGoToStep}
          />
        ) : null}
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.container,
          { paddingTop: 14, paddingBottom: Math.max(insets.bottom + 124, 136) },
        ]}
        showsVerticalScrollIndicator={false}
        style={{
          flex: 1,
          backgroundColor:
            w.currentStep === 4
              ? isDarkMode
                ? isNeutralDark
                  ? palette.bg
                  : '#0B1120'
                : '#F4F6F9'
              : palette.bg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={w.refreshing}
            onRefresh={w.onRefresh}
            tintColor={palette.accent}
            colors={[palette.accentFill]}
          />
        }
      >

      {/* ERROR STATE */}
      {w.fetchError ? (
        <View style={[styles.sectionCard, isDarkMode && card, { borderColor: '#EF4444', borderWidth: 1, padding: 16 }]}>
          <Text style={{ color: '#EF4444', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            {w.fetchError}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: palette.accentFill,
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: 8,
              alignSelf: 'flex-start',
            }}
            onPress={() => {
              w.setIsLoading(true);
              w.loadData();
            }}
          >
            <Text style={{ color: palette.accentText, fontWeight: '600' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : w.isLoading || w.isVerificationLoading ? (
        <View style={{ gap: 16 }}>
          <Skeleton height={120} borderRadius={16} />
          <Skeleton height={220} borderRadius={16} />
          <Skeleton height={240} borderRadius={16} />
        </View>
      ) : w.program && !w.isVerifiedCitizen ? (
        <View
          style={[
            styles.sectionCard,
            {
              borderColor: isDarkMode ? '#B45309' : '#F59E0B',
              borderWidth: 1,
              padding: 20,
              alignItems: 'center',
            },
            isDarkMode && (isNeutralDark ? card : { backgroundColor: '#1E293B' }),
          ]}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: isDarkMode ? '#451A03' : '#FEF3C7',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <ShieldCheck
              size={28}
              color={isDarkMode ? '#FBBF24' : '#D97706'}
            />
          </View>
          <Text
            style={[
              styles.sectionTitle,
              { textAlign: 'center', marginBottom: 8 },
              isDarkMode && { color: '#F8FAFC' },
            ]}
          >
            Resident Verification Required
          </Text>
          <Text
            style={[
              styles.sectionSubtitle,
              { textAlign: 'center', marginBottom: 18 },
              isDarkMode && { color: '#CBD5E1' },
            ]}
          >
            {w.verificationStatus === 'Pending' || w.verificationStatus === 'Under_Review'
              ? 'Your citizen verification is currently under review. Verified resident status is required before applying for a scholarship.'
              : w.verificationStatus === 'Returned_For_Correction'
                ? 'Your citizen verification requires corrections before you can submit a scholarship application.'
                : w.verificationStatus === 'Rejected'
                  ? 'Your previous verification request was rejected. Please submit valid verification documents to apply.'
                  : 'Verified resident status is required before applying for a scholarship. Verify your account to unlock applications.'}
          </Text>
          <TouchableOpacity
            style={{
              width: '100%',
              backgroundColor: isDarkMode ? '#B45309' : '#D97706',
              paddingVertical: 13,
              paddingHorizontal: 18,
              borderRadius: 10,
              alignItems: 'center',
              marginBottom: 10,
            }}
            onPress={() => router.push('/(auth)/verify-citizen' as any)}
            activeOpacity={0.85}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
              Verify Account to Apply
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              paddingVertical: 8,
              paddingHorizontal: 16,
            }}
            onPress={() => safeGoBack(router, '/education/new-applicant')}
            activeOpacity={0.7}
          >
            <Text style={{ color: isDarkMode ? '#94A3B8' : '#64748B', fontSize: 13, fontWeight: '600' }}>
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      ) : w.program ? (
        <>
          {/* SUBMIT ERROR BANNER */}
          {w.submitError ? (
            <View style={[styles.sectionCard, { borderColor: '#EF4444', borderWidth: 1, padding: 14, marginBottom: 14 }]}>
              <Text style={{ color: '#EF4444', fontSize: 14, fontWeight: '600' }}>
                {w.submitError}
              </Text>
            </View>
          ) : null}

          <DirectionalStepView step={w.currentStep}>
            {/* STEP 1: PERSONAL INFORMATION */}
            {w.currentStep === 1 ? (
            <Step1PersonalInfo
              email={w.email}
              setEmail={w.setEmail}
              phoneDigits={w.phoneDigits}
              handlePhoneChange={w.handlePhoneChange}
              formatPhoneNumber={formatPhoneNumber}
              firstName={w.firstName}
              setFirstName={w.setFirstName}
              middleName={w.middleName}
              setMiddleName={w.setMiddleName}
              noMiddleName={w.noMiddleName}
              setNoMiddleName={w.setNoMiddleName}
              lastName={w.lastName}
              setLastName={w.setLastName}
              suffix={w.suffix}
              residentialAddress={w.residentialAddress}
              setResidentialAddress={w.setResidentialAddress}
              isVerifiedCitizen={w.isVerifiedCitizen}
              citizenVerificationData={w.citizenVerificationData}
              isVerificationLoading={w.isVerificationLoading}
              isNoticeDismissed={w.isNoticeDismissed}
              setIsNoticeDismissed={w.setIsNoticeDismissed}
              isSubmitting={w.isSubmitting}
              isDarkMode={isDarkMode}
              insets={insets}
              onNext={w.handleNextFromStep1}
              onOpenSuffixModal={() => w.setShowSuffixModal(true)}
              onNavigateVerifyCitizen={() => router.push('/(auth)/verify-citizen' as any)}
            />
          ) : null}

          {/* STEP 2: ACADEMIC & SCHOOL INFORMATION */}
          {w.currentStep === 2 ? (
            <Step3AcademicBackground
              isDarkMode={isDarkMode}
              isManualSchool={w.isManualSchool}
              setIsManualSchool={w.setIsManualSchool}
              institutionName={w.institutionName}
              setInstitutionName={w.setInstitutionName}
              partnerSchools={w.partnerSchools}
              selectedPartnerSchool={w.selectedPartnerSchool}
              setSelectedPartnerSchoolId={w.setSelectedPartnerSchoolId}
              isSeniorHighProgram={w.isSeniorHighProgram}
              isManualCourse={w.isManualCourse}
              setIsManualCourse={w.setIsManualCourse}
              courseProgram={w.courseProgram}
              setCourseProgram={w.setCourseProgram}
              availableProgramCourses={w.availableProgramCourses}
              onSelectCourseOption={w.handleSelectCourse}
              clearFieldError={w.clearFieldError}
              isCourseSuggestionSelected={w.isCourseSuggestionSelected}
              availableYearLevels={w.availableYearLevels}
              yearLevel={w.yearLevel}
              setYearLevel={w.setYearLevel}
              isYearDropdownOpen={w.isYearDropdownOpen}
              setIsYearDropdownOpen={w.setIsYearDropdownOpen}
              gwa={w.gwa}
              gwaRequirement={w.gwaValidation.requirement}
              gwaError={w.gwaValidation.inlineError}
              isStep2Valid={w.isStep2Valid}
              studentIdLrn={w.studentIdLrn}
              setStudentIdLrn={w.setStudentIdLrn}
              setGwa={w.setGwa}
              gradingScale={w.gradingScale}
              setGradingScale={w.setGradingScale}
              unitsEnrolled={w.unitsEnrolled}
              setUnitsEnrolled={w.setUnitsEnrolled}
              enrollmentType={w.enrollmentType}
              setEnrollmentType={w.setEnrollmentType}
              noFailingGradesDeclared={w.noFailingGradesDeclared}
              setNoFailingGradesDeclared={w.setNoFailingGradesDeclared}
              isSubmitting={w.isSubmitting}
              insets={insets}
              onBack={w.handleBackToStep1}
              onNext={w.handleNextFromStep2}
              stepNumber={2}
              totalSteps={4}
            />
          ) : null}

          {/* STEP 3: REQUIRED DOCUMENTS */}
          {w.currentStep === 3 ? (
            <Step5DocumentUploads
              requiredDocsList={w.requiredDocsList}
              files={w.files}
              docValidations={w.docValidations}
              fieldErrors={w.fieldErrors}
              onPickDocument={w.handlePickDocument}
              onOpenFullGuideModal={() => w.setShowFullGuideModal(true)}
              videoDeclarationGuideImg={videoDeclarationGuideImg}
              isDarkMode={isDarkMode}
              stepNumber={3}
              totalSteps={4}
              insets={insets}
              isStep3Valid={w.isStep3Valid}
              onBack={w.handleBackToStep2}
              onNext={w.handleNextFromStep3}
            />
          ) : null}

          {/* STEP 4: FINAL VERIFICATION */}
          {w.currentStep === 4 ? (
            <Step6VideoDeclaration
              programName={w.program?.program_name}
              firstName={w.firstName}
              middleName={w.middleName}
              lastName={w.lastName}
              suffix={w.suffix}
              verifiedFullName={w.verifiedFullName}
              email={w.email}
              phoneDigits={w.phoneDigits}
              formatPhoneNumber={formatPhoneNumber}
              isVerifiedCitizen={w.isVerifiedCitizen}
              citizenVerificationData={w.citizenVerificationData}
              residentialAddress={w.residentialAddress}
              institutionName={w.institutionName}
              selectedPartnerSchool={w.selectedPartnerSchool}
              courseProgram={w.courseProgram}
              yearLevel={w.yearLevel}
              studentIdLrn={w.studentIdLrn}
              gwa={w.gwa}
              gradingScale={w.gradingScale}
              unitsEnrolled={w.unitsEnrolled}
              enrollmentType={w.enrollmentType}
              noFailingGradesDeclared={w.noFailingGradesDeclared}
              requiredDocsList={w.requiredDocsList}
              files={w.files}
              isDeclarationChecked={w.isDeclarationChecked}
              setIsDeclarationChecked={w.setIsDeclarationChecked}
              isFormValid={w.isFormValid}
              isSubmitting={w.isSubmitting}
              isSlowConnection={w.isSlowConnection}
              uploadProgress={w.uploadProgress}
              submitError={w.submitError}
              isDarkMode={isDarkMode}
              insets={insets}
              onEditDetails={() => w.handleGoToStep(1)}
              onEditAcademic={() => w.handleGoToStep(2)}
              onEditDocuments={() => w.handleGoToStep(3)}
              onBack={w.handleBackToStep3}
              onSubmitPress={w.handleSubmitPress}
            />
          ) : null}
          </DirectionalStepView>
        </>
      ) : null}

      {/* FULL VIDEO GUIDE MODAL */}
      <FullVideoGuideModal
        visible={w.showFullGuideModal}
        onClose={() => w.setShowFullGuideModal(false)}
        isDarkMode={isDarkMode}
        videoDeclarationGuideImg={videoDeclarationGuideImg}
      />

      {/* PARTNER SCHOOL SELECTION MODAL */}
      <SchoolModal
        visible={w.showSchoolModal}
        onClose={() => w.setShowSchoolModal(false)}
        isDarkMode={isDarkMode}
        schoolSearchQuery={w.schoolSearchQuery}
        setSchoolSearchQuery={w.setSchoolSearchQuery}
        onSelectManual={() => {
          w.setIsManualSchool(true);
          w.setSelectedPartnerSchoolId(null);
          w.setShowSchoolModal(false);
        }}
        modalFilteredPartnerSchools={w.modalFilteredPartnerSchools}
        selectedPartnerSchoolId={w.selectedPartnerSchoolId}
        onSelectSchool={(school) => {
          w.setInstitutionName(school.institution_name);
          w.setSelectedPartnerSchoolId(school.institution_id);
          w.setIsManualSchool(false);
          w.setShowSchoolModal(false);
        }}
      />

      {/* COURSE / STRAND SELECTION MODAL */}
      <CourseModal
        visible={w.showCourseModal}
        onClose={() => w.setShowCourseModal(false)}
        isDarkMode={isDarkMode}
        isSeniorHighProgram={w.isSeniorHighProgram}
        courseSearchQuery={w.courseSearchQuery}
        setCourseSearchQuery={w.setCourseSearchQuery}
        onSelectManual={() => {
          w.setIsManualCourse(true);
          w.setShowCourseModal(false);
        }}
        modalFilteredCourses={w.modalFilteredCourses}
        courseProgram={w.courseProgram}
        onSelectCourse={w.handleSelectCourse}
      />

      {/* SUFFIX SELECTION MODAL */}
      <SuffixModal
        visible={w.showSuffixModal}
        onClose={() => w.setShowSuffixModal(false)}
        isDarkMode={isDarkMode}
        suffix={w.suffix}
        suffixOptions={SUFFIX_OPTIONS}
        onSelectSuffix={(opt) => {
          w.setSuffix(opt === 'None' ? '' : opt);
          w.setShowSuffixModal(false);
        }}
      />
    </ScrollView>
    <AppDialog {...w.dialogProps} />
    </View>
    </SharedAxisZView>
  );
}
