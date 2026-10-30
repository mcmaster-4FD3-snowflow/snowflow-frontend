import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Banner } from '@/components/ui/Banner';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDisplayMode } from '@/theme/DisplayModeProvider';
import { colors, radii, sizes, spacing, typography } from '@/theme';
import { fullName } from '@/types/database';

export default function MoreScreen() {
  const { session, profile, isProfileLoading, signOut, sendPasswordReset } = useAuth();
  const { mode, setMode, isLoaded: isDisplayModeLoaded } = useDisplayMode();
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const displayName = (profile && fullName(profile)) ?? session?.user.email ?? 'there';

  async function requestPasswordReset() {
    const email = session?.user.email;
    if (!email || isResettingPassword) return;
    setIsResettingPassword(true);
    setResetFeedback(null);
    try {
      const result = await sendPasswordReset(email);
      setResetFeedback(
        result.ok
          ? {
              tone: 'success',
              message: 'If this address belongs to your account, a password reset link is on its way.',
            }
          : { tone: 'error', message: result.message }
      );
    } finally {
      setIsResettingPassword(false);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="auto" />
      <View style={styles.content}>
        <View style={styles.main}>
          <View style={styles.header}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>{displayName}</Text>

            {isProfileLoading ? (
              <ActivityIndicator style={styles.badge} color={colors.primary} />
            ) : profile ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{profile.role}</Text>
              </View>
            ) : (
              <Text style={styles.warning}>
                No profile found for this account. Ask a manager to finish setting it up.
              </Text>
            )}
          </View>

          <View style={styles.preferences}>
            <Text style={styles.sectionTitle}>Display mode</Text>
            <View style={styles.modeControl} accessibilityRole="radiogroup">
              {(['system', 'light', 'dark'] as const).map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: mode === option, disabled: !isDisplayModeLoaded }}
                  disabled={!isDisplayModeLoaded}
                  onPress={() => setMode(option)}
                  style={[styles.modeOption, mode === option && styles.modeOptionSelected]}
                >
                  <Text style={[styles.modeLabel, mode === option && styles.modeLabelSelected]}>
                    {option[0].toUpperCase() + option.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isResettingPassword, busy: isResettingPassword }}
              disabled={isResettingPassword || !session?.user.email}
              onPress={() => void requestPasswordReset()}
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
            >
              {isResettingPassword ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Feather name="lock" size={18} color={colors.primary} />
              )}
              <Text style={styles.resetLabel}>Reset password</Text>
            </Pressable>
            {resetFeedback ? <Banner tone={resetFeedback.tone} message={resetFeedback.message} /> : null}
          </View>
        </View>

        <PrimaryButton label="Sign out" onPress={() => void signOut()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
    maxWidth: sizes.formMaxWidth,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.huge,
  },
  main: { gap: spacing.xxxl },
  header: {
    alignItems: 'flex-start',
  },
  greeting: typography.subtitle,
  name: {
    ...typography.title,
    marginTop: spacing.xs,
  },
  badge: {
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeText: {
    ...typography.label,
    color: colors.primary,
  },
  preferences: { gap: spacing.md },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  modeControl: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeOption: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md },
  modeOptionSelected: { backgroundColor: colors.primary },
  modeLabel: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  modeLabelSelected: { color: colors.onPrimary },
  resetButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  resetLabel: { fontSize: 15, fontWeight: '700', color: colors.primary },
  pressed: { opacity: 0.7 },
  warning: {
    ...typography.caption,
    marginTop: spacing.lg,
    color: colors.danger,
  },
});
