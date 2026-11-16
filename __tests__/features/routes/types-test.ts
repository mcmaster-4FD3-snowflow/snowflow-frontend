import {
  getCurrentStop,
  getRouteWaypoints,
  getStopMarker,
  isStopDone,
  mapMarkerColors,
  normalizeActiveRoute,
  type ActiveRouteResponse,
  type ActiveRouteStop,
  type StopStatus,
} from '@/features/routes/types';
import { makeRoute, makeStop } from '@test-utils/factories';

const stop = (sequence_order: number, status: StopStatus) => makeStop({ sequence_order, status });

function azureStop(id: string, overrides: Partial<ActiveRouteStop>) {
  const { stop_id: _replacedById, ...rest } = makeStop(overrides);
  return { ...rest, id };
}

describe('normalizeActiveRoute', () => {
  test('normalizes Azure stop IDs for navigation, selection, and stop actions without replacing job IDs', () => {
    const response: ActiveRouteResponse = {
      ...makeRoute(),
      stops: [
        azureStop('azure-stop-1', { job_id: 'job-1', sequence_order: 1, status: 'CLEARED' }),
        azureStop('azure-stop-2', { job_id: 'job-2', sequence_order: 2, status: 'IN_PROGRESS' }),
        azureStop('azure-stop-3', { job_id: 'job-3', sequence_order: 3, status: 'PENDING' }),
      ],
    };

    const route = normalizeActiveRoute(response);

    expect(route.route_id).toBe(response.route_id);
    expect(route.stops.map((item) => item.stop_id)).toEqual(['azure-stop-1', 'azure-stop-2', 'azure-stop-3']);
    expect(route.stops.map((item) => item.job_id)).toEqual(['job-1', 'job-2', 'job-3']);
    expect(getCurrentStop(route.stops)?.stop_id).toBe('azure-stop-2');
    expect(route.stops.find((item) => item.stop_id === 'azure-stop-3')?.job_id).toBe('job-3');
    expect(getRouteWaypoints(route.stops, 'azure-stop-2').map((item) => item.color)).toEqual([
      mapMarkerColors.otherJob,
      mapMarkerColors.currentJob,
      mapMarkerColors.otherJob,
    ]);
    expect('stop_id' in response.stops[0]).toBe(false);
  });

  test('preserves stop_id responses from the reference backend', () => {
    const response = makeRoute({ stops: [stop(1, 'PENDING')] });

    expect(normalizeActiveRoute(response)).toEqual(response);
  });
});

describe('getStopMarker', () => {
  test('current and selected jobs are purple while all other jobs are dark gray', () => {
    expect(mapMarkerColors.currentJob).toBe('#6246F5');
    expect(mapMarkerColors.selectedJob).toBe('#6246F5');
    expect(mapMarkerColors.otherJob).toBe('#374151');
    expect(getStopMarker(stop(2, 'PENDING'), false).kind).toBe('otherJob');
    expect(getStopMarker(stop(2, 'PENDING'), false).color).toBe(mapMarkerColors.otherJob);
    expect(getStopMarker(stop(2, 'PENDING'), false, true).color).toBe(mapMarkerColors.selectedJob);
    expect(getStopMarker(stop(2, 'IN_PROGRESS'), true).color).toBe(mapMarkerColors.currentJob);
    expect(getStopMarker(stop(2, 'IN_PROGRESS'), false).color).toBe(mapMarkerColors.otherJob);
    expect(getStopMarker(stop(2, 'CLEARED'), false).color).toBe(mapMarkerColors.otherJob);
    expect(getStopMarker(stop(2, 'SKIPPED'), false).color).toBe(mapMarkerColors.otherJob);
  });

  test('pending jobs do not become current without an active stop', () => {
    expect(getCurrentStop([stop(1, 'CLEARED'), stop(2, 'PENDING')])).toBeNull();
    expect(getStopMarker(stop(2, 'PENDING'), false).kind).toBe('otherJob');
  });

  test('finished and skipped jobs use the dark-gray other-job marker', () => {
    expect(getStopMarker(stop(2, 'CLEARED'), false).kind).toBe('otherJob');
    expect(getStopMarker(stop(2, 'SKIPPED'), false).kind).toBe('otherJob');
  });
});

describe('getCurrentStop', () => {
  test('selects the in-progress job before earlier pending jobs without mutating stops', () => {
    const stops = [stop(4, 'EN_ROUTE'), stop(1, 'PENDING'), stop(3, 'CLEARED')];

    expect(getCurrentStop(stops)?.stop_id).toBe('stop-4');
    expect(stops.map((item) => item.sequence_order)).toEqual([4, 1, 3]);
  });

  test('recognizes the backend IN_PROGRESS status as the current stop', () => {
    const stops = [stop(1, 'PENDING'), stop(2, 'IN_PROGRESS')];

    expect(getCurrentStop(stops)?.stop_id).toBe('stop-2');
    expect(getStopMarker(stops[1], true).kind).toBe('currentJob');
  });

  test('does not fall back to a pending stop when no job is EN_ROUTE', () => {
    expect(getCurrentStop([stop(5, 'PENDING'), stop(1, 'SKIPPED'), stop(3, 'PENDING')])).toBeNull();
  });

  test('handles multiple in-progress stops deterministically', () => {
    expect(getCurrentStop([stop(5, 'EN_ROUTE'), stop(2, 'EN_ROUTE')])?.stop_id).toBe('stop-2');
  });

  test('returns no current job for empty or fully completed routes', () => {
    expect(getCurrentStop([])).toBeNull();
    expect(getCurrentStop([stop(1, 'CLEARED'), stop(2, 'SKIPPED')])).toBeNull();
  });
});

describe('isStopDone', () => {
  test.each<[StopStatus, boolean]>([
    ['PENDING', false],
    ['EN_ROUTE', false],
    ['IN_PROGRESS', false],
    ['CLEARED', true],
    ['SKIPPED', true],
  ])('%s -> %s', (status, done) => {
    expect(isStopDone(status)).toBe(done);
  });
});
