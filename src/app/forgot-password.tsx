import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthScreenLayout } from '@/components/AuthScreenLayout';
import { BrandHeader } from '@/components/BrandHeader';
import { Banner } from '@/components/ui/Banner';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { isValidEmail } from '@/lib/validation';
import { spacing, typography } from '@/theme';

export default function ForgotPasswordScreen() {
  const { sendPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const result = await sendPasswordReset(email);

    setIsSubmitting(false);
    if (result.ok) {
      setIsSent(true);
    } else {
      setError(result.message);
    }
  };

  return (
    <AuthScreenLayout>
      <BrandHeader subtitle="Reset your SnowFlow password" />

      <View style={styles.form}>
        {error ? <Banner tone="error" message={error} /> : null}
        {isSent ? (
          // Deliberately generic so the screen never confirms whether an account exists.
          <Banner
            tone="success"
            message="If that email belongs to a SnowFlow account, a reset link is on its way. Check your inbox and spam folder."
          />
        ) : null}

        <View>
          <FieldLabel>Email address</FieldLabel>
          <TextField
            icon="mail"
            value={email}
            onChangeText={setEmail}
            placeholder="snowflow@example.com"
            hasError={Boolean(error)}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            inputMode="email"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            editable={!isSubmitting}
          />
        </View>

        <PrimaryButton
          label={isSent ? 'Resend link' : 'Send reset link'}
          onPress={handleSubmit}
          loading={isSubmitting}
        />

        <Link href="/sign-in" asChild>
          <Pressable hitSlop={8} accessibilityRole="link" style={styles.backLink}>
            <Text style={styles.link}>Back to sign in</Text>
          </Pressable>
        </Link>
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.huge,
    gap: spacing.xl,
  },
  backLink: {
    alignSelf: 'center',
  },
  link: typography.link,
});
