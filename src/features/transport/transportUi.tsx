import React, { useState, type PropsWithChildren } from 'react';
import DateTimePicker, { type DateTimePickerChangeEvent } from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import * as FileSystem from 'expo-file-system/legacy';
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Eye,
  FileText,
  Info,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { TmmSessionService } from '@/src/services/tmm-session-service';

export function formatMoney(amount: number | string | null | undefined): string {
  const num = typeof amount === 'string' ? Number(amount) : amount;
  if (typeof num !== 'number' || !Number.isFinite(num)) return '₱0.00';
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

export function formatRecordedValue(value: string | null | undefined): string {
  if (!value || !String(value).trim()) return 'Not recorded';
  return String(value).trim();
}

export function TransportTopBar({
  title,
  onBack,
  rightAction,
}: {
  title: string;
  onBack: () => void;
  rightAction?: { icon?: 'refresh'; onPress: () => void; busy?: boolean };
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.topBar,
        { backgroundColor: palette.surface, borderBottomColor: palette.border },
      ]}
    >
      <TouchableOpacity style={styles.topBtn} onPress={onBack} activeOpacity={0.75}>
        <ChevronLeft size={20} color={palette.text} />
      </TouchableOpacity>
      <Text style={[styles.topTitle, { color: palette.text }]} numberOfLines={1}>
        {title}
      </Text>
      {rightAction ? (
        <TouchableOpacity
          style={styles.topBtn}
          onPress={rightAction.onPress}
          disabled={rightAction.busy}
          activeOpacity={0.75}
        >
          {rightAction.busy ? (
            <ActivityIndicator size="small" color={palette.accent} />
          ) : (
            <RefreshCw size={17} color={palette.accent} />
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.topBtn} />
      )}
    </View>
  );
}

export function SurfaceCard({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ title }: { title: string }) {
  const { palette } = useTheme();
  return <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>;
}

export function FactRow({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.factRow, { borderTopColor: palette.divider }]}>
      <Text style={[styles.factLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text selectable style={[styles.factValue, { color: palette.text }]}>
        {value}
      </Text>
    </View>
  );
}

export function StatusBadge({
  status,
  style,
}: {
  status: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDarkMode, palette } = useTheme();
  const s = (status || '').toLowerCase();

  let bg = palette.surfaceAlt;
  let border = palette.border;
  let text = palette.textSecondary;

  if (
    s.includes('overdue') ||
    s.includes('reject') ||
    s.includes('suspend') ||
    s.includes('expir') ||
    s.includes('cancel') ||
    s.includes('declin') ||
    s.includes('void')
  ) {
    bg = isDarkMode ? '#450A0A' : '#FEF2F2';
    border = isDarkMode ? '#991B1B' : '#FECACA';
    text = isDarkMode ? '#FCA5A5' : '#B91C1C';
  } else if (
    s.includes('approv') ||
    s.includes('paid') ||
    s.includes('verif') ||
    s.includes('active') ||
    s.includes('resolv')
  ) {
    bg = isDarkMode ? '#064E3B' : '#ECFDF5';
    border = isDarkMode ? '#059669' : '#A7F3D0';
    text = isDarkMode ? '#6EE7B7' : '#047857';
  } else if (
    s.includes('pending') ||
    s.includes('unpaid') ||
    s.includes('partial') ||
    s.includes('revision') ||
    s.includes('review') ||
    s.includes('contest') ||
    s.includes('hearing') ||
    s.includes('treasury')
  ) {
    bg = isDarkMode ? '#451A03' : '#FFFBEB';
    border = isDarkMode ? '#B45309' : '#FDE68A';
    text = isDarkMode ? '#FCD34D' : '#B45309';
  }

  const label = (status || 'unknown').replaceAll('_', ' ').toUpperCase();

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }, style]}>
      <Text style={[styles.badgeText, { color: text }]}>{label}</Text>
    </View>
  );
}

export function InfoBanner({
  title,
  message,
  tone = 'info',
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  tone?: 'info' | 'warning' | 'danger' | 'success';
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { palette, isDarkMode, isNeutralDark } = useTheme();
  const colors = {
    info: {
      bg: palette.accentSurface,
      border: palette.accentBorder,
      iconColor: palette.accent,
      Icon: Info,
    },
    warning: {
      bg: isNeutralDark ? '#292112' : isDarkMode ? '#422006' : '#FFFBEB',
      border: isDarkMode ? '#92400E' : '#FDE68A',
      iconColor: '#D97706',
      Icon: AlertTriangle,
    },
    danger: {
      bg: isDarkMode ? '#450A0A' : '#FEF2F2',
      border: isDarkMode ? '#991B1B' : '#FECACA',
      iconColor: '#DC2626',
      Icon: XCircle,
    },
    success: {
      bg: isDarkMode ? '#064E3B' : '#ECFDF5',
      border: isDarkMode ? '#059669' : '#A7F3D0',
      iconColor: isDarkMode ? '#6EE7B7' : '#047857',
      Icon: CheckCircle2,
    },
  }[tone];

  const IconComp = colors.Icon;

  return (
    <View style={[styles.banner, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <View style={styles.bannerHead}>
        <IconComp size={18} color={colors.iconColor} />
        <Text style={[styles.bannerTitle, { color: palette.text }]}>{title}</Text>
      </View>
      <Text style={[styles.bannerMsg, { color: palette.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={[styles.bannerBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          onPress={onAction}
          activeOpacity={0.8}
        >
          <Text style={[styles.bannerBtnText, { color: palette.accent }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function TransportButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        isPrimary
          ? { backgroundColor: palette.accentFill, borderColor: palette.accentFill }
          : isDanger
            ? { backgroundColor: '#DC2626', borderColor: '#DC2626' }
            : { backgroundColor: palette.surface, borderColor: palette.border },
        (disabled || loading) && { opacity: 0.55 },
      ]}
      disabled={disabled || loading}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary || isDanger ? '#FFFFFF' : palette.accent}
        />
      ) : null}
      <Text
        style={[
          styles.btnText,
          {
            color: isDanger
              ? '#FFFFFF'
              : isPrimary
                ? palette.accentText
                : palette.text,
          },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  error,
  editable = true,
  autoCapitalize = 'sentences',
  keyboardType = 'default',
  secureTextEntry = false,
}: {
  label: string;
  value: string;
  onChangeText: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
  error?: string;
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        editable={editable}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          {
            backgroundColor: editable ? palette.bg : palette.surfaceAlt,
            borderColor: error ? '#DC2626' : palette.border,
            color: palette.text,
          },
        ]}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function parseIsoDate(value: string): Date {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return new Date();
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function serializeIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export function DatePickerField({
  label,
  value,
  onChange,
  error,
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  readOnly?: boolean;
}) {
  const { palette } = useTheme();
  const [visible, setVisible] = useState(false);

  const selectDate = (_event: DateTimePickerChangeEvent, date: Date) => {
    if (Platform.OS !== 'ios') setVisible(false);
    onChange(serializeIsoDate(date));
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>{label}</Text>
      <TouchableOpacity
        disabled={readOnly}
        onPress={() => {
          Keyboard.dismiss();
          setVisible((prev) => !prev);
        }}
        style={[
          styles.dateBtn,
          {
            backgroundColor: readOnly ? palette.surfaceAlt : palette.bg,
            borderColor: error ? '#DC2626' : palette.border,
          },
        ]}
        activeOpacity={0.8}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 13,
            color: value ? palette.text : palette.textMuted,
          }}
        >
          {value ? formatDate(value) : 'Select date (YYYY-MM-DD)'}
        </Text>
        <Calendar size={17} color={palette.accent} />
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {visible && !readOnly ? (
        <View
          style={[
            styles.pickerBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <DateTimePicker
            value={parseIsoDate(value)}
            mode="date"
            display="default"
            onValueChange={selectDate}
            onDismiss={() => setVisible(false)}
          />
          {Platform.OS === 'ios' ? (
            <TouchableOpacity
              onPress={() => setVisible(false)}
              style={[styles.doneBtn, { borderTopColor: palette.divider }]}
            >
              <Text style={[styles.doneBtnText, { color: palette.accent }]}>Done</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export interface DocumentPreviewItem {
  uri: string;
  name: string;
  type: string;
  headers?: Record<string, string>;
}

export function DocumentUploadField({
  label,
  hint,
  file,
  onChoose,
  onRemove,
  error,
  busy = false,
  required = true,
}: {
  label: string;
  hint?: string;
  file?: DocumentPreviewItem | null;
  onChoose: () => void;
  onRemove?: () => void;
  error?: string;
  busy?: boolean;
  required?: boolean;
}) {
  const { palette } = useTheme();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [openingFile, setOpeningFile] = useState(false);
  const insets = useSafeAreaInsets();
  const isImage = Boolean(file?.type?.startsWith('image/'));
  const isRemote = Boolean(file && /^https?:\/\//i.test(file.uri));

  const openDocumentExternally = async () => {
    if (!file) return;
    setOpeningFile(true);
    try {
      let uri = file.uri;
      if (Platform.OS !== 'web' && isRemote && FileSystem.cacheDirectory) {
        const ext = file.name.toLowerCase().endsWith('.docx') ? 'docx' : 'pdf';
        const dest = `${FileSystem.cacheDirectory}tmm-doc-${Date.now()}.${ext}`;
        const dl = await FileSystem.downloadAsync(uri, dest, { headers: file.headers });
        if (dl.status === 200) uri = dl.uri;
      }
      await Linking.openURL(uri);
    } catch {
      // Ignore viewer launch errors
    } finally {
      setOpeningFile(false);
    }
  };

  return (
    <View
      style={[
        styles.uploadCard,
        {
          backgroundColor: palette.bg,
          borderColor: error ? '#DC2626' : palette.border,
        },
      ]}
    >
      <View style={styles.uploadHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.uploadTitle, { color: palette.text }]}>
            {label} {required ? '*' : ''}
          </Text>
          <Text style={[styles.uploadHint, { color: palette.textMuted }]}>
            {file ? file.name : hint || 'PDF, PNG, or JPG · Max 8 MB'}
          </Text>
        </View>
        {file ? (
          <View style={styles.uploadActions}>
            <Pressable
              onPress={() => (isImage ? setPreviewOpen(true) : void openDocumentExternally())}
              style={[styles.iconBtn, { backgroundColor: palette.accentSurface }]}
            >
              {openingFile ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <Eye size={16} color={palette.accent} />
              )}
            </Pressable>
            {onRemove ? (
              <Pressable
                onPress={onRemove}
                style={[styles.iconBtn, { backgroundColor: '#FEE2E2' }]}
              >
                <Trash2 size={16} color="#DC2626" />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={onChoose}
        disabled={busy}
        style={[
          styles.uploadBtn,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
        activeOpacity={0.8}
      >
        {busy ? (
          <ActivityIndicator size="small" color={palette.accent} />
        ) : (
          <Upload size={15} color={palette.accent} />
        )}
        <Text style={[styles.uploadBtnText, { color: palette.accent }]}>
          {busy ? 'Selecting...' : file ? 'Replace File' : 'Choose Photo or File'}
        </Text>
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {file && isImage ? (
        <Modal
          visible={previewOpen}
          transparent={false}
          animationType="fade"
          onRequestClose={() => setPreviewOpen(false)}
        >
          <View
            style={[
              styles.previewModal,
              {
                backgroundColor: palette.bg,
                paddingTop: Math.max(insets.top, 14),
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.previewHeader}>
              <Text style={[styles.previewTitle, { color: palette.text }]} numberOfLines={1}>
                {label}
              </Text>
              <TouchableOpacity onPress={() => setPreviewOpen(false)} hitSlop={8}>
                <X size={22} color={palette.text} />
              </TouchableOpacity>
            </View>
            <Image
              source={{ uri: file.uri, headers: file.headers }}
              style={styles.previewImage}
              contentFit="contain"
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

export function DocumentPreviewRow({
  label,
  doc,
}: {
  label: string;
  doc: DocumentPreviewItem;
}) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const isImage = doc.type.startsWith('image/');

  const openExternal = async () => {
    try {
      let uri = doc.uri;
      if (Platform.OS !== 'web' && /^https?:\/\//i.test(uri) && FileSystem.cacheDirectory) {
        const ext = doc.name.toLowerCase().endsWith('.docx') ? 'docx' : 'pdf';
        const dest = `${FileSystem.cacheDirectory}tmm-view-${Date.now()}.${ext}`;
        const dl = await FileSystem.downloadAsync(uri, dest, { headers: doc.headers });
        if (dl.status === 200) uri = dl.uri;
      }
      await Linking.openURL(uri);
    } catch {
      // Ignore
    }
  };

  return (
    <View style={[styles.docRow, { borderTopColor: palette.divider }]}>
      <FileText size={16} color={palette.accent} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.docLabel, { color: palette.text }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.docName, { color: palette.textMuted }]} numberOfLines={1}>
          {doc.name}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => (isImage ? setOpen(true) : void openExternal())}
        style={[styles.docViewBtn, { backgroundColor: palette.accentSurface }]}
      >
        <Text style={[styles.docViewText, { color: palette.accent }]}>View</Text>
      </TouchableOpacity>
      {isImage ? (
        <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
          <View
            style={[
              styles.previewModal,
              {
                backgroundColor: palette.bg,
                paddingTop: Math.max(insets.top, 14),
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.previewHeader}>
              <Text style={[styles.previewTitle, { color: palette.text }]} numberOfLines={1}>
                {doc.name}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={22} color={palette.text} />
              </TouchableOpacity>
            </View>
            <Image
              source={{ uri: doc.uri, headers: doc.headers }}
              style={styles.previewImage}
              contentFit="contain"
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

export function TmmAuthPromptCard({
  onAuthenticated,
}: {
  onAuthenticated: () => void;
}) {
  const { palette } = useTheme();
  const current = AuthService.getCurrentUser();
  const [identifier, setIdentifier] = useState(current.email || current.phone || '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleExchange = async () => {
    if (!identifier.trim() || !password) {
      setError('Enter your Civentral email or phone number and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await TmmSessionService.exchangeCredentials(identifier, password);
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not verify your Civentral Transport session.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SurfaceCard>
      <View style={styles.authHead}>
        <Lock size={20} color={palette.accent} />
        <Text style={[styles.authTitle, { color: palette.text }]}>
          Confirm Transport Session
        </Text>
      </View>
      <Text style={[styles.authDesc, { color: palette.textSecondary }]}>
        Re-verify your Civentral credentials to connect your isolated Transport & Mobility
        records. Your scholarship and core portal sessions remain active.
      </Text>
      <InputField
        label="Email or Mobile Number"
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        placeholder="name@example.com"
      />
      <InputField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        placeholder="Enter password"
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <TransportButton
        label={busy ? 'Connecting...' : 'Connect Transport Account'}
        onPress={() => void handleExchange()}
        loading={busy}
      />
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  topBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 9,
  },
  factLabel: { flex: 1, fontSize: 12 },
  factValue: { flex: 1.4, fontSize: 12, fontWeight: '600', textAlign: 'right' },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  banner: { borderWidth: 1, borderRadius: 14, padding: 13, gap: 6 },
  bannerHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bannerTitle: { fontSize: 13, fontWeight: '700', flex: 1 },
  bannerMsg: { fontSize: 12, lineHeight: 17 },
  bannerBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 4,
  },
  bannerBtnText: { fontSize: 12, fontWeight: '700' },
  btn: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  btnText: { fontSize: 13, fontWeight: '700' },
  fieldGroup: { gap: 5 },
  fieldLabel: { fontSize: 12, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    minHeight: 46,
  },
  inputMultiline: { minHeight: 96, paddingTop: 10 },
  errorText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
  dateBtn: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerBox: { borderWidth: 1, borderRadius: 11, overflow: 'hidden' },
  doneBtn: { alignItems: 'center', paddingVertical: 10, borderTopWidth: 1 },
  doneBtnText: { fontSize: 13, fontWeight: '700' },
  uploadCard: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  uploadHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  uploadTitle: { fontSize: 13, fontWeight: '700' },
  uploadHint: { fontSize: 11, marginTop: 2 },
  uploadActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadBtnText: { fontSize: 12, fontWeight: '700' },
  previewModal: { flex: 1, paddingHorizontal: 16, gap: 12 },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  previewTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  previewImage: { flex: 1, width: '100%' },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  docLabel: { fontSize: 12, fontWeight: '600' },
  docName: { fontSize: 11, marginTop: 1 },
  docViewBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  docViewText: { fontSize: 11, fontWeight: '700' },
  authHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authTitle: { fontSize: 15, fontWeight: '700' },
  authDesc: { fontSize: 12, lineHeight: 18 },
});
