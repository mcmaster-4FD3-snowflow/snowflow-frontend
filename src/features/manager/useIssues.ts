import { driverListName } from '@/features/manager/DriversListScreen';
import { ApiError, apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Driver, Issue, JobWithLocation } from '@/types/database';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export type LiveIssueCard = {
  id: string;
  driverName: string;
  locationName: string;
  createdAt: string;
  status: string;
  reason: string;
  additionalDetails: string | null;
};

export type IssuesState =
  { status: 'loading' } | { status: 'success'; issues: Issue[] } | { status: 'error'; message: string };

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return formatDateTime(date);
}

function locationName(job: JobWithLocation | undefined): string {
  if (!job) {
    return 'Unknown location';
  }
  return job.location.name || job.location.address || 'Unknown location';
}

export function presentIssues(issues: Issue[], drivers: Driver[], jobs: JobWithLocation[]): LiveIssueCard[] {
  const driversById = new Map(drivers.map((driver) => [driver.id, driver]));
  const jobsById = new Map(jobs.map((job) => [job.id, job]));

  return [...issues]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((issue) => {
      const driver = driversById.get(issue.creator_id);
      const details = issue.additional_details?.trim() ?? '';

      return {
        id: issue.id,
        driverName: driver ? driverListName(driver) : 'Unknown driver',
        locationName: locationName(jobsById.get(issue.job_id)),
        createdAt: formatCreatedAt(issue.created_at),
        status: issue.status,
        reason: issue.reason,
        additionalDetails: details.length > 0 ? details : null,
      };
    });
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Session expired.';
    }
    return "Couldn't load issues.";
  }
  return "Can't reach the server.";
}

export function useIssues() {
  const [state, setState] = useState<IssuesState>({ status: 'loading' });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;

    try {
      const issues = await apiGet<Issue[]>('/manager/issues');

      if (requestId !== latestRequest.current) {
        return;
      }
      setState({ status: 'success', issues });
    } catch (error) {
      if (requestId !== latestRequest.current) {
        return;
      }
      console.warn('GET /manager/issues failed:', error);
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
