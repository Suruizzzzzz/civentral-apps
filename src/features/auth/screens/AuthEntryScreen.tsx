import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LegalDocumentTab, PrivacyPolicyModal } from '@/src/components/PrivacyPolicyModal';
import { TopProgressLine } from '@/src/components/ui/TopProgressLine';
import { AuthService } from '@/src/services/auth-service';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { styles } from '../styles/AuthEntryScreen.styles';

export type AuthMode = 'email' | 'phone';

export function AuthEntryScreen() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>('email');
  const [inputValue, setInputValue] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isEmail = authMode === 'email';

  // Toggle between Email and Phone mode
  const handleToggleMode = () => {
    setAuthMode((prev) => (prev === 'email' ? 'phone' : 'email'));
    setInputValue('');
    setErrorMessage(null);
  };

  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<LegalDocumentTab | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const {
    signInWithGoogle,
    isGoogleLoading,
    isGoogleReady,
  } = useGoogleAuth({
    onSuccess: (response) => {
      setIsRedirecting(true);
      redirectTimerRef.current = setTimeout(() => {
        router.replace({
          pathname: '/(tabs)',
          params: {
            email: response.email || response.user?.email || '',
            citizenUserId:
              response.citizen_user_id || response.user?.citizen_user_id || '',
            isGuest: 'false',
          },
        } as any);
      }, 320);
    },
    onError: (msg) => setErrorMessage(msg),
  });

  // Input Validation & Account Check Action
  const handleContinue = async () => {
    setErrorMessage(null);
    const trimmed = inputValue.trim();

    if (!trimmed) {
      setErrorMessage(`Please enter your ${isEmail ? 'email address' : 'phone number'}.`);
      return;
    }

    if (isEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmed)) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
    } else {
      const phoneRegex = /^(\+?63|0)9\d{9}$/;
      if (!phoneRegex.test(trimmed.replace(/\s+/g, ''))) {
        setErrorMessage('Please enter a valid PH mobile number.');
        return;
      }
    }

    setIsLoading(true);
    const checkResult = await AuthService.checkAccount(trimmed);
    setIsLoading(false);

    if (checkResult.exists) {
      // User account exists -> Navigate to Login Password Screen
      router.push({
        pathname: '/(auth)/login' as any,
        params: { identifier: trimmed, mode: authMode },
      });
    } else {
      // User account does not exist -> Navigate to Register Screen
      router.push({
        pathname: '/(auth)/register' as any,
        params: { identifier: trimmed, mode: authMode },
      });
    }
  };

  // Guest Mode Action
  const handleContinueAsGuest = () => {
    if (isLoading || isGoogleLoading || isRedirecting) return;
    AuthService.setGuestMode(true);
    setIsRedirecting(true);
    redirectTimerRef.current = setTimeout(() => {
      router.replace({
        pathname: '/(tabs)',
        params: { isGuest: 'true' },
      } as any);
    }, 280);
  };

  const handleOpenTerms = () => {
    setLegalModalTab('terms');
  };

  const handleOpenPrivacy = () => {
    setLegalModalTab('privacy');
  };

  const isBusy = isLoading || isGoogleLoading || isRedirecting;

  return (
    <SafeAreaView style={styles.safeArea}>
      <TopProgressLine visible={isBusy} complete={isRedirecting} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}>
        
        {/* Background Building Watermark */}
        <Image
          source={require('@/assets/images/building-bg.png')}
          style={styles.watermarkBg}
          resizeMode="contain"
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          
          {/* Centered Large Circular Logo */}
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          {/* Header Title & Subtitle */}
          <View style={styles.headerContainer}>
            <Text style={styles.headerTitle}>Welcome to Civentral</Text>
            <Text style={styles.headerSubtitle}>
              Enter your email or phone number to log-in to an existing account or instantly set up your new account.
            </Text>
          </View>

          {/* Form Area */}
          <View style={styles.formContainer}>
            {/* Input Label */}
            <Text style={styles.inputLabel}>
              {isEmail ? 'Email Address' : 'Phone Number'}
            </Text>

            {/* Input Field */}
            <TextInput
              style={[
                styles.textInput,
                errorMessage ? styles.inputErrorBorder : null,
              ]}
              placeholder={isEmail ? 'Enter your email address' : 'Enter your phone number'}
              placeholderTextColor="#94A3B8"
              value={inputValue}
              onChangeText={(text) => {
                setInputValue(text);
                if (errorMessage) setErrorMessage(null);
              }}
              keyboardType={isEmail ? 'email-address' : 'phone-pad'}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {/* Error Message */}
            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            {/* Toggle Link */}
            <TouchableOpacity
              style={styles.toggleButton}
              onPress={handleToggleMode}
              activeOpacity={0.7}>
              <Text style={styles.toggleText}>
                {isEmail ? 'Use Phone Number Instead' : 'Use Email Address Instead'}
              </Text>
            </TouchableOpacity>

            {/* Primary Action Button (Continue) */}
            <TouchableOpacity
              style={[styles.primaryButton, isBusy && styles.disabledButton]}
              onPress={handleContinue}
              disabled={isBusy}
              activeOpacity={0.85}>
              <Text style={styles.primaryButtonText}>
                {isRedirecting ? 'Redirecting...' : isLoading ? 'Checking...' : 'Continue'}
              </Text>
            </TouchableOpacity>

            {/* Divider (OR) */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign-In Button */}
            <GoogleSignInButton
              onPress={() => {
                setErrorMessage(null);
                void signInWithGoogle();
              }}
              loading={isGoogleLoading}
              disabled={isLoading || isRedirecting || !isGoogleReady}
              style={{ marginBottom: 12 }}
            />

            {/* Secondary Action Button (Continue as Guest) */}
            <TouchableOpacity
              style={[styles.secondaryButton, isBusy && styles.disabledButton]}
              onPress={handleContinueAsGuest}
              disabled={isBusy}
              activeOpacity={0.85}>
              <Text style={styles.secondaryButtonText}>Continue as Guest</Text>
            </TouchableOpacity>

            {/* Footer Disclaimer */}
            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>
                By continuing, you agree to our{' '}
                <Text style={styles.footerLink} onPress={handleOpenTerms}>
                  Terms of Service
                </Text>{' '}
                and
              </Text>
              <Text style={styles.footerText}>
                Acknowledge our{' '}
                <Text style={styles.footerLink} onPress={handleOpenPrivacy}>
                  Privacy Policy
                </Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <PrivacyPolicyModal
        visible={legalModalTab !== null}
        initialTab={legalModalTab || 'privacy'}
        onClose={() => setLegalModalTab(null)}
      />
    </SafeAreaView>
  );
}
