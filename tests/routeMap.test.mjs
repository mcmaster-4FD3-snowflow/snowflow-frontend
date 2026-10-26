import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  decodeRoutePolyline,
  formatRouteDuration,
  getRouteLegs,
  getMapRouteLegs,
  isValidCoordinate,
} from '../src/features/routes/routeMap.ts';
import {
  getCurrentStop,
  getJobMarker,
  getRouteWaypoints,
  jobMarkerKind,
  jobMarkerLabels,
} from '../src/features/routes/types.ts';

const stop = (sequence_order, status) => ({ stop_id: `stop-${sequence_order}`, sequence_order, status });

test('all marker images have correct 1x through 4x resolutions and scalable vector versions', () => {
  for (const name of ['job-current', 'job', 'job-finished', 'depot']) {
    for (let scale = 1; scale <= 4; scale++) {
      const suffix = scale === 1 ? '' : `@${scale}x`;
      const image = readFileSync(new URL(`../assets/images/markers/${name}${suffix}.png`, import.meta.url));
      assert.equal(image.subarray(1, 4).toString(), 'PNG');
      assert.equal(image.readUInt32BE(16), 40 * scale);
      assert.equal(image.readUInt32BE(20), 52 * scale);
    }
    const svg = readFileSync(new URL(`../assets/images/markers/${name}.svg`, import.meta.url), 'utf8');
    assert.match(svg, /viewBox="0 0 40 52"/);
    assert.match(svg, /<path/);
    if (name === 'job-current') {
      assert.match(svg, /#DC2626/);
    }
  }
});

test('maps every job status to its requested marker and accessible color label', () => {
  assert.equal(jobMarkerKind.EN_ROUTE, 'currentJob');
  assert.equal(jobMarkerKind.PENDING, 'job');
  assert.equal(jobMarkerKind.CLEARED, 'finishedJob');
  assert.equal(jobMarkerKind.SKIPPED, 'finishedJob');
  assert.match(jobMarkerLabels.EN_ROUTE, /red/);
  assert.match(jobMarkerLabels.PENDING, /purple/);
  assert.match(jobMarkerLabels.CLEARED, /gray/);
  assert.match(jobMarkerLabels.SKIPPED, /gray/);
});

test('pending jobs are not current and keep purple markers even with a stale current-job ID', () => {
  const current = getCurrentStop([stop(1, 'CLEARED'), stop(2, 'PENDING')]);
  assert.equal(current, null);
  assert.equal(getJobMarker('PENDING', true).kind, 'job');
  assert.match(getJobMarker('PENDING', true).label, /purple/);
  assert.equal(getJobMarker('PENDING', false).kind, 'job');
  assert.equal(getJobMarker('EN_ROUTE', false).kind, 'currentJob');
});

test('finished and skipped jobs stay gray even with a stale current-job ID', () => {
  assert.equal(getJobMarker('CLEARED', true).kind, 'finishedJob');
  assert.equal(getJobMarker('SKIPPED', true).kind, 'finishedJob');
});

test('selects the in-progress job before earlier pending jobs without mutating stops', () => {
  const stops = [stop(4, 'EN_ROUTE'), stop(1, 'PENDING'), stop(3, 'CLEARED')];
  assert.equal(getCurrentStop(stops)?.stop_id, 'stop-4');
  assert.deepEqual(
    stops.map((item) => item.sequence_order),
    [4, 1, 3]
  );
});

test('does not fall back to a pending stop when no job is EN_ROUTE', () => {
  assert.equal(getCurrentStop([stop(5, 'PENDING'), stop(1, 'SKIPPED'), stop(3, 'PENDING')]), null);
});

test('handles multiple in-progress stops deterministically', () => {
  assert.equal(getCurrentStop([stop(5, 'EN_ROUTE'), stop(2, 'EN_ROUTE')])?.stop_id, 'stop-2');
});

test('returns no current job for empty or fully completed routes', () => {
  assert.equal(getCurrentStop([]), null);
  assert.equal(getCurrentStop([stop(1, 'CLEARED'), stop(2, 'SKIPPED')]), null);
});

test('decodes the Google precision-5 reference polyline', () => {
  assert.deepEqual(decodeRoutePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [
    { latitude: 38.5, longitude: -120.2 },
    { latitude: 40.7, longitude: -120.95 },
    { latitude: 43.252, longitude: -126.453 },
  ]);
});

test('accepts empty geometry and zero coordinates', () => {
  assert.deepEqual(decodeRoutePolyline(''), []);
  assert.deepEqual(decodeRoutePolyline('??'), [{ latitude: 0, longitude: 0 }]);
  assert.equal(isValidCoordinate({ latitude: 0, longitude: 0 }), true);
});

test('rejects truncated, invalid, overlong, and out-of-range geometry', () => {
  for (const encoded of ['_', '?', '!', '~~~~~~~~~~~~?', '_p~iF~ps|U_ulLnnqC_mqNvxq`']) {
    assert.throws(() => decodeRoutePolyline(encoded), /map geometry/);
  }
  assert.throws(() => decodeRoutePolyline('_gsia@?'), /out-of-range/);
});

test('rejects non-finite and out-of-range location coordinates', () => {
  for (const point of [
    { latitude: NaN, longitude: 0 },
    { latitude: 0, longitude: Infinity },
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: -181 },
  ]) {
    assert.equal(isValidCoordinate(point), false);
  }
});

test('formats full-route duration in rounded-up minutes', () => {
  assert.equal(formatRouteDuration(0), '0 min');
  assert.equal(formatRouteDuration(1), '1 min');
  assert.equal(formatRouteDuration(3599), '1 hr');
  assert.equal(formatRouteDuration(3600), '1 hr');
  assert.equal(formatRouteDuration(4440), '1 hr 14 min');
});

test('splits route geometry between ordered stops with matching destination colors and a green depot return', () => {
  const point = (longitude) => ({ latitude: 43, longitude });
  const coordinates = [point(0), point(1), point(2), point(3), point(4)];
  const stops = [
    { ...point(3), sequence_order: 2, color: '#6246F5' },
    { ...point(1), sequence_order: 1, color: '#DC2626' },
  ];
  const legs = getRouteLegs(coordinates, stops);
  assert.deepEqual(
    legs.map((leg) => leg.label),
    ['Depot to stop 1', 'Stop 1 to stop 2', 'Stop 2 to depot']
  );
  assert.deepEqual(
    legs.map((leg) => leg.coordinates),
    [
      [point(0), point(1)],
      [point(1), point(2), point(3)],
      [point(3), point(4)],
    ]
  );
  assert.deepEqual(
    legs.map((leg) => leg.color),
    ['#DC2626', '#6246F5', '#047857']
  );
  assert.deepEqual(
    stops.map((stop) => stop.sequence_order),
    [2, 1]
  );
});

test('projects stops onto sparse path segments without creating gaps or changing the road path', () => {
  const legs = getRouteLegs(
    [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 4 },
    ],
    [
      { latitude: 0.1, longitude: 1, sequence_order: 1, color: '#DC2626' },
      { latitude: -0.1, longitude: 3, sequence_order: 2, color: '#6246F5' },
    ]
  );
  assert.equal(legs.length, 3);
  assert.deepEqual(legs[0].coordinates[1], { latitude: 0, longitude: 1 });
  assert.deepEqual(legs[1].coordinates[0], legs[0].coordinates[1]);
  assert.deepEqual(legs[2].coordinates[0], legs[1].coordinates.at(-1));
});

test('keeps boundaries monotonic with colocated stops and preserves the full path', () => {
  const points = [0, 1, 2, 3].map((longitude) => ({ latitude: 0, longitude }));
  const legs = getRouteLegs(points, [
    { ...points[2], sequence_order: 1, color: '#DC2626' },
    { ...points[1], sequence_order: 2, color: '#6246F5' },
    { ...points[2], sequence_order: 3, color: '#6246F5' },
  ]);
  assert.deepEqual(legs[0].coordinates[0], points[0]);
  assert.deepEqual(legs.at(-1).coordinates.at(-1), points.at(-1));
  assert.deepEqual(legs[0].coordinates.at(-1), legs[1].coordinates[0]);
});

test('handles empty, single-point, stop-free, and repeated-point route geometry', () => {
  assert.deepEqual(getRouteLegs([], []), []);
  assert.deepEqual(getRouteLegs([{ latitude: 0, longitude: 0 }], []), []);
  const points = [
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 1 },
  ];
  assert.deepEqual(getRouteLegs(points, [])[0].coordinates, points);
  assert.equal(getRouteLegs(points, [{ latitude: 0, longitude: 0, sequence_order: 1, color: '#DC2626' }]).length, 1);
});

test('route legs and job markers share backend status colors without promoting pending jobs', () => {
  const stops = ['CLEARED', 'SKIPPED', 'PENDING', 'PENDING', 'EN_ROUTE'].map((status, index) => ({
    ...stop(index + 1, status),
    latitude: 0,
    longitude: index + 1,
  }));
  const coordinates = Array.from({ length: 7 }, (_, longitude) => ({ latitude: 0, longitude }));
  for (const currentId of ['stop-3', 'stop-5']) {
    const waypoints = getRouteWaypoints(stops, currentId);
    const legs = getRouteLegs(coordinates, waypoints);
    assert.deepEqual(
      legs.slice(0, 5).map((leg) => leg.color),
      stops.map((item) => getJobMarker(item.status, item.stop_id === currentId).color)
    );
    assert.equal(legs[2].color, '#6246F5');
    assert.equal(legs[3].color, '#6246F5');
    assert.equal(legs[4].color, '#DC2626');
    assert.equal(legs[0].color, '#6B7280');
    assert.equal(legs[1].color, '#6B7280');
    assert.equal(legs[5].color, '#047857');
  }
  assert.equal('color' in stops[0], false);
});

test('highlights only the incoming selected job leg and preserves the full assigned path', () => {
  const points = [0, 1, 2, 3, 4].map((longitude) => ({ latitude: 0, longitude }));
  const stops = [
    { ...points[3], sequence_order: 7, color: '#DC2626' },
    { ...points[1], sequence_order: 2, color: '#6246F5' },
  ];
  const normal = getRouteLegs(points, stops);
  const selected = getRouteLegs(points, stops, 7);
  assert.deepEqual(selected.map((leg) => leg.coordinates), normal.map((leg) => leg.coordinates));
  assert.deepEqual(selected.map((leg) => leg.color), normal.map((leg) => leg.color));
  assert.deepEqual(selected.map((leg) => leg.opacity), [0.45, 1, 0.45]);
  assert.deepEqual(selected.map((leg) => leg.selected), [false, true, false]);
  assert.ok(normal.every((leg) => leg.opacity === 1 && !leg.selected));
  assert.equal(selected[1].label, 'Stop 2 to stop 7');
  assert.deepEqual(getRouteLegs(points, stops, 2).map((leg) => leg.color), ['#6246F5', '#DC2626', '#047857']);
  assert.deepEqual(getRouteLegs(points, stops, 2).map((leg) => leg.opacity), [1, 0.45, 0.45]);
  assert.deepEqual(stops.map((stop) => stop.color), ['#DC2626', '#6246F5']);
});

test('selected highlighting handles missing geometry and colocated stops without inventing a route', () => {
  const points = [0, 1, 2].map((longitude) => ({ latitude: 0, longitude }));
  const stops = [
    { ...points[1], sequence_order: 1, color: '#DC2626' },
    { ...points[1], sequence_order: 2, color: '#6246F5' },
  ];
  assert.deepEqual(getRouteLegs([], stops, 2), []);
  assert.deepEqual(getRouteLegs([points[0]], stops, 2), []);
  const legs = getRouteLegs(points, stops, 2);
  assert.ok(legs.every((leg) => leg.opacity === 0.45 && !leg.selected));
  assert.deepEqual(legs[0].coordinates[0], points[0]);
  assert.deepEqual(legs.at(-1).coordinates.at(-1), points.at(-1));
});

test('paints the selected leg above overlapping return geometry without changing overview order', () => {
  const points = [0, 1, 2, 1, 0].map((longitude) => ({ latitude: 0, longitude }));
  const stops = [{ ...points[2], sequence_order: 1, color: '#DC2626' }];
  assert.deepEqual(getMapRouteLegs(points, stops), getRouteLegs(points, stops));
  const selected = getMapRouteLegs(points, stops, 1);
  assert.deepEqual(selected.map((leg) => leg.color), ['#047857', '#DC2626']);
  assert.deepEqual(selected.map((leg) => leg.opacity), [0.45, 1]);
  assert.deepEqual(selected.at(-1).coordinates, points.slice(0, 3));
});

test('selection uses job identity rather than color when multiple pending legs share purple', () => {
  const points = [0, 1, 2, 3].map((longitude) => ({ latitude: 0, longitude }));
  const stops = [1, 2].map((sequence_order) => ({
    ...points[sequence_order], sequence_order, color: '#6246F5',
  }));
  const legs = getMapRouteLegs(points, stops, 1);
  assert.equal(legs.at(-1).label, 'Depot to stop 1');
  assert.equal(legs.at(-1).opacity, 1);
  assert.ok(legs.slice(0, -1).every((leg) => leg.opacity === 0.45 && !leg.selected));
  assert.equal(legs[0].color, '#6246F5');
});
