import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { formatDateTime } from '@/src/utils/dateUtils';
import { SubmitApplicationResult } from '../api/ScholarshipProgramApi';

export interface ApplicationSuccessViewProps {
  submitResult: SubmitApplicationResult;
  isDarkMode: boolean;
  onTrackApplication: () => void;
}

export function ApplicationSuccessView({
  submitResult,
  isDarkMode,
  onTrackApplication,
}: ApplicationSuccessViewProps) {
  const canvasBg = isDarkMode ? '#0B1120' : '#FFFFFF';
  const titleColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const subColor = isDarkMode ? '#94A3B8' : '#64748B';
  const labelColor = isDarkMode ? '#94A3B8' : '#64748B';
  const valueColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const dividerColor = isDarkMode ? '#1E293B' : '#E2E8F0';
  const codeColor = isDarkMode ? '#93C5FD' : '#1E3A8A';

  return (
    <ScrollView
      contentContainerStyle={localStyles.scrollContent}
      showsVerticalScrollIndicator={false}
      style={{ flex: 1, backgroundColor: canvasBg }}
    >
      <View style={localStyles.content}>
        <View
          style={[
            localStyles.iconBadge,
            { backgroundColor: isDarkMode ? 'rgba(22, 163, 74, 0.18)' : '#DCFCE7' },
          ]}
        >
          <IconSymbol
            name="checkmark.circle.fill"
            size={34}
            color={isDarkMode ? '#4ADE80' : '#16A34A'}
          />
        </View>

        <Text style={[localStyles.title, { color: titleColor }]}>
          Application Submitted!
        </Text>
        <Text style={[localStyles.subtitle, { color: subColor }]}>
          Your scholarship application has been received and queued for review.
        </Text>

        <View style={[localStyles.summaryBlock, { borderTopColor: dividerColor }]}>
          <View style={[localStyles.row, { borderBottomColor: dividerColor }]}>
            <Text style={[localStyles.label, { color: labelColor }]}>Application Code</Text>
            <Text
              style={[
                localStyles.value,
                localStyles.tabular,
                { color: codeColor, fontWeight: '700' },
              ]}
              numberOfLines={1}
            >
              {submitResult.application_code}
            </Text>
          </View>

          <View style={[localStyles.row, { borderBottomColor: dividerColor }]}>
            <Text style={[localStyles.label, { color: labelColor }]}>Program</Text>
            <Text style={[localStyles.value, { color: valueColor }]} numberOfLines={2}>
              {submitResult.program_name}
            </Text>
          </View>

          <View style={[localStyles.row, { borderBottomColor: dividerColor }]}>
            <Text style={[localStyles.label, { color: labelColor }]}>Status</Text>
            <Badge variant="info" label={submitResult.application_status} />
          </View>

          <View style={[localStyles.row, { borderBottomWidth: 0 }]}>
            <Text style={[localStyles.label, { color: labelColor }]}>Submitted At</Text>
            <Text
              style={[localStyles.value, localStyles.tabular, { color: valueColor }]}
              numberOfLines={1}
            >
              {formatDateTime(submitResult.submitted_at)}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={localStyles.ctaButton}
          onPress={onTrackApplication}
          activeOpacity={0.85}
        >
          <Text style={localStyles.ctaButtonText}>Track My Application</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 112,
  },
  content: {
    width: '100%',
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  summaryBlock: {
    borderTopWidth: 1,
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  value: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  ctaButton: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1E3A8A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
