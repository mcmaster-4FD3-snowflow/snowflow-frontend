import { ApiError, apiGet } from '@/lib/api';
import { isDriverActive, type Driver } from '@/types/database';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export function driverCounts(drivers: Driver[]) {
  const active = drivers.filter(isDriverActive).length;
  return { active, inactive: drivers.length - active, total: drivers.length };

}

export type DriverFilter = 'all' | 'active' | 'inactive';

export type DriversState =
  { status: 'loading' } | { status: 'success'; drivers: Driver[] } | { status: 'error'; message: string };

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Session expired.';

    }
    return "Couldn't load drivers.";

  }
  return "Can't reach the server.";

}

export function useDrivers(filter: DriverFilter = 'all') {
  const [state, setState] = useState<DriversState>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;

    try {
      const path = filter === 'all' ? '/manager/drivers' : `/manager/drivers/${filter}`;
      const drivers = await apiGet<Driver[]>(path);

      if (requestId !== latestRequest.current) {
        return;

      }
      setState({ status: 'success', drivers });

    } catch (error) {
      if (requestId !== latestRequest.current) {
        return;

      }
      console.warn('GET /manager/drivers failed:', error);
      setState({ status: 'error', message: describeError(error) });
    }
  }, [filter]);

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
