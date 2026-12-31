import { SharedAxisZView } from '@/src/components/motion/SharedAxisZView';
import { pickAndValidateDocument } from '../shared/useDocumentPickAndValidate';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppDialog, useAppDialog } from '@/src/components/ui/AppDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeGoBack } from '@/src/utils';
import { Badge } from '@/src/components/ui/Badge';
import { AppIcon, type AppIconName } from '@/src/components/ui/AppIcon';
import { BadgeCheck } from 'lucide-react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { SeamlessBackHeader } from '@/src/components/common/SeamlessBackHeader';
import { useEducationTheme } from '../styles/common.styles';
import { submitApplicationComplianceReplacement } from './api/newApplicantComplianceApi';
import {
  ComplianceSource,
  fetchUnifiedCompliance,
  UnifiedComplianceItem,
} from './api/unifiedComplianceApi';

function getSourceBadgeVariant(source: ComplianceSource): 'info' | 'success' | 'warning' {
  switch (source) {
    case 'New Application':
      return 'info';
    case 'Renewal':
      return 'success';
    case 'Scholarship Grant':
      return 'warning';
  }
}

export function UnifiedComplianceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode, isNeutralDark, palette, iconTile } = useEducationTheme();
  const { showDialog, dialogProps } = useAppDialog();

  const [items, setItems] = useState<UnifiedComplianceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const loadCompliance = useCallback(async () => {
    try {
      const res = await fetchUnifiedCompliance();
      setItems(res.items);
    } catch (err) {
      console.warn('[UnifiedComplianceScreen] fetch error:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCompliance();
    }, [loadCompliance])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadCompliance();
  }, [loadCompliance]);

  const handleDirectUpload = async (item: UnifiedComplianceItem) => {
    if (item.source !== 'New Application') {
      router.push(item.route as any);
      return;
    }

    try {
      const picked = await pickAndValidateDocument({
        allowedTypes: ['application/pdf', 'image/*'],
        maxLimitMb: 10,
        docLabel: 'replacement document',
        compressImages: false,
        checkClarity: false,
        fallbackMimeType: 'application/octet-stream',
        pickerErrorTitle: 'Upload Failed',
        pickerErrorMessage: 'Unable to pick replacement document.',
        onNotify: ({ title, message, tone }) => showDialog({ title, message, tone }),
      });
      if (!picked) return;

      const asset = picked.file;
      setUploadingKey(item.key);
      await submitApplicationComplianceReplacement(
        item.id,
        {
          uri: asset.uri,
          name: asset.name || `compliance_${item.id}.pdf`,
          type: asset.mimeType || 'application/octet-stream',
        },
        item.targetDocumentId
      );
      showDialog({
        title: 'Submitted',
        message: 'Replacement document uploaded successfully.',
        tone: 'success',
      });
      await loadCompliance();
    } catch (err: any) {
      showDialog({
        title: 'Upload Failed',
        message: err?.message || 'Unable to submit replacement document.',
        tone: 'danger',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const newAppCount = items.filter((i) => i.source === 'New Application').length;
  const renewalCount = items.filter((i) => i.source === 'Renewal').length;
  const grantCount = items.filter((i) => i.source === 'Scholarship Grant').length;

  const monitoredScopes: {
    key: ComplianceSource;
    label: string;
    icon: AppIconName;
    count: number;
    route: string;
  }[] = [
    {
      key: 'New Application',
      label: 'New Application',
      icon: 'file-text',
      count: newAppCount,
      route: '/education/new-applicant/compliance',
    },
    {
      key: 'Renewal',
      label: 'Scholarship Renewal',
      icon: 'pencil',
      count: renewalCount,
      route: '/education/renewal/compliance',
    },
    {
      key: 'Scholarship Grant',
      label: 'Scholarship Grant',
      icon: 'wallet',
      count: grantCount,
      route: '/education/grant/compliance',
    },
  ];

  return (
    <SharedAxisZView animateOnBack>
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom + 110, 124),
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.accent}
            colors={[palette.accentFill]}
          />
        }
      >
        <SeamlessBackHeader
          label="Back to Education Hub"
          onPress={() => safeGoBack(router, '/education')}
          title="Scholarship Compliance"
          subtitle="Review and resolve flagged documents or clarifications across your applications, renewals, and active grants."
          containerStyle={{ marginBottom: 16 }}
        />

        {isLoading ? (
          <View style={{ gap: 12 }}>
            {[0, 1].map((idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <Skeleton width={40} height={40} borderRadius={10} />
                    <View style={{ gap: 6, flex: 1 }}>
                      <Skeleton width="68%" height={15} borderRadius={5} />
                      <Skeleton width="45%" height={12} borderRadius={5} />
                    </View>
                  </View>
                  <Skeleton width={76} height={22} borderRadius={6} />
                </View>
                <Skeleton width="100%" height={38} borderRadius={10} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton width={110} height={12} borderRadius={5} />
                  <Skeleton width={116} height={34} borderRadius={9} />
                </View>
              </View>
            ))}
          </View>
        ) : items.length === 0 ? (
          <View
            style={{
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
              borderRadius: 16,
              padding: 24,
              borderWidth: 1,
              borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: isDarkMode ? '#052E16' : '#DCFCE7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BadgeCheck size={28} color={isDarkMode ? '#4ADE80' : '#15803D'} />
            </View>
            <View style={{ alignSelf: 'center' }}>
              <Badge label="ALL CLEAR" variant="success" />
            </View>
            <Text style={{ fontSize: 16, fontWeight: '800', color: palette.text, textAlign: 'center', marginTop: 2 }}>
              No Pending Compliance Actions
            </Text>
            <Text style={{ fontSize: 13, color: palette.textMuted, textAlign: 'center', lineHeight: 19 }}>
              All submitted documents across your new applications, renewals, and grants are in good standing.
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted, marginTop: 4, textAlign: 'center' }}>
              Last checked just now • Pull down to refresh
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {items.map((item) => {
              const isUploading = uploadingKey === item.key;
              return (
                <View
                  key={item.key}
                  style={{
                    backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Badge label={item.source} variant={getSourceBadgeVariant(item.source)} />
                    <Badge label={item.status} variant={item.statusVariant || 'warning'} />
                  </View>

                  <View>
                    <Text style={{ fontSize: 15.5, fontWeight: '800', color: palette.text }}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: palette.textMuted, marginTop: 2 }}>
                      Ref: {item.code}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 13, color: palette.textSecondary, lineHeight: 19 }}>
                    {item.instructions}
                  </Text>

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    {item.source === 'New Application' ? (
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: palette.accentFill,
                          borderRadius: 10,
                          paddingVertical: 11,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onPress={() => void handleDirectUpload(item)}
                        disabled={isUploading}
                        activeOpacity={0.85}
                      >
                        {isUploading ? (
                          <ActivityIndicator size="small" color={palette.accentText} />
                        ) : (
                          <Text style={{ fontSize: 13, fontWeight: '700', color: palette.accentText }}>
                            Upload Replacement
                          </Text>
                        )}
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: isDarkMode ? (isNeutralDark ? palette.surfaceElevated : '#0B1120') : '#F1F5F9',
                        borderWidth: 1,
                        borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#CBD5E1',
                        borderRadius: 10,
                        paddingVertical: 11,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => router.push(item.route as any)}
                      activeOpacity={0.85}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isDarkMode ? palette.accent : '#0F172A' }}>
                        Open {item.source} Form
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {!isLoading ? (
          <View
            style={{
              backgroundColor: isDarkMode ? (isNeutralDark ? palette.surface : '#1C2541') : '#FFFFFF',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#3A506B') : '#E2E8F0',
              marginTop: 14,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: palette.textMuted,
                letterSpacing: 0.6,
                marginBottom: 10,
              }}
            >
              MONITORED PORTAL SCOPES
            </Text>
            {monitoredScopes.map((scope, idx) => {
              const hasPending = scope.count > 0;
              return (
                <TouchableOpacity
                  key={scope.key}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 11,
                    borderTopWidth: idx === 0 ? 0 : 1,
                    borderTopColor: isDarkMode ? palette.divider : '#F1F5F9',
                  }}
                  onPress={() => router.push(scope.route as any)}
                  activeOpacity={0.75}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        backgroundColor: isDarkMode ? iconTile.backgroundColor : '#EFF6FF',
                        borderWidth: isNeutralDark ? 1 : 0,
                        borderColor: iconTile.borderColor,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppIcon
                        name={scope.icon}
                        size={16}
                        color={palette.accent}
                      />
                    </View>
                    <Text style={{ fontSize: 13.5, fontWeight: '600', color: palette.text }}>
                      {scope.label}
                    </Text>
                  </View>
                  <Badge
                    label={hasPending ? `${scope.count} Pending` : 'Clear'}
                    variant={hasPending ? 'warning' : 'success'}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    <AppDialog {...dialogProps} />
    </View>
    </SharedAxisZView>
  );
}
