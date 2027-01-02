import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Linking, type StyleProp, type ViewStyle } from 'react-native';
import WebView, {
  type WebViewMessageEvent,
  type WebViewNavigation,
} from 'react-native-webview';
import { TRANSPORT_MAP_HTML } from './transport-map-html';

export type TransportMapCoordinate = { latitude: number; longitude: number };
type MapPadding = { top: number; right: number; bottom: number; left: number };
export type TransportMapPoint = TransportMapCoordinate & {
  id: string;
  label: string;
  kind: 'terminal' | 'parking' | 'user';
  selected?: boolean;
};

export interface TransportMapRef {
  fitCoordinates(payload: {
    coordinates: TransportMapCoordinate[];
    padding: MapPadding;
    animated: boolean;
  }): void;
  centerOn(payload: { coordinate: TransportMapCoordinate; zoom?: number }): void;
}

interface TransportMapProps {
  points: TransportMapPoint[];
  route: TransportMapCoordinate[];
  initialCenter: TransportMapCoordinate & { latitudeDelta: number; longitudeDelta: number };
  padding: MapPadding;
  onReady: () => void;
  onError: () => void;
  onPointPress: (id: string) => void;
  onUserMove: () => void;
  style: StyleProp<ViewStyle>;
}

const source = { html: TRANSPORT_MAP_HTML };
const attributionHosts = new Set([
  'openfreemap.org',
  'openmaptiles.org',
  'www.openmaptiles.org',
  'openstreetmap.org',
  'www.openstreetmap.org',
  'maplibre.org',
]);

const TransportMap = forwardRef<TransportMapRef, TransportMapProps>(function TransportMap(
  { points, route, initialCenter, padding, onReady, onError, onPointPress, onUserMove, style },
  ref,
) {
  const webView = useRef<WebView<object>>(null);
  const booted = useRef(false);
  const pendingCamera = useRef<object | null>(null);

  const send = useCallback((command: object) => {
    const data = JSON.stringify(command)
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    webView.current?.injectJavaScript(
      `window.transportMapReceive && window.transportMapReceive(${data}); true;`,
    );
  }, []);

  const sendCamera = useCallback(
    (command: object) => {
      if (booted.current) send(command);
      else pendingCamera.current = command;
    },
    [send],
  );

  useImperativeHandle(
    ref,
    () => ({
      fitCoordinates: (payload) => sendCamera({ type: 'fit', ...payload }),
      centerOn: (payload) => sendCamera({ type: 'center', ...payload }),
    }),
    [sendCamera],
  );

  const sync = useCallback(
    () => send({ type: 'update', points, route, initialCenter, padding }),
    [send, points, route, initialCenter, padding],
  );

  useEffect(() => {
    if (booted.current) sync();
  }, [sync]);

  const receive = useCallback(
    (event: WebViewMessageEvent) => {
      let message: { type?: string; id?: string };
      try {
        message = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      if (!message || typeof message !== 'object') return;

      switch (message.type) {
        case 'boot':
          booted.current = true;
          sync();
          if (pendingCamera.current) {
            send(pendingCamera.current);
            pendingCamera.current = null;
          }
          break;
        case 'ready':
          onReady();
          break;
        case 'error':
          onError();
          break;
        case 'move':
          onUserMove();
          break;
        case 'point':
          if (
            typeof message.id === 'string' &&
            points.some((point) => point.id === message.id && point.kind !== 'user')
          ) {
            onPointPress(message.id);
          }
          break;
      }
    },
    [sync, send, onReady, onError, onUserMove, onPointPress, points],
  );

  return (
    <WebView<object>
      ref={webView}
      source={source}
      style={style}
      originWhitelist={['*']}
      onMessage={receive}
      onError={onError}
      onHttpError={onError}
      onRenderProcessGone={onError}
      onContentProcessDidTerminate={onError}
      onShouldStartLoadWithRequest={({ url }: WebViewNavigation) => {
        if (url === 'about:blank' || url.startsWith('about:blank#')) return true;
        try {
          const target = new URL(url);
          if (target.protocol === 'https:' && attributionHosts.has(target.hostname)) {
            void Linking.openURL(url).catch(() => undefined);
          }
        } catch {
          // Ignore malformed or unsupported navigation
        }
        return false;
      }}
      javaScriptEnabled
      domStorageEnabled={false}
      geolocationEnabled={false}
      sharedCookiesEnabled={false}
      thirdPartyCookiesEnabled={false}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      mixedContentMode="never"
      setSupportMultipleWindows={false}
      scrollEnabled={false}
      bounces={false}
    />
  );
});

export default TransportMap;
