import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radii, sizes, spacing } from '@/theme';

import { isStopDone, type ActiveRoute, type ActiveRouteStop } from '../types';
import { useActiveRoute } from '../useActiveRoute';
import { EmptyState, RouteScreenLayout } from './RouteScreenLayout';

export function JobScreenLayout({
  proof = false,
  children,
}: {
  proof?: boolean;
  children: (route: ActiveRoute, stop: ActiveRouteStop, refresh: () => Promise<void>) => ReactNode;
}) {
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const { state, retry, refresh } = useActiveRoute();
  const stop = state.status === 'success' ? state.route?.stops.find((item) => item.stop_id === stopId) : undefined;
  const back = () => {
    if (proof && stop) {
      router.dismissTo({ pathname: '/jobs/[stopId]', params: { stopId: stop.stop_id } });
    } else {
      router.dismissTo('/jobs');
    }
  };

  return (
    <RouteScreenLayout title={stop ? `Jobs - #${stop.sequence_order}` : 'Jobs'} state={state} onRetry={retry}>
      {(route) => (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel={proof ? 'Job details' : 'All jobs'}
            style={styles.back}
          >
            <MaterialCommunityIcons name="chevron-left" size={24} color={colors.primary} />
            <Text style={styles.backLabel}>{proof ? 'Job details' : 'All jobs'}</Text>
          </Pressable>
          {route && stop ? (
            <>
              <Text style={styles.sectionLabel}>{proof ? 'Selected job - upload proof' : 'Selected job'}</Text>
              <View style={styles.jobCard}>
                <View style={styles.sequence}>
                  <Text style={styles.sequenceText}>#{stop.sequence_order}</Text>
                </View>
                <Text style={styles.address}>{stop.address || stop.name || 'Address unavailable'}</Text>
                {!proof && stop.status === 'IN_PROGRESS' ? (
                  <Pressable
                    onPress={() => router.push({ pathname: '/jobs/[stopId]/proof', params: { stopId: stop.stop_id } })}
                    accessibilityRole="button"
                    accessibilityLabel={`Add cleanup photo for job ${stop.sequence_order}`}
                    style={({ pressed }) => [styles.camera, pressed && { opacity: 0.7 }]}
                  >
                    <MaterialCommunityIcons name="camera-outline" size={32} color={colors.primary} />
                  </Pressable>
                ) : null}
              </View>
              {proof && stop.status !== 'IN_PROGRESS' ? (
                <EmptyState
                  title={isStopDone(stop.status) ? 'Job already finished' : 'Start this job first'}
                  body={
                    isStopDone(stop.status)
                      ? 'This job no longer accepts cleanup proof.'
                      : 'Return to job details and start this stop before uploading completion proof.'
                  }
                />
              ) : (
                children(route, stop, refresh)
              )}
            </>
          ) : (
            <EmptyState
              title="Job unavailable"
              body="This job is not on your active route. Return to Jobs to see your current assignments."
            />
          )}
        </ScrollView>
      )}
    </RouteScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44 },
  backLabel: { fontSize: 16, fontWeight: '700', color: colors.primary },
  sectionLabel: { fontSize: 15, fontWeight: '800', textTransform: 'uppercase', color: colors.textMuted },
  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    paddingLeft: spacing.md,
    minHeight: 80,
  },
  sequence: {
    minWidth: 48,
    minHeight: 48,
    padding: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceText: { fontSize: 20, fontWeight: '800', color: colors.onPrimary },
  address: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    paddingVertical: spacing.md,
    paddingRight: spacing.sm,
  },
  camera: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 64,
    borderLeftWidth: 2,
    borderLeftColor: colors.primary,
  },
});
