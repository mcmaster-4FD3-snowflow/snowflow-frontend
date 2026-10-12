import { colors, radii, shadows, spacing } from '@/theme';
import { StyleSheet, Text, View } from 'react-native';

type StatCardProps = {
  label: string;
  value: string;
  progress?: number;
  isCircular?: boolean;
};

export function StatCard({ label, value, progress = 0, isCircular = false }: StatCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        
        {!isCircular && (
          <View style={styles.linearTrack}>
            <View style={[styles.linearProgress, { width: `${progress * 100}%` }]} />
          </View>
        )}
      </View>
      
      {isCircular && (
        <View style={styles.circleContainer}>
          <View style={styles.circleRing}>
            <View style={styles.circleIndicator} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  linearTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: radii.pill,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  linearProgress: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
  },
  circleContainer: {
    marginLeft: spacing.sm,
  },
  circleRing: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleIndicator: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: colors.primary,
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
  },
});
