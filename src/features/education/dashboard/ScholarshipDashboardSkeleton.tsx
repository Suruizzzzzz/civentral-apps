import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useEducationTheme } from '../styles/common.styles';

export interface ScholarshipDashboardSkeletonProps {
  isDarkMode?: boolean;
}

export function ScholarshipDashboardSkeleton({ isDarkMode: propDark }: ScholarshipDashboardSkeletonProps) {
  const { isDarkMode: themeDark, isNeutralDark } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const cardBg = isDarkMode ? (isNeutralDark ? '#1C1E22' : '#1C2541') : '#FFFFFF';
  const cardBorder = isDarkMode ? (isNeutralDark ? '#2E323B' : '#3A506B') : '#E2E8F0';
  const lineDivider = isDarkMode ? (isNeutralDark ? '#272A30' : '#2D3B5E') : '#E2E8F0';

  return (
        <View style={{ gap: 14 }}>
          {/* Official Scholar Pass Hero Skeleton (~185px) */}
          <View
            style={{
              backgroundColor: cardBg,
              borderColor: cardBorder,
              borderWidth: 1,
              borderRadius: 18,
              padding: 20,
              minHeight: 185,
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={128} height={11} borderRadius={4} />
              <Skeleton width={126} height={22} borderRadius={6} />
            </View>

            <View style={{ gap: 8, marginVertical: 14 }}>
              <Skeleton width="76%" height={22} borderRadius={6} />
              <Skeleton width="58%" height={13} borderRadius={5} />
            </View>

            <View
              style={{
                flexDirection: 'row',
                borderTopWidth: 1,
                borderTopColor: lineDivider,
                paddingTop: 12,
                gap: 16,
              }}
            >
              <View style={{ flex: 1, gap: 5 }}>
                <Skeleton width={76} height={10} borderRadius={4} />
                <Skeleton width={104} height={13} borderRadius={5} />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Skeleton width={88} height={10} borderRadius={4} />
                <Skeleton width={110} height={13} borderRadius={5} />
              </View>
            </View>
          </View>

          {/* Application & Payout Timeline Vertical Ledger Card Skeleton */}
          <View
            style={{
              backgroundColor: cardBg,
              borderColor: cardBorder,
              borderWidth: 1,
              borderRadius: 16,
              padding: 18,
              gap: 14,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={175} height={17} borderRadius={6} />
              <Skeleton width={68} height={13} borderRadius={5} />
            </View>

            <View style={{ gap: 12 }}>
              {['64%', '72%', '58%', '68%', '54%'].map((barWidth, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Skeleton width={22} height={22} borderRadius={11} />
                  <Skeleton width={barWidth} height={14} borderRadius={5} />
                </View>
              ))}
            </View>
          </View>

          {/* Official Certificates Card Skeleton (Header + 3 compact document rows) */}
          <View
            style={{
              backgroundColor: cardBg,
              borderColor: cardBorder,
              borderWidth: 1,
              borderRadius: 16,
              padding: 18,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width={145} height={17} borderRadius={6} />
              <Skeleton width={60} height={13} borderRadius={5} />
            </View>

            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 8,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: lineDivider,
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Skeleton width={30} height={30} borderRadius={8} />
                  <Skeleton width="66%" height={14} borderRadius={5} />
                </View>
                <Skeleton width={56} height={14} borderRadius={5} />
              </View>
            ))}
          </View>
        </View>
  );
}
