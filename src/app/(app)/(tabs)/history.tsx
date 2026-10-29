import { useCallback, useRef, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import {
  EmptyState,
  ListSeparator,
  listStyles,
  RouteScreenLayout,
} from '@/features/routes/components/RouteScreenLayout';
import { ApiError, apiGet } from '@/lib/api';
import type { ActiveRouteState } from '@/features/routes/useActiveRoute';
import type { Job, JobWithLocation } from '@/types/database';
import { formatDateTime } from '@/lib/format';
import { colors, radii, spacing } from '@/theme';

type HistoryJob = Job & { location: JobWithLocation['location'] | null };

function describeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) return 'Your session expired. Sign in again.';
  if (error instanceof ApiError) return "Couldn't load completed jobs. Try again in a moment.";
  return "Can't reach the SnowFlow server. Check your connection.";
}

export default function HistoryScreen() {
  const [state, setState] = useState<ActiveRouteState>({ status: 'loading' });
  const [jobs, setJobs] = useState<HistoryJob[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      const [completed, assigned] = await Promise.all([
        apiGet<Job[]>('/driver/jobs/completed'),
        apiGet<JobWithLocation[]>('/driver/jobs'),
      ]);
      if (requestId !== latestRequest.current) return;
      const locations = new Map(assigned.map((job) => [job.id, job.location]));
      const uniqueJobs = new Map(
        completed.map((job) => [job.id, { ...job, location: locations.get(job.id) ?? null }])
      );
      setJobs(
        [...uniqueJobs.values()]
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
      );
      setState({ status: 'success', route: null });
    } catch (error) {
      if (requestId === latestRequest.current) {
        setState({ status: 'error', message: describeError(error) });
      }
    } finally {
      if (requestId === latestRequest.current) setIsRefreshing(false);
    }
  }, []);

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

  return (
    <RouteScreenLayout title="History" state={state} onRetry={retry} showProgress={false}>
      {() => (
        <SectionList
          sections={[{ title: 'Completed jobs', data: jobs }]}
          keyExtractor={(job) => job.id}
          renderItem={({ item }) => <HistoryJobCard job={item} />}
          renderSectionHeader={({ section }) => <Text style={listStyles.sectionLabel}>{section.title}</Text>}
          renderSectionFooter={() => <View style={styles.sectionGap} />}
          ItemSeparatorComponent={ListSeparator}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <EmptyState fill title="Nothing completed yet" body="Completed jobs from your assigned routes will appear here." />
          }
          contentContainerStyle={listStyles.content}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.primary} />}
        />
      )}
    </RouteScreenLayout>
  );
}

function HistoryJobCard({ job }: { job: HistoryJob }) {
  const locationName = job.location?.name || 'Completed job';
  const address = job.location?.address;
  return (
    <View style={styles.card}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>OK</Text>
      </View>
      <View style={styles.details}>
        <Text style={styles.name} numberOfLines={1}>{locationName}</Text>
        {address ? <Text style={styles.address} numberOfLines={2}>{address}</Text> : null}
        <Text style={styles.meta}>Completed · Job created {formatDateTime(new Date(job.created_at))}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGap: {
    height: spacing.xxl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onPrimary, fontSize: 13, fontWeight: '800' },
  details: { flex: 1, gap: spacing.xs },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  address: { fontSize: 14, color: colors.textMuted },
  meta: { fontSize: 12, color: colors.textMuted },
});
