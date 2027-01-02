import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckSquare, ChevronLeft, ShieldCheck, Square } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { showAppDialog } from '@/src/components/ui/AppDialog';
import { AuthService } from '@/src/services/auth-service';
import { LEGAL_NOTICE_VERSION } from '@/src/services/consent-service';
import {
  driverInvitationRequest,
  DriverInvitationRequestError,
  type DriverInvitationDetails,
} from '@/src/services/driver-invitation-service';
import {
  InfoBanner,
  InputField,
  SurfaceCard,
  TransportButton,
} from '@/src/features/transport/transportUi';

export function DriverInvitationScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const params = useLocalSearchParams<{ invitation_id?: string; token?: string }>();
  const id = typeof params.invitation_id === 'string' ? params.invitation_id : '';
  const token = typeof params.token === 'string' ? params.token : '';

  const [details, setDetails] = useState<DriverInvitationDetails | null>(null);
  const [pending, setPending] = useState<'inspect' | 'send_code' | 'complete' | null>('inspect');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const inFlight = useRef(false);

  const inspect = useCallback(async () => {
    inFlight.current = true;
    setPending('inspect');
    setError('');
    try {
      if (!/^[a-f0-9-]{36}$/i.test(id) || !/^[a-f0-9]{64}$/.test(token)) {
        throw new DriverInvitationRequestError(
          'Open the complete driver invitation link from your email or SMS.',
          'invalid_invitation',
        );
      }
      const res = await driverInvitationRequest(id, token, 'inspect');
      if (!res) throw new Error('Could not read invitation details.');
      if (
        res.legal.terms_version !== LEGAL_NOTICE_VERSION ||
        res.legal.privacy_version !== LEGAL_NOTICE_VERSION
      ) {
        throw new DriverInvitationRequestError(
          'Update Civentral to read the latest legal notices before continuing.',
          'legal_version_mismatch',
        );
      }
      setDetails(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not verify this invitation.',
      );
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [id, token]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void inspect();
    }, 0);
    return () => clearTimeout(timer);
  }, [inspect]);

  const sendCode = async () => {
    if (inFlight.current || !email.trim()) return;
    inFlight.current = true;
    setPending('send_code');
    try {
      await driverInvitationRequest(id, token, 'send_email_code', {
        email: email.trim(),
      });
      setCodeSent(true);
      showAppDialog({
        title: 'Verification Code Sent',
        icon: 'circle-check',
        tone: 'info',
        message: 'Check your email for the 6-digit verification code.',
        primaryAction: { label: 'OK' },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send email code.');
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  };

  const complete = async () => {
    if (inFlight.current || !details) return;
    if (details.account_mode === 'new' && (!first.trim() || !last.trim())) {
      setError('Enter your first and last name.');
      return;
    }
    if (details.account_mode === 'new' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!password || !terms || !privacy) {
      setError('Enter your password and accept both legal notices to continue.');
      return;
    }

    inFlight.current = true;
    setPending('complete');
    setError('');
    try {
      await driverInvitationRequest(id, token, 'complete', {
        first_name: first.trim(),
        last_name: last.trim(),
        email: email.trim(),
        email_code: code.trim(),
        password,
        accept_terms: terms,
        accept_privacy: privacy,
        terms_version: details.legal.terms_version,
        privacy_version: details.legal.privacy_version,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  };

  const handleSignOutRetry = async () => {
    setPending('inspect');
    await AuthService.logout().catch(() => {});
    await inspect();
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.bg }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.topBar,
            { backgroundColor: palette.surface, borderBottomColor: palette.border },
          ]}
        >
          <TouchableOpacity
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/' as never)
            }
            style={styles.backBtn}
          >
            <ChevronLeft size={20} color={palette.text} />
          </TouchableOpacity>
          <Text style={[styles.topTitle, { color: palette.text }]}>
            PUV Driver Invitation
          </Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {pending === 'inspect' ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={palette.accent} />
            </View>
          ) : done ? (
            <InfoBanner
              title="Invitation Verified"
              message="Your PUV driver invitation and legal consent have been recorded. Sign in or open Transport & Mobility -> PUV Driver once officer approval is complete."
              tone="success"
              actionLabel="Continue to Civentral"
              onAction={() => router.replace('/transport/puv-driver' as never)}
            />
          ) : error && !details ? (
            <>
              <InfoBanner
                title="Invitation Issue"
                message={error}
                tone="warning"
                actionLabel="Try Again"
                onAction={() => void inspect()}
              />
              <TransportButton
                label="Sign Out & Retry Invitation"
                variant="secondary"
                onPress={() => void handleSignOutRetry()}
              />
            </>
          ) : details ? (
            <>
              <SurfaceCard>
                <View style={styles.row}>
                  <ShieldCheck size={20} color={palette.accent} />
                  <Text style={[styles.title, { color: palette.text }]}>
                    {details.account_mode === 'new'
                      ? 'Complete Driver Account Setup'
                      : 'Confirm Existing Civentral Account'}
                  </Text>
                </View>
                <Text style={[styles.meta, { color: palette.textSecondary }]}>
                  Invited contact: {details.contact}
                </Text>
              </SurfaceCard>

              {error ? <InfoBanner title="Error" message={error} tone="danger" /> : null}

              <SurfaceCard>
                {details.account_mode === 'new' ? (
                  <>
                    <InputField
                      label="First Name *"
                      value={first}
                      onChangeText={setFirst}
                    />
                    <InputField
                      label="Last Name *"
                      value={last}
                      onChangeText={setLast}
                    />
                  </>
                ) : null}

                {details.email_code_required ? (
                  <>
                    <InputField
                      label="Email Address *"
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    <TransportButton
                      label={
                        pending === 'send_code'
                          ? 'Sending Code...'
                          : codeSent
                            ? 'Resend Email Verification Code'
                            : 'Send Email Verification Code'
                      }
                      variant="secondary"
                      onPress={() => void sendCode()}
                    />
                    <InputField
                      label="6-Digit Email Code *"
                      value={code}
                      onChangeText={setCode}
                      keyboardType="numeric"
                    />
                  </>
                ) : null}

                <InputField
                  label={
                    details.account_mode === 'new' ? 'New Password *' : 'Current Password *'
                  }
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />

                {details.account_mode === 'new' ? (
                  <InputField
                    label="Confirm Password *"
                    value={confirm}
                    onChangeText={setConfirm}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                ) : null}

                <TouchableOpacity
                  style={styles.checkRow}
                  onPress={() => setTerms((v) => !v)}
                >
                  {terms ? (
                    <CheckSquare size={20} color={palette.accent} />
                  ) : (
                    <Square size={20} color={palette.textMuted} />
                  )}
                  <Text style={[styles.checkLabel, { color: palette.text }]}>
                    I accept the Civentral Terms of Use.
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.checkRow}
                  onPress={() => setPrivacy((v) => !v)}
                >
                  {privacy ? (
                    <CheckSquare size={20} color={palette.accent} />
                  ) : (
                    <Square size={20} color={palette.textMuted} />
                  )}
                  <Text style={[styles.checkLabel, { color: palette.text }]}>
                    I acknowledge and accept the Privacy Notice.
                  </Text>
                </TouchableOpacity>
              </SurfaceCard>

              <TransportButton
                label={pending === 'complete' ? 'Verifying...' : 'Verify & Accept Invitation'}
                loading={pending === 'complete'}
                onPress={() => void complete()}
              />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 15, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  center: { paddingVertical: 32, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  meta: { fontSize: 12 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  checkLabel: { fontSize: 13, flex: 1 },
});
