import { ApiError, apiGet } from '@/lib/api';
import type { Driver } from '@/types/database';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export type ManagerRouteStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export type ManagerRoute = {
  id: string;
  driver_id: string;
  status: ManagerRouteStatus;
  total_duration_sec: number;
  start_latitude: number;
  start_longitude: number;
  overview_polyline: string | null;
  dispatched_at: string;
  completed_at: string | null;
};

export type ActiveDriverRoute = {
  route: ManagerRoute;
  driver: Driver;
};

export type ManagerRoutesState =
  | { status: 'loading' }
  | { status: 'success'; routes: ManagerRoute[] }
  | { status: 'error'; message: string };

function driverSortName(driver: Driver): string {
  return `${driver.first_name ?? ''} ${driver.last_name ?? ''}`.trim();
}

/** One card per driver who currently has an ACTIVE route. */
export function activeDriverRoutes(routes: ManagerRoute[], drivers: Driver[]): ActiveDriverRoute[] {
  const driversById = new Map(drivers.map((driver) => [driver.id, driver]));
  const seen = new Set<string>();
  const entries: ActiveDriverRoute[] = [];

  for (const route of routes) {
    if (route.status !== 'ACTIVE' || seen.has(route.driver_id)) {
      continue;
    }
    const driver = driversById.get(route.driver_id);
    if (!driver) {
      continue;
    }
    seen.add(route.driver_id);
    entries.push({ route, driver });
  }

  return entries.sort((a, b) => driverSortName(a.driver).localeCompare(driverSortName(b.driver)));
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Session expired.';
    }
    return "Couldn't load routes.";
  }
  return "Can't reach the server.";
}

export function useManagerRoutes() {
  const [state, setState] = useState<ManagerRoutesState>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;

    try {
      const routes = await apiGet<ManagerRoute[]>('/manager/routes');

      if (requestId !== latestRequest.current) {
        return;
      }
      setState({ status: 'success', routes });
    } catch (error) {
      if (requestId !== latestRequest.current) {
        return;
      }
      console.warn('GET /manager/routes failed:', error);
      setState({ status: 'error', message: describeError(error) });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void load();
  }, [load]);

  return { state, retry };
}
