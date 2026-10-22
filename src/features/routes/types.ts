// Mirrors app/schemas/route.py and app/schemas/route_stop.py in the backend.

export type StopStatus = 'PENDING' | 'EN_ROUTE' | 'CLEARED' | 'SKIPPED';

export const jobMarkerKind = {
  PENDING: 'job',
  EN_ROUTE: 'currentJob',
  CLEARED: 'finishedJob',
  SKIPPED: 'finishedJob',
} as const satisfies Record<StopStatus, string>;

export const jobMarkerLabels: Record<StopStatus, string> = {
  PENDING: 'Pending job: purple snowflake pin',
  EN_ROUTE: 'Active job: red snowflake pin',
  CLEARED: 'Finished job: gray snowflake pin',
  SKIPPED: 'Skipped job: gray snowflake pin',
};

export const mapMarkerColors = {
  currentJob: '#DC2626',
  job: '#6246F5',
  finishedJob: '#6B7280',
  depot: '#047857',
} as const;

export function getJobMarker(status: StopStatus, isCurrent: boolean) {
  const kind = jobMarkerKind[status];
  if (isCurrent && status === 'EN_ROUTE') {
    return { kind, color: mapMarkerColors[kind], label: 'Current / active job: red snowflake pin' };
  }
  return { kind, color: mapMarkerColors[kind], label: jobMarkerLabels[status] };
}

export function getRouteWaypoints(stops: ActiveRouteStop[], currentStopId: string | null) {
  return stops.map((stop) => ({
    ...stop,
    color: getJobMarker(stop.status, stop.stop_id === currentStopId).color,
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
  completed_at: string | null;
};

export type ActiveRoute = {
  route_id: string;
  total_duration_sec: number;
  depot_latitude: number;
  depot_longitude: number;
  overview_polyline: string;
  stops: ActiveRouteStop[];
};

export function isStopDone(status: StopStatus): boolean {
  return status === 'CLEARED' || status === 'SKIPPED';
}

export function getCurrentStop(stops: ActiveRouteStop[]): ActiveRouteStop | null {
  const active = stops.filter((stop) => stop.status === 'EN_ROUTE');
  active.sort((a, b) => a.sequence_order - b.sequence_order);
  return active[0] ?? null;
}
