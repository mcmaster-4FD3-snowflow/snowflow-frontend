import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNotificationInbox } from '@/features/push/useNotificationInbox';
import { formatDateTime } from '@/lib/format';
import { colors, radii, shadows, spacing, typography } from '@/theme';

function formatReceivedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return formatDateTime(date);
}

export function NotificationBell() {
  const insets = useSafeAreaInsets();
  const { items, unreadCount, markAllRead } = useNotificationInbox();
  const [open, setOpen] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      await markAllRead();
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        hitSlop={8}
        onPress={() => void toggle()}
        style={styles.button}
      >
        <Feather name="bell" size={22} color={colors.text} />
        {unreadCount > 0 ? <View style={styles.dot} /> : null}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.modalRoot} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss notifications"
            onPress={() => setOpen(false)}
            style={[StyleSheet.absoluteFill, styles.scrim]}
          />
          <View
            accessibilityRole="menu"
            style={[styles.menu, { marginTop: insets.top + spacing.md + 44 + spacing.sm, marginRight: spacing.lg }]}
          >
            {items.length === 0 ? (
              <Text style={styles.empty}>No notifications yet.</Text>
            ) : (
              items.map((item, index) => (
                <View key={item.id} style={[styles.row, index < items.length - 1 && styles.rowBorder]}>
                  <Text style={styles.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.body ? (
                    <Text style={styles.body} numberOfLines={2}>
                      {item.body}
                    </Text>
                  ) : null}
                  <Text style={styles.time}>{formatReceivedAt(item.receivedAt)}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  dot: {
    position: 'absolute',
    top: 11,
    right: 13,
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.danger,
  },
  modalRoot: {
    flex: 1,
    alignItems: 'flex-end',
  },
  scrim: {
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  menu: {
    width: 320,
    maxWidth: '92%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    ...shadows.card,
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: 4,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text,
  },
  body: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  time: {
    ...typography.caption,
  },
});
