import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, spacing } from '@/theme';

import type { ActiveRouteStop } from '../types';

const STATUS_LABEL: Record<ActiveRouteStop['status'], string> = {
  PENDING: 'Pending',
  EN_ROUTE: 'In Progress',
  IN_PROGRESS: 'In Progress',
  CLEARED: 'Cleared',
  SKIPPED: 'Skipped',
};

export function StopCard({ stop, onPress }: { stop: ActiveRouteStop; onPress: () => void }) {
  const isActive = stop.status === 'EN_ROUTE';
  const title = stop.address || stop.name;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, isActive && styles.cardActive, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
      accessibilityLabel={`Stop ${stop.sequence_order}, ${title}, ${STATUS_LABEL[stop.status]}`}
      accessibilityHint="View job details"
    >
      <View style={[styles.sequence, isActive && styles.sequenceActive]}>
        <Text style={styles.sequenceText}>#{stop.sequence_order}</Text>
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={[styles.pill, isActive && styles.pillActive]}>
        <Text style={[styles.pillText, isActive && styles.pillTextActive]}>{STATUS_LABEL[stop.status]}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  cardActive: {
    borderWidth: 2,
    // Keeps the content from shifting by the extra border pixel.
    padding: spacing.lg - 1,
    borderColor: colors.primary,
    ...shadows.card,
  },
  sequence: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  sequenceActive: {
    backgroundColor: colors.primary,
  },
  sequenceText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.onPrimary,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  pill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  pillTextActive: {
    color: colors.onPrimary,
  },
});
