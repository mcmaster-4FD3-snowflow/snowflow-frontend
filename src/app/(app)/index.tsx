import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radii, sizes, spacing, typography } from '@/theme';
import { fullName } from '@/types/database';

// Placeholder home screen for stage 1. Replaced by the manager and driver
// dashboards in the next stage.
export default function HomeScreen() {
  const { session, profile, isProfileLoading, signOut } = useAuth();

  const displayName = (profile && fullName(profile)) ?? session?.user.email ?? 'there';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.content}>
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
  warning: {
    ...typography.caption,
    marginTop: spacing.lg,
    color: colors.danger,
  },
});
