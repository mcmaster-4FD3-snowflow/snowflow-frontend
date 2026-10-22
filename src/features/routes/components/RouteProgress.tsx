import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

type RouteProgressProps = {
  completed: number;
  total: number;
};

export function RouteProgress({ completed, total }: RouteProgressProps) {
  const ratio = total > 0 ? completed / total : 0;

  return (
    <View>
      <View style={styles.row}>
        <Text style={styles.label}>Route Progress</Text>
        <Text style={styles.count}>
          {completed} of {total} Completed
        </Text>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: completed }}
      >
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.md,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },
  count: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  track: {
    height: 10,
    marginTop: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
});
