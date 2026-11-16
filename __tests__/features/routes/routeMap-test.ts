import {
  decodeRoutePolyline,
  formatRouteDuration,
  getMapRouteLegs,
  getNavigationUrl,
  getRouteLegs,
  isValidCoordinate,
} from '@/features/routes/routeMap';
import { getRouteWaypoints, mapMarkerColors, type StopStatus } from '@/features/routes/types';
import { makeStop } from '@test-utils/factories';

const DEPOT_RETURN = '#047857';

const along = (...longitudes: number[]) => longitudes.map((longitude) => ({ latitude: 0, longitude }));

const stopsAlongRoute = (statuses: StopStatus[]) =>
  statuses.map((status, index) => makeStop({ sequence_order: index + 1, status, latitude: 0, longitude: index + 1 }));

const invalidPoints = [
  { latitude: NaN, longitude: 0 },
  { latitude: 0, longitude: Infinity },
  { latitude: 91, longitude: 0 },
  { latitude: 0, longitude: -181 },
];

describe('getNavigationUrl', () => {
  const destination = { latitude: 43.2557, longitude: -79.8711 };

  test('opens platform-appropriate driving directions to the selected destination', () => {
    expect(getNavigationUrl(destination, 'ios')).toBe('https://maps.apple.com/?daddr=43.2557,-79.8711&dirflg=d');
    expect(getNavigationUrl(destination, 'android')).toBe('google.navigation:q=43.2557,-79.8711&mode=d');
    expect(getNavigationUrl(destination, 'web')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=43.2557,-79.8711&travelmode=driving'
    );
  });

  test('does not invent an origin or reject valid zero coordinates', () => {
    const url = getNavigationUrl({ latitude: 0, longitude: 0 }, 'web');

    expect(url).toMatch(/destination=0,0/);
    expect(url).not.toMatch(/origin/);
  });

  test.each(invalidPoints)('rejects invalid destination %o instead of launching navigation', (point) => {
    expect(() => getNavigationUrl(point, 'android')).toThrow(/invalid location/);
  });
});

describe('decodeRoutePolyline', () => {
  test('decodes the Google precision-5 reference polyline', () => {
    expect(decodeRoutePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
      { latitude: 38.5, longitude: -120.2 },
      { latitude: 40.7, longitude: -120.95 },
      { latitude: 43.252, longitude: -126.453 },
    ]);
  });

  test('accepts empty geometry and zero coordinates', () => {
    expect(decodeRoutePolyline('')).toEqual([]);
    expect(decodeRoutePolyline('??')).toEqual([{ latitude: 0, longitude: 0 }]);
    expect(isValidCoordinate({ latitude: 0, longitude: 0 })).toBe(true);
  });

  test.each(['_', '?', '!', '~~~~~~~~~~~~?', '_p~iF~ps|U_ulLnnqC_mqNvxq`'])(
    'rejects truncated, invalid, or overlong geometry %p',
    (encoded) => {
      expect(() => decodeRoutePolyline(encoded)).toThrow(/map geometry/);
    }
  );

  test('rejects out-of-range geometry', () => {
    expect(() => decodeRoutePolyline('_gsia@?')).toThrow(/out-of-range/);
  });
});

describe('isValidCoordinate', () => {
  test.each(invalidPoints)('rejects non-finite or out-of-range coordinate %o', (point) => {
    expect(isValidCoordinate(point)).toBe(false);
  });
});

describe('formatRouteDuration', () => {
  test.each([
    [0, '0 min'],
    [1, '1 min'],
    [3599, '1 hr'],
    [3600, '1 hr'],
    [4440, '1 hr 14 min'],
  ])('formats %i seconds as %p (rounded up to whole minutes)', (seconds, label) => {
    expect(formatRouteDuration(seconds)).toBe(label);
  });
});

describe('getRouteLegs', () => {
  test('splits route geometry between ordered stops with matching destination colors and a green depot return', () => {
    const point = (longitude: number) => ({ latitude: 43, longitude });
    const coordinates = [point(0), point(1), point(2), point(3), point(4)];
    const stops = [
      { ...point(3), sequence_order: 2, color: '#6246F5' },
      { ...point(1), sequence_order: 1, color: '#DC2626' },
    ];

    const legs = getRouteLegs(coordinates, stops);

    expect(legs.map((leg) => leg.label)).toEqual(['Depot to stop 1', 'Stop 1 to stop 2', 'Stop 2 to depot']);
    expect(legs.map((leg) => leg.coordinates)).toEqual([
      [point(0), point(1)],
      [point(1), point(2), point(3)],
      [point(3), point(4)],
    ]);
    expect(legs.map((leg) => leg.color)).toEqual(['#DC2626', '#6246F5', DEPOT_RETURN]);
    expect(stops.map((item) => item.sequence_order)).toEqual([2, 1]);
  });

  test('clips route geometry through a target stop without drawing later stops or the return leg', () => {
    const coordinates = along(0, 1, 2, 3);
    const stops = [1, 2, 3].map((sequence_order) => ({
      ...coordinates[sequence_order],
      sequence_order,
      color: sequence_order === 2 ? '#6246F5' : '#374151',
    }));

    const legs = getRouteLegs(coordinates, stops, undefined, { throughSequence: 2, includeReturn: false });

    expect(legs.map((leg) => leg.label)).toEqual(['Depot to stop 1', 'Stop 1 to stop 2']);
    expect(legs.map((leg) => leg.color)).toEqual(['#374151', '#6246F5']);
  });

  test('job detail displays only the selected destination leg, not the current-job leg', () => {
    const coordinates = along(0, 1, 2, 3, 4);
    const stops = [1, 2, 3, 4].map((sequence_order) => ({
      ...coordinates[sequence_order],
      sequence_order,
      color: sequence_order === 2 || sequence_order === 3 ? '#6246F5' : '#374151',
    }));

    const legs = getRouteLegs(coordinates, stops, undefined, {
      throughSequence: 3,
      onlySequence: 3,
      includeReturn: false,
    });

    expect(legs.map((leg) => leg.label)).toEqual(['Stop 2 to stop 3']);
    expect(legs.map((leg) => leg.color)).toEqual(['#6246F5']);
  });

  test('projects stops onto sparse path segments without creating gaps or changing the road path', () => {
    const legs = getRouteLegs(along(0, 4), [
      { latitude: 0.1, longitude: 1, sequence_order: 1, color: '#DC2626' },
      { latitude: -0.1, longitude: 3, sequence_order: 2, color: '#6246F5' },
    ]);

    expect(legs).toHaveLength(3);
    expect(legs[0].coordinates[1]).toEqual({ latitude: 0, longitude: 1 });
    expect(legs[1].coordinates[0]).toEqual(legs[0].coordinates[1]);
    expect(legs[2].coordinates[0]).toEqual(legs[1].coordinates.at(-1));
  });

  test('keeps boundaries monotonic with colocated stops and preserves the full path', () => {
    const points = along(0, 1, 2, 3);

    const legs = getRouteLegs(points, [
      { ...points[2], sequence_order: 1, color: '#DC2626' },
      { ...points[1], sequence_order: 2, color: '#6246F5' },
      { ...points[2], sequence_order: 3, color: '#6246F5' },
    ]);

    expect(legs[0].coordinates[0]).toEqual(points[0]);
    expect(legs.at(-1)?.coordinates.at(-1)).toEqual(points.at(-1));
    expect(legs[0].coordinates.at(-1)).toEqual(legs[1].coordinates[0]);
  });

  test('keeps a destination leg when adjacent stops project to the same route position', () => {
    const points = along(0, 1, 2, 3, 4);

    const legs = getRouteLegs(points, [
      { ...points[1], sequence_order: 1, color: '#6B7280' },
      { ...points[1], sequence_order: 2, color: '#DC2626' },
      { ...points[3], sequence_order: 3, color: '#CC79A7' },
    ]);

    expect(legs.map((leg) => leg.label)).toEqual(['Depot to stops 1, 2', 'Stops 1, 2 to stop 3', 'Stop 3 to depot']);
    expect(legs[0].color).toBe('#DC2626');
  });

  test('handles empty, single-point, stop-free, and repeated-point route geometry', () => {
    const points = along(0, 0, 1);

    expect(getRouteLegs([], [])).toEqual([]);
    expect(getRouteLegs(along(0), [])).toEqual([]);
    expect(getRouteLegs(points, [])[0].coordinates).toEqual(points);
    expect(getRouteLegs(points, [{ latitude: 0, longitude: 0, sequence_order: 1, color: '#DC2626' }])).toHaveLength(1);
  });

  test('all route markers remain visible with stable marker colors across statuses', () => {
    const stops = stopsAlongRoute(['CLEARED', 'PENDING', 'PENDING', 'PENDING', 'IN_PROGRESS']);

    const waypoints = getRouteWaypoints(stops, 'stop-5');

    expect(waypoints).toHaveLength(stops.length);
    expect(waypoints.slice(0, 4).map((waypoint) => waypoint.color)).toEqual(Array(4).fill(mapMarkerColors.otherJob));
    expect(waypoints[4].color).toBe(mapMarkerColors.currentJob);
    expect(getRouteWaypoints(stops, 'stop-5', 'stop-2')[1].color).toBe(mapMarkerColors.selectedJob);
    const selectedLeg = getRouteLegs(along(0, 1, 2, 3, 4, 5, 6), getRouteWaypoints(stops, 'stop-5', 'stop-2'), 2).find(
      (leg) => leg.selected
    );
    expect(selectedLeg?.color).toBe(mapMarkerColors.selectedJob);
  });

  test.each(['stop-3', 'stop-5'])(
    'route legs share marker colors while current job %s uses app purple',
    (currentId) => {
      const stops = stopsAlongRoute(['CLEARED', 'SKIPPED', 'PENDING', 'PENDING', 'EN_ROUTE']);
      const waypoints = getRouteWaypoints(stops, currentId);

      const legs = getRouteLegs(along(0, 1, 2, 3, 4, 5, 6), waypoints);

      expect(legs.slice(0, 5).map((leg) => leg.color)).toEqual(waypoints.map((item) => item.color));
      expect(legs[0].color).toBe(mapMarkerColors.otherJob);
      expect(legs[1].color).toBe(mapMarkerColors.otherJob);
      expect(legs[2].color).toBe(currentId === 'stop-3' ? mapMarkerColors.currentJob : mapMarkerColors.otherJob);
      expect(legs[3].color).toBe(mapMarkerColors.otherJob);
      expect(legs[4].color).toBe(currentId === 'stop-5' ? mapMarkerColors.currentJob : mapMarkerColors.otherJob);
      expect(legs[5].color).toBe(DEPOT_RETURN);
      expect('color' in stops[0]).toBe(false);
    }
  );

  test('highlights only the incoming selected job leg and preserves the full assigned path', () => {
    const points = along(0, 1, 2, 3, 4);
    const stops = [
      { ...points[3], sequence_order: 7, color: '#6246F5' },
      { ...points[1], sequence_order: 2, color: '#6246F5' },
    ];

    const normal = getRouteLegs(points, stops);
    const selected = getRouteLegs(points, stops, 7);

    expect(selected.map((leg) => leg.coordinates)).toEqual(normal.map((leg) => leg.coordinates));
    expect(selected.map((leg) => leg.color)).toEqual(normal.map((leg) => leg.color));
    expect(selected.map((leg) => leg.opacity)).toEqual([0.45, 1, 0.45]);
    expect(selected.map((leg) => leg.selected)).toEqual([false, true, false]);
    expect(normal.every((leg) => leg.opacity === 1 && !leg.selected)).toBe(true);
    expect(selected[1].label).toBe('Stop 2 to stop 7');
    expect(getRouteLegs(points, stops, 2).map((leg) => leg.color)).toEqual(['#6246F5', '#6246F5', DEPOT_RETURN]);
    expect(getRouteLegs(points, stops, 2).map((leg) => leg.opacity)).toEqual([1, 0.45, 0.45]);
    expect(stops.map((item) => item.color)).toEqual(['#6246F5', '#6246F5']);
  });

  test('selected highlighting handles missing geometry and co-located stops', () => {
    const points = along(0, 1, 2);
    const stops = [
      { ...points[1], sequence_order: 1, color: '#6246F5' },
      { ...points[1], sequence_order: 2, color: '#6246F5' },
    ];

    expect(getRouteLegs([], stops, 2)).toEqual([]);
    expect(getRouteLegs([points[0]], stops, 2)).toEqual([]);

    const legs = getRouteLegs(points, stops, 2);

    expect(legs).toHaveLength(2);
    expect(legs[0]).toMatchObject({ label: 'Depot to stops 1, 2', selected: true, opacity: 1 });
    expect(legs[1]).toMatchObject({ selected: false, opacity: 0.45 });
    expect(legs[0].coordinates[0]).toEqual(points[0]);
    expect(legs[1].coordinates.at(-1)).toEqual(points.at(-1));
  });
});

describe('getMapRouteLegs', () => {
  test('paints the selected leg above overlapping return geometry without changing overview order', () => {
    const points = along(0, 1, 2, 1, 0);
    const stops = [{ ...points[2], sequence_order: 1, color: '#DC2626' }];

    expect(getMapRouteLegs(points, stops)).toEqual(getRouteLegs(points, stops));

    const selected = getMapRouteLegs(points, stops, 1);

    expect(selected.map((leg) => leg.color)).toEqual([DEPOT_RETURN, '#DC2626']);
    expect(selected.map((leg) => leg.opacity)).toEqual([0.45, 1]);
    expect(selected.at(-1)?.coordinates).toEqual(points.slice(0, 3));
  });

  test('selection uses job identity when multiple jobs share dark gray', () => {
    const points = along(0, 1, 2, 3);
    const stops = [
      { ...points[1], sequence_order: 1, color: mapMarkerColors.otherJob },
      { ...points[2], sequence_order: 9, color: mapMarkerColors.otherJob },
    ];

    const legs = getMapRouteLegs(points, stops, 1);

    expect(legs.at(-1)).toMatchObject({ label: 'Depot to stop 1', opacity: 1 });
    expect(legs.slice(0, -1).every((leg) => leg.opacity === 0.45 && !leg.selected)).toBe(true);
    expect(legs[0].color).toBe(mapMarkerColors.otherJob);
  });
});
