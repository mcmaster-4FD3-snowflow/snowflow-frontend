import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/ui/Banner';
import { colors, radii, spacing } from '@/theme';
import { ApiError, apiPatch } from '@/lib/api';

import { JobScreenLayout } from './components/JobScreenLayout';
import { ReportIssueButton } from './components/ReportIssueButton';
import { RouteMap } from './components/RouteMap';
import { getNavigationUrl } from './routeMap';
import { isStopDone, type ActiveRouteStop } from './types';

export default function JobDetailsScreen() {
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
});
