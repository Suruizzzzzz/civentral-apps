import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import { WebView, type WebViewProps } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { useTheme } from '@/src/context/ThemeContext';
import { styles } from './InAppDocumentViewer.styles';
import { PDFJS_LIB_BASE64, PDFJS_WORKER_BASE64 } from './pdfjs/pdfjsInline';
import {
  handlePermanentDownload,
  invalidateDocumentCache,
} from '@/src/features/education/dashboard/api/citizenDocumentApi';

// Safely parse configured API hosts at module scope — never throw on missing/malformed env vars
let CONFIGURED_API_HOSTS: string[] = [];
try {
  CONFIGURED_API_HOSTS = [
    process.env.EXPO_PUBLIC_API_BASE_URL,
    process.env.EXPO_PUBLIC_CITIZEN_API_URL,
    process.env.EXPO_PUBLIC_EDUCATION_API_BASE_URL,
  ]
    .filter((val): val is string => Boolean(val))
    .flatMap((raw) => {
      try {
        const host = new URL(raw).hostname.toLowerCase();
        const parts = host.split('.');
        const rootDomain = parts.length >= 2 ? parts.slice(-2).join('.') : host;
        return [host, rootDomain];
      } catch {
        return [];
      }
    });
} catch {
  CONFIGURED_API_HOSTS = [];
}

const ALLOWED_ROOT_DOMAINS = Array.from(new Set(CONFIGURED_API_HOSTS));

const ALLOWED_HTTPS_ORIGINS = [
  ...ALLOWED_ROOT_DOMAINS.map((d) => `https://${d}`),
  ...ALLOWED_ROOT_DOMAINS.filter((d) => d.includes('.')).map((d) => `https://*.${d}`),
];

/**
 * Allows only local app URIs, data/blob URIs, or HTTPS URLs hosted on configured API domains / cdnjs.cloudflare.com.
 */
function isAllowedDocumentUri(uri: string | null): boolean {
  if (!uri) return false;
  if (/^file:\/\//i.test(uri)) {
    const docDir = FileSystem.documentDirectory;
    const cacheDir = FileSystem.cacheDirectory;
    return Boolean((docDir && uri.startsWith(docDir)) || (cacheDir && uri.startsWith(cacheDir)));
  }
  if (/^(content:\/\/|blob:)/i.test(uri)) {
    return true;
  }
  if (/^data:(application\/pdf|image\/)/i.test(uri)) {
    return true;
  }
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'cdnjs.cloudflare.com' ||
      ALLOWED_ROOT_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`))
    );
  } catch {
    return false;
  }
}

export interface InAppDocumentViewerModalProps {
  visible: boolean;
  onClose: () => void;
  localUri: string | null;
  filename: string;
  mimeType?: string;
  documentTitle?: string;
  referenceNumber?: string;
  statusBadge?: string;
  date?: string;
  onDownloadSuccess?: () => void;
}

export function InAppDocumentViewerModal(props: InAppDocumentViewerModalProps) {
  if (!props.visible) {
    return null;
  }
  return <InAppDocumentViewerModalContent {...props} />;
}

function InAppDocumentViewerModalContent({
  visible,
  onClose,
  localUri,
  filename,
  mimeType,
  documentTitle,
  referenceNumber,
  statusBadge,
  date,
  onDownloadSuccess,
}: InAppDocumentViewerModalProps) {
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(windowHeight)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const SafeWebView = WebView as unknown as React.ComponentType<
    WebViewProps & { ref?: React.Ref<WebView<Record<string, unknown>>> }
  >;
  const isWebViewReadyRef = useRef(false);

  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [, setIsLoadingPdf] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOfflinePdfFallback, setIsOfflinePdfFallback] = useState(false);
  const [pageProgress, setPageProgress] = useState<{ current: number; total: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isUriAllowed = isAllowedDocumentUri(localUri);

  const cleanFilename = filename || 'document.pdf';
  const effectiveMimeType = (mimeType || '').toLowerCase();
  const isPdf =
    effectiveMimeType.includes('pdf') ||
    cleanFilename.toLowerCase().endsWith('.pdf');
  const isImage =
    effectiveMimeType.startsWith('image/') ||
    /\.(png|jpe?g|webp)$/i.test(cleanFilename);

  // Send PDF base64 payload to WebView safely via postMessage
  const sendPdfToWebView = (b64: string) => {
    if (!webViewRef.current) return;
    try {
      const message = JSON.stringify({
        type: 'LOAD_PDF',
        base64: b64,
      });
      webViewRef.current.postMessage(message);
    } catch (err) {
      console.error('[InAppDocumentViewerModal] postMessage error:', err);
    }
  };

  // Load PDF base64 on Android when modal opens
  useEffect(() => {
    let isMounted = true;

    void Promise.resolve().then(() => {
      if (!isMounted) return;

      if (!visible || !localUri) {
        setPdfBase64(null);
        setIsLoadingPdf(false);
        setLoadError(null);
        setIsOfflinePdfFallback(false);
        setPageProgress(null);
        isWebViewReadyRef.current = false;
        return;
      }

      if (!isUriAllowed) {
        setPdfBase64(null);
        setIsLoadingPdf(false);
        setIsOfflinePdfFallback(false);
        setLoadError('Blocked untrusted document source URL.');
        return;
      }

      if (isPdf && Platform.OS === 'android') {
        setIsLoadingPdf(true);
        setLoadError(null);
        setIsOfflinePdfFallback(false);
        setPageProgress(null);
        isWebViewReadyRef.current = false;

        FileSystem.readAsStringAsync(localUri, {
          encoding: FileSystem.EncodingType.Base64,
        })
          .then((b64) => {
            if (isMounted) {
              setPdfBase64(b64);
              if (isWebViewReadyRef.current) {
                sendPdfToWebView(b64);
              }
            }
          })
          .catch((err) => {
            if (isMounted) {
              console.error('[InAppDocumentViewerModal] Base64 read error:', err);
              setLoadError('Unable to prepare PDF preview. You can still download the document directly.');
              setIsLoadingPdf(false);
            }
          });
      } else {
        setIsLoadingPdf(false);
        setLoadError(null);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [visible, localUri, isPdf, isUriAllowed]);

  const handleWebViewMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'VIEWER_READY') {
        isWebViewReadyRef.current = true;
        if (pdfBase64) {
          sendPdfToWebView(pdfBase64);
        }
      } else if (data.type === 'PDF_LOADED') {
        setPageProgress({ current: 0, total: data.pages || 1 });
      } else if (data.type === 'PAGE_RENDERED') {
        setPageProgress({ current: data.page, total: data.total });
      } else if (data.type === 'PDF_RENDER_COMPLETE') {
        setIsLoadingPdf(false);
        setPageProgress({ current: data.pages, total: data.pages });
      } else if (data.type === 'PDF_ERROR') {
        const msg = String(data.message || '');
        const isOfflineCdnIssue =
          msg.includes('PDF.js') ||
          msg.toLowerCase().includes('could not be loaded') ||
          msg.toLowerCase().includes('network');
        if (isOfflineCdnIssue && localUri) {
          setIsOfflinePdfFallback(true);
          setLoadError(null);
          setIsLoadingPdf(false);
        } else {
          console.error('[InAppDocumentViewerModal] PDF error from WebView:', data);
          await invalidateDocumentCache(cleanFilename);
          setLoadError(`Unable to parse PDF pages: ${msg || 'Invalid PDF structure'}.`);
          setIsLoadingPdf(false);
        }
      }
    } catch (err) {
      console.warn('[InAppDocumentViewerModal] Message parsing warning:', err);
    }
  };

  const handleDownloadPress = async () => {
    if (isDownloading || !localUri) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setIsDownloading(true);
      await handlePermanentDownload(localUri, cleanFilename);
      if (onDownloadSuccess) {
        onDownloadSuccess();
      }
    } catch (err: any) {
      console.error('[InAppDocumentViewerModal] Download error:', err);
      Alert.alert('Download Failed', err?.message || 'Could not save file to device storage.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Animate sheet in smoothly on mount
  useEffect(() => {
    if (!visible) return;
    isClosingRef.current = false;
    backdropAnim.setValue(0);
    slideAnim.setValue(windowHeight);
    contentFadeAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, windowHeight, backdropAnim, slideAnim, contentFadeAnim]);

  useEffect(() => {
    if (localUri) {
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [localUri, contentFadeAnim]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Haptics.selectionAsync();

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: windowHeight,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setPdfBase64(null);
      setLoadError(null);
      setIsOfflinePdfFallback(false);
      setPageProgress(null);
      setIsFullscreen(false);
      isWebViewReadyRef.current = false;
      isClosingRef.current = false;
      onClose();
    });
  }, [backdropAnim, slideAnim, windowHeight, onClose]);

  const handleShareExternally = async () => {
    if (!localUri) return;
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Sharing Unavailable', 'External document sharing is not supported on this device.');
        return;
      }
      await Sharing.shareAsync(localUri, {
        mimeType: effectiveMimeType || 'application/pdf',
        dialogTitle: documentTitle || cleanFilename,
      });
    } catch (err: any) {
      Alert.alert('Unable to Open', err?.message || 'Could not open cached document externally.');
    }
  };

  // Static HTML template without inlined dynamic Base64 data
  const renderPdfAndroidHtml = () => {
    const bgColor = isDarkMode ? '#0F172A' : '#1E293B';
    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background-color: ${bgColor};
      width: 100%;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    #container {
      width: 100%;
      max-width: 100%;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px 12px;
    }
    .pdf-page-canvas {
      width: 100% !important;
      max-width: 850px;
      height: auto !important;
      display: block;
      margin: 8px auto;
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      background-color: #FFFFFF;
    }
    #status-msg {
      color: #94A3B8;
      font-size: 14px;
      text-align: center;
      margin-top: 40px;
      padding: 16px;
    }
    .spinner {
      border: 3px solid rgba(255, 255, 255, 0.1);
      border-radius: 50%;
      border-top: 3px solid #7C3AED;
      width: 32px;
      height: 32px;
      animation: spin 1s linear infinite;
      margin: 20px auto;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  </style>
  <script src="data:application/javascript;base64,${PDFJS_LIB_BASE64}"></script>
</head>
<body>
  <div id="status-msg">
    <div class="spinner"></div>
    <div>Preparing document viewer...</div>
  </div>
  <div id="container"></div>

  <script>
    (function() {
      var container = document.getElementById("container");
      var statusMsg = document.getElementById("status-msg");

      function postToRN(obj) {
        try {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(obj));
          }
        } catch(e) { /* ReactNativeWebView bridge unavailable */ }
      }

      function handleMessage(event) {
        try {
          var data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
          if (data && data.type === "LOAD_PDF" && data.base64) {
            renderPdf(data.base64);
          }
        } catch (err) {
          postToRN({
            type: "PDF_ERROR",
            message: "Incoming message parse failure: " + err.message,
            name: err.name
          });
        }
      }

      window.addEventListener("message", handleMessage);
      document.addEventListener("message", handleMessage);

      function notifyReady() {
        postToRN({ type: "VIEWER_READY" });
      }

      if (document.readyState === "complete") {
        notifyReady();
      } else {
        window.addEventListener("load", notifyReady);
      }
      setTimeout(notifyReady, 400);

      function showDecodingStatus() {
        statusMsg.style.display = "block";
        statusMsg.replaceChildren();
        var spinner = document.createElement("div");
        spinner.className = "spinner";
        var label = document.createElement("div");
        label.textContent = "Decoding PDF document...";
        statusMsg.appendChild(spinner);
        statusMsg.appendChild(label);
      }

      function showStatusError(prefix, message) {
        statusMsg.style.display = "block";
        statusMsg.replaceChildren();
        var errBox = document.createElement("div");
        errBox.style.color = "#F87171";
        errBox.style.padding = "20px";
        errBox.textContent = prefix + (message || "Invalid structure");
        statusMsg.appendChild(errBox);
      }

      async function renderPdfPage(pdf, pageNum, totalPages) {
        try {
          var page = await pdf.getPage(pageNum);
          var viewport = page.getViewport({ scale: 2.0 });

          var canvas = document.createElement("canvas");
          canvas.className = "pdf-page-canvas";
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          var ctx = canvas.getContext("2d");
          container.appendChild(canvas);
          await page.render({ canvasContext: ctx, viewport: viewport }).promise;

          postToRN({ type: "PAGE_RENDERED", page: pageNum, total: totalPages });
        } catch (pageErr) {
          console.error("Error rendering page " + pageNum, pageErr);
        }
      }

      async function renderPdf(base64Data) {
        showDecodingStatus();

        try {
          if (typeof pdfjsLib === "undefined") {
            throw new Error("PDF.js rendering engine could not be loaded");
          }

          var workerBytesStr = atob("${PDFJS_WORKER_BASE64}");
          var workerBytes = new Uint8Array(workerBytesStr.length);
          for (var w = 0; w < workerBytesStr.length; w++) {
            workerBytes[w] = workerBytesStr.charCodeAt(w);
          }
          var workerBlob = new Blob([workerBytes], { type: "application/javascript" });
          pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(workerBlob);

          var rawData = atob(base64Data);
          var uint8Array = new Uint8Array(rawData.length);
          for (var i = 0; i < rawData.length; i++) {
            uint8Array[i] = rawData.charCodeAt(i);
          }

          var pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;
          statusMsg.style.display = "none";
          container.replaceChildren();
          var totalPages = pdf.numPages;

          postToRN({ type: "PDF_LOADED", pages: totalPages });

          for (var pageNum = 1; pageNum <= totalPages; pageNum++) {
            await renderPdfPage(pdf, pageNum, totalPages);
          }

          postToRN({ type: "PDF_RENDER_COMPLETE", pages: totalPages });
        } catch (err) {
          var isInitErr = err && String(err.message || "").indexOf("PDF.js") !== -1;
          showStatusError(
            isInitErr ? "Initialization error: " : "Unable to parse PDF pages: ",
            err && err.message
          );
          postToRN({
            type: "PDF_ERROR",
            message: err && err.message,
            name: err && err.name
          });
        }
      }
    })();
  </script>
</body>
</html>`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
          <Pressable
            style={{ flex: 1 }}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss document viewer"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalContainer,
            isFullscreen && styles.modalContainerFullscreen,
            isFullscreen && { paddingTop: Math.max(insets.top, 12) },
            isDarkMode ? styles.darkBg : styles.lightBg,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Drag Handle */}
          {!isFullscreen ? (
            <View style={styles.sheetHandleRow}>
              <View
                style={[
                  styles.sheetHandle,
                  isDarkMode && styles.sheetHandleDark,
                ]}
              />
            </View>
          ) : null}

          {/* EXECUTIVE CLEAN HEADER */}
          <View
            style={[
              styles.headerContainer,
              isDarkMode ? styles.darkBorder : styles.lightBorder,
            ]}
          >
            <View style={styles.headerInfoCol}>
              {/* Title Row */}
              <View style={styles.titleRow}>
                <IconSymbol
                  name="doc.text.fill"
                  size={17}
                  color={isDarkMode ? '#A78BFA' : '#6D28D9'}
                />
                <Text
                  style={[
                    styles.documentTitle,
                    isDarkMode ? styles.darkText : styles.lightText,
                  ]}
                  numberOfLines={1}
                >
                  {documentTitle || cleanFilename}
                </Text>
              </View>

            {/* Subtitle Row (Reference & Date) */}
            {(referenceNumber || date) ? (
              <Text
                style={[
                  styles.referenceMetaText,
                  isDarkMode ? styles.darkMutedText : styles.lightMutedText,
                ]}
                numberOfLines={1}
              >
                {referenceNumber ? `Ref: ${referenceNumber}` : ''}
                {referenceNumber && date ? ' • ' : ''}
                {date || ''}
              </Text>
            ) : null}

            {/* Status & Format Pills Row */}
            <View style={styles.pillsRow}>
              {/* Format Badge */}
              <View
                style={[
                  styles.pillBadge,
                  isDarkMode ? styles.pillNeutralDark : styles.pillNeutralLight,
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    isDarkMode ? styles.pillTextNeutralDark : styles.pillTextNeutralLight,
                  ]}
                >
                  {isPdf ? 'PDF' : isImage ? 'IMG' : 'DOC'}
                </Text>
              </View>

              {/* Status Badge */}
              {statusBadge ? (
                <View
                  style={[
                    styles.pillBadge,
                    isDarkMode ? styles.pillSuccessDark : styles.pillSuccessLight,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      isDarkMode ? styles.pillTextSuccessDark : styles.pillTextSuccessLight,
                    ]}
                  >
                    {statusBadge}
                  </Text>
                </View>
              ) : null}

              {/* Page Indicator Chip */}
              {pageProgress && pageProgress.total > 1 ? (
                <View
                  style={[
                    styles.pillBadge,
                    isDarkMode ? styles.pillCountDark : styles.pillCountLight,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      isDarkMode ? styles.pillTextCountDark : styles.pillTextCountLight,
                    ]}
                  >
                    {pageProgress.current}/{pageProgress.total} Pages
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Pinned Circular Exit Button */}
          <TouchableOpacity
            style={[
              styles.closeCircleBtn,
              isDarkMode ? styles.closeCircleBtnDark : styles.closeCircleBtnLight,
            ]}
            onPress={handleClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close document viewer"
          >
            <IconSymbol
              name="xmark"
              size={16}
              color={isDarkMode ? '#E2E8F0' : '#475569'}
            />
          </TouchableOpacity>
        </View>

        {/* POLISHED VIEWPORT CANVAS */}
        <Animated.View style={[styles.viewportContainer, { opacity: localUri ? contentFadeAnim : 1 }]}>
          {loadError ? (
            <View style={styles.errorBox}>
              <IconSymbol name="exclamationmark.triangle.fill" size={36} color="#EF4444" />
              <Text style={styles.errorTitle}>Preview Unavailable</Text>
              <Text style={styles.errorSubtitle}>{loadError}</Text>
              {isUriAllowed && localUri ? (
                <TouchableOpacity
                  style={styles.errorDownloadBtn}
                  onPress={handleDownloadPress}
                  activeOpacity={0.8}
                >
                  <IconSymbol name="arrow.down.circle.fill" size={16} color="#FFFFFF" />
                  <Text style={styles.errorDownloadBtnText}>Save File to Device</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : isOfflinePdfFallback && localUri ? (
            <View style={styles.errorBox}>
              <IconSymbol name="doc.fill" size={38} color="#7C3AED" />
              <Text style={[styles.errorTitle, isDarkMode && { color: '#F8FAFC' }]}>
                Cached Document Ready Offline
              </Text>
              <Text style={[styles.errorSubtitle, isDarkMode && { color: '#CBD5E1' }]}>
                {documentTitle || cleanFilename}
                {referenceNumber ? `\nReference: ${referenceNumber}` : ''}
                {date ? `\nIssued: ${date}` : ''}
                {'\n\nIn-app PDF preview requires connectivity for first-time renderer load, but your saved PDF is ready to open externally or save.'}
              </Text>
              <TouchableOpacity
                style={styles.errorDownloadBtn}
                onPress={handleShareExternally}
                activeOpacity={0.8}
              >
                <IconSymbol name="square.and.arrow.up" size={16} color="#FFFFFF" />
                <Text style={styles.errorDownloadBtnText}>Share / Open Externally</Text>
              </TouchableOpacity>
            </View>
          ) : !localUri ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#7C3AED" />
              <Text
                style={[
                  styles.loadingText,
                  isDarkMode ? styles.darkMutedText : styles.lightMutedText,
                ]}
              >
                Preparing document...
              </Text>
            </View>
          ) : isPdf ? (
            Platform.OS === 'android' ? (
              <SafeWebView
                ref={webViewRef}
                originWhitelist={['about:*', 'data:*', 'blob:*']}
                source={{ html: renderPdfAndroidHtml() }}
                style={styles.webView}
                allowFileAccess={false}
                allowFileAccessFromFileURLs={false}
                allowUniversalAccessFromFileURLs={false}
                javaScriptEnabled={true}
                domStorageEnabled={false}
                scalesPageToFit={true}
                onMessage={handleWebViewMessage}
              />
            ) : (
              <SafeWebView
                originWhitelist={['file://*', 'about:*', 'data:*', ...ALLOWED_HTTPS_ORIGINS]}
                source={{ uri: localUri }}
                style={styles.webView}
                allowFileAccess={true}
                scalesPageToFit={true}
              />
            )
          ) : isImage ? (
            <ScrollView
              style={styles.imageScroll}
              contentContainerStyle={styles.imageContentContainer}
              maximumZoomScale={5}
              minimumZoomScale={1}
              centerContent={true}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
            >
              <ExpoImage
                source={{ uri: localUri }}
                style={styles.fullImage}
                contentFit="contain"
                transition={200}
              />
            </ScrollView>
          ) : (
            <View style={styles.errorBox}>
              <IconSymbol name="doc.fill" size={40} color="#7C3AED" />
              <Text style={styles.errorTitle}>Unsupported Format</Text>
              <Text style={styles.errorSubtitle}>
                This file type cannot be displayed in preview. Use the button below to download the file directly.
              </Text>
              <TouchableOpacity
                style={styles.errorDownloadBtn}
                onPress={handleDownloadPress}
                activeOpacity={0.8}
              >
                <IconSymbol name="arrow.down.circle.fill" size={16} color="#FFFFFF" />
                <Text style={styles.errorDownloadBtnText}>Download Document</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        {/* SUBTLE ZOOM & FULLSCREEN AFFORDANCE BAR */}
        {localUri && !loadError && !isOfflinePdfFallback && (isPdf || isImage) ? (
          <View style={styles.viewerToolbarBar}>
            <View style={styles.zoomHintPill}>
              <IconSymbol name="magnifyingglass" size={12} color="#94A3B8" />
              <Text style={styles.zoomHintText}>Pinch to zoom</Text>
            </View>

            <TouchableOpacity
              style={styles.fullscreenToggleBtn}
              onPress={() => setIsFullscreen((prev) => !prev)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={isFullscreen ? 'Exit fullscreen preview' : 'Enter fullscreen preview'}
            >
              <IconSymbol
                name={isFullscreen ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
                size={13}
                color="#DDD6FE"
              />
              <Text style={styles.fullscreenToggleText}>
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* STREAMLINED FOOTER */}
        <View
          style={[
            styles.footerContainer,
            isDarkMode ? styles.darkFooterBg : styles.lightFooterBg,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.footerActionsRow}>
            <TouchableOpacity
              style={[
                styles.shareOutlineBtn,
                isDarkMode ? styles.shareOutlineBtnDark : styles.shareOutlineBtnLight,
                !localUri && styles.btnDisabled,
              ]}
              onPress={handleShareExternally}
              disabled={!localUri}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Share or open document externally"
            >
              <IconSymbol
                name="square.and.arrow.up"
                size={16}
                color={isDarkMode ? '#DDD6FE' : '#6D28D9'}
              />
              <Text
                style={[
                  styles.shareOutlineBtnText,
                  isDarkMode ? styles.shareOutlineBtnTextDark : styles.shareOutlineBtnTextLight,
                ]}
              >
                Share
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.fullDownloadBtn, (isDownloading || !localUri) && styles.btnDisabled]}
              onPress={handleDownloadPress}
              disabled={isDownloading || !localUri}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Download PDF to device"
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <IconSymbol name="arrow.down.circle.fill" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.fullDownloadBtnText}>
                {isDownloading ? 'Saving...' : 'Download PDF'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
