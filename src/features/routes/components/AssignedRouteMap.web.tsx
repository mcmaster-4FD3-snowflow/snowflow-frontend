import { Asset } from 'expo-asset';
import type * as Leaflet from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { getMapRouteLegs, overviewRouteLegs, type Coordinate } from '../routeMap';
import { mapMarkerAnchor, mapMarkerVectorImages, mapMarkerSize } from '../mapMarkers';
import { getRouteWaypoints, getStopMarker } from '../types';
import type { AssignedRouteMapProps } from './AssignedRouteMap.types';

const leafletStylesheetUrl = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
let leafletStylesheetPromise: Promise<void> | undefined;

function loadLeafletStylesheet() {
  if (leafletStylesheetPromise) {
    return leafletStylesheetPromise;
  }

  leafletStylesheetPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLLinkElement>(`link[href="${leafletStylesheetUrl}"]`);
    if (existing?.sheet) {
      resolve();
      return;
    }

    const link = existing ?? document.createElement('link');
    link.rel = 'stylesheet';
    link.href = leafletStylesheetUrl;
    link.onload = () => resolve();
    link.onerror = () => {
      leafletStylesheetPromise = undefined;
      reject(new Error('Leaflet stylesheet failed to load.'));
    };
    if (!existing) {
      document.head.appendChild(link);
    }
  });

  return leafletStylesheetPromise;
}

const latLng = (point: Coordinate): Leaflet.LatLngTuple => [point.latitude, point.longitude];

export default function AssignedRouteMap({
  coordinates,
  depot,
  stops,
  currentStopId,
  selectedStopId,
  routeThroughSequence,
}: AssignedRouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const selectedStop = stops.find((stop) => stop.stop_id === selectedStopId);

  useEffect(() => {
    let disposed = false;
    let map: Leaflet.Map | undefined;
    let resize: ResizeObserver | undefined;
    // Leaflet requires a DOM, so it must not be imported during Expo's static rendering.
    void loadLeafletStylesheet()
      .then(() => import('leaflet'))
      .then((L) => {
        if (disposed || !container.current) {
          return;
        }
        setError(false);
        map = L.map(container.current, { scrollWheelZoom: false });
        const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        });
        tiles.on('tileerror', () => {
          if (!disposed) {
            setError(true);
          }
        });
        tiles.addTo(map);
        const legs =
          stops.length === 0
            ? overviewRouteLegs(coordinates)
            : getMapRouteLegs(coordinates, getRouteWaypoints(stops, currentStopId, selectedStopId), undefined, {
                throughSequence: routeThroughSequence,
                onlySequence: selectedStop?.sequence_order,
                includeReturn: false,
              });
        for (const leg of legs) {
          const label = document.createElement('span');
          label.textContent = leg.label;
          L.polyline(leg.coordinates.map(latLng), {
            color: leg.color,
            weight: leg.selected ? 8 : 6,
            opacity: leg.opacity,
          })
            .bindTooltip(label)
            .addTo(map);
        }
        const depotLabel = document.createElement('span');
        depotLabel.textContent = 'Route start / depot (not live GPS location)';
        const markerIcon = (image: number) =>
          L.icon({
            iconUrl: Asset.fromModule(image).uri,
            iconSize: [mapMarkerSize.width, mapMarkerSize.height],
            iconAnchor: [mapMarkerSize.width * mapMarkerAnchor.x, mapMarkerSize.height * mapMarkerAnchor.y],
            tooltipAnchor: [0, -mapMarkerSize.height + 8],
          });
        L.marker(latLng(depot), {
          icon: markerIcon(mapMarkerVectorImages.depot),
          title: 'Route start / depot (not live GPS location)',
          alt: 'Green snowplow pin: route start / depot, not live GPS location',
        })
          .bindTooltip(depotLabel)
          .addTo(map);
        for (const stop of stops) {
          const current = !selectedStop && stop.stop_id === currentStopId;
          const selected = stop.stop_id === selectedStopId;
          const marker = getStopMarker(stop, current, selected);
          const label = document.createElement('span');
          label.textContent = `${selected ? 'Selected job: ' : current ? 'Current job: ' : ''}#${stop.sequence_order} ${stop.address || stop.name}`;
          L.marker(latLng(stop), {
            icon: markerIcon(mapMarkerVectorImages[marker.kind]),
            title: label.textContent,
            alt: `${marker.label}, stop ${stop.sequence_order}`,
            zIndexOffset: selected ? 2000 : current ? 1000 : 0,
          })
            .bindTooltip(label)
            .addTo(map);
        }
        const bounds = L.latLngBounds([depot, ...stops, ...coordinates].map(latLng));
        const fit = () => {
          map?.invalidateSize();
          map?.fitBounds(bounds, { padding: [36, 48], maxZoom: 15, animate: false });
        };
        fit();
        resize = new ResizeObserver(fit);
        resize.observe(container.current);
      })
      .catch((cause: unknown) => {
        console.warn('Assigned route map failed to load:', cause);
        if (!disposed) {
          setError(true);
        }
      });

    return () => {
      disposed = true;
      resize?.disconnect();
      map?.remove();
    };
  }, [coordinates, depot, stops, currentStopId, selectedStopId, routeThroughSequence, selectedStop]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <div
        ref={container}
        role="region"
        aria-label={
          stops.length === 0
            ? 'Assigned route map'
            : selectedStop
              ? `Assigned route map highlighting the leg to job ${selectedStop.sequence_order}`
              : 'Assigned route map with depot and job locations'
        }
        style={{ width: '100%', height: '100%', zIndex: 0 }}
      />
      {error ? (
        <View style={styles.error} accessibilityRole="alert">
          <Text style={styles.errorText}>Map tiles could not load. Check your connection and refresh.</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    position: 'absolute',
    top: spacing.md,
    left: 52,
    right: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.dangerSurface,
    borderRadius: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
});
