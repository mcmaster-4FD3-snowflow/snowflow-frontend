// Mirrors app/schemas/route.py and app/schemas/route_stop.py in the backend.

export type StopStatus = 'PENDING' | 'EN_ROUTE' | 'IN_PROGRESS' | 'CLEARED' | 'SKIPPED';

export const mapMarkerColors = {
  currentJob: '#6246F5',
  selectedJob: '#6246F5',
  otherJob: '#374151',
  depot: '#047857',
} as const;

export function getStopMarker(stop: ActiveRouteStop, isCurrent: boolean, isSelected = false) {
  if (isSelected) {
    return { kind: 'selectedJob' as const, color: mapMarkerColors.selectedJob, label: 'Selected job: purple snowflake pin' };
  }
  if (isCurrent) {
    return { kind: 'currentJob' as const, color: mapMarkerColors.currentJob, label: 'Current job: purple snowflake pin' };
  }
  const state =
    stop.status === 'CLEARED' ? 'Finished job' : stop.status === 'SKIPPED' ? 'Skipped job' : 'Other job';
  return {
    kind: 'otherJob' as const,
    color: mapMarkerColors.otherJob,
    label: `${state}: dark gray snowflake pin`,
  };
}

export function getRouteWaypoints(
  stops: ActiveRouteStop[],
  currentStopId: string | null,
  selectedStopId?: string
) {
  return stops.map((stop) => ({
    ...stop,
    color: getStopMarker(stop, stop.stop_id === currentStopId, stop.stop_id === selectedStopId).color,
  }));
}

export type ActiveRouteStop = {
  stop_id: string;
  job_id: string;
  sequence_order: number;
  status: StopStatus;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: number;
  photo_url: string | null;
  /** ISO 8601 timestamp; null until the stop is cleared. */
  completed_at?: string | null;
};

export type ActiveRoute = {
  route_id: string;
  total_duration_sec: number;
  depot_latitude: number;
  depot_longitude: number;
  overview_polyline: string;
  stops: ActiveRouteStop[];
};

export type ActiveRouteResponse = Omit<ActiveRoute, 'stops'> & {
  stops: (ActiveRouteStop | (Omit<ActiveRouteStop, 'stop_id'> & { id: string }))[];
};

export function normalizeActiveRoute(response: ActiveRouteResponse): ActiveRoute {
  return {
    ...response,
    stops: response.stops.map((stop) => ({
      ...stop,
      stop_id: 'stop_id' in stop ? stop.stop_id : stop.id,
    })),
  };
}

export function isStopDone(status: StopStatus): boolean {
  return status === 'CLEARED' || status === 'SKIPPED';
}

export function getCurrentStop(stops: ActiveRouteStop[]): ActiveRouteStop | null {
  const active = stops.filter((stop) => stop.status === 'EN_ROUTE' || stop.status === 'IN_PROGRESS');
  active.sort((a, b) => a.sequence_order - b.sequence_order);
  return active[0] ?? null;
}
