import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { ProgressStage } from '../details/detailHelpers';
import { styles } from '../styles/ScholarshipDashboard.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface TerminalProgressTimelineProps {
  isWithdrawn: boolean;
  isDarkMode: boolean;
  stageList: ProgressStage[];
  application?: any;
  withdrawalDate?: string | null;
  withdrawalReason?: string | null;
  disapprovalDate?: string | null;
  disapprovalCategory?: string | null;
  disapprovalRemarks?: string | null;
  handleBrowse: () => void;
}

export function TerminalProgressTimeline({
  isWithdrawn,
  isDarkMode,
  stageList,
  application,
  withdrawalDate,
  withdrawalReason,
  disapprovalDate,
  disapprovalCategory,
  disapprovalRemarks,
  handleBrowse,
}: TerminalProgressTimelineProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, elevated, primaryBtn, primaryBtnText } =
    useEducationTheme();
  const resolvedDark = isDarkMode ?? themeDark;
  if (isWithdrawn) {
    return (
                <>
                  {/* Render completed stages before withdrawal (e.g. Stage 1) */}
                  <View style={styles.verticalTimelineRow}>
                    <View style={styles.verticalTimelineLeftCol}>
                      <View
                        style={[
                          styles.verticalTimelineDot,
                          styles.verticalTimelineDotCompleted,
                        ]}
                      >
                        <Check
                          size={13}
                          color="#FFFFFF"
                        />
                      </View>
                      <View
                        style={[
                          styles.verticalTimelineConnector,
                          styles.verticalTimelineConnectorCompleted,
                        ]}
                      />
                    </View>
                    <View
                      style={[
                        styles.verticalTimelineContentCard,
                        resolvedDark && (isNeutralDark ? elevated : {
                          backgroundColor: '#1E293B',
                          borderColor: '#334155',
                        }),
                      ]}
                    >
                      <View style={styles.verticalTimelineHeaderRow}>
                        <Text
                          style={[
                            styles.verticalTimelineTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          Application Submitted
                        </Text>
                        <View
                          style={[
                            styles.verticalTimelineStatusPill,
                            {
                              backgroundColor: isDarkMode
                                ? '#064E3B'
                                : '#DCFCE7',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.verticalTimelineStatusPillText,
                              {
                                color: isDarkMode ? '#4ADE80' : '#15803D',
                              },
                            ]}
                          >
                            COMPLETED
                          </Text>
                        </View>
                      </View>
                      {stageList[0]?.date ? (
                        <Text
                          style={[
                            styles.verticalTimelineDate,
                            isDarkMode && { color: '#4ADE80' },
                          ]}
                        >
                          {stageList[0].date}
                        </Text>
                      ) : null}
                      <Text
                        style={[
                          styles.verticalTimelineDesc,
                          isDarkMode && { color: '#94A3B8' },
                        ]}
                      >
                        Initial scholarship application and credentials submitted.
                      </Text>
                    </View>
                  </View>

                  {/* Terminal Divider */}
                  <View
                    style={[
                      styles.terminalDivider,
                      isDarkMode && { backgroundColor: '#334155' },
                    ]}
                  />

                  {/* TERMINAL WITHDRAWN CARD */}
                  <View
                    style={[
                      styles.withdrawnTerminalCard,
                      isDarkMode && {
                        backgroundColor: '#3B1D28',
                        borderColor: '#991B1B',
                      },
                    ]}
                  >
                    <View style={styles.withdrawnTerminalHeaderRow}>
                      <Text
                        style={[
                          styles.withdrawnTerminalTitle,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        APPLICATION WITHDRAWN
                      </Text>
                      <View
                        style={[
                          styles.withdrawnBadge,
                          isDarkMode && {
                            backgroundColor: '#4C1D24',
                            borderColor: '#F87171',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.withdrawnBadgeText,
                            isDarkMode && { color: '#F87171' },
                          ]}
                        >
                          TERMINATED
                        </Text>
                      </View>
                    </View>

                    <View style={styles.withdrawnMetaRow}>
                      <Text
                        style={[
                          styles.withdrawnMetaLabel,
                          isDarkMode && { color: '#FCA5A5' },
                        ]}
                      >
                        Withdrawn on:
                      </Text>
                      <Text
                        style={[
                          styles.withdrawnMetaVal,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        {withdrawalDate}
                      </Text>
                    </View>

                    <View style={styles.withdrawnMetaRow}>
                      <Text
                        style={[
                          styles.withdrawnMetaLabel,
                          isDarkMode && { color: '#FCA5A5' },
                        ]}
                      >
                        Reason:
                      </Text>
                      <Text
                        style={[
                          styles.withdrawnMetaVal,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        {withdrawalReason}
                      </Text>
                    </View>

                    {application?.application_code ? (
                      <View style={styles.withdrawnMetaRow}>
                        <Text
                          style={[
                            styles.withdrawnMetaLabel,
                            isDarkMode && { color: '#FCA5A5' },
                          ]}
                        >
                          Reference:
                        </Text>
                        <Text
                          style={[
                            styles.withdrawnMetaVal,
                            isDarkMode && { color: '#F87171' },
                          ]}
                        >
                          {application.application_code}
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      style={[
                        styles.withdrawnNotice,
                        isDarkMode && { color: '#CBD5E1' },
                      ]}
                    >
                      This scholarship application has been permanently
                      terminated. You are eligible to apply for another
                      available scholarship program.
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.withdrawnBrowseBtn,
                        resolvedDark && primaryBtn,
                      ]}
                      onPress={handleBrowse}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Browse available scholarships"
                    >
                      <Text style={[styles.withdrawnBrowseBtnText, isNeutralDark && primaryBtnText]}>
                        Browse Available Scholarships
                      </Text>
                      <ChevronRight
                        size={13}
                        color={isNeutralDark ? palette.accentText : '#FFFFFF'}
                      />
                    </TouchableOpacity>
                  </View>
                </>
    );
  }
  return (
                <>
                  {/* Render completed stages before disapproval */}
                  <View style={styles.verticalTimelineRow}>
                    <View style={styles.verticalTimelineLeftCol}>
                      <View
                        style={[
                          styles.verticalTimelineDot,
                          styles.verticalTimelineDotCompleted,
                        ]}
                      >
                        <Check
                          size={13}
                          color="#FFFFFF"
                        />
                      </View>
                      <View
                        style={[
                          styles.verticalTimelineConnector,
                          styles.verticalTimelineConnectorCompleted,
                        ]}
                      />
                    </View>
                    <View
                      style={[
                        styles.verticalTimelineContentCard,
                        resolvedDark && (isNeutralDark ? elevated : {
                          backgroundColor: '#1E293B',
                          borderColor: '#334155',
                        }),
                      ]}
                    >
                      <View style={styles.verticalTimelineHeaderRow}>
                        <Text
                          style={[
                            styles.verticalTimelineTitle,
                            isDarkMode && { color: '#F8FAFC' },
                          ]}
                        >
                          Application Submitted
                        </Text>
                        <View
                          style={[
                            styles.verticalTimelineStatusPill,
                            {
                              backgroundColor: isDarkMode
                                ? '#064E3B'
                                : '#DCFCE7',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.verticalTimelineStatusPillText,
                              {
                                color: isDarkMode ? '#4ADE80' : '#15803D',
                              },
                            ]}
                          >
                            COMPLETED
                          </Text>
                        </View>
                      </View>
                      {stageList[0]?.date ? (
                        <Text
                          style={[
                            styles.verticalTimelineDate,
                            isDarkMode && { color: '#4ADE80' },
                          ]}
                        >
                          {stageList[0].date}
                        </Text>
                      ) : null}
                      <Text
                        style={[
                          styles.verticalTimelineDesc,
                          isDarkMode && { color: '#94A3B8' },
                        ]}
                      >
                        Initial scholarship application and credentials submitted.
                      </Text>
                    </View>
                  </View>

                  {/* Terminal Divider */}
                  <View
                    style={[
                      styles.terminalDivider,
                      isDarkMode && { backgroundColor: '#334155' },
                    ]}
                  />

                  {/* TERMINAL DISAPPROVED CARD */}
                  <View
                    style={[
                      styles.withdrawnTerminalCard,
                      isDarkMode && {
                        backgroundColor: '#3B1D28',
                        borderColor: '#991B1B',
                      },
                    ]}
                  >
                    <View style={styles.withdrawnTerminalHeaderRow}>
                      <Text
                        style={[
                          styles.withdrawnTerminalTitle,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        APPLICATION DISAPPROVED
                      </Text>
                      <View
                        style={[
                          styles.withdrawnBadge,
                          isDarkMode && {
                            backgroundColor: '#4C1D24',
                            borderColor: '#F87171',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.withdrawnBadgeText,
                            isDarkMode && { color: '#F87171' },
                          ]}
                        >
                          TERMINATED
                        </Text>
                      </View>
                    </View>

                    <View style={styles.withdrawnMetaRow}>
                      <Text
                        style={[
                          styles.withdrawnMetaLabel,
                          isDarkMode && { color: '#FCA5A5' },
                        ]}
                      >
                        Status:
                      </Text>
                      <Text
                        style={[
                          styles.withdrawnMetaVal,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        DISAPPROVED
                      </Text>
                    </View>

                    <View style={styles.withdrawnMetaRow}>
                      <Text
                        style={[
                          styles.withdrawnMetaLabel,
                          isDarkMode && { color: '#FCA5A5' },
                        ]}
                      >
                        Reason:
                      </Text>
                      <Text
                        style={[
                          styles.withdrawnMetaVal,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        {disapprovalCategory}
                      </Text>
                    </View>

                    {disapprovalRemarks ? (
                      <View style={styles.withdrawnMetaRow}>
                        <Text
                          style={[
                            styles.withdrawnMetaLabel,
                            isDarkMode && { color: '#FCA5A5' },
                          ]}
                        >
                          Remarks:
                        </Text>
                        <Text
                          style={[
                            styles.withdrawnMetaVal,
                            isDarkMode && { color: '#F87171' },
                          ]}
                        >
                          {disapprovalRemarks}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.withdrawnMetaRow}>
                      <Text
                        style={[
                          styles.withdrawnMetaLabel,
                          isDarkMode && { color: '#FCA5A5' },
                        ]}
                      >
                        Decision Date:
                      </Text>
                      <Text
                        style={[
                          styles.withdrawnMetaVal,
                          isDarkMode && { color: '#F87171' },
                        ]}
                      >
                        {disapprovalDate}
                      </Text>
                    </View>

                    {application?.application_code ? (
                      <View style={styles.withdrawnMetaRow}>
                        <Text
                          style={[
                            styles.withdrawnMetaLabel,
                            isDarkMode && { color: '#FCA5A5' },
                          ]}
                        >
                          Reference:
                        </Text>
                        <Text
                          style={[
                            styles.withdrawnMetaVal,
                            isDarkMode && { color: '#F87171' },
                          ]}
                        >
                          {application.application_code}
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      style={[
                        styles.withdrawnNotice,
                        isDarkMode && { color: '#CBD5E1' },
                      ]}
                    >
                      This application is no longer under active review. The
                      application remains available in your application history.
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.withdrawnBrowseBtn,
                        resolvedDark && primaryBtn,
                      ]}
                      onPress={handleBrowse}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Browse available scholarships"
                    >
                      <Text style={[styles.withdrawnBrowseBtnText, isNeutralDark && primaryBtnText]}>
                        Browse Available Scholarships
                      </Text>
                      <ChevronRight
                        size={13}
                        color={isNeutralDark ? palette.accentText : '#FFFFFF'}
                      />
                    </TouchableOpacity>
                  </View>
                </>
  );
}
