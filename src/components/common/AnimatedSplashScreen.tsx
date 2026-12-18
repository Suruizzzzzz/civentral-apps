import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from '@/src/hooks/use-color-scheme';

interface AnimatedSplashScreenProps {
  onAnimationComplete: () => void;
}

/**
 * AnimatedSplashScreen provides a crisp, polished entrance with transparent emblem,
 * uppercase CIVENTRAL wordmark, and subtle CITY GOVERNMENT PORTAL subtitle.
 */
export function AnimatedSplashScreen({ onAnimationComplete }: AnimatedSplashScreenProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [fadeAnim] = useState(() => new Animated.Value(1));
  const [scaleAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let isCancelled = false;

    async function runSplashSequence() {
      // Immediately hide the native splash screen now that our overlay is mounted
      try {
        await SplashScreen.hideAsync();
      } catch {
        // Safe fallback in case splash is already hidden
      }

      if (isCancelled) return;

      const useNativeDriver = Platform.OS !== 'web';

      // Brief pause of ~250ms for brand absorption, then smooth 450ms scale & fade out (~700ms total)
      setTimeout(() => {
        if (isCancelled) return;

        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1.06,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
        ]).start(() => {
          if (!isCancelled) {
            onAnimationComplete();
          }
        });
      }, 250);
    }

    runSplashSequence();

    return () => {
      isCancelled = true;
    };
  }, [fadeAnim, scaleAnim, onAnimationComplete]);

  const backgroundColor = isDark ? '#0B132B' : '#FFFFFF';
  const wordmarkColor = isDark ? '#F8FAFC' : '#0F172A';
  const subtitleColor = isDark ? '#38BDF8' : '#176B87';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor,
          opacity: fadeAnim,
        },
      ]}
      pointerEvents="none"
    >
      <Animated.View
        style={[
          styles.content,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Image
          source={require('@/assets/images/splash-icon.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={[styles.wordmark, { color: wordmarkColor }]}>
          CIVENTRAL
        </Text>
        <Text style={[styles.subtitle, { color: subtitleColor }]}>
          CITY GOVERNMENT PORTAL
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
  wordmark: {
    marginTop: 18,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
});
