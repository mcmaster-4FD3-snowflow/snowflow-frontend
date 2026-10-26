import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { mapMarkerAnchor, mapMarkerImages } from '../mapMarkers';
import { getMapRouteLegs } from '../routeMap';
import { getJobMarker, getRouteWaypoints } from '../types';
import type { AssignedRouteMapProps } from './AssignedRouteMap.types';

export default function AssignedRouteMap({
  coordinates,
  depot,
  stops,
  currentStopId,
  selectedStopId,
}: AssignedRouteMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const selectedStop = stops.find((stop) => stop.stop_id === selectedStopId);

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
      accessibilityLabel={
        selectedStop
          ? `Assigned route map highlighting the leg to job ${selectedStop.sequence_order}`
          : 'Assigned route map with depot and job locations'
      }
    >
      {getMapRouteLegs(coordinates, getRouteWaypoints(stops, currentStopId), selectedStop?.sequence_order).map(
        (leg, index) => (
          <Polyline
            key={index}
            coordinates={leg.coordinates}
            strokeColor={leg.opacity === 1 ? leg.color : `${leg.color}73`}
            strokeWidth={leg.selected ? 8 : 6}
            zIndex={leg.selected ? 1 : 0}
          />
        )
      )}
      <Marker
        coordinate={depot}
        title="Route start / depot"
        description="Green snowplow marks the route start, not live GPS location."
        image={mapMarkerImages.depot}
        anchor={mapMarkerAnchor}
        opacity={selectedStop ? 0.45 : 1}
      />
      {stops.map((stop) => (
        <Marker
          key={stop.stop_id}
          coordinate={stop}
          title={`${stop.stop_id === selectedStopId ? 'Selected job: ' : ''}#${stop.sequence_order} ${stop.address || stop.name}`}
          description={`${getJobMarker(stop.status, stop.stop_id === currentStopId).label}: ${stop.name}`}
          image={mapMarkerImages[getJobMarker(stop.status, stop.stop_id === currentStopId).kind]}
          anchor={mapMarkerAnchor}
          opacity={selectedStop && stop.stop_id !== selectedStopId ? 0.45 : 1}
          zIndex={stop.stop_id === selectedStopId ? 2 : stop.stop_id === currentStopId ? 1 : 0}
        />
      ))}
    </MapView>
  );
}
