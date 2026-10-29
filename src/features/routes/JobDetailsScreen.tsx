import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/ui/Banner';
import { colors, radii, sizes, spacing } from '@/theme';
import { ApiError, apiGet, apiPatch } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Job, JobWithLocation } from '@/types/database';

import { JobScreenLayout } from './components/JobScreenLayout';
import { ReportIssueButton } from './components/ReportIssueButton';
import { RouteMap } from './components/RouteMap';
import { EmptyState, RouteScreenLayout } from './components/RouteScreenLayout';
import { getNavigationUrl } from './routeMap';
import { isStopDone, type ActiveRouteStop } from './types';
import type { ActiveRouteState } from './useActiveRoute';

export default function JobDetailsScreen() {
  const { stopId, history } = useLocalSearchParams<{ stopId: string; history?: string }>();
  return history === 'true' ? <CompletedJobDetails jobId={stopId} /> : <ActiveJobDetailsScreen />;
}

function ActiveJobDetailsScreen() {
  const [error, setError] = useState<string | null>(null);
  const [openingMaps, setOpeningMaps] = useState(false);
  const [startingStop, setStartingStop] = useState(false);

  async function startStop(stop: ActiveRouteStop, refresh: () => Promise<void>) {
    setError(null);
    setStartingStop(true);
    try {
      await apiPatch(`/driver/stops/${stop.stop_id}/start`);
      await refresh();
    } catch (cause) {
      console.warn('PATCH /driver/stops/{stop_id}/start failed:', cause);
      setError(cause instanceof ApiError ? cause.message : "Couldn't start this job. Check your connection and try again.");
    } finally {
      setStartingStop(false);
    }
  }

  async function startNavigation(stop: ActiveRouteStop) {
    setError(null);
    setOpeningMaps(true);
    try {
      await Linking.openURL(getNavigationUrl(stop, Platform.OS));
    } catch (cause) {
      console.warn('Could not start job navigation:', cause);
      setError("Couldn't open your map app. Check that a maps app is installed and try again.");
    } finally {
      setOpeningMaps(false);
    }
  }

  return (
    <JobScreenLayout>
      {(route, stop, refresh) => {
        const nextStop = route.stops
          .filter((item) => !isStopDone(item.status))
          .sort((a, b) => a.sequence_order - b.sequence_order)[0];
        const canStart = nextStop?.stop_id === stop.stop_id && stop.status !== 'IN_PROGRESS';

        return (
          <View style={styles.card}>
            {canStart ? (
              <Pressable
                onPress={() => void startStop(stop, refresh)}
                disabled={startingStop}
                accessibilityRole="button"
                accessibilityState={{ disabled: startingStop, busy: startingStop }}
                style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.actionLabel}>{startingStop ? 'Starting job...' : 'Start job'}</Text>
                <MaterialCommunityIcons name="play-circle-outline" size={30} color={colors.primary} />
              </Pressable>
            ) : null}
            <Text style={styles.name} accessibilityRole="header">
              {stop.name || stop.address}
            </Text>
            <View style={styles.divider} />
            <View style={styles.metadata}>
              <Text style={styles.status}>
                {stop.status === 'EN_ROUTE' || stop.status === 'IN_PROGRESS'
                  ? 'In progress'
                  : stop.status === 'PENDING'
                    ? 'Pending'
                    : stop.status === 'CLEARED'
                      ? 'Cleared'
                      : 'Skipped'}
              </Text>
              <Text style={styles.note}>Site contact details are not available for this job.</Text>
            </View>
            {error ? <Banner tone="error" message={error} /> : null}
            <Pressable
              onPress={() => void startNavigation(stop)}
              disabled={openingMaps}
              accessibilityRole="button"
              accessibilityLabel="Start Navigation"
              accessibilityState={{ disabled: openingMaps, busy: openingMaps }}
              style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.actionLabel}>{openingMaps ? 'Opening Maps...' : 'Start Navigation'}</Text>
              <MaterialCommunityIcons name="arrow-top-right" size={30} color={colors.primary} />
            </Pressable>
            <ReportIssueButton jobId={stop.job_id} />
            <View style={styles.divider} />
            <RouteMap route={route} selectedStopId={stop.stop_id} />
          </View>
        );
      }}
    </JobScreenLayout>
  );
}

type CompletedJobRecord = Job & { location: JobWithLocation['location'] | null };

function CompletedJobDetails({ jobId }: { jobId: string }) {
  const [state, setState] = useState<ActiveRouteState>({ status: 'loading' });
  const [job, setJob] = useState<CompletedJobRecord | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      const [completed, assigned] = await Promise.all([
        apiGet<Job[]>('/driver/jobs/completed'),
        apiGet<JobWithLocation[]>('/driver/jobs'),
      ]);
      if (requestId !== latestRequest.current) return;
      const completedJob = completed.find((item) => item.id === jobId);
      if (!completedJob) {
        setJob(null);
        setState({ status: 'error', message: 'This completed job could not be found.' });
        return;
      }
      const location = assigned.find((item) => item.id === completedJob.id)?.location ?? null;
      setJob({ ...completedJob, location });
      setState({ status: 'success', route: null });
    } catch (error) {
      if (requestId === latestRequest.current) {
        const message = error instanceof ApiError && error.status === 401
          ? 'Your session expired. Sign in again.'
          : "Couldn't load this completed job. Try again in a moment.";
        setState({ status: 'error', message });
      }
    }
  }, [jobId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void load();
  }, [load]);

  return (
    <RouteScreenLayout title="Jobs" state={state} onRetry={retry} showProgress={false}>
      {() => job ? (
        <ScrollView contentContainerStyle={styles.historyContent}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.back}>
            <MaterialCommunityIcons name="chevron-left" size={24} color={colors.primary} />
            <Text style={styles.backLabel}>Back to History</Text>
          </Pressable>
          <Text style={styles.historySectionLabel}>Selected job</Text>
          <View style={styles.card}>
            <Text style={styles.name} accessibilityRole="header">
              {job.location?.name || job.location?.address || 'Completed job'}
            </Text>
            <View style={styles.divider} />
            <View style={styles.metadata}>
              <Text style={styles.status}>Completed</Text>
              <Text style={styles.note}>{job.location?.address || 'Address unavailable.'}</Text>
              <Text style={styles.note}>Job created {formatDateTime(new Date(job.created_at))}</Text>
            </View>
            <View style={styles.photoPlaceholder} accessibilityLabel="Completion photo placeholder">
              <MaterialCommunityIcons name="image-off-outline" size={42} color={colors.textMuted} />
              <Text style={styles.photoPlaceholderText}>Photo upload feature will be added later.</Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        <EmptyState fill title="Completed job unavailable" body="Return to History and try another job." />
      )}
    </RouteScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  name: { fontSize: 23, fontWeight: '800', color: colors.text, textAlign: 'center', paddingVertical: spacing.sm },
  divider: { height: 1, backgroundColor: colors.borderStrong, marginVertical: spacing.sm },
  metadata: { gap: spacing.sm },
  status: { fontSize: 16, fontWeight: '700', color: colors.text },
  note: { fontSize: 14, color: colors.textMuted },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    gap: spacing.md,
  },
  actionLabel: { fontSize: 20, fontWeight: '800', color: colors.text },
  historyContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  historySectionLabel: { fontSize: 15, fontWeight: '800', textTransform: 'uppercase', color: colors.textMuted },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44 },
  backLabel: { fontSize: 16, fontWeight: '700', color: colors.primary },
  photoPlaceholder: {
    minHeight: 200,
    marginTop: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  photoPlaceholderText: { fontSize: 14, fontWeight: '600', color: colors.textMuted, textAlign: 'center' },
});
