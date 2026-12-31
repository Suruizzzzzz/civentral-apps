import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Modal, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { styles } from './SessionTimeoutContext.styles';

// SESSION TIMEOUT: 30M INACTIVITY LIMIT, 15M WARNING MODAL
export const TOTAL_INACTIVITY_MS = 30 * 60 * 1000; // 30 MINUTES TOTAL INACTIVITY
export const WARNING_THRESHOLD_MS = 15 * 60 * 1000; // 15 MINUTES WARNING TRIGGER

interface SessionTimeoutContextType {
  resetTimer: () => void;
  setTimeoutDuration: (durationMs: number) => void;
  remainingSeconds: number;
  isWarningVisible: boolean;
}

const SessionTimeoutContext = createContext<SessionTimeoutContextType>({
  resetTimer: () => {},
  setTimeoutDuration: () => {},
  remainingSeconds: 1800,
  isWarningVisible: false,
});

export function SessionTimeoutProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette } = useTheme();

  const [timeoutMs, setTimeoutMs] = useState(TOTAL_INACTIVITY_MS);
  const [remainingSeconds, setRemainingSeconds] = useState(Math.floor(TOTAL_INACTIVITY_MS / 1000));
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isWarningVisible, setIsWarningVisible] = useState(false);

  // Absolute Expiration Timestamp (initialized on mount via resetTimer)
  const expirationTimestampRef = useRef<number>(0);
  const isWarningModalOpenRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);
  const masterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleSessionTimeout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    isWarningModalOpenRef.current = false;
    setIsWarningVisible(false);
    await AuthService.logout();
    setIsLoggedIn(false);

    router.replace('/(auth)' as any);

    Alert.alert(
      'Session Expired',
      'You have been logged out due to 30 minutes of inactivity for account security.',
      [
        {
          text: 'OK',
        },
      ]
    );
  }, [router]);

  const checkTimeoutStatus = useCallback(() => {
    const session = AuthService.getCurrentUser();
    const activeUser = !session.isGuest && !!(session.email || session.phone || session.citizen_user_id);
    setIsLoggedIn(activeUser);

    if (!activeUser) {
      isWarningModalOpenRef.current = false;
      setIsWarningVisible(false);
      return;
    }

    const now = Date.now();
    if (expirationTimestampRef.current === 0) {
      expirationTimestampRef.current = now + timeoutMs;
    }
    const remainingMs = Math.max(0, expirationTimestampRef.current - now);
    const remainingSecs = Math.ceil(remainingMs / 1000);

    setRemainingSeconds(remainingSecs);

    // Trigger Warning Modal when 15 minutes or less remain (<= 900 seconds)
    const warningSecs = Math.floor(WARNING_THRESHOLD_MS / 1000);
    if (remainingSecs <= warningSecs && remainingSecs > 0) {
      if (!isWarningModalOpenRef.current) {
        isWarningModalOpenRef.current = true;
        setIsWarningVisible(true);
      }
    } else if (remainingSecs > warningSecs) {
      if (isWarningModalOpenRef.current) {
        isWarningModalOpenRef.current = false;
        setIsWarningVisible(false);
      }
    }

    // Automatic Logout when timer reaches 0
    if (remainingMs <= 0) {
      if (masterIntervalRef.current) clearInterval(masterIntervalRef.current);
      handleSessionTimeout();
    }
  }, [handleSessionTimeout, timeoutMs]);

  // Reset session timer back to 30 minutes (only if warning modal is not active)
  const resetTimer = useCallback(() => {
    if (isWarningModalOpenRef.current) return;

    const session = AuthService.getCurrentUser();
    const activeUser = !session.isGuest && !!(session.email || session.phone || session.citizen_user_id);
    setIsLoggedIn(activeUser);

    if (activeUser) {
      isLoggingOutRef.current = false;
      expirationTimestampRef.current = Date.now() + timeoutMs;
      const secs = Math.max(0, Math.ceil((expirationTimestampRef.current - Date.now()) / 1000));
      setRemainingSeconds(secs);
    } else {
      isWarningModalOpenRef.current = false;
      setIsWarningVisible(false);
    }
  }, [timeoutMs]);

  // Explicitly extends session back to full 30 minutes when user taps "Keep Me Signed In"
  const handleKeepSignedIn = () => {
    isLoggingOutRef.current = false;
    isWarningModalOpenRef.current = false;
    setIsWarningVisible(false);
    expirationTimestampRef.current = Date.now() + timeoutMs;
    const secs = Math.max(0, Math.ceil((expirationTimestampRef.current - Date.now()) / 1000));
    setRemainingSeconds(secs);
  };

  // MASTER 1-SECOND TICKER
  useEffect(() => {
    masterIntervalRef.current = setInterval(() => {
      checkTimeoutStatus();
    }, 1000);

    return () => {
      if (masterIntervalRef.current) clearInterval(masterIntervalRef.current);
    };
  }, [checkTimeoutStatus]);

  // AppState Listener: Immediate wall-clock evaluation when app transitions to active
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkTimeoutStatus();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [checkTimeoutStatus]);

  // Initialize timer on component mount
  useEffect(() => {
    void Promise.resolve().then(() => resetTimer());
  }, [resetTimer]);

  const handleTouchActivityCapture = () => {
    if (!isWarningModalOpenRef.current) {
      resetTimer();
    }
    return false;
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  return (
    <SessionTimeoutContext.Provider
      value={{
        resetTimer,
        setTimeoutDuration: setTimeoutMs,
        remainingSeconds,
        isWarningVisible,
      }}>
      <View
        style={styles.container}
        onStartShouldSetResponderCapture={handleTouchActivityCapture}
        onMoveShouldSetResponderCapture={handleTouchActivityCapture}>
        {children}

        {/* INACTIVITY COUNTDOWN WARNING MODAL */}
        <Modal
          visible={isWarningVisible && isLoggedIn}
          transparent
          animationType="fade"
          onRequestClose={handleKeepSignedIn}>
          <View style={[styles.modalOverlay, isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' }]}>
            <View
              style={[
                styles.warningCard,
                isDarkMode && styles.darkWarningCard,
                isNeutralDark && { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {/* Centered 52x52 Icon Tile */}
              <View
                style={[
                  styles.iconTile,
                  isDarkMode && styles.darkIconTile,
                  isNeutralDark && { backgroundColor: palette.accentSurface },
                ]}
              >
                <Clock
                  size={24}
                  color={isDarkMode ? palette.accent : '#1E3A8A'}
                />
              </View>

              {/* Title & Description */}
              <Text style={[styles.modalTitle, isDarkMode && styles.darkModalTitle, isNeutralDark && { color: palette.text }]}>
                Session Expiring Soon
              </Text>
              <Text style={[styles.modalSub, isDarkMode && styles.darkModalSub, isNeutralDark && { color: palette.textSecondary }]}>
                You have been inactive for 15 minutes. For your security, you will be signed out automatically when the timer reaches zero.
              </Text>

              {/* Live Digital Countdown */}
              <View
                style={[
                  styles.timerBox,
                  isDarkMode && styles.darkTimerBox,
                  isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.timerText, isDarkMode && styles.darkTimerText, isNeutralDark && { color: palette.accent }]}>
                  {formatTime(remainingSeconds)}
                </Text>
                <Text style={[styles.timerSubText, isDarkMode && styles.darkTimerSubText, isNeutralDark && { color: palette.textMuted }]}>
                  Auto sign-out countdown
                </Text>
              </View>

              {/* Modal Actions */}
              <View style={styles.actionButtonsCol}>
                <TouchableOpacity
                  style={[styles.keepBtn, isNeutralDark && { backgroundColor: palette.accentFill }]}
                  onPress={handleKeepSignedIn}
                  activeOpacity={0.85}>
                  <Text style={[styles.keepBtnText, isNeutralDark && { color: palette.accentText }]}>Stay Signed In</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.logoutBtn,
                    isDarkMode && styles.darkLogoutBtn,
                    isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                  ]}
                  onPress={handleSessionTimeout}
                  activeOpacity={0.75}>
                  <Text style={[styles.logoutBtnText, isDarkMode && styles.darkLogoutBtnText, isNeutralDark && { color: palette.text }]}>
                    Sign Out
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SessionTimeoutContext.Provider>
  );
}

export function useSessionTimeout() {
  return useContext(SessionTimeoutContext);
}
