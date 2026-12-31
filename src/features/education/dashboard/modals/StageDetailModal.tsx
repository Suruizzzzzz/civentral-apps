import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, CircleUser, X } from 'lucide-react-native';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { ProgressStage } from '../details/detailHelpers';
import { styles } from '../styles/ScholarshipDashboard.styles';
import { useEducationTheme } from '../../styles/common.styles';

export interface StageDetailModalProps {
  stage: ProgressStage | null;
  onClose: () => void;
  isDarkMode: boolean;
}

function getStageStatusConfig(
  stage: ProgressStage,
  isDarkMode: boolean,
  isNeutralDark: boolean
) {
  switch (stage.state) {
    case 'completed':
      return {
        label: stage.statusLabel || 'Completed',
        bg: isDarkMode ? '#064E3B' : '#DCFCE7',
        text: isDarkMode ? '#4ADE80' : '#15803D',
      };
    case 'current':
      return {
        label: stage.statusLabel || 'In Progress',
        bg: isNeutralDark ? '#272A30' : isDarkMode ? '#172554' : '#EFF6FF',
        text: isNeutralDark ? '#FFFFFF' : isDarkMode ? '#BFDBFE' : '#1E3A8A',
      };
    case 'stopped':
      return {
        label: stage.statusLabel || 'Disapproved',
        bg: isDarkMode ? '#4C1D24' : '#FEF2F2',
        text: isDarkMode ? '#F87171' : '#DC2626',
      };
    case 'not_reached':
      return {
        label: stage.statusLabel || 'Not Reached',
        bg: isNeutralDark ? '#24272D' : isDarkMode ? '#0F172A' : '#F1F5F9',
        text: isNeutralDark ? '#9CA3AF' : isDarkMode ? '#64748B' : '#94A3B8',
      };
    default:
      return {
        label: stage.statusLabel || 'Pending',
        bg: isNeutralDark ? '#24272D' : isDarkMode ? '#0F172A' : '#F1F5F9',
        text: isNeutralDark ? '#9CA3AF' : isDarkMode ? '#94A3B8' : '#64748B',
      };
  }
}

export function StageDetailModal({
  stage,
  onClose,
  isDarkMode: propDark,
}: StageDetailModalProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } = useEducationTheme();
  const isDarkMode = propDark ?? themeDark;
  const insets = useSafeAreaInsets();
  const [cachedStage, setCachedStage] = useState<ProgressStage | null>(stage);

  useEffect(() => {
    if (stage) {
      setCachedStage(stage);
    }
  }, [stage]);

  const {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible: stage !== null,
    onClose,
  });

  const displayStage = stage || cachedStage;
  if (!isMounted || !displayStage) return null;

  const statusConfig = getStageStatusConfig(displayStage, isDarkMode, isNeutralDark);

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={() => animateClose()}
    >
      <View
        style={[styles.progressModalOverlay, { backgroundColor: 'transparent' }]}
        accessibilityViewIsModal={true}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isNeutralDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(15, 23, 42, 0.55)',
              opacity: backdropOpacity,
            },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => animateClose()}
            accessibilityRole="button"
            accessibilityLabel="Dismiss stage detail modal"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.progressModalSheet,
            {
              paddingBottom: Math.max(insets.bottom + 12, 24),
              transform: [{ translateY }],
            },
            isDarkMode && card,
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panHandlers}>
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}>
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: isDarkMode ? (isNeutralDark ? '#3F3F46' : '#475569') : '#CBD5E1',
                }}
              />
            </View>

            <View
              style={[
                styles.progressModalHeader,
                { paddingTop: 6 },
                isDarkMode && { borderBottomColor: isNeutralDark ? palette.divider : '#293548' },
              ]}
            >
              <View style={styles.progressModalHeaderTextCol}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <Text
                    style={[
                      styles.progressModalTitle,
                      { color: isDarkMode ? '#F8FAFC' : '#1E3A8A' },
                    ]}
                  >
                    {displayStage.title || displayStage.label}
                  </Text>
                  <View
                    style={{
                      backgroundColor: statusConfig.bg,
                      paddingHorizontal: 8,
                      paddingVertical: 2.5,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '800',
                        letterSpacing: 0.3,
                        textTransform: 'uppercase',
                        color: statusConfig.text,
                      }}
                    >
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.progressModalSubtitle,
                    isDarkMode && { color: '#94A3B8' },
                  ]}
                >
                  {displayStage.stageBadge
                    ? `${displayStage.stageBadge}${displayStage.stageCategory ? ` • ${displayStage.stageCategory}` : ''}`
                    : displayStage.label}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.progressModalCloseBtn,
                  isDarkMode && { backgroundColor: isNeutralDark ? elevated.backgroundColor : '#334155' },
                ]}
                onPress={() => animateClose()}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Close stage details"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X
                  size={18}
                  color={isDarkMode ? palette.text : '#0F172A'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Body */}
          <View style={{ paddingHorizontal: 18, paddingTop: 14, gap: 10 }}>
            {/* Date row */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Calendar
                size={15}
                color={
                  displayStage.date
                    ? palette.accent
                    : isDarkMode
                    ? palette.textMuted
                    : '#94A3B8'
                }
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: displayStage.date
                    ? palette.text
                    : isDarkMode
                    ? palette.textMuted
                    : '#64748B',
                }}
              >
                {displayStage.date ? displayStage.date : 'Date pending'}
              </Text>
            </View>

            {/* Evaluator row (only for reached/evaluated stages) */}
            {displayStage.evaluatorName &&
            (displayStage.state === 'completed' ||
              displayStage.state === 'current' ||
              displayStage.state === 'stopped') ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <CircleUser
                  size={16}
                  color={palette.accent}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: isDarkMode ? palette.textSecondary : '#334155',
                    flex: 1,
                  }}
                >
                  Evaluated by {displayStage.evaluatorName}
                </Text>
              </View>
            ) : null}

            {/* Description & Notes Card */}
            <View
              style={{
                backgroundColor: isDarkMode ? (isNeutralDark ? elevated.backgroundColor : '#1E293B') : '#F8FAFC',
                borderColor: isDarkMode ? (isNeutralDark ? palette.border : '#334155') : '#E2E8F0',
                borderWidth: 1,
                borderRadius: 12,
                padding: 14,
                gap: 8,
                marginTop: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 13.5,
                  fontWeight: '500',
                  lineHeight: 19,
                  color: isDarkMode ? '#E2E8F0' : '#334155',
                }}
              >
                {displayStage.description}
              </Text>

              {displayStage.subtitle ? (
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '600',
                    color: isDarkMode ? '#94A3B8' : '#64748B',
                  }}
                >
                  {displayStage.subtitle}
                </Text>
              ) : null}

              {displayStage.reason ? (
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '600',
                    color: isDarkMode ? '#F87171' : '#DC2626',
                  }}
                >
                  Reason: {displayStage.reason}
                </Text>
              ) : null}

              {displayStage.remarks ? (
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '500',
                    lineHeight: 18,
                    color: isDarkMode ? '#CBD5E1' : '#475569',
                  }}
                >
                  Remarks: {displayStage.remarks}
                </Text>
              ) : null}
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
