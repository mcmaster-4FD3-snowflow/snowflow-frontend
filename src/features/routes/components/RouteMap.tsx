import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

import { decodeRoutePolyline, formatRouteDuration, getRouteLegs, isValidCoordinate } from '../routeMap';
import { getCurrentStop, getRouteWaypoints, type ActiveRoute } from '../types';
import AssignedRouteMap from './AssignedRouteMap';
import { EmptyState } from './RouteScreenLayout';

export function RouteMap({ route, selectedStopId }: { route: ActiveRoute; selectedStopId?: string }) {
  const currentStopId = getCurrentStop(route.stops)?.stop_id ?? null;
  const selectedStop = route.stops.find((stop) => stop.stop_id === selectedStopId);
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
    getRouteWaypoints(route.stops, currentStopId),
    selectedStop?.sequence_order
  );
  const hasHighlightedLeg = legs.some((leg) => leg.selected);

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
          {hasHighlightedLeg
            ? `The assigned leg and pin for job #${selectedStop.sequence_order} are fully opaque; other legs and pins are faded. Colors match Overview. This is not a live route from your current location.`
            : 'A separate incoming leg could not be identified for this job in the supplied route geometry.'}
        </Text>
      ) : null}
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
