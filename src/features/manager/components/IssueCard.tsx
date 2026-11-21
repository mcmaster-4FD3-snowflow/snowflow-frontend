import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

type IssueCardProps = {
  driverName: string;
  locationName: string;
  createdAt: string;
  status: string;
  reason: string;
  additionalDetails: string | null;
};

export function IssueCard({ driverName, locationName, createdAt, status, reason, additionalDetails }: IssueCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {driverName}
        </Text>
        <Text style={styles.time}>{createdAt}</Text>
      </View>

      <View style={styles.tagRow}>
        {reason ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{reason}</Text>
          </View>
        ) : null}
        {status ? (
          <View style={styles.statusTag}>
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Feather name="map-pin" size={14} color={colors.textMuted} style={styles.pinIcon} />
        <Text style={styles.locationText}>{locationName}</Text>
      </View>

      {additionalDetails ? <Text style={styles.details}>{additionalDetails}</Text> : null}
    </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    ...typography.body,
    flex: 1,
    fontWeight: '700',
    color: colors.text,
  },
  time: {
    ...typography.caption,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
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
  statusTag: {
    backgroundColor: colors.dangerSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.danger,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.sm,
  },
  pinIcon: {
    marginRight: spacing.xs,
  },
  locationText: {
    ...typography.caption,
    flex: 1,
    color: colors.textSecondary,
  },
  details: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
