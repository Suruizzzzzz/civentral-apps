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
import { Ionicons } from '@expo/vector-icons';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { ProgressStage } from '../details/detailHelpers';
import { styles } from '../styles/ScholarshipDashboard.styles';

export interface StageDetailModalProps {
  stage: ProgressStage | null;
  onClose: () => void;
  isDarkMode: boolean;
}

function getStageStatusConfig(stage: ProgressStage, isDarkMode: boolean) {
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
        bg: isDarkMode ? '#172554' : '#EFF6FF',
        text: isDarkMode ? '#BFDBFE' : '#1E3A8A',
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
        bg: isDarkMode ? '#0F172A' : '#F1F5F9',
        text: isDarkMode ? '#64748B' : '#94A3B8',
      };
    default:
      return {
        label: stage.statusLabel || 'Pending',
        bg: isDarkMode ? '#0F172A' : '#F1F5F9',
        text: isDarkMode ? '#94A3B8' : '#64748B',
      };
  }
}

export function StageDetailModal({
  stage,
  onClose,
  isDarkMode,
}: StageDetailModalProps) {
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

  const statusConfig = getStageStatusConfig(displayStage, isDarkMode);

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
            { backgroundColor: 'rgba(15, 23, 42, 0.55)', opacity: backdropOpacity },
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
            isDarkMode && {
              backgroundColor: '#1C2541',
              borderColor: '#3A506B',
            },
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
                  backgroundColor: isDarkMode ? '#475569' : '#CBD5E1',
                }}
              />
            </View>

            <View
              style={[
                styles.progressModalHeader,
                { paddingTop: 6 },
                isDarkMode && { borderBottomColor: '#293548' },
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
                  isDarkMode && { backgroundColor: '#334155' },
                ]}
                onPress={() => animateClose()}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Close stage details"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <IconSymbol
                  name="xmark"
                  size={18}
                  color={isDarkMode ? '#F8FAFC' : '#0F172A'}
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
              <Ionicons
                name="calendar-outline"
                size={15}
                color={
                  displayStage.date
                    ? isDarkMode
                      ? '#BFDBFE'
                      : '#1E3A8A'
                    : isDarkMode
                    ? '#64748B'
                    : '#94A3B8'
                }
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: displayStage.date
                    ? isDarkMode
                      ? '#F8FAFC'
                      : '#0F172A'
                    : isDarkMode
                    ? '#94A3B8'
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
                <Ionicons
                  name="person-circle-outline"
                  size={16}
                  color={isDarkMode ? '#BFDBFE' : '#1E3A8A'}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: isDarkMode ? '#CBD5E1' : '#334155',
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
                backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC',
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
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
