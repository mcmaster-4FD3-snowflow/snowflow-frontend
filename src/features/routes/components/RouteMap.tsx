import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

import { decodeRoutePolyline, formatRouteDuration, getRouteLegs, isValidCoordinate } from '../routeMap';
import { getCurrentStop, getRouteWaypoints, isStopDone, type ActiveRoute } from '../types';
import AssignedRouteMap from './AssignedRouteMap';
import { EmptyState } from './RouteScreenLayout';

export function RouteMap({ route, selectedStopId }: { route: ActiveRoute; selectedStopId?: string }) {
  const currentStopId = getCurrentStop(route.stops)?.stop_id ?? null;
  const currentStop = route.stops.find((stop) => stop.stop_id === currentStopId);
  const selectedStop = route.stops.find((stop) => stop.stop_id === selectedStopId);
  const nextStop = [...route.stops]
    .filter((stop) => !isStopDone(stop.status))
    .sort((a, b) => a.sequence_order - b.sequence_order)[0];
  const routeTarget = selectedStop ?? currentStop ?? nextStop;
  const routeThroughSequence = routeTarget?.sequence_order ?? 0;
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

  const legs = getRouteLegs(
    geometry.coordinates,
    getRouteWaypoints(route.stops, currentStopId, selectedStopId),
    undefined,
    {
      throughSequence: routeThroughSequence,
      onlySequence: selectedStop?.sequence_order,
      includeReturn: false,
    }
  );

  return (
    <>
      <View style={styles.map}>
        <AssignedRouteMap
          key={route.route_id}
          coordinates={geometry.coordinates}
          depot={geometry.depot}
          stops={route.stops}
          currentStopId={currentStopId}
          selectedStopId={selectedStopId}
          routeThroughSequence={routeThroughSequence}
        />
      </View>
      <View style={styles.mapCaption}>
        {legs.map((leg, index) => (
          <View key={index} style={styles.routeKey}>
            <View style={[styles.routeLine, { backgroundColor: leg.color, opacity: leg.opacity }]} />
            <Text style={styles.caption}>{leg.label}</Text>
          </View>
        ))}
      </View>
      {selectedStop ? (
        <Text style={styles.notice}>
          The route ends at selected job #{selectedStop.sequence_order}; all jobs and the depot remain visible.
        </Text>
      ) : null}
      {geometry.coordinates.length > 1 ? (
        <Text style={styles.notice}>Route leg color boundaries are approximate.</Text>
      ) : null}
      <Text style={styles.notice}>Current and selected jobs are purple; all other jobs are dark gray. The depot stays green.</Text>
      <Text style={styles.notice}>Overview shows the route through the current job. Job details show the route through the selected job.</Text>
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

const styles = StyleSheet.create({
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
  routeKey: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  routeLine: { width: 24, height: 4, borderRadius: 2 },
  caption: { fontSize: 12, color: colors.textMuted },
  notice: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.md },
});
