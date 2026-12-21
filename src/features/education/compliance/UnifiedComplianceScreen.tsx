import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeGoBack } from '@/src/utils';
import { Badge } from '@/src/components/ui/Badge';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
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
  const { isDarkMode } = useTheme();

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
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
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
      Alert.alert('Submitted', 'Replacement document uploaded successfully.');
      await loadCompliance();
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Unable to submit replacement document.');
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
    icon: 'doc.text.fill' | 'pencil' | 'wallet.pass.fill';
    count: number;
    route: string;
  }[] = [
    {
      key: 'New Application',
      label: 'New Application',
      icon: 'doc.text.fill',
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
      icon: 'wallet.pass.fill',
      count: grantCount,
      route: '/education/grant/compliance',
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: isDarkMode ? '#0B132B' : '#F8FAFC' }}>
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
            tintColor={isDarkMode ? '#38BDF8' : '#0284C7'}
          />
        }
      >
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}
          onPress={() => safeGoBack(router, '/education')}
          activeOpacity={0.7}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: isDarkMode ? '#1C2541' : '#E2E8F0',
              borderWidth: 1,
              borderColor: isDarkMode ? '#3A506B' : '#CBD5E1',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconSymbol name="chevron.left" size={18} color={isDarkMode ? '#38BDF8' : '#176B87'} />
          </View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: isDarkMode ? '#38BDF8' : '#176B87' }}>
            Back to Education Hub
          </Text>
        </TouchableOpacity>

        <Text style={{ fontSize: 22, fontWeight: '800', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
          Scholarship Compliance
        </Text>
        <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 4, marginBottom: 16, lineHeight: 18 }}>
          Review and resolve flagged documents or clarifications across your applications, renewals, and active grants.
        </Text>

        {isLoading ? (
          <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
            <ActivityIndicator size="large" color={isDarkMode ? '#38BDF8' : '#0284C7'} />
            <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B' }}>
              Checking compliance status...
            </Text>
          </View>
        ) : items.length === 0 ? (
          <View
            style={{
              backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
              borderRadius: 16,
              padding: 24,
              borderWidth: 1,
              borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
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
              <IconSymbol name="checkmark.seal.fill" size={28} color={isDarkMode ? '#4ADE80' : '#15803D'} />
            </View>
            <View style={{ alignSelf: 'center' }}>
              <Badge label="ALL CLEAR" variant="success" />
            </View>
            <Text style={{ fontSize: 16, fontWeight: '800', color: isDarkMode ? '#F8FAFC' : '#0F172A', textAlign: 'center', marginTop: 2 }}>
              No Pending Compliance Actions
            </Text>
            <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B', textAlign: 'center', lineHeight: 19 }}>
              All submitted documents across your new applications, renewals, and grants are in good standing.
            </Text>
            <Text style={{ fontSize: 11, color: isDarkMode ? '#64748B' : '#94A3B8', marginTop: 4, textAlign: 'center' }}>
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
                    backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Badge label={item.source} variant={getSourceBadgeVariant(item.source)} />
                    <Badge label={item.status} variant="warning" />
                  </View>

                  <View>
                    <Text style={{ fontSize: 15.5, fontWeight: '800', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: isDarkMode ? '#94A3B8' : '#64748B', marginTop: 2 }}>
                      Ref: {item.code}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 13, color: isDarkMode ? '#CBD5E1' : '#475569', lineHeight: 19 }}>
                    {item.instructions}
                  </Text>

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    {item.source === 'New Application' ? (
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: isDarkMode ? '#0284C7' : '#176B87',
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
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                            Upload Replacement
                          </Text>
                        )}
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: isDarkMode ? '#0B1120' : '#F1F5F9',
                        borderWidth: 1,
                        borderColor: isDarkMode ? '#3A506B' : '#CBD5E1',
                        borderRadius: 10,
                        paddingVertical: 11,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => router.push(item.route as any)}
                      activeOpacity={0.85}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: isDarkMode ? '#38BDF8' : '#0F172A' }}>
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
              backgroundColor: isDarkMode ? '#1C2541' : '#FFFFFF',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: isDarkMode ? '#3A506B' : '#E2E8F0',
              marginTop: 14,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: isDarkMode ? '#94A3B8' : '#64748B',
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
                    borderTopColor: isDarkMode ? '#293548' : '#F1F5F9',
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
                        backgroundColor: isDarkMode ? '#0B1120' : '#F1F5F9',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <IconSymbol
                        name={scope.icon}
                        size={16}
                        color={isDarkMode ? '#38BDF8' : '#176B87'}
                      />
                    </View>
                    <Text style={{ fontSize: 13.5, fontWeight: '600', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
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
    </View>
  );
}
