import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { AuthScreenLayout } from '@/components/AuthScreenLayout';
import { BrandHeader } from '@/components/BrandHeader';
import { Banner } from '@/components/ui/Banner';
import { Checkbox } from '@/components/ui/Checkbox';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { PasswordField } from '@/components/ui/PasswordField';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { getRememberedEmail, setRememberedEmail } from '@/features/auth/rememberedEmail';
import { isValidEmail, normalizeEmail } from '@/lib/validation';
import { colors, spacing, typography } from '@/theme';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const [rememberedEmail] = useState(getRememberedEmail);

  const [email, setEmail] = useState(rememberedEmail ?? '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(rememberedEmail !== null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRef = useRef<TextInputInstance>(null);

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const result = await signIn(email, password);

    if (!result.ok) {
      setIsSubmitting(false);
      setError(result.message);
      return;
    }

    setRememberedEmail(rememberMe ? normalizeEmail(email) : null);
    // The root navigator guard swaps to the signed-in stack from here.
  };

  return (
    <AuthScreenLayout>
      <BrandHeader subtitle="Sign in to your SnowFlow account" />

      <View style={styles.form}>
        {error ? <Banner tone="error" message={error} /> : null}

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
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!isSubmitting}
          />
        </View>

        <View>
          <FieldLabel>Password</FieldLabel>
          <PasswordField
            ref={passwordRef}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            hasError={Boolean(error)}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            editable={!isSubmitting}
          />
        </View>

        <View style={styles.optionsRow}>
          <Checkbox checked={rememberMe} onChange={setRememberMe} label="Remember me" />
          <Link href="/forgot-password" asChild>
            <Pressable hitSlop={8} accessibilityRole="link">
              <Text style={styles.link}>Forgot password?</Text>
            </Pressable>
          </Link>
        </View>

        <PrimaryButton label="Sign In" onPress={handleSubmit} loading={isSubmitting} />
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.huge,
    gap: spacing.xl,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  link: {
    ...typography.link,
    color: colors.accent,
  },
});
