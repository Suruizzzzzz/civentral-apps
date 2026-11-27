import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useEffect, useRef, useState } from 'react';

function isStateOnline(state: NetInfoState): boolean {
  return state.isConnected === true && state.isInternetReachable !== false;
}

/**
 * Tracks network connectivity and invokes `onReconnect` whenever connectivity
 * transitions from offline (`false`) back to online (`true`).
 */
export function useNetworkRecovery(onReconnect?: () => void | Promise<void>) {
  const [isNetworkOffline, setIsNetworkOffline] = useState(false);
  const wasOfflineRef = useRef(false);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    let isMounted = true;

    const handleConnectivityChange = (state: NetInfoState) => {
      if (!isMounted) return;
      const online = isStateOnline(state);

      if (!online) {
        wasOfflineRef.current = true;
        setIsNetworkOffline(true);
        return;
      }

      setIsNetworkOffline(false);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        Promise.resolve(onReconnectRef.current?.()).catch((err) => {
          console.warn('[useNetworkRecovery] Auto-refresh callback failed:', err);
        });
      }
    };

    const unsubscribe = NetInfo.addEventListener(handleConnectivityChange);
    NetInfo.fetch()
      .then((initialState) => {
        if (isMounted && !isStateOnline(initialState)) {
          wasOfflineRef.current = true;
          setIsNetworkOffline(true);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  return {
    isNetworkOffline,
    isOnline: !isNetworkOffline,
  };
}
