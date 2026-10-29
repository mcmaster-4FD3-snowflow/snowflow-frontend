import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadows, sizes, spacing } from '@/theme';

import { ReportIssueButton } from './components/ReportIssueButton';
import { RouteMap } from './components/RouteMap';
import { EmptyState, listStyles, RouteScreenLayout } from './components/RouteScreenLayout';
import { getCurrentStop, isStopDone } from './types';
import { useActiveRoute } from './useActiveRoute';

export default function OverviewScreen() {
  const { state, isRefreshing, refresh, retry } = useActiveRoute();

  return (
    <RouteScreenLayout title="Overview" state={state} onRetry={retry} showProgress={false}>
      {(route) => {
        const currentStop = getCurrentStop(route?.stops ?? []);
        const hasUnfinishedStops = route?.stops.some((stop) => !isStopDone(stop.status)) ?? false;

        return (
          <>
            <ScrollView
              contentContainerStyle={styles.content}
              refreshControl={
                <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.primary} />
              }
            >
              <Text style={listStyles.sectionLabel}>Current job</Text>
              {route && currentStop ? (
                <>
                  <Pressable
                    onPress={() => router.push({ pathname: '/jobs/[stopId]', params: { stopId: currentStop.stop_id } })}
                    accessibilityRole="button"
                    accessibilityLabel={`Current job, stop ${currentStop.sequence_order}, ${currentStop.address || currentStop.name}`}
                    accessibilityHint="View job details"
                    style={({ pressed }) => [styles.jobCard, pressed && styles.pressed]}
                  >
                    <View style={styles.sequence}>
                      <Text style={styles.sequenceText}>#{currentStop.sequence_order}</Text>
                    </View>
                    <View style={styles.jobDetails}>
                      <Text style={styles.address}>{currentStop.address || currentStop.name}</Text>
                      {currentStop.name ? (
                        <View style={styles.locationPill}>
                          <Text style={styles.locationName}>{currentStop.name}</Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>

                  <View style={styles.report}>
                    <ReportIssueButton jobId={currentStop.job_id} />
                  </View>
                </>
              ) : (
                <EmptyState
                  fill
                  title={route ? (hasUnfinishedStops ? 'No job in progress' : 'Route complete') : 'No route assigned'}
                  body={
                    route
                      ? hasUnfinishedStops
                        ? 'Your assigned jobs are pending. A job appears here when its stop status is EN_ROUTE.'
                        : 'Every stop on this route is done. Check History for your completed jobs.'
                      : "You don't have an active route yet. Pull down to check again."
                  }
                />
              )}
              {route && hasUnfinishedStops ? <RouteMap route={route} /> : null}
            </ScrollView>
          </>
        );
      }}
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
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.xl,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  sequence: {
    minWidth: 56,
    minHeight: 56,
    padding: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.onPrimary,
  },
  jobDetails: {
    flex: 1,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  address: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  locationPill: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  locationName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  report: {
    alignSelf: 'flex-start',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
});
