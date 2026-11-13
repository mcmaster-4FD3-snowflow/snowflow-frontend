import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { AddJobModal } from '@/features/manager/components/AddJobModal';
import { DispatchModal } from '@/features/manager/components/DispatchModal';
import { IssueCard } from '@/features/manager/components/IssueCard';
import { StatCard } from '@/features/manager/components/StatCard';
import { driverCounts, useDrivers, type DriversState } from '@/features/manager/useDrivers';
import { jobCounts, useJobs, type JobsState } from '@/features/manager/useJobs';

interface LiveIssue {
  id: string;
  driverId: string;
  driverName: string;
  timestamp: string;
  issueTag: string;
  location: string;
}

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
  const [issues, setIssues] = useState<LiveIssue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAddJobOpen, setIsAddJobOpen] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setIsLoading(true);
        setIssues([
          {
            id: 'issue-1',
            driverId: '#4',
            driverName: 'Marcus V.',
            timestamp: '8:42 AM',
            issueTag: 'Lot Blocked by Car',
            location: '842 Winter Alpine',
          },
          {
            id: 'issue-2',
            driverId: '#2',
            driverName: 'Sarah T.',
            timestamp: '8:35 AM',
            issueTag: 'Heavy Black Ice',
            location: '57 Coxwell Ave',
          },
          {
            id: 'issue-3',
            driverId: '#7',
            driverName: 'David K.',
            timestamp: '8:10 AM',
            issueTag: 'Equipment Malfunction',
            location: '102 Bay Street',
          },
        ]);
      } catch (err) {
        console.error('Error fetching live operations:', err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const handleAction = (type: 'driver' | 'job' | 'issue', payload?: any) => {
    console.log(`Action handled: ${type}`, payload);

  };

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

        <Text style={styles.sectionTitle}>Live Flags & Issues</Text>

        <View style={styles.issuesWrapper}>
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.xl }} />
          ) : (
            <ScrollView
              contentContainerStyle={styles.issuesScrollContainer}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {issues.map((item) => (
                <IssueCard
                  key={item.id}
                  driverId={item.driverId}
                  driverName={item.driverName}
                  timestamp={item.timestamp}
                  issueTag={item.issueTag}
                  location={item.location}
                  onPress={() => handleAction('issue', item)}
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
  sectionTitle: {
    ...typography.body,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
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
  actionButtonsContainer: {
    gap: spacing.md,
    marginTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
});
