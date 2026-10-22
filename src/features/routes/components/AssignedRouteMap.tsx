import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { mapMarkerAnchor, mapMarkerImages } from '../mapMarkers';
import { getRouteLegs } from '../routeMap';
import { getJobMarker, getRouteWaypoints } from '../types';
import type { AssignedRouteMapProps } from './AssignedRouteMap.types';

export default function AssignedRouteMap({ coordinates, depot, stops, currentStopId }: AssignedRouteMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);

  const fitRoute = useCallback(() => {
    if (!ready) {
      return;
    }
    map.current?.fitToCoordinates([depot, ...stops, ...coordinates], {
      edgePadding: { top: 56, right: 40, bottom: 56, left: 40 },
      animated: false,
    });
  }, [coordinates, depot, stops, ready]);

  useEffect(fitRoute, [fitRoute]);

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={{
        ...depot,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      }}
      onMapReady={() => setReady(true)}
      onLayout={fitRoute}
      showsUserLocation={false}
      showsCompass
      accessibilityLabel="Assigned route map with depot and job locations"
    >
      {getRouteLegs(coordinates, getRouteWaypoints(stops, currentStopId)).map((leg, index) => (
        <Polyline key={index} coordinates={leg.coordinates} strokeColor={leg.color} strokeWidth={6} />
      ))}
      <Marker
        coordinate={depot}
        title="Route start / depot"
        description="Green snowplow marks the route start, not live GPS location."
        image={mapMarkerImages.depot}
        anchor={mapMarkerAnchor}
      />
      {stops.map((stop) => (
        <Marker
          key={stop.stop_id}
          coordinate={stop}
          title={`#${stop.sequence_order} ${stop.address || stop.name}`}
          description={`${getJobMarker(stop.status, stop.stop_id === currentStopId).label}: ${stop.name}`}
          image={mapMarkerImages[getJobMarker(stop.status, stop.stop_id === currentStopId).kind]}
          anchor={mapMarkerAnchor}
          zIndex={stop.stop_id === currentStopId ? 1 : 0}
        />
      ))}
    </MapView>
  );
}
