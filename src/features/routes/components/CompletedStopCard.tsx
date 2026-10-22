import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '@/lib/format';
import { colors, radii, spacing } from '@/theme';

import type { ActiveRouteStop } from '../types';

type CompletedStopCardProps = {
  stop: ActiveRouteStop;
  onViewImage: (url: string) => void;
};

export function CompletedStopCard({ stop, onViewImage }: CompletedStopCardProps) {
  const title = stop.address || stop.name;
  const isSkipped = stop.status === 'SKIPPED';
  const meta = isSkipped ? 'Skipped' : stop.completed_at ? formatDateTime(new Date(stop.completed_at)) : 'Completed';
  const photoUrl = stop.photo_url;

  return (
    <View style={[styles.card, isSkipped && styles.cardSkipped]}>
      <View style={[styles.sequence, isSkipped && styles.sequenceSkipped]}>
        <Text style={styles.sequenceText}>#{stop.sequence_order}</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.chip}>
          <Text style={styles.chipText}>{meta}</Text>
        </View>
      </View>

      {photoUrl ? (
        <Pressable
          onPress={() => onViewImage(photoUrl)}
          accessibilityRole="button"
          accessibilityLabel={`View image for stop ${stop.sequence_order}`}
          hitSlop={8}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>View image</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  cardSkipped: {
    borderColor: colors.border,
  },
  sequence: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  sequenceSkipped: {
    backgroundColor: colors.textMuted,
  },
  sequenceText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.onPrimary,
  },
  body: {
    flex: 1,
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  title: {
    alignSelf: 'stretch',
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  chip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSubtle,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  button: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  buttonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onPrimary,
  },
});
