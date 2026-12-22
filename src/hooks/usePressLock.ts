import { useCallback, useRef } from 'react';

/**
 * Prevents double-tap / multi-open races on navigation and modal/sheet triggers
 * by enforcing a cooldown window (default 600ms) and awaiting async callbacks.
 */
export function usePressLock(cooldownMs: number = 600) {
  const lastTriggerAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const runWithLock = useCallback(
    (action: () => void | Promise<void>) => {
      const now = Date.now();
      if (inFlightRef.current || now - lastTriggerAtRef.current < cooldownMs) {
        return;
      }

      lastTriggerAtRef.current = now;
      try {
        const result = action();
        if (result && typeof (result as Promise<void>).then === 'function') {
          inFlightRef.current = true;
          Promise.resolve(result).finally(() => {
            inFlightRef.current = false;
            lastTriggerAtRef.current = Date.now();
          });
        }
      } catch (err) {
        inFlightRef.current = false;
        throw err;
      }
    },
    [cooldownMs]
  );

  return { runWithLock };
}
