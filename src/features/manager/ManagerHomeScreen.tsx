import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { AddJobModal } from '@/features/manager/components/AddJobModal';
import { DispatchModal } from '@/features/manager/components/DispatchModal';
import { IssueCard } from '@/features/manager/components/IssueCard';
import { StatCard } from '@/features/manager/components/StatCard';
import { presentIssues, useIssues } from '@/features/manager/useIssues';
import { driverCounts, useDrivers, type DriversState } from '@/features/manager/useDrivers';
import { jobCounts, useJobs, type JobsState } from '@/features/manager/useJobs';

function ActiveDriversDisplay(state: DriversState): { value: string; progress: number } {
  if (state.status !== 'success') {
    return { value: '—', progress: 0 };
  }

  const { active, total } = driverCounts(state.drivers);

  return {
    value: `${active}/${total}`,
    progress: total === 0 ? 0 : active / total,
  };
}

function JobsDoneDisplay(state: JobsState): { value: string; progress: number } {
  if (state.status !== 'success') {
    return { value: '—', progress: 0 };
  }

  const { completed, total } = jobCounts(state.jobs);

  return {
    value: `${completed}/${total}`,
    progress: total === 0 ? 0 : completed / total,
  };
}

export default function ManagerHomeScreen() {
  const insets = useSafeAreaInsets();
  const { state: jobsDoneState, retry: refreshJobs } = useJobs();
  const jobsDone = JobsDoneDisplay(jobsDoneState);
  const { state: activeDriversState } = useDrivers();
  const activeDrivers = ActiveDriversDisplay(activeDriversState);
  const { state: issuesState, retry: retryIssues } = useIssues();
  const [isAddJobOpen, setIsAddJobOpen] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);

  const handleAction = (type: 'driver' | 'job' | 'issue', payload?: unknown) => {
    console.log(`Action handled: ${type}`, payload);
  };

  const cards = useMemo(() => {
    const drivers = activeDriversState.status === 'success' ? activeDriversState.drivers : [];
    const jobs = jobsDoneState.status === 'success' ? jobsDoneState.jobs : [];
    const issues = issuesState.status === 'success' ? issuesState.issues : [];
    return presentIssues(issues, drivers, jobs);
  }, [activeDriversState, jobsDoneState, issuesState]);

  const issuesLoading =
    issuesState.status === 'loading' ||
    (issuesState.status === 'success' &&
      (activeDriversState.status === 'loading' || jobsDoneState.status === 'loading'));

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom || spacing.xl }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>SnowFlow Manager</Text>
        <Pressable
          style={styles.notificationButton}
          hitSlop={8}
          onPress={() => handleAction('issue', 'notification_center')}
        >
          <Feather name="bell" size={22} color={colors.text} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>

      <View style={styles.headerDivider} />

      <View style={styles.contentBody}>
        <View style={styles.statsGrid}>
          <StatCard
            label="ACTIVE DRIVERS"
            value={activeDrivers.value}
            progress={activeDrivers.progress}
            isCircular={true}
          />
          <StatCard label="JOBS DONE" value={jobsDone.value} progress={jobsDone.progress} isCircular={false} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Issues</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh issues"
            hitSlop={8}
            onPress={retryIssues}
            style={styles.refreshButton}
          >
            <Feather name="refresh-cw" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.issuesWrapper}>
          {issuesLoading ? (
            <ActivityIndicator size="small" color={colors.primary} style={styles.status} />
          ) : issuesState.status === 'error' ? (
            <View style={styles.status}>
              <Text style={styles.statusText}>{issuesState.message}</Text>
              <Pressable accessibilityRole="button" onPress={retryIssues} style={styles.retry}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : cards.length === 0 ? (
            <Text style={[styles.statusText, styles.status]}>No live issues.</Text>
          ) : (
            <ScrollView
              contentContainerStyle={styles.issuesScrollContainer}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {cards.map((item) => (
                <IssueCard
                  key={item.id}
                  driverName={item.driverName}
                  locationName={item.locationName}
                  createdAt={item.createdAt}
                  status={item.status}
                  reason={item.reason}
                  additionalDetails={item.additionalDetails}
                />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.actionButtonsContainer}>
          <PrimaryButton label="Add new job" onPress={() => setIsAddJobOpen(true)} />
          <PrimaryButton label="Dispatch" onPress={() => setIsDispatchOpen(true)} />
        </View>
      </View>

      <AddJobModal visible={isAddJobOpen} onClose={() => setIsAddJobOpen(false)} onCreated={() => void refreshJobs()} />
      <DispatchModal
        visible={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        onDispatched={() => void refreshJobs()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 24,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  notificationDot: {
    position: 'absolute',
    top: 11,
    right: 13,
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.danger,
  },
  headerDivider: {
    height: 1,
    backgroundColor: colors.border,
    width: '100%',
  },
  contentBody: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '800',
    color: colors.text,
  },
  refreshButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  issuesWrapper: {
    height: 350,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  issuesScrollContainer: {
    gap: spacing.md,
    paddingVertical: 4,
  },
  status: {
    marginVertical: spacing.xl,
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
  actionButtonsContainer: {
    gap: spacing.md,
    marginTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
});
