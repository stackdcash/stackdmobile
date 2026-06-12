import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { Redirect } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors, radii, withAlpha } from '@/lib/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Logo } from '@/components/ui/Logo';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

type Mode = 'signin' | 'signup';

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

export default function Auth() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const signInWithPassword = useAuthStore((s) => s.signInWithPassword);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);

  const [mode, setMode] = useState<Mode>('signin');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    firstName?: string;
    email?: string;
    password?: string;
  }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already authenticated — bounce to the right place.
  if (session) {
    return (
      <Redirect
        href={user && !user.onboarding_complete ? '/onboarding' : '/(tabs)/home'}
      />
    );
  }

  const onSubmit = async () => {
    setAuthError(null);
    setNotice(null);

    const errors: typeof fieldErrors = {};
    if (mode === 'signup' && !firstName.trim()) {
      errors.firstName = 'Tell us your first name';
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      errors.email = 'Enter a valid email';
    }
    if (password.length < 6) {
      errors.password = 'At least 6 characters';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const { needsConfirmation } = await signUp(
          email.trim(),
          password,
          firstName.trim(),
        );
        if (needsConfirmation) {
          setNotice('Almost there — check your email to confirm your account.');
        }
      } else {
        await signInWithPassword(email.trim(), password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setAuthError(
        /not enabled|unsupported provider/i.test(message)
          ? "Google sign-in isn't enabled for this project yet — enable the Google provider in Supabase (Authentication → Providers)."
          : message || 'Could not start Google sign-in',
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.ink }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingVertical: 48,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <Logo size="lg" />
          <Txt size={13} c={colors.faint} style={{ marginTop: 10 }}>
            One number tells you what’s safe to spend today.
          </Txt>
        </View>

        <Card pad={24}>
          <Txt size={20} w="bold">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </Txt>
          <Txt size={15} c={colors.muted} style={{ marginTop: 4 }}>
            {mode === 'signin'
              ? 'One number. Total clarity.'
              : 'Spend with confidence, starting today.'}
          </Txt>

          <View style={{ marginTop: 24, gap: 12 }}>
            {mode === 'signup' && (
              <Field
                placeholder="First name"
                autoComplete="given-name"
                value={firstName}
                onChangeText={(v) => {
                  setFirstName(v);
                  if (fieldErrors.firstName)
                    setFieldErrors((p) => ({ ...p, firstName: undefined }));
                }}
                error={fieldErrors.firstName}
              />
            )}

            <Field
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                if (fieldErrors.email)
                  setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              error={fieldErrors.email}
            />

            <Field
              placeholder="Password"
              secureTextEntry
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (fieldErrors.password)
                  setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              error={fieldErrors.password}
            />

            {authError && (
              <View
                style={{
                  backgroundColor: withAlpha(colors.danger, 0.1),
                  borderRadius: radii.md,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Txt size={13} c={colors.danger} lineHeight={18}>
                  {authError}
                </Txt>
              </View>
            )}
            {notice && (
              <View
                style={{
                  backgroundColor: colors.accentSoft,
                  borderRadius: radii.md,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Txt size={13} c={colors.accent} lineHeight={18}>
                  {notice}
                </Txt>
              </View>
            )}

            <Button
              title="Continue"
              onPress={() => void onSubmit()}
              loading={submitting}
              padV={14}
            />
          </View>

          <View
            style={{
              marginVertical: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
            <Txt size={13} c={colors.faint}>
              or
            </Txt>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.hairline }} />
          </View>

          <Tap
            onPress={() => void onGoogle()}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              backgroundColor: colors.surface3,
              borderWidth: 1,
              borderColor: colors.hairline,
              borderRadius: radii.md,
              paddingVertical: 14,
            }}
          >
            <GoogleMark />
            <Txt size={15} w="medium">
              Continue with Google
            </Txt>
          </Tap>
        </Card>

        <View
          style={{
            marginTop: 20,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <Txt size={15} c={colors.muted}>
            {mode === 'signin' ? 'New to Stackd?' : 'Already have an account?'}
          </Txt>
          <Tap
            onPress={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setAuthError(null);
              setNotice(null);
              setFieldErrors({});
            }}
            hitSlop={8}
          >
            <Txt size={15} w="semibold" c={colors.accent}>
              {mode === 'signin' ? 'Create one' : 'Sign in'}
            </Txt>
          </Tap>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
