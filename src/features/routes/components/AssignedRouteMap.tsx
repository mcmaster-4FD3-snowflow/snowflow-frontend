import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, type MapMarkerProps } from 'react-native-maps';

import { mapMarkerAnchor, mapMarkerImages, mapMarkerSize } from '../mapMarkers';
import { getMapRouteLegs, overviewRouteLegs } from '../routeMap';
import { getRouteWaypoints, getStopMarker } from '../types';
import type { AssignedRouteMapProps } from './AssignedRouteMap.types';

function MapImageMarker({ image, ...props }: Omit<MapMarkerProps, 'image' | 'children'> & { image: number }) {
  if (Platform.OS !== 'ios') {
    return <Marker {...props} image={image} anchor={mapMarkerAnchor} />;
  }

  // Apple's image prop uses the legacy bridge loader; a child Image supports the newer renderer.
  return (
    <Marker
      {...props}
      style={mapMarkerSize}
      centerOffset={{
        x: (0.5 - mapMarkerAnchor.x) * mapMarkerSize.width,
        y: (0.5 - mapMarkerAnchor.y) * mapMarkerSize.height,
      }}
    >
      <Image
        source={image}
        style={mapMarkerSize}
        resizeMode="contain"
        accessible={false}
        onError={({ nativeEvent }) => console.warn('Apple Maps marker image failed to load:', nativeEvent.error)}
      />
    </Marker>
  );
}

export default function AssignedRouteMap({
  coordinates,
  depot,
  stops,
  currentStopId,
  selectedStopId,
  routeThroughSequence,
}: AssignedRouteMapProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const selectedStop = stops.find((stop) => stop.stop_id === selectedStopId);

  const legs =
    stops.length === 0
      ? overviewRouteLegs(coordinates)
      : getMapRouteLegs(coordinates, getRouteWaypoints(stops, currentStopId, selectedStopId), undefined, {
          throughSequence: routeThroughSequence,
          onlySequence: selectedStop?.sequence_order,
          includeReturn: false,
        });

  const fitRoute = useCallback(() => {
    if (!ready) {
      return;
    }
    const points = [depot, ...stops, ...coordinates];
    if (points.length < 2) {
      map.current?.animateToRegion({ ...depot, latitudeDelta: 0.05, longitudeDelta: 0.05 }, 0);
      return;
    }
    map.current?.fitToCoordinates(points, {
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
        stops.length === 0
          ? 'Assigned route map'
          : selectedStop
            ? `Assigned route map highlighting the leg to job ${selectedStop.sequence_order}`
            : 'Assigned route map with depot and job locations'
      }
    >
      {legs.map(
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
      <MapImageMarker
        coordinate={depot}
        title="Route start / depot"
        description="Green snowplow marks the route start, not live GPS location."
        image={mapMarkerImages.depot}
      />
      {stops.map((stop) => {
        const selected = stop.stop_id === selectedStopId;
        const current = !selectedStop && stop.stop_id === currentStopId;
        const marker = getStopMarker(stop, current, selected);
        return (
          <MapImageMarker
            key={stop.stop_id}
            coordinate={stop}
            title={`${selected ? 'Selected job: ' : ''}#${stop.sequence_order} ${stop.address || stop.name}`}
            description={`${marker.label}: ${stop.name}`}
            image={mapMarkerImages[marker.kind]}
            zIndex={selected ? 2 : current ? 1 : 0}
          />
        );
      })}
    </MapView>
  );
}
