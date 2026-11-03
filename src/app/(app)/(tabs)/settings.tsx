import { colors, radii, shadows, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoutModal } from '@/features/manager/components/LogoutModal';
import { NotificationSettings } from '@/features/notifications/NotificationSettings';

export default function ManagerSettingsScreen() {
  const insets = useSafeAreaInsets();
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  const handleAction = (type: 'reset_password' | 'support' | 'logout') => {
    if (type === 'logout') {
      setLogoutModalVisible(true);
    } else {
      console.log(`Settings interactive click registered for action type: ${type}`);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom || spacing.xl }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <View style={styles.headerDivider} />

      <View style={styles.contentBody}>
        <Pressable
          style={({ pressed }) => [styles.settingCard, pressed && styles.settingCardPressed]}
          onPress={() => handleAction('reset_password')}
        >
          <View style={styles.cardContentRow}>
            <Feather name="lock" size={20} color={colors.primary} style={styles.cardIcon} />
            <Text style={styles.cardText}>Reset Password</Text>
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.settingCard, pressed && styles.settingCardPressed]}
          onPress={() => handleAction('support')}
        >
          <View style={styles.cardContentRow}>
            <Feather name="user" size={20} color={colors.primary} style={styles.cardIcon} />
            <Text style={styles.cardText}>Support</Text>
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.settingCard, pressed && styles.settingCardPressed]}
          onPress={() => handleAction('logout')}
        >
          <View style={styles.cardContentRow}>
            <Feather name="log-out" size={20} color={colors.primary} style={styles.cardIcon} />
            <Text style={styles.cardText}>Logout</Text>
          </View>
        </Pressable>

        <NotificationSettings />
      </View>

      <LogoutModal
        visible={logoutModalVisible}
        onClose={() => setLogoutModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  headerDivider: {
    height: 1,
    backgroundColor: colors.border,
    width: '100%',
  },
  contentBody: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  settingCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
    height: 56,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    ...shadows.card,
  },
  settingCardPressed: {
    backgroundColor: colors.surfaceMuted,
    opacity: 0.9,
  },
  cardContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    marginRight: spacing.md,
  },
  cardText: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
});