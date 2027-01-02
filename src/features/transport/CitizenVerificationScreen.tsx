import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertTriangle,
  BadgeCheck,
  Bus,
  ChevronLeft,
  FileText,
  Info,
  Lock,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  approvalSummaryPdfUrl,
  normalizeCitizenVerificationInput,
  transportPublicApi,
  type CitizenVerificationInput,
  type CitizenVerificationKind,
  type FranchiseVerification,
  type PuvVerification,
} from '@/src/services/tmm-public-api';
import { useAutoRefresh } from './use-auto-refresh';

type VerificationResult = PuvVerification | FranchiseVerification;

function classifyFeedback(error: string, kind: CitizenVerificationKind, enteredCode: string) {
  const normalized = error.toLowerCase();
  const label = kind === 'puv' ? 'PUV' : 'Franchise';
  const snippet =
    enteredCode.trim() && /^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/.test(enteredCode.trim())
      ? ` "${enteredCode.trim()}"`
      : '';

  if (/inactive|expired|suspended|revoked|archived/.test(normalized)) {
    return {
      title: `${label} not active`,
      message: error,
      tone: 'warning' as const,
    };
  }
  if (/not found|no active|no approved|no public|does not exist|unable to find/.test(normalized)) {
    return {
      title: 'No public record found',
      message: snippet
        ? `We couldn't find an approved public record matching${snippet}. Check the code or number and try again.`
        : "We couldn't find an approved public record for that identifier.",
      tone: 'info' as const,
    };
  }
  if (/cannot connect|network|timed? out|offline|did not respond/.test(normalized)) {
    return {
      title: 'Connection unavailable',
      message: 'Check your internet connection and try again.',
      tone: 'warning' as const,
    };
  }
  return {
    title: 'Verification unavailable',
    message: error || 'Unable to verify right now. Please try again.',
    tone: 'danger' as const,
  };
}

export function CitizenVerificationScreen() {
  const router = useRouter();
  const { palette, isDarkMode, isNeutralDark } = useTheme();
  const requestSeq = useRef(0);

  const [kind, setKind] = useState<CitizenVerificationKind>('puv');
  const [codes, setCodes] = useState<Record<CitizenVerificationKind, string>>({
    puv: '',
    franchise: '',
  });
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);

  const code = codes[kind];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/transport' as never);
    }
  };

  const resetForm = (clearInput = false) => {
    requestSeq.current += 1;
    setLoading(false);
    setRefreshing(false);
    if (clearInput) {
      setCodes((prev) => ({ ...prev, [kind]: '' }));
    }
    setResult(null);
    setError('');
    setLastVerifiedAt(null);
  };

  const switchKind = (nextKind: CitizenVerificationKind) => {
    if (nextKind === kind) return;
    resetForm(false);
    setKind(nextKind);
  };

  const runVerification = useCallback(
    async (inputValue: string, requestedKind: CitizenVerificationKind, silent = false) => {
      let parsed: CitizenVerificationInput;
      try {
        parsed = normalizeCitizenVerificationInput(inputValue);
      } catch (err) {
        if (!silent) {
          setResult(null);
          setError(
            err instanceof Error
              ? err.message
              : requestedKind === 'puv'
                ? 'Enter a plate number or official QR text.'
                : 'Enter a franchise number or official QR text.',
          );
        }
        return;
      }

      const targetKind = parsed.kind ?? requestedKind;
      const targetCode = parsed.code;
      const seq = ++requestSeq.current;

      setKind(targetKind);
      setCodes((prev) => ({ ...prev, [targetKind]: targetCode }));
      Keyboard.dismiss();

      if (!silent) {
        setLoading(true);
        setResult(null);
        setError('');
      } else {
        setRefreshing(true);
      }

      try {
        const nextResult =
          targetKind === 'puv'
            ? await transportPublicApi.verifyPuv(targetCode)
            : await transportPublicApi.verifyFranchise(targetCode);
        if (requestSeq.current !== seq) return;
        setResult(nextResult);
        setError('');
        setLastVerifiedAt(new Date().toISOString());
      } catch (err) {
        if (requestSeq.current !== seq) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to check this record right now.';
        setError(msg);
        if (!silent) setResult(null);
      } finally {
        if (requestSeq.current === seq) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useAutoRefresh(
    async () => {
      if (!result) return;
      const activeCode =
        'plateNumber' in result ? result.plateNumber : result.franchiseNumber;
      const activeKind: CitizenVerificationKind =
        'plateNumber' in result ? 'puv' : 'franchise';
      await runVerification(activeCode, activeKind, true);
    },
    Boolean(result && !loading),
    false,
  );

  const openApprovalPdf = async () => {
    if (!result) return;
    const isPuv = 'plateNumber' in result;
    const identifier = isPuv ? result.plateNumber : result.franchiseNumber;
    const url = approvalSummaryPdfUrl(isPuv ? 'puv' : 'franchise', identifier, false);
    await WebBrowser.openBrowserAsync(url);
  };

  const feedback = error && !result ? classifyFeedback(error, kind, code) : null;

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.75}>
          <ChevronLeft size={20} color={palette.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.text }]} numberOfLines={1}>
          PUV & Franchise Verification
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          result && Platform.OS !== 'web' ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                const activeCode =
                  'plateNumber' in result ? result.plateNumber : result.franchiseNumber;
                const activeKind: CitizenVerificationKind =
                  'plateNumber' in result ? 'puv' : 'franchise';
                void runVerification(activeCode, activeKind, true);
              }}
              tintColor={palette.accent}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.heroRow}>
            <View
              style={[
                styles.heroIcon,
                { backgroundColor: palette.accentSurface },
              ]}
            >
              <ShieldCheck size={20} color={palette.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Check Official Public Records
              </Text>
              <Text style={[styles.cardDesc, { color: palette.textSecondary }]}>
                Verify if a public utility vehicle or franchise is active and authorized on an
                approved city route.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.segmentedControl,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              },
            ]}
          >
            {(['puv', 'franchise'] as CitizenVerificationKind[]).map((itemKind) => {
              const selected = kind === itemKind;
              return (
                <TouchableOpacity
                  key={itemKind}
                  style={[
                    styles.segment,
                    selected && { backgroundColor: palette.surface },
                  ]}
                  onPress={() => switchKind(itemKind)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: selected ? palette.text : palette.textSecondary,
                        fontWeight: selected ? '700' : '600',
                      },
                    ]}
                  >
                    {itemKind === 'puv' ? 'Verify PUV' : 'Verify Franchise'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>
              {kind === 'puv'
                ? 'Plate Number or PUV QR Code'
                : 'Franchise Reference or QR Code'}
            </Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: palette.bg,
                  borderColor: palette.border,
                },
              ]}
            >
              <Search size={16} color={palette.textMuted} />
              <TextInput
                value={code}
                onChangeText={(text) => {
                  setCodes((prev) => ({ ...prev, [kind]: text }));
                  if (error) setError('');
                }}
                placeholder={
                  kind === 'puv' ? 'e.g., ABC 1234 or PUV1-...' : 'e.g., FRN-2026-001 or FRN1-...'
                }
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text }]}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={() => void runVerification(code, kind, false)}
              />
              {code.length > 0 ? (
                <TouchableOpacity onPress={() => resetForm(true)} hitSlop={8}>
                  <X size={16} color={palette.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: palette.accentFill, opacity: loading ? 0.7 : 1 },
            ]}
            disabled={loading}
            onPress={() => void runVerification(code, kind, false)}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color={palette.accentText} />
            ) : (
              <Search size={16} color={palette.accentText} />
            )}
            <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
              {loading
                ? 'Checking public record...'
                : kind === 'puv'
                  ? 'Verify PUV Record'
                  : 'Verify Franchise Record'}
            </Text>
          </TouchableOpacity>
        </View>

        {feedback ? (
          <View
            style={[
              styles.feedbackCard,
              {
                backgroundColor:
                  feedback.tone === 'warning'
                    ? isNeutralDark
                      ? '#292112'
                      : isDarkMode
                        ? '#422006'
                        : '#FFFBEB'
                    : feedback.tone === 'danger'
                      ? isDarkMode
                        ? '#450A0A'
                        : '#FEF2F2'
                      : palette.surface,
                borderColor:
                  feedback.tone === 'warning'
                    ? isDarkMode
                      ? '#92400E'
                      : '#FDE68A'
                    : feedback.tone === 'danger'
                      ? isDarkMode
                        ? '#991B1B'
                        : '#FECACA'
                      : palette.border,
              },
            ]}
          >
            <View style={styles.feedbackHead}>
              {feedback.tone === 'info' ? (
                <Info size={18} color={palette.accent} />
              ) : (
                <AlertTriangle
                  size={18}
                  color={feedback.tone === 'danger' ? '#DC2626' : '#D97706'}
                />
              )}
              <Text style={[styles.feedbackTitle, { color: palette.text }]}>
                {feedback.title}
              </Text>
            </View>
            <Text style={[styles.feedbackMsg, { color: palette.textSecondary }]}>
              {feedback.message}
            </Text>
          </View>
        ) : null}

        {result ? (
          <ResultCard
            result={result}
            stale={Boolean(error)}
            lastVerifiedAt={lastVerifiedAt}
            onOpenPdf={() => void openApprovalPdf()}
            onClear={() => resetForm(true)}
          />
        ) : null}

        <View style={styles.privacyRow}>
          <Lock size={14} color={palette.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.privacyTitle, { color: palette.textSecondary }]}>
              Public records only
            </Text>
            <Text style={[styles.privacyMsg, { color: palette.textMuted }]}>
              Private driver, operator, and personal contact details remain hidden.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ResultCard({
  result,
  stale,
  lastVerifiedAt,
  onOpenPdf,
  onClear,
}: {
  result: VerificationResult;
  stale: boolean;
  lastVerifiedAt: string | null;
  onOpenPdf: () => void;
  onClear: () => void;
}) {
  const { palette, isDarkMode } = useTheme();
  const isPuv = 'plateNumber' in result;
  const routeLabel = result.route
    ? `${result.route.name}${
        result.route.origin && result.route.destination
          ? ` · ${result.route.origin} to ${result.route.destination}`
          : ''
      }`
    : 'No approved route is currently published.';

  return (
    <View style={{ gap: 12 }}>
      <View
        style={[
          styles.resultBanner,
          {
            backgroundColor: stale
              ? palette.surfaceAlt
              : isDarkMode
                ? '#064E3B'
                : '#ECFDF5',
            borderColor: stale
              ? palette.border
              : isDarkMode
                ? '#059669'
                : '#A7F3D0',
          },
        ]}
      >
        <BadgeCheck
          size={22}
          color={stale ? palette.textMuted : isDarkMode ? '#6EE7B7' : '#047857'}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.resultTitle,
              {
                color: stale
                  ? palette.text
                  : isDarkMode
                    ? '#A7F3D0'
                    : '#065F46',
              },
            ]}
          >
            {stale
              ? 'Last checked public record'
              : isPuv
                ? 'PUV Verified'
                : 'Franchise Verified'}
          </Text>
          <Text
            style={[
              styles.resultSubtitle,
              {
                color: stale
                  ? palette.textSecondary
                  : isDarkMode
                    ? '#6EE7B7'
                    : '#047857',
              },
            ]}
          >
            {stale
              ? 'Latest refresh delayed. Showing previously verified record.'
              : 'Active approved record in Civentral Transport registry.'}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.recordHead}>
          <View
            style={[styles.heroIcon, { backgroundColor: palette.accentSurface }]}
          >
            {isPuv ? (
              <Bus size={20} color={palette.accent} />
            ) : (
              <FileText size={20} color={palette.accent} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.recordNumber, { color: palette.text }]}>
              {isPuv ? result.plateNumber : result.franchiseNumber}
            </Text>
            <Text style={[styles.recordSub, { color: palette.textMuted }]}>
              Public {isPuv ? 'vehicle' : 'franchise'} record
            </Text>
          </View>
          <View
            style={[
              styles.verifiedPill,
              {
                backgroundColor: isDarkMode ? '#064E3B' : '#ECFDF5',
              },
            ]}
          >
            <Text
              style={[
                styles.verifiedPillText,
                { color: isDarkMode ? '#6EE7B7' : '#047857' },
              ]}
            >
              {stale ? 'Cached' : 'Verified'}
            </Text>
          </View>
        </View>

        <FactRow label="Vehicle type" value={result.vehicleType?.name || 'Not published'} />
        {isPuv && result.vehicleDescription ? (
          <FactRow label="Vehicle details" value={result.vehicleDescription} />
        ) : null}
        {isPuv ? (
          <FactRow
            label="Franchise number"
            value={result.franchiseNumber || 'Not currently published'}
          />
        ) : null}
        <FactRow label="Approved route" value={routeLabel} />
        {lastVerifiedAt ? (
          <FactRow
            label="Last checked"
            value={new Date(lastVerifiedAt).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            })}
          />
        ) : null}

        <View style={styles.resultActions}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: palette.accentFill }]}
            onPress={onOpenPdf}
            activeOpacity={0.85}
          >
            <FileText size={16} color={palette.accentText} />
            <Text style={[styles.primaryBtnText, { color: palette.accentText }]}>
              View Approval Summary (PDF)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: palette.bg, borderColor: palette.border },
            ]}
            onPress={onClear}
            activeOpacity={0.8}
          >
            <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
              Check Another Record
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.factRow, { borderTopColor: palette.divider }]}>
      <Text style={[styles.factLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.factValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardDesc: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  segmentedControl: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 12 },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: '600' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 8,
  },
  input: { flex: 1, fontSize: 13, paddingVertical: 8 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600' },
  feedbackCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  feedbackHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  feedbackTitle: { fontSize: 14, fontWeight: '700' },
  feedbackMsg: { fontSize: 12, lineHeight: 18 },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  resultTitle: { fontSize: 14, fontWeight: '700' },
  resultSubtitle: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  recordHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recordNumber: { fontSize: 16, fontWeight: '700' },
  recordSub: { fontSize: 12 },
  verifiedPill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  verifiedPillText: { fontSize: 11, fontWeight: '700' },
  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  factLabel: { flex: 1, fontSize: 12 },
  factValue: { flex: 1.4, fontSize: 12, fontWeight: '600', textAlign: 'right' },
  resultActions: { gap: 8, marginTop: 4 },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
  },
  privacyTitle: { fontSize: 11, fontWeight: '700' },
  privacyMsg: { fontSize: 11, lineHeight: 16 },
});
