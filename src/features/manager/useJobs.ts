import { ApiError, apiGet } from '@/lib/api';
import type { AssignedJob, Job, JobStatus, JobWithLocation } from '@/types/database';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export type JobListFilter = 'assigned' | 'unassigned' | 'completed';

export function jobListFilter(status: JobStatus): JobListFilter | null {
  if (status === 'DISPATCHED') {
    return 'assigned';

  }
  if (status === 'PENDING') {
    return 'unassigned';

  }
  if (status === 'COMPLETED') {
    return 'completed';

  }
  return null;

}

export function jobCounts(jobs: Job[]) {
  let assigned = 0;
  let unassigned = 0;
  let completed = 0;
  for (const job of jobs) {
    const filter = jobListFilter(job.status);
    if (filter === 'assigned') {
      assigned += 1;

    } else if (filter === 'unassigned') {
      unassigned += 1;

    } else if (filter === 'completed') {
      completed += 1;

    }
  }
  return { assigned, unassigned, completed, total: jobs.length };

}

export type JobsState =
  { status: 'loading' } | { status: 'success'; jobs: JobWithLocation[] } | { status: 'error'; message: string };

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Session expired.';

    }
    return "Couldn't load jobs.";

  }
  return "Can't reach the server.";

}

export function useJobs() {
  const [state, setState] = useState<JobsState>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;

    try {
      const [assigned, unassigned, completed] = await Promise.all([
        apiGet<AssignedJob[]>('/manager/jobs/assigned'),
        apiGet<JobWithLocation[]>('/manager/jobs/unassigned'),
        apiGet<JobWithLocation[]>('/manager/jobs/completed'),
      ]);
      const jobs = [...assigned, ...unassigned, ...completed];

      if (requestId !== latestRequest.current) {
        return;

      }
      setState({ status: 'success', jobs });
    } catch (error) {
      if (requestId !== latestRequest.current) {
        return;

      }
      console.warn('GET /manager/jobs status lists failed:', error);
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
