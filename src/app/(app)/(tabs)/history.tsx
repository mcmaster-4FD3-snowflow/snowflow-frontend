import { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import {
  EmptyState,
  ListSeparator,
  listStyles,
  RouteScreenLayout,
} from '@/features/routes/components/RouteScreenLayout';
import { ApiError, apiGet } from '@/lib/api';
import type { ActiveRouteState } from '@/features/routes/useActiveRoute';
import type { Job, JobWithLocation } from '@/types/database';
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
    <Pressable
      onPress={() => router.push({ pathname: '/jobs/[stopId]', params: { stopId: job.id, history: 'true' } })}
      accessibilityRole="button"
      accessibilityLabel={`View completed job ${locationName}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.sequence}>
        <Text style={styles.sequenceText}>✓</Text>
      </View>
      <View style={styles.details}>
        <Text style={styles.name} numberOfLines={1}>{locationName}</Text>
        <Text style={styles.address} numberOfLines={1}>{address || 'Address unavailable'}</Text>
      </View>
      <View style={styles.pill}><Text style={styles.pillText}>Completed</Text></View>
    </Pressable>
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
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  sequence: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceText: { color: colors.onPrimary, fontSize: 22, fontWeight: '800' },
  cardPressed: { opacity: 0.7 },
  details: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  address: { fontSize: 14, color: colors.textMuted },
  pill: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.pill, backgroundColor: colors.surfaceSubtle },
  pillText: { fontSize: 13, fontWeight: '700', color: colors.text },
});
