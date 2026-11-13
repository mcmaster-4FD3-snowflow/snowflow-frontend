export type Coordinate = { latitude: number; longitude: number };

export type RouteLeg = {
  coordinates: Coordinate[];
  color: string;
  label: string;
  selected: boolean;
  opacity: number;
};

type RouteWaypoint = Coordinate & { sequence_order: number; color: string };

export type RouteLegOptions = {
  throughSequence?: number;
  onlySequence?: number;
  includeReturn?: boolean;
};

/** The API provides one overview path, so leg boundaries are approximated by snapping stops in order. */
export function getRouteLegs(
  coordinates: Coordinate[],
  stops: RouteWaypoint[],
  selectedSequence?: number,
  options: RouteLegOptions = {}
): RouteLeg[] {
  if (coordinates.length < 2) {
    return [];
  }
  const ordered = stops
    .filter((stop) => options.throughSequence === undefined || stop.sequence_order <= options.throughSequence)
    .sort((a, b) => a.sequence_order - b.sequence_order);
  const groups: RouteWaypoint[][] = [];
  for (const stop of ordered) {
    const previousGroup = groups.at(-1);
    const previous = previousGroup?.at(-1);
    if (
      previousGroup &&
      previous &&
      Math.abs(previous.latitude - stop.latitude) <= 1e-5 &&
      Math.abs(previous.longitude - stop.longitude) <= 1e-5
    ) {
      previousGroup.push(stop);
    } else {
      groups.push([stop]);
    }
  }
  const last = coordinates.length - 1;
  let cursor = 0;
  const legs: RouteLeg[] = [];

  function pointAt(position: number): Coordinate {
    const index = Math.min(Math.floor(position), last - 1);
    const fraction = position - index;
    const start = coordinates[index];
    const end = coordinates[index + 1];
    return {
      latitude: start.latitude + (end.latitude - start.latitude) * fraction,
      longitude: start.longitude + (end.longitude - start.longitude) * fraction,
    };
  }

  function addLeg(end: number, label: string, color: string, selected = false, include = true) {
    if (end <= cursor) {
      return;
    }
    const points = [pointAt(cursor)];
    for (let index = Math.floor(cursor) + 1; index < end; index++) {
      points.push(coordinates[index]);
    }
    points.push(pointAt(end));
    if (include) {
      legs.push({
        coordinates: points,
        label,
        color,
        selected,
        opacity: selectedSequence === undefined || selected ? 1 : 0.45,
      });
    }
    cursor = end;
  }

  groups.forEach((group, groupIndex) => {
    const stop = group[group.length - 1];
    let closest = cursor;
    let bestDistance = Infinity;
    const longitudeScale = Math.cos((stop.latitude * Math.PI) / 180);
    for (let index = Math.min(Math.floor(cursor), last - 1); index < last; index++) {
      const start = coordinates[index];
      const end = coordinates[index + 1];
      const dx = (end.longitude - start.longitude) * longitudeScale;
      const dy = end.latitude - start.latitude;
      const lengthSquared = dx * dx + dy * dy;
      const projection =
        lengthSquared === 0
          ? 0
          : ((stop.longitude - start.longitude) * longitudeScale * dx + (stop.latitude - start.latitude) * dy) /
          lengthSquared;
      const fraction = Math.max(Math.max(0, cursor - index), Math.min(1, projection));
      const x = (start.longitude + (end.longitude - start.longitude) * fraction - stop.longitude) * longitudeScale;
      const y = start.latitude + dy * fraction - stop.latitude;
      const distance = x * x + y * y;
      if (distance < bestDistance) {
        bestDistance = distance;
        closest = index + fraction;
      }
    }
    const previousGroup = groups[groupIndex - 1];
    const from = previousGroup
      ? previousGroup.length === 1
        ? `Stop ${previousGroup[0].sequence_order}`
        : `Stops ${previousGroup.map((item) => item.sequence_order).join(', ')}`
      : 'Depot';
    const destination =
      group.length === 1 ? `stop ${stop.sequence_order}` : `stops ${group.map((item) => item.sequence_order).join(', ')}`;
    const selectedStop = group.find((item) => item.sequence_order === selectedSequence);
    const color = selectedStop?.color ?? stop.color;
    const include = options.onlySequence === undefined || group.some((item) => item.sequence_order === options.onlySequence);
    addLeg(closest, `${from} to ${destination}`, color, !!selectedStop, include);
  });
  const finalGroup = groups.at(-1);
  const from = finalGroup
    ? finalGroup.length === 1
      ? `Stop ${finalGroup[0].sequence_order}`
      : `Stops ${finalGroup.map((item) => item.sequence_order).join(', ')}`
    : 'Route start';
  if (options.includeReturn !== false) {
    addLeg(last, `${from} to depot`, '#047857');
  }
  return legs;
}

export function overviewRouteLegs(coordinates: Coordinate[]): RouteLeg[] {
  if (coordinates.length < 2) {
    return [];
  }
  return [
    {
      coordinates,
      color: '#6246F5',
      label: 'Assigned route',
      selected: false,
      opacity: 1,
    },
  ];
}

/** Paint the selected leg last so overlapping return legs cannot hide it. */
export function getMapRouteLegs(
  coordinates: Coordinate[],
  stops: RouteWaypoint[],
  selectedSequence?: number,
  options?: RouteLegOptions
): RouteLeg[] {
  const legs = getRouteLegs(coordinates, stops, selectedSequence, options);
  return selectedSequence === undefined ? legs : legs.sort((a, b) => Number(a.selected) - Number(b.selected));
}

export function isValidCoordinate(point: Coordinate): boolean {
  return (
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180
  );
}

export function getNavigationUrl(destination: Coordinate, platform: string): string {
  if (!isValidCoordinate(destination)) {
    throw new Error('This job has an invalid location. Contact your dispatcher.');
  }
  const coordinates = `${destination.latitude},${destination.longitude}`;
  if (platform === 'ios') {
    return `https://maps.apple.com/?daddr=${coordinates}&dirflg=d`;
  }
  if (platform === 'android') {
    return `google.navigation:q=${coordinates}&mode=d`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${coordinates}&travelmode=driving`;
}

/** Decodes the precision-5 encoded polyline returned by Google Routes. */
export function decodeRoutePolyline(encoded: string): Coordinate[] {
  let index = 0;
  let latitude = 0;
  let longitude = 0;
  const points: Coordinate[] = [];

  function readDelta(): number {
    let result = 0;
    let shift = 0;
    while (index < encoded.length && shift <= 30) {
      const byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) {
        throw new Error('The assigned route contains invalid map geometry.');
      }
      result += (byte & 31) * 2 ** shift;
      if (byte < 32) {
        return result % 2 === 1 ? -(result + 1) / 2 : result / 2;
      }
      shift += 5;
    }
    throw new Error('The assigned route contains incomplete map geometry.');
  }

  while (index < encoded.length) {
    latitude += readDelta();
    longitude += readDelta();
    const point = { latitude: latitude / 1e5, longitude: longitude / 1e5 };
    if (!isValidCoordinate(point)) {
      throw new Error('The assigned route contains out-of-range map coordinates.');
    }
    points.push(point);
  }
  return points;
}

export function formatRouteDuration(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} hr${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`;
}
