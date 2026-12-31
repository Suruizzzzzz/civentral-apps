import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/context/ThemeContext';

export type LegalDocumentTab = 'privacy' | 'terms';

export interface PrivacyPolicyModalProps {
  visible: boolean;
  onClose: () => void;
  initialTab?: LegalDocumentTab;
}

export function PrivacyPolicyModal({
  visible,
  onClose,
  initialTab = 'privacy',
}: PrivacyPolicyModalProps) {
  const { isNeutralDark } = useTheme();
  const [activeTab, setActiveTab] = useState<LegalDocumentTab>(initialTab);
  const [tabBarWidth, setTabBarWidth] = useState(0);
  const openKey = `${visible}:${initialTab}`;
  const [prevOpenKey, setPrevOpenKey] = useState(openKey);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (visible) {
      setActiveTab(initialTab);
    }
  }

  const tabSlotWidth = tabBarWidth > 24 ? (tabBarWidth - 24) / 2 : 0;
  const indicatorX = useSharedValue(activeTab === 'terms' ? tabSlotWidth + 8 : 0);

  useEffect(() => {
    indicatorX.value = withSpring(
      activeTab === 'terms' ? tabSlotWidth + 8 : 0,
      { damping: 18, stiffness: 180 }
    );
  }, [activeTab, tabSlotWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const handleSelectTab = (tab: LegalDocumentTab) => {
    if (tab === activeTab) return;
    Haptics.selectionAsync().catch(() => {});
    setActiveTab(tab);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.overlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.headerEyebrow}>CIVENTRAL CITY GOVERNMENT</Text>
              <Text style={styles.headerTitle}>
                {activeTab === 'privacy'
                  ? 'Data Privacy Notice (RA 10173)'
                  : 'Terms of Service'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Close privacy policy dialog"
            >
              <X size={16} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Tab Switcher */}
          <View
            style={styles.tabBar}
            onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}
          >
            {tabSlotWidth > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.tabIndicator,
                  { width: tabSlotWidth },
                  indicatorStyle,
                ]}
              />
            ) : null}
            <TouchableOpacity
              style={[styles.tabBtn, tabSlotWidth === 0 && activeTab === 'privacy' && styles.tabBtnActive]}
              onPress={() => handleSelectTab('privacy')}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, activeTab === 'privacy' && styles.tabTextActive]}>
                Privacy Policy (RA 10173)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, tabSlotWidth === 0 && activeTab === 'terms' && styles.tabBtnActive]}
              onPress={() => handleSelectTab('terms')}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, activeTab === 'terms' && styles.tabTextActive]}>
                Terms of Service
              </Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator
          >
            <Animated.View key={activeTab} entering={FadeIn.duration(180)} style={{ gap: 8 }}>
            {activeTab === 'privacy' ? (
              <>
                <Text style={styles.sectionHeading}>1. Legal Basis & Scope</Text>
                <Text style={styles.paragraph}>
                  The City Government of Civentral (civentral.gov.ph) collects and processes personal and sensitive personal information strictly in accordance with Republic Act No. 10173 (Data Privacy Act of 2012), its Implementing Rules and Regulations, and Commission on Audit (COA) public-fund accountability standards.
                </Text>

                <Text style={styles.sectionHeading}>2. Information We Collect</Text>
                <Text style={styles.paragraph}>
                  • Identity & Contact Data: Full legal name, email address, Philippine mobile number, date of birth, residential address, and Civentral Citizen ID number.{'\n'}
                  • Education & Scholarship Records: Academic institution details, course/year level, grades/GWA, enrollment certificates (COR), statements of account (SOA), and submitted supporting documents.{'\n'}
                  • Security & Audit Metadata: Login timestamps, OTP verification records, and session integrity tokens.
                </Text>

                <Text style={styles.sectionHeading}>3. Purpose of Processing</Text>
                <Text style={styles.paragraph}>
                  Your information is used solely to verify citizen identity, assess scholarship eligibility, administer renewals and grant disbursements, prevent duplicate or fraudulent claims, and issue official digital certificates.
                </Text>

                <Text style={styles.sectionHeading}>4. Data Protection & Retention</Text>
                <Text style={styles.paragraph}>
                  All data is transmitted over TLS encryption, protected by role-based access controls, and logged for audit integrity. Academic and financial disbursement records are retained only as long as necessary to fulfill scholarship administration and statutory COA audit requirements.
                </Text>

                <Text style={styles.sectionHeading}>5. Your Rights Under RA 10173</Text>
                <Text style={styles.paragraph}>
                  You hold the Right to be Informed, Right to Access, Right to Rectification/Correction, Right to Object, and Right to Erasure or Blocking. Verified citizens can exercise PII anonymization directly inside Settings via “Request Data Deletion / Account Erasure” once active applications or pending grant releases are settled.{'\n\n'}
                  Data Protection Officer: dpo@civentral.gov.ph • Official Portal: civentral.gov.ph
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.sectionHeading}>1. Acceptance of Terms</Text>
                <Text style={styles.paragraph}>
                  By registering or signing in to the Civentral City Mobile Portal (civentral.gov.ph), you agree to abide by these Terms of Service and applicable municipal ordinances governing public education assistance.
                </Text>

                <Text style={styles.sectionHeading}>2. Truthful Information & Supporting Records</Text>
                <Text style={styles.paragraph}>
                  Applicants and scholars must provide accurate, up-to-date identity and academic records. Submitting falsified grades, altered certificates, or misleading eligibility details is grounds for immediate disqualification, revocation of grants, and legal action under applicable Philippine laws.
                </Text>

                <Text style={styles.sectionHeading}>3. Account Security</Text>
                <Text style={styles.paragraph}>
                  You are responsible for safeguarding your password, biometric device access, and One-Time Passcodes (OTP). Never share verification codes or session credentials with third parties.
                </Text>

                <Text style={styles.sectionHeading}>4. Service Availability & Governance</Text>
                <Text style={styles.paragraph}>
                  Scholarship slots, renewal eligibility, and grant releases remain subject to budget appropriations, screening committee verification, and municipal guidelines of Civentral City.
                </Text>
              </>
            )}
            </Animated.View>
          </ScrollView>

          {/* Acknowledge Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.ackBtn} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.ackBtnText}>I Understand</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    maxHeight: '86%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#1E3A8A',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  tabBar: {
    flexDirection: 'row',
    padding: 8,
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    position: 'relative',
  },
  tabIndicator: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    left: 8,
    borderRadius: 10,
    backgroundColor: '#1E3A8A',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    zIndex: 1,
  },
  tabBtnActive: {
    backgroundColor: '#1E3A8A',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 18,
    gap: 8,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 6,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    color: '#475569',
  },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  ackBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  ackBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
