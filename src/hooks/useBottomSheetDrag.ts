import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
} from 'react-native';

const DEFAULT_SHEET_HEIGHT = Math.min(Dimensions.get('window').height * 0.8, 560);

export interface UseBottomSheetDragOptions {
  visible: boolean;
  onClose: () => void;
  sheetHeight?: number;
  dismissThreshold?: number;
  velocityThreshold?: number;
  enabled?: boolean;
}

export function useBottomSheetDrag({
  visible,
  onClose,
  sheetHeight = DEFAULT_SHEET_HEIGHT,
  dismissThreshold = 90,
  velocityThreshold = 0.6,
  enabled = true,
}: UseBottomSheetDragOptions) {
  const [isMounted, setIsMounted] = useState(visible);

  const translateY = useRef(new Animated.Value(visible ? 0 : sheetHeight)).current;
  const backdropOpacity = useRef(new Animated.Value(visible ? 1 : 0)).current;

  const isClosingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const sheetHeightRef = useRef(sheetHeight);
  const enabledRef = useRef(enabled);

  onCloseRef.current = onClose;
  sheetHeightRef.current = sheetHeight;
  enabledRef.current = enabled;

  const animateClose = useCallback(
    (afterClose?: () => void) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: sheetHeightRef.current,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setIsMounted(false);
          isClosingRef.current = false;
          if (afterClose) {
            afterClose();
          } else {
            onCloseRef.current();
          }
        } else {
          isClosingRef.current = false;
        }
      });
    },
    [backdropOpacity, translateY]
  );

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      setIsMounted(true);
      backdropOpacity.setValue(0);
      translateY.setValue(sheetHeightRef.current);

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 72,
          friction: 12,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (isMounted && !isClosingRef.current) {
      isClosingRef.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: sheetHeightRef.current,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsMounted(false);
        isClosingRef.current = false;
      });
    }
  }, [visible, isMounted, backdropOpacity, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        enabledRef.current &&
        !isClosingRef.current &&
        gestureState.dy > 5 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (_, gestureState) => {
        if (!enabledRef.current || isClosingRef.current) return;
        const clampedDy = Math.max(0, gestureState.dy);
        translateY.setValue(clampedDy);
        const progress = Math.max(0, 1 - clampedDy / sheetHeightRef.current);
        backdropOpacity.setValue(progress);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (!enabledRef.current || isClosingRef.current) return;
        if (gestureState.dy > dismissThreshold || gestureState.vy > velocityThreshold) {
          animateClose();
        } else {
          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              tension: 80,
              friction: 12,
              useNativeDriver: true,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 1,
              duration: 160,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
      onPanResponderTerminate: () => {
        if (isClosingRef.current) return;
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            tension: 80,
            friction: 12,
            useNativeDriver: true,
          }),
          Animated.timing(backdropOpacity, {
            toValue: 1,
            duration: 160,
            useNativeDriver: true,
          }),
        ]).start();
      },
    })
  ).current;

  return {
    isMounted,
    translateY,
    backdropOpacity,
    panHandlers: panResponder.panHandlers,
    animateClose,
  };
}
