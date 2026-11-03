import { Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors, spacing, typography } from '@/theme';

import { usePushNotifications } from './PushNotificationsProvider';

const REGISTRATION_TEXT = {
  pending: 'Connecting…',
  registered: 'On for this device.',
  failed: "Couldn't connect this device. Reopen the app to try again.",
} as const;

/**
 * Lets the user turn on push notifications, or explains how if they were blocked.
 * Shown on the driver's More screen and the manager's Settings screen; renders nothing where
 * push isn't available (Expo Go, iOS, or a role that doesn't get pushes on this platform).
 *
 * States: granted → registration status; prompt → "Turn on" button; denied → how to unblock
 * (the app can't show the system prompt again once denied).
 */
export function NotificationSettings() {
  const { permission, registration, enable } = usePushNotifications();

  if (permission === 'unsupported') {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notifications</Text>
      {permission === 'granted' ? (
        <Text style={styles.caption}>{REGISTRATION_TEXT[registration]}</Text>
      ) : permission === 'prompt' ? (
        <>
          <Text style={styles.caption}>Get alerted when there is new work for you.</Text>
          <PrimaryButton label="Turn on notifications" onPress={() => void enable()} />
        </>
      ) : Platform.OS === 'web' ? (
        <Text style={styles.caption}>Blocked. Allow notifications for this site in your browser settings.</Text>
      ) : (
        <>
          <Text style={styles.caption}>Blocked. Allow notifications for SnowFlow in Settings.</Text>
          <PrimaryButton label="Open Settings" onPress={() => void Linking.openSettings()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginTop: spacing.lg,
    alignSelf: 'stretch',
  },
  title: typography.label,
  caption: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
