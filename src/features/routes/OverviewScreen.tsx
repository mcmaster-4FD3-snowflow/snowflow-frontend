import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors, radii, shadows, sizes, spacing } from '@/theme';

import AssignedRouteMap from './components/AssignedRouteMap';
import { EmptyState, listStyles, RouteScreenLayout } from './components/RouteScreenLayout';
import { decodeRoutePolyline, formatRouteDuration, getRouteLegs, isValidCoordinate } from './routeMap';
import { getCurrentStop, getRouteWaypoints, isStopDone, type ActiveRoute, type ActiveRouteStop } from './types';
import { useActiveRoute } from './useActiveRoute';

function RouteMap({ route, currentStop }: { route: ActiveRoute; currentStop: ActiveRouteStop | null }) {
  const geometry = useMemo(() => {
    try {
      const coordinates = decodeRoutePolyline(route.overview_polyline);
      const depot = { latitude: route.depot_latitude, longitude: route.depot_longitude };
      if (![depot, ...route.stops].every(isValidCoordinate)) {
        throw new Error('The assigned route contains invalid location coordinates.');
      }
      return { coordinates, depot, error: null };
    } catch (error) {
      console.warn('Assigned route geometry is invalid:', error);
      return { coordinates: [], depot: null, error: 'The assigned route map is unavailable. Refresh to try again.' };
    }
  }, [route]);

  if (geometry.error || !geometry.depot) {
    return <EmptyState title="Map unavailable" body={geometry.error ?? 'Route start is missing.'} />;
  }

  return (
    <>
      <View style={styles.map}>
        <AssignedRouteMap
          key={route.route_id}
          coordinates={geometry.coordinates}
          depot={geometry.depot}
          stops={route.stops}
          currentStopId={currentStop?.stop_id ?? null}
        />
      </View>
      <View style={styles.mapCaption}>
        {getRouteLegs(geometry.coordinates, getRouteWaypoints(route.stops, currentStop?.stop_id ?? null)).map(
          (leg, index) => (
            <View key={index} style={styles.routeKey}>
              <View style={[styles.routeLine, { backgroundColor: leg.color }]} />
              <Text style={styles.caption}>{leg.label}</Text>
            </View>
          )
        )}
      </View>
      {geometry.coordinates.length > 1 ? (
        <Text style={styles.notice}>Route leg color boundaries are approximate.</Text>
      ) : null}
      <Text style={styles.notice}>Job pins: red current / active, purple other pending, gray finished / skipped.</Text>
      <Text style={styles.notice}>Green snowplow: depot / route start, not live GPS location.</Text>
      {geometry.coordinates.length < 2 ? (
        <Text style={styles.notice}>
          Road geometry is not available for this route yet. Showing the depot and job locations only.
        </Text>
      ) : null}
      {route.total_duration_sec > 0 ? (
        <Text style={styles.caption}>
          Planned total route time: {formatRouteDuration(route.total_duration_sec)}. Not a live arrival estimate.
        </Text>
      ) : null}
    </>
  );
}

export default function OverviewScreen() {
  const { state, isRefreshing, refresh, retry } = useActiveRoute();
  const [reportVisible, setReportVisible] = useState(false);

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
                    onPress={() => router.navigate('/jobs')}
                    accessibilityRole="button"
                    accessibilityLabel={`Current job, stop ${currentStop.sequence_order}, ${currentStop.address || currentStop.name}`}
                    accessibilityHint="View assigned jobs"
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

                  <Pressable
                    onPress={() => setReportVisible(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Report an issue"
                    style={({ pressed }) => [styles.report, pressed && styles.pressed]}
                  >
                    <Text style={styles.reportText}>Report An Issue</Text>
                    <MaterialCommunityIcons name="alert-circle" size={30} color={colors.primary} />
                  </Pressable>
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
              {route && hasUnfinishedStops ? <RouteMap route={route} currentStop={currentStop} /> : null}
            </ScrollView>

            <Modal
              visible={reportVisible}
              transparent
              animationType="fade"
              onRequestClose={() => setReportVisible(false)}
            >
              <View style={styles.modalBackdrop}>
                <View style={styles.modalCard} accessibilityViewIsModal>
                  <Text style={styles.modalTitle} accessibilityRole="header">
                    Report an issue
                  </Text>
                  <Text style={styles.modalBody}>
                    Issue reporting is coming soon. Nothing has been submitted. For now, contact your dispatcher about
                    any problems with this job.
                  </Text>
                  <PrimaryButton label="Got it" onPress={() => setReportVisible(false)} />
                </View>
              </View>
            </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.md,
    minHeight: 48,
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  reportText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
  map: {
    height: 440,
    width: '100%',
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapCaption: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  routeKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  routeLine: {
    width: 24,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  caption: {
    fontSize: 12,
    color: colors.textMuted,
  },
  notice: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  modalCard: {
    width: '100%',
    maxWidth: sizes.formMaxWidth,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
    gap: spacing.xl,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  modalBody: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textSecondary,
  },
});
