import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddJobModal } from '@/features/manager/components/AddJobModal';
import { JobListCard } from '@/features/manager/components/JobListCard';
import { jobCounts, jobListFilter, useJobs, type JobListFilter } from '@/features/manager/useJobs';
import type { JobWithLocation } from '@/types/database';

type NumberedJob = {
  job: JobWithLocation;
  number: number;

};

function compareJobs(a: JobWithLocation, b: JobWithLocation): number {
  return b.created_at.localeCompare(a.created_at);

}

function jobTitle(job: JobWithLocation): string {
  return job.location.name || job.location.address || 'Address unavailable';

}

function jobSubtitle(job: JobWithLocation): string {
  return `${job.location.address} · ${job.status}`;

}

function matchesQuery(job: JobWithLocation, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;

  }
  return `${job.location.name} ${job.location.address} ${job.location_id} ${job.status}`.toLowerCase().includes(needle);

}

export default function JobsListScreen() {
  const insets = useSafeAreaInsets();
  const { state, retry } = useJobs();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<JobListFilter>('assigned');
  const [isAddJobOpen, setIsAddJobOpen] = useState(false);

  const numbered = useMemo<NumberedJob[]>(() => {
    if (state.status !== 'success') {
      return [];

    }
    return [...state.jobs].sort(compareJobs).map((job, index) => ({ job, number: index + 1 }));
  }, [state]);

  const counts = useMemo(() => jobCounts(numbered.map((item) => item.job)), [numbered]);

  const visible = useMemo(
    () => numbered.filter((item) => jobListFilter(item.job.status) === filter && matchesQuery(item.job, query)),
    [numbered, filter, query]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Jobs</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add job"
          hitSlop={8}
          onPress={() => setIsAddJobOpen(true)}
        >
          <Feather name="plus" size={28} color={colors.primary} />
        </Pressable>
      </View>

      <View style={styles.search}>
        <Feather name="search" size={18} color={colors.icon} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by client or address..."
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>

      {state.status === 'success' ? (
        <View style={styles.filters}>
          <FilterChip
            label={`Assigned (${counts.assigned})`}
            selected={filter === 'assigned'}
            onPress={() => setFilter('assigned')}
          />
          <FilterChip
            label={`Not Assigned (${counts.unassigned})`}
            selected={filter === 'unassigned'}
            onPress={() => setFilter('unassigned')}
          />
          <FilterChip
            label={`Completed (${counts.completed})`}
            selected={filter === 'completed'}
            onPress={() => setFilter('completed')}
          />
        </View>
      ) : null}

      {state.status === 'loading' ? (
        <ActivityIndicator size="small" color={colors.primary} style={styles.status} />
      ) : null}

      {state.status === 'error' ? (
        <View style={styles.status}>
          <Text style={styles.statusText}>{state.message}</Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {state.status === 'success' ? (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.job.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={ListSeparator}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.statusText}>{emptyMessage(filter, numbered.length === 0, query)}</Text>
          }
          renderItem={({ item }) => (
            <JobListCard number={item.number} title={jobTitle(item.job)} subtitle={jobSubtitle(item.job)} />
          )}
        />
      ) : null}

      <AddJobModal visible={isAddJobOpen} onClose={() => setIsAddJobOpen(false)} onCreated={() => void retry()} />
    </View>
  );
}

function emptyMessage(filter: JobListFilter, isEmpty: boolean, query: string): string {
  if (isEmpty) {
    return 'No jobs yet.';

  }
  if (query.trim()) {
    return 'No jobs match that search.';

  }
  if (filter === 'assigned') {
    return 'No assigned jobs.';

  }
  if (filter === 'unassigned') {
    return 'No unassigned jobs.';

  }
  return 'No completed jobs.';

}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextIdle]}>{label}</Text>
    </Pressable>
  );
}

function ListSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 28,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: colors.onPrimary,
  },
  chipTextIdle: {
    color: colors.textSecondary,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  separator: {
    height: spacing.md,
  },
  status: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  statusText: {
    fontSize: 15,
    color: colors.textMuted,
  },
  retry: {
    alignSelf: 'flex-start',
  },
  retryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
});
