import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { formatCurrency } from '@/src/utils';
import { CitizenGrantOverviewData } from '../grant/api/grantApi';
import { CitizenGrantReleaseItem } from '../grant/api/grantReleaseApi';
import { styles } from './styles/MyApplication.styles';
import { getBadgeConfig } from './useMyApplication';

export interface MyApplicationGrantSectionProps {
  showGrantContinuation: boolean;
  hasExistingGrantApp: boolean;
  isGrantEligible: boolean;
  academicPeriod?: { academic_year?: string; term?: string } | null;
  grantOverview: CitizenGrantOverviewData | null;
  grantReleases: CitizenGrantReleaseItem[];
  isDarkMode: boolean;
  router: ReturnType<typeof useRouter>;
}

export function MyApplicationGrantSection({
  showGrantContinuation,
  hasExistingGrantApp,
  isGrantEligible,
  academicPeriod,
  grantOverview,
  grantReleases,
  isDarkMode,
  router,
}: MyApplicationGrantSectionProps) {
  return (
    <>
          {/* D. SCHOLARSHIP GRANT CONTINUATION SECTION (SEPARATED VISUALLY) */}
          {showGrantContinuation && (
            <View style={{ marginTop: 8 }}>
              {/* SUBSECTION 1: GRANT APPLICATION CONTINUATION */}
              {hasExistingGrantApp && grantOverview?.application ? (
                /* SCENARIO 1: EXISTING GRANT APPLICATION */
                <View
                  style={[
                    styles.grantCard,
                    isDarkMode && {
                      backgroundColor: '#1E293B',
                      borderColor: '#0D9488',
                    },
                  ]}
                >
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.sectionTitle,
                          { color: isDarkMode ? '#2DD4BF' : '#0F766E', marginBottom: 2 },
                        ]}
                      >
                        Scholarship Grant Application
                      </Text>
                      <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
                        Financial assistance & tuition grant workflow
                      </Text>
                    </View>
                    {(() => {
                      const grantBadge = getBadgeConfig(grantOverview.application?.grant_status);
                      return <Badge label={grantBadge.label} variant={grantBadge.variant} />;
                    })()}
                  </View>

                  <Text
                    style={{
                      fontSize: 13,
                      color: isDarkMode ? '#CBD5E1' : '#334155',
                      lineHeight: 19,
                      marginTop: 4,
                      marginBottom: 12,
                    }}
                  >
                    {grantOverview.application.grant_status === 'Submitted'
                      ? 'Your grant requirements have been submitted and are awaiting administrative verification.'
                      : grantOverview.application.grant_status === 'Under Review'
                      ? 'Your submitted grant requirements are currently being evaluated.'
                      : grantOverview.application.grant_status === 'Approved for Payroll'
                      ? 'Your grant application has completed evaluation and is queued for payroll processing.'
                      : grantOverview.application.grant_status === 'For Compliance'
                      ? 'One or more required grant documents need your correction or replacement.'
                      : 'Your scholarship grant application is active for the current academic period.'}
                  </Text>

                  <View
                    style={[
                      styles.infoGrid,
                      {
                        backgroundColor: isDarkMode ? '#0F172A' : '#F0FDFA',
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#134E4A' : '#CCFBF1',
                      },
                    ]}
                  >
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Grant Code</Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { color: isDarkMode ? '#2DD4BF' : '#0F766E', fontWeight: '800' },
                        ]}
                      >
                        {grantOverview.application.grant_application_code}
                      </Text>
                    </View>

                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Academic Term</Text>
                      <Text style={[styles.infoValue, isDarkMode && { color: '#F8FAFC' }]}>
                        AY {grantOverview.application.academic_year} • {grantOverview.application.academic_term}
                      </Text>
                    </View>

                    {grantOverview.application.document_summary && (
                      <View style={styles.infoRow}>
                        <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Requirements</Text>
                        <Text style={[styles.infoValue, isDarkMode && { color: '#F8FAFC' }]}>
                          {grantOverview.application.document_summary.submitted_count} of{' '}
                          {grantOverview.application.document_summary.required_count} submitted
                        </Text>
                      </View>
                    )}
                  </View>

                  <TouchableOpacity
                    style={styles.grantActionBtn}
                    onPress={() => router.push('/education/grant' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.grantActionBtnText}>View Scholarship Grant</Text>
                    <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : isGrantEligible ? (
                /* SCENARIO 2: APPROVED APPLICATION, READY TO START GRANT */
                <View
                  style={[
                    styles.grantCard,
                    isDarkMode && {
                      backgroundColor: '#1E293B',
                      borderColor: '#0D9488',
                    },
                  ]}
                >
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.sectionTitle,
                          { color: isDarkMode ? '#2DD4BF' : '#0F766E', marginBottom: 2 },
                        ]}
                      >
                        Scholarship Grant
                      </Text>
                      <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
                        Next step for approved scholars
                      </Text>
                    </View>
                    <Badge label="ACTION AVAILABLE" variant="success" />
                  </View>

                  <Text
                    style={{
                      fontSize: 13,
                      color: isDarkMode ? '#CBD5E1' : '#334155',
                      lineHeight: 19,
                      marginTop: 4,
                      marginBottom: 12,
                    }}
                  >
                    Your scholarship application has been approved. Complete the required grant documents (Certificate of Registration and Statement of Account) for this academic period to receive your educational assistance.
                  </Text>

                  <View
                    style={[
                      styles.infoGrid,
                      {
                        backgroundColor: isDarkMode ? '#0F172A' : '#F0FDFA',
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#134E4A' : '#CCFBF1',
                      },
                    ]}
                  >
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Academic Period</Text>
                      <Text style={[styles.infoValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {grantOverview?.current_academic_period?.academic_year || academicPeriod?.academic_year || 'AY 2026-2027'} (
                        {grantOverview?.current_academic_period?.term || academicPeriod?.term || 'Current Term'})
                      </Text>
                    </View>

                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Required Action</Text>
                      <Text style={[styles.infoValue, { color: isDarkMode ? '#2DD4BF' : '#0F766E', fontWeight: '700' }]}>
                        Submit Grant Documents
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.grantActionBtn}
                    onPress={() => router.push('/education/grant' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.grantActionBtnText}>Open Scholarship Grant</Text>
                    <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* SUBSECTION 2: GRANT DISTRIBUTION PROGRESSION (WHEN RELEASES EXIST) */}
              {grantReleases && grantReleases.length > 0 && (
                <View
                  style={[
                    styles.distributionCard,
                    isDarkMode && {
                      backgroundColor: '#1E293B',
                      borderColor: '#EA580C',
                    },
                  ]}
                >
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.sectionTitle,
                          { color: isDarkMode ? '#FB923C' : '#EA580C', marginBottom: 2 },
                        ]}
                      >
                        Grant Distribution
                      </Text>
                      <Text style={{ fontSize: 12, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
                        Authorized disbursement schedule
                      </Text>
                    </View>
                    <Badge
                      label={
                        grantReleases[0].release_status === 'Completed' || grantReleases[0].release_status === 'Released'
                          ? 'DISBURSED'
                          : 'PROCESSING'
                      }
                      variant={
                        grantReleases[0].release_status === 'Completed' || grantReleases[0].release_status === 'Released'
                          ? 'success'
                          : 'warning'
                      }
                    />
                  </View>

                  <View
                    style={[
                      styles.infoGrid,
                      {
                        backgroundColor: isDarkMode ? '#0F172A' : '#FFF7ED',
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#7C2D12' : '#FFEDD5',
                        marginTop: 6,
                      },
                    ]}
                  >
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Release Reference</Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { color: isDarkMode ? '#FB923C' : '#EA580C', fontWeight: '800' },
                        ]}
                      >
                        {grantReleases[0].release_code || (grantReleases[0].grant_release_id ? `REL-${grantReleases[0].grant_release_id}` : '—')}
                      </Text>
                    </View>

                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Approved Amount</Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { fontWeight: '800', color: isDarkMode ? '#F8FAFC' : '#0F172A' },
                        ]}
                      >
                        {formatCurrency(grantReleases[0].authorized_amount)}
                      </Text>
                    </View>

                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, isDarkMode && { color: '#94A3B8' }]}>Disbursement Status</Text>
                      <Text style={[styles.infoValue, isDarkMode && { color: '#F8FAFC' }]}>
                        {grantReleases[0].release_status}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.distributionActionBtn}
                    onPress={() => router.push('/education/distribution' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.distributionActionBtnText}>View Distribution Schedule</Text>
                    <IconSymbol name="chevron.right" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
    </>
  );
}
