import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type IssueCardProps = {
  driverId: string;
  driverName: string;
  timestamp: string;
  issueTag: string;
  location: string;
  onPress?: () => void;
};

export function IssueCard({ 
  driverId, 
  driverName, 
  timestamp, 
  issueTag, 
  location, 
  onPress 
}: IssueCardProps) {
  return (
    <Pressable 
      style={({ pressed }) => [styles.card, pressed && styles.pressed]} 
      onPress={onPress}
    >
      <View style={styles.header}>
        <View style={styles.driverRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{driverId}</Text>
          </View>
          <Text style={styles.name}>{driverName}</Text>
        </View>
        <Text style={styles.time}>{timestamp}</Text>
      </View>

      <View style={styles.tagRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{issueTag}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.locationContainer}>
          <Feather name="map-pin" size={14} color={colors.textMuted} style={styles.pinIcon} />
          <Text style={styles.locationText}>{location}</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.icon} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.surfaceMuted,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  badge: {
    backgroundColor: colors.brandNavy,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  badgeText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  name: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text,
  },
  time: {
    ...typography.caption,
  },
  tagRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  tag: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pinIcon: {
    marginRight: spacing.xs,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
