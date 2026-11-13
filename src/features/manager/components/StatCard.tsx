import { colors, radii, shadows, spacing } from '@/theme';
import { StyleSheet, Text, View } from 'react-native';

type StatCardProps = {
  label: string;
  value: string;
  progress?: number;
  isCircular?: boolean;
};

const RING_SIZE = 32;
const RING_STROKE = 3;
const RING_RADIUS = RING_SIZE / 2;

function CircularProgress({ progress }: { progress: number }) {
  const clamped = Math.min(1, Math.max(0, progress));
  const rightDegrees = Math.min(clamped, 0.5) * 360;
  const leftDegrees = Math.max(clamped - 0.5, 0) * 360;

  return (
    <View style={styles.circleTrack}>
      <View style={styles.rightClip}>
        <View
          style={[
            styles.leftHalf,
            { transform: [{ rotate: `${rightDegrees}deg` }], transformOrigin: '100% 50%' },
          ]}
        />
      </View>
      <View style={styles.leftClip}>
        <View
          style={[
            styles.rightHalf,
            { transform: [{ rotate: `${leftDegrees}deg` }], transformOrigin: '0% 50%' },
          ]}
        />
      </View>
      <View style={styles.circleHole} />
    </View>
  );
}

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

      {isCircular ? <CircularProgress progress={progress} /> : null}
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
  circleTrack: {
    width: RING_SIZE,
    height: RING_SIZE,
    marginLeft: spacing.sm,
    borderRadius: RING_RADIUS,
    backgroundColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightClip: {
    position: 'absolute',
    left: RING_RADIUS,
    width: RING_RADIUS,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  leftClip: {
    position: 'absolute',
    left: 0,
    width: RING_RADIUS,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  leftHalf: {
    position: 'absolute',
    left: -RING_RADIUS,
    width: RING_RADIUS,
    height: RING_SIZE,
    backgroundColor: colors.primary,
    borderTopLeftRadius: RING_RADIUS,
    borderBottomLeftRadius: RING_RADIUS,
  },
  rightHalf: {
    position: 'absolute',
    left: RING_RADIUS,
    width: RING_RADIUS,
    height: RING_SIZE,
    backgroundColor: colors.primary,
    borderTopRightRadius: RING_RADIUS,
    borderBottomRightRadius: RING_RADIUS,
  },
  circleHole: {
    width: RING_SIZE - RING_STROKE * 2,
    height: RING_SIZE - RING_STROKE * 2,
    borderRadius: RING_RADIUS,
    backgroundColor: colors.surface,
  },
});