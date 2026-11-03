import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { ApiError, apiGet } from '@/lib/api';

import { normalizeActiveRoute, type ActiveRoute, type ActiveRouteResponse } from './types';

export type ActiveRouteState =
  | { status: 'loading' }
  // `route` is null when the driver has no active route (backend 404).
  | { status: 'success'; route: ActiveRoute | null }
  | { status: 'error'; message: string };

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Your session expired. Sign in again.';
    }
    return "Couldn't load your route. Try again in a moment.";
  }
  // fetch rejects with a TypeError on network failures, including CORS rejections on web.
  return "Can't reach the SnowFlow server. Check your connection.";
}

export function useActiveRoute() {
  const [state, setState] = useState<ActiveRouteState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      const response = await apiGet<ActiveRouteResponse>('/driver/route');
      const route = normalizeActiveRoute(response);
      if (requestId === latestRequest.current) {
        setState({ status: 'success', route });
      }
    } catch (error) {
      if (requestId !== latestRequest.current) {
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setState({ status: 'success', route: null });
      } else {
        console.warn('GET /driver/route failed:', error);
        setState({ status: 'error', message: describeError(error) });
      }
    } finally {
      if (requestId === latestRequest.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  // Refetch whenever the tab regains focus so progress made elsewhere shows up.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const refresh = useCallback(() => {
    setIsRefreshing(true);
    return load();
  }, [load]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void load();
  }, [load]);

  return { state, isRefreshing, refresh, retry };
}
