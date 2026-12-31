import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Eye, EyeOff } from 'lucide-react-native';
import { TopProgressLine } from '@/src/components/ui/TopProgressLine';
import { useTheme } from '@/src/context/ThemeContext';
import { AuthService } from '@/src/services/auth-service';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { styles } from '../styles/LoginScreen.styles';

export function LoginScreen() {
  const router = useRouter();
  const { isDarkMode, isNeutralDark, palette } = useTheme();
  const params = useLocalSearchParams<{ identifier?: string; email?: string; phone?: string; mode?: string }>();

  const [email, setEmail] = useState(params.identifier || params.email || params.phone || '');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
            email: response.email || response.user?.email || email.trim(),
            citizenUserId: response.citizen_user_id || response.user?.citizen_user_id,
            isGuest: 'false',
          },
        } as any);
      }, 650);
    },
    onError: (msg) => setErrorMessage(msg),
  });

  const handleSignIn = async () => {
    setErrorMessage(null);

    if (!password.trim()) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    const response = await AuthService.login(email.trim(), password.trim());
    setIsLoading(false);

    if (response.status === 'success') {
      setIsRedirecting(true);

      // Auto-redirect after smooth linear progress completion
      redirectTimerRef.current = setTimeout(() => {
        router.replace({
          pathname: '/(tabs)',
          params: {
            email: response.email || email.trim(),
            citizenUserId: response.citizen_user_id || response.user?.citizen_user_id,
            isGuest: 'false',
          },
        } as any);
      }, 650);
    } else if (response.status === 'otp_required') {
      const isPhoneLogin = params.mode === 'phone' || (!email.trim().includes('@') && email.trim());
      const route = isPhoneLogin ? '/(auth)/verify-phone' : '/(auth)/verify';
      Alert.alert('Verification Required', response.message || 'Please verify your account to complete login.', [
        {
          text: isPhoneLogin ? 'Verify Mobile Number' : 'Verify Email',
          onPress: () =>
            router.push({
              pathname: route as any,
              params: {
                phone: isPhoneLogin ? ((response as any).mobile_number || email) : '',
                email: !isPhoneLogin ? (response.email || email) : '',
                identifier: email,
              },
            }),
        },
      ]);
    } else {
      setErrorMessage(response.message);
    }
  };

  const handleForgotPassword = () => {
    router.push({
      pathname: '/(auth)/forgot-password' as any,
      params: { identifier: email.trim() },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <TopProgressLine
        visible={isLoading || isGoogleLoading || isRedirecting}
        complete={isRedirecting}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}>
        
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          
          {/* Circular Back Navigation Button */}
          <View style={styles.topNavRow}>
            <TouchableOpacity
              style={styles.backCircleBtn}
              onPress={() => router.replace('/(auth)' as any)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Go back to authentication options">
              <ChevronLeft size={20} color="#0F172A" />
            </TouchableOpacity>
          </View>

          {/* Header Title & Subtitle */}
          <View style={styles.headerContainer}>
            <Text style={styles.headerTitle}>Welcome Back!</Text>
            <Text style={styles.headerSubtitle}>
              Please enter your password to sign-in to your Civentral account.
            </Text>
          </View>

          {/* Form Fields */}
          <View style={styles.formContainer}>
            {/* Field 1: Email Address */}
            <Text style={styles.inputLabel}>Email Address / Phone Number</Text>
            <TextInput
              style={styles.textInputDisabled}
              placeholder="Enter your email address"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading && !isRedirecting}
              accessibilityLabel="Email address or phone number"
            />

            {/* Field 2: Password */}
            <Text style={[styles.inputLabel, { marginTop: 18 }]}>Password</Text>
            <View style={[styles.passwordWrapper, errorMessage ? styles.inputErrorBorder : null]}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                secureTextEntry={!isPasswordVisible}
                autoCapitalize="none"
                editable={!isLoading && !isRedirecting}
                accessibilityLabel="Password"
              />
              <TouchableOpacity
                style={styles.eyeIconBtn}
                onPress={() => setIsPasswordVisible((prev) => !prev)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
                accessibilityState={{ selected: isPasswordVisible }}>
                {isPasswordVisible ? (
                  <EyeOff size={20} color="#64748B" />
                ) : (
                  <Eye size={20} color="#64748B" />
                )}
              </TouchableOpacity>
            </View>

            {/* Error Text */}
            {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

            {/* Forgot Password Row */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                onPress={handleForgotPassword}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Forgot password">
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Fixed Sign In Button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.signInButton, (isLoading || isRedirecting || isGoogleLoading) && styles.disabledButton]}
            onPress={handleSignIn}
            disabled={isLoading || isRedirecting || isGoogleLoading}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
            accessibilityState={{ disabled: isLoading || isRedirecting || isGoogleLoading, busy: isLoading || isRedirecting }}>
            {isLoading || isRedirecting ? (
              <Text style={styles.signInButtonText}>
                {isRedirecting ? 'Redirecting...' : 'Signing In...'}
              </Text>
            ) : (
              <Text style={styles.signInButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>
          <GoogleSignInButton
            onPress={() => {
              setErrorMessage(null);
              void signInWithGoogle();
            }}
            loading={isGoogleLoading}
            disabled={isLoading || isRedirecting || !isGoogleReady}
            style={{ marginTop: 12 }}
          />
        </View>

        {/* SIMPLE GOVERNMENT PORTAL LOADING SCREEN */}
        <Modal
          visible={isRedirecting}
          transparent={false}
          animationType="fade"
          hardwareAccelerated>
          <View
            style={[
              styles.simpleGovContainer,
              isDarkMode && { backgroundColor: palette.bg },
            ]}
          >
            <TopProgressLine visible={isRedirecting} complete={isRedirecting} />
            <View style={styles.simpleGovCenterStack}>
              {/* Municipality Logo Icon */}
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.simpleGovLogo}
                resizeMode="contain"
              />

              {/* Capitalized Title */}
              <Text
                style={[
                  styles.simpleGovTitle,
                  isDarkMode && { color: isNeutralDark ? palette.text : palette.accent },
                ]}
              >
                Civentral
              </Text>
              <Text
                style={[
                  styles.simpleGovSubtitle,
                  isDarkMode && { color: palette.textMuted },
                ]}
              >
                CITY OF CIVENTRAL
              </Text>

              {/* Smooth Linear Redirect Progress Bar */}
              <View style={[styles.simpleGovSpinnerBox, { gap: 12 }]}>
                <TopProgressLine
                  visible={isRedirecting}
                  complete={isRedirecting}
                  variant="inline"
                />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '600',
                    color: isDarkMode ? palette.textMuted : '#64748B',
                  }}
                >
                  Preparing your dashboard...
                </Text>
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
