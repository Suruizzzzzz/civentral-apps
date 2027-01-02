import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

const SERVICE_REFRESH_INTERVAL_MS = 5_000;

export function useAutoRefresh(
  refresh: () => Promise<void>,
  enabled = true,
  refreshOnFocus = false,
): void {
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;

      let active = AppState.currentState === 'active' || AppState.currentState == null;
      let pending = false;
      const run = async (): Promise<void> => {
        if (!active || pending) return;
        pending = true;
        try {
          await refreshRef.current();
        } finally {
          pending = false;
        }
      };

      const interval = setInterval(() => void run(), SERVICE_REFRESH_INTERVAL_MS);
      if (refreshOnFocus) void run();
      const subscription = AppState.addEventListener('change', (state) => {
        const wasActive = active;
        active = state === 'active';
        if (active && !wasActive) void run();
      });

      return () => {
        active = false;
        clearInterval(interval);
        subscription.remove();
      };
    }, [enabled, refreshOnFocus]),
  );
}
