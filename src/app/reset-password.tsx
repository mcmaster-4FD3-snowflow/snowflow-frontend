import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { AuthScreenLayout } from '@/components/AuthScreenLayout';
import { BrandHeader } from '@/components/BrandHeader';
import { Banner } from '@/components/ui/Banner';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { PasswordField } from '@/components/ui/PasswordField';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { spacing, typography } from '@/theme';

export default function ResetPasswordScreen() {
  const { session, updatePassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const confirmationRef = useRef<TextInputInstance>(null);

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

    router.replace('/');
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
      <BrandHeader subtitle="Choose a new password" />

      <View style={styles.form}>
        {error ? <Banner tone="error" message={error} /> : null}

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
  link: typography.link,
});
