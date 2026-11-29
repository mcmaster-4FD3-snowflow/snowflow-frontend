import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { AuthScreenLayout } from '@/components/AuthScreenLayout';
import { BrandHeader } from '@/components/BrandHeader';
import { Banner } from '@/components/ui/Banner';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { PasswordField } from '@/components/ui/PasswordField';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { spacing, typography } from '@/theme';

const DEMO_VERIFICATION_CODE = '111111';

export default function ResetPasswordScreen() {
  const { demo, from } = useLocalSearchParams<{ demo?: string; from?: string }>();
  const demoMode = demo === 'true';
  const returnTo = demoMode ? '/more' : from === 'settings' ? '/settings' : null;
  const { session, updatePassword } = useAuth();

  const [verificationCode, setVerificationCode] = useState('');
  const [isDemoVerified, setIsDemoVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const confirmationRef = useRef<TextInputInstance>(null);

  const verifyDemoCode = () => {
    setError(null);
    if (verificationCode !== DEMO_VERIFICATION_CODE) {
      setError('That verification code is incorrect.');
      return;
    }
    setIsDemoVerified(true);
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmation) {
      setError('Both passwords must match.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const result = await updatePassword(password);

    if (!result.ok) {
      setIsSubmitting(false);
      setError(result.message);
      return;
    }

    router.replace(returnTo ?? '/');
  };

  if (!session) {
    return (
      <AuthScreenLayout>
        <BrandHeader subtitle="Choose a new password" />
        <View style={styles.form}>
          <Banner tone="error" message="This reset link is invalid or has expired. Request a new one to continue." />
          <Link href="/forgot-password" asChild>
            <Pressable hitSlop={8} accessibilityRole="link" style={styles.centered}>
              <Text style={styles.link}>Request a new link</Text>
            </Pressable>
          </Link>
        </View>
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout>
      <BrandHeader subtitle={demoMode ? 'Demo password reset' : 'Choose a new password'} />

      <View style={styles.form}>
        {error ? <Banner tone="error" message={error} /> : null}

        {demoMode && !isDemoVerified ? (
          <>
            <View>
              <FieldLabel>Verification code</FieldLabel>
              <TextField
                icon="key"
                value={verificationCode}
                onChangeText={(value) => setVerificationCode(value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                returnKeyType="go"
                onSubmitEditing={verifyDemoCode}
              />
              <Text style={styles.demoHint}>Demo code: {DEMO_VERIFICATION_CODE}</Text>
            </View>
            <PrimaryButton label="Verify code" onPress={verifyDemoCode} />
          </>
        ) : (
          <>
            <View>
              <FieldLabel>New password</FieldLabel>
              <PasswordField
                value={password}
                onChangeText={setPassword}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                hasError={Boolean(error)}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmationRef.current?.focus()}
                editable={!isSubmitting}
              />
            </View>

            <View>
              <FieldLabel>Confirm password</FieldLabel>
              <PasswordField
                ref={confirmationRef}
                value={confirmation}
                onChangeText={setConfirmation}
                placeholder="Re-enter your new password"
                hasError={Boolean(error)}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                editable={!isSubmitting}
              />
            </View>

            <PrimaryButton label="Update password" onPress={handleSubmit} loading={isSubmitting} />
          </>
        )}

        {returnTo ? (
          <Pressable
            onPress={() => router.replace(returnTo)}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSubmitting }}
            style={styles.centered}
          >
            <Text style={styles.link}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.huge,
    gap: spacing.xl,
  },
  centered: {
    alignSelf: 'center',
  },
  demoHint: { ...typography.caption, marginTop: spacing.sm },
  link: typography.link,
});
