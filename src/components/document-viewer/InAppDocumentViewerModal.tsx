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
import NetInfo from '@react-native-community/netinfo';
import {
  ArrowDownToLine,
  File as FileIcon,
  FileText,
  Maximize2,
  Minimize2,
  Search,
  Share2,
  TriangleAlert,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useBottomSheetDrag } from '@/src/hooks/useBottomSheetDrag';
import { styles } from './InAppDocumentViewer.styles';
import { PDFJS_LIB_BASE64, PDFJS_WORKER_BASE64 } from './pdfjs/pdfjsInline';
import {
  handlePermanentDownload,
  invalidateDocumentCache,
  validateFileIntegrity,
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
 * Allows only local app URIs, data/blob URIs, or HTTPS URLs hosted on configured API domains.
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
    return ALLOWED_ROOT_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export interface InAppDocumentViewerModalProps {
  visible: boolean;
  onClose: () => void;
  localUri: string | null;
  remoteUrl?: string | null;
  filename: string;
  mimeType?: string;
  documentTitle?: string;
  referenceNumber?: string;
  statusBadge?: string;
  date?: string;
  onDownloadSuccess?: () => void;
  onRetry?: () => void;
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
  remoteUrl,
  filename,
  mimeType,
  documentTitle,
  referenceNumber,
  statusBadge,
  date,
  onDownloadSuccess,
  onRetry,
}: InAppDocumentViewerModalProps) {
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const contentFadeAnim = useRef(new Animated.Value(0)).current;

  const {
    translateY: slideAnim,
    backdropOpacity: backdropAnim,
    panHandlers,
    animateClose,
  } = useBottomSheetDrag({
    visible,
    onClose: () => {
      setPdfBase64(null);
      setLoadError(null);
      setIsOfflinePdfFallback(false);
      setPageProgress(null);
      setIsFullscreen(false);
      isWebViewReadyRef.current = false;
      onClose();
    },
    sheetHeight: windowHeight,
  });

  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const SafeWebView = WebView as unknown as React.ComponentType<
    WebViewProps & { ref?: React.Ref<WebView<Record<string, unknown>>> }
  >;
  const isWebViewReadyRef = useRef(false);

  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [, setIsLoadingPdf] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMissingLocalFile, setIsMissingLocalFile] = useState(false);
  const [resolvedUri, setResolvedUri] = useState<string | null>(localUri);
  const [isOfflinePdfFallback, setIsOfflinePdfFallback] = useState(false);
  const [pageProgress, setPageProgress] = useState<{ current: number; total: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isUriAllowed = isAllowedDocumentUri(resolvedUri || localUri);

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
        setIsMissingLocalFile(false);
        setResolvedUri(localUri);
        setIsOfflinePdfFallback(false);
        setPageProgress(null);
        isWebViewReadyRef.current = false;
        return;
      }

      if (!isAllowedDocumentUri(localUri)) {
        setPdfBase64(null);
        setIsLoadingPdf(false);
        setIsMissingLocalFile(false);
        setIsOfflinePdfFallback(false);
        setLoadError('Blocked untrusted document source URL.');
        return;
      }

      if (isPdf && Platform.OS === 'android') {
        setIsLoadingPdf(true);
        setLoadError(null);
        setIsMissingLocalFile(false);
        setIsOfflinePdfFallback(false);
        setPageProgress(null);
        isWebViewReadyRef.current = false;

        (async () => {
          try {
            let targetUri = localUri;
            const isLocalFileUri = targetUri.startsWith('file://');

            if (isLocalFileUri) {
              const info = await FileSystem.getInfoAsync(targetUri);
              if (!info.exists) {
                const netState = await NetInfo.fetch().catch(() => null);
                const isOfflineNow =
                  netState !== null &&
                  !(netState.isConnected === true && netState.isInternetReachable !== false);

                if (isOfflineNow) {
                  if (isMounted) {
                    setIsMissingLocalFile(true);
                    setLoadError("You're offline. Connect to the internet to download this document.");
                    setIsLoadingPdf(false);
                  }
                  return;
                }

                const candidateRemote =
                  remoteUrl && isAllowedDocumentUri(remoteUrl) ? remoteUrl : null;
                if (candidateRemote && FileSystem.documentDirectory) {
                  const docsDir = `${FileSystem.documentDirectory}civentral_docs/`;
                  await FileSystem.makeDirectoryAsync(docsDir, { intermediates: true });
                  const destPath = `${docsDir}${cleanFilename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                  const dlResult = await FileSystem.downloadAsync(candidateRemote, destPath);
                  if (dlResult.status >= 200 && dlResult.status < 300) {
                    targetUri = dlResult.uri;
                    if (isMounted) setResolvedUri(targetUri);
                  } else {
                    throw new Error('MISSING_LOCAL_FILE');
                  }
                } else {
                  if (isMounted) {
                    setIsMissingLocalFile(true);
                    setLoadError('This document is no longer cached on your device. Please download it again.');
                    setIsLoadingPdf(false);
                  }
                  return;
                }
              }
            }

            const finalInfo = await FileSystem.getInfoAsync(targetUri);
            if (!finalInfo.exists) {
              if (isMounted) {
                setIsMissingLocalFile(true);
                setLoadError('This document is no longer cached on your device. Please download it again.');
                setIsLoadingPdf(false);
              }
              return;
            }

            const isValid = await validateFileIntegrity(targetUri, 'application/pdf');
            if (!isValid) {
              await invalidateDocumentCache(cleanFilename);
              if (isMounted) {
                setIsMissingLocalFile(true);
                setLoadError('This document is no longer cached on your device. Please download it again.');
                setIsLoadingPdf(false);
              }
              return;
            }

            const b64 = await FileSystem.readAsStringAsync(targetUri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            if (isMounted) {
              setPdfBase64(b64);
              if (isWebViewReadyRef.current) {
                sendPdfToWebView(b64);
              }
            }
          } catch {
            if (isMounted) {
              setIsMissingLocalFile(true);
              setLoadError('This document is no longer cached on your device. Please download it again.');
              setIsLoadingPdf(false);
            }
          }
        })();
      } else {
        setIsLoadingPdf(false);
        setLoadError(null);
        setIsMissingLocalFile(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [visible, localUri, remoteUrl, cleanFilename, isPdf]);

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
        console.error('[InAppDocumentViewerModal] PDF error from WebView:', data);
        await invalidateDocumentCache(cleanFilename);
        setLoadError(`Unable to parse PDF pages: ${msg || 'Invalid PDF structure'}.`);
        setIsLoadingPdf(false);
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

  useEffect(() => {
    if (localUri) {
      contentFadeAnim.setValue(0);
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [localUri, contentFadeAnim]);

  const handleClose = useCallback(() => {
    Haptics.selectionAsync();
    animateClose();
  }, [animateClose]);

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
    const bgColor = isDarkMode ? '#0F172A' : '#F1F5F9';
    const canvasShadow = isDarkMode
      ? '0 6px 20px rgba(0, 0, 0, 0.4)'
      : '0 4px 16px rgba(15, 23, 42, 0.10)';
    const canvasBorder = isDarkMode ? 'none' : '1px solid #E2E8F0';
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
      padding: 10px 10px;
    }
    .pdf-page-canvas {
      width: 100% !important;
      max-width: 850px;
      height: auto !important;
      display: block;
      margin: 4px auto;
      border-radius: 8px;
      border: ${canvasBorder};
      box-shadow: ${canvasShadow};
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
      border-top: 3px solid #1E3A8A;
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
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropAnim },
            isNeutralDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
          ]}
        >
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
            isNeutralDark && { backgroundColor: palette.surface },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Draggable Handle & Header */}
          <View {...panHandlers}>
            {!isFullscreen ? (
              <View style={[styles.sheetHandleRow, { paddingTop: 12, paddingBottom: 8 }]}>
                <View
                  style={[
                    styles.sheetHandle,
                    isDarkMode && styles.sheetHandleDark,
                    isNeutralDark && { backgroundColor: palette.border },
                  ]}
                />
              </View>
            ) : null}

            {/* EXECUTIVE CLEAN HEADER */}
            <View
              style={[
                styles.headerContainer,
                isDarkMode ? styles.darkBorder : styles.lightBorder,
                isNeutralDark && { borderBottomColor: palette.divider },
              ]}
            >
            <View style={styles.headerInfoCol}>
              {/* Title Row */}
              <View style={styles.titleRow}>
                <FileText
                  size={17}
                  color={isDarkMode ? palette.accent : '#1E3A8A'}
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

            {/* Compact Meta Row (Ref & Date + Status & Page Pills) */}
            {(referenceNumber || date || statusBadge || (pageProgress && pageProgress.total > 1)) ? (
              <View style={styles.headerMetaRow}>
                {(referenceNumber || date) ? (
                  <Text
                    style={[
                      styles.referenceMetaText,
                      isDarkMode ? styles.darkMutedText : styles.lightMutedText,
                    ]}
                    numberOfLines={1}
                  >
                    {referenceNumber ? `Ref: ${referenceNumber}` : ''}
                    {referenceNumber && date ? ' · ' : ''}
                    {date || ''}
                  </Text>
                ) : (
                  <View style={{ flex: 1 }} />
                )}

                <View style={styles.pillsRow}>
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
            ) : null}
          </View>

          {/* Pinned Circular Exit Button */}
          <TouchableOpacity
            style={[
              styles.closeCircleBtn,
              isDarkMode ? styles.closeCircleBtnDark : styles.closeCircleBtnLight,
              isNeutralDark && { backgroundColor: palette.surfaceElevated },
            ]}
            onPress={handleClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close document viewer"
          >
            <X
              size={16}
              color={isDarkMode ? '#E2E8F0' : '#475569'}
            />
          </TouchableOpacity>
          </View>
          </View>

        {/* POLISHED VIEWPORT CANVAS */}
        <Animated.View
          style={[
            styles.viewportContainer,
            isDarkMode && styles.viewportContainerDark,
            isNeutralDark && { backgroundColor: palette.bg },
            { opacity: localUri ? contentFadeAnim : 1 },
          ]}
        >
          {loadError ? (
            <View style={styles.errorBox}>
              <TriangleAlert size={36} color="#EF4444" />
              <Text style={styles.errorTitle}>Preview Unavailable</Text>
              <Text style={styles.errorSubtitle}>{loadError}</Text>
              {isMissingLocalFile ? (
                <TouchableOpacity
                  style={styles.errorDownloadBtn}
                  onPress={onRetry || handleClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.errorDownloadBtnText}>
                    {onRetry ? 'Retry Download' : 'Close'}
                  </Text>
                </TouchableOpacity>
              ) : isUriAllowed && (resolvedUri || localUri) ? (
                <TouchableOpacity
                  style={styles.errorDownloadBtn}
                  onPress={handleDownloadPress}
                  activeOpacity={0.8}
                >
                  <ArrowDownToLine size={16} color="#FFFFFF" />
                  <Text style={styles.errorDownloadBtnText}>Save File to Device</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : isOfflinePdfFallback && localUri ? (
            <View style={styles.errorBox}>
              <FileIcon size={38} color={isDarkMode ? palette.accent : '#1E3A8A'} />
              <Text style={[styles.errorTitle, isDarkMode && { color: palette.text }]}>
                Cached Document Ready Offline
              </Text>
              <Text style={[styles.errorSubtitle, isDarkMode && { color: palette.textSecondary }]}>
                {documentTitle || cleanFilename}
                {referenceNumber ? `\nReference: ${referenceNumber}` : ''}
                {date ? `\nIssued: ${date}` : ''}
                {'\n\nIn-app PDF preview requires connectivity for first-time renderer load, but your saved PDF is ready to open externally or save.'}
              </Text>
              <TouchableOpacity
                style={[styles.errorDownloadBtn, isNeutralDark && { backgroundColor: palette.accentFill }]}
                onPress={handleShareExternally}
                activeOpacity={0.8}
              >
                <Share2 size={16} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
                <Text style={[styles.errorDownloadBtnText, isNeutralDark && { color: palette.accentText }]}>
                  Share / Open Externally
                </Text>
              </TouchableOpacity>
            </View>
          ) : !localUri ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={isDarkMode ? palette.accent : '#1E3A8A'} />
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
              <FileIcon size={40} color={isDarkMode ? '#BFDBFE' : '#1E3A8A'} />
              <Text style={styles.errorTitle}>Unsupported Format</Text>
              <Text style={styles.errorSubtitle}>
                This file type cannot be displayed in preview. Use the button below to download the file directly.
              </Text>
              <TouchableOpacity
                style={styles.errorDownloadBtn}
                onPress={handleDownloadPress}
                activeOpacity={0.8}
              >
                <ArrowDownToLine size={16} color="#FFFFFF" />
                <Text style={styles.errorDownloadBtnText}>Download Document</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        {/* SUBTLE ZOOM & FULLSCREEN AFFORDANCE BAR */}
        {localUri && !loadError && !isOfflinePdfFallback && (isPdf || isImage) ? (
          <View
            style={[
              styles.viewerToolbarBar,
              isDarkMode && styles.viewerToolbarBarDark,
              isNeutralDark && { backgroundColor: palette.surface, borderTopColor: palette.divider },
            ]}
          >
            <View
              style={[
                styles.zoomHintPill,
                isDarkMode && styles.zoomHintPillDark,
                isNeutralDark && { backgroundColor: palette.surfaceElevated },
              ]}
            >
              <Search
                size={12}
                color={isDarkMode ? palette.textMuted : '#475569'}
              />
              <Text style={[styles.zoomHintText, isDarkMode && styles.zoomHintTextDark, isNeutralDark && { color: palette.textMuted }]}>
                Pinch to zoom
              </Text>
            </View>

            <TouchableOpacity
              style={styles.fullscreenToggleBtn}
              onPress={() => setIsFullscreen((prev) => !prev)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={isFullscreen ? 'Exit fullscreen preview' : 'Enter fullscreen preview'}
            >
              {isFullscreen ? (
                <Minimize2
                  size={14}
                  color={isDarkMode ? palette.accent : '#1E3A8A'}
                />
              ) : (
                <Maximize2
                  size={14}
                  color={isDarkMode ? palette.accent : '#1E3A8A'}
                />
              )}
              <Text style={[styles.fullscreenToggleText, isDarkMode && styles.fullscreenToggleTextDark, isNeutralDark && { color: palette.accent }]}>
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
            isNeutralDark && { backgroundColor: palette.surface, borderTopColor: palette.divider },
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.footerActionsRow}>
            <TouchableOpacity
              style={[
                styles.shareOutlineBtn,
                isDarkMode ? styles.shareOutlineBtnDark : styles.shareOutlineBtnLight,
                isNeutralDark && { backgroundColor: palette.surfaceElevated, borderColor: palette.accentBorder },
                !localUri && styles.btnDisabled,
              ]}
              onPress={handleShareExternally}
              disabled={!localUri}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Share or open document externally"
            >
              <Share2
                size={16}
                color={isDarkMode ? palette.accent : '#1E3A8A'}
              />
              <Text
                style={[
                  styles.shareOutlineBtnText,
                  isDarkMode ? styles.shareOutlineBtnTextDark : styles.shareOutlineBtnTextLight,
                  isNeutralDark && { color: palette.accent },
                ]}
              >
                Share
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.fullDownloadBtn,
                isNeutralDark && { backgroundColor: palette.accentFill },
                (isDownloading || !localUri) && styles.btnDisabled,
              ]}
              onPress={handleDownloadPress}
              disabled={isDownloading || !localUri}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Download PDF to device"
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
              ) : (
                <ArrowDownToLine size={18} color={isNeutralDark ? palette.accentText : '#FFFFFF'} />
              )}
              <Text style={[styles.fullDownloadBtnText, isNeutralDark && { color: palette.accentText }]}>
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
